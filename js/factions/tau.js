// js/factions/tau.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/tau.js requires js/registry.js to be loaded first.');
  }

  // All 7 Detachments from 11th Edition T'au Empire Faction Pack
  var DETS = [
    "Mont'ka",
    'Retaliation Cadre',
    'Kauyon',
    'Kroot Hunting Pack',
    'Auxiliary Cadre',
    'Experimental Prototype Cadre',
    'Advanced Acquisition Cadre'
  ];

  var UNITS = [
    // Epic Heroes
    'Commander Shadowsun|100|1|Infantry, Character, Epic Hero, Fly, Battlesuit|M10 T5 Sv4+ W6 Ld6+ OC1',
    'Commander Farsight|70|1|Vehicle, Walker, Character, Epic Hero, Fly, Battlesuit|M10 T5 Sv3+ W8 Ld6+ OC1',
    'The Twin Lance|240|2|Vehicle, Walker, Character, Epic Hero, Fly, Battlesuit|M12 T6 Sv3+ W6 Ld6+ OC2',
    'Darkstrider|60|1|Infantry, Character, Epic Hero, Markerlight|M7 T3 Sv4+ W3 Ld7+ OC1',

    // Characters
    'Commander in Coldstar Battlesuit|95|1|Vehicle, Walker, Character, Officer, Fly, Battlesuit|M12 T5 Sv3+ W6 Ld7+ OC1',
    'Commander in Enforcer Battlesuit|80|1|Vehicle, Walker, Character, Officer, Fly, Battlesuit|M8 T5 Sv2+ W6 Ld7+ OC1',
    // Note: Commander in Crisis Battlesuit is Warhammer Legends in 11e; kept for backward compatibility
    'Commander in Crisis Battlesuit|80|1|Vehicle, Walker, Character, Officer, Fly, Battlesuit|M10 T5 Sv3+ W6 Ld7+ OC1',
    'Cadre Fireblade|50|1|Infantry, Character, Officer, Markerlight|M6 T3 Sv4+ W3 Ld6+ OC1',
    'Ethereal|50|1|Infantry, Character, Officer|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Firesight Team|70|1|Infantry, Character, Markerlight|M6 T3 Sv4+ W4 Ld7+ OC1',
    'Kroot Lone-Spear|80|1|Mounted, Character, Kroot|M12 T5 Sv5+ W6 Ld7+ OC2',
    // TODO(11e-verify): Confirm MFM points for Kroot Flesh Shaper, Trail Shaper, and War Shaper (45-65 pts)
    'Kroot Flesh Shaper|45|1|Infantry, Character, Kroot|M7 T3 Sv6+ W3 Ld7+ OC1',
    'Kroot Trail Shaper|55|1|Infantry, Character, Kroot|M7 T3 Sv6+ W3 Ld7+ OC1',
    'Kroot War Shaper|50|1|Infantry, Character, Kroot|M7 T3 Sv6+ W3 Ld7+ OC1',

    // Battleline & Infantry
    'Breacher Team|90|10|Infantry, Battleline, Markerlight|M6 T3 Sv4+ W1 Ld7+ OC2',
    'Strike Team|70|10|Infantry, Battleline, Markerlight|M6 T3 Sv4+ W1 Ld7+ OC2',
    'Pathfinder Team|90|10|Infantry, Markerlight|M7 T3 Sv4+ W1 Ld7+ OC1',
    'Stealth Battlesuits|100|5|Infantry, Elite, Fly, Battlesuit, Markerlight|M8 T4 Sv3+ W2 Ld7+ OC1',
    'Kroot Carnivores|65|10|Infantry, Kroot|M7 T3 Sv6+ W1 Ld7+ OC2',
    'Kroot Farstalkers|75|12|Infantry, Kroot|M7 T3 Sv6+ W1 Ld7+ OC1',
    'Vespid Stingwings|65|5|Infantry, Fly|M12 T4 Sv4+ W1 Ld7+ OC1',

    // Beasts & Mounted Auxiliaries
    'Kroot Hounds|40|5|Beast, Kroot|M12 T3 Sv6+ W1 Ld8+ OC0',
    'Krootox Rampagers|85|3|Mounted, Kroot|M7 T6 Sv5+ W5 Ld7+ OC2',
    'Krootox Riders|45|1|Mounted, Kroot|M7 T6 Sv5+ W5 Ld7+ OC2',

    // Battlesuits & Walkers
    'Crisis Starscythe Battlesuits|110|3|Vehicle, Walker, Fly, Battlesuit|M10 T5 Sv3+ W4 Ld7+ OC2',
    'Crisis Fireknife Battlesuits|120|3|Vehicle, Walker, Fly, Battlesuit|M10 T5 Sv3+ W4 Ld7+ OC2',
    'Crisis Sunforge Battlesuits|140|3|Vehicle, Walker, Fly, Battlesuit|M10 T5 Sv3+ W4 Ld7+ OC2',
    'Broadside Battlesuits|80|1|Vehicle, Walker, Battlesuit|M5 T6 Sv2+ W8 Ld7+ OC2',
    'Ghostkeel Battlesuit|160|1|Vehicle, Walker, Fly, Battlesuit|M10 T8 Sv2+ W12 Ld7+ OC3',
    'Riptide Battlesuit|190|1|Vehicle, Walker, Fly, Battlesuit|M10 T9 Sv2+ W14 Ld7+ OC4',

    // Vehicles, Transports, Aircraft & Titanic
    'Piranhas|65|1|Vehicle, Fly|M14 T7 Sv4+ W7 Ld7+ OC2',
    'Devilfish|75|1|Vehicle, Transport, Fly|M12 T9 Sv3+ W11 Ld7+ OC2',
    'Hammerhead Gunship|145|1|Vehicle, Fly|M10 T10 Sv3+ W14 Ld7+ OC3',
    'Sky Ray Gunship|140|1|Vehicle, Fly, Markerlight|M10 T10 Sv3+ W14 Ld7+ OC3',
    // TODO(11e-verify): Confirm MFM points for Razorshark, Sun Shark Bomber, and Ta'unar Supremacy Armour
    'Razorshark Strike Fighter|170|1|Vehicle, Aircraft, Fly|M20 T8 Sv3+ W12 Ld7+ OC0',
    'Sun Shark Bomber|160|1|Vehicle, Aircraft, Fly|M20 T8 Sv3+ W12 Ld7+ OC0',
    'Stormsurge|360|1|Vehicle, Titanic, Walker|M8 T11 Sv2+ W20 Ld7+ OC6',
    "Ta'unar Supremacy Armour|790|1|Vehicle, Titanic, Walker, Battlesuit|M8 T13 Sv2+ W30 Ld7+ OC10"
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    'Commander Shadowsun|High-energy Fusion Blaster (x2)|r|18|2|2|10|-4|D6|Melta 2',
    'Commander Shadowsun|Flechette Launcher|r|18|5|2|3|0|1|',
    'Commander Shadowsun|Light Missile Pod|r|24|2|2|7|-1|2|',
    'Commander Shadowsun|Pulse Pistol|r|12|1|3|5|0|1|PIS',
    'Commander Shadowsun|Battlesuit Fists|m||3|4|5|0|1|',
    'Commander Farsight|High-intensity Plasma Rifle|r|24|2|2|8|-3|3|',
    'Commander Farsight|Dawn Blade (Strike)|m||4|2|10|-2|3|',
    'Commander Farsight|Dawn Blade (Sweep)|m||8|2|6|-1|1|',
    'The Twin Lance|Scatterflare Fusillade|r|18|6|2|6|-1|1|Assault',
    'The Twin Lance|Twin Fusion Blasters|r|12|2|2|9|-4|D6|Melta 2',
    'The Twin Lance|Lance-strikes & Battlesuit Fists|m||6|2|8|-2|2|',
    'Darkstrider|Shade|r|18|2|2|4|0|1|Assault',
    'Darkstrider|Close Combat Weapon|m||3|3|3|0|1|',

    // Characters
    'Commander in Coldstar Battlesuit|High-output Burst Cannon|r|18|8|3|5|0|1|',
    'Commander in Coldstar Battlesuit|Cyclic Ion Blaster (Overcharge)|r|18|3|3|8|-2|2|HZ',
    'Commander in Coldstar Battlesuit|Battlesuit Fists|m||4|4|5|0|1|',
    'Commander in Enforcer Battlesuit|Cyclic Ion Blaster (Overcharge)|r|18|3|3|8|-2|2|HZ',
    'Commander in Enforcer Battlesuit|Plasma Rifle|r|24|1|3|8|-3|3|',
    'Commander in Enforcer Battlesuit|Battlesuit Fists|m||4|4|5|0|1|',
    'Commander in Crisis Battlesuit|Cyclic Ion Blaster (Overcharge)|r|18|3|3|8|-2|2|HZ',
    'Commander in Crisis Battlesuit|Battlesuit Fists|m||4|4|5|0|1|',
    'Cadre Fireblade|Fireblade Pulse Rifle|r|30|3|3|5|-1|2|RF',
    'Cadre Fireblade|Close Combat Weapon|m||3|4|3|0|1|',
    'Ethereal|Honour Stave|m||3|3|5|0|1|',
    'Firesight Team|Longshot Pulse Rifles|r|36|3|3|5|-1|2|HV PREC',
    'Firesight Team|Close Combat Weapons|m||3|5|3|0|1|',
    'Kroot Lone-Spear|Kroot Long Gun|r|36|1|3|6|-2|3|HV PREC',
    'Kroot Lone-Spear|Close Combat Weapon|m||3|3|4|0|1|',
    'Kroot Lone-Spear|Kalamandra\u2019s Bite|m||4|3|5|-1|1|',
    'Kroot Flesh Shaper|Kroot Scattergun|r|12|2|4|4|0|1|Assault',
    'Kroot Flesh Shaper|Twin Ritual Blades|m||4|2|5|-1|1|SH1',
    'Kroot Trail Shaper|Kroot Rifle|r|24|1|4|4|0|1|RF',
    'Kroot Trail Shaper|Shaper\u2019s Blade|m||4|2|5|-1|1|',
    'Kroot War Shaper|Dart-bow & Tri-blade|r|24|1|3|4|-1|2|AT',
    'Kroot War Shaper|Bladestave & Prey-hook|m||4|2|5|-1|2|LH',

    // Battleline & Infantry
    'Breacher Team|Pulse Blaster|r|10|2|3|6|-1|1|Assault',
    'Breacher Team|Pulse Pistol|r|12|1|4|5|0|1|PIS',
    'Breacher Team|Close Combat Weapon|m||1|5|3|0|1|',
    'Strike Team|Pulse Rifle|r|30|1|4|5|0|1|RF',
    'Strike Team|Pulse Pistol|r|12|1|4|5|0|1|PIS',
    'Strike Team|Close Combat Weapon|m||1|5|3|0|1|',
    'Pathfinder Team|Pulse Carbine|r|20|2|4|5|0|1|',
    'Pathfinder Team|Pulse Pistol|r|12|1|4|5|0|1|PIS',
    'Pathfinder Team|Close Combat Weapon|m||1|5|3|0|1|',
    'Stealth Battlesuits|Burst Cannon|r|18|4|4|5|0|1|',
    'Stealth Battlesuits|Battlesuit Fists|m||2|5|4|0|1|',
    'Kroot Carnivores|Kroot Rifle|r|24|1|4|4|0|1|RF',
    'Kroot Carnivores|Close Combat Weapon|m||2|3|4|0|1|',
    'Kroot Farstalkers|Farstalker Firearm|r|24|1|4|4|0|1|RF',
    'Kroot Farstalkers|Close Combat Weapon|m||2|3|4|0|1|',
    'Vespid Stingwings|Neutron Blaster|r|18|2|4|5|-2|2|',
    'Vespid Stingwings|Stingwing Claws|m||2|4|4|0|1|',

    // Beasts & Mounted
    'Kroot Hounds|Ripping Fangs|m||3|3|3|0|1|',
    'Krootox Rampagers|Kroot Pistol & Hunting Javelins|r|12|2|4|5|-1|1|PIS Assault',
    'Krootox Rampagers|Hunting Blades|m||4|3|6|-1|2|',
    'Krootox Riders|Repeater Cannon|r|36|2|4|7|-1|2|RF',
    'Krootox Riders|Krootox Fists|m||4|3|6|-1|2|',

    // Battlesuits & Walkers
    'Crisis Starscythe Battlesuits|Burst Cannon (x2)|r|18|8|4|5|0|1|',
    'Crisis Starscythe Battlesuits|Battlesuit Fists|m||3|5|5|0|1|',
    'Crisis Fireknife Battlesuits|Plasma Rifle (x2)|r|24|2|4|8|-3|3|',
    'Crisis Fireknife Battlesuits|Battlesuit Fists|m||3|5|5|0|1|',
    'Crisis Sunforge Battlesuits|Fusion Blaster (x2)|r|12|2|4|9|-4|D6|Melta 2',
    'Crisis Sunforge Battlesuits|Battlesuit Fists|m||3|5|5|0|1|',
    'Broadside Battlesuits|Heavy Rail Rifle|r|60|2|4|12|-4|D6+1|HV DW',
    'Broadside Battlesuits|Crushing Bulk|m||3|5|6|0|1|',
    'Ghostkeel Battlesuit|Cyclic Ion Raker (Overcharge)|r|36|6|4|8|-2|3|HZ',
    'Ghostkeel Battlesuit|Twin T\u2019au Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover',
    'Ghostkeel Battlesuit|Ghostkeel Fists|m||3|5|6|0|2|',
    'Riptide Battlesuit|Heavy Burst Cannon|r|36|12|4|6|-1|2|DW',
    'Riptide Battlesuit|Twin Plasma Rifle|r|24|1|4|8|-3|3|',
    'Riptide Battlesuit|Missile Drones (x2)|r|30|4|5|7|-1|2|',
    'Riptide Battlesuit|Riptide Fists|m||6|5|6|0|2|',

    // Vehicles, Transports, Aircraft & Titanic
    'Piranhas|Piranha Burst Cannon|r|18|4|4|6|-1|1|',
    'Piranhas|Twin Pulse Carbine|r|20|2|4|5|0|1|Assault',
    'Piranhas|Armoured Hull|m||2|5|4|0|1|',
    'Devilfish|Accelerator Burst Cannon|r|18|4|4|6|-1|1|',
    'Devilfish|Twin Pulse Carbine (x2)|r|20|4|4|5|0|1|Assault',
    'Devilfish|Armoured Hull|m||3|5|6|0|1|',
    'Hammerhead Gunship|Railgun|r|72|1|4|20|-5|D6+6|HV DW',
    'Hammerhead Gunship|Accelerator Burst Cannon (x2)|r|18|8|4|6|-1|1|',
    'Hammerhead Gunship|Armoured Hull|m||3|5|6|0|1|',
    'Sky Ray Gunship|Seeker Missile Rack|r|72|3|4|14|-3|D6+1|',
    'Sky Ray Gunship|Accelerator Burst Cannon (x2)|r|18|8|4|6|-1|1|',
    'Sky Ray Gunship|Armoured Hull|m||3|5|6|0|1|',
    'Razorshark Strike Fighter|Quad Ion Turret (Overcharge)|r|30|8|4|8|-2|2|HZ',
    'Razorshark Strike Fighter|Accelerator Burst Cannon|r|18|4|4|6|-1|1|',
    'Razorshark Strike Fighter|Armoured Hull|m||3|5|6|0|1|',
    'Sun Shark Bomber|Missile Pod (x2)|r|30|4|4|7|-1|2|',
    'Sun Shark Bomber|Twin Ion Rifle (Overcharge)|r|30|3|4|8|-2|2|HZ',
    'Sun Shark Bomber|Armoured Hull|m||3|5|6|0|1|',
    'Stormsurge|Pulse Blastcannon (Focused)|r|24|2|4|24|-6|12|HV',
    'Stormsurge|Cluster Rocket System|r|48|4D6|4|5|0|1|BL',
    'Stormsurge|Twin Smart Missile System|r|30|3|4|5|0|1|IND',
    'Stormsurge|Thunderous Footfalls|m||3|5|8|-1|2|',
    "Ta'unar Supremacy Armour|Pulse Ordnance Multi-driver|r|72|8|3|12|-3|3|BL",
    "Ta'unar Supremacy Armour|Tri-axis Ion Cannon (x2)|r|36|2D6|3|9|-2|3|BL HZ",
    "Ta'unar Supremacy Armour|Smart Missile Systems (x4)|r|30|12|3|5|0|1|IND",
    "Ta'unar Supremacy Armour|Crushing Feet|m||4|5|10|-1|3|"
  ].join('\n');

  var INVL = {
    'Commander Shadowsun': 5,
    'Commander Farsight': 4,
    'The Twin Lance': 4,
    'Commander in Coldstar Battlesuit': 4,
    'Commander in Enforcer Battlesuit': 4,
    'Commander in Crisis Battlesuit': 4,
    'Ethereal': 5,
    'Crisis Sunforge Battlesuits': 4,
    'Riptide Battlesuit': 4,
    'Stormsurge': 4,
    "Ta'unar Supremacy Armour": 4
  };

  var AB = {
    'Commander Shadowsun': [
      'Hero of the Empire (Aura): friendly T\u2019au Empire units within 6 Units re-roll Hit rolls of 1 in Shooting.',
      'Command-link Drone (Aura): when a friendly T\u2019au Empire unit within 6 Units is targeted by a Stratagem, roll 1D6: on a 5+, gain 1 CP.',
      'Agile Combatant: eligible to shoot in a turn in which she Fell Back. Lone Operative & Stealth.'
    ],
    'Commander Farsight': [
      'Way of the Short Blade: attached unit adds +1 to Wound rolls for attacks targeting enemies within 9 Units.',
      'Puretide\u2019s Teachings: once per battle round, reduce a Stratagem CP cost targeting his unit by 1.'
    ],
    'The Twin Lance': [
      'Close-range Fusillade: may shoot Ranged weapons in melee as melee profiles and make a 6-Unit Normal move (or 10-Unit Fall Back) at the end of the Fight Phase.'
    ],
    'Darkstrider': [
      'Structural Analyser: attached Pathfinder Team adds +1 to Wound rolls in Shooting. Jammer Array: enemy Reserves cannot set up within 12 Units.'
    ],
    'Commander in Coldstar Battlesuit': [
      'Coldstar Commander: attached Crisis unit has Move 12 Units and its ranged weapons gain Assault.'
    ],
    'Commander in Enforcer Battlesuit': [
      'Enforcer Commander: incoming ranged attacks targeting his attached unit worsen their AP by 1 (minimum 0).'
    ],
    'Commander in Crisis Battlesuit': [
      'Crisis Command: attached unit may declare a Charge in a turn in which it Fell Back.'
    ],
    'Cadre Fireblade': [
      'Volley Fire: attached unit adds +1 Attack to all Pulse weapons.'
    ],
    'Ethereal': [
      'Coordinated Leadership: in your Command Phase, roll 1D6: on a 4+, gain 1 CP. Failure is Not an Option: attached unit gains Feel No Pain 5+.'
    ],
    'Firesight Team': [
      'Lone Operative, Stealth. Precise Marksman: re-roll Hit rolls while Guided.'
    ],
    'Kroot Lone-Spear': [
      'Lone Operative, Stealth, Scouts 7". Advanced Scouting: after this model shoots an enemy unit, friendly Kroot units re-roll Hit rolls against that target this phase.'
    ],
    'Kroot Flesh Shaper': [
      'Rites of Feasting: attached Kroot unit gains Sustained Hits 1 in melee (and Feel No Pain 6+, rising to 5+ after destroying an enemy in melee).'
    ],
    'Kroot Trail Shaper': [
      'Trail-blazer: after deployment, redeploy up to 2 Kroot units. Reactive Move: once per turn when an enemy ends a move within 9 Units, make a 6-Unit Normal move.'
    ],
    'Kroot War Shaper': [
      'War-leader: once per battle round, reduce a Stratagem CP cost targeting his unit by 1.'
    ],
    'Breacher Team': [
      'Breach and Clear: re-roll Wound rolls for attacks targeting enemy units within 3 Units of an Objective.'
    ],
    'Strike Team': [
      'Suppression Volley: enemy Infantry hit by this unit suffer -1 to Hit until the start of your next turn.'
    ],
    'Pathfinder Team': [
      'Target Uploaded: can act as an Observer twice per Shooting Phase. Scouts 7".'
    ],
    'Stealth Battlesuits': [
      'Forward Observers: when this unit is the Observer, the Guided unit re-rolls Hit rolls of 1 and Wound rolls of 1 against the Spotted target. Infiltrators, Stealth.'
    ],
    'Kroot Carnivores': [
      'Fieldcraft: sticky objectives; keeps control of an Objective after moving off it. Scouts 7".'
    ],
    'Kroot Farstalkers': [
      'Bounty Hunters: gain Lethal Hits and Precision against a nominated enemy unit. Infiltrators.'
    ],
    'Vespid Stingwings': [
      'Deep Strike. Airborne Agility: at the end of your opponent\u2019s turn, if not Engaged, may enter Strategic Reserves.'
    ],
    'Krootox Rampagers': [
      'Linebreakers: inflicts D3 Mortal Wounds on a 4+ per model after finishing a Charge move.'
    ],
    'Crisis Starscythe Battlesuits': [
      'Starscythe: ranged attacks improve AP by 1 against non-Monster/Vehicle targets. May shoot after Falling Back.'
    ],
    'Crisis Fireknife Battlesuits': [
      'Fireknife: re-roll Hit rolls of 1 (all Hit rolls if target is at Starting Strength).'
    ],
    'Crisis Sunforge Battlesuits': [
      'Sunforge: re-roll Wound rolls and Damage rolls against Monster and Vehicle targets.'
    ],
    'Broadside Battlesuits': [
      'Advanced Armour: Feel No Pain 4+ against Mortal Wounds.',
      'Weapon Support System: ignores negative modifiers to Hit rolls.'
    ],
    'Ghostkeel Battlesuit': [
      'Infiltrators, Lone Operative, Stealth. Stealth Drones: twice per battle, reduce the damage of an incoming attack to 0.'
    ],
    'Riptide Battlesuit': [
      'Weapon Support System: ignores negative modifiers to Hit rolls. Nova Charge: once per battle, ranged weapons gain Devastating Wounds.'
    ],
    'Hammerhead Gunship': [
      'Targeting Array: +1 to Hit when targeting Monster or Vehicle units.'
    ],
    'Sky Ray Gunship': [
      'Velocity Tracker: re-roll Hit rolls against Fly units; re-roll 1 Hit and 1 Wound roll when shooting.'
    ],
    'Devilfish': [
      'Carries 12 Infantry models.',
      'Rapid Deployment: units disembarking after a Normal Move may still shoot (cannot charge).'
    ]
  };

  var DB = {
    "Mont'ka": 'Killing Blow: in Battle Rounds 1 to 3, friendly ranged weapons have Assault, and while Guided gain Lethal Hits.',
    'Retaliation Cadre': 'Bonded Heroes: Battlesuit ranged attacks within 12 Units add +1 Strength, and within 8 Units improve AP by 1.',
    'Kauyon': 'Patient Hunter: from Battle Round 3 onwards, friendly ranged weapons gain Sustained Hits 1 (Sustained Hits 2 if Guided).',
    'Kroot Hunting Pack': 'Hunter\u2019s Instincts: Kroot models add +1 to Hit against targets below Starting Strength, and +1 to Wound against targets below Half-strength.',
    'Auxiliary Cadre': 'Integrated Command Structure: enemy units within 9 Units of Kroot/Vespid suffer -1 AP protection against T\u2019au attacks; Kroot/Vespid within 9 Units of T\u2019au gain +2 Strength in melee.',
    'Experimental Prototype Cadre': 'Superior Craftsmanship: add +6 Units to the Range characteristic of T\u2019au Empire ranged weapons.',
    'Advanced Acquisition Cadre': 'Expert Fieldcraft: Pathfinder Teams and Stealth Battlesuits gain +1 to Hit and +1 to Wound against enemy units within 3 Units of an Objective.'
  };

  var DET = {
    "Mont'ka": 'Killing Blow',
    'Retaliation Cadre': 'Bonded Heroes',
    'Kauyon': 'Patient Hunter',
    'Kroot Hunting Pack': "Hunter's Instincts",
    'Auxiliary Cadre': 'Integrated Command Structure',
    'Experimental Prototype Cadre': 'Superior Craftsmanship',
    'Advanced Acquisition Cadre': 'Expert Fieldcraft'
  };

  // 11th Edition T'au Empire Faction Pack DP costs
  var DPC = {
    "Mont'ka": 3,
    'Retaliation Cadre': 3,
    'Kauyon': 2,
    'Kroot Hunting Pack': 2,
    'Auxiliary Cadre': 1,
    'Experimental Prototype Cadre': 1,
    'Advanced Acquisition Cadre': 1
  };

  var EPIC = {
    'Commander Shadowsun': [],
    'The Twin Lance': [],
    'Firesight Team': [],
    'Kroot Lone-Spear': [],
    'Commander Farsight': [
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits'
    ],
    'Commander in Coldstar Battlesuit': [
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits'
    ],
    'Commander in Enforcer Battlesuit': [
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits'
    ],
    'Commander in Crisis Battlesuit': [
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits'
    ],
    'Darkstrider': ['Pathfinder Team'],
    'Cadre Fireblade': ['Breacher Team', 'Strike Team'],
    'Ethereal': ['Breacher Team', 'Strike Team'],
    'Kroot Flesh Shaper': ['Kroot Carnivores', 'Kroot Farstalkers'],
    'Kroot Trail Shaper': ['Kroot Carnivores', 'Kroot Farstalkers'],
    'Kroot War Shaper': ['Kroot Carnivores', 'Kroot Farstalkers']
  };

  var MAXM = {
    'Breacher Team': 2,
    'Strike Team': 2,
    'Kroot Carnivores': 2,
    'Kroot Hounds': 2,
    'Krootox Rampagers': 2,
    'Krootox Riders': 3,
    'Vespid Stingwings': 2,
    'Broadside Battlesuits': 3
  };

  // Non-linear squad size / points tiers in 11th Edition MFM
  var SZ = {
    'Broadside Battlesuits': [[1, 80], [2, 160], [3, 250]],
    'Kroot Carnivores': [[10, 65], [20, 130]],
    'Kroot Hounds': [[5, 40], [10, 80]],
    'Krootox Rampagers': [[3, 85], [6, 170]],
    'Krootox Riders': [[1, 45], [2, 90], [3, 135]],
    'Vespid Stingwings': [[5, 65], [10, 130]]
  };

  var ALT = {
    'Commander in Coldstar Battlesuit': {
      sq: [
        {
          n: 'Fusion Blasters (x4)',
          rep: ['High-output Burst Cannon', 'Cyclic Ion Blaster (Overcharge)'],
          w: ['Fusion Blaster (x4)|r|12|4|3|9|-4|D6|Melta 2']
        },
        {
          n: 'Plasma Rifles (x4)',
          rep: ['High-output Burst Cannon', 'Cyclic Ion Blaster (Overcharge)'],
          w: ['Plasma Rifle (x4)|r|24|4|3|8|-3|3|']
        },
        {
          n: 'T\u2019au Flamers (x4)',
          rep: ['High-output Burst Cannon', 'Cyclic Ion Blaster (Overcharge)'],
          w: ['T\u2019au Flamer (x4)|r|12|4D6|?|4|0|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Commander in Enforcer Battlesuit': {
      sq: [
        {
          n: 'Missile Pods (x4)',
          rep: ['Cyclic Ion Blaster (Overcharge)', 'Plasma Rifle'],
          w: ['Missile Pod (x4)|r|30|8|3|7|-1|2|']
        },
        {
          n: 'Fusion Blasters (x4)',
          rep: ['Cyclic Ion Blaster (Overcharge)', 'Plasma Rifle'],
          w: ['Fusion Blaster (x4)|r|12|4|3|9|-4|D6|Melta 2']
        }
      ]
    },
    'Commander in Crisis Battlesuit': {
      sq: [
        {
          n: 'Plasma Rifle',
          rep: ['Cyclic Ion Blaster (Overcharge)'],
          w: ['Plasma Rifle|r|24|1|3|8|-3|3|']
        },
        {
          n: 'Missile Pod',
          rep: ['Cyclic Ion Blaster (Overcharge)'],
          w: ['Missile Pod|r|30|2|3|7|-1|2|']
        }
      ]
    },
    'Pathfinder Team': {
      md: [
        {
          g: 'Special weapons (up to 3)',
          cap: 3,
          o: [
            { n: 'Rail Rifle', slot: 'r', w: ['Rail Rifle|r|30|1|4|10|-4|3|HV DW'] },
            { n: 'Ion Rifle (Overcharge)', slot: 'r', w: ['Ion Rifle (Overcharge)|r|30|3|4|8|-2|2|HZ'] }
          ]
        }
      ]
    },
    'Stealth Battlesuits': {
      md: [
        {
          g: 'Shas\u2019vre Special Weapon',
          cap: 1,
          o: [
            { n: 'Fusion Blaster', slot: 'r', w: ['Fusion Blaster|r|12|1|4|9|-4|D6|Melta 2'] }
          ]
        }
      ]
    },
    'Kroot Carnivores': {
      md: [
        {
          g: 'Heavy Weapon (1 per 10 models)',
          cap: 1,
          o: [
            { n: 'Tanglebomb Launcher', slot: 'r', w: ['Tanglebomb Launcher|r|24|D3|4|5|0|1|BL'] }
          ]
        }
      ]
    },
    'Vespid Stingwings': {
      md: [
        {
          g: 'Special Weapons (1 each per 5 models)',
          cap: 3,
          o: [
            { n: 'T\u2019au Flamer', slot: 'r', w: ['T\u2019au Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] },
            { n: 'Neutron Grenade Launcher', slot: 'r', w: ['Neutron Grenade Launcher|r|18|D3|4|4|-1|1|BL'] },
            { n: 'Neutron Rail Rifle', slot: 'r', w: ['Neutron Rail Rifle|r|30|1|4|10|-4|3|HV DW'] }
          ]
        }
      ]
    },
    'Krootox Riders': {
      sq: [
        {
          n: 'Tanglecannon',
          rep: ['Repeater Cannon'],
          w: ['Tanglecannon|r|36|D3|4|6|0|1|BL']
        }
      ]
    },
    'Kroot Lone-Spear': {
      sq: [
        {
          n: 'Blast Javelin & Hunting Javelin',
          rep: ['Kroot Long Gun'],
          w: ['Blast Javelin|r|18|D6|3|10|-2|2|Assault BL']
        }
      ]
    },
    'Crisis Starscythe Battlesuits': {
      sq: [
        {
          n: 'T\u2019au Flamers (x2)',
          rep: ['Burst Cannon (x2)'],
          w: ['T\u2019au Flamer (x2)|r|12|2D6|?|4|0|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Crisis Fireknife Battlesuits': {
      sq: [
        {
          n: 'Missile Pods (x2)',
          rep: ['Plasma Rifle (x2)'],
          w: ['Missile Pod (x2)|r|30|4|4|7|-1|2|']
        },
        {
          n: 'Plasma Rifle & Missile Pod',
          rep: ['Plasma Rifle (x2)'],
          w: ['Plasma Rifle|r|24|1|4|8|-3|3|', 'Missile Pod|r|30|2|4|7|-1|2|']
        }
      ]
    },
    'Broadside Battlesuits': {
      sq: [
        {
          n: 'High-yield Missile Pods',
          rep: ['Heavy Rail Rifle'],
          w: ['High-yield Missile Pods|r|30|6|4|7|-1|2|']
        }
      ],
      md: [
        {
          g: 'Secondary Wargear (up to 2)',
          cap: 2,
          o: [
            { n: 'Twin Plasma Rifle', slot: 'r', w: ['Twin Plasma Rifle|r|24|1|4|8|-3|3|'] },
            { n: 'Twin Smart Missile System', slot: 'r', w: ['Twin Smart Missile System|r|30|3|4|5|0|1|IND'] },
            { n: 'Seeker Missile (One Shot)', slot: 'r', w: ['Seeker Missile|r|72|1|4|14|-3|D6+1|'] }
          ]
        }
      ]
    },
    'Ghostkeel Battlesuit': {
      sq: [
        {
          n: 'Fusion Collider',
          rep: ['Cyclic Ion Raker (Overcharge)'],
          w: ['Fusion Collider|r|18|2|4|12|-4|D6|Melta 2']
        }
      ]
    },
    'Riptide Battlesuit': {
      sq: [
        {
          n: 'Ion Accelerator (Overcharge, +25 pts)',
          rep: ['Heavy Burst Cannon'],
          w: ['Ion Accelerator (Overcharge)|r|72|6|4|10|-3|4|BL HZ']
        }
      ],
      md: [
        {
          g: 'Secondary Weapon (default Twin Plasma Rifle)',
          cap: 1,
          o: [
            { n: 'Twin Fusion Blaster', slot: 'r', w: ['Twin Fusion Blaster|r|12|1|4|9|-4|D6|Melta 2'] },
            { n: 'Twin Smart Missile System', slot: 'r', w: ['Twin Smart Missile System|r|30|3|4|5|0|1|IND'] }
          ]
        }
      ]
    },
    'Piranhas': {
      sq: [
        {
          n: 'Piranha Fusion Blaster',
          rep: ['Piranha Burst Cannon'],
          w: ['Piranha Fusion Blaster|r|12|1|4|9|-4|D6|Melta 4']
        }
      ]
    },
    'Hammerhead Gunship': {
      sq: [
        {
          n: 'Ion Cannon (Overcharge)',
          rep: ['Railgun'],
          w: ['Ion Cannon (Overcharge)|r|60|D6+3|4|8|-2|3|BL HZ']
        }
      ]
    },
    'Stormsurge': {
      sq: [
        {
          n: 'Pulse Driver Cannon',
          rep: ['Pulse Blastcannon (Focused)'],
          w: ['Pulse Driver Cannon|r|72|D6+3|4|12|-3|3|BL']
        }
      ]
    }
  };

  var CAP = {
    'Devilfish': 12
  };

  var FDECK = {};

  // Rectangular hull footprints only (Battlesuits & Walkers stay circular)
  var V_DIM = {
    'Piranhas': { l: 3.4, w: 3.0 },
    'Devilfish': { l: 6.5, w: 4 },
    'Hammerhead Gunship': { l: 6.5, w: 4 },
    'Sky Ray Gunship': { l: 6.5, w: 4 },
    'Razorshark Strike Fighter': { l: 7.5, w: 6.5 },
    'Sun Shark Bomber': { l: 7.5, w: 6.5 }
  };

  var ARMYRULE = {
    t: 'For the Greater Good',
    d: 'In your Shooting Phase, before a unit shoots, make it a Guided unit and pick another friendly unit that has not shot as its Observer, plus one enemy Spotted unit. The Guided unit gets +1 to Hit against the Spotted unit and -1 to Hit against any other unit. If the Observer has Markerlight, the Guided unit also ignores Benefit of Cover against the Spotted unit.'
  };

  var DEEP_STRIKE = [
    'Commander Shadowsun',
    'Commander Farsight',
    'The Twin Lance',
    'Commander in Coldstar Battlesuit',
    'Commander in Enforcer Battlesuit',
    'Commander in Crisis Battlesuit',
    'Vespid Stingwings',
    'Crisis Starscythe Battlesuits',
    'Crisis Fireknife Battlesuits',
    'Crisis Sunforge Battlesuits'
  ];

  var INFILTRATORS = [
    'Commander Shadowsun',
    'Darkstrider',
    'Stealth Battlesuits',
    'Kroot Farstalkers',
    'Ghostkeel Battlesuit'
  ];

  var SCOUTS = {
    'Pathfinder Team': 7,
    'Kroot Carnivores': 7,
    'Kroot Lone-Spear': 7,
    'Kroot Hounds': 7,
    'Krootox Rampagers': 7,
    'Krootox Riders': 7,
    'Piranhas': 9
  };

  var FNP_MW = {
    'Broadside Battlesuits': 4
  };

  var ROLES = {
    screen: [
      'Strike Team',
      'Pathfinder Team',
      'Stealth Battlesuits',
      'Kroot Carnivores',
      'Kroot Hounds',
      'Kroot Farstalkers',
      'Piranhas'
    ],
    artillery: [],
    gunline: [
      'Commander Shadowsun',
      'Darkstrider',
      'Commander in Coldstar Battlesuit',
      'Commander in Enforcer Battlesuit',
      'Commander in Crisis Battlesuit',
      'Cadre Fireblade',
      'Ethereal',
      'Firesight Team',
      'Kroot Lone-Spear',
      'Breacher Team',
      'Vespid Stingwings',
      'Krootox Riders',
      'Crisis Starscythe Battlesuits',
      'Crisis Fireknife Battlesuits',
      'Crisis Sunforge Battlesuits',
      'Broadside Battlesuits',
      'Ghostkeel Battlesuit',
      'Riptide Battlesuit',
      'Hammerhead Gunship',
      'Sky Ray Gunship',
      'Stormsurge',
      "Ta'unar Supremacy Armour"
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Commander Shadowsun': 'gunline',
    'Commander Farsight': 'hybrid',
    'The Twin Lance': 'hybrid',
    'Darkstrider': 'gunline',
    'Commander in Coldstar Battlesuit': 'gunline',
    'Commander in Enforcer Battlesuit': 'gunline',
    'Commander in Crisis Battlesuit': 'gunline',
    'Cadre Fireblade': 'gunline',
    'Ethereal': 'gunline',
    'Firesight Team': 'gunline',
    'Kroot Lone-Spear': 'gunline',
    'Kroot Flesh Shaper': 'melee',
    'Kroot Trail Shaper': 'hybrid',
    'Kroot War Shaper': 'hybrid',
    'Breacher Team': 'gunline',
    'Strike Team': 'screen',
    'Pathfinder Team': 'screen',
    'Stealth Battlesuits': 'screen',
    'Kroot Carnivores': 'screen',
    'Kroot Farstalkers': 'screen',
    'Vespid Stingwings': 'gunline',
    'Kroot Hounds': 'screen',
    'Krootox Rampagers': 'melee',
    'Krootox Riders': 'gunline',
    'Crisis Starscythe Battlesuits': 'gunline',
    'Crisis Fireknife Battlesuits': 'gunline',
    'Crisis Sunforge Battlesuits': 'gunline',
    'Broadside Battlesuits': 'gunline',
    'Ghostkeel Battlesuit': 'gunline',
    'Riptide Battlesuit': 'gunline',
    'Piranhas': 'screen',
    'Devilfish': 'transport',
    'Hammerhead Gunship': 'gunline',
    'Sky Ray Gunship': 'gunline',
    'Razorshark Strike Fighter': 'aircraft',
    'Sun Shark Bomber': 'aircraft',
    'Stormsurge': 'gunline',
    "Ta'unar Supremacy Armour": 'gunline'
  };

  /* ---- Helpers ---- */

  function isTauArmy(army) {
    return !!(army && army.f === 'tau');
  }

  function hasDet(army, name) {
    return !!(army && Array.isArray(army.dets) && army.dets.indexOf(name) !== -1);
  }

  function defaultWnf(S, T) {
    if (S >= 2 * T) return [2, 'S \u2265 2 \u00d7 T'];
    if (S > T) return [3, 'S > T'];
    if (S === T) return [4, 'S = T'];
    if (S <= T / 2) return [6, 'S \u2264 T \u00f7 2'];
    return [5, 'S < T'];
  }

  function isAtStartingStrength(u) {
    if (!u || !Array.isArray(u.models) || !u.models.length) return false;
    if (u.n > 1) return u.models.length >= u.n;
    var wMatch = /W(\d+)/.exec(u.stats || '');
    var w0 = wMatch ? +wMatch[1] : 1;
    var m0 = u.models[0];
    return (m0.w == null ? w0 : m0.w) >= w0;
  }

  function tauRadius(kw, nm) {
    if (/^(Crisis|Stealth|Commander in Crisis|Commander in Coldstar|Commander in Enforcer|Commander Farsight|The Twin Lance)/.test(nm || '')) return 1;
    if (/Titanic|Aircraft/.test(kw || '')) return 3;
    if (/Vehicle|Walker|Monster|Transport/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
    if (/Battlesuit/.test(kw || '')) return 1;
    return 0.7;
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    onFnp: function (u) {
      return hooks.onFnpMod(u, false);
    },

    onFnpMod: function (u, isMW) {
      if (!u) return null;
      var best = null;
      if (isMW && u.name === 'Broadside Battlesuits') {
        best = 4;
      }
      if (u.ldr === 'Ethereal' || u.name === 'Ethereal') {
        best = best ? Math.min(best, 5) : 5;
      }
      if (u.ldr === 'Kroot Flesh Shaper' || u.name === 'Kroot Flesh Shaper') {
        best = best ? Math.min(best, 6) : 6;
      }
      return best;
    },

    onFightsFirst: function () {
      return false;
    },

    onMoveMod: function (u) {
      if (u && u.ldr === 'Commander in Coldstar Battlesuit') return 2;
      return 0;
    },

    onAdvanceMod: function () {
      return 0;
    },

    onChargeMod: function () {
      return 0;
    },

    canShootAfterAdvance: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      var round = (ctx && ctx.round) || 1;
      if (u && u.ldr === 'Commander in Coldstar Battlesuit') return true;
      return isTauArmy(A) && hasDet(A, "Mont'ka") && round <= 3;
    },

    canShootAfterFallBack: function (u) {
      return !!(u && /^(Commander Shadowsun|Crisis Starscythe Battlesuits|The Twin Lance)$/.test(u.name));
    },

    canChargeAfterFallBack: function (u) {
      return !!(u && u.ldr === 'Commander in Crisis Battlesuit');
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      if (transport.name === 'Devilfish') {
        return /Infantry/.test(u.kw || '') && !/Battlesuit|Kroot|Mounted/.test(u.kw || '') && u.name !== 'Vespid Stingwings';
      }
      return /Infantry/.test(u.kw || '');
    },

    canAssaultDisembark: function () {
      return false;
    },

    onStickyObjective: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (isTauArmy(A) && u.name === 'Kroot Carnivores' && !u.bs) {
        return 'Kroot Carnivores (Fieldcraft)';
      }
      return '';
    },

    onPostCharge: function () {
      return null;
    },

    // Commander Farsight & Kroot War Shaper (-1 CP once per battle round)
    onStratCost: function (u, stratId, baseCost) {
      if (u && (u.name === 'Commander Farsight' || u.ldr === 'Commander Farsight' ||
          u.name === 'Kroot War Shaper' || u.ldr === 'Kroot War Shaper') && !u.freeStratUsed) {
        return Math.max(0, baseCost - 1);
      }
      return baseCost;
    },

    // Lone Operative (>12")
    onTargetFilter: function (u, t, w, d) {
      if (t && /^(Commander Shadowsun|Firesight Team|Kroot Lone-Spear|Ghostkeel Battlesuit)$/.test(t.name) && d > 12 + 1e-9) {
        return false;
      }
      return true;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var uArm = ctx && ctx.arm && ctx.arm[u.p];
      var tArm = ctx && ctx.arm && ctx.arm[t.p];
      var ta = isTauArmy(uArm);
      var tTa = isTauArmy(tArm);
      var stealthTarget = t && /^(Commander Shadowsun|Stealth Battlesuits|Firesight Team|Kroot Lone-Spear|Ghostkeel Battlesuit)$/.test(t.name);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      if (!ta && !tTa && !stealthTarget && !(t && t.ldr === 'Commander in Enforcer Battlesuit')) return R;

      var ds = (ta && uArm.dets) || [];
      var units = (ctx && ctx.units) || [];
      var OBJ = (ctx && ctx.OBJ) || [];
      var ed = ctx && ctx.ed;
      var objIn = ctx && ctx.objIn;
      var round = (ctx && ctx.round) || 1;
      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo != null ? ctx.tNo : 0);
      var wnf = (ctx && typeof ctx.wnf === 'function') ? ctx.wnf : defaultWnf;

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var r1 = !!R.r1;
      var rha = !!R.rha;
      var wr1 = !!R.wr1;
      var wra = !!R.wra;
      var wm = R.wm || 0;
      var cv = R.cv || 0;
      var ignoresCover = !!R.ignoresCover;
      var shHits = R.sh || 0;
      var lh = !!R.lh;
      var dw = !!R.dw;
      var S = R.S;
      var wn = R.wn;
      var ap = R.ap || 0;
      var inv = R.inv != null ? R.inv : 9;
      var models = R.models;

      var near = Infinity;
      if (typeof ed === 'function') {
        (u.models || []).forEach(function (m) {
          if (m.placed === false) return;
          (t.models || []).forEach(function (o) {
            if (o.placed === false) return;
            var d = ed(m, o);
            if (d < near) near = d;
          });
        });
      }

      var onObj = typeof objIn === 'function' && (t.models || []).some(function (m) {
        return m.placed !== false && OBJ.some(function (o) { return objIn(m, o); });
      });

      // Stealth only applies to ranged attacks
      if (sh && stealthTarget) {
        hm -= 1;
        ch.push(['bad', 'Stealth: incoming ranged Hit rolls suffer -1.']);
      }

      if (sh && t && t.ldr === 'Commander in Enforcer Battlesuit' && ap > 0) {
        ap = Math.max(0, ap - 1);
        cs.push(['ok', 'Enforcer Commander: incoming ranged AP worsened by 1 (minimum 0).']);
      }

      if (ta) {
        var gd = u.gd;
        var ob = gd && units.find(function (z) { return z.id === gd.obs; });

        if (sh && gd) {
          if (gd.tgt === t.id) {
            hm += 1;
            ch.push(['ok', 'For the Greater Good: Guided unit shooting the Spotted target, +1 to Hit.']);
            // 11e Ignores Cover: clear cv & set ignoresCover without adding +1 to Hit
            if (ob && /Markerlight/.test(ob.kw || '')) {
              ignoresCover = true;
              if (cv) {
                cv = 0;
              }
              ch.push(['ok', 'Observer (' + ob.label + ') has Markerlight: ignores Benefit of Cover.']);
            }
            if (ob && ob.name === 'Stealth Battlesuits') {
              r1 = true;
              wr1 = true;
              ch.push(['ok', 'Forward Observers (Stealth Battlesuits): re-roll Hit rolls of 1 against Spotted target.']);
              cw.push(['ok', 'Forward Observers (Stealth Battlesuits): re-roll Wound rolls of 1 against Spotted target.']);
            }
            if (u.name === 'Firesight Team') {
              rha = true;
              ch.push(['ok', 'Precise Marksman (Firesight Team): re-roll Hit rolls while Guided.']);
            }
            if (ds.indexOf("Mont'ka") !== -1 && round <= 3) {
              lh = true;
              ch.push(['ok', "Killing Blow (Mont\u2019ka, Round " + round + '): Guided ranged attacks gain Lethal Hits.']);
            }
          } else {
            hm -= 1;
            ch.push(['bad', 'For the Greater Good: Guided unit shooting a different target, -1 to Hit.']);
          }
        }

        if (sh && typeof ed === 'function') {
          var nearShadowsun = units.some(function (z) {
            return z.p === u.p && z.status === 'placed' &&
              (z.models || []).some(function (m) { return m.placed !== false && m.n === 'Commander Shadowsun'; }) &&
              z.models.some(function (sm) {
                return sm.placed !== false && (u.models || []).some(function (um) {
                  return um.placed !== false && ed(um, sm) <= 6 + 1e-9;
                });
              });
          });
          if (nearShadowsun) {
            r1 = true;
            ch.push(['ok', 'Hero of the Empire (Commander Shadowsun, within 6 Units): re-roll Hit rolls of 1.']);
          }
        }

        if (sh && u.ldr === 'Cadre Fireblade' && /Pulse/.test(w.n || '') && Array.isArray(models)) {
          models = models.map(function (x) {
            return Object.assign({}, x, { b: (x.b || 0) + 1 });
          });
          ch.push(['ok', 'Volley Fire (Cadre Fireblade): +1 Attack on this Pulse weapon.']);
        }

        if (sh && u.ldr === 'Darkstrider') {
          wm += 1;
          cw.push(['ok', 'Structural Analyser (Darkstrider): +1 to Wound rolls in Shooting.']);
        }

        if ((u.name === 'Commander Farsight' || u.ldr === 'Commander Farsight') && near <= 9 + 1e-9) {
          wm += 1;
          cw.push(['ok', 'Way of the Short Blade (Farsight): +1 to Wound within 9 Units.']);
        }

        if (me && u.ldr === 'Kroot Flesh Shaper') {
          shHits = Math.max(shHits, 1);
          ch.push(['ok', 'Rites of Feasting (Kroot Flesh Shaper): melee attacks gain Sustained Hits 1.']);
        }

        if (sh && u.name === 'Hammerhead Gunship' && /Vehicle|Monster/.test(t.kw || '')) {
          hm += 1;
          ch.push(['ok', 'Targeting Array: +1 to Hit against a Vehicle or Monster.']);
        }

        if (sh && u.name === 'Sky Ray Gunship' && /Fly/.test(t.kw || '')) {
          rha = true;
          ch.push(['ok', 'Velocity Tracker: re-roll Hit rolls against Fly targets.']);
        }

        if (sh && u.name === 'Breacher Team' && onObj) {
          wra = true;
          cw.push(['ok', 'Breach and Clear: target is within 3 Units of an Objective, so re-roll Wound rolls.']);
        }

        if (sh && u.name === 'Crisis Fireknife Battlesuits') {
          if (isAtStartingStrength(t)) {
            rha = true;
            ch.push(['ok', 'Fireknife: target is at Starting Strength, re-roll ALL Hit rolls.']);
          } else {
            r1 = true;
            ch.push(['ok', 'Fireknife: re-roll Hit rolls of 1.']);
          }
        }

        if (sh && u.name === 'Crisis Sunforge Battlesuits' && /Vehicle|Monster/.test(t.kw || '')) {
          wra = true;
          cw.push(['ok', 'Sunforge: re-roll Wound rolls (and Damage rolls) against Monster/Vehicle targets.']);
        }

        if (sh && u.name === 'Riptide Battlesuit' && u.novaTurn === tNo) {
          dw = true;
          cw.push(['ok', 'Nova Charge (Riptide Battlesuit): ranged weapons gain Devastating Wounds this turn.']);
        }

        if (sh && ds.indexOf('Kauyon') !== -1 && round >= 3) {
          shHits = Math.max(shHits, gd && gd.tgt === t.id ? 2 : 1);
          ch.push(['ok', 'Patient Hunter (Kauyon, Round ' + round + '): ranged weapons gain Sustained Hits ' + (gd && gd.tgt === t.id ? 2 : 1) + '.']);
        }

        if (sh && ds.indexOf('Retaliation Cadre') !== -1 && /Battlesuit/.test(u.kw || '')) {
          if (near <= 12 + 1e-9) {
            S += 1;
            wn = wnf(S, R.T);
            cw.push(['ok', 'Bonded Heroes (Retaliation Cadre): target within 12 Units, +1 Strength.']);
          }
          if (near <= 8 + 1e-9) {
            ap += 1;
            cs.push(['ok', 'Bonded Heroes (Retaliation Cadre): target within 8 Units, AP improved by 1.']);
          }
        }

        if (ds.indexOf('Kroot Hunting Pack') !== -1 && /Kroot/.test(u.kw || '')) {
          if ((t.models || []).length < t.n) {
            hm += 1;
            ch.push(['ok', 'Hunter\u2019s Instincts: +1 to Hit against target below Starting Strength.']);
          }
          if ((t.models || []).length * 2 < t.n) {
            wm += 1;
            cw.push(['ok', 'Hunter\u2019s Instincts: +1 to Wound against target below Half-strength.']);
          }
        }

        if (ds.indexOf('Auxiliary Cadre') !== -1 && typeof ed === 'function') {
          if (sh && !/Kroot/.test(u.kw || '') && u.name !== 'Vespid Stingwings') {
            var auxNearTarget = units.some(function (z) {
              return z.p === u.p && z.status === 'placed' && (/Kroot/.test(z.kw || '') || z.name === 'Vespid Stingwings') &&
                (z.models || []).some(function (zm) {
                  return zm.placed !== false && (t.models || []).some(function (tm) {
                    return tm.placed !== false && ed(zm, tm) <= 9 + 1e-9;
                  });
                });
            });
            if (auxNearTarget) {
              ap += 1;
              cs.push(['ok', 'Integrated Command Structure (Auxiliary Cadre): +1 AP with Auxiliaries within 9 Units of target.']);
            }
          }
          if (me && (/Kroot/.test(u.kw || '') || u.name === 'Vespid Stingwings')) {
            var tauNearUnit = units.some(function (z) {
              return z.p === u.p && z.status === 'placed' && !/Kroot/.test(z.kw || '') && z.name !== 'Vespid Stingwings' &&
                (z.models || []).some(function (zm) {
                  return zm.placed !== false && (u.models || []).some(function (um) {
                    return um.placed !== false && ed(um, zm) <= 9 + 1e-9;
                  });
                });
            });
            if (tauNearUnit) {
              S += 2;
              wn = wnf(S, R.T);
              cw.push(['ok', 'Integrated Command Structure (Auxiliary Cadre): +2 Strength in melee within 9 Units of T\u2019au unit.']);
            }
          }
        }

        if (ds.indexOf('Advanced Acquisition Cadre') !== -1 && /^(Pathfinder Team|Stealth Battlesuits)$/.test(u.name) && onObj) {
          hm += 1;
          wm += 1;
          ch.push(['ok', 'Expert Fieldcraft (Advanced Acquisition): +1 to Hit and +1 to Wound on Objective.']);
        }

        if (sh && u.name === 'Crisis Starscythe Battlesuits' && !/Vehicle|Monster|Titanic/.test(t.kw || '')) {
          ap += 1;
          cs.push(['ok', 'Starscythe: AP improved by 1 against non-Vehicle/Monster targets.']);
        }

        if (u.ep && u.ep === w.n) {
          dw = true;
          cw.push(['ok', 'Experimental Prototype: this weapon has Devastating Wounds this phase.']);
        }

        // Weapon Support System: cleanly ignores any net negative Hit roll modifiers
        if (sh && /^(Broadside Battlesuits|Riptide Battlesuit)$/.test(u.name) && hm < 0) {
          hm = 0;
          ch.push(['ok', 'Weapon Support System: ignores negative modifiers to Hit rolls.']);
        }
      }

      var sn = R.sv != null ? Math.min(R.sv + ap, inv) : R.sn;
      var snG = R.mk ? R.snG : sn;

      return Object.assign({}, R, {
        models: models,
        hm: hm,
        r1: r1,
        rha: rha,
        wr1: wr1,
        wra: wra,
        wm: wm,
        cv: cv,
        ignoresCover: ignoresCover,
        sh: shHits,
        lh: lh,
        dw: dw,
        S: S,
        wn: wn,
        ap: ap,
        inv: inv,
        sn: sn,
        snG: snG,
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('tau', {
    name: "T'au Empire",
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
    ARMYRULE: ARMYRULE,
    rad: tauRadius,
    radiusFn: tauRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: {},
    fnpMW: FNP_MW,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- AI Playstyle Profiles (Aligned with general.js Schema) ---- */

  var montkaBlitzProfile = {
    label: "Mont'ka Blitz (Mechanized Breacherfish & Alpha Strike)",
    preferredDetachments: ["Mont'ka", 'Advanced Acquisition Cadre'],
    roleWeights: {
      gunline: 1.45,
      transport: 1.4,
      screen: 1.2,
      hybrid: 1.2,
      melee: 0.75,
      artillery: 0.9,
      aircraft: 1.0
    },
    advanceBias: 1.35,
    stageInCover: 1.15,
    objectiveBias: 1.35,
    deploy: {
      forwardUnits: [
        'Devilfish',
        'Breacher Team',
        'Cadre Fireblade',
        'Crisis Starscythe Battlesuits',
        'Crisis Sunforge Battlesuits',
        'Commander in Coldstar Battlesuit',
        'Commander Shadowsun',
        'Stealth Battlesuits',
        'Piranhas',
        'The Twin Lance'
      ],
      backlineUnits: [
        'Broadside Battlesuits',
        'Hammerhead Gunship',
        'Sky Ray Gunship',
        'Pathfinder Team',
        'Firesight Team'
      ],
      screenUnits: ['Strike Team', 'Pathfinder Team', 'Kroot Carnivores', 'Kroot Hounds'],
      reservesUnits: ['Vespid Stingwings'],
      preferRuinsFor: ['Strike Team', 'Pathfinder Team', 'Stealth Battlesuits', 'Breacher Team'],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Strike Team', 'Pathfinder Team']
      }
    },
    command: {
      useAutomatedRepairDrones: false
    },
    movement: {
      advanceCavalryAndVehicles: true,
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 10,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.3,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 6,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Commander Farsight', 'The Twin Lance', 'Krootox Rampagers']
    }
  };

  WH.registerAI('tau', 'montka-blitz', montkaBlitzProfile);
  WH.registerAI('tau', 'default', montkaBlitzProfile);

  WH.registerAI('tau', 'kauyon-gunline', {
    label: 'Kauyon Gunline (Heavy Firepower & Late-Game Surge)',
    preferredDetachments: ['Kauyon', 'Experimental Prototype Cadre'],
    roleWeights: {
      gunline: 1.6,
      screen: 1.25,
      transport: 1.1,
      hybrid: 1.0,
      melee: 0.6,
      artillery: 1.0,
      aircraft: 1.05
    },
    advanceBias: 0.75,
    stageInCover: 1.35,
    objectiveBias: 1.1,
    deploy: {
      forwardUnits: [
        'Ghostkeel Battlesuit',
        'Stealth Battlesuits',
        'Commander Shadowsun',
        'Crisis Fireknife Battlesuits',
        'Commander in Enforcer Battlesuit',
        'Kroot Carnivores',
        'Devilfish'
      ],
      backlineUnits: [
        'Hammerhead Gunship',
        'Sky Ray Gunship',
        'Broadside Battlesuits',
        'Stormsurge',
        'Pathfinder Team',
        'Riptide Battlesuit',
        "Ta'unar Supremacy Armour"
      ],
      screenUnits: ['Strike Team', 'Kroot Carnivores', 'Kroot Farstalkers', 'Kroot Hounds'],
      reservesUnits: ['Vespid Stingwings'],
      preferRuinsFor: ['Strike Team', 'Pathfinder Team', 'Stealth Battlesuits', 'Firesight Team'],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade', 'Strike Team']
      }
    },
    command: {
      useAutomatedRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 9,
      kiteGunlineBelowDist: 12,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.9,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 5,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance']
    }
  });

  WH.registerAI('tau', 'retaliation-cadre', {
    label: 'Retaliation & Auxiliary Cadre (Close-Quarters Battlesuits & Kroot)',
    preferredDetachments: ['Retaliation Cadre', 'Auxiliary Cadre', 'Kroot Hunting Pack', 'Experimental Prototype Cadre'],
    roleWeights: {
      gunline: 1.5,
      hybrid: 1.35,
      melee: 1.15,
      screen: 1.2,
      transport: 1.1,
      artillery: 0.9,
      aircraft: 1.0
    },
    advanceBias: 1.15,
    stageInCover: 1.1,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: [
        'The Twin Lance',
        'Crisis Fireknife Battlesuits',
        'Commander in Coldstar Battlesuit',
        'Commander Shadowsun',
        'Riptide Battlesuit',
        'Ghostkeel Battlesuit',
        'Stealth Battlesuits',
        'Kroot Carnivores',
        'Krootox Rampagers',
        'Kroot Lone-Spear',
        'Kroot Flesh Shaper'
      ],
      backlineUnits: ['Broadside Battlesuits', 'Pathfinder Team', 'Hammerhead Gunship'],
      screenUnits: ['Strike Team', 'Kroot Carnivores', 'Kroot Hounds', 'Kroot Farstalkers'],
      reservesUnits: [
        'Crisis Sunforge Battlesuits',
        'Crisis Starscythe Battlesuits',
        'Commander Farsight',
        'Vespid Stingwings'
      ],
      preferRuinsFor: ['Stealth Battlesuits', 'Pathfinder Team', 'Kroot Carnivores', 'Kroot Farstalkers'],
      transportPairs: {
        'Devilfish': ['Breacher Team', 'Cadre Fireblade']
      }
    },
    command: {
      useAutomatedRepairDrones: true
    },
    movement: {
      disembarkEnemyDist: 12,
      stageInRuinsAboveDist: 10,
      kiteGunlineBelowDist: 9,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.1,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 8,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Krootox Rampagers', 'Commander Farsight', 'The Twin Lance', 'Kroot Flesh Shaper']
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
