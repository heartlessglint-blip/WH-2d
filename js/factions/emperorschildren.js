// js/factions/emperorschildren.js
// Warhammer 40,000 (11th Edition) — Emperor's Children
// Pulls shared Heretic Astartes units from WH.chaosCombined and Slaanesh Daemons from WH.demonsCombined.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/emperorschildren.js requires js/registry.js to be loaded first.');
  }
  if (!WH.chaosCombined || !WH.demonsCombined) {
    throw new Error('js/factions/emperorschildren.js requires chaoscombined.js and demonscombined.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Coterie of the Conceited',
    'Carnival of Excess',
    'Peerless Bladesmen',
    'Mercurial Host',
    'Rapid Evisceration',
    'Court of the Phoenician',
    'Spectacle of Slaughter',
    'Frenzied Host',
    'Elegant Brutes',
    "Slaanesh's Chosen"
  ];

  // Emperor's Children unique datasheets (shared Legion units & Slaanesh Daemons are loaded from chaoscombined.js & demonscombined.js)
  var UNITS = [
    // Epic Heroes
    'Fulgrim|340|1|Monster, Character, Epic Hero, Fly, Chaos, Slaanesh, Daemon, Primarch|M16 T11 Sv2+ W16 Ld5+ OC6',
    'Lucius the Eternal|150|1|Infantry, Character, Epic Hero, Chaos, Slaanesh|M8 T6 Sv2+ W6 Ld6+ OC1',

    // Characters
    'Lord Exultant|80|1|Infantry, Character, Grenades, Chaos, Slaanesh|M7 T5 Sv3+ W5 Ld6+ OC1',
    'Lord Kakophonist|70|1|Infantry, Character, Grenades, Chaos, Slaanesh|M6 T6 Sv2+ W6 Ld6+ OC1',

    // Battleline
    'Infractors|85|5|Infantry, Battleline, Grenades, Chaos, Slaanesh|M7 T5 Sv3+ W2 Ld6+ OC2',
    'Tormentors|85|5|Infantry, Battleline, Grenades, Chaos, Slaanesh|M7 T5 Sv3+ W2 Ld6+ OC2',

    // Elites & Cult Infantry
    'Noise Marines|145|6|Infantry, Chaos, Slaanesh|M6 T5 Sv3+ W3 Ld6+ OC1',
    'Flawless Blades|110|3|Infantry, Grenades, Chaos, Slaanesh|M8 T5 Sv3+ W3 Ld6+ OC1'
  ];

  var WEAPONS = {
    'Fulgrim': [
      { n: 'Malefic lash', t: 'r', R: 12, A: '6', k: 2, S: 8, AP: -2, D: '2', kw: 'Assault, SH1' },
      { n: 'Daemonic blades (Strike)', t: 'm', R: 0, A: '7', k: 2, S: 14, AP: -3, D: 'D6+1', kw: 'SH1' },
      { n: 'Daemonic blades (Sweep)', t: 'm', R: 0, A: '14', k: 2, S: 8, AP: -2, D: '2', kw: 'SH1' },
      { n: 'Serpentine tail', t: 'm', R: 0, A: '6', k: 2, S: 6, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Lucius the Eternal': [
      { n: 'Lash of Torment', t: 'm', R: 0, A: '10', k: 2, S: 5, AP: -1, D: '1', kw: 'SH1' },
      { n: 'Blade of the Laer', t: 'm', R: 0, A: '6', k: 2, S: 8, AP: -3, D: '3', kw: 'PREC' }
    ],
    'Lord Exultant': [
      { n: 'Screamer pistol', t: 'r', R: 12, A: '3', k: 2, S: 5, AP: -1, D: '2', kw: 'Ignores Cover, PIS' },
      { n: 'Phoenix power spear', t: 'm', R: 0, A: '5', k: 2, S: 7, AP: -2, D: '2', kw: 'Lance' },
      { n: 'Rapture lash', t: 'm', R: 0, A: '4', k: 2, S: 5, AP: -1, D: '1', kw: 'Extra Attacks' }
    ],
    'Lord Kakophonist': [
      { n: 'Screamer pistol (twin)', t: 'r', R: 12, A: '6', k: 2, S: 5, AP: -1, D: '2', kw: 'Ignores Cover, PIS' },
      { n: 'Power sword', t: 'm', R: 0, A: '5', k: 2, S: 5, AP: -2, D: '1', kw: '' }
    ],
    'Infractors': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Duelling sabre', t: 'm', R: 0, A: '4', k: 3, S: 4, AP: -1, D: '1', kw: 'PREC' }
    ],
    'Tormentors': [
      { n: 'Boltgun', t: 'r', R: 24, A: '2', k: 3, S: 4, AP: 0, D: '1', kw: 'PREC' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Noise Marines': [
      { n: 'Sonic blaster', t: 'r', R: 18, A: '3', k: 3, S: 5, AP: -1, D: '2', kw: 'Ignores Cover' },
      { n: 'Close combat weapon', t: 'm', R: 0, A: '3', k: 3, S: 4, AP: 0, D: '1', kw: '' }
    ],
    'Flawless Blades': [
      { n: 'Bolt pistol', t: 'r', R: 12, A: '1', k: 3, S: 4, AP: 0, D: '1', kw: 'PIS' },
      { n: 'Blissblade', t: 'm', R: 0, A: '3', k: 2, S: 6, AP: -3, D: '2', kw: 'LH' }
    ]
  };

  var INVL = {
    'Fulgrim': 4,
    'Lucius the Eternal': 4,
    'Lord Exultant': 4,
    'Lord Kakophonist': 4,
    'Flawless Blades': 5
  };

  var AB = {
    'Fulgrim': [
      'Deep Strike. Daemon Primarch of Slaanesh: radiates a 6" aura of Daemonic Poisons and overwhelming speed; enemy units within Engagement Range suffer -1 to Hit in melee.',
      'Serpentine Tail: makes 6 Extra Attacks in melee every Fight phase.'
    ],
    'Lucius the Eternal': [
      'Fights First. Lone Operative (cannot be targeted from more than 12" away while unattached).',
      'A Challenge Worthy of Skill: re-roll Hit and Wound rolls when attacking Character, Monster or Walker units.'
    ],
    'Lord Exultant': [
      'Perfectionists: while leading a unit, weapons in that unit gain [Lethal Hits].',
      'Euphoric Strikes: once per battle in the Fight phase, gain +3 Attacks and improve AP by 1 on his melee weapons.'
    ],
    'Lord Kakophonist': [
      'Obsessive Annunciation: while leading a unit, ranged weapons in that unit gain [Sustained Hits 1].',
      'Doom Siren: after shooting, enemy units hit within 12" take a Battle-shock test.'
    ],
    'Infractors': [
      'Scouts 6". Excess of Blades: re-roll Wound rolls of 1 in melee (re-roll ALL Wound rolls if the target is within range of an Objective Marker).'
    ],
    'Tormentors': [
      'Infiltrators. Objective Secured: at the end of your Command phase, controlled Objectives within range remain secured (sticky).'
    ],
    'Noise Marines': [
      'Riotous Cacophony: enemy units hit by this unit\u2019s ranged attacks subtract 1 from Leadership tests until end of turn.'
    ],
    'Flawless Blades': [
      'Daemonic Patrons: in the Fight phase, melee attacks score Critical Wounds on unmodified Wound rolls of 3+.'
    ]
  };

  var DB = {
    'Coterie of the Conceited': 'Pledges to the Dark Prince: Pledge enemy unit kills each round while your Warlord lives; cumulative Pact Points unlock Hit re-roll 1s (1+), Wound re-roll 1s (3+), melee [Lethal Hits] / [Sustained Hits 1] (5+), and Critical Hits on 5+ (7+).',
    'Carnival of Excess': 'Daemonic Empowerment: Emperor\u2019s Children units within 6" of Legions of Excess Daemons (and vice versa) gain [Sustained Hits 1] on their attacks.',
    'Peerless Bladesmen': 'Virtuosos of Violence: When an Emperor\u2019s Children unit makes a Charge move, its melee weapons gain [Sustained Hits 1] (or [Lethal Hits] vs Toughness 8+ targets).',
    'Mercurial Host': 'Quicksilver Grace: You can re-roll Advance rolls made for Emperor\u2019s Children units.',
    'Rapid Evisceration': 'Mechanised Murder: Emperor\u2019s Children Transports and units disembarking from a Transport this turn re-roll Hit rolls of 1 and Wound rolls of 1.',
    'Court of the Phoenician': 'Sensational Performance (+ Catalytic Stimulus D6" reactive surge, v1.4): Charging Emperor\u2019s Children units add +1 Strength and improve AP by 1 on melee attacks.',
    'Spectacle of Slaughter': 'Entitled to Victory: Friendly Flawless Blades units gain Fights First.',
    'Frenzied Host': 'Frantic Focus: Friendly Emperor\u2019s Children Battleline units add +1 Strength to attacks in a turn in which they Advanced or Fell Back.',
    'Elegant Brutes': 'Eager to Kill: Friendly Emperor\u2019s Children Terminator units add +1 to Charge rolls on the turn they arrive from Reserves.',
    "Slaanesh's Chosen": 'Internal Rivalries: Character units re-roll Wound rolls of 1 (all Wound rolls against Character or Monster/Vehicle targets).'
  };

  var DET = {
    'Coterie of the Conceited': 'Pledges to the Dark Prince',
    'Carnival of Excess': 'Daemonic Empowerment',
    'Peerless Bladesmen': 'Virtuosos of Violence',
    'Mercurial Host': 'Quicksilver Grace',
    'Rapid Evisceration': 'Mechanised Murder',
    'Court of the Phoenician': 'Sensational Performance',
    'Spectacle of Slaughter': 'Entitled to Victory',
    'Frenzied Host': 'Frantic Focus',
    'Elegant Brutes': 'Eager to Kill',
    "Slaanesh's Chosen": 'Internal Rivalries'
  };

  var DPC = {
    'Coterie of the Conceited': 3,
    'Carnival of Excess': 3,
    'Peerless Bladesmen': 2,
    'Mercurial Host': 2,
    'Rapid Evisceration': 2,
    'Court of the Phoenician': 2,
    'Spectacle of Slaughter': 1,
    'Frenzied Host': 1,
    'Elegant Brutes': 1,
    "Slaanesh's Chosen": 1
  };

  var EPIC = {
    'Lucius the Eternal': ['Flawless Blades', 'Infractors', 'Tormentors'],
    'Lord Exultant': ['Infractors', 'Tormentors'],
    'Lord Kakophonist': ['Noise Marines', 'Chaos Terminators'],
    'Sorcerer': ['Infractors', 'Tormentors', 'Noise Marines']
  };

  var MAXM = {
    'Infractors': 2,
    'Tormentors': 2,
    'Flawless Blades': 2
  };

  var SZ = {
    'Infractors': [[5, 85], [10, 160]],
    'Tormentors': [[5, 85], [10, 170]],
    'Noise Marines': [[6, 145]],
    'Flawless Blades': [[3, 110], [6, 220]]
  };

  var ALT = {
    'Lord Exultant': {
      sq: [
        {
          n: 'Master-crafted power sword & Plasma pistol',
          rep: ['Screamer pistol', 'Phoenix power spear', 'Rapture lash'],
          w: [
            'Plasma pistol|r|12|1|2|8|-3|2|PIS HZ',
            'Master-crafted power sword|m||6|2|6|-2|2|PREC'
          ]
        }
      ]
    },
    'Tormentors': {
      md: [
        {
          g: 'Special weapons (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2, PREC'] },
            { n: 'Plasma gun', slot: 'r', w: ['Plasma gun|r|24|1|3|8|-3|2|RF HZ PREC'] }
          ]
        }
      ]
    },
    'Noise Marines': {
      md: [
        {
          g: 'Blastmasters (up to 2 per 6 models)',
          cap: 2,
          o: [
            { n: 'Blastmaster (Varied frequency)', slot: 'r', w: ['Blastmaster (Varied)|r|18|6|3|6|-2|1|Ignores Cover'] },
            { n: 'Blastmaster (Single frequency)', slot: 'r', w: ['Blastmaster (Single)|r|18|3|3|10|-2|3|Ignores Cover'] }
          ]
        }
      ]
    }
  };

  var SCOUTS = {
    'Infractors': 6
  };

  var INFILTRATORS = ['Tormentors'];
  var DEEP_STRIKE = ['Fulgrim'];

  var ROLES = {
    screen: ['Tormentors'],
    artillery: [],
    gunline: ['Noise Marines']
  };

  var AI_ROLE = {
    'Fulgrim': 'melee',
    'Lucius the Eternal': 'melee',
    'Lord Exultant': 'melee',
    'Lord Kakophonist': 'gunline',
    'Infractors': 'melee',
    'Tormentors': 'screen',
    'Noise Marines': 'gunline',
    'Flawless Blades': 'melee'
  };

  var ARMYRULE = {
    t: 'Thrill Seekers & Pact of Excess',
    d: 'Emperor\u2019s Children units are eligible to Shoot and declare a Charge in a turn in which they Advanced or Fell Back, provided they do not target a unit they started the turn within Engagement Range of, nor a unit already targeted by another friendly unit\u2019s shooting or charge that phase.',
    l: [
      ['Quicksilver Assault', 'Advance and still shoot or charge into fresh targets across the battlefield.'],
      ['Pact of Excess', 'Include Legions of Excess Slaanesh Daemons alongside your Emperor\u2019s Children warband.']
    ]
  };

  function ecRadius(kw, nm) {
    var n = String(nm || '');
    if (n === 'Fulgrim') return 2.56;
    if (n === 'Lucius the Eternal') return 0.98;
    if (/^(Lord Exultant|Lord Kakophonist|Noise Marines|Flawless Blades)$/.test(n)) return 0.79;
    if (/^(Infractors|Tormentors)$/.test(n)) return 0.63;
    return WH.chaosCombined.radiusOf(kw, nm);
  }

  function disembarkedThisTurn(u, ctx) {
    if (!u) return false;
    var r = U.roundOf(ctx);
    var idx = (ctx && (ctx.idx != null ? ctx.idx : (ctx.bt && ctx.bt.idx))) || 0;
    var tn = r * 2 + idx;
    return !!(u.dis || (u.dt != null && u.dt === tn) || (u.mv && /Disembark/i.test(u.mv.type || '')));
  }

  function isThrillSeeker(u) {
    return !!(u && !/Legions of Excess/i.test(u.kw || ''));
  }

  var hooks = {
    canShootAfterAdvance: function (u) { return isThrillSeeker(u); },
    canShootAfterFallBack: function (u) { return isThrillSeeker(u); },
    canChargeAfterAdvance: function (u) { return isThrillSeeker(u); },
    canChargeAfterFallBack: function (u) { return isThrillSeeker(u); },

    canAdvanceReroll: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'emperorschildren') && U.hasDet(side, 'Mercurial Host') && isThrillSeeker(u);
    },

    hasFightsFirst: function (u, ctx) {
      if (!u) return false;
      if (u.name === 'Lucius the Eternal') return true;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'emperorschildren') && U.hasDet(side, 'Spectacle of Slaughter') && u.name === 'Flawless Blades';
    },

    onChargeMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'emperorschildren')) return 0;
      if (/Terminator/i.test(u.kw || '') && U.hasDet(side, 'Elegant Brutes') && u.arrivedThisTurn) return 1;
      return 0;
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && transport.name === 'Chaos Land Raider' &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || /Legions of Excess/i.test(u.kw || '')) return false;
      if (transport.name === 'Chaos Rhino') {
        return /Infantry/i.test(u.kw || '') && !/Terminator|Mounted/i.test(u.kw || '') &&
          !/Terminator|Mounted/i.test(u.ldk || '');
      }
      if (transport.name === 'Chaos Land Raider') {
        return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.ldk || '');
      }
      return false;
    },

    onTargetRangeCap: function (u, t) {
      if (t && t.name === 'Lucius the Eternal' && !t.ldr) return 12;
      return null;
    },

    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'emperorschildren') && u && u.name === 'Tormentors' && !u.bs ? 'Objective Secured (Tormentors)' : '';
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uEC = U.isFaction(uSide, 'emperorschildren');
      var tEC = U.isFaction(tSide, 'emperorschildren');
      if (!uEC && !tEC) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var round = U.roundOf(ctx);

      if (uEC) {
        var isDaemon = /Legions of Excess/i.test(u.kw || '');

        // Infractors: Excess of Blades (re-roll Wound 1s in melee; full Wound re-rolls if target on Objective)
        if (me && u.name === 'Infractors') {
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Excess of Blades (Infractors): re-roll ALL Wound rolls against target on an Objective.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Excess of Blades (Infractors): re-roll Wound rolls of 1 in melee.']);
          }
        }

        // Lucius the Eternal: A Challenge Worthy of Skill (re-roll Hit & Wound vs Character, Monster or Walker)
        if ((u.name === 'Lucius the Eternal' || (u.ldr === 'Lucius the Eternal' && w.own === 'ld')) &&
            (/(Character|Monster|Walker)/i.test(t.kw || '') || !!t.ldr)) {
          S.rha = true;
          S.wra = true;
          S.ch.push(['ok', 'A Challenge Worthy of Skill (Lucius): re-roll Hit and Wound rolls vs Character/Monster/Walker.']);
        }

        // Lord Exultant: Perfectionists ([Lethal Hits] for attached unit)
        if (u.ldr === 'Lord Exultant') {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH').trim();
          S.ch.push(['ok', 'Perfectionists (Lord Exultant): attached unit weapons gain [Lethal Hits].']);
        }

        // Lord Kakophonist: Obsessive Annunciation (ranged [Sustained Hits 1] for attached unit)
        if (sh && u.ldr === 'Lord Kakophonist') {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Obsessive Annunciation (Lord Kakophonist): attached unit ranged weapons gain [Sustained Hits 1].']);
        }

        // Flawless Blades: Daemonic Patrons (Critical Wounds on 3+ in melee)
        if (me && u.name === 'Flawless Blades') {
          S.anti = S.anti ? Math.min(S.anti, 3) : 3;
          S.cw.push(['ok', 'Daemonic Patrons (Flawless Blades): melee attacks score Critical Wounds on 3+.']);
        }

        // Detachment: Peerless Bladesmen — Virtuosos of Violence ([Sustained Hits 1], or [Lethal Hits] vs T8+)
        if (me && !isDaemon && u.chg && U.hasDet(uSide, 'Peerless Bladesmen')) {
          if ((S.T || R.T || 4) >= 8) {
            S.lh = true;
            S.kx = ((S.kx || '') + ' LH').trim();
            S.ch.push(['ok', 'Virtuosos of Violence (Peerless Bladesmen): melee weapons gain [Lethal Hits] vs T8+.']);
          } else {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Virtuosos of Violence (Peerless Bladesmen): melee weapons gain [Sustained Hits 1].']);
          }
        }

        // Detachment: Court of the Phoenician — Sensational Performance (+1 S & +1 AP on Charge)
        if (me && !isDaemon && u.chg && U.hasDet(uSide, 'Court of the Phoenician')) {
          S.S = (S.S || w.S) + 1;
          S.ap += 1;
          S.cw.push(['ok', 'Sensational Performance (Court of the Phoenician): +1 Strength and +1 AP on the charge.']);
        }

        // Detachment: Rapid Evisceration — Mechanised Murder (re-roll Hit 1s & Wound 1s for Transports & disembarked)
        if (!isDaemon && U.hasDet(uSide, 'Rapid Evisceration') &&
            (/Transport/i.test(u.kw || '') || disembarkedThisTurn(u, ctx))) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Mechanised Murder (Rapid Evisceration): re-roll Hit rolls of 1 and Wound rolls of 1.']);
        }

        // Detachment: Frenzied Host — Frantic Focus (+1 S for Battleline after Advance or Fall Back)
        if (!isDaemon && U.hasDet(uSide, 'Frenzied Host') && /Battleline/i.test(u.kw || '') &&
            u.mv && (u.mv.type === 'Advance' || u.mv.type === 'Fall Back')) {
          S.S = (S.S || w.S) + 1;
          S.cw.push(['ok', 'Frantic Focus (Frenzied Host): +1 Strength after Advancing or Falling Back.']);
        }

        // Detachment: Slaanesh's Chosen — Internal Rivalries (Character units re-roll Wound 1s / all vs Character)
        if (!isDaemon && U.hasDet(uSide, "Slaanesh's Chosen") && (/Character/i.test(u.kw || '') || !!u.ldr)) {
          if (/Character/i.test(t.kw || '') || !!t.ldr) {
            S.wra = true;
            S.cw.push(['ok', "Internal Rivalries (Slaanesh's Chosen): re-roll ALL Wound rolls vs Character unit."]);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', "Internal Rivalries (Slaanesh's Chosen): re-roll Wound rolls of 1."]);
          }
        }

        // Detachment: Coterie of the Conceited — Pledges to the Dark Prince
        if (!isDaemon && U.hasDet(uSide, 'Coterie of the Conceited')) {
          if (round >= 2) {
            S.r1 = true;
            S.ch.push(['ok', 'Pledges to the Dark Prince (1+ Pact): re-roll Hit rolls of 1.']);
          }
          if (round >= 3) {
            S.wr1 = true;
            S.cw.push(['ok', 'Pledges to the Dark Prince (3+ Pact): re-roll Wound rolls of 1.']);
          }
          if (round >= 4) {
            S.sh = Math.max(S.sh || 0, 1);
            S.ch.push(['ok', 'Pledges to the Dark Prince (5+ Pact): weapons gain [Sustained Hits 1].']);
          }
        }

        // Detachment: Carnival of Excess — Daemonic Empowerment (6" mutual synergy)
        if (U.hasDet(uSide, 'Carnival of Excess')) {
          var nearPartner = U.hasFriendlyWithin(u, 6, function (other) {
            return (/Legions of Excess/i.test(other.kw || '')) !== isDaemon;
          }, ctx, false);
          if (nearPartner) {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Daemonic Empowerment (Carnival of Excess): within 6" of Slaaneshi partner ([Sustained Hits 1]).']);
          }
        }
      }

      if (tEC) {
        // Fulgrim — Daemonic Poisons (-1 to Hit in melee within Engagement Range)
        if (me && t.name === 'Fulgrim') {
          S.hm -= 1;
          S.ch.push(['bad', 'Daemon Primarch of Slaanesh (Fulgrim): -1 to Hit in melee.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  // Build base spec, then merge shared Chaos Legion units & Legions of Excess Daemons
  var spec = {
    name: "Emperor's Children",
    alliance: 'chaos',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    INVL: INVL,
    AB: AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    EPIC: EPIC,
    MAXM: MAXM,
    SZ: SZ,
    ALT: ALT,
    SCOUTS_11E: SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: ecRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  };

  spec = WH.chaosCombined.applyTo(spec, {
    units: [
      'Daemon Prince of Slaanesh',
      'Daemon Prince of Slaanesh with Wings',
      'Sorcerer',
      'Chaos Terminators',
      'Chaos Spawn',
      'Chaos Rhino',
      'Chaos Land Raider',
      'Maulerfiend',
      'Defiler',
      'Heldrake'
    ],
    aliases: {
      'Daemon Prince of Slaanesh': 'Daemon Prince',
      'Daemon Prince of Slaanesh with Wings': 'Daemon Prince with Wings'
    },
    addKeywords: 'Slaanesh',
    overrides: {
      'Daemon Prince of Slaanesh': { cost: 180, stats: 'M10 T10 Sv2+ W10 Ld6+ OC3' },
      'Daemon Prince of Slaanesh with Wings': { cost: 195, stats: 'M14 T9 Sv2+ W10 Ld6+ OC3' },
      'Sorcerer': { cost: 60, stats: 'M7 T5 Sv3+ W4 Ld6+ OC1' },
      'Chaos Terminators': { cost: 170, stats: 'M6 T6 Sv2+ W3 Ld6+ OC1' },
      'Chaos Spawn': { cost: 80, stats: 'M10 T5 Sv4+ W4 Ld7+ OC1' },
      'Chaos Rhino': { cost: 85 },
      'Defiler': { cost: 180 },
      'Heldrake': { cost: 195 }
    }
  });

  spec = WH.demonsCombined.applyTo(spec, { god: 'Slaanesh' });

  WH.registerFaction('emperorschildren', spec);

  U.registerProfiles('emperorschildren', 'peerless-blades', {
    'peerless-blades': {
      label: 'Quicksilver Duellists (Peerless Bladesmen / Mercurial / Spectacle)',
      preferredDetachments: ['Peerless Bladesmen', 'Mercurial Host', 'Spectacle of Slaughter', 'Court of the Phoenician', 'Frenzied Host'],
      roleWeights: { melee: 1.55, hybrid: 1.38, transport: 1.3, screen: 1.25, gunline: 1.12, artillery: 0.9, aircraft: 0.95 },
      advanceBias: 1.45,
      stageInCover: 1.2,
      objectiveBias: 1.35
    },
    'coterie-spearhead': {
      label: 'Coterie Sonic Spearhead (Coterie / Rapid Evisceration / Elegant Brutes)',
      preferredDetachments: ['Coterie of the Conceited', 'Rapid Evisceration', 'Elegant Brutes', "Slaanesh's Chosen"],
      roleWeights: { hybrid: 1.48, gunline: 1.42, transport: 1.4, melee: 1.32, screen: 1.2, artillery: 1.0 },
      advanceBias: 1.3,
      stageInCover: 1.25,
      objectiveBias: 1.4
    },
    'carnival-excess': {
      label: 'Carnival of Excess (Daemonic Synergy Pact)',
      preferredDetachments: ['Carnival of Excess'],
      roleWeights: { melee: 1.5, hybrid: 1.4, screen: 1.35, gunline: 1.25, transport: 1.15, artillery: 0.9 },
      advanceBias: 1.4,
      stageInCover: 1.18,
      objectiveBias: 1.42
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
