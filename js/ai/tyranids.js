// js/ai/tyranids.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFactionAI !== 'function' || !WH.ai) return;

  var AI = WH.ai;
  function geo() { return WH.geometry || {}; }
  function rules() { return WH.rules || {}; }

  // Loop-safety guard for single-attempt post/pre-phase actions in synchronous harnesses
  var _attemptedKeys = new Set();
  function markOnce(tNo, tag, uid) {
    var key = String(tNo) + '|' + tag + '|' + String(uid || '');
    if (_attemptedKeys.has(key)) return false;
    if (_attemptedKeys.size > 400) _attemptedKeys.clear();
    _attemptedKeys.add(key);
    return true;
  }

  function isBurrowerUnit(u, C) {
    if (!u) return false;
    if (/\bBurrower\b/i.test(u.kw || '')) return true;
    return !!(AI.hasDet(C && C.arm && C.arm[u.p], 'Subterranean Assault') && /^(Mawloc|Trygon)$/.test(u.name || ''));
  }

  /* ============================================================================
   * 1. 5 DISTINCT 11TH EDITION TYRANIDS AI ARCHETYPE PROFILES (ALL 10 DETACHMENTS)
   * Role tables are registered centrally by js/factions/tyranids.js.
   * ============================================================================ */

  var TYRANNO_TRANSPORT_PAIRS = {
    'Tyrannocyte': [
      'Pyrovores', 'Tyrant Guard', 'Hive Guard',
      'Tyranid Warriors with Melee Bio-weapons', 'Tyranid Warriors with Ranged Bio-weapons',
      'Genestealers', 'Zoanthropes'
    ]
  };

  var invasionFleetProfile = {
    label: 'Invasion Fleet (Synapse Web, Exocrines & Balanced Bio-Swarm)',
    preferredDetachments: ['Invasion Fleet', 'Warrior Bioform Onslaught', 'Synaptic Nexus'],
    roleWeights: { hybrid: 1.35, gunline: 1.35, melee: 1.25, screen: 1.15, artillery: 1.15, transport: 0.9, aircraft: 0.85 },
    advanceBias: 1.18,
    stageInCover: 1.15,
    objectiveBias: 1.28,
    deploy: {
      forwardUnits: ['Norn Emissary', 'Maleceptor', 'Hive Tyrant', 'The Swarmlord', 'Hormagaunts', 'Genestealers', 'Broodlord', 'Lictor', 'Neurolictor', 'Venomthropes', 'Psychophage', 'Tyranid Warriors with Melee Bio-weapons', 'Tyranid Warriors with Ranged Bio-weapons'],
      backlineUnits: ['Exocrine', 'Tyrannofex', 'Zoanthropes', 'Neurotyrant', 'Hive Guard', 'Barbgaunts', 'Biovores', 'Sporocyst'],
      screenUnits: ['Termagants', 'Neurogaunts', 'Ripper Swarms'],
      reservesUnits: ['Gargoyles', 'Trygon', 'Mawloc', 'Raveners', 'Winged Hive Tyrant'],
      preferRuinsFor: ['Genestealers', 'Zoanthropes', 'Hive Guard', 'Barbgaunts', 'Lictor', 'Neurolictor'],
      transportPairs: TYRANNO_TRANSPORT_PAIRS
    },
    movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Deathleaper', 'Lictor', "Von Ryan's Leapers", 'Broodlord', 'Genestealers', 'The Swarmlord', 'Norn Emissary', 'Maleceptor', 'Tyranid Warriors with Melee Bio-weapons', 'Hormagaunts']
    }
  };

  var subterraneanAssaultProfile = {
    label: 'Subterranean Assault (Trygon, Mawloc & 6" Tunnel Emergence)',
    preferredDetachments: ['Subterranean Assault', 'Ambush Predators'],
    roleWeights: { melee: 1.48, gunline: 1.3, hybrid: 1.3, screen: 1.05, artillery: 1.1, transport: 0.9, aircraft: 0.85 },
    advanceBias: 1.22,
    stageInCover: 1.15,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Hive Tyrant', 'Maleceptor', 'Norn Emissary', 'Genestealers', 'Broodlord', 'Deathleaper', 'Lictor', 'Neurolictor', 'Hormagaunts'],
      backlineUnits: ['Exocrine', 'Tyrannofex', 'Zoanthropes', 'Neurotyrant', 'Biovores'],
      screenUnits: ['Termagants', 'Neurogaunts'],
      reservesUnits: ['Trygon', 'Mawloc', 'Hyperadapted Raveners', 'Raveners', 'The Red Terror', 'Screamer-Killer', 'Haruspex', 'Carnifexes'],
      preferRuinsFor: ['Genestealers', 'Zoanthropes', 'Lictor', 'Neurolictor'],
      transportPairs: TYRANNO_TRANSPORT_PAIRS
    },
    movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Trygon', 'Hyperadapted Raveners', 'The Red Terror', 'Mawloc', 'Raveners', 'Haruspex', 'Screamer-Killer', 'Carnifexes', 'Genestealers']
    }
  };

  var crusherStampedeProfile = {
    label: 'Crusher Stampede & Norn Queen (Apex Monsters & Carnifex Broods)',
    preferredDetachments: ['Crusher Stampede', 'Talons of the Norn Queen'],
    roleWeights: { melee: 1.5, hybrid: 1.45, gunline: 1.3, screen: 0.95, artillery: 1.0, transport: 0.8, aircraft: 0.85 },
    advanceBias: 1.28,
    stageInCover: 0.78,
    objectiveBias: 1.22,
    deploy: {
      forwardUnits: ['Norn Emissary', 'Norn Assimilator', 'Old One Eye', 'Carnifexes', 'Maleceptor', 'Haruspex', 'Screamer-Killer', 'The Swarmlord', 'Hive Tyrant', 'Psychophage', 'Toxicrene'],
      backlineUnits: ['Tyrannofex', 'Exocrine', 'Neurotyrant', 'Biovores'],
      screenUnits: ['Termagants', 'Neurogaunts', 'Ripper Swarms'],
      reservesUnits: ['Trygon', 'Mawloc', 'Winged Hive Tyrant'],
      preferRuinsFor: ['Neurolictor', 'Zoanthropes'],
      transportPairs: TYRANNO_TRANSPORT_PAIRS
    },
    movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, stageInRuinsAboveDist: 14, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 2.95, targetPriority: ['Titanic', 'Vehicle', 'Monster', 'Elite', 'Infantry'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Old One Eye', 'Carnifexes', 'Norn Assimilator', 'Haruspex', 'Screamer-Killer', 'The Swarmlord', 'Norn Emissary', 'Maleceptor', 'Toxicrene']
    }
  };

  var vanguardOnslaughtProfile = {
    label: 'Vanguard & Ambush Predators (Deathleaper, Lictors & Genestealer Alpha)',
    preferredDetachments: ['Vanguard Onslaught', 'Ambush Predators'],
    roleWeights: { melee: 1.58, hybrid: 1.25, screen: 1.05, gunline: 1.0, artillery: 1.05, transport: 0.85, aircraft: 0.95 },
    advanceBias: 1.5,
    stageInCover: 1.3,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Deathleaper', 'Lictor', 'Neurolictor', "Von Ryan's Leapers", 'Broodlord', 'Genestealers', 'Hormagaunts', 'Winged Tyranid Prime', 'Tyranid Warriors with Melee Bio-weapons'],
      backlineUnits: ['Exocrine', 'Zoanthropes', 'Neurotyrant', 'Biovores'],
      screenUnits: ['Termagants', 'Neurogaunts'],
      reservesUnits: ['Winged Hive Tyrant', 'Parasite of Mortrex', 'Gargoyles', 'Hyperadapted Raveners', 'Raveners', 'Mawloc', 'The Red Terror'],
      preferRuinsFor: ['Deathleaper', 'Lictor', 'Neurolictor', "Von Ryan's Leapers", 'Genestealers'],
      transportPairs: TYRANNO_TRANSPORT_PAIRS
    },
    movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.0, targetPriority: ['Character', 'Infantry', 'Elite', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 10,
      priorityOrder: ['Deathleaper', 'Lictor', "Von Ryan's Leapers", 'Broodlord', 'Genestealers', 'Winged Hive Tyrant', 'Hyperadapted Raveners', 'Parasite of Mortrex', 'Hormagaunts']
    }
  };

  var endlessSwarmProfile = {
    label: 'Endless & Assimilation Swarm (Tervigon, Harvesters & Gaunt Tide)',
    preferredDetachments: ['Assimilation Swarm', 'Unending Swarm', 'Synaptic Nexus'],
    roleWeights: { screen: 1.42, melee: 1.35, hybrid: 1.32, gunline: 1.15, artillery: 1.1, transport: 0.85, aircraft: 0.8 },
    advanceBias: 1.38,
    stageInCover: 1.1,
    objectiveBias: 1.48,
    deploy: {
      forwardUnits: ['Hormagaunts', 'Tervigon', 'Psychophage', 'Haruspex', 'Norn Assimilator', 'Pyrovores', 'Venomthropes', 'Tyranid Prime with Lash Whip', 'Tyranid Warriors with Melee Bio-weapons'],
      backlineUnits: ['Zoanthropes', 'Exocrine', 'Neurotyrant', 'Barbgaunts', 'Biovores'],
      screenUnits: ['Termagants', 'Neurogaunts', 'Ripper Swarms'],
      reservesUnits: ['Gargoyles', 'Ripper Swarms'],
      preferRuinsFor: ['Venomthropes', 'Zoanthropes', 'Pyrovores'],
      transportPairs: TYRANNO_TRANSPORT_PAIRS
    },
    movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
    shooting: { focusObjectivesMultiplier: 3.45, targetPriority: ['Infantry', 'Battleline', 'Elite', 'Vehicle', 'Monster'] },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Haruspex', 'Norn Assimilator', 'Hormagaunts', 'Psychophage', 'Tyranid Warriors with Melee Bio-weapons', 'Tervigon']
    }
  };

  var PROFILES = {
    'default': invasionFleetProfile,
    'invasion-fleet': invasionFleetProfile,
    'subterranean-assault': subterraneanAssaultProfile,
    'crusher-stampede': crusherStampedeProfile,
    'vanguard-onslaught': vanguardOnslaughtProfile,
    'endless-swarm': endlessSwarmProfile
  };

  /* ============================================================================
   * 2. TYRANIDS TACTICAL HELPERS
   * ============================================================================ */

  function selectBestNornObjective(nu, C) {
    var G = geo();
    var objs = (C.terrain && C.terrain.obj) || [];
    if (!objs.length) return null;
    var midList = AI.mids(C);
    var pool = midList.length ? midList : objs;
    var c0 = G.cen ? G.cen(nu) : { x: C.board.W / 2, y: C.board.H / 2 };
    var chosen = pool.reduce(function (best, o) { return !best || G.dist(c0, o) < G.dist(c0, best) ? o : best; }, null);
    var idx = objs.indexOf(chosen);
    return idx >= 0 ? idx : 0;
  }

  function selectBestNornPrey(nu, C) {
    var R = rules();
    var enemies = (C.units || []).filter(function (e) { return e.p !== nu.p && e.status === 'placed' && (e.models || []).length; });
    if (!enemies.length) return null;
    return enemies
      .map(function (e) {
        var d = R.edU ? R.edU(nu, e, C) : 20;
        var bigBonus = /Titanic|Monster|Vehicle/i.test(e.kw || '') ? 1.45 : (/Character/i.test(e.kw || '') ? 1.2 : 1.0);
        return { unit: e, score: (e.cost || 100) * bigBonus * (d <= 22 ? 1.25 : 0.85) };
      })
      .sort(function (a, b) { return b.score - a.score; })[0].unit;
  }

  /* ============================================================================
   * 3. FACTION AI HOOKS (PLUGS INTO js/ai/general.js)
   * ============================================================================ */

  var HOOKS = {
    /* ---- Deployment: Home Anchor (Sporocyst -> Biovores -> Neurogaunts -> Rippers -> Termagants) ---- */
    pickAnchor: function (candidates) {
      return AI.pickAnchorByPriority(candidates, ['Sporocyst', 'Biovores', 'Neurogaunts', 'Ripper Swarms', 'Termagants']);
    },

    /* ---- Deployment: Tyrannocyte Drop-Pod Embarkation ---- */
    canEmbark: function (u, tr) {
      if (!u || !tr || tr.name !== 'Tyrannocyte') return false;
      if (!/Infantry/i.test(u.kw || '') || /Monster|Vehicle|Artillery|Fly/i.test(u.kw || '')) return false;
      return !/^(Biovores|Termagants|Hormagaunts|Neurogaunts|Gargoyles|Raveners|Hyperadapted Raveners)$/.test(u.name || '');
    },

    /* ---- Deployment: Central Forward Synapse & Aura Hubs ---- */
    deployAnchor: function (u, rect, C) {
      if (!u || !rect || !/^(Hive Tyrant|The Swarmlord|Neurotyrant|Tervigon|Maleceptor|Venomthropes|Psychophage|Zoanthropes)$/.test(u.name || '')) {
        return null;
      }
      var cx = (rect.x0 + rect.x1) / 2, cy = (rect.y0 + rect.y1) / 2;
      var hubsPlaced = (C.units || []).filter(function (z) {
        return z.p === u.p && z.status === 'placed' && /\bSynapse\b/i.test(z.kw || '');
      }).length;
      var offset = (hubsPlaced % 2 ? 1 : -1) * Math.ceil(hubsPlaced / 2) * 4.5;
      if (AI.isLongEdgeMap(rect)) {
        var yLine = C.p === 1 ? Math.max(rect.y0 + 3, rect.y1 - 3.5) : Math.min(rect.y1 - 3, rect.y0 + 3.5);
        return { x: Math.max(rect.x0 + 4, Math.min(rect.x1 - 4, cx + offset)), y: yLine };
      }
      var xLine = C.p === 1 ? Math.max(rect.x0 + 3, rect.x1 - 3.5) : Math.min(rect.x1 - 3, rect.x0 + 3.5);
      return { x: xLine, y: Math.max(rect.y0 + 4, Math.min(rect.y1 - 4, cy + offset)) };
    },

    /* ---- Command Phase: Norn Purpose, Imperatives, Relays, Neural Disruption, Shadow & Spawning ---- */
    onCommand: function (C, A, info) {
      var R = rules(), G = geo();
      var p = C.p, side = (C.arm && C.arm[p]) || {};
      var mine = (info && info.mine) || (C.units || []).filter(function (u) { return u.p === p && u.status === 'placed'; });
      var enemies = (C.units || []).filter(function (u) { return u.p !== p && u.status === 'placed' && (u.models || []).length; });
      var lines = [], dice = [];

      // 1. Norn Emissary / Assimilator Singular Purpose (+ Talons of the Norn Queen Protean Purpose)
      if (typeof A.setNornPurpose === 'function') {
        mine
          .filter(function (u) { return /^Norn (Emissary|Assimilator)$/.test(u.name || ''); })
          .forEach(function (nu) {
            var livePrey = nu.singularTargetId ? enemies.find(function (e) { return e.id === nu.singularTargetId; }) : null;
            var needsInitial = nu.singularObj == null && !nu.singularTargetId;
            var canProtean = AI.hasDet(side, 'Talons of the Norn Queen') && !nu.proteanUsed && nu.singularTargetId && !livePrey;
            if (!needsInitial && !canProtean) return;

            if (nu.name === 'Norn Assimilator') {
              var bestPrey = selectBestNornPrey(nu, C);
              if (bestPrey && bestPrey.cost >= 120 && A.setNornPurpose(nu, 'prey', bestPrey.id)) {
                lines.push('Singular Purpose (' + nu.label + '): locks onto ' + bestPrey.label + ' (re-roll Hit & Wound rolls).');
                return;
              }
            }
            var objIdx = selectBestNornObjective(nu, C);
            if (objIdx != null && A.setNornPurpose(nu, 'obj', objIdx)) {
              lines.push('Singular Purpose (' + nu.label + '): claims Objective ' + (objIdx + 1) + ' (OC 15 & Feel No Pain 5+ while on it).');
            }
          });
      }

      // 2. Synaptic Nexus: once-per-battle Synaptic Imperatives
      if (AI.hasDet(side, 'Synaptic Nexus') && typeof A.setSynapticImperative === 'function' && side.imperativeRound !== C.bt.round) {
        var usedImp = Array.isArray(side.usedImperatives) ? side.usedImperatives : [];
        var meleeCloseCnt = mine.filter(function (u) { return enemies.some(function (e) { return R.edU && R.edU(u, e, C) <= 9; }); }).length;
        var pickImp = (C.bt.round === 1 && usedImp.indexOf('vitality') < 0) ? 'vitality'
          : (meleeCloseCnt >= 2 && usedImp.indexOf('slaughter') < 0) ? 'slaughter'
          : ['augmentation', 'vitality', 'slaughter'].find(function (k) { return usedImp.indexOf(k) < 0; }) || null;
        if (pickImp && A.setSynapticImperative(p, pickImp)) {
          var impNames = {
            vitality: 'Surging Vitality (+1" Advance & Charge within Synapse)',
            augmentation: 'Synaptic Augmentation (5+ Invulnerable Save within Synapse)',
            slaughter: 'Goaded to Slaughter (+1 to Hit in melee within Synapse)'
          };
          lines.push('Synaptic Imperative: ' + impNames[pickImp] + '.');
        }
      }

      // 3. Neurotyrant Synaptic Relays (up to 2 non-Synapse units within 18")
      if (typeof A.setSynapticRelay === 'function') {
        mine
          .filter(function (u) { return AI.hasU(u, 'Neurotyrant') && (u.models || []).length; })
          .forEach(function (nt) {
            mine
              .filter(function (x) {
                return x.id !== nt.id && !/\bSynapse\b/i.test(x.kw || '') &&
                  !(R.isInSynapse11e && R.isInSynapse11e(x, C)) && R.edU && R.edU(nt, x, C) <= 18 + 1e-9;
              })
              .sort(function (a, b) {
                return (AI.unitRole11e(b, C) === 'melee' ? 1 : 0) - (AI.unitRole11e(a, C) === 'melee' ? 1 : 0) || b.cost - a.cost;
              })
              .slice(0, 2)
              .forEach(function (tu) {
                if (A.setSynapticRelay(nt, tu.id)) {
                  lines.push('Synaptic Relays (' + nt.label + '): links ' + tu.label + ' into Synapse Range (+1 melee S & 3D6 Battleshock).');
                }
              });
          });
      }

      // 4. Neurolictor Neural Disruption (enemy within 12" takes Battle-shock)
      if (typeof A.neuroDisrupt === 'function') {
        mine
          .filter(function (u) { return u.name === 'Neurolictor' && u.nlUsed !== C.tNo && (u.models || []).length; })
          .forEach(function (nl) {
            var in12 = enemies
              .filter(function (e) { return !e.bs && !isNaN(R.Ldn(e, C)) && R.edU && R.edU(nl, e, C) <= 12 + 1e-9; })
              .sort(function (a, b) { return (AI.isOnAnyObj(b, C) ? 1 : 0) - (AI.isOnAnyObj(a, C) ? 1 : 0) || b.cost - a.cost; });
            if (in12.length) {
              var tgt = in12[0], ndRes = A.neuroDisrupt(nl, tgt);
              if (ndRes) {
                dice.push({ l: 'Neural Disruption: ' + tgt.label, v: ndRes.dice || [ndRes.a, ndRes.b], ok: ndRes.pass });
                lines.push('Neural Disruption (' + nl.label + ' \u2192 ' + tgt.label + '): rolled ' + ndRes.tot + ' vs Ld ' + R.Ldn(tgt, C) + (ndRes.pass ? ' (passed).' : ' (FAILED \u2014 Battle-shocked!).'));
              }
            }
          });
      }

      // 5. Shadow in the Warp (Round 2+)
      var shadowUsed = (C.shadowUsed && C.shadowUsed[p]) || false;
      var hasSynOnBoard = mine.some(function (u) { return /\bSynapse\b/i.test(u.kw || ''); });
      if (!shadowUsed && hasSynOnBoard && typeof A.shadowAct === 'function' && C.bt.round >= 2 && enemies.length > 0) {
        var nearSynCnt = enemies.filter(function (e) {
          return mine.some(function (s) { return /\bSynapse\b/i.test(s.kw || '') && R.edU && R.edU(s, e, C) <= 6 + 1e-9; });
        }).length;
        var hasNeuro = mine.some(function (u) { return AI.hasU(u, 'Neurotyrant'); });
        if (C.bt.round >= 3 || nearSynCnt >= 1 || (hasNeuro && enemies.length >= 2)) {
          var sw = A.shadowAct(p);
          if (sw) {
            lines.push('SHADOW IN THE WARP unleashed across the battlefield!');
            (sw.lines || []).forEach(function (l) { lines.push('  \u2022 ' + l); });
            (sw.dice || []).forEach(function (d) { dice.push(d); });
          }
        }
      }

      // 6. Old One Eye Regenerating Monstrosity
      if (typeof A.oldOneEyeHeal === 'function') {
        mine
          .filter(function (u) { return AI.hasU(u, 'Old One Eye') && AI.dmgOf(u) > 0 && u.ooeHeal !== C.tNo; })
          .forEach(function (u) { lines.push('Regenerating Monstrosity (' + u.label + '): regained ' + A.oldOneEyeHeal(u) + ' lost wound(s).'); });
      }

      // 7. Tervigon Spawn Termagants (D3+3 within 6")
      if (typeof A.tervigonSpawn === 'function') {
        mine
          .filter(function (u) { return u.name === 'Tervigon' && u.tervSpawn !== C.tNo; })
          .forEach(function (tv) {
            var gaunts = mine
              .filter(function (g) { return g.name === 'Termagants' && AI.bgAliveOf(g) < AI.bgStartOf(g) && R.edU && R.edU(tv, g, C) <= 6 + 1e-9; })
              .sort(function (a, b) { return (AI.bgStartOf(b) - AI.bgAliveOf(b)) - (AI.bgStartOf(a) - AI.bgAliveOf(a)); });
            if (gaunts.length) {
              lines.push('Spawn Termagants (' + tv.label + ' \u2192 ' + gaunts[0].label + '): spawned ' + A.tervigonSpawn(tv, gaunts[0]) + ' Termagant(s).');
            }
          });
      }

      // 8. Assimilation Swarm: Feed the Swarm (Harvester within 6" of controlled Objective)
      if (AI.hasDet(side, 'Assimilation Swarm') && typeof A.harvesterRegen === 'function') {
        var cc = AI.ctrlOf(C);
        var controlledObjs = ((C.terrain && C.terrain.obj) || []).filter(function (_, idx) { return cc[idx] && cc[idx].h === p; });

        mine
          .filter(function (u) {
            return /\bHarvester\b/i.test(u.kw || '') && u.harvUsed !== C.tNo && controlledObjs.some(function (o) {
              return (u.models || []).some(function (m) { return m.placed !== false && G.ed && G.ed(m, { x: o.x, y: o.y, r: 0.7874 }) <= 6 + 1e-9; });
            });
          })
          .forEach(function (harv) {
            var allies6 = mine.filter(function (t) { return R.edU && R.edU(harv, t, C) <= 6 + 1e-9; });
            var eliteInf = allies6
              .filter(function (t) { return /Infantry/i.test(t.kw || '') && !/Endless Multitudes/i.test(t.kw || '') && (R.Wof ? R.Wof(t, 0) <= 4 : true) && AI.bgAliveOf(t) < AI.bgStartOf(t); })
              .sort(function (a, b) { return b.cost - a.cost; });
            if (eliteInf.length) {
              lines.push('Feed the Swarm (' + harv.label + ' \u2192 ' + eliteInf[0].label + '): returned ' + A.harvesterRegen(harv, eliteInf[0], 'revive1') + ' Infantry model.');
              return;
            }
            var swarmInf = allies6
              .filter(function (t) { return /Endless Multitudes/i.test(t.kw || '') && AI.bgAliveOf(t) < AI.bgStartOf(t); })
              .sort(function (a, b) { return (AI.bgStartOf(b) - AI.bgAliveOf(b)) - (AI.bgStartOf(a) - AI.bgAliveOf(a)); });
            if (swarmInf.length) {
              lines.push('Feed the Swarm (' + harv.label + ' \u2192 ' + swarmInf[0].label + '): returned ' + A.harvesterRegen(harv, swarmInf[0], 'endless') + ' Endless Multitudes model(s).');
              return;
            }
            var wounded = allies6.filter(function (t) { return AI.dmgOf(t) > 0; }).sort(function (a, b) { return AI.dmgOf(b) - AI.dmgOf(a); });
            if (wounded.length) {
              lines.push('Feed the Swarm (' + harv.label + ' \u2192 ' + wounded[0].label + '): healed ' + A.harvesterRegen(harv, wounded[0], 'heal') + ' wound(s).');
            }
          });
      }

      return { lines: lines, dice: dice };
    },

    /* ---- Reactive Opponent Command Phase: Old One Eye Heal & Primary-Denying Shadow in the Warp ---- */
    onOpponentCommand: function (ctx, A) {
      if (!ctx || !A) return;
      var R = rules();
      var C = AI.normCtx(Object.assign({}, ctx, { aiPlayer: 1 }));
      var p = 1;
      if (!C.arm || !C.arm[p] || C.arm[p].f !== 'tyranids') return;

      var mine = (C.units || []).filter(function (u) { return u.p === p && u.status === 'placed' && (u.models || []).length; });
      if (typeof A.oldOneEyeHeal === 'function') {
        mine
          .filter(function (u) { return AI.hasU(u, 'Old One Eye') && AI.dmgOf(u) > 0 && u.ooeHeal !== C.tNo; })
          .forEach(function (u) { A.oldOneEyeHeal(u); });
      }

      var shadowUsed = (C.shadowUsed && C.shadowUsed[p]) || false;
      var hasSynOnBoard = mine.some(function (u) { return /\bSynapse\b/i.test(u.kw || ''); });
      if (!shadowUsed && hasSynOnBoard && typeof A.shadowAct === 'function' && C.bt && C.bt.round >= 2) {
        var oppHeld = AI.ctrlOf(C).filter(function (o) { return o && o.h === 0; }).length;
        var oppUnits = (C.units || []).filter(function (u) {
          return u.p === 0 && u.status === 'placed' && (u.models || []).length && !u.bs && !isNaN(R.Ldn(u, C));
        });
        if (oppHeld >= 2 && oppUnits.length >= 2) A.shadowAct(p);
      }
    },

    /* ---- Movement Ordering: Vanguard/Gaunts -> Screens -> Heavy Monsters -> Synapse/Aura Shepherds ---- */
    moveOrder: function (a, b) {
      var rank = function (u) {
        var nm = u.name || '';
        if (/^(Hormagaunts|Gargoyles|Genestealers|Broodlord|Von Ryan's Leapers|Deathleaper|Lictor)$/.test(nm)) return 1;
        if (/^(Termagants|Neurogaunts|Spore Mines|Mucolid Spores)$/.test(nm)) return 2;
        if (/^(Norn Emissary|Norn Assimilator|Old One Eye|Carnifexes|Haruspex|Screamer-Killer|Maleceptor|Trygon|Mawloc|Toxicrene)$/.test(nm)) return 3;
        if (/^(Tervigon|Venomthropes|Psychophage|Hive Tyrant|The Swarmlord|Neurotyrant|Zoanthropes)$/.test(nm)) return 4;
        return 3;
      };
      return rank(a) - rank(b);
    },

    /* ---- Movement: Spore Mine Detonation, Norn Singular Purpose, Tervigon & Venomthrope/Psychophage Escort ---- */
    pickMoveTarget: function (u, mInfo, C) {
      var G = geo();
      var objs = (C.terrain && C.terrain.obj) || [];

      if (/^(Spore Mines|Mucolid Spores)$/.test(u.name || '') && !mInfo.isAnchor && mInfo.enemies && mInfo.enemies.length) {
        var nearE = mInfo.enemies.reduce(function (best, e) { return !best || G.dist(mInfo.c0, e) < G.dist(mInfo.c0, best) ? e : best; }, null);
        if (nearE) return { target: nearE, toObj: false, stopDist: 2.2, skipStage: true, label: 'detonate near enemy (' + u.name + ')' };
      }

      if (/^Norn (Emissary|Assimilator)$/.test(u.name || '')) {
        if (u.singularObj != null && objs[u.singularObj] && G.dist(mInfo.c0, objs[u.singularObj]) > 1.5) {
          return { target: objs[u.singularObj], toObj: true, skipStage: true, label: 'Singular Purpose Objective ' + (u.singularObj + 1) };
        }
        if (u.singularTargetId) {
          var prey = (C.units || []).find(function (e) { return e.id === u.singularTargetId && e.status === 'placed' && (e.models || []).length; });
          if (prey && G.cen) return { target: G.cen(prey), toObj: false, stopDist: 2.5, skipStage: true, label: 'Singular Purpose prey (' + prey.label + ')' };
        }
      }

      if (u.name === 'Tervigon') {
        var gaunts = (C.units || []).filter(function (g) {
          return g.p === u.p && g.status === 'placed' && g.name === 'Termagants' && (g.models || []).length && !AI.isUnitOnHomeRow(g, C, mInfo.cur);
        });
        if (gaunts.length && G.cen) {
          var leadGaunt = gaunts.sort(function (a, b) { return AI.bgAliveOf(b) - AI.bgAliveOf(a); })[0];
          var gCen = G.cen({ models: AI.liveModelsOf(leadGaunt, mInfo.cur) });
          if (G.dist(mInfo.c0, gCen) > 4.5) {
            return { target: gCen, toObj: false, stopDist: 3.5, skipStage: true, label: leadGaunt.label + ' (6" Brood Progenitor aura)' };
          }
        }
        var midObjs = AI.mids(C);
        if (midObjs.length) return { target: midObjs[0], toObj: true, label: 'midboard Objective' };
      }

      if (/^(Venomthropes|Psychophage)$/.test(u.name || '') && !mInfo.hold) {
        var midO = (mInfo.openObjs && mInfo.openObjs[0]) || AI.mids(C)[0] || objs[0];
        if (midO && G.dist(mInfo.c0, midO) > 3.5) {
          return { target: midO, toObj: true, label: 'escort swarm onto Objective (' + (u.name === 'Venomthropes' ? 'Foul Spores' : 'Bio-stimulus') + ')' };
        }
      }
      return null;
    },

    /* ---- Movement: Hormagaunts & Vanguard Onslaught Free Advance+Charge ---- */
    modifyAdvance: function (u, advState, C) {
      if (!u || !advState || advState.kiteMode) return null;
      var R = rules(), G = geo();
      var canAdvCharge = u.name === 'Hormagaunts' ||
        (AI.hasDet(C.arm && C.arm[u.p], 'Vanguard Onslaught') && /Vanguard Invader/i.test(u.kw || ''));
      if (!canAdvCharge) return null;

      var rWs = R.WPof ? R.WPof(u, C).filter(function (w) { return w.t === 'r' && R.usable(w); }) : [];
      var canShootAdv = !rWs.length || rWs.every(function (w) { return /\bAssault\b/i.test(w.kw || ''); }) ||
        (R.getMoveMod && R.getMoveMod(u, C).canShootAfterAdvance);
      var c0 = G.cen ? G.cen(u) : null;
      var distToTarget = (c0 && advState.target && G.dist) ? G.dist(c0, advState.target) : 99;
      var Mv = (R.Mof && R.Mof(u, C)) || 8;
      return canShootAdv && distToTarget > Mv + 3.5 ? { adv: true } : null;
    },

    /* ---- Shared 11e Reinforcements Hooks: Burrowers First -> Subterranean Tunnel Emergence ---- */
    reservesOrder: function (resUnits, C) {
      if (!Array.isArray(resUnits) || resUnits.length <= 1) return resUnits;
      return resUnits.slice().sort(function (a, b) {
        var ba = isBurrowerUnit(a, C) ? 0 : 1, bb = isBurrowerUnit(b, C) ? 0 : 1;
        if (ba !== bb) return ba - bb;
        var ma = a.name === 'Mawloc' ? 0 : 1, mb = b.name === 'Mawloc' ? 0 : 1;
        return ma !== mb ? ma - mb : b.cost - a.cost;
      });
    },

    reservesAnchor: function (u, arrCtx, curList, profile, defaultAnchor) {
      var G = geo();
      if (!u || !arrCtx) return defaultAnchor;
      var enemies = (curList || []).filter(function (m) { return m.placed !== false && m.p !== u.p; });

      if (u.name === 'Mawloc' && enemies.length) {
        var bestCluster = null;
        enemies.forEach(function (e) {
          var nearCnt = enemies.filter(function (o) { return G.dist(e, o) <= 9; }).length;
          if (!bestCluster || nearCnt > bestCluster.cnt) bestCluster = { pt: { x: e.x, y: e.y }, cnt: nearCnt };
        });
        if (bestCluster) return bestCluster.pt;
      }

      var myTunnels = ((arrCtx.terrain && arrCtx.terrain.tunnel) || []).filter(function (tm) { return tm && tm.p === u.p; });
      if (AI.hasDet(arrCtx.arm && arrCtx.arm[u.p], 'Subterranean Assault') && myTunnels.length && (!isBurrowerUnit(u, arrCtx) || myTunnels.length >= 2)) {
        var bestTun = myTunnels.reduce(function (best, tm) {
          var dEnemy = enemies.length ? Math.min.apply(null, enemies.map(function (e) { return G.dist(tm, e); })) : 20;
          return !best || dEnemy < best.d ? { tm: tm, d: dEnemy } : best;
        }, null);
        if (bestTun && bestTun.tm) return { x: bestTun.tm.x, y: bestTun.tm.y };
      }
      return defaultAnchor;
    },

    /* ---- End of Movement: Toxicrene Hypertoxic Miasma (6" MW Aura) ---- */
    onEndOfMovement: function (cur, C, A) {
      if (!A || typeof A.toxicreneMiasma !== 'function') return null;
      var R = rules();
      var liveCtx = Object.assign({}, C, { all: cur });
      var lines = [], queuedMW = false;

      (C.units || [])
        .filter(function (u) { return u.p === C.p && u.status === 'placed' && u.name === 'Toxicrene' && u.toxUsed !== C.tNo && (u.models || []).length; })
        .forEach(function (tx) {
          var hasNear = (C.units || []).some(function (e) {
            return e.p !== tx.p && e.status === 'placed' && (e.models || []).length && R.edU && R.edU(tx, e, liveCtx) <= 6 + 1e-9;
          });
          if (!hasNear) return;
          var res = A.toxicreneMiasma(tx);
          if (res && res.length) {
            lines.push('Hypertoxic Miasma (' + tx.label + '): ' + res.join('; ') + '.');
            if (res.some(function (s) { return /MW/.test(s); })) queuedMW = true;
          }
        });
      return lines.length ? { lines: lines, holdNext: queuedMW } : null;
    },

    /* ---- Shooting Phase: Exocrine, Pyrovores, Screamer-Killer, Barbgaunts & Harpoon Sequencing ---- */
    scoreShoot: function (c, baseScore, C) {
      if (!c || !(baseScore > 0)) return baseScore;
      var R = rules();
      var u = (C.units || []).find(function (x) { return x.id === c.uid; });
      var t = (C.units || []).find(function (x) { return x.id === c.tid; });
      var w = c.w;
      if (!u || !t || !w) return baseScore;

      var mult = 1.0;
      if (w.n === 'Bio-plasmic Cannon' && t.symbiotic !== C.tNo) mult *= 1.5;
      if (w.n === 'Flamespurt' && t.pyroStrip !== C.tNo) mult *= 1.4;
      if (w.n === 'Bio-plasmic Scream' && !t.bs) mult *= 1.35;
      if (w.n === 'Barblauncher' && /Infantry/i.test(t.kw || '') && !/Monster|Vehicle/i.test(t.kw || '') && !(R.isShaken && R.isShaken(t, C))) mult *= 1.38;
      if (w.n === 'Toxinjector Harpoon' && u.harpoonHitTurn !== C.tNo) mult *= 1.45;
      if (t.symbiotic === C.tNo) mult *= 1.15;
      if (t.bs && (C.units || []).some(function (nl) { return nl.p === u.p && nl.status === 'placed' && nl.name === 'Neurolictor' && R.edU && R.edU(nl, t, C) <= 12 + 1e-9; })) {
        mult *= 1.25;
      }
      return baseScore * mult;
    },

    /* ---- Post-Shooting Actions: Seed Spore Mines & Gargoyles Winged Swarm ---- */
    afterShoot: function (C, A) {
      if (!A) return false;
      var R = rules();

      if (typeof A.autoSporeSeed === 'function' && typeof R.eligibleSporeSeeders11e === 'function') {
        var seeders = R.eligibleSporeSeeders11e(C.p, C).filter(function (s) {
          return !s.seededSpores && markOnce(C.tNo, 'spore', s.id);
        });
        if (seeders.length) {
          var spawner = seeders[0], objs = (C.terrain && C.terrain.obj) || [];
          var anchor = objs[Math.floor(objs.length / 2)] || { x: C.board.W / 2, y: C.board.H / 2 };
          var spawned = A.autoSporeSeed(spawner, anchor);
          if (spawned) {
            return A.aiR
              ? A.aiR('Seed Spore Mines: ' + spawner.label, spawner.label + ' forgoes shooting to deploy ' + spawned.n + ' Spore Mine(s) onto the battlefield (>8" from enemies, 6" Bio-minefield & 3" Floating Death).')
              : true;
          }
        }
      }

      if (typeof A.gargoyleSwarmMove === 'function') {
        var gUnit = (C.units || []).find(function (u) {
          return u.p === C.p && u.status === 'placed' && u.name === 'Gargoyles' &&
            (u.shot || []).length > 0 && !u.wingedSwarmMoved && !(R.eng && R.eng(u, C)) && markOnce(C.tNo, 'garg', u.id);
        });
        if (gUnit && A.gargoyleSwarmMove(gUnit)) {
          return A.aiR
            ? A.aiR('Winged Swarm: ' + gUnit.label, gUnit.label + ' uses Winged Swarm after shooting to make a 6" move (cannot Charge this turn).')
            : true;
        }
      }
      return false;
    },

    /* ---- Charge & Fight Phase: Tunnel/Harpoon/Vitality Reach, Paroxysm, Stance Switch & Unending Swarm 5" ---- */
    chargeLimit: function (u, baseLim, C) {
      var lim = baseLim;
      if (!u || !C) return lim;
      var side = (C.arm && C.arm[u.p]) || {};
      if (u.name === 'Norn Assimilator' && u.harpoonHitTurn === C.tNo) lim = Math.max(lim, 11);
      if (AI.hasDet(side, 'Synaptic Nexus') && side.imperative === 'vitality' && side.imperativeRound === C.bt.round) lim = Math.max(lim, 10.5);
      if (u.arrivedThisTurn && AI.hasDet(side, 'Subterranean Assault')) lim = Math.max(lim, 9.5);
      return lim;
    },

    beforeFight: function (C, A) {
      if (!A || typeof A.paroxysmAct !== 'function') return false;
      var R = rules();
      var wht = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && u.name === 'Winged Hive Tyrant' &&
          u.whtParox !== C.tNo && (u.models || []).length && markOnce(C.tNo, 'parox', u.id);
      });
      if (!wht) return false;

      var victim = (C.units || [])
        .filter(function (e) {
          return e.p !== wht.p && e.status === 'placed' && !e.fought && e.paroxysmTurn !== C.tNo &&
            (e.models || []).length && R.edU && R.edU(wht, e, C) <= 12 + 1e-9 && R.engU && R.engU(e, C).length > 0;
        })
        .sort(function (a, b) { return b.cost - a.cost; })[0];
      if (!victim) return false;

      if (A.paroxysmAct(wht, victim)) {
        return A.aiR
          ? A.aiR('Paroxysm: ' + wht.label, wht.label + ' unleashes Paroxysm on ' + victim.label + ' (-1 to melee Attacks characteristic, min 1, this Fight Phase).')
          : true;
      }
      return false;
    },

    onBeforeUnitFight: function (u, target, best, C, A) {
      if (!u || u.name !== 'Tyranid Warriors with Melee Bio-weapons' || !A || typeof A.setWarriorStance !== 'function') return;
      var R = rules();
      var desired = (R.half && R.half(u) && target && !target.fought) ? 'preservation' : 'aggression';
      if ((u.warriorStance || 'aggression') !== desired) A.setWarriorStance(u, desired);
    },

    afterFight: function (C, A) {
      if (!A || typeof A.burrowPickup !== 'function' || C.bt.round > 4) return false;
      var R = rules();
      var rt = (C.units || []).find(function (u) {
        return u.p === C.p && u.status === 'placed' && u.name === 'The Red Terror' &&
          u.fought && AI.dmgOf(u) >= 4 && !(R.eng && R.eng(u, C)) && markOnce(C.tNo, 'rtburrow', u.id);
      });
      if (rt && A.burrowPickup(rt)) {
        return A.aiR
          ? A.aiR('Subterranean Hunter: ' + rt.label, rt.label + ' burrows back into Strategic Reserves at the end of the Fight Phase to strike again next turn.')
          : true;
      }
      return false;
    },

    consolidateDistance: function (u, C) {
      return AI.hasDet(C.arm && C.arm[u.p], 'Unending Swarm') && /Endless Multitudes/i.test(u.kw || '') ? 5 : 3;
    }
  };

  WH.registerFactionAI('tyranids', {
    profiles: PROFILES,
    hooks: HOOKS
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
