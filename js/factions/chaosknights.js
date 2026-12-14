// js/factions/chaosknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/chaosknights.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Traitoris Lance',
    'Infernal Lance',
    'Lords of Dread',
    'Houndpack Lance',
    'Helhunt Lance',
    'Bastions of Tyranny',
    'Hunting Warpack',
    'Iconoclast Fiefdom'
  ];

  var UNITS = [
    // Abhorrent & Dominus Titanic Characters
    'Knight Abominant|350|1|Vehicle, Walker, Titanic, Towering, Abhorrent, Character, Psyker, Chaos|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Desecrator|350|1|Vehicle, Walker, Titanic, Towering, Abhorrent, Character, Chaos|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Rampager|370|1|Vehicle, Walker, Titanic, Towering, Abhorrent, Character, Chaos|M12 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Ruinator|325|1|Vehicle, Walker, Titanic, Towering, Abhorrent, Character, Chaos|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Despoiler|360|1|Vehicle, Walker, Titanic, Towering, Abhorrent, Character, Chaos|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Tyrant|390|1|Vehicle, Walker, Titanic, Towering, Dominus, Character, Chaos|M8 T12 Sv2+ W28 Ld6+ OC10',

    // War Dogs
    // TODO(11e-verify): Confirm exact MFM v4.0 points for Brigand, Karnivore, Stalker & Huntsman (Executioner verified 130 pts)
    'War Dog Brigand|150|1|Vehicle, Walker, Battleline, War Dog, Chaos|M12 T9 Sv3+ W14 Ld7+ OC6',
    'War Dog Karnivore|140|1|Vehicle, Walker, Battleline, War Dog, Chaos|M14 T9 Sv3+ W14 Ld7+ OC6',
    'War Dog Stalker|135|1|Vehicle, Walker, Battleline, War Dog, Chaos|M12 T9 Sv3+ W14 Ld7+ OC6',
    'War Dog Huntsman|135|1|Vehicle, Walker, Battleline, War Dog, Chaos|M12 T9 Sv3+ W14 Ld7+ OC6',
    'War Dog Executioner|130|1|Vehicle, Walker, Battleline, War Dog, Chaos|M12 T9 Sv3+ W14 Ld7+ OC6'
  ].join('\n');

  var WEAPONS = [
    // Knight Abominant
    'Knight Abominant|Volkite combustor|r|30|12|3|10|0|3|DW',
    'Knight Abominant|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'Knight Abominant|Electroscourge|m||9|3|10|-2|3|',
    'Knight Abominant|Balemace|m||3|3|8|-1|2|',

    // Knight Desecrator
    'Knight Desecrator|Desecrator laser destructor|r|72|3|2|18|-4|D6+3|DW',
    'Knight Desecrator|Diabolus heavy stubber|r|36|3|2|5|0|1|RF 3',
    'Knight Desecrator|Warpstrike claw (Strike)|m||5|2|20|-3|8|',
    'Knight Desecrator|Warpstrike claw (Sweep)|m||10|2|10|-2|3|',

    // Knight Rampager
    'Knight Rampager|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'Knight Rampager|Reaper chainsword (Strike)|m||6|2|14|-4|6|SH1',
    'Knight Rampager|Reaper chainsword (Sweep)|m||18|2|9|-3|2|SH1',
    'Knight Rampager|Warpstrike claw (Strike)|m||6|2|20|-3|8|SH1',
    'Knight Rampager|Warpstrike claw (Sweep)|m||12|2|10|-2|3|SH1',

    // Knight Ruinator (11e)
    'Knight Ruinator|Darkflame lance|r|18|2D6|?|8|-2|2|Torrent, Ignores Cover',
    'Knight Ruinator|Terrorpulse missiles|r|36|2D6|3|8|-2|2|BL',
    'Knight Ruinator|Fellbore (Strike)|m||5|3|14|-4|6|Anti-Vehicle 3+, Anti-Monster 4+',
    'Knight Ruinator|Fellbore (Sweep)|m||10|3|9|-2|2|',

    // Knight Despoiler
    'Knight Despoiler|Despoiler gatling cannon|r|36|18|3|6|-2|2|',
    'Knight Despoiler|Despoiler battle cannon|r|72|D6+3|3|10|-1|3|BL RF 3',
    'Knight Despoiler|Heavy darkflamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Knight Despoiler|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'Knight Despoiler|Havoc missile pod|r|48|D6+1|3|5|0|1|BL IND',
    'Knight Despoiler|Titanic feet|m||4|4|8|-1|2|',

    // Knight Tyrant
    'Knight Tyrant|Brimstone volcano lance|r|72|D3|3|18|-5|D6+8|BL',
    'Knight Tyrant|Ectoplasma decimator (standard)|r|48|D6+3|3|9|-3|2|BL',
    'Knight Tyrant|Ectoplasma decimator (supercharge)|r|48|D6+3|3|10|-4|3|BL HZ',
    'Knight Tyrant|Twin Desecrator cannon|r|48|D6|3|6|0|1|BL TL',
    'Knight Tyrant|Gheiststrike missile (x2)|r|72|2|3|12|-6|D6+1|DW, Anti-Titanic 4+',
    'Knight Tyrant|Twin daemonbreath meltagun (x2)|r|12|2|3|9|-4|D6|Melta 2, TL',
    'Knight Tyrant|Titanic feet|m||4|4|8|-1|2|',

    // War Dogs
    'War Dog Brigand|Avenger chaincannon|r|24|12|2|6|-1|1|',
    'War Dog Brigand|Daemonbreath spear|r|18|2|2|12|-4|D6|Melta 4',
    'War Dog Brigand|Diabolus heavy stubber|r|36|3|2|5|0|1|RF 3',
    'War Dog Brigand|Armoured feet|m||4|4|6|0|1|',
    'War Dog Karnivore|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'War Dog Karnivore|Reaper chaintalon (Strike)|m||6|2|10|-3|3|',
    'War Dog Karnivore|Reaper chaintalon (Sweep)|m||12|2|8|-2|1|',
    'War Dog Karnivore|Slaughterclaw|m||6|2|12|-3|D6+2|',
    'War Dog Stalker|Avenger chaincannon|r|24|12|3|6|-1|1|',
    'War Dog Stalker|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'War Dog Stalker|Slaughterclaw|m||4|3|12|-3|D6+2|',
    'War Dog Huntsman|Daemonbreath spear|r|18|2|3|12|-4|D6|Melta 4',
    'War Dog Huntsman|Daemonbreath meltagun|r|12|1|3|9|-4|D6|Melta 2',
    'War Dog Huntsman|Reaper chaintalon (Strike)|m||4|3|10|-3|3|',
    'War Dog Huntsman|Reaper chaintalon (Sweep)|m||8|3|8|-2|1|',
    'War Dog Executioner|War Dog autocannons (x2)|r|48|8|3|9|-1|3|',
    'War Dog Executioner|Diabolus heavy stubber|r|36|3|3|5|0|1|RF 3',
    'War Dog Executioner|Armoured feet|m||4|4|6|0|1|'
  ].join('\n');

  var DREAD_ABILITIES = {
    darkness: { id: 'darkness', name: 'Darkness', desc: 'Chaos Knights models gain Stealth (-1 BS / Benefit of Cover vs ranged).' },
    doom: { id: 'doom', name: 'Doom', desc: 'Add +1 to Wound rolls when attacking Battle-shocked targets.' },
    despair: { id: 'despair', name: 'Despair (Aura)', desc: 'Worsen enemy Leadership by an additional 1 within Dread Aura (stacks with Deathly Terror for -2 Ld).' },
    dismay: { id: 'dismay', name: 'Dismay (Aura)', desc: 'Enemy units Below Starting Strength within Dread Aura must test Battle-shock in their Command phase.' },
    delirium: { id: 'delirium', name: 'Delirium (Aura)', desc: 'Enemy units Below Half-strength within Dread Aura suffer D3 MW on failed Battle-shock.' },
    dominion: { id: 'dominion', name: 'Dominion', desc: 'Add +3" to the range of Chaos Knights Aura abilities (9" \u2192 12").' }
  };

  var AB = {
    'Knight Abominant': [
      'Feel No Pain 5+. Warp Storms (Psychic): At the end of your Movement phase, roll 1D6 per enemy within 9" (3+ = D3 Mortal Wounds).',
      'Vortex Terrors (Psychic): Start of your Shooting phase, 1 visible enemy within 24" takes a Battle-shock test. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Desecrator': [
      'Taskmaster (9" Aura): Friendly War Dog models within 9" re-roll ranged Hit rolls of 1.',
      'Obsessive Ruthlessness: Ranged attacks vs Monster/Vehicle targets ignore negative Hit/BS modifiers. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Rampager': [
      'Bloodlust: On a turn in which this model charged, its melee weapons gain [Devastating Wounds].',
      'Frenzied Rampage (9" Aura): Friendly War Dog models within 9" re-roll melee Hit rolls of 1. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Ruinator': [
      'Close-range Killers (9" Aura): Friendly War Dog models within 9" improve AP by 1 when targeting the closest eligible enemy.',
      'Methodical Destruction: Re-roll Hit rolls of 1 and Wound rolls of 1 against its nominated victim unit. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Despoiler': [
      'Dread Dominion: Re-roll a Hit roll of 1 or Wound roll of 1 when shooting or fighting. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Tyrant': [
      'Infernal Aegis (6" Aura): Friendly War Dog units within 6" gain the Benefit of Cover. Ion Shields (5+ ranged Invuln).'
    ],
    'War Dog Brigand': [
      'Brigand: Ranged attacks targeting a unit within range of an Objective Marker gain [Ignores Cover]. Ion Shields (5+ ranged Invuln).'
    ],
    'War Dog Karnivore': [
      'Karnivore: Re-roll Charge rolls. Ion Shields (5+ ranged Invuln).'
    ],
    'War Dog Stalker': [
      'Stalker: Add +1 to Wound rolls against isolated enemy units (>6" from all other enemy units). Ion Shields (5+ ranged Invuln).'
    ],
    'War Dog Huntsman': [
      'Huntsman: Re-roll Wound rolls of 1 against Monster and Vehicle units. Ion Shields (5+ ranged Invuln).'
    ],
    'War Dog Executioner': [
      'Executioner: Add +1 to Hit rolls against targets Below Half-strength. Ion Shields (5+ ranged Invuln).'
    ]
  };

  var DB = {
    'Traitoris Lance': 'Paragons of Terror: Select 1 additional Harbingers of Dread ability to be active from Battle Round 1.',
    'Infernal Lance': 'Malefic Surge: Take a Leadership test in your Command phase (fail = D3 MW) to Empower a Knight with Unholy Hunger (+3" Move), Diabolic Power ([Lethal Hits] / [Sustained Hits 1]), or Unnatural Fortitude (5++ Invuln / 6+ FNP).',
    'Lords of Dread': 'Tyrannical Court: Improve the Objective Control characteristic of Chaos Knights Character models by +2.',
    'Houndpack Lance': 'Marked Prey: Nominate 1 enemy unit each Command phase; friendly War Dogs gain [Sustained Hits 1] against it.',
    'Helhunt Lance': 'Masters of the Pack: Abhorrent Knights extend their War Dog auras and grant +1 to Hit against hunted quarry.',
    'Bastions of Tyranny': 'Annihilate the Unworthy: Knight Tyrants & heavy dread engines re-roll Hit rolls of 1 against targets in terrain or on Objectives.',
    'Hunting Warpack': 'Scenting Fear: Friendly War Dog units add +1 to Charge rolls against Below Starting Strength or Battle-shocked enemies.',
    'Iconoclast Fiefdom': 'Wretched Thralls: Chaos Knights gain [Lethal Hits] or [Sustained Hits 1] when surged in melee/close range.'
  };

  var DET = {
    'Traitoris Lance': 'Paragons of Terror',
    'Infernal Lance': 'Malefic Surge',
    'Lords of Dread': 'Tyrannical Court',
    'Houndpack Lance': 'Marked Prey',
    'Helhunt Lance': 'Masters of the Pack',
    'Bastions of Tyranny': 'Annihilate the Unworthy',
    'Hunting Warpack': 'Scenting Fear',
    'Iconoclast Fiefdom': 'Wretched Thralls'
  };

  var DPC = {
    'Infernal Lance': 3,
    'Traitoris Lance': 2,
    'Lords of Dread': 2,
    'Houndpack Lance': 2,
    'Helhunt Lance': 2,
    'Bastions of Tyranny': 1,
    'Hunting Warpack': 1,
    'Iconoclast Fiefdom': 1
  };

  var MAXM = {
    'War Dog Brigand': 3,
    'War Dog Karnivore': 3,
    'War Dog Stalker': 3,
    'War Dog Huntsman': 3,
    'War Dog Executioner': 3
  };

  var ALT = {
    'Knight Despoiler': {
      sq: [
        {
          n: 'Dual Despoiler gatling cannons & Heavy darkflamers',
          rep: ['Despoiler battle cannon', 'Diabolus heavy stubber'],
          w: ['Despoiler gatling cannon (2nd)|r|36|18|3|6|-2|2|', 'Heavy darkflamer (2nd)|r|12|D6|?|5|-1|1|Torrent, Ignores Cover']
        },
        {
          n: 'Daemonbreath thermal cannon & Warpstrike claw',
          rep: ['Despoiler gatling cannon', 'Despoiler battle cannon', 'Heavy darkflamer'],
          w: ['Daemonbreath thermal cannon|r|24|2D3|3|12|-4|D6|BL Melta 6', 'Warpstrike claw (Strike)|m||5|3|20|-3|8|', 'Warpstrike claw (Sweep)|m||10|3|10|-2|3|']
        }
      ]
    },
    'Knight Tyrant': {
      sq: [
        {
          n: 'Darkflame cannon & Warpshock harpoon',
          rep: ['Brimstone volcano lance', 'Ectoplasma decimator'],
          w: [
            'Darkflame cannon|r|18|D6+6|?|10|-2|2|Torrent, Ignores Cover',
            'Warpshock harpoon|r|18|1|2|24|-6|12|DW, Anti-Monster 4+, Anti-Vehicle 4+'
          ]
        }
      ]
    },
    'War Dog Stalker': {
      sq: [
        { n: 'Daemonbreath spear & Reaper chaintalon', rep: ['Avenger chaincannon', 'Slaughterclaw'], w: ['Daemonbreath spear|r|18|2|3|12|-4|D6|Melta 4', 'Reaper chaintalon (Strike)|m||4|3|10|-3|3|'] }
      ]
    },
    'War Dog Brigand': {
      sq: [
        { n: 'Havoc multi-launcher', rep: ['Diabolus heavy stubber'], w: ['Havoc multi-launcher|r|48|D6|2|5|0|1|BL IND'] }
      ]
    }
  };

  var FNP = {
    'Knight Abominant': 5
  };

  var ROLES = {
    screen: [],
    artillery: [],
    gunline: ['Knight Desecrator', 'Knight Despoiler', 'Knight Tyrant', 'War Dog Brigand', 'War Dog Executioner']
  };

  var AI_ROLE = {
    'Knight Abominant': 'hybrid',
    'Knight Desecrator': 'gunline',
    'Knight Rampager': 'melee',
    'Knight Ruinator': 'hybrid',
    'Knight Despoiler': 'gunline',
    'Knight Tyrant': 'gunline',
    'War Dog Brigand': 'gunline',
    'War Dog Karnivore': 'melee',
    'War Dog Stalker': 'hybrid',
    'War Dog Huntsman': 'hybrid',
    'War Dog Executioner': 'gunline'
  };

  var ARMYRULE = {
    t: 'Harbingers of Dread & Super-heavy Walker',
    d: 'Enemy units within 9" suffer Deathly Terror (-1 Leadership). Unlock progressive Dread abilities in Battle Rounds 1, 3 and 5 (+1 extra in Round 1 with Traitoris Lance): Darkness, Doom, Despair, Dismay, Delirium, and Dominion (+3" Aura range).',
    l: [
      ['Darkness', 'Chaos Knights models have Stealth (Benefit of Cover vs ranged attacks).'],
      ['Doom & Despair', '+1 to Wound vs Battle-shocked enemies; cumulative -1 Ld within Dread Aura.'],
      ['Dismay, Delirium & Dominion', 'Force Battle-shock below Starting Strength, D3 MW on failed test Below Half, +3" Aura range.']
    ]
  };

  function ckRadius(kw) {
    return /Titanic/i.test(kw || '') ? 2.55 : 1.97;
  }

  function activeDreads(side, round) {
    if (!U.isFaction(side, 'chaosknights')) return {};
    if (U.hasDet(side, 'Traitoris Lance')) {
      return { darkness: true, doom: true, despair: true, dismay: true, delirium: true, dominion: true };
    }
    if (side.ckDreads && Object.keys(side.ckDreads).length) return side.ckDreads;
    var r = round || 1;
    var out = { darkness: true, dismay: true };
    if (r >= 2) { out.doom = true; out.despair = true; }
    if (r >= 4) { out.delirium = true; out.dominion = true; }
    return out;
  }

  function dreadAuraRange(side, round, baseR) {
    var d = activeDreads(side, round);
    return (baseR != null ? baseR : 9) + (d.dominion ? 3 : 0);
  }

  function isInEnemyDreadAura(target, ctx) {
    if (!target || !ctx || target.status !== 'placed') return false;
    var opp = 1 - target.p;
    var side = ctx.arm && ctx.arm[opp];
    if (!U.isFaction(side, 'chaosknights')) return false;
    var lim = dreadAuraRange(side, U.roundOf(ctx), 9);
    return (ctx.units || []).some(function (u) {
      return u && u.p === opp && u.status === 'placed' && U.unitDist(u, target, ctx) <= lim + 1e-9;
    });
  }

  var hooks = {
    DREAD_ABILITIES: DREAD_ABILITIES,
    activeDreads: activeDreads,
    dreadAuraRange: dreadAuraRange,
    isInEnemyDreadAura: isInEnemyDreadAura,

    onTargetLdMod: function (t, ctx) {
      if (!isInEnemyDreadAura(t, ctx)) return 0;
      var side = ctx && ctx.arm && ctx.arm[1 - t.p];
      var d = activeDreads(side, U.roundOf(ctx));
      // Deathly Terror (+1 to Ld target) + Despair (+1 cumulative)
      return 1 + (d.despair ? 1 : 0);
    },

    onMoveMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosknights')) return 0;
      return (U.hasDet(side, 'Infernal Lance') && u.maleficRound === U.roundOf(ctx) && u.maleficChoice === 'hunger') ? 3 : 0;
    },

    onChargeMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'chaosknights')) return 0;
      if (U.hasDet(side, 'Hunting Warpack') && /War Dog/i.test(u.kw || '') &&
          U.hasEnemyWithin(u, 12, function (e) { return e.bs || U.isBelowStarting(e, ctx); }, ctx)) {
        return 1;
      }
      return 0;
    },

    canChargeReroll: function (u) {
      return !!(u && u.name === 'War Dog Karnivore');
    },

    canMoveThroughEnemies: function (u) {
      return !!(u && /Titanic/i.test(u.kw || ''));
    },

    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = u.name === 'Knight Abominant' ? 5 : null;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'chaosknights') && U.hasDet(side, 'Infernal Lance') &&
          u.maleficRound === U.roundOf(ctx) && u.maleficChoice === 'fortitude') {
        best = U.minVal(best, 6);
      }
      return best;
    },

    onOcMod: function (u, val, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      var out = val;
      if (U.isFaction(side, 'chaosknights') && U.hasDet(side, 'Lords of Dread') && /Character/i.test(u.kw || '')) {
        out += 2;
      }
      if (u && u.models && u.models[0] && u.models[0].w != null) {
        var wCur = u.models[0].w;
        var mx = U.maxWounds(u, u.models[0], ctx);
        if (wCur <= Math.ceil(mx / 3)) {
          out = Math.max(1, out - (/Titanic/i.test(u.kw || '') ? 5 : 3));
        }
      }
      return out;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uCK = U.isFaction(uSide, 'chaosknights');
      var tCK = U.isFaction(tSide, 'chaosknights');
      if (!uCK && !tCK) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var round = U.roundOf(ctx);
      var dmin = U.unitDist(u, t, ctx);

      if (uCK) {
        var dreads = activeDreads(uSide, round);
        var aura9 = dreadAuraRange(uSide, round, 9);

        // Harbingers of Dread — Doom (+1 to Wound vs Battle-shocked targets)
        if (dreads.doom && t.bs) {
          S.wm += 1;
          S.cw.push(['ok', 'Harbingers of Dread (Doom): +1 to Wound against a Battle-shocked target.']);
        }

        // 11e Plunging Fire (22.05) — Towering within 12"
        if (sh && /Towering/i.test(u.kw || '') && dmin <= 12 + 1e-9 && !/Aircraft/i.test(t.kw || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Plunging Fire (22.05): Towering model within 12" (+1 to Hit).']);
        }

        // Infernal Lance — Malefic Surge (Diabolic Power: [Lethal Hits] or [Sustained Hits 1])
        if (U.hasDet(uSide, 'Infernal Lance') && u.maleficRound === round) {
          if (u.maleficChoice === 'diabolic_lh') {
            S.lh = true;
            S.kx = ((S.kx || '') + ' LH').trim();
            S.ch.push(['ok', 'Malefic Surge (Diabolic Power): weapons gain [Lethal Hits].']);
          } else if (u.maleficChoice === 'diabolic_sh') {
            S.sh = Math.max(S.sh || 0, 1);
            S.kx = ((S.kx || '') + ' SH1').trim();
            S.ch.push(['ok', 'Malefic Surge (Diabolic Power): weapons gain [Sustained Hits 1].']);
          }
        }

        // Houndpack Lance — Marked Prey ([Sustained Hits 1] for War Dogs vs Marked Prey)
        if (/War Dog/i.test(u.kw || '') && U.hasDet(uSide, 'Houndpack Lance') && uSide.markedPreyId === t.id) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Marked Prey (Houndpack Lance): War Dog gains [Sustained Hits 1].']);
        }

        // Helhunt Lance — Masters of the Pack (+1 Hit vs closest / hunted target for War Dogs)
        if (/War Dog/i.test(u.kw || '') && U.hasDet(uSide, 'Helhunt Lance') &&
            U.hasFriendlyWithin(u, 12, function (z) { return /Abhorrent/i.test(z.kw || ''); }, ctx, false)) {
          S.r1 = true;
          S.ch.push(['ok', 'Masters of the Pack (Helhunt Lance): War Dog re-rolls Hit rolls of 1 near Abhorrent master.']);
        }

        // Bastions of Tyranny — Annihilate the Unworthy (v1.3: +1 to Hit vs targets Below Starting Strength)
        if (U.hasDet(uSide, 'Bastions of Tyranny') && u.name === 'Knight Tyrant' && U.isBelowStarting(t, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Annihilate the Unworthy (Bastions of Tyranny): +1 to Hit against target Below Starting Strength.']);
        }

        // Abhorrent Auras on War Dogs
        if (/War Dog/i.test(u.kw || '')) {
          if (sh && U.hasFriendlyWithin(u, aura9, 'Knight Desecrator', ctx, false)) {
            S.r1 = true;
            S.ch.push(['ok', 'Taskmaster (Knight Desecrator Aura): War Dog re-rolls ranged Hit rolls of 1.']);
          }
          if (me && U.hasFriendlyWithin(u, aura9, 'Knight Rampager', ctx, false)) {
            S.r1 = true;
            S.ch.push(['ok', 'Frenzied Rampage (Knight Rampager Aura): War Dog re-rolls melee Hit rolls of 1.']);
          }
          if (U.isClosestEligible(u, t, dmin, ctx) && U.hasFriendlyWithin(u, aura9, 'Knight Ruinator', ctx, false)) {
            S.ap += 1;
            S.cs.push(['bad', 'Close-range Killers (Knight Ruinator Aura): War Dog improves AP by 1 vs closest target.']);
          }
        }

        // Datasheet Abilities
        if (me && u.name === 'Knight Rampager' && u.chg) {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Bloodlust (Knight Rampager): melee weapons gain [Devastating Wounds] on the Charge.']);
        }
        if (u.name === 'Knight Ruinator' && (u.victimId === t.id || (!u.victimId && /Vehicle|Monster|Character/i.test(t.kw || '')))) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Methodical Destruction (Knight Ruinator): re-roll Hit rolls of 1 and Wound rolls of 1.']);
        }
        if (u.name === 'Knight Despoiler') {
          S.r1 = true;
          S.ch.push(['ok', 'Dread Dominion (Knight Despoiler): re-roll Hit rolls of 1.']);
        }
        if (sh && u.name === 'Knight Desecrator' && /Monster|Vehicle/i.test(t.kw || '')) {
          if (S.hm < 0) S.hm = 0;
          if (S.wm < 0) S.wm = 0;
          S.ch.push(['ok', 'Obsessive Ruthlessness: ignores negative Hit & Wound modifiers vs Monster/Vehicle.']);
        }
        if (sh && u.name === 'War Dog Brigand' && U.unitOnObj(t, ctx)) {
          U.stripCover(S, 'Brigand: [Ignores Cover] against target on Objective Marker.');
        }
        if (u.name === 'War Dog Stalker' && !U.hasEnemyWithin(t, 6, function (other) { return other.id !== t.id; }, ctx)) {
          // Note: check isolation among target's own friendly units
          var isolated = !(ctx && Array.isArray(ctx.units) && ctx.units.some(function (ally) {
            return ally && ally.p === t.p && ally.id !== t.id && ally.status === 'placed' && U.unitDist(t, ally, ctx) <= 6 + 1e-9;
          }));
          if (isolated) {
            S.wm += 1;
            S.cw.push(['ok', 'Stalker: +1 to Wound against isolated enemy unit (>6" from allies).']);
          }
        }
        if (u.name === 'War Dog Huntsman' && /Monster|Vehicle/i.test(t.kw || '')) {
          S.wr1 = true;
          S.cw.push(['ok', 'Huntsman: re-roll Wound rolls of 1 vs Monster/Vehicle.']);
        }
        if (u.name === 'War Dog Executioner' && U.isBelowHalf(t, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Executioner: +1 to Hit vs target Below Half-strength.']);
        }
      }

      if (tCK) {
        var tDreads = activeDreads(tSide, round);
        var aura6 = dreadAuraRange(tSide, round, 6);

        // Ion Shields (5+ ranged Invulnerable Save) OR Malefic Surge Unnatural Fortitude (5++ in any phase)
        var fortActive = U.hasDet(tSide, 'Infernal Lance') && t.maleficRound === round && t.maleficChoice === 'fortitude';
        if ((sh || fortActive) && S.inv > 5) {
          S.inv = 5;
          S.cs.push(['ok', fortActive ? 'Unnatural Fortitude (Malefic Surge): 5+ Invulnerable Save & 6+ FNP.' : 'Ion Shields: 5+ Invulnerable Save vs ranged attacks.']);
        }

        // Harbingers of Dread — Darkness (v1.3: Stealth beyond 12" = Benefit of Cover vs ranged, immune to [Ignores Cover])
        if (sh && tDreads.darkness && dmin > 12 + 1e-9) {
          S.hasStealth = true;
          if (!S.cannotHaveCover) S.cv = 1;
          S.ch.push(['bad', 'Harbingers of Dread (Darkness): Stealth beyond 12" grants Benefit of Cover (-1 BS).']);
        }

        // Knight Tyrant — Infernal Aegis (6" Benefit of Cover aura for War Dogs)
        if (sh && /War Dog/i.test(t.kw || '') && !S.cv && !S.ignoresCover &&
            U.hasFriendlyWithin(t, aura6, 'Knight Tyrant', ctx, false)) {
          S.cv = 1;
          S.ch.push(['bad', 'Infernal Aegis (Knight Tyrant Aura): War Dog gains Benefit of Cover (-1 BS).']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('chaosknights', {
    name: 'Chaos Knights',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    AB: AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    MAXM: MAXM,
    ALT: ALT,
    FNP: FNP,
    fnp: FNP,
    ARMYRULE: ARMYRULE,
    radiusFn: ckRadius,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);