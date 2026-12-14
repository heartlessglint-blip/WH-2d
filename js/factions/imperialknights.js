// js/factions/imperialknights.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/imperialknights.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  // Ensure Lance & TL keywords exist regardless of faction script load order
  if (typeof WH.registerKeyword === 'function') {
    if (!(WH.keywords && WH.keywords.Lance)) {
      WH.registerKeyword('Lance', {
        label: 'Lance',
        pattern: /\bLance\b/gi,
        priority: 72,
        onWoundMods: function (state, ctx) {
          if (ctx && ctx.c && ctx.c.kind === 'melee' && ctx.u && ctx.u.chg) {
            state.wm = (state.wm || 0) + 1;
            state.cw = (state.cw || []).concat([['ok', 'Lance: +1 to Wound (unit charged this turn).']]);
          }
        }
      });
    }
    if (!(WH.keywords && WH.keywords.TL)) {
      WH.registerKeyword('TL', {
        label: 'Twin-linked',
        pattern: /\b(?:TL|[Tt]win-[Ll]inked)\b/g,
        shortPattern: /\bTL\b/g,
        priority: 72,
        onWoundMods: function (state) { state.wra = true; }
      });
    }
  }

  var DETS = [
    'Valourstrike Lance',
    'Spearhead-At-Arms',
    'Gate Warden Lance',
    'Freeblade Company',
    'Questoris Companions',
    'Questor Forgepact',
    'Dominus Foebreakers',
    'Throne-Bonded Outriders'
  ];

  var UNITS = [
    // Epic Hero
    'Canis Rex|415|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Epic Hero, Imperium|M10 T11 Sv3+ W26 Ld5+ OC10',

    // Questoris & Agile Titanic Characters
    'Knight Paladin|375|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    // TODO(11e-verify): Confirm exact MFM v4.0 points for Errant, Gallant, Warden, Preceptor & Destrier
    'Knight Errant|375|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Crusader|395|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Gallant|365|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M12 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Warden|380|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Preceptor|365|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Defender|385|1|Vehicle, Walker, Titanic, Towering, Questoris, Character, Imperium|M10 T11 Sv3+ W26 Ld6+ OC10',
    'Knight Destrier|355|1|Vehicle, Walker, Titanic, Towering, Character, Imperium|M12 T11 Sv3+ W24 Ld6+ OC10',

    // Dominus Characters
    'Knight Castellan|425|1|Vehicle, Walker, Titanic, Towering, Dominus, Character, Imperium|M8 T12 Sv2+ W28 Ld6+ OC10',
    'Knight Valiant|390|1|Vehicle, Walker, Titanic, Towering, Dominus, Character, Imperium|M8 T12 Sv2+ W28 Ld6+ OC10',

    // Armigers
    // TODO(11e-verify): Confirm exact MFM v4.0 points for Armiger Warglaive & Armiger Helverin
    'Armiger Warglaive|140|1|Vehicle, Walker, Battleline, Armiger, Imperium|M12 T9 Sv3+ W14 Ld7+ OC6',
    'Armiger Helverin|135|1|Vehicle, Walker, Battleline, Armiger, Imperium|M12 T9 Sv3+ W14 Ld7+ OC6'
  ].join('\n');

  var WEAPONS = [
    // Canis Rex
    'Canis Rex|Las-impulsor (high-intensity)|r|24|D6|2|14|-4|4|BL SH1',
    'Canis Rex|Las-impulsor (low-intensity)|r|36|2D6|2|7|-1|2|BL SH1',
    'Canis Rex|Questoris multi-laser|r|36|4|2|6|0|1|SH1',
    "Canis Rex|Freedom's Hand (Strike)|m||5|2|20|-3|9|SH1",
    "Canis Rex|Freedom's Hand (Sweep)|m||10|2|10|-2|3|SH1",

    // Knight Paladin
    'Knight Paladin|Rapid-fire battle cannon|r|72|D6+3|3|10|-1|3|BL RF 3',
    'Knight Paladin|Questoris heavy stubber (x2)|r|36|6|3|4|-1|1|RF 3',
    'Knight Paladin|Reaper chainsword (Strike)|m||5|3|14|-4|6|',
    'Knight Paladin|Reaper chainsword (Sweep)|m||15|3|9|-3|2|',

    // Knight Errant
    'Knight Errant|Thermal cannon|r|24|2D3|3|12|-4|D6|BL Melta 6',
    'Knight Errant|Meltagun|r|12|1|3|9|-4|D6|Melta 2',
    'Knight Errant|Thunderstrike gauntlet (Strike)|m||5|3|20|-3|8|',
    'Knight Errant|Thunderstrike gauntlet (Sweep)|m||10|3|10|-2|3|',

    // Knight Crusader
    'Knight Crusader|Avenger gatling cannon|r|36|18|3|6|-2|2|',
    'Knight Crusader|Thermal cannon|r|24|2D3|3|12|-4|D6|BL Melta 6',
    'Knight Crusader|Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Knight Crusader|Meltagun|r|12|1|3|9|-4|D6|Melta 2',
    'Knight Crusader|Titanic feet|m||4|4|8|-1|2|',

    // Knight Gallant
    'Knight Gallant|Meltagun|r|12|1|3|9|-4|D6|Melta 2',
    'Knight Gallant|Reaper chainsword (Strike)|m||6|2|14|-4|6|',
    'Knight Gallant|Reaper chainsword (Sweep)|m||18|2|9|-3|2|',
    'Knight Gallant|Thunderstrike gauntlet (Strike)|m||6|2|20|-3|8|',
    'Knight Gallant|Thunderstrike gauntlet (Sweep)|m||12|2|10|-2|3|',

    // Knight Warden
    'Knight Warden|Avenger gatling cannon|r|36|18|3|6|-2|2|',
    'Knight Warden|Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Knight Warden|Meltagun|r|12|1|3|9|-4|D6|Melta 2',
    'Knight Warden|Reaper chainsword (Strike)|m||5|3|14|-4|6|',
    'Knight Warden|Reaper chainsword (Sweep)|m||15|3|9|-3|2|',

    // Knight Preceptor
    'Knight Preceptor|Las-impulsor (high-intensity)|r|24|D6|3|14|-4|4|BL',
    'Knight Preceptor|Las-impulsor (low-intensity)|r|36|2D6|3|7|-1|2|BL',
    'Knight Preceptor|Questoris multi-laser|r|36|4|3|6|0|1|',
    'Knight Preceptor|Thunderstrike gauntlet (Strike)|m||5|3|20|-3|8|',
    'Knight Preceptor|Thunderstrike gauntlet (Sweep)|m||10|3|10|-2|3|',

    // Knight Defender (11e)
    'Knight Defender|Conversion beam obliterator|r|48|3|3|14|-3|4|BL',
    'Knight Defender|Plasma executor (standard)|r|36|D6+3|3|9|-3|2|BL',
    'Knight Defender|Plasma executor (supercharge)|r|36|D6+3|3|10|-4|3|BL HZ',
    'Knight Defender|Twin incendine combustor|r|12|D6|?|6|-1|1|Torrent, Ignores Cover, TL',
    'Knight Defender|Phosphor blaster|r|24|2|3|5|-1|1|RF, Ignores Cover',
    'Knight Defender|Titanic feet|m||4|4|8|-1|2|',

    // Knight Destrier (11e Faction Pack)
    'Knight Destrier|Chastiser gatling cannon|r|24|12|3|6|-1|2|Assault',
    'Knight Destrier|Frag bombard|r|24|D6+3|3|7|-1|2|Assault BL RF 3',
    'Knight Destrier|Questoris heavy stubber|r|36|3|3|4|-1|1|Assault RF 3',
    'Knight Destrier|Titanic feet|m||4|3|8|-1|2|',

    // Knight Castellan
    'Knight Castellan|Plasma decimator (standard)|r|48|D6+3|3|9|-3|2|BL',
    'Knight Castellan|Plasma decimator (supercharge)|r|48|D6+3|3|10|-4|3|BL HZ',
    'Knight Castellan|Volcano lance|r|72|D3|3|18|-5|D6+8|BL',
    'Knight Castellan|Twin siegebreaker cannon|r|48|D6|3|6|0|1|BL TL',
    'Knight Castellan|Shieldbreaker missile (x2)|r|72|2|3|12|-6|D6+1|DW',
    'Knight Castellan|Twin meltagun (x2)|r|12|2|3|9|-4|D6|Melta 2, TL',
    'Knight Castellan|Titanic feet|m||4|4|8|-1|2|',

    // Knight Valiant
    'Knight Valiant|Thundercoil harpoon|r|18|1|2|24|-6|12|DW, Anti-Monster 4+, Anti-Vehicle 4+',
    'Knight Valiant|Conflagration cannon|r|18|D6+6|?|10|-2|2|Torrent, Ignores Cover',
    'Knight Valiant|Twin siegebreaker cannon|r|48|D6|3|6|0|1|BL TL',
    'Knight Valiant|Shieldbreaker missile (x2)|r|72|2|3|12|-6|D6+1|DW',
    'Knight Valiant|Twin meltagun (x2)|r|12|2|3|9|-4|D6|Melta 2, TL',
    'Knight Valiant|Titanic feet|m||4|4|8|-1|2|',

    // Armigers
    'Armiger Warglaive|Thermal spear|r|18|2|3|12|-4|D6|Melta 4',
    'Armiger Warglaive|Questoris heavy stubber|r|36|3|3|4|-1|1|RF 3',
    'Armiger Warglaive|Reaper chain-cleaver (Strike)|m||4|3|10|-3|3|',
    'Armiger Warglaive|Reaper chain-cleaver (Sweep)|m||8|3|8|-2|1|',
    'Armiger Helverin|Armiger autocannons (x2)|r|48|8|3|9|-1|3|Anti-Fly 2+',
    'Armiger Helverin|Questoris heavy stubber|r|36|3|3|4|-1|1|RF 3',
    'Armiger Helverin|Armoured feet|m||4|3|6|0|1|'
  ].join('\n');

  var OATH_DEEDS = {
    lay_low_tyrant: {
      id: 'lay_low_tyrant',
      name: 'Lay Low the Tyrant',
      desc: 'Select 1 enemy Character at battle start; fulfilled when that Character is destroyed (+2 CP & Honoured).'
    },
    reclaim_realm: {
      id: 'reclaim_realm',
      name: 'Reclaim the Realm',
      desc: 'Fulfilled at the end of your opponent\u2019s turn if you control more Objective Markers than your opponent (+2 CP & Honoured).'
    },
    reap_tally: {
      id: 'reap_tally',
      name: 'Reap a Great Tally',
      desc: 'Fulfilled at the end of a battle round if enemy units destroyed that round exceed the battle round number (+2 CP & Honoured).'
    }
  };

  var OATH_QUALITIES = {
    martial_valour: {
      id: 'martial_valour',
      name: 'Martial Valour',
      desc: 'Code Chivalric models re-roll Hit rolls of 1 and Wound rolls of 1 when shooting or fighting.'
    },
    eager_challenge: {
      id: 'eager_challenge',
      name: 'Eager for the Challenge',
      desc: 'Code Chivalric models add +2" to Move and +1 to Advance and Charge rolls.'
    },
    unsullied_legacy: {
      id: 'unsullied_legacy',
      name: 'Unsullied Legacy',
      desc: 'Code Chivalric models improve Objective Control by +2 and Leadership by 1.'
    }
  };

  var BONDSMAN_EFFECTS = {
    'Knight Paladin': { id: 'paladin', label: "Paladin's Duty ([Lethal Hits] & melee [Lance])" },
    'Knight Errant': { id: 'errant', label: "Errant's Duty ([Assault] & Charge after Advance)" },
    'Knight Crusader': { id: 'crusader', label: "Crusader's Duty (+1 to ranged Hit rolls)" },
    'Knight Gallant': { id: 'gallant', label: "Gallant's Duty (re-roll Charge & melee Hit rolls)" },
    'Knight Warden': { id: 'warden', label: "Warden's Duty (-1 incoming Damage, min 1)" },
    'Knight Preceptor': { id: 'preceptor', label: "Preceptor's Duty (re-roll melee Wound rolls of 1)" },
    'Knight Defender': { id: 'defender', label: "Defender's Duty (-1 incoming Damage, min 1)" }
  };

  var AB = {
    'Canis Rex': [
      'Chainbreaker: Critical Hits on unmodified 5+ with Sustained Hits 1. Once per battle, clear Battle-shock on a friendly Imperium unit within 12".',
      'Legendary Freeblade: Once per turn, reduce the CP cost of a Stratagem targeting Canis Rex by 1 CP. Ion Shields (5+ ranged Invulnerable Save).'
    ],
    'Knight Paladin': [
      'Paladin\u2019s Duty (Bondsman 12"): Target Armiger gains [Lethal Hits] on all weapons and [Lance] on melee weapons.',
      'Seasoned Noble: Ranged attacks targeting the closest eligible target improve AP by 1. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Errant': [
      'Errant\u2019s Duty (Bondsman 12"): Target Armiger\u2019s ranged weapons gain [Assault] and it may declare a Charge after Advancing.',
      'Aggressive Assault: +1 to Hit on ranged attacks targeting the closest eligible enemy. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Crusader': [
      'Crusader\u2019s Duty (Bondsman 12"): Target Armiger adds +1 to ranged Hit rolls.',
      'Punishing Salvoes: If this model Remained Stationary this turn, its ranged weapons gain [Sustained Hits 1]. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Gallant': [
      'Gallant\u2019s Duty (Bondsman 12"): Target Armiger re-rolls Charge rolls and melee Hit rolls.',
      'Martial Pride: Subtract 1 from incoming melee Hit rolls targeting this model. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Warden': [
      'Warden\u2019s Duty (Bondsman 12"): Subtract 1 from the Damage of attacks allocated to the bonded Armiger (min 1).',
      'Thin Their Ranks: Avenger gatling cannon gains [Devastating Wounds] against non-Monster/Vehicle Infantry. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Preceptor': [
      'Preceptor\u2019s Duty (Bondsman 12"): Target Armiger re-rolls melee Wound rolls of 1 (all Wound rolls vs Character units). Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Defender': [
      'Defender\u2019s Duty (Bondsman 12"): Subtract 1 from the Damage of attacks allocated to the bonded Armiger (min 1).',
      'Conversion Beam & Void Dome: Conversion beam scores Critical Hits on 4+ beyond 18"; 4+ ranged Invulnerable Save.'
    ],
    'Knight Destrier': [
      'Saturation Fire: Ranged attacks targeting enemies within range of an Objective Marker gain [Ignores Cover]. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Castellan': [
      'Ion Aegis (6" Aura): Friendly Armiger models within 6" gain the Benefit of Cover against ranged attacks.',
      'Titan Hunter: Re-roll Damage rolls of 1 (+1 avg efficiency) against Monster and Vehicle targets. Ion Shields (5+ ranged Invuln).'
    ],
    'Knight Valiant': [
      'Ion Aegis (6" Aura): Friendly Armiger models within 6" gain the Benefit of Cover against ranged attacks. Ion Shields (5+ ranged Invuln).'
    ],
    'Armiger Warglaive': [
      'Impetuous Glory: On a turn in which this model charged, add +1 Attack to Reaper chain-cleaver (Strike) and +2 Attacks to (Sweep). Ion Shields (5+ ranged Invuln).'
    ],
    'Armiger Helverin': [
      'Suppression Fire: Ranged hits suppress an enemy unit (-1 to Hit until your next turn). Ion Shields (5+ ranged Invuln).'
    ]
  };

  var DB = {
    'Valourstrike Lance': 'Bold Gallantry: When an Imperial Knights unit Advances, its ranged weapons gain [ASSAULT] until end of turn.',
    'Spearhead-At-Arms': 'Knightly Teachings: Armigers are Battleline; Bondsman range increases to 15" and each Questoris model may affect up to 2 Armigers.',
    'Gate Warden Lance': 'Dauntless Defenders: Imperial Knights within range of controlled Objectives score Critical Hits on unmodified 5+.',
    'Freeblade Company': 'Knights of Legend: Friendly Imperial Knights re-roll a Hit roll of 1 or Wound roll of 1 when attacking.',
    'Questoris Companions': 'Heroes of Legend: Once Honoured, unlock a second Code Chivalric Quality and gain +1 CP on additional Deeds.',
    'Questor Forgepact': 'Cogbound Alliance: Friendly Imperial Knights regain 1 lost wound in your Command phase.',
    'Dominus Foebreakers': 'Rain of Devastation: Friendly Dominus Knights add +1 to Hit rolls against targets inside a terrain area.',
    'Throne-Bonded Outriders': 'Driven from Their Lairs: Friendly Armiger units add +1" to Move and gain [IGNORES COVER] against enemies on Objectives.'
  };

  var DET = {
    'Valourstrike Lance': 'Bold Gallantry',
    'Spearhead-At-Arms': 'Knightly Teachings',
    'Gate Warden Lance': 'Dauntless Defenders',
    'Freeblade Company': 'Knights of Legend',
    'Questoris Companions': 'Heroes of Legend',
    'Questor Forgepact': 'Cogbound Alliance',
    'Dominus Foebreakers': 'Rain of Devastation',
    'Throne-Bonded Outriders': 'Driven from Their Lairs'
  };

  var DPC = {
    'Freeblade Company': 3,
    'Questoris Companions': 3,
    'Valourstrike Lance': 2,
    'Spearhead-At-Arms': 2,
    'Gate Warden Lance': 2,
    'Questor Forgepact': 1,
    'Dominus Foebreakers': 1,
    'Throne-Bonded Outriders': 1
  };

  var MAXM = {
    'Armiger Warglaive': 3,
    'Armiger Helverin': 3
  };

  var ALT = {
    'Knight Paladin': {
      md: [
        {
          g: 'Carapace Weapon',
          cap: 1,
          o: [
            { n: 'Stormspear rocket pod', slot: 'r', w: ['Stormspear rocket pod|r|48|3|3|9|-2|D6|'] },
            { n: 'Ironstorm missile pod', slot: 'r', w: ['Ironstorm missile pod|r|48|D6+1|3|5|0|1|BL IND'] },
            { n: 'Twin Icarus autocannon', slot: 'r', w: ['Twin Icarus autocannon|r|48|3|3|7|-1|2|Anti-Fly 2+, TL'] }
          ]
        }
      ]
    },
    'Knight Crusader': {
      sq: [
        {
          n: 'Rapid-fire battle cannon & Heavy stubber',
          rep: ['Thermal cannon'],
          w: ['Rapid-fire battle cannon|r|72|D6+3|3|10|-1|3|BL RF 3', 'Questoris heavy stubber|r|36|3|3|4|-1|1|RF 3']
        }
      ],
      md: [
        {
          g: 'Carapace Weapon',
          cap: 1,
          o: [
            { n: 'Stormspear rocket pod', slot: 'r', w: ['Stormspear rocket pod|r|48|3|3|9|-2|D6|'] },
            { n: 'Ironstorm missile pod', slot: 'r', w: ['Ironstorm missile pod|r|48|D6+1|3|5|0|1|BL IND'] }
          ]
        }
      ]
    },
    'Armiger Warglaive': {
      sq: [
        { n: 'Meltagun (carapace)', rep: ['Questoris heavy stubber'], w: ['Meltagun|r|12|1|3|9|-4|D6|Melta 2'] }
      ]
    }
  };

  var ROLES = {
    screen: [],
    artillery: [],
    gunline: ['Knight Crusader', 'Knight Castellan', 'Knight Defender', 'Armiger Helverin']
  };

  var AI_ROLE = {
    'Canis Rex': 'hybrid',
    'Knight Paladin': 'hybrid',
    'Knight Errant': 'hybrid',
    'Knight Crusader': 'gunline',
    'Knight Gallant': 'melee',
    'Knight Warden': 'hybrid',
    'Knight Preceptor': 'hybrid',
    'Knight Defender': 'gunline',
    'Knight Destrier': 'hybrid',
    'Knight Castellan': 'gunline',
    'Knight Valiant': 'hybrid',
    'Armiger Warglaive': 'hybrid',
    'Armiger Helverin': 'gunline'
  };

  var ARMYRULE = {
    t: 'Code Chivalric, Bondsman & Super-heavy Walker',
    d: 'Swear an Oath (1 Deed + 1 Quality) before battle. All Code Chivalric models gain the active Quality; fulfilling your Deed makes your army Honoured and awards +2 CP. Questoris Knights grant Bondsman buffs to friendly Armigers within 12" in the Command phase.',
    l: [
      ['Martial Valour (Quality)', 'Re-roll Hit rolls of 1 and Wound rolls of 1 in shooting and melee.'],
      ['Eager for the Challenge (Quality)', '+2" Move and +1 to Advance and Charge rolls.'],
      ['Unsullied Legacy (Quality)', '+2 Objective Control and improve Leadership by 1.']
    ]
  };

  function ikRadius(kw) {
    return /Titanic/i.test(kw || '') ? 2.55 : 1.97;
  }

  function hasQuality(side, qId) {
    if (!U.isFaction(side, 'imperialknights')) return false;
    var primary = side.ikQuality || 'martial_valour';
    if (primary === qId) return true;
    return !!(side.ikHonoured && U.hasDet(side, 'Questoris Companions') && side.ikExtraQuality === qId);
  }

  function activeBondsmanOn(u, ctx) {
    if (!u || !/Armiger/i.test(u.kw || '')) return null;
    var r = U.roundOf(ctx);
    return u.bondsmanRound === r ? (u.bondsmanType || null) : null;
  }

  var hooks = {
    OATH_DEEDS: OATH_DEEDS,
    OATH_QUALITIES: OATH_QUALITIES,
    BONDSMAN_EFFECTS: BONDSMAN_EFFECTS,
    hasQuality: hasQuality,
    activeBondsmanOn: activeBondsmanOn,

    onMoveMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'imperialknights')) return 0;
      var mod = 0;
      if (hasQuality(side, 'eager_challenge')) mod += 2;
      if (U.hasDet(side, 'Throne-Bonded Outriders') && /Armiger/i.test(u.kw || '')) mod += 1;
      return mod;
    },

    onAdvanceMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'imperialknights') && hasQuality(side, 'eager_challenge') ? 1 : 0;
    },

    onChargeMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'imperialknights') && hasQuality(side, 'eager_challenge') ? 1 : 0;
    },

    canShootAfterAdvance: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'imperialknights')) return false;
      return U.hasDet(side, 'Valourstrike Lance') || activeBondsmanOn(u, ctx) === 'errant';
    },

    canChargeAfterAdvance: function (u, ctx) {
      return activeBondsmanOn(u, ctx) === 'errant';
    },

    canChargeReroll: function (u, ctx) {
      return activeBondsmanOn(u, ctx) === 'gallant';
    },

    canMoveThroughEnemies: function (u) {
      return !!(u && /Titanic/i.test(u.kw || ''));
    },

    onFnpMod: function (u, isMW, ctx) {
      if (!u || !/Armiger/i.test(u.kw || '')) return null;
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'imperialknights')) return null;
      return U.hasFriendlyWithin(u, 6, function (z) { return /Dominus/i.test(z.kw || ''); }, ctx, false) ? 6 : null;
    },

    onStratCost: function () { return 0; },

    onLdMod: function (u, val, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'imperialknights') && hasQuality(side, 'unsullied_legacy') ? Math.max(2, val - 1) : val;
    },

    onOcMod: function (u, val, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      var out = val;
      if (U.isFaction(side, 'imperialknights') && hasQuality(side, 'unsullied_legacy')) out += 2;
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
      var uIK = U.isFaction(uSide, 'imperialknights');
      var tIK = U.isFaction(tSide, 'imperialknights');
      if (!uIK && !tIK) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var dmin = U.unitDist(u, t, ctx);
      S.critHit = R.critHit || 6;

      if (uIK) {
        var bm = activeBondsmanOn(u, ctx);

        // Code Chivalric: Martial Valour OR Freeblade Company (Knights of Legend)
        if (hasQuality(uSide, 'martial_valour') || U.hasDet(uSide, 'Freeblade Company')) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', hasQuality(uSide, 'martial_valour')
            ? 'Code Chivalric (Martial Valour): re-roll Hit rolls of 1 and Wound rolls of 1.'
            : 'Knights of Legend (Freeblade Company): re-roll Hit rolls of 1 and Wound rolls of 1.']);
        }

        // 11e Plunging Fire (22.05) — Towering within 12"
        if (sh && /Towering/i.test(u.kw || '') && dmin <= 12 + 1e-9 && !/Aircraft/i.test(t.kw || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Plunging Fire (22.05): Towering model within 12" (+1 to Hit).']);
        }

        // Valourstrike Lance — Bold Gallantry ([Assault] on Advance)
        if (sh && U.hasDet(uSide, 'Valourstrike Lance') && u.mv && u.mv.type === 'Advance') {
          S.kx = ((S.kx || '') + ' Assault').trim();
        }

        // Gate Warden Lance — Dauntless Defenders (Crit Hits on 5+ while on an Objective)
        if (U.hasDet(uSide, 'Gate Warden Lance') && U.unitOnObj(u, ctx)) {
          S.critHit = Math.min(S.critHit, 5);
          S.ch.push(['ok', 'Dauntless Defenders (Gate Warden Lance): Critical Hits on 5+ while holding an Objective.']);
        }

        // Dominus Foebreakers — Rain of Devastation (+1 Hit vs target in terrain)
        if (/Dominus/i.test(u.kw || '') && U.hasDet(uSide, 'Dominus Foebreakers') &&
            ctx && typeof ctx.targetInRuinOrCrater === 'function' && ctx.targetInRuinOrCrater(t)) {
          S.hm += 1;
          S.ch.push(['ok', 'Rain of Devastation (Dominus Foebreakers): +1 to Hit against target in terrain.']);
        }

        // Throne-Bonded Outriders — Driven from Their Lairs ([Ignores Cover] vs targets on Objectives)
        if (sh && /Armiger/i.test(u.kw || '') && U.hasDet(uSide, 'Throne-Bonded Outriders') && U.unitOnObj(t, ctx)) {
          U.stripCover(S, 'Driven from Their Lairs: [Ignores Cover] against target on Objective.');
        }

        // Datasheet & Bondsman Abilities
        if (u.name === 'Canis Rex') {
          S.critHit = Math.min(S.critHit, 5);
          S.ch.push(['ok', 'Chainbreaker (Canis Rex): Critical Hits on unmodified 5+.']);
        }
        if (sh && u.name === 'Knight Paladin' && U.isClosestEligible(u, t, dmin, ctx)) {
          S.ap += 1;
          S.cs.push(['bad', 'Seasoned Noble (Knight Paladin): +1 AP against closest eligible target.']);
        }
        if (sh && u.name === 'Knight Errant' && U.isClosestEligible(u, t, dmin, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Aggressive Assault (Knight Errant): +1 to Hit against closest eligible target.']);
        }
        if (sh && u.name === 'Knight Crusader' && !(u.mv && u.mv.moved)) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Punishing Salvoes (Knight Crusader): Stationary grants [Sustained Hits 1].']);
        }
        if (sh && u.name === 'Knight Warden' && /gatling/i.test(w.n || '') &&
            /Infantry/i.test(t.kw || '') && !/Monster|Vehicle/i.test(t.kw || '')) {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Thin Their Ranks (Knight Warden): [Devastating Wounds] vs Infantry.']);
        }
        if (sh && u.name === 'Knight Defender' && /Conversion/i.test(w.n || '') && dmin > 18 + 1e-9) {
          S.critHit = Math.min(S.critHit, 4);
          S.ch.push(['ok', 'Conversion Beam (>18"): Critical Hits on unmodified 4+!']);
        }
        if (sh && u.name === 'Knight Destrier' && U.unitOnObj(t, ctx)) {
          U.stripCover(S, 'Saturation Fire (Knight Destrier): [Ignores Cover] vs target on Objective.');
        }
        if (me && u.name === 'Armiger Warglaive' && u.chg && /chain-cleaver/i.test(w.n || '')) {
          var igBonus = /Sweep/i.test(w.n || '') ? 2 : 1;
          S.models = U.addBonusAttacks(S.models, igBonus);
          S.ch.push(['ok', 'Impetuous Glory (Armiger Warglaive): +' + igBonus + ' Attack(s) on the Charge.']);
        }

        // Active Bondsman buffs on Armigers
        if (bm === 'paladin') {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH' + (me ? ' Lance' : '')).trim();
          if (me && u.chg) S.wm += 1;
          S.ch.push(['ok', "Paladin's Duty (Bondsman): [Lethal Hits]" + (me ? ' & [Lance]' : '') + '.']);
        } else if (bm === 'crusader' && sh) {
          S.hm += 1;
          S.ch.push(['ok', "Crusader's Duty (Bondsman): +1 to ranged Hit rolls."]);
        } else if (bm === 'gallant' && me) {
          S.rha = true;
          S.ch.push(['ok', "Gallant's Duty (Bondsman): re-roll melee Hit rolls."]);
        } else if (bm === 'preceptor' && me) {
          if (/Character/i.test(t.kw || '') || !!t.ldr) S.wra = true;
          else S.wr1 = true;
          S.cw.push(['ok', "Preceptor's Duty (Bondsman): re-roll Wound rolls" + ((/Character/i.test(t.kw || '') || !!t.ldr) ? ' vs Character.' : ' of 1.')]);
        }
      }

      if (tIK) {
        // Ion Shields: 5+ Invulnerable Save against ranged attacks (4+ on Knight Defender)
        if (sh) {
          var ionVal = t.name === 'Knight Defender' ? 4 : 5;
          if (ionVal < S.inv) {
            S.inv = ionVal;
            S.cs.push(['ok', (t.name === 'Knight Defender' ? 'Void Shield Dome' : 'Ion Shields') + ': ' + ionVal + '+ Invulnerable Save vs ranged attacks.']);
          }
          // Dominus Ion Aegis: 6" Benefit of Cover aura for Armigers
          if (/Armiger/i.test(t.kw || '') && !S.cv && !S.ignoresCover &&
              U.hasFriendlyWithin(t, 6, function (z) { return /Dominus/i.test(z.kw || ''); }, ctx, false)) {
            S.cv = 1;
            S.ch.push(['bad', 'Ion Aegis (Dominus 6" Aura): Armiger gains Benefit of Cover (-1 BS).']);
          }
        }
        // Knight Gallant — Martial Pride (-1 melee Hit)
        if (me && t.name === 'Knight Gallant') {
          S.hm -= 1;
          S.ch.push(['bad', 'Martial Pride (Knight Gallant): -1 to melee Hit rolls.']);
        }
        // Warden's / Defender's Duty Bondsman (-1 incoming Damage, min 1)
        var tBm = activeBondsmanOn(t, ctx);
        if ((tBm === 'warden' || tBm === 'defender') && typeof w.D === 'string' && +w.D > 1) {
          S.dmgMod = (S.dmgMod || 0) - 1;
          S.cs.push(['ok', (tBm === 'warden' ? "Warden's Duty" : "Defender's Duty") + ' (Bondsman): -1 incoming Damage (min 1).']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('imperialknights', {
    name: 'Imperial Knights',
    dets: DETS,
    units: UNITS,
    weapons: WEAPONS,
    AB: AB,
    DB: DB,
    DET: DET,
    DPC: DPC,
    MAXM: MAXM,
    ALT: ALT,
    ARMYRULE: ARMYRULE,
    radiusFn: ikRadius,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);