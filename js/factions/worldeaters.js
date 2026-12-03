// js/factions/worldeaters.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/worldeaters.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  var DETS = [
    'Berzerker Warband',
    'Cult of Blood',
    'Khorne Daemonkin',
    'Possessed Slaughterband',
    'Goretrack Onslaught',
    'Brazen Engines',
    'Butchers of Khorne',
    'Vessels of Wrath'
  ];

  var UNITS = [
    // Epic Heroes
    'Angron|350|1|Monster, Character, Epic Hero, Fly, Chaos, Khorne, Daemon, Primarch|M14 T11 Sv2+ W16 Ld5+ OC6',
    'Kh\u00e2rn the Betrayer|115|1|Infantry, Character, Epic Hero, Grenades, Chaos, Khorne|M8 T5 Sv3+ W5 Ld6+ OC1',
    'Lord Invocatus|140|1|Mounted, Character, Epic Hero, Chaos, Khorne|M12 T6 Sv2+ W8 Ld6+ OC2',
    'Skarbrand|305|1|Monster, Character, Epic Hero, Chaos, Khorne, Daemon, Blood Legions|M8 T11 Sv3+ W20 Ld6+ OC5',

    // Characters
    'Lord on Juggernaut|100|1|Mounted, Character, Grenades, Chaos, Khorne|M10 T6 Sv2+ W7 Ld6+ OC2',
    'Master of Executions|85|1|Infantry, Character, Grenades, Chaos, Khorne|M8 T5 Sv3+ W4 Ld6+ OC1',
    'Slaughterbound|100|1|Infantry, Character, Chaos, Khorne, Daemon, Possessed|M10 T6 Sv3+ W6 Ld6+ OC1',
    'Daemon Prince of Khorne|200|1|Monster, Character, Chaos, Khorne, Daemon|M10 T10 Sv2+ W10 Ld6+ OC3',
    'Daemon Prince of Khorne with Wings|195|1|Monster, Character, Fly, Chaos, Khorne, Daemon|M14 T9 Sv2+ W10 Ld6+ OC3',
    'Bloodthirster|305|1|Monster, Character, Fly, Chaos, Khorne, Daemon, Blood Legions|M12 T11 Sv4+ W18 Ld6+ OC5',

    // Battleline & Infantry
    'Khorne Berzerkers|90|5|Infantry, Battleline, Grenades, Chaos, Khorne|M8 T5 Sv3+ W2 Ld6+ OC2',
    'Jakhals|65|10|Infantry, Grenades, Chaos, Khorne|M7 T4 Sv6+ W1 Ld7+ OC1',
    'Goremongers|75|8|Infantry, Grenades, Chaos, Khorne|M9 T4 Sv6+ W1 Ld7+ OC1',
    'Eightbound|135|3|Infantry, Chaos, Khorne, Daemon, Possessed|M10 T6 Sv3+ W3 Ld6+ OC1',
    'Exalted Eightbound|130|3|Infantry, Chaos, Khorne, Daemon, Possessed|M10 T6 Sv3+ W3 Ld6+ OC1',
    'Chaos Terminators|175|5|Infantry, Terminator, Chaos, Khorne, Terminator Squad|M6 T6 Sv2+ W3 Ld6+ OC1',

    // Beasts, Walkers & Daemon Engines
    'Chaos Spawn|80|2|Beast, Chaos, Khorne|M10 T5 Sv4+ W4 Ld7+ OC1',
    'Helbrute|120|1|Vehicle, Walker, Chaos, Khorne|M6 T9 Sv2+ W8 Ld6+ OC3',
    'Forgefiend|155|1|Vehicle, Walker, Chaos, Khorne, Daemon|M8 T10 Sv3+ W12 Ld6+ OC3',
    'Maulerfiend|145|1|Vehicle, Walker, Chaos, Khorne, Daemon|M10 T10 Sv3+ W12 Ld6+ OC3',
    'Defiler|190|1|Vehicle, Walker, Chaos, Khorne, Daemon|M8 T11 Sv3+ W14 Ld6+ OC5',

    // Tanks, Transports & Titanic
    'Chaos Predator Annihilator|140|1|Vehicle, Smoke, Chaos, Khorne|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Predator Destructor|145|1|Vehicle, Smoke, Chaos, Khorne|M10 T10 Sv3+ W11 Ld6+ OC3',
    'Chaos Rhino|85|1|Vehicle, Transport, Dedicated Transport, Smoke, Chaos, Khorne|M12 T9 Sv3+ W10 Ld6+ OC2',
    'Chaos Land Raider|240|1|Vehicle, Transport, Smoke, Chaos, Khorne|M10 T12 Sv2+ W16 Ld6+ OC5',
    'Khorne Lord of Skulls|450|1|Vehicle, Titanic, Towering, Chaos, Khorne, Daemon|M10 T13 Sv3+ W24 Ld6+ OC8',

    // Blood Legions (Khorne Daemonkin / Pact of Blood)
    'Bloodletters|110|10|Infantry, Battleline, Chaos, Khorne, Daemon, Blood Legions|M8 T4 Sv7+ W1 Ld7+ OC2',
    'Flesh Hounds|75|5|Beast, Chaos, Khorne, Daemon, Blood Legions|M12 T4 Sv7+ W2 Ld7+ OC1',
    'Bloodcrushers|110|3|Mounted, Chaos, Khorne, Daemon, Blood Legions|M10 T7 Sv4+ W4 Ld7+ OC2'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    "Angron|Samni'arius and Spinegrinder (Strike)|m||8|2|14|-3|D6+2|DW",
    "Angron|Samni'arius and Spinegrinder (Sweep)|m||16|2|8|-2|2|DW",
    'Kh\u00e2rn the Betrayer|Plasma pistol|r|12|1|2|8|-3|2|PIS HZ',
    'Kh\u00e2rn the Betrayer|Gorechild|m||8|2|7|-2|3|',
    'Lord Invocatus|Bolt pistol|r|12|1|2|4|0|1|PIS',
    "Lord Invocatus|Coward's Bane|m||7|2|6|-2|2|DW",
    'Lord Invocatus|Bladed horn|m||4|3|6|-1|2|Lance',
    'Skarbrand|Bellow of endless fury|r|12|2D6|?|5|0|1|Torrent, Ignores Cover',
    'Skarbrand|Slaughter and Carnage (Strike)|m||8|2|16|-4|D6+2|',
    'Skarbrand|Slaughter and Carnage (Sweep)|m||16|2|8|-2|2|',

    // Characters
    'Lord on Juggernaut|Plasma pistol|r|12|1|2|8|-3|2|PIS HZ',
    'Lord on Juggernaut|Exalted chainblade|m||7|2|6|-1|2|',
    'Lord on Juggernaut|Bladed horn|m||4|3|6|-1|2|Lance',
    'Master of Executions|Bolt pistol|r|12|1|3|4|0|1|PIS',
    'Master of Executions|Axe of dismemberment|m||5|2|7|-2|2|DW PREC',
    'Slaughterbound|Lacerator and daemonic claw|m||6|2|8|-2|2|',
    'Daemon Prince of Khorne|Infernal cannon|r|24|3|2|5|-1|2|',
    'Daemon Prince of Khorne|Hellforged weapons (Strike)|m||6|2|10|-2|3|',
    'Daemon Prince of Khorne|Hellforged weapons (Sweep)|m||14|2|8|0|1|',
    'Daemon Prince of Khorne with Wings|Infernal cannon|r|24|3|2|5|-1|2|',
    'Daemon Prince of Khorne with Wings|Hellforged weapons (Strike)|m||6|2|10|-2|3|',
    'Daemon Prince of Khorne with Wings|Hellforged weapons (Sweep)|m||14|2|8|0|1|',
    'Bloodthirster|Lash of Khorne|r|12|6|2|8|0|2|',
    'Bloodthirster|Great axe of Khorne (Strike)|m||8|2|16|-4|D6+2|',
    'Bloodthirster|Great axe of Khorne (Sweep)|m||16|2|10|-2|2|',

    // Battleline & Infantry
    'Khorne Berzerkers|Bolt pistol|r|12|1|3|4|0|1|PIS',
    'Khorne Berzerkers|Chainblade|m||4|3|5|-1|1|',
    'Jakhals|Autopistol|r|12|1|4|3|0|1|PIS',
    'Jakhals|Chainblades|m||2|4|3|0|1|SH1',
    'Goremongers|Autopistol|r|12|1|4|3|0|1|PIS',
    'Goremongers|Chainblade|m||3|4|4|0|1|Lance',
    'Eightbound|Eightbound chainblades|m||5|3|8|-2|2|',
    'Exalted Eightbound|Chainfists and chainblades|m||5|3|14|-3|2|Anti-Monster 4+, Anti-Vehicle 4+',
    'Chaos Terminators|Combi-bolter|r|24|2|3|4|0|1|RF 2',
    'Chaos Terminators|Accursed weapon|m||4|3|5|-2|1|',

    // Beasts, Walkers & Daemon Engines
    'Chaos Spawn|Hideous mutations|m||D6+2|4|5|-1|2|',
    'Helbrute|Multi-melta|r|18|2|3|9|-4|D6|Melta 2',
    'Helbrute|Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover',
    'Helbrute|Helbrute fist|m||5|3|12|-2|3|',
    'Forgefiend|Hades autocannons (x2)|r|36|12|4|8|-1|2|',
    'Forgefiend|Ectoplasma cannon|r|36|D3|4|10|-3|3|BL HZ',
    'Forgefiend|Armoured limbs|m||3|3|6|0|2|',
    'Maulerfiend|Magma cutters (x2)|r|6|4|3|9|-4|D6|Melta 2, PIS',
    'Maulerfiend|Maulerfiend fists|m||6|3|14|-2|D6+1|Cleave 2',
    'Defiler|Hades battle cannon|r|48|D6+3|4|10|-1|3|BL RF 3',
    'Defiler|Excruciator cannons (x2)|r|36|12|4|6|-1|2|RF 3',
    'Defiler|Heavy missile launcher|r|48|2|4|10|-2|D6+1|RF',
    'Defiler|Heavy baleflamer|r|12|D6+3|?|7|-2|2|Torrent, Ignores Cover',
    'Defiler|Shearing claws|m||5|3|16|-3|D6+1|',

    // Tanks, Transports & Titanic
    'Chaos Predator Annihilator|Predator twin lascannon|r|48|1|3|14|-3|D6+1|TL',
    'Chaos Predator Annihilator|Lascannons (x2)|r|48|2|3|12|-3|D6+1|',
    'Chaos Predator Annihilator|Combi-bolter|r|24|2|3|4|0|1|RF 2',
    'Chaos Predator Annihilator|Havoc launcher|r|48|D6|3|5|0|1|BL',
    'Chaos Predator Annihilator|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Predator Destructor|Predator autocannon|r|48|4|3|9|-1|3|RF 2',
    'Chaos Predator Destructor|Heavy bolters (x2)|r|36|6|3|5|-1|2|SH1',
    'Chaos Predator Destructor|Combi-bolter|r|24|2|3|4|0|1|RF 2',
    'Chaos Predator Destructor|Havoc launcher|r|48|D6|3|5|0|1|BL',
    'Chaos Predator Destructor|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Rhino|Combi-bolter (x2)|r|24|4|3|4|0|1|RF 2',
    'Chaos Rhino|Havoc launcher|r|48|D6|3|5|0|1|BL',
    'Chaos Rhino|Armoured tracks|m||3|4|6|0|1|',
    'Chaos Land Raider|Soulshatter lascannons (x2)|r|48|4|3|12|-3|D6+1|',
    'Chaos Land Raider|Twin heavy bolter|r|36|3|3|5|-1|2|SH1 TL',
    'Chaos Land Raider|Combi-bolter|r|24|2|3|4|0|1|RF 2',
    'Chaos Land Raider|Havoc launcher|r|48|D6|3|5|0|1|BL',
    'Chaos Land Raider|Armoured tracks|m||6|4|8|0|1|',
    'Khorne Lord of Skulls|Gorestorm cannon|r|24|D6+3|3|10|-2|3|BL',
    'Khorne Lord of Skulls|Hades gatling cannon|r|48|12|3|8|-2|2|SH1',
    'Khorne Lord of Skulls|Great cleaver of Khorne (Strike)|m||5|2|16|-4|8|',
    'Khorne Lord of Skulls|Great cleaver of Khorne (Sweep)|m||15|2|8|-2|2|',

    // Blood Legions
    'Bloodletters|Hellblade|m||2|3|5|-2|2|',
    'Flesh Hounds|Burning roar|r|12|D6|?|4|0|1|Torrent, Ignores Cover',
    'Flesh Hounds|Gore-drenched fangs|m||3|3|5|-1|1|',
    'Bloodcrushers|Hellblade|m||2|3|5|-2|2|',
    'Bloodcrushers|Bladed horn|m||4|4|6|-1|1|Lance'
  ].join('\n');

  var BLESSINGS_TABLE = {
    unbridled_bloodlust: {
      id: 'unbridled_bloodlust',
      name: 'Unbridled Bloodlust',
      costLabel: 'Double 1+',
      minDouble: 1,
      minTriple: 1,
      desc: '+1 to Charge rolls.'
    },
    rage_fuelled_invigoration: {
      id: 'rage_fuelled_invigoration',
      name: 'Rage-fuelled Invigoration',
      costLabel: 'Double 2+',
      minDouble: 2,
      minTriple: 1,
      desc: 'Pile-in and Consolidation moves up to 6" instead of 3".'
    },
    total_carnage: {
      id: 'total_carnage',
      name: 'Total Carnage',
      costLabel: 'Double 3+',
      minDouble: 3,
      minTriple: 1,
      desc: '4+ fight on death in melee if the destroyed model has not fought this phase.'
    },
    martial_excellence: {
      id: 'martial_excellence',
      name: 'Martial Excellence',
      costLabel: 'Double 4+ / Triple 1+',
      minDouble: 4,
      minTriple: 1,
      desc: 'Melee weapons gain [SUSTAINED HITS 1].'
    },
    warp_blades: {
      id: 'warp_blades',
      name: 'Warp Blades',
      costLabel: 'Double 5+ / Triple 2+',
      minDouble: 5,
      minTriple: 2,
      desc: 'Melee weapons gain [LETHAL HITS].'
    },
    decapitating_strikes: {
      id: 'decapitating_strikes',
      name: 'Decapitating Strikes',
      costLabel: 'Double 6+ / Triple 3+',
      minDouble: 6,
      minTriple: 3,
      desc: 'Melee attacks targeting INFANTRY gain [DEVASTATING WOUNDS].'
    }
  };

  var INVL = {
    'Angron': 4,
    'Kh\u00e2rn the Betrayer': 4,
    'Lord Invocatus': 4,
    'Skarbrand': 4,
    'Lord on Juggernaut': 4,
    'Slaughterbound': 5,
    'Daemon Prince of Khorne': 4,
    'Daemon Prince of Khorne with Wings': 4,
    'Bloodthirster': 4,
    'Eightbound': 5,
    'Exalted Eightbound': 5,
    'Chaos Terminators': 4,
    'Forgefiend': 5,
    'Maulerfiend': 5,
    'Defiler': 5,
    'Khorne Lord of Skulls': 5,
    'Bloodletters': 5,
    'Flesh Hounds': 5,
    'Bloodcrushers': 5
  };

  var AB = {
    'Angron': [
      'Wrathful Presence: each battle round pick 1 — The Blood God\u2019s Favour (re-roll up to 6 Blessings dice), Driven by Ultimate Rage (6" Aura: friendly World Eaters re-roll melee Hit & Wound rolls of 1), or Overwhelming Wrath (enemies within 6" test Leadership to Fall Back).',
      'Reborn in Blood: if destroyed, spend a Triple 6 from your Blessings of Khorne roll (activating no Blessings) to return Angron in Reserves with 8 Wounds.'
    ],
    'Kh\u00e2rn the Betrayer': [
      'Legendary Killer: while leading a unit, melee attacks made by models in that unit re-roll Hit rolls of 1 and Wound rolls of 1.',
      'The Betrayer: at the end of your Charge phase, if leading a bodyguard unit and unengaged, pass a Leadership test or 1 bodyguard model is destroyed.',
      'Berserker Frenzy: the first time Kh\u00e2rn is destroyed, roll 1D6 at end of phase; on a 2+ he stands back up with 3 Wounds.'
    ],
    'Lord Invocatus': [
      'Scouts 6", Deep Strike. Fire Riders: while leading a unit, models in his unit gain Deep Strike and may move horizontally through models and terrain during Normal, Advance, Fall Back and Charge moves.',
      'Bloody Stampede: after finishing a Charge move, roll 1D6 against 1 engaged enemy unit (2\u20133: 1 MW, 4\u20135: D3 MW, 6: D3+3 MW).'
    ],
    'Lord on Juggernaut': [
      'Aggressive Advance: while leading a unit, bodyguard models have Move 10" and move horizontally through terrain.',
      'Bloody Stampede: after finishing a Charge move, roll 1D6 against 1 engaged enemy unit (2\u20133: 1 MW, 4\u20135: D3 MW, 6: D3+3 MW).'
    ],
    'Master of Executions': [
      'A Worthy Skull: re-roll Hit and Wound rolls on melee attacks targeting a Character unit; destroying a Character model gains +1 CP.',
      'Forwards, For Blood!: while leading Khorne Berzerkers, re-roll Advance rolls and Blood Surge distance rolls.'
    ],
    'Slaughterbound': [
      'Lord of the Eightbound: gains Deep Strike and Scouts 6" when attached to Eightbound or Exalted Eightbound.',
      'Rage Eternal: in your Command phase, while leading a unit, return 1 destroyed Bodyguard model.',
      'Possessed Lord (once per battle): at the start of the Fight phase, gain +3 Attacks and [DEVASTATING WOUNDS] on melee weapons.'
    ],
    'Daemon Prince of Khorne': [
      'Lord of Murder: has Lone Operative (12" max target range) while within 3" of a friendly World Eaters Infantry unit.',
      'Devastating Assault: on a turn in which this model charged, its Hellforged weapons gain [DEVASTATING WOUNDS].',
      'Direct the Slaughter: once per battle round, reduce Stratagem CP cost by 1 CP for a friendly World Eaters unit within 12".'
    ],
    'Daemon Prince of Khorne with Wings': [
      'Deep Strike. Swooping Predator: roll 6D6 over an enemy crossed during a Normal/Advance move (4+ = 1 MW).',
      'Bloodied Terror: at the start of the Fight phase, engaged enemy units take a Battle-shock test (-1 if Below Half-strength).'
    ],
    'Bloodthirster': [
      'Deep Strike. Daemon Lord of Khorne (Aura): friendly Blood Legions units within 6" add +1 to melee Hit rolls.',
      'Relentless Carnage: at the end of the Fight phase, roll 8D6 against 1 engaged enemy (4+ = 1 MW).'
    ],
    'Skarbrand': [
      'Deep Strike. Rage Embodied (Aura): friendly Blood Legions units within 6" add +1 Attacks to melee weapons. Eligible to declare a Charge after Advancing.',
      'Damaged (1\u20137 Wounds): add +2 Attacks to Slaughter and Carnage instead of suffering a Hit penalty.'
    ],
    'Khorne Berzerkers': [
      'Blood Surge: in your opponent\u2019s Shooting phase, after losing 1+ models to an enemy unit\u2019s shooting, may surge up to D6+2" toward the closest enemy.'
    ],
    'Jakhals': [
      'Feel No Pain 6+. Objective Ravaged: at the end of your Command phase, controlled Objectives within range remain secured (sticky).'
    ],
    'Goremongers': [
      'Infiltrators. Loping Speed: in your opponent\u2019s Movement phase, if an enemy ends a move within 8" while unengaged, may move up to D6".'
    ],
    'Eightbound': [
      'Scouts 6". Beacons of Rage (6" Aura): friendly World Eaters melee attacks vs non-Monster/Vehicle targets gain +1 to Hit (+1 to Wound if target is Below Half-strength).'
    ],
    'Exalted Eightbound': [
      'Deep Strike. Rend and Tear: melee attacks targeting a Monster or Vehicle improve Damage by +1.'
    ],
    'Chaos Terminators': [
      'Deep Strike. Bloody Fury: re-roll Hit rolls on ranged attacks targeting the closest eligible enemy, and may re-roll Charge rolls toward the closest enemy.'
    ],
    'Chaos Spawn': [
      'Scouts 6", Feel No Pain 5+.'
    ],
    'Helbrute': [
      'Frenzy: once per turn in the Fight phase, after an enemy unit resolves attacks against this model, this model may fight next.'
    ],
    'Forgefiend': [
      'Furious Onslaught: ranged attacks targeting the closest eligible enemy within 18" re-roll Hit rolls.',
      'Terror of Khorne: at the start of the Fight phase, 1 engaged enemy unit takes a Battle-shock test at -1.'
    ],
    'Maulerfiend': [
      'The Scent of Blood: +1 to Charge rolls if an enemy within 9" is Below Starting Strength (+2 if Below Half-strength).',
      'Savage Exaltation: +1 to melee Hit rolls vs Below Starting Strength targets (+1 to Wound if Below Half-strength).'
    ],
    'Defiler': [
      'Scuttling Walker: moves horizontally through non-Titanic models and terrain features.'
    ],
    'Chaos Rhino': [
      'Carries 12 World Eaters Infantry models (cannot carry Terminator, Possessed or Blood Legions models). Firing Deck 2.'
    ],
    'Chaos Land Raider': [
      'Carries 12 World Eaters Infantry models (Terminators & Possessed take 2 slots). Assault Ramp (11e Assault Disembark): units disembarking after a Normal Move may declare a Charge.'
    ],
    'Khorne Lord of Skulls': [
      'Super-Heavy Walker. Idol of Blessed Blood: add +1D6 to your Blessings of Khorne roll while on the battlefield.',
      'Terror of Khorne: at the start of the Fight phase, 1 engaged enemy takes a Battle-shock test at -1.'
    ],
    'Flesh Hounds': [
      'Deep Strike. Collar of Khorne: Feel No Pain 3+ against Psychic Attacks / Mortal Wounds.'
    ],
    'Bloodcrushers': [
      'Deep Strike. Brass Stampede: after finishing a Charge move, roll 1D6 per model in this unit against 1 engaged enemy; each 4+ inflicts D3 Mortal Wounds.'
    ]
  };

  var DB = {
    'Berzerker Warband': 'Relentless Rage: Friendly World Eaters units add +1 to the Attacks characteristic of their melee weapons.',
    'Cult of Blood': 'Idols of Khorne: In your Command phase, pick 1 Aura for your World Eaters Monster (6") and Titanic (9") models affecting Jakhals & Goremongers — Idol of Infinite Rage (+1 Hit & +1 Wound), Idol of Burning Wrath (+1" Move & +1 Charge), or Idol of Blessed Blood (4+ Invulnerable Save). Jakhals and Goremongers gain Battleline.',
    'Khorne Daemonkin': 'Blood Tithe: Gain Blood Tithe Points (BTP) as units are destroyed; spend in Command phase for permanent army boons — 2 BTP Enraged Abjuration (5+ FNP vs Psychic/MW), 3 BTP Daemonic Rage (Blood Legions melee [LANCE]), 4 BTP Boon of Blood (Blood Legions 4++ Invuln), 5 BTP Might of Khorne (Blood Legions gain Blessings of Khorne).',
    'Possessed Slaughterband': 'Brazen Fury: Friendly World Eaters Possessed units may make a D6" Brazen Fury surge move after losing 1+ models in your opponent\u2019s Shooting phase.',
    'Goretrack Onslaught': 'Rush to the Fray: Friendly World Eaters units that disembark from a Transport this turn gain [LANCE] on melee weapons and +1 to Charge rolls until end of turn.',
    'Brazen Engines': 'Rampaging Terrors: Friendly Daemon Vehicle units gain Terror of Khorne (at start of Fight phase, 1 engaged enemy unit takes a Battle-shock test at -1).',
    'Butchers of Khorne': 'Adamantine Avalanche: At the start of the Fight phase, if a friendly Terminator Squad is engaged, roll Blessings of Khorne to activate 1 extra Blessing for friendly Terminator Squads until end of phase.',
    'Vessels of Wrath': 'Wrath of Khorne: When a friendly non-Epic-Hero World Eaters Character unit fights, its Character models\u2019 melee attacks gain [CLEAVE 1] (vs 5+ models) or improve AP by 1.'
  };

  var DET = {
    'Berzerker Warband': 'Relentless Rage',
    'Cult of Blood': 'Idols of Khorne',
    'Khorne Daemonkin': 'Blood Tithe',
    'Possessed Slaughterband': 'Brazen Fury',
    'Goretrack Onslaught': 'Rush to the Fray',
    'Brazen Engines': 'Rampaging Terrors',
    'Butchers of Khorne': 'Adamantine Avalanche',
    'Vessels of Wrath': 'Wrath of Khorne'
  };

  var DPC = {
    'Berzerker Warband': 2,
    'Cult of Blood': 2,
    'Khorne Daemonkin': 2,
    'Possessed Slaughterband': 2,
    'Goretrack Onslaught': 2,
    'Brazen Engines': 1,
    'Butchers of Khorne': 1,
    'Vessels of Wrath': 1
  };

  var EPIC = {
    'Kh\u00e2rn the Betrayer': ['Khorne Berzerkers'],
    'Lord Invocatus': ['Khorne Berzerkers', 'Eightbound', 'Exalted Eightbound'],
    'Lord on Juggernaut': ['Khorne Berzerkers', 'Eightbound', 'Exalted Eightbound'],
    'Master of Executions': ['Khorne Berzerkers'],
    'Slaughterbound': ['Eightbound', 'Exalted Eightbound']
  };

  var MAXM = {
    'Khorne Berzerkers': 4,
    'Jakhals': 2,
    'Eightbound': 2,
    'Exalted Eightbound': 2,
    'Chaos Terminators': 2,
    'Flesh Hounds': 2,
    'Bloodcrushers': 2
  };

  var SZ = {
    'Khorne Berzerkers': [[5, 90], [10, 180], [20, 330]],
    'Jakhals': [[10, 65], [20, 120]],
    'Eightbound': [[3, 135], [6, 270]],
    'Exalted Eightbound': [[3, 130], [6, 260]],
    'Chaos Terminators': [[5, 175], [10, 350]],
    'Flesh Hounds': [[5, 75], [10, 150]],
    'Bloodcrushers': [[3, 110], [6, 190]]
  };

  var ALT = {
    'Khorne Berzerkers': {
      md: [
        {
          g: 'Khornate eviscerator (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Khornate eviscerator', slot: 'rm', w: ['Khornate eviscerator|m||3|3|8|-2|2|'] }]
        },
        {
          g: 'Plasma pistol (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Plasma pistol', slot: 'r', w: ['Plasma pistol|r|12|1|3|8|-3|2|PIS HZ'] }]
        }
      ]
    },
    'Jakhals': {
      md: [
        {
          g: 'Mauler chainblade (1 per 10 models)',
          cap: 1,
          o: [{ n: 'Mauler chainblade', slot: 'rm', w: ['Mauler chainblade|m||2|5|5|-1|2|SH1'] }]
        },
        {
          g: 'Dishonoured skullsmasher',
          cap: 1,
          o: [{ n: 'Skullsmasher', slot: 'rm', w: ['Skullsmasher|m||4|4|5|-1|2|SH1'] }]
        }
      ]
    },
    'Goremongers': {
      md: [
        {
          g: 'Blood harpoon (up to 1)',
          cap: 1,
          o: [{ n: 'Blood harpoon', slot: 'r', w: ['Blood harpoon|r|18|2|4|5|-1|2|Assault'] }]
        }
      ]
    },
    'Chaos Terminators': {
      md: [
        {
          g: 'Power fist (up to 3 per 5 models)',
          cap: 3,
          o: [{ n: 'Power fist', slot: 'rm', w: ['Power fist|m||3|3|8|-2|2|'] }]
        },
        {
          g: 'Chainfist (1 per 5 models)',
          cap: 1,
          o: [{ n: 'Chainfist', slot: 'rm', w: ['Chainfist|m||3|4|8|-2|2|Anti-Vehicle 3+'] }]
        },
        {
          g: 'Heavy weapon (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Reaper autocannon', slot: 'r', w: ['Reaper autocannon|r|36|4|3|7|-1|1|DW SH1'] },
            { n: 'Heavy flamer', slot: 'r', w: ['Heavy flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Forgefiend': {
      sq: [
        {
          n: '3x Ectoplasma cannons & Forgefiend jaws',
          rep: ['Hades autocannons (x2)', 'Ectoplasma cannon', 'Armoured limbs'],
          w: ['Ectoplasma cannons (x3)|r|36|3D3|4|10|-3|3|BL HZ', 'Forgefiend jaws|m||5|3|7|0|2|']
        }
      ]
    },
    'Maulerfiend': {
      sq: [
        {
          n: 'Lasher tendrils (Extra Attacks)',
          rep: ['Magma cutters (x2)'],
          w: ['Lasher tendrils|m||6|3|7|-1|1|']
        }
      ]
    },
    'Helbrute': {
      sq: [
        {
          n: 'Twin lascannon & Helbrute hammer',
          rep: ['Multi-melta', 'Helbrute fist', 'Heavy flamer'],
          w: ['Twin lascannon|r|48|1|3|12|-3|D6+1|TL', 'Helbrute hammer|m||5|4|14|-3|D6+1|']
        },
        {
          n: 'Dual Helbrute fists (+2 Attacks, Devoted to Destruction)',
          rep: ['Multi-melta', 'Helbrute fist'],
          w: ['Paired Helbrute fists|m||7|3|12|-2|3|']
        }
      ]
    }
  };

  var CAP = {
    'Chaos Rhino': 12,
    'Chaos Land Raider': 12
  };

  var FDECK = {
    'Chaos Rhino': 2
  };

  var V_DIM = {
    'Chaos Rhino': { l: 4.5, w: 3 },
    'Chaos Predator Annihilator': { l: 4.5, w: 3 },
    'Chaos Predator Destructor': { l: 4.5, w: 3 },
    'Chaos Land Raider': { l: 6.7, w: 4.2 },
    'Khorne Lord of Skulls': { l: 6.8, w: 4.5 }
  };

  var SCOUTS = {
    'Lord Invocatus': 6,
    'Eightbound': 6,
    'Chaos Spawn': 6
  };

  var DEEP_STRIKE = [
    'Angron',
    'Lord Invocatus',
    'Skarbrand',
    'Daemon Prince of Khorne with Wings',
    'Bloodthirster',
    'Exalted Eightbound',
    'Chaos Terminators',
    'Bloodletters',
    'Flesh Hounds',
    'Bloodcrushers'
  ];

  var INFILTRATORS = ['Goremongers'];

  var FNP = {
    'Chaos Spawn': 5,
    'Jakhals': 6
  };

  var FNP_MW = {
    'Flesh Hounds': 3
  };

  var ROLES = {
    screen: ['Jakhals', 'Goremongers', 'Chaos Spawn'],
    artillery: [],
    gunline: ['Forgefiend', 'Chaos Predator Annihilator', 'Chaos Predator Destructor']
  };

  var AI_ROLE = {
    'Angron': 'melee',
    'Kh\u00e2rn the Betrayer': 'melee',
    'Lord Invocatus': 'melee',
    'Skarbrand': 'melee',
    'Lord on Juggernaut': 'melee',
    'Master of Executions': 'melee',
    'Slaughterbound': 'melee',
    'Daemon Prince of Khorne': 'melee',
    'Daemon Prince of Khorne with Wings': 'melee',
    'Bloodthirster': 'melee',
    'Khorne Berzerkers': 'melee',
    'Jakhals': 'screen',
    'Goremongers': 'screen',
    'Eightbound': 'melee',
    'Exalted Eightbound': 'melee',
    'Chaos Terminators': 'hybrid',
    'Chaos Spawn': 'melee',
    'Helbrute': 'hybrid',
    'Forgefiend': 'gunline',
    'Maulerfiend': 'melee',
    'Defiler': 'hybrid',
    'Chaos Predator Annihilator': 'gunline',
    'Chaos Predator Destructor': 'gunline',
    'Chaos Rhino': 'transport',
    'Chaos Land Raider': 'transport',
    'Khorne Lord of Skulls': 'hybrid',
    'Bloodletters': 'melee',
    'Flesh Hounds': 'melee',
    'Bloodcrushers': 'melee'
  };

  var ARMYRULE = {
    t: 'Blessings of Khorne',
    d: 'At the start of each battle round, roll 8D6 (+1D6 per Khorne Lord of Skulls on the battlefield) and spend matching doubles or triples to activate up to 2 Blessings of Khorne until the end of the battle round.',
    l: [
      ['Unbridled Bloodlust (Double 1+)', '+1 to Charge rolls.'],
      ['Rage-fuelled Invigoration (Double 2+)', 'Pile-in and Consolidation moves up to 6" instead of 3".'],
      ['Total Carnage (Double 3+)', '4+ fight on death in melee if the destroyed model has not fought this phase.'],
      ['Martial Excellence (Double 4+ / Triple 1+)', 'Melee weapons gain [SUSTAINED HITS 1].'],
      ['Warp Blades (Double 5+ / Triple 2+)', 'Melee weapons gain [LETHAL HITS].'],
      ['Decapitating Strikes (Double 6+ / Triple 3+)', 'Melee attacks targeting INFANTRY gain [DEVASTATING WOUNDS].']
    ]
  };

  /* ---- Blessings Dice Allocation & Eligibility Helpers ---- */

  function rollBlessingsDice(count, rng) {
    var fn = typeof rng === 'function' ? rng : Math.random;
    var n = Math.max(2, count || 8);
    var out = [];
    for (var i = 0; i < n; i++) out.push(1 + Math.floor(fn() * 6));
    return out;
  }

  function diceWaysForBlessing(counts, blessingKey) {
    var spec = BLESSINGS_TABLE[blessingKey];
    if (!spec) return [];
    var ways = [];
    for (var face = 6; face >= 1; face--) {
      if (spec.minDouble != null && face >= spec.minDouble && (counts[face] || 0) >= 2) {
        ways.push({ face: face, n: 2 });
      }
      if (spec.minTriple != null && face >= spec.minTriple && (counts[face] || 0) >= 3) {
        ways.push({ face: face, n: 3 });
      }
    }
    return ways;
  }

  function canAllocateBlessings(dice, keys) {
    var list = (keys || []).filter(Boolean);
    if (!list.length) return true;
    if (list.length > 2 || new Set(list).size !== list.length) return false;
    var counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    (dice || []).forEach(function (d) { if (counts[d] != null) counts[d]++; });

    function backtrack(idx) {
      if (idx >= list.length) return true;
      var ways = diceWaysForBlessing(counts, list[idx]);
      for (var i = 0; i < ways.length; i++) {
        var w = ways[i];
        counts[w.face] -= w.n;
        if (backtrack(idx + 1)) {
          counts[w.face] += w.n;
          return true;
        }
        counts[w.face] += w.n;
      }
      return false;
    }
    return backtrack(0);
  }

  function pickBestBlessingsFromDice(dice, round) {
    var r = round || 1;
    var priority = r <= 2
      ? ['unbridled_bloodlust', 'warp_blades', 'martial_excellence', 'rage_fuelled_invigoration', 'decapitating_strikes', 'total_carnage']
      : ['warp_blades', 'martial_excellence', 'decapitating_strikes', 'rage_fuelled_invigoration', 'total_carnage', 'unbridled_bloodlust'];

    for (var i = 0; i < priority.length; i++) {
      for (var j = i + 1; j < priority.length; j++) {
        var pair = [priority[i], priority[j]];
        if (canAllocateBlessings(dice, pair)) {
          var out2 = {};
          out2[pair[0]] = true;
          out2[pair[1]] = true;
          return out2;
        }
      }
    }
    for (var k = 0; k < priority.length; k++) {
      if (canAllocateBlessings(dice, [priority[k]])) {
        var out1 = {};
        out1[priority[k]] = true;
        return out1;
      }
    }
    return {};
  }

  function getBlessingDiceCount(pIdx, ctx) {
    var units = (ctx && ctx.units) || [];
    var extra = units.filter(function (u) {
      return u && u.p === pIdx && u.status === 'placed' && (u.models || []).length && u.name === 'Khorne Lord of Skulls';
    }).length;
    return 8 + extra;
  }

  function activeBlessingsForUnit(u, ctx) {
    if (!u || !ctx || !ctx.arm) return {};
    var side = ctx.arm[u.p];
    if (!U.isFaction(side, 'worldeaters')) return {};

    var round = U.roundOf(ctx);
    var active = (side.weRound === round && side.weBlessings) ? side.weBlessings : (side.blessings || {});
    var isBloodLegion = /\bBlood Legions\b/i.test(u.kw || '');
    if (isBloodLegion) {
      var hasMight = U.hasDet(side, 'Khorne Daemonkin') && (side.btpSpent && side.btpSpent.might_of_khorne);
      if (!hasMight) return {};
    }

    var res = Object.assign({}, active);
    if (U.hasDet(side, 'Butchers of Khorne') && /Terminator Squad/i.test(u.kw || '') &&
        side.avalancheRound === round && side.avalancheBlessing) {
      res[side.avalancheBlessing] = true;
    }
    return res;
  }

  function hasBlessing(u, key, ctx) {
    return !!activeBlessingsForUnit(u, ctx)[key];
  }

  function disembarkedThisTurn(u, ctx) {
    if (!u) return false;
    var r = U.roundOf(ctx);
    var idx = (ctx && (ctx.idx != null ? ctx.idx : (ctx.bt && ctx.bt.idx))) || 0;
    var tn = r * 2 + idx;
    return !!(u.dis || (u.dt != null && u.dt === tn) ||
      (u.mv && /Disembark/i.test(u.mv.type || '')));
  }

  function nearCultIdol(u, ctx) {
    if (!u || !ctx || !/^(Jakhals|Goremongers)$/.test(u.name || '')) return false;
    return U.hasFriendlyWithin(u, 6, function (z) {
      return /\bMonster\b/i.test(z.kw || '') && !/\bBlood Legions\b/i.test(z.kw || '');
    }, ctx, false) || U.hasFriendlyWithin(u, 9, function (z) {
      return /\bTitanic\b/i.test(z.kw || '');
    }, ctx, false);
  }

  function weRadius(kw, nm) {
    if (nm === 'Angron' || nm === 'Skarbrand' || nm === 'Bloodthirster') return 1.97;
    if (nm === 'Defiler') return 2.8;
    if (nm === 'Forgefiend' || nm === 'Maulerfiend') return 2.1;
    if (nm === 'Daemon Prince of Khorne' || nm === 'Daemon Prince of Khorne with Wings' || nm === 'Helbrute') return 1.18;
    if (/Mounted/.test(kw || '')) return 1.4;
    if (/Terminator|Possessed|Beast/.test(kw || '')) return 0.79;
    if (nm === 'Jakhals') return 0.55;
    return 0.63;
  }

  /* ---- Standardized 11e Faction Hooks ---- */

  var hooks = {
    BLESSINGS_TABLE: BLESSINGS_TABLE,
    rollBlessingsDice: rollBlessingsDice,
    canAllocateBlessings: canAllocateBlessings,
    pickBestBlessingsFromDice: pickBestBlessingsFromDice,
    getBlessingDiceCount: getBlessingDiceCount,
    activeBlessingsForUnit: activeBlessingsForUnit,
    hasBlessing: hasBlessing,

    pileConsolidateMax: function (u, ctx) {
      return hasBlessing(u, 'rage_fuelled_invigoration', ctx) ? 6 : 3;
    },

    onMoveMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'worldeaters')) return 0;
      var mod = 0;
      if (u.ldr === 'Lord on Juggernaut' && u.name === 'Khorne Berzerkers') mod += 2;
      if (U.hasDet(side, 'Cult of Blood') && side.idol === 'burning_wrath' && nearCultIdol(u, ctx)) mod += 1;
      return mod;
    },

    onChargeMod: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'worldeaters')) return 0;
      var mod = 0;
      if (hasBlessing(u, 'unbridled_bloodlust', ctx)) mod += 1;
      if (U.hasDet(side, 'Goretrack Onslaught') && !/\bBlood Legions\b/i.test(u.kw || '') && disembarkedThisTurn(u, ctx)) mod += 1;
      if (U.hasDet(side, 'Cult of Blood') && side.idol === 'burning_wrath' && nearCultIdol(u, ctx)) mod += 1;
      if (u.name === 'Maulerfiend') {
        if (U.hasEnemyWithin(u, 9, function (e) { return U.isBelowHalf(e, ctx); }, ctx)) mod += 2;
        else if (U.hasEnemyWithin(u, 9, function (e) { return U.isBelowStarting(e, ctx); }, ctx)) mod += 1;
      }
      return mod;
    },

    canAdvanceReroll: function (u) {
      return !!(u && u.ldr === 'Master of Executions');
    },

    canChargeReroll: function (u) {
      return !!(u && u.name === 'Chaos Terminators');
    },

    canChargeAfterAdvance: function (u) {
      return !!(u && u.name === 'Skarbrand');
    },

    canMoveThroughEnemies: function (u) {
      return !!(u && (U.hasUnitOrLeader(u, 'Lord Invocatus') || u.name === 'Defiler' || u.name === 'Khorne Lord of Skulls'));
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && transport.name === 'Chaos Land Raider' &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport || /\bBlood Legions\b/i.test(u.kw || '')) return false;
      if (transport.name === 'Chaos Rhino') {
        return /Infantry/i.test(u.kw || '') && !/Terminator|Possessed/i.test(u.kw || '') &&
          !/Terminator|Possessed|Mounted/i.test(u.ldk || '');
      }
      if (transport.name === 'Chaos Land Raider') {
        return /Infantry/i.test(u.kw || '') && !/Mounted/i.test(u.ldk || '');
      }
      return false;
    },

    hasDeepStrike: function (u) {
      if (!u) return false;
      if (u.ldr === 'Lord Invocatus') return true;
      if (u.ldr === 'Slaughterbound' && u.name === 'Exalted Eightbound') return true;
      return false;
    },

    onTargetRangeCap: function (u, t, w, ctx) {
      if (t && t.name === 'Daemon Prince of Khorne' &&
          U.hasFriendlyWithin(t, 3, function (z) { return /Infantry/i.test(z.kw || '') && !/\bBlood Legions\b/i.test(z.kw || ''); }, ctx, false)) {
        return 12;
      }
      return null;
    },

    onStratCost: function (p, u, cost, ctx) {
      var side = ctx && ctx.arm && ctx.arm[p];
      if (!U.isFaction(side, 'worldeaters') || !u || u.p !== p || /\bBlood Legions\b/i.test(u.kw || '')) return 0;
      var round = U.roundOf(ctx);
      if (side.dpSlaughterRound === round) return 0;
      var hasDp = U.hasFriendlyWithin(u, 12, 'Daemon Prince of Khorne', ctx, true);
      return hasDp && cost > 0 ? -1 : 0;
    },

    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = null;
      if (u.name === 'Chaos Spawn') best = 5;
      else if (u.name === 'Jakhals') best = 6;
      if (isMW && u.name === 'Flesh Hounds') best = U.minVal(best, 3);
      var side = ctx && ctx.arm && ctx.arm[u.p];
      if (isMW && U.isFaction(side, 'worldeaters') && U.hasDet(side, 'Khorne Daemonkin') &&
          side.btpSpent && side.btpSpent.enraged_abjuration) {
        best = U.minVal(best, 5);
      }
      return best;
    },

    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'worldeaters') && u && u.name === 'Jakhals' && !u.bs ? 'Objective Ravaged (Jakhals)' : '';
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uSide = ctx && ctx.arm && ctx.arm[u.p];
      var tSide = ctx && ctx.arm && ctx.arm[t.p];
      var uWE = U.isFaction(uSide, 'worldeaters');
      var tWE = U.isFaction(tSide, 'worldeaters');
      if (!uWE && !tWE) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);
      var dmin = U.unitDist(u, t, ctx);

      if (uWE) {
        var uIsBL = /\bBlood Legions\b/i.test(u.kw || '');
        var bl = activeBlessingsForUnit(u, ctx);

        // Detachment: Berzerker Warband — Relentless Rage (+1 Attacks in melee for World Eaters units)
        if (me && !uIsBL && U.hasDet(uSide, 'Berzerker Warband')) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Relentless Rage (Berzerker Warband): +1 Attack on melee weapons.']);
        }

        // Active Blessings of Khorne
        if (me && bl.martial_excellence) {
          S.sh = Math.max(S.sh || 0, 1);
          S.kx = ((S.kx || '') + ' SH1').trim();
          S.ch.push(['ok', 'Blessing \u2014 Martial Excellence: melee weapons gain [Sustained Hits 1].']);
        }
        if (me && bl.warp_blades) {
          S.lh = true;
          S.kx = ((S.kx || '') + ' LH').trim();
          S.ch.push(['ok', 'Blessing \u2014 Warp Blades: melee weapons gain [Lethal Hits].']);
        }
        if (me && bl.decapitating_strikes && /Infantry/i.test(t.kw || '')) {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Blessing \u2014 Decapitating Strikes: melee attacks vs Infantry gain [Devastating Wounds].']);
        }

        // Detachment: Vessels of Wrath — Wrath of Khorne ([Cleave 1] vs 5+ models, else +1 AP on non-Epic-Hero Character melee)
        var isCharAtk = u.ldr
          ? (w.own === 'ld' && /Character/i.test(u.ldk || '') && !/Epic Hero/i.test(u.ldk || ''))
          : (/Character/i.test(u.kw || '') && !/Epic Hero/i.test(u.kw || '') && !uIsBL);
        if (me && isCharAtk && U.hasDet(uSide, 'Vessels of Wrath')) {
          if ((S.tm || 0) >= 5) {
            S.kx = ((S.kx || '') + ' Cleave 1').trim();
            S.ch.push(['ok', 'Wrath of Khorne (Vessels of Wrath): Character melee gains [Cleave 1].']);
          } else {
            S.ap += 1;
            S.cs.push(['ok', 'Wrath of Khorne (Vessels of Wrath): Character melee improves AP by 1.']);
          }
        }

        // Detachment: Goretrack Onslaught — Rush to the Fray ([Lance] after disembarking)
        if (me && !uIsBL && U.hasDet(uSide, 'Goretrack Onslaught') && disembarkedThisTurn(u, ctx)) {
          S.kx = ((S.kx || '') + ' Lance').trim();
          if (u.chg) {
            S.wm += 1;
            S.cw.push(['ok', 'Rush to the Fray (Goretrack Onslaught): disembarked unit gains [Lance] (+1 to Wound).']);
          }
        }

        // Detachment: Cult of Blood — Idol of Infinite Rage (+1 Hit & +1 Wound for Jakhals / Goremongers near Monster/Titanic)
        if (U.hasDet(uSide, 'Cult of Blood') && (uSide.idol || 'infinite_rage') === 'infinite_rage' && nearCultIdol(u, ctx)) {
          S.hm += 1;
          S.wm += 1;
          S.ch.push(['ok', 'Idol of Infinite Rage (Cult of Blood): +1 to Hit and +1 to Wound near Monster/Titanic.']);
        }

        // Detachment: Khorne Daemonkin — Daemonic Rage (3+ BTP: Blood Legions melee [Lance])
        if (me && uIsBL && U.hasDet(uSide, 'Khorne Daemonkin') && uSide.btpSpent && uSide.btpSpent.daemonic_rage) {
          S.kx = ((S.kx || '') + ' Lance').trim();
          if (u.chg) {
            S.wm += 1;
            S.cw.push(['ok', 'Daemonic Rage (Blood Tithe): Blood Legions melee gains [Lance] (+1 to Wound).']);
          }
        }

        // Angron — Driven by Ultimate Rage (6" Aura: friendly World Eaters re-roll melee Hit 1s & Wound 1s)
        if (me && !uIsBL && U.hasFriendlyWithin(u, 6, function (z) {
          return z.name === 'Angron' && (z.wrathful || 'rage') === 'rage';
        }, ctx, true)) {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Driven by Ultimate Rage (Angron 6" Aura): re-roll melee Hit rolls of 1 and Wound rolls of 1.']);
        }

        // Kharn the Betrayer — Legendary Killer (led unit re-rolls melee Hit 1s & Wound 1s)
        if (me && u.ldr === 'Kh\u00e2rn the Betrayer') {
          S.r1 = true;
          S.wr1 = true;
          S.ch.push(['ok', 'Legendary Killer (Kh\u00e2rn): attached unit re-rolls melee Hit 1s and Wound 1s.']);
        }

        // Master of Executions — A Worthy Skull (re-roll Hit & Wound vs Character units)
        if (me && (u.name === 'Master of Executions' || (u.ldr === 'Master of Executions' && w.own === 'ld')) &&
            (/Character/i.test(t.kw || '') || !!t.ldr)) {
          S.rha = true;
          S.wra = true;
          S.ch.push(['ok', 'A Worthy Skull (Master of Executions): re-roll Hit and Wound rolls vs Character unit.']);
        }

        // Slaughterbound — Possessed Lord (once per battle: +3A and [Devastating Wounds])
        if (me && u.possessedLordTurn === tNo && (u.name === 'Slaughterbound' || (u.ldr === 'Slaughterbound' && w.own === 'ld'))) {
          S.models = U.addBonusAttacks(S.models, 3);
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.ch.push(['ok', 'Possessed Lord (Slaughterbound): +3 Attacks and [Devastating Wounds] this phase.']);
        }

        // Daemon Prince of Khorne — Devastating Assault ([Devastating Wounds] on Charge)
        if (me && u.name === 'Daemon Prince of Khorne' && u.chg) {
          S.dw = true;
          S.kx = ((S.kx || '') + ' DW').trim();
          S.cw.push(['ok', 'Devastating Assault: Hellforged weapons gain [Devastating Wounds] on the charge.']);
        }

        // Eightbound — Beacons of Rage (6" Aura: +1 Hit vs non-Monster/Vehicle, +1 Wound if Below Half-strength)
        if (me && !uIsBL && !/Monster|Vehicle/i.test(t.kw || '') && U.hasFriendlyWithin(u, 6, 'Eightbound', ctx, true)) {
          S.hm += 1;
          S.ch.push(['ok', 'Beacons of Rage (Eightbound 6" Aura): +1 to Hit vs non-Monster/Vehicle.']);
          if (U.isBelowHalf(t, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'Beacons of Rage: +1 to Wound vs target Below Half-strength.']);
          }
        }

        // Exalted Eightbound — Rend and Tear (+1 Damage in melee vs Monster or Vehicle)
        if (me && u.name === 'Exalted Eightbound' && /Monster|Vehicle/i.test(t.kw || '')) {
          S.dmgMod = (S.dmgMod || 0) + 1;
          S.cw.push(['ok', 'Rend and Tear (Exalted Eightbound): +1 Damage vs Monster or Vehicle.']);
        }

        // Chaos Terminators — Bloody Fury (re-roll ranged Hit rolls vs closest eligible enemy)
        if (sh && u.name === 'Chaos Terminators' && U.isClosestEligible(u, t, dmin, ctx)) {
          S.rha = true;
          S.ch.push(['ok', 'Bloody Fury (Chaos Terminators): re-roll ranged Hit rolls vs closest eligible target.']);
        }

        // Forgefiend — Furious Onslaught (re-roll ranged Hit rolls vs closest eligible enemy within 18")
        if (sh && u.name === 'Forgefiend' && dmin <= 18 + 1e-9 && U.isClosestEligible(u, t, dmin, ctx)) {
          S.rha = true;
          S.ch.push(['ok', 'Furious Onslaught (Forgefiend): re-roll ranged Hit rolls vs closest target within 18".']);
        }

        // Maulerfiend — Savage Exaltation (+1 melee Hit vs Below Starting; +1 Wound vs Below Half)
        if (me && u.name === 'Maulerfiend' && U.isBelowStarting(t, ctx)) {
          S.hm += 1;
          S.ch.push(['ok', 'Savage Exaltation (Maulerfiend): +1 to Hit vs target Below Starting Strength.']);
          if (U.isBelowHalf(t, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'Savage Exaltation (Maulerfiend): +1 to Wound vs target Below Half-strength.']);
          }
        }

        // Bloodthirster — Daemon Lord of Khorne (6" Aura: +1 melee Hit for Blood Legions)
        if (me && uIsBL && U.hasFriendlyWithin(u, 6, 'Bloodthirster', ctx, true)) {
          S.hm += 1;
          S.ch.push(['ok', 'Daemon Lord of Khorne (Bloodthirster 6" Aura): +1 to Hit for Blood Legions.']);
        }

        // Skarbrand — Rage Embodied (6" Aura: +1 melee Attack for Blood Legions) & Damaged 1-7W (+2A, no Hit penalty)
        if (me && uIsBL && !/Monster/i.test(u.kw || '') && U.hasFriendlyWithin(u, 6, 'Skarbrand', ctx, false)) {
          S.models = U.addBonusAttacks(S.models, 1);
          S.ch.push(['ok', 'Rage Embodied (Skarbrand 6" Aura): +1 Attack for Blood Legions melee.']);
        }
        if (me && u.name === 'Skarbrand' && u.models && u.models[0] && u.models[0].w != null && u.models[0].w <= 7) {
          S.models = U.addBonusAttacks(S.models, 2);
          if (S.bk) { S.hm += 1; S.bk = false; }
          S.ch.push(['ok', 'Skarbrand Enraged (1\u20137 Wounds): +2 Attacks on Slaughter and Carnage!']);
        }
      }

      if (tWE) {
        var tIsBL = /\bBlood Legions\b/i.test(t.kw || '');
        if (U.hasDet(tSide, 'Cult of Blood') && tSide.idol === 'blessed_blood' && nearCultIdol(t, ctx)) {
          S.inv = Math.min(S.inv, 4);
          S.cs.push(['ok', 'Idol of Blessed Blood (Cult of Blood): 4+ Invulnerable Save near Monster/Titanic.']);
        }
        if (tIsBL && U.hasDet(tSide, 'Khorne Daemonkin') && tSide.btpSpent && tSide.btpSpent.boon_of_blood) {
          S.inv = Math.min(S.inv, 4);
          S.cs.push(['ok', 'Boon of Blood (Blood Tithe): Blood Legions gain 4+ Invulnerable Save.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  WH.registerFaction('worldeaters', {
    name: 'World Eaters',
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
    CAP: CAP,
    FDECK: FDECK,
    V_DIM: V_DIM,
    SCOUTS_11E: SCOUTS,
    ARMYRULE: ARMYRULE,
    radiusFn: weRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    fnp: FNP,
    fnpMW: FNP_MW,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);