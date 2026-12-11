// js/factions/admech.js
// Warhammer 40,000 (11th Edition) — Adeptus Mechanicus Faction Pack (v1.5, Dec 2026)
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/admech.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  /* ---- 1. All 10 Official 11th Edition Adeptus Mechanicus Detachments ---- */

  var DETS = [
    'Haloscreed Battle Clade',
    'Skitarii Hunter Cohort',
    'Eradication Cohort',
    'Rad-Zone Corps',
    'Data-Psalm Conclave',
    'Explorator Maniple',
    'Lords of the Forge',
    'Cohort Cybernetica',
    'Cohort Acquisitus',
    'Luminen Auto-choir'
  ];

  /* ---- 2. Complete 34-Datasheet 11th Edition Roster (Dec 2026 Faction Pack & MFM) ---- */

  var UNITS = [
    // Epic Heroes (Supreme Commanders & Bound Creations)
    // TODO(11e-verify): Confirm Dec 2026 MFM v4.0 points adjustments for Belisarius Cawl (220 vs 245) & Thulia Ghuld (180 vs 205)
    'Belisarius Cawl|220|1|Monster, Character, Mobile, Epic Hero, Imperium, Cult Mechanicus, Tech-Priest|M8 T8 Sv2+ W10 Ld6+ OC3',
    'Thulia Ghuld|180|1|Monster, Character, Mobile, Epic Hero, Imperium, Cult Mechanicus, Tech-Priest|M8 T8 Sv2+ W10 Ld6+ OC3',
    'X-101|40|1|Infantry, Character, Epic Hero, Imperium, Cult Mechanicus|M5 T4 Sv4+ W3 Ld7+ OC1',

    // Characters (Tech-Priests, Skitarii Commanders & Cybernetica)
    'Tech-Priest Dominus|60|1|Infantry, Character, Imperium, Cult Mechanicus, Tech-Priest|M6 T4 Sv2+ W4 Ld7+ OC1',
    'Tech-Priest Manipulus|60|1|Infantry, Character, Imperium, Cult Mechanicus, Tech-Priest|M6 T4 Sv2+ W4 Ld7+ OC1',
    'Tech-Priest Enginseer|55|1|Infantry, Character, Imperium, Cult Mechanicus, Tech-Priest|M6 T4 Sv3+ W3 Ld7+ OC1',
    'Technoarcheologist|45|1|Infantry, Character, Imperium, Cult Mechanicus, Tech-Priest|M6 T4 Sv3+ W3 Ld7+ OC1',
    'Skitarii Marshal|35|1|Infantry, Character, Imperium, Skitarii|M6 T3 Sv4+ W3 Ld6+ OC1',
    'Cybernetica Datasmith|35|1|Infantry, Character, Imperium, Legio Cybernetica, Tech-Priest|M6 T4 Sv2+ W3 Ld7+ OC1',
    'Sydonian Skatros|45|1|Infantry, Character, Imperium, Skitarii|M8 T4 Sv4+ W4 Ld7+ OC1',

    // Battleline (6" Doctrina Imperative Network Anchors)
    'Skitarii Rangers|85|10|Infantry, Battleline, Imperium, Skitarii|M6 T3 Sv4+ W1 Ld7+ OC2',
    'Skitarii Vanguard|85|10|Infantry, Battleline, Imperium, Skitarii|M6 T3 Sv4+ W1 Ld7+ OC2',

    // Cult Mechanicus & Legio Cybernetica
    'Kataphron Breachers|130|3|Infantry, Imperium, Cult Mechanicus, Kataphron|M5 T7 Sv3+ W3 Ld7+ OC1',
    'Kataphron Destroyers|105|3|Infantry, Imperium, Cult Mechanicus, Kataphron|M5 T6 Sv3+ W3 Ld7+ OC1',
    'Servitor Battleclade|60|9|Infantry, Imperium, Cult Mechanicus|M5 T4 Sv4+ W1 Ld8+ OC1',
    'Corpuscarii Electro-Priests|65|5|Infantry, Imperium, Cult Mechanicus, Electro-Priests|M6 T3 Sv7+ W1 Ld7+ OC1',
    'Fulgurite Electro-Priests|70|5|Infantry, Imperium, Cult Mechanicus, Electro-Priests|M6 T3 Sv7+ W1 Ld7+ OC1',
    'Kastelan Robots|170|2|Vehicle, Walker, Imperium, Legio Cybernetica|M6 T9 Sv2+ W7 Ld7+ OC2',

    // Skitarii Hastarii, Sicarians, Pteraxii & Serberys
    'Hastarii Fusiliers|105|5|Infantry, Elite, Imperium, Skitarii, Hastarii|M5 T4 Sv3+ W2 Ld7+ OC1',
    'Hastarii Exterminators|100|5|Infantry, Elite, Imperium, Skitarii, Hastarii|M5 T4 Sv3+ W2 Ld7+ OC1',
    'Sicarian Ruststalkers|75|5|Infantry, Elite, Imperium, Skitarii, Sicarian|M8 T4 Sv4+ W2 Ld7+ OC1',
    'Sicarian Infiltrators|70|5|Infantry, Elite, Imperium, Skitarii, Sicarian|M8 T4 Sv4+ W2 Ld7+ OC1',
    'Pteraxii Sterylizors|70|5|Infantry, Jump Pack, Fly, Imperium, Skitarii, Pteraxii|M12 T4 Sv4+ W2 Ld7+ OC1',
    'Pteraxii Skystalkers|70|5|Infantry, Jump Pack, Fly, Grenades, Imperium, Skitarii, Pteraxii|M12 T4 Sv4+ W2 Ld7+ OC1',
    'Serberys Raiders|60|3|Mounted, Imperium, Skitarii, Serberys|M12 T4 Sv4+ W2 Ld7+ OC2',
    'Serberys Sulphurhounds|55|3|Mounted, Imperium, Skitarii, Serberys|M12 T4 Sv4+ W2 Ld7+ OC2',

    // Skitarii Walkers
    'Ironstrider Ballistarii|80|1|Vehicle, Walker, Smoke, Imperium, Skitarii|M10 T7 Sv3+ W7 Ld7+ OC2',
    'Sydonian Dragoons with Taser Lances|65|1|Vehicle, Walker, Smoke, Imperium, Skitarii|M10 T7 Sv3+ W7 Ld7+ OC2',
    'Sydonian Dragoons with Radium Jezzails|55|1|Vehicle, Walker, Smoke, Imperium, Skitarii|M10 T7 Sv3+ W7 Ld7+ OC2',

    // Heavy Walkers, Tanks, Transports & Aircraft
    'Onager Dunecrawler|150|1|Vehicle, Walker, Smoke, Imperium, Skitarii|M8 T10 Sv2+ W11 Ld7+ OC3',
    'Skorpius Disintegrator|170|1|Vehicle, Smoke, Frame, Imperium, Skitarii|M10 T10 Sv2+ W12 Ld7+ OC3',
    'Skorpius Dunerider|75|1|Vehicle, Transport, Dedicated Transport, Smoke, Frame, Imperium, Skitarii|M12 T9 Sv3+ W11 Ld7+ OC2',
    // TODO(11e-verify): Confirm MFM v4.0 points for Archaeopter Stratoraptor, Fusilave & Transvector
    'Archaeopter Stratoraptor|175|1|Vehicle, Aircraft, Fly, Smoke, Imperium, Skitarii|M20 T9 Sv3+ W10 Ld7+ OC0',
    'Archaeopter Fusilave|160|1|Vehicle, Aircraft, Fly, Smoke, Imperium, Skitarii|M20 T9 Sv3+ W10 Ld7+ OC0'
  ].join('\n');

  /* ---- 3. Complete Weapon Profiles ---- */

  var WEAPONS = [
    // Epic Heroes
    'Belisarius Cawl|Solar Atomiser|r|18|D3|2|14|-4|3|BL Melta D3',
    'Belisarius Cawl|Arc Scourge|m||4|2|5|-1|1|AV4 DW',
    "Belisarius Cawl|Cawl's Omnissian Axe|m||4|2|8|-2|2|",
    'Belisarius Cawl|Mechadendrite Hive|m||2D6|3|4|0|1|',
    'Thulia Ghuld|Jericho-class Resonator (Titanic Impact)|r|24|2|2|12|-3|D6+2|DW',
    'Thulia Ghuld|Jericho-class Resonator (Shockwave Blast)|r|24|D6+2|2|7|-1|2|BL SH1',
    'Thulia Ghuld|Rod of the War Forge (Strike)|m||6|2|10|-2|3|',
    'Thulia Ghuld|Rod of the War Forge (Sweep)|m||12|2|6|-1|1|',
    'X-101|Grav-gun|r|18|2|4|5|-1|2|AV2',
    'X-101|Hydraulic Claw|m||3|4|8|-2|3|',

    // Characters
    'Tech-Priest Dominus|Volkite Blaster|r|24|3|3|5|0|2|DW',
    'Tech-Priest Dominus|Macrostubber|r|12|5|3|4|0|1|PIS',
    'Tech-Priest Dominus|Omnissian Axe|m||4|3|6|-2|2|',
    'Tech-Priest Manipulus|Magikarp Transonic Cannon|r|12|D6|?|5|0|2|Torrent, DW',
    'Tech-Priest Manipulus|Omnissian Staff|m||4|3|6|-1|2|',
    'Tech-Priest Enginseer|Mechanicus Pistol|r|12|1|3|6|0|1|PIS DW',
    'Tech-Priest Enginseer|Omnissian Axe|m||3|4|6|-2|2|',
    'Tech-Priest Enginseer|Servo-arm|m||1|4|8|-2|2|',
    'Technoarcheologist|Mechanicus Pistol|r|12|1|3|6|0|1|PIS DW',
    'Technoarcheologist|Servo-arc Claw|m||3|4|8|-2|2|AV4 DW',
    'Skitarii Marshal|Mechanicus Pistol|r|12|1|3|6|0|1|PIS DW',
    'Skitarii Marshal|Control Stave|m||4|3|6|-1|1|',
    'Cybernetica Datasmith|Mechanicus Pistol|r|12|1|3|6|0|1|PIS DW',
    'Cybernetica Datasmith|Power Fist|m||2|3|8|-2|2|',
    'Sydonian Skatros|Radium Jezzail|r|36|1|3|5|-2|3|HV PREC AT4',
    'Sydonian Skatros|Mechanicus Pistol|r|12|1|3|6|0|1|PIS DW',
    'Sydonian Skatros|Sydonian Feet|m||3|4|4|0|1|',

    // Battleline
    'Skitarii Rangers|Galvanic Rifle|r|30|2|4|4|0|1|',
    'Skitarii Rangers|Close Combat Weapon|m||1|4|3|0|1|',
    'Skitarii Vanguard|Radium Carbine|r|18|3|4|3|0|1|AT4',
    'Skitarii Vanguard|Close Combat Weapon|m||1|4|3|0|1|',

    // Cult Mechanicus & Legio Cybernetica
    'Kataphron Breachers|Heavy Arc Rifle|r|30|2|4|8|-2|3|AV4 RF',
    'Kataphron Breachers|Arc Claw|m||4|4|5|-1|1|AV4',
    'Kataphron Destroyers|Kataphron Plasma Culverin|r|36|4|4|8|-3|2|HZ',
    'Kataphron Destroyers|Phosphor Blaster|r|24|1|4|5|0|1|RF Ignores Cover',
    'Kataphron Destroyers|Close Combat Weapon|m||2|4|5|0|1|',
    'Servitor Battleclade|Phosphor Blaster|r|24|1|4|5|0|1|RF Ignores Cover',
    'Servitor Battleclade|Servo-claw|m||2|4|6|-1|1|',
    'Corpuscarii Electro-Priests|Electrostatic Gauntlets (Ranged)|r|12|3|3|5|0|1|PIS SH2',
    'Corpuscarii Electro-Priests|Electrostatic Gauntlets (Melee)|m||3|3|5|0|1|SH2',
    'Fulgurite Electro-Priests|Electroleech Stave|m||2|3|6|-1|2|DW',
    'Kastelan Robots|Incendine Combustor|r|12|D6|?|6|-1|1|Torrent, Ignores Cover',
    'Kastelan Robots|Twin Kastelan Fist|m||4|4|12|-2|3|TL',

    // Skitarii Hastarii, Sicarians, Pteraxii & Serberys
    // TODO(11e-verify): Confirm Eradication caster dissipated/focused secondary profile details from Faction Pack v1.5
    'Hastarii Fusiliers|Neutron Fusil|r|24|1|4|12|-3|D6+1|HV',
    'Hastarii Fusiliers|Hastarii Phosphor Blaster|r|24|1|4|5|0|1|RF Ignores Cover',
    'Hastarii Fusiliers|Close Combat Weapon|m||2|4|4|0|1|',
    'Hastarii Exterminators|Eradication Caster|r|18|D3+1|4|8|-2|2|BL',
    'Hastarii Exterminators|Hastarii Arc Blaster|r|18|1|4|8|-1|2|AV4 DW',
    'Hastarii Exterminators|Close Combat Weapon|m||2|4|4|0|1|',
    'Sicarian Ruststalkers|Transonic Blades & Chordclaw|m||5|4|5|-2|1|PREC DW',
    'Sicarian Infiltrators|Flechette Blaster|r|12|5|4|3|0|1|PIS',
    'Sicarian Infiltrators|Taser Goad|m||3|4|6|-1|1|SH2',
    'Pteraxii Sterylizors|Phosphor Torch|r|12|D6|?|4|0|1|Torrent, Ignores Cover',
    'Pteraxii Sterylizors|Pteraxii Talons|m||3|4|4|0|1|',
    'Pteraxii Skystalkers|Flechette Carbine|r|18|6|4|3|0|1|',
    'Pteraxii Skystalkers|Close Combat Weapon|m||2|4|4|0|1|',
    'Serberys Raiders|Galvanic Carbine|r|18|3|4|4|0|1|DW',
    'Serberys Raiders|Cavalry Sabre & Clawed Limbs|m||4|4|4|-1|1|',
    'Serberys Sulphurhounds|Sulphur Breath|r|12|D6|?|5|-1|1|PIS Torrent, Ignores Cover',
    'Serberys Sulphurhounds|Phosphor Pistols|r|12|2|4|4|0|1|PIS Ignores Cover',
    'Serberys Sulphurhounds|Cavalry Arc Maul & Clawed Limbs|m||4|4|5|-1|1|AV4',

    // Skitarii Walkers
    'Ironstrider Ballistarii|Twin Cognis Lascannon|r|48|2|4|12|-3|D6+1|SH1 TL',
    'Ironstrider Ballistarii|Ironstrider Feet|m||3|4|5|0|1|',
    'Sydonian Dragoons with Taser Lances|Taser Lance|m||4|4|7|-2|2|AV4 SH2',
    'Sydonian Dragoons with Radium Jezzails|Radium Jezzail|r|36|1|3|5|-2|3|HV PREC AT4',
    'Sydonian Dragoons with Radium Jezzails|Phosphor Serpenta|r|18|1|4|5|-1|2|Ignores Cover',
    'Sydonian Dragoons with Radium Jezzails|Ironstrider Feet|m||3|4|5|0|1|',

    // Heavy Walkers, Tanks, Transports & Aircraft
    'Onager Dunecrawler|Eradication Beamer (Focused)|r|18|D3+3|4|9|-3|3|BL SHD3',
    'Onager Dunecrawler|Eradication Beamer (Dissipated)|r|36|D3+3|4|9|-2|2|BL SH1',
    'Onager Dunecrawler|Cognis Heavy Stubber|r|36|3|4|4|0|1|RF SH1',
    'Onager Dunecrawler|Dunecrawler Legs|m||3|4|6|0|1|',
    'Skorpius Disintegrator|Ferrumite Cannon|r|48|3|4|12|-3|D6+1|',
    'Skorpius Disintegrator|Disruptor Missile Launcher|r|36|3|4|9|-2|D6|TL',
    'Skorpius Disintegrator|Cognis Heavy Stubbers (x3)|r|36|9|4|4|0|1|RF SH1',
    'Skorpius Disintegrator|Armoured Hull|m||3|4|6|0|1|',
    'Skorpius Dunerider|Cognis Heavy Stubber Array|r|36|9|4|4|0|1|RF SH1',
    'Skorpius Dunerider|Armoured Hull|m||3|4|6|0|1|',
    'Archaeopter Stratoraptor|Twin Cognis Lascannon|r|48|1|4|12|-3|D6+1|SH1 TL',
    'Archaeopter Stratoraptor|Heavy Phosphor Blasters (x2)|r|36|6|4|6|-1|2|Ignores Cover',
    'Archaeopter Stratoraptor|Cognis Heavy Stubbers (x2)|r|36|6|4|4|0|1|RF SH1',
    'Archaeopter Stratoraptor|Armoured Hull|m||3|4|6|0|1|',
    'Archaeopter Fusilave|Cognis Heavy Stubber Array|r|36|12|4|4|0|1|RF SH1',
    'Archaeopter Fusilave|Armoured Hull|m||3|4|6|0|1|'
  ].join('\n');

  /* ---- 4. Invulnerable Saves & Feel No Pain ---- */

  var INVL = {
    'Belisarius Cawl': 4,
    'Thulia Ghuld': 4,
    'X-101': 6,
    'Tech-Priest Dominus': 5,
    'Tech-Priest Manipulus': 5,
    'Tech-Priest Enginseer': 5,
    'Technoarcheologist': 5,
    'Skitarii Marshal': 5,
    'Cybernetica Datasmith': 5,
    'Sydonian Skatros': 5,
    'Skitarii Rangers': 5,
    'Skitarii Vanguard': 5,
    'Kataphron Breachers': 6,
    'Kataphron Destroyers': 6,
    'Servitor Battleclade': 6,
    'Corpuscarii Electro-Priests': 5,
    'Fulgurite Electro-Priests': 5,
    'Kastelan Robots': 5,
    'Hastarii Fusiliers': 5,
    'Hastarii Exterminators': 5,
    'Sicarian Ruststalkers': 5,
    'Sicarian Infiltrators': 5,
    'Pteraxii Sterylizors': 5,
    'Pteraxii Skystalkers': 5,
    'Serberys Raiders': 5,
    'Serberys Sulphurhounds': 5,
    'Ironstrider Ballistarii': 5,
    'Sydonian Dragoons with Taser Lances': 5,
    'Sydonian Dragoons with Radium Jezzails': 5,
    'Onager Dunecrawler': 4,
    'Skorpius Disintegrator': 5,
    'Skorpius Dunerider': 5,
    'Archaeopter Stratoraptor': 5,
    'Archaeopter Fusilave': 5
  };

  var FNP = {
    'Corpuscarii Electro-Priests': 5,
    'Fulgurite Electro-Priests': 5
  };

  /* ---- 5. Datasheet Abilities (11e Faction Pack v1.5) ---- */

  var AB = {
    'Belisarius Cawl': [
      'Strategic Commander: if this model is on the battlefield, gain +1 CP in your Command Phase. Supreme Commander.',
      'Canticles of the Omnissiah (Command Phase): choose Invocation of Machine Vengeance (select 1 enemy unit for army-wide Hit re-rolls), Mantra of Discipline (6" Binharic Courage: +1 OC and +1 Ld), or Shroudpsalm (6" Stealth aura).',
      'Mechanicus Bodyguard & Self-Repair: Lone Operative while within 3" of another friendly AdMech unit; heals D3 Wounds in your Command Phase.'
    ],
    'Thulia Ghuld': [
      'Strategic Commander: if this model is on the battlefield, gain +1 CP in your Command Phase. Supreme Commander.',
      'Icon of War (Command Phase, friendly Skitarii or Thulia within 6"): choose Fanatical Devotion (Advance + Shoot & Charge), Adaptive Tactics (Fall Back + Shoot & Charge), or The Fires of Mars (both Protector & Conqueror Imperatives active).',
      'Secutor of Olympus: at the start of your Shooting Phase, 1 enemy Vehicle within 12" suffers D3+1 mortal wounds on a 2+. Mechanicus Bodyguard (3" Lone Operative).'
    ],
    'X-101': [
      'Mindlock: while a Tech-Priest model is leading this unit, improve BS and WS of X-101\u2019s weapons by 1.',
      'Bound Creation: can attach to a Kataphron or Servitor Battleclade unit even if a Tech-Priest is already leading it; that Tech-Priest gains Feel No Pain 5+.'
    ],
    'Tech-Priest Dominus': [
      'Strategic Commander: +1 CP in Command Phase if Warlord. Lord of the Machine Cult: models in attached unit gain Feel No Pain 5+.',
      'Data-spike: at the start of the Fight Phase, 1 engaged enemy Vehicle suffers D3 mortal wounds on a 4+ (2+ if leading Kataphrons).'
    ],
    'Tech-Priest Manipulus': [
      'Strategic Commander: +1 CP in Command Phase if Warlord. Galvanic Field: weapons equipped by models in attached unit gain [Lethal Hits].',
      'Defend the Divine Work: once per battle, models in attached unit gain a 4+ Invulnerable Save for the phase.'
    ],
    'Tech-Priest Enginseer': [
      'Omnissiah\u2019s Blessing: in your Command Phase, heal 1 friendly Adeptus Mechanicus Vehicle within 3" for D3 Wounds and grant it Feel No Pain 5+ until your next Command Phase.',
      'Enginseer & Vengeance: Lone Operative while within 3" of a friendly AdMech Vehicle; gains +3 melee Attacks if a friendly AdMech Vehicle within 12" is destroyed.'
    ],
    'Technoarcheologist': [
      'Seekers of Divine Arcana: add +1 to the Objective Control characteristic of models in attached unit.',
      'Cogitative Instincts: enemy Reinforcements / Deep Strike units cannot be set up within 12" of this model.'
    ],
    'Skitarii Marshal': [
      'Control Edict: each time a model in attached unit makes an attack, you can re-roll the Hit roll.',
      'Servo-skull Uplink: once per battle, select attached unit to clear Battle-shock.'
    ],
    'Cybernetica Datasmith': [
      'Battle Protocols (Command Phase, Ld test while leading Kastelan Robots): select Aegis Protocol (+1 T), Conqueror Protocol (+2 melee A), or Protector Protocol (+2 ranged A). Gains Feel No Pain 4+ while leading Kastelan Robots.'
    ],
    'Sydonian Skatros': [
      'Lone Operative, Infiltrators, Stealth. Achillan Eye: re-roll Wound rolls vs Infantry (Radium Jezzail) or vs Monster/Vehicle (Transuranic Arquebus).',
      'Dread Snipers: in your Shooting Phase, 1 enemy unit hit by this model must take a Battle-shock test.'
    ],
    'Skitarii Rangers': [
      'Scouts 6". Objective Scouted: sticky objectives \u2014 remains under your control after moving off it.',
      'Doctrina Network Node: friendly AdMech units within 6" unlock Battleline Doctrina bonuses (+1 AP in Conqueror, -1 enemy melee Hit in Protector).'
    ],
    'Skitarii Vanguard': [
      'Rad-saturation (Aura): while an enemy unit (excluding Vehicles) is within 3" of this unit, subtract 1 from the OC of models in that enemy unit (min 0).',
      'Doctrina Network Node: friendly AdMech units within 6" unlock Battleline Doctrina bonuses (+1 AP in Conqueror, -1 enemy melee Hit in Protector).'
    ],
    'Kataphron Breachers': [
      'Breaching Command: re-roll Hit rolls of 1; while within 6" of friendly Adeptus Mechanicus Battleline, re-roll ALL Hit rolls instead!'
    ],
    'Kataphron Destroyers': [
      'Sentinel Directives: Fire Overwatch hits on unmodified Hit rolls of 5+ (instead of 6+).'
    ],
    'Servitor Battleclade': [
      'Network Override: while this unit contains a Tech-Priest Leader, it is eligible to perform an Action in a turn in which it Advanced, and eligible to shoot while performing an Action.'
    ],
    'Corpuscarii Electro-Priests': [
      'Feel No Pain 5+. Electro-infusion: enemy Infantry/Mounted hit by this unit in Shooting are Shaken (-2" Move and -2" Charge until end of opponent\u2019s next turn).'
    ],
    'Fulgurite Electro-Priests': [
      'Feel No Pain 5+. Electro-infused: while a Character is leading this unit, each time an attack targets this unit, subtract 1 from the Wound roll.'
    ],
    'Kastelan Robots': [
      'Robotic Bodyguard: while a Cybernetica Datasmith is leading this unit, that Datasmith has Feel No Pain 4+. Repulsor Grid: unmodified ranged saving throws of 6 deal 1 mortal wound back.'
    ],
    'Hastarii Fusiliers': [
      'Monocular Targeting Helms: each time a model in this unit makes an attack with a Neutron Fusil against a Monster or Vehicle unit, that attack has [Ignores Cover].'
    ],
    'Hastarii Exterminators': [
      'Broad-spectrum Targeting Augurs: each time a model in this unit makes an attack with an Eradication Caster against a non-Monster/Vehicle unit, that attack has [Sustained Hits 1].'
    ],
    'Sicarian Ruststalkers': [
      'Stealth. Optimised Gait: add +1 to Advance and Charge rolls (+2 while within 6" of friendly AdMech Battleline).'
    ],
    'Sicarian Infiltrators': [
      'Infiltrators, Stealth. Neurostatic Aura: while an enemy unit is within 6" of this unit, worsen Leadership and Battle-shock tests taken for that unit by 1.'
    ],
    'Pteraxii Sterylizors': [
      'Deep Strike. Searing Conflagration: Phosphor Torch attacks re-roll Wound rolls of 1 (or re-roll ALL Wound rolls against targets on an Objective).'
    ],
    'Pteraxii Skystalkers': [
      'Deep Strike. Ride the Thermals: in your Shooting Phase, after shooting, may make a 6" Normal Move (12" if within 6" of friendly AdMech Battleline).'
    ],
    'Serberys Raiders': [
      'Scouts 9". Tactica Obliqua: once per turn, when an enemy ends a move within 9", make a D6" reactive Normal Move (flat 6" if within 6" of friendly AdMech Battleline).'
    ],
    'Serberys Sulphurhounds': [
      'Line-breakers: on Charge, roll 1D6 per model in Engagement Range: on a 4+ (2+ if within 6" of friendly AdMech Battleline), target suffers 1 mortal wound.'
    ],
    'Ironstrider Ballistarii': [
      'Elevated Strider: eligible to shoot and declare a Charge in a turn in which it Fell Back, and ignores Desperate Escape tests.'
    ],
    'Sydonian Dragoons with Taser Lances': [
      'Stealth. Elevated Strider: eligible to declare a Charge in a turn in which it Advanced or Fell Back, and ignores Desperate Escape tests.'
    ],
    'Sydonian Dragoons with Radium Jezzails': [
      'Stealth. Focused Hunters: re-roll Hit rolls of 1 against Monster, Vehicle, or Character units.'
    ],
    'Onager Dunecrawler': [
      'Emanatus Force Field (Aura): friendly Adeptus Mechanicus Battleline units within 6" have a 4+ Invulnerable Save (instead of 5+).',
      'Scuttling Walker: ignores vertical/crater movement penalties. Damaged (1\u20134 W): -1 to Hit.'
    ],
    'Skorpius Disintegrator': [
      'Broadside Salvo: add +1 to Hit rolls for Ferrumite Cannon attacks targeting Monsters/Vehicles, or for Belleros Energy Cannon attacks targeting Infantry.'
    ],
    'Skorpius Dunerider': [
      'Carries 12 Skitarii / Cult Mechanicus Infantry (Kataphrons cannot embark). Fire Support: in your Shooting Phase, 1 enemy unit hit by this Transport is marked so friendly units disembarking from it this turn re-roll Wound rolls against that target!'
    ],
    'Archaeopter Stratoraptor': [
      'Aircraft, Hover. Strafing Run: +1 to Hit rolls with ranged weapons against targets that cannot Fly.'
    ],
    'Archaeopter Fusilave': [
      'Aircraft, Hover. Bomb Rack: after ending a Normal Move over an enemy unit, roll 6D6: each 4+ deals 1 mortal wound.'
    ]
  };

  /* ---- 6. Detachment Rules & Exact 11e Detachment Point (DP) Costs ---- */

  var DET = {
    'Haloscreed Battle Clade': 'Noospheric Transference',
    'Skitarii Hunter Cohort': 'Stealth Optimisation',
    'Eradication Cohort': 'Murderous Imperative',
    'Rad-Zone Corps': 'Rad-Bombardment',
    'Data-Psalm Conclave': 'Benedictions of the Omnissiah',
    'Explorator Maniple': 'Acquisition at Any Cost',
    'Lords of the Forge': 'War-Form Mantles',
    'Cohort Cybernetica': 'Cyber-Psalm Programming',
    'Cohort Acquisitus': 'Noospheric Recon',
    'Luminen Auto-choir': 'Cyber-Static Canticles'
  };

  var DB = {
    'Haloscreed Battle Clade': 'Noospheric Transference (3 DP): in your Command Phase, select up to 1 (500 pts), 2 (1000 pts), or 3 (2000 pts) friendly AdMech units as Halo Override units and choose one Override until your next Command Phase: Electromotive Energisation (+2" Move), Microactuator Bracing (+1 Toughness), Muted Servomotors (Stealth), or Predation Protocols (Charge after Advancing).',
    'Skitarii Hunter Cohort': 'Stealth Optimisation (2 DP): friendly Skitarii Infantry, Skitarii Mounted, and Ironstrider Ballistarii units gain Stealth (-1 to incoming ranged Hit rolls from enemies >12" away; Sicarians and Dragoons have full Stealth at all ranges).',
    'Eradication Cohort': 'Murderous Imperative (2 DP): while Protector Imperative is active, Skitarii units re-roll Hit rolls of 1; while Conqueror Imperative is active, Skitarii units re-roll Wound rolls of 1.',
    'Rad-Zone Corps': 'Rad-Bombardment (2 DP): Round 1 Bombardment forces enemies in opponent\u2019s Deployment Zone to Stand Firm (D3 MW on 3+) or Take Cover (Battle-shocked + D3 MW on 5+); Rounds 2\u20135 Fallout deals 1 MW + Battle-shock test on 3+ in opponent\u2019s DZ.',
    'Data-Psalm Conclave': 'Benedictions of the Omnissiah (2 DP, [Data-Psalm]): select one Cult Mechanicus Benediction: Panegyric Precision (+1 AP on Cult Mechanicus ranged attacks within half range) or Citation in Savagery (+1 Attack and +1 Strength on Cult Mechanicus melee weapons on Charge).',
    'Explorator Maniple': 'Acquisition at Any Cost (2 DP): in your Command Phase, select 1 Objective Marker as your Acquisition Objective. AdMech attacks re-roll Wound rolls of 1 whenever either the attacker or target is on the Acquisition Objective.',
    'Lords of the Forge': 'War-Form Mantles (2 DP): friendly Tech-Priest models gain a 4+ Invulnerable Save and Feel No Pain 5+.',
    'Cohort Cybernetica': 'Cyber-Psalm Programming (1 DP): friendly Legio Cybernetica units (Kastelan Robots & Cybernetica Datasmith) add +2" to Move and +1 to Objective Control.',
    'Cohort Acquisitus': 'Noospheric Recon (1 DP): friendly Skitarii Rangers, Sicarian Infiltrators, Pteraxii, and Serberys units have Recon Augury. Friendly AdMech ranged attacks targeting an enemy within 12" of an unshaken Recon Augury unit gain [Ignores Cover].',
    'Luminen Auto-choir': 'Cyber-Static Canticles (1 DP, [Data-Psalm]): friendly Corpuscarii Electro-Priests ranged attacks gain [Lethal Hits], and Fulgurite Electro-Priests heal D3 Wounds / restore fallen models after fighting.'
  };

  var DPC = {
    'Haloscreed Battle Clade': 3,
    'Skitarii Hunter Cohort': 2,
    'Eradication Cohort': 2,
    'Rad-Zone Corps': 2,
    'Data-Psalm Conclave': 2,
    'Explorator Maniple': 2,
    'Lords of the Forge': 2,
    'Cohort Cybernetica': 1,
    'Cohort Acquisitus': 1,
    'Luminen Auto-choir': 1
  };

  /* ---- 7. Leader Attachments, Squad Sizes, Wargear Swaps & Footprints ---- */

  var EPIC = {
    'Belisarius Cawl': [],
    'Thulia Ghuld': [],
    'X-101': ['Kataphron Breachers', 'Kataphron Destroyers', 'Servitor Battleclade'],
    'Tech-Priest Dominus': [
      'Kataphron Breachers', 'Kataphron Destroyers', 'Servitor Battleclade',
      'Corpuscarii Electro-Priests', 'Fulgurite Electro-Priests',
      'Skitarii Rangers', 'Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators'
    ],
    'Tech-Priest Manipulus': [
      'Kataphron Breachers', 'Kataphron Destroyers', 'Servitor Battleclade',
      'Corpuscarii Electro-Priests', 'Fulgurite Electro-Priests',
      'Skitarii Rangers', 'Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators'
    ],
    'Tech-Priest Enginseer': [
      'Kataphron Breachers', 'Kataphron Destroyers', 'Servitor Battleclade',
      'Corpuscarii Electro-Priests', 'Fulgurite Electro-Priests',
      'Skitarii Rangers', 'Skitarii Vanguard'
    ],
    'Technoarcheologist': [
      'Kataphron Breachers', 'Kataphron Destroyers', 'Servitor Battleclade',
      'Corpuscarii Electro-Priests', 'Fulgurite Electro-Priests',
      'Skitarii Rangers', 'Skitarii Vanguard'
    ],
    'Skitarii Marshal': [
      'Skitarii Rangers', 'Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators'
    ],
    'Cybernetica Datasmith': ['Kastelan Robots'],
    'Sydonian Skatros': []
  };

  var MAXM = {
    'Kataphron Breachers': 2,
    'Kataphron Destroyers': 2,
    'Corpuscarii Electro-Priests': 2,
    'Fulgurite Electro-Priests': 2,
    'Kastelan Robots': 2,
    'Sicarian Ruststalkers': 2,
    'Sicarian Infiltrators': 2,
    'Pteraxii Sterylizors': 2,
    'Pteraxii Skystalkers': 2,
    'Serberys Raiders': 2,
    'Serberys Sulphurhounds': 2,
    'Ironstrider Ballistarii': 3,
    'Sydonian Dragoons with Taser Lances': 3,
    'Sydonian Dragoons with Radium Jezzails': 3
  };

  var SZ = {
    'Kataphron Breachers': [[3, 130], [6, 260]],
    'Kataphron Destroyers': [[3, 105], [6, 210]],
    'Corpuscarii Electro-Priests': [[5, 65], [10, 130]],
    'Fulgurite Electro-Priests': [[5, 70], [10, 140]],
    'Kastelan Robots': [[2, 170], [4, 300]],
    'Sicarian Ruststalkers': [[5, 75], [10, 150]],
    'Sicarian Infiltrators': [[5, 70], [10, 140]],
    'Pteraxii Sterylizors': [[5, 70], [10, 140]],
    'Pteraxii Skystalkers': [[5, 70], [10, 140]],
    'Serberys Raiders': [[3, 60], [6, 120]],
    'Serberys Sulphurhounds': [[3, 55], [6, 110]],
    'Ironstrider Ballistarii': [[1, 80], [2, 160], [3, 250]],
    'Sydonian Dragoons with Taser Lances': [[1, 65], [2, 130], [3, 195]],
    'Sydonian Dragoons with Radium Jezzails': [[1, 55], [2, 110], [3, 165]]
  };

  var ALT = {
    'Tech-Priest Dominus': {
      sq: [
        {
          n: 'Eradication Ray & Phosphor Serpenta',
          rep: ['Volkite Blaster', 'Macrostubber'],
          w: [
            'Eradication Ray|r|24|D3+1|3|6|-2|2|BL',
            'Phosphor Serpenta|r|18|1|3|5|-1|2|Ignores Cover'
          ]
        }
      ]
    },
    'Tech-Priest Manipulus': {
      sq: [
        {
          n: 'Magnarail Lance (Anti-Armour Beam)',
          rep: ['Magikarp Transonic Cannon'],
          w: ['Magnarail Lance|r|18|1|3|7|-2|3|DW']
        }
      ]
    },
    'Sydonian Skatros': {
      sq: [
        {
          n: 'Skatros Transuranic Arquebus (Anti-Monster/Vehicle)',
          rep: ['Radium Jezzail'],
          w: ['Skatros Transuranic Arquebus|r|36|1|3|7|-2|D3+3|HV PREC']
        }
      ]
    },
    'Skitarii Rangers': {
      md: [
        {
          g: 'Special Weapons (1 each per 10 models)',
          cap: 3,
          o: [
            { n: 'Transuranic Arquebus', slot: 'r', w: ['Transuranic Arquebus|r|36|1|4|7|-2|D3|HV PREC'] },
            { n: 'Arc Rifle', slot: 'r', w: ['Arc Rifle|r|30|1|4|8|-1|D3|AV4 DW RF'] },
            { n: 'Plasma Caliver', slot: 'r', w: ['Plasma Caliver|r|30|2|4|8|-3|2|HZ'] }
          ]
        },
        {
          g: 'Omnispex / Data-tether',
          cap: 1,
          o: [
            { n: 'Omnispex (Ignores Cover)', slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Skitarii Vanguard': {
      md: [
        {
          g: 'Special Weapons (1 each per 10 models)',
          cap: 3,
          o: [
            { n: 'Plasma Caliver', slot: 'r', w: ['Plasma Caliver|r|30|2|4|8|-3|2|HZ'] },
            { n: 'Arc Rifle', slot: 'r', w: ['Arc Rifle|r|30|1|4|8|-1|D3|AV4 DW RF'] },
            { n: 'Transuranic Arquebus', slot: 'r', w: ['Transuranic Arquebus|r|36|1|4|7|-2|D3|HV PREC'] }
          ]
        },
        {
          g: 'Omnispex / Data-tether',
          cap: 1,
          o: [
            { n: 'Omnispex (Ignores Cover)', slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Kataphron Breachers': {
      sq: [
        {
          n: 'Heavy Arc Rifles & Hydraulic Claws (S8 D3 Melee)',
          rep: ['Arc Claw'],
          w: ['Hydraulic Claw|m||2|4|8|-2|3|']
        },
        {
          n: 'Torsion Cannons & Hydraulic Claws (Anti-Infantry 2+ Blast)',
          rep: ['Heavy Arc Rifle', 'Arc Claw'],
          w: [
            'Torsion Cannon|r|48|D3|4|8|-2|2|AT2 BL',
            'Hydraulic Claw|m||2|4|8|-2|3|'
          ]
        }
      ]
    },
    'Kataphron Destroyers': {
      sq: [
        {
          n: 'Heavy Grav-cannons & Cognis Flamers (Anti-Vehicle 2+)',
          rep: ['Kataphron Plasma Culverin', 'Phosphor Blaster'],
          w: [
            'Heavy Grav-cannon|r|30|4|4|6|-1|2|AV2',
            'Cognis Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'
          ]
        },
        {
          n: 'Kataphron Plasma Culverins & Cognis Flamers',
          rep: ['Phosphor Blaster'],
          w: ['Cognis Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Servitor Battleclade': {
      md: [
        {
          g: 'Gun Servitors & Special Weapons',
          cap: 4,
          o: [
            { n: 'Heavy Arc Rifle', slot: 'r', w: ['Heavy Arc Rifle|r|30|1|4|8|-2|3|AV4 RF'] },
            { n: 'Heavy Bolter', slot: 'r', w: ['Heavy Bolter|r|36|3|4|5|-1|2|HV SH1'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|4|9|-4|D6|Melta 2'] },
            { n: 'Incendine Igniter', slot: 'r', w: ['Incendine Igniter|r|12|D6|?|4|-1|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Kastelan Robots': {
      sq: [
        {
          n: 'Heavy Phosphor Blaster & Kastelan Fist + Phosphor Blaster (Hybrid)',
          rep: ['Incendine Combustor', 'Twin Kastelan Fist'],
          w: [
            'Heavy Phosphor Blaster|r|36|3|4|6|-1|2|Ignores Cover',
            'Kastelan Phosphor Blaster|r|24|3|4|6|-1|1|Ignores Cover',
            'Kastelan Fist|m||4|4|12|-2|3|'
          ]
        },
        {
          n: 'Twin Kastelan Phosphor Blasters & Heavy Phosphor Blaster (Dakka)',
          rep: ['Incendine Combustor', 'Twin Kastelan Fist'],
          w: [
            'Heavy Phosphor Blaster|r|36|3|4|6|-1|2|Ignores Cover',
            'Twin Kastelan Phosphor Blaster|r|24|4|4|6|-1|1|TL Ignores Cover',
            'Close Combat Weapon|m||3|4|6|0|1|'
          ]
        }
      ]
    },
    'Sicarian Ruststalkers': {
      sq: [
        {
          n: 'Transonic Razors & Chordclaw (Anti-Infantry 3+ AP-2)',
          rep: ['Transonic Blades & Chordclaw'],
          w: ['Transonic Razor & Chordclaw|m||4|4|5|-2|2|PREC']
        }
      ]
    },
    'Sicarian Infiltrators': {
      sq: [
        {
          n: 'Stubcarbines & Power Weapons',
          rep: ['Flechette Blaster', 'Taser Goad'],
          w: [
            'Stubcarbine|r|18|3|4|4|0|1|PIS',
            'Power Weapon|m||2|4|5|-2|1|'
          ]
        }
      ]
    },
    'Ironstrider Ballistarii': {
      sq: [
        {
          n: 'Twin Cognis Autocannon',
          rep: ['Twin Cognis Lascannon'],
          w: ['Twin Cognis Autocannon|r|48|3|4|9|-1|3|SH1 TL']
        }
      ]
    },
    'Onager Dunecrawler': {
      sq: [
        {
          n: 'Neutron Laser & Twin Cognis Heavy Stubbers',
          rep: ['Eradication Beamer (Focused)', 'Eradication Beamer (Dissipated)'],
          w: [
            'Neutron Laser|r|48|3|4|16|-4|D6+2|HV',
            'Extra Cognis Heavy Stubber|r|36|3|4|4|0|1|RF SH1'
          ]
        },
        {
          n: 'Daedalus Missile Launcher & Icarus Array (Anti-Fly)',
          rep: ['Eradication Beamer (Focused)', 'Eradication Beamer (Dissipated)'],
          w: [
            'Daedalus Missile Launcher|r|48|2|4|10|-2|D6+1|',
            'Icarus Array|r|48|6|4|8|-1|2|TL'
          ]
        },
        {
          n: 'Twin Onager Heavy Phosphor Blaster',
          rep: ['Eradication Beamer (Focused)', 'Eradication Beamer (Dissipated)'],
          w: ['Twin Onager Heavy Phosphor Blaster|r|36|4|4|6|-1|2|TL Ignores Cover']
        }
      ]
    },
    'Skorpius Disintegrator': {
      sq: [
        {
          n: 'Belleros Energy Cannon (Indirect Barrage)',
          rep: ['Ferrumite Cannon'],
          w: ['Belleros Energy Cannon|r|36|2D6|4|7|-2|1|BL IND']
        }
      ]
    }
  };

  var CAP = {
    'Skorpius Dunerider': 12
  };

  var FDECK = {};

  // Rectangular hull footprints (Onager Dunecrawler uses a 130mm circular base -> r: 2.56 in admechRadius!)
  var V_DIM = {
    'Skorpius Disintegrator': { l: 5.5, w: 3.1 },
    'Skorpius Dunerider': { l: 5.5, w: 3.1 },
    'Archaeopter Stratoraptor': { l: 6.5, w: 5.5 },
    'Archaeopter Fusilave': { l: 6.5, w: 5.5 }
  };

  var ARMYRULE = {
    t: 'Doctrina Imperatives & Strategic Commander',
    d: 'At the start of each Battle Round (Command Phase), select Protector Imperative or Conqueror Imperative for your army. Units with the BATTLELINE keyword \u2014 or friendly Adeptus Mechanicus units within 6" of one or more friendly Adeptus Mechanicus BATTLELINE units \u2014 unlock enhanced Battleline network bonuses. Strategic Commander: gain +1 CP in your Command Phase while Belisarius Cawl, Thulia Ghuld, a Tech-Priest Dominus, or a Tech-Priest Manipulus is on the battlefield.',
    l: [
      ['Protector Imperative', 'Ranged weapons gain [HEAVY] and improve Ballistic Skill characteristic by 1; incoming melee attacks suffer -1 to Hit while BATTLELINE or within 6" of friendly AdMech BATTLELINE.'],
      ['Conqueror Imperative', 'Ranged weapons gain [ASSAULT] and improve Weapon Skill characteristic by 1; all attacks improve AP by 1 while BATTLELINE or within 6" of friendly AdMech BATTLELINE.']
    ]
  };

  var DEEP_STRIKE = ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'];

  var INFILTRATORS = ['Sicarian Infiltrators', 'Sydonian Skatros'];

  var SCOUTS = {
    'Skitarii Rangers': 6,
    'Serberys Raiders': 9
  };

  var ROLES = {
    screen: [
      'Skitarii Rangers',
      'Skitarii Vanguard',
      'Serberys Raiders',
      'Technoarcheologist',
      'Servitor Battleclade'
    ],
    artillery: [
      'Sydonian Skatros',
      'Sydonian Dragoons with Radium Jezzails'
    ],
    gunline: [
      'Belisarius Cawl',
      'Tech-Priest Dominus',
      'Tech-Priest Manipulus',
      'Tech-Priest Enginseer',
      'Skitarii Marshal',
      'X-101',
      'Kataphron Breachers',
      'Kataphron Destroyers',
      'Hastarii Fusiliers',
      'Hastarii Exterminators',
      'Corpuscarii Electro-Priests',
      'Pteraxii Skystalkers',
      'Ironstrider Ballistarii',
      'Onager Dunecrawler',
      'Skorpius Disintegrator'
    ]
  };

  var AI_ROLE = {
    'Belisarius Cawl': 'hybrid',
    'Thulia Ghuld': 'hybrid',
    'X-101': 'gunline',
    'Tech-Priest Dominus': 'gunline',
    'Tech-Priest Manipulus': 'gunline',
    'Tech-Priest Enginseer': 'gunline',
    'Technoarcheologist': 'screen',
    'Skitarii Marshal': 'gunline',
    'Cybernetica Datasmith': 'hybrid',
    'Sydonian Skatros': 'artillery',
    'Skitarii Rangers': 'screen',
    'Skitarii Vanguard': 'screen',
    'Kataphron Breachers': 'gunline',
    'Kataphron Destroyers': 'gunline',
    'Servitor Battleclade': 'screen',
    'Corpuscarii Electro-Priests': 'hybrid',
    'Fulgurite Electro-Priests': 'melee',
    'Kastelan Robots': 'hybrid',
    'Hastarii Fusiliers': 'gunline',
    'Hastarii Exterminators': 'gunline',
    'Sicarian Ruststalkers': 'melee',
    'Sicarian Infiltrators': 'hybrid',
    'Pteraxii Sterylizors': 'hybrid',
    'Pteraxii Skystalkers': 'gunline',
    'Serberys Raiders': 'screen',
    'Serberys Sulphurhounds': 'hybrid',
    'Ironstrider Ballistarii': 'gunline',
    'Sydonian Dragoons with Taser Lances': 'melee',
    'Sydonian Dragoons with Radium Jezzails': 'artillery',
    'Onager Dunecrawler': 'gunline',
    'Skorpius Disintegrator': 'gunline',
    'Skorpius Dunerider': 'transport',
    'Archaeopter Stratoraptor': 'aircraft',
    'Archaeopter Fusilave': 'aircraft'
  };

  /* ---- 8. Base Radius & 11e Doctrina / Network Helpers ---- */

  function admechRadius(kw, nm) {
    if (nm === 'Onager Dunecrawler') return 2.56; // 130mm round base
    if (nm === 'Belisarius Cawl' || nm === 'Thulia Ghuld') return 1.75; // Large Monster base
    if (/^(Ironstrider Ballistarii|Sydonian Dragoons)/.test(nm || '')) return 1.72; // 105x70mm oval
    if (/^(Kastelan Robots|Kataphron Breachers|Kataphron Destroyers)$/.test(nm || '')) return 1.18; // 60mm round
    if (/^Serberys /.test(nm || '')) return 1.05; // 60x35mm cavalry oval
    if (/^(Sicarian |Pteraxii |Hastarii |Tech-Priest Dominus|Tech-Priest Manipulus|Sydonian Skatros)/.test(nm || '')) return 0.79; // 40mm round
    if (/^(Tech-Priest Enginseer|Technoarcheologist|Skitarii Marshal|Cybernetica Datasmith|Corpuscarii|Fulgurite)/.test(nm || '')) return 0.63; // 32mm round
    if (/Aircraft/.test(kw || '')) return 3.0;
    if (/Vehicle|Transport/.test(kw || '')) return 1.5;
    return 0.55; // 25mm/28mm Skitarii Rangers, Vanguard, Servitor Battleclade, X-101
  }

  function isTechPriestUnit(u) {
    if (!u) return false;
    return /\bTech-Priest\b/i.test(u.kw || '') || /\bTech-Priest\b/i.test(u.ldk || '');
  }

  function isLedByTechPriest(u) {
    if (!u || !u.ldr) return false;
    return /\bTech-Priest\b/i.test(u.ldk || '') || /^Tech-Priest |^Technoarcheologist$|^Cybernetica Datasmith$/.test(u.ldr);
  }

  function hasBattlelineNetwork(u, ctx) {
    if (!u) return false;
    if (/\bBattleline\b/i.test(u.kw || '')) return true;
    return U.hasFriendlyWithin(u, 6, function (z) {
      return /\bBattleline\b/i.test(z.kw || '');
    }, ctx, false);
  }

  function activeDoctrinasFor(u, side, ctx) {
    if (!u || !side || !U.isFaction(side, 'admech')) return { protector: false, conqueror: false };
    var imp = side.doctrinaImperative || '';
    var round = U.roundOf(ctx);
    // Thulia Ghuld's Icon of War: The Fires of Mars (or Cantic Thrallnet / Marshal dual-doctrina enhancement)
    var dual = !!(
      (u.admIconMode === 'fires' && u.admIconRound === round) ||
      u.admDualDoctrinaRound === round ||
      u.admDualDoctrina
    );
    return {
      protector: dual || imp === 'protector',
      conqueror: dual || imp === 'conqueror'
    };
  }

  function isHaloUnit(u, side, ctx) {
    if (!u || !side || !U.hasDet(side, 'Haloscreed Battle Clade')) return false;
    var round = U.roundOf(ctx);
    if (side.haloRound != null && side.haloRound !== round) return false;
    return Array.isArray(side.haloUnitIds) && side.haloUnitIds.indexOf(u.id) >= 0;
  }

  function hasOmnispex(u) {
    return !!(u && ((u.spec && u.spec['Omnispex (Ignores Cover)']) ||
      (u.models && u.models.some(function (m) { return m.spec && m.spec['Omnispex (Ignores Cover)']; }))));
  }

  function isReconAuguryUnit(u) {
    if (!u) return false;
    return /^(Skitarii Rangers|Sicarian Infiltrators|Pteraxii Sterylizors|Pteraxii Skystalkers|Serberys Raiders|Serberys Sulphurhounds)$/.test(u.name || '');
  }

  function addKwToken(kxStr, token) {
    var base = String(kxStr || '').trim();
    var rx = new RegExp('\\b' + token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i');
    if (rx.test(base)) return base;
    return (base ? base + ' ' : '') + token;
  }

  /* ---- 9. Standardized 11th Edition Faction Hooks ---- */

  var hooks = {
    // Strategic Commander (+1 CP at start of Command Phase when Cawl, Thulia, Dominus, or Manipulus is on the board)
    hasBonusCommandCp: function (pIdx, unitsList) {
      return (unitsList || []).some(function (z) {
        if (!z || z.p !== pIdx || z.status !== 'placed' || !(z.models && z.models.length)) return false;
        var nm = z.name || '', ld = z.ldr || '';
        return /^(Belisarius Cawl|Thulia Ghuld|Tech-Priest Dominus|Tech-Priest Manipulus)$/.test(nm) ||
          /^(Tech-Priest Dominus|Tech-Priest Manipulus)$/.test(ld);
      });
    },

    onCommandPhaseCp: function (pIdx, ctx) {
      return hooks.hasBonusCommandCp(pIdx, ctx && ctx.units) ? 1 : 0;
    },

    // Feel No Pain (Dominus 5+, Enginseer Vehicle 5+, Datasmith 4+, Lords of the Forge Tech-Priest 5+, X-101 Bound Creation 5+)
    onFnpMod: function (u, isMW, ctx, opts) {
      if (!u || !ctx) return null;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return null;
      var forLdr = !!(opts && opts.forLeader);
      var tNo = U.tNo(ctx);
      var best = null;
      var take = function (v) { if (v && (!best || v < best)) best = v; };

      // Tech-Priest Dominus: Lord of the Machine Cult (5+ FNP to whole attached unit)
      if (U.hasUnitOrLeader(u, 'Tech-Priest Dominus')) take(5);

      // Cybernetica Datasmith leading Kastelan Robots: 4+ FNP on the Datasmith
      if (u.name === 'Kastelan Robots' && u.ldr === 'Cybernetica Datasmith' && forLdr) take(4);

      // Tech-Priest Enginseer: Omnissiah's Blessing (5+ FNP on blessed Vehicle until next Command Phase)
      if (u.admEngFnp != null && tNo <= u.admEngFnp + 1) take(5);

      // Lords of the Forge: War-Form Mantles (Tech-Priest models gain 5+ FNP)
      if (U.hasDet(side, 'Lords of the Forge')) {
        var modelIsTp = u.ldr ? (forLdr && /\bTech-Priest\b/i.test(u.ldk || '')) : /\bTech-Priest\b/i.test(u.kw || '');
        if (modelIsTp) take(5);
      }

      // Data-Psalm Conclave Stratagem: Tribute of Emphatic Veneration (4+ FNP vs Mortal Wounds)
      if (isMW && u.admMortalFnpTurn === tNo) take(4);

      return best;
    },

    // Toughness Modifiers (Haloscreed Microactuator Bracing +1 T; Datasmith Aegis Protocol +1 T on Kastelan Robots)
    onToughnessMod: function (u, val, C) {
      if (!u || !C) return val;
      var side = C.arm && C.arm[u.p];
      if (!U.isFaction(side, 'admech')) return val;
      var out = val;
      if (isHaloUnit(u, side, C) && side.haloMode === 'tough') out += 1;
      if (u.name === 'Kastelan Robots' && u.kastelanProtocol === 'aegis') out += 1;
      return out;
    },

    // Leadership Modifiers (Cawl Mantra of Discipline -1 Ld target; Sicarian Infiltrators Neurostatic Aura +1 enemy Ld target)
    onTargetLdMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var delta = 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'admech') && side.cawlCanticle === 'mantra') {
        var nearCawl = U.hasFriendlyWithin(u, 6, function (z) { return z.name === 'Belisarius Cawl'; }, ctx, true);
        if (nearCawl) delta -= 1;
      }
      var oppSide = ctx.arm && ctx.arm[1 - u.p];
      if (U.isFaction(oppSide, 'admech')) {
        var nearInfil = ((ctx && ctx.units) || []).some(function (z) {
          return z && z.p === (1 - u.p) && z.status === 'placed' && z.name === 'Sicarian Infiltrators' &&
            (z.models || []).length && U.unitDist(u, z, ctx) <= 6 + 1e-9;
        });
        if (nearInfil) delta += 1;
      }
      return delta;
    },

    // Objective Control Modifiers (Technoarcheologist +1, Cohort Cybernetica +1, Cawl Mantra +1, Vanguard Rad-saturation -1 enemy OC)
    onTargetOcMod: function (u, oc, ctx) {
      if (!u || !ctx || oc <= 0) return oc;
      var out = oc;
      var side = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(side, 'admech')) {
        if (U.hasUnitOrLeader(u, 'Technoarcheologist')) out += 1;
        if (U.hasDet(side, 'Cohort Cybernetica') && /\bLegio Cybernetica\b/i.test(u.kw || '')) out += 1;
        if (side.cawlCanticle === 'mantra' &&
            U.hasFriendlyWithin(u, 6, function (z) { return z.name === 'Belisarius Cawl'; }, ctx, true)) {
          out += 1;
        }
      }
      // Skitarii Vanguard: Rad-saturation (3" Aura: -1 OC to enemy non-Vehicle units, min 0, unless Battle-shocked)
      var oppSide = ctx.arm && ctx.arm[1 - u.p];
      if (U.isFaction(oppSide, 'admech') && !/\bVehicle\b/i.test(u.kw || '')) {
        var nearVg = ((ctx && ctx.units) || []).some(function (z) {
          return z && z.p === (1 - u.p) && z.status === 'placed' && z.name === 'Skitarii Vanguard' &&
            (z.models || []).length && U.unitDist(u, z, ctx) <= 3 + 1e-9;
        });
        if (nearVg) out = Math.max(0, out - 1);
      }
      return out;
    },

    // Movement Modifiers (Cohort Cybernetica +2" M; Haloscreed Electromotive Energisation +2" M; Aggressive Impulse Assault Disembark)
    onMoveMod: function (u, ctx) {
      if (!u || !ctx) return {};
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return {};
      var moveBonus = 0;
      if (U.hasDet(side, 'Cohort Cybernetica') && /\bLegio Cybernetica\b/i.test(u.kw || '')) moveBonus += 2;
      if (isHaloUnit(u, side, ctx) && side.haloMode === 'move') moveBonus += 2;
      return {
        moveBonus: moveBonus,
        assaultDisembark: !!(u.name === 'Skorpius Dunerider' && u.admAggressiveImpulseTurn === U.tNo(ctx))
      };
    },

    // Sicarian Ruststalkers: Optimised Gait (+1 Advance & Charge, +2 within 6" of friendly Battleline)
    onAdvanceMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return 0;
      if (u.name === 'Sicarian Ruststalkers') return hasBattlelineNetwork(u, ctx) ? 2 : 1;
      return 0;
    },

    onChargeMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return 0;
      if (u.name === 'Sicarian Ruststalkers') return hasBattlelineNetwork(u, ctx) ? 2 : 1;
      return 0;
    },

    // Conqueror Imperative grants [ASSAULT] to all ranged weapons; Thulia Fanatical Devotion also unlocks Shoot after Advance
    canShootAfterAdvance: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      var docs = activeDoctrinasFor(u, side, ctx);
      if (docs.conqueror) return true;
      var round = U.roundOf(ctx);
      return !!(u.admIconMode === 'devotion' && u.admIconRound === round);
    },

    canChargeAfterAdvance: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      var round = U.roundOf(ctx), tNo = U.tNo(ctx);
      if (u.name === 'Sydonian Dragoons with Taser Lances') return true;
      if (isHaloUnit(u, side, ctx) && side.haloMode === 'charge') return true;
      if (u.admIconMode === 'devotion' && u.admIconRound === round) return true;
      if (u.admAggressorTurn === tNo) return true;
      return false;
    },

    canShootAfterFallBack: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      var round = U.roundOf(ctx), tNo = U.tNo(ctx);
      if (u.name === 'Ironstrider Ballistarii') return true;
      if (u.admIconMode === 'adaptive' && u.admIconRound === round) return true;
      if (u.admFallBackShootTurn === tNo) return true;
      return false;
    },

    canChargeAfterFallBack: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      var round = U.roundOf(ctx), tNo = U.tNo(ctx);
      if (u.name === 'Ironstrider Ballistarii' || u.name === 'Sydonian Dragoons with Taser Lances') return true;
      if (u.admIconMode === 'adaptive' && u.admIconRound === round) return true;
      if (u.admFallBackChargeTurn === tNo) return true;
      return false;
    },

    // Servitor Battleclade: Network Override (Action after Advance & Shoot while performing an Action when led by Tech-Priest)
    canPerformActionAfterAdvanceOrFallBack: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      return !!(u.name === 'Servitor Battleclade' && isLedByTechPriest(u) && u.mv && u.mv.type === 'Advance');
    },

    canShootWhileDoingAction: function (u, ctx) {
      if (!u || !ctx) return false;
      var side = ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(side, 'admech')) return false;
      if (u.name === 'Servitor Battleclade' && isLedByTechPriest(u)) return true;
      return !!(isTechPriestUnit(u) && u.admHolyAvariceTurn === U.tNo(ctx));
    },

    // Skorpius Dunerider Transport Eligibility (Infantry only; Kataphrons & Jump Packs cannot embark)
    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      if (!/\bInfantry\b/i.test(u.kw || '')) return false;
      if (/\b(Kataphron|Jump Pack|Monster)\b/i.test(u.kw || '')) return false;
      return true;
    },

    // Technoarcheologist: Cogitative Instincts (12" Deep Strike & Reserves Denial)
    onEnemyDeepStrikeDeny: function (enemyUnit, pt, ctx) {
      if (!enemyUnit || !pt || !ctx) return 0;
      var oppP = 1 - enemyUnit.p;
      var oppSide = ctx.arm && ctx.arm[oppP];
      if (!U.isFaction(oppSide, 'admech')) return 0;
      var hasTechArch = ((ctx && ctx.units) || []).some(function (z) {
        if (!z || z.p !== oppP || z.status !== 'placed' || !U.hasUnitOrLeader(z, 'Technoarcheologist')) return false;
        return (z.models || []).some(function (m) {
          return m.placed !== false && (!z.ldr || m.ld || z.name === 'Technoarcheologist') &&
            Math.hypot(m.x - pt.x, m.y - pt.y) <= 12 + (m.r || 0.63) + 1e-6;
        });
      });
      return hasTechArch ? 12 : 0;
    },

    // Lone Operative: Sydonian Skatros, Enginseer (within 3" of friendly Vehicle), Cawl & Thulia (Mechanicus Bodyguard within 3" of friendly AdMech)
    onTargetRangeCap: function (attacker, target, w, C) {
      if (!target || !C) return null;
      var sideT = C.arm && C.arm[target.p];
      if (!U.isFaction(sideT, 'admech')) return null;
      if (target.name === 'Sydonian Skatros') return 12;
      if (target.name === 'Tech-Priest Enginseer' && !target.ldr) {
        var nearVeh = (C.units || []).some(function (z) {
          return z && z.p === target.p && z.id !== target.id && z.status === 'placed' &&
            /\bVehicle\b/i.test(z.kw || '') && (WH.rules && WH.rules.edU ? WH.rules.edU(target, z, C) <= 3 + 1e-9 : false);
        });
        if (nearVeh) return 12;
      }
      if (target.name === 'Belisarius Cawl' || target.name === 'Thulia Ghuld') {
        var nearFriendly = (C.units || []).some(function (z) {
          return z && z.p === target.p && z.id !== target.id && z.status === 'placed' &&
            (z.models || []).length > 0 && (WH.rules && WH.rules.edU ? WH.rules.edU(target, z, C) <= 3 + 1e-9 : false);
        });
        if (nearFriendly) return 12;
      }
      return null;
    },

    // Skitarii Rangers: Objective Scouted (Sticky Objectives)
    onStickyObjective: function (u, ctx) {
      var side = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(side, 'admech') && u.name === 'Skitarii Rangers' && !u.bs
        ? 'Skitarii Rangers (Objective Scouted)'
        : '';
    },

    /* ---- Master Attack & Defence Pipeline (11e Doctrinas, 6" Battleline Network, Canticles, Detachments & Datasheets) ---- */
    onAttackMod: function (R, u, t, c, w, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var armT = ctx && ctx.arm && ctx.arm[t.p];
      var uAdm = U.isFaction(armU, 'admech');
      var tAdm = U.isFaction(armT, 'admech');
      if (!uAdm && !tAdm) return R;

      var S = U.cloneAttackState(R, w);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var tNo = U.tNo(ctx);
      var round = U.roundOf(ctx);
      var dmin = U.unitDist(u, t, ctx);

      var bsModDelta = 0;
      var setBSOverride = R.setBS != null ? R.setBS : null;
      var kxOut = R.kx != null ? R.kx : (w.kw || '');
      var critHitOut = R.critHit || null;

      /* ---------------- A. ATTACKING ADEPTUS MECHANICUS UNIT ---------------- */
      if (uAdm) {
        var docsU = activeDoctrinasFor(u, armU, ctx);
        var inNetU = hasBattlelineNetwork(u, ctx);

        // 1. Doctrina Imperatives (Army Rule)
        if (sh && docsU.protector) {
          bsModDelta -= 1;
          kxOut = addKwToken(kxOut, 'HV');
          S.ch.push(['ok', 'Protector Imperative: ranged weapons gain [HEAVY] and improve BS by 1.']);
        }
        if (docsU.conqueror) {
          if (sh) {
            kxOut = addKwToken(kxOut, 'Assault');
            S.ch.push(['ok', 'Conqueror Imperative: ranged weapons gain [ASSAULT].']);
          }
          if (me) {
            bsModDelta -= 1;
            S.ch.push(['ok', 'Conqueror Imperative: improve WS characteristic by 1.']);
          }
          if (inNetU) {
            S.ap += 1;
            S.cs.push(['ok', 'Conqueror Imperative (6" Battleline Network): improve AP by 1.']);
          }
        }

        // 2. Belisarius Cawl — Invocation of Machine Vengeance (Army-wide Hit Re-rolls vs Machine Vengeance Target)
        if (armU.cawlCanticle === 'vengeance' && armU.machineVengeanceTargetId && t.id === armU.machineVengeanceTargetId) {
          var cawlAlive = ((ctx && ctx.units) || []).some(function (z) {
            return z && z.p === u.p && z.status === 'placed' && z.name === 'Belisarius Cawl' && (z.models || []).length > 0;
          });
          if (cawlAlive) {
            S.rha = true;
            S.ch.push(['ok', 'Invocation of Machine Vengeance (Belisarius Cawl): re-roll Hit rolls against marked target.']);
          }
        }

        // 3. Leader & Datasheet Offensive Abilities
        if (U.hasUnitOrLeader(u, 'Skitarii Marshal') && u.ldr === 'Skitarii Marshal') {
          S.rha = true;
          S.ch.push(['ok', 'Control Edict (Skitarii Marshal): re-roll Hit rolls.']);
        }
        if (U.hasUnitOrLeader(u, 'Tech-Priest Manipulus')) {
          S.lh = true;
          kxOut = addKwToken(kxOut, 'LH');
          S.ch.push(['ok', 'Galvanic Field (Tech-Priest Manipulus): attacks gain [LETHAL HITS].']);
        }
        if (u.ldr && u.name === 'X-101' && isLedByTechPriest(u)) {
          bsModDelta -= 1;
          S.ch.push(['ok', 'Mindlock (X-101): improve BS/WS by 1 while led by a Tech-Priest.']);
        }
        if (u.name === 'Kataphron Breachers') {
          if (inNetU) {
            S.rha = true;
            S.ch.push(['ok', 'Breaching Command (within 6" of Battleline): re-roll ALL Hit rolls.']);
          } else {
            S.r1 = true;
            S.ch.push(['ok', 'Breaching Command: re-roll Hit rolls of 1.']);
          }
        }
        if (sh && hasOmnispex(u)) {
          U.stripCover(S, 'Omnispex: ranged attacks ignore Benefit of Cover.');
        }
        if (sh && u.name === 'Hastarii Fusiliers' && /Neutron Fusil/i.test(w.n || '') && /\b(Monster|Vehicle|Titanic)\b/i.test(t.kw || '')) {
          U.stripCover(S, 'Monocular Targeting Helms (Hastarii Fusiliers): Neutron Fusil ignores Cover vs Monsters/Vehicles.');
        }
        if (sh && u.name === 'Hastarii Exterminators' && /Eradication Caster/i.test(w.n || '') && !/\b(Monster|Vehicle|Titanic)\b/i.test(t.kw || '')) {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Broad-spectrum Targeting Augurs (Hastarii Exterminators): [SUSTAINED HITS 1] vs non-Monster/Vehicle.']);
        }
        if (sh && (u.name === 'Sydonian Skatros' || u.name === 'Sydonian Dragoons with Radium Jezzails')) {
          if (/Radium Jezzail/i.test(w.n || '') && /\bInfantry\b/i.test(t.kw || '') && u.name === 'Sydonian Skatros') {
            S.wra = true;
            S.cw.push(['ok', 'Achillan Eye (Sydonian Skatros): re-roll Wound rolls vs Infantry.']);
          } else if (/Transuranic Arquebus/i.test(w.n || '') && /\b(Monster|Vehicle|Titanic)\b/i.test(t.kw || '') && u.name === 'Sydonian Skatros') {
            S.wra = true;
            S.cw.push(['ok', 'Achillan Eye (Sydonian Skatros): re-roll Wound rolls vs Monsters/Vehicles.']);
          } else if (u.name === 'Sydonian Dragoons with Radium Jezzails' && /\b(Monster|Vehicle|Character)\b/i.test(t.kw || '')) {
            S.r1 = true;
            S.ch.push(['ok', 'Focused Hunters (Sydonian Dragoons): re-roll Hit rolls of 1 vs Monsters, Vehicles, or Characters.']);
          }
        }
        if (sh && u.name === 'Pteraxii Sterylizors' && /Phosphor Torch/i.test(w.n || '')) {
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Searing Conflagration (Pteraxii Sterylizors): target on Objective \u2014 re-roll ALL Wound rolls.']);
          } else {
            S.wr1 = true;
            S.cw.push(['ok', 'Searing Conflagration (Pteraxii Sterylizors): re-roll Wound rolls of 1.']);
          }
        }
        if (sh && u.name === 'Skorpius Disintegrator') {
          if (/Ferrumite Cannon/i.test(w.n || '') && /\b(Monster|Vehicle|Titanic)\b/i.test(t.kw || '')) {
            S.hm += 1;
            S.ch.push(['ok', 'Broadside Salvo (Skorpius Disintegrator): +1 to Hit vs Monsters/Vehicles with Ferrumite Cannon.']);
          } else if (/Belleros Energy Cannon/i.test(w.n || '') && /\bInfantry\b/i.test(t.kw || '')) {
            S.hm += 1;
            S.ch.push(['ok', 'Broadside Salvo (Skorpius Disintegrator): +1 to Hit vs Infantry with Belleros Energy Cannon.']);
          }
        }
        if (sh && u.name === 'Archaeopter Stratoraptor' && !/\bFly\b/i.test(t.kw || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Strafing Run (Archaeopter Stratoraptor): +1 to Hit against targets without Fly.']);
        }
        if (u.name === 'Kastelan Robots') {
          if (sh && u.kastelanProtocol === 'protector') {
            S.models = U.addBonusAttacks(S.models, 2);
            S.ch.push(['ok', 'Battle Protocols (Protector Protocol): +2 Attacks on ranged weapons.']);
          } else if (me && u.kastelanProtocol === 'conqueror') {
            S.models = U.addBonusAttacks(S.models, 2);
            S.ch.push(['ok', 'Battle Protocols (Conqueror Protocol): +2 Attacks on melee weapons.']);
          }
        }
        if (me && u.name === 'Tech-Priest Enginseer' && u.admVengeanceActive) {
          S.models = U.addBonusAttacks(S.models, 3);
          S.ch.push(['ok', 'Vengeance for the Omnissiah (Enginseer): +3 melee Attacks!']);
        }
        // Skorpius Dunerider: Fire Support (disembarked unit re-rolls Wounds vs marked target)
        if (sh && u.dis && t.admFireSupportTurn === tNo) {
          S.wra = true;
          S.cw.push(['ok', 'Fire Support (Skorpius Dunerider): re-roll Wound rolls after disembarking.']);
        }

        // 4. Detachment Offensive Rules & Stratagems
        if (U.hasDet(armU, 'Eradication Cohort') && /\bSkitarii\b/i.test(u.kw || '')) {
          if (docsU.protector) {
            S.r1 = true;
            S.ch.push(['ok', 'Murderous Imperative (Eradication Cohort): Skitarii re-roll Hit rolls of 1 in Protector.']);
          }
          if (docsU.conqueror) {
            S.wr1 = true;
            S.cw.push(['ok', 'Murderous Imperative (Eradication Cohort): Skitarii re-roll Wound rolls of 1 in Conqueror.']);
          }
        }
        if (U.hasDet(armU, 'Data-Psalm Conclave') && /\bCult Mechanicus\b/i.test(u.kw || '')) {
          var psalm = armU.psalmMode || 'panegyric';
          if (sh && psalm === 'panegyric' && w.R && dmin <= (w.R / 2) + 1e-9) {
            S.ap += 1;
            S.cs.push(['ok', 'Panegyric Precision (Data-Psalm Conclave): +1 AP within half range.']);
          } else if (me && psalm === 'savagery' && u.chg) {
            S.models = U.addBonusAttacks(S.models, 1);
            S.S = (S.S || w.S || 4) + 1;
            if (WH.rules && WH.rules.wnf) S.wn = WH.rules.wnf(S.S, S.T);
            S.cw.push(['ok', 'Citation in Savagery (Data-Psalm Conclave): +1 Attack and +1 Strength on Charge.']);
          }
        }
        if (U.hasDet(armU, 'Explorator Maniple')) {
          var objs = (ctx && ctx.terrain && ctx.terrain.obj) || [];
          var acqIdx = armU.acquisitionObjIdx != null ? armU.acquisitionObjIdx : (objs.length >= 4 ? 3 : 0);
          var acqObj = objs[acqIdx];
          if (acqObj && WH.mapsAPI && WH.mapsAPI.objIn) {
            var uOnAcq = (u.models || []).some(function (m) { return m.placed !== false && WH.mapsAPI.objIn(m, acqObj, ctx.terrain); });
            var tOnAcq = (t.models || []).some(function (m) { return m.placed !== false && WH.mapsAPI.objIn(m, acqObj, ctx.terrain); });
            if (uOnAcq || tOnAcq) {
              S.wr1 = true;
              S.cw.push(['ok', 'Acquisition at Any Cost (Explorator Maniple): re-roll Wound rolls of 1 on Acquisition Objective ' + (acqIdx + 1) + '.']);
            }
          }
        }
        if (sh && U.hasDet(armU, 'Cohort Acquisitus')) {
          var nearRecon = ((ctx && ctx.units) || []).some(function (z) {
            return z && z.p === u.p && z.status === 'placed' && !z.bs && isReconAuguryUnit(z) &&
              (z.models || []).length && U.unitDist(z, t, ctx) <= 12 + 1e-9;
          });
          if (nearRecon) {
            U.stripCover(S, 'Noospheric Recon (Cohort Acquisitus): target within 12" of Recon Augury loses Benefit of Cover.');
          }
        }
        if (sh && U.hasDet(armU, 'Luminen Auto-choir') && u.name === 'Corpuscarii Electro-Priests') {
          S.lh = true;
          kxOut = addKwToken(kxOut, 'LH');
          S.ch.push(['ok', 'Cyber-Static Canticles (Luminen Auto-choir): Corpuscarii ranged attacks gain [LETHAL HITS].']);
        }

        // Active Unit Stratagem Flags (wired for Job 2 UI & AI Stratagems)
        if (u.admAutoDivRound === round && sh) {
          setBSOverride = 3;
          U.stripCover(S, 'Auto-divinatory Targeting (Cohort Cybernetica): BS set to 3+ and [IGNORES COVER].');
        }
        if (u.admTargetingOverrideTurn === tNo) {
          critHitOut = 5;
          S.ch.push(['ok', 'Targeting Override (Haloscreed): Critical Hits on unmodified 5+.']);
        }
        if (u.admLethalDosageTurn === tNo && sh) {
          S.lh = true;
          kxOut = addKwToken(kxOut, 'LH');
          S.ch.push(['ok', 'Lethal Dosage (Rad-Zone Corps): ranged attacks gain [LETHAL HITS].']);
        }
        if (u.admBinharicOffenseTurn === tNo || (me && u.admVerseVengeanceTurn === tNo) || (me && u.chg && u.admServoChargeTurn === tNo)) {
          S.wm += 1;
          S.cw.push(['ok', 'Binharic Surge: +1 to Wound rolls this phase.']);
        }
      }

      /* ---------------- B. DEFENDING ADEPTUS MECHANICUS UNIT ---------------- */
      if (tAdm) {
        var docsT = activeDoctrinasFor(t, armT, ctx);
        var inNetT = hasBattlelineNetwork(t, ctx);

        // 1. Protector Imperative: -1 to incoming Melee Hit rolls while BATTLELINE or within 6" of friendly BATTLELINE
        if (me && docsT.protector && inNetT) {
          S.hm -= 1;
          S.ch.push(['bad', 'Protector Imperative (6" Battleline Network): -1 to incoming melee Hit rolls.']);
        }

        // 2. Stealth (Datasheet Stealth, Belisarius Cawl Shroudpsalm 6" Aura, Haloscreed Muted Servomotors, Skitarii Hunter Cohort >12")
        if (sh) {
          var hasNativeStealth = /^(Sicarian Ruststalkers|Sicarian Infiltrators|Sydonian Skatros|Sydonian Dragoons with Taser Lances|Sydonian Dragoons with Radium Jezzails)$/.test(t.name || '');
          var hasCawlStealth = armT.cawlCanticle === 'shroudpsalm' &&
            U.hasFriendlyWithin(t, 6, function (z) { return z.name === 'Belisarius Cawl'; }, ctx, true);
          var hasHaloStealth = isHaloUnit(t, armT, ctx) && armT.haloMode === 'stealth';
          var hasShcStealth = U.hasDet(armT, 'Skitarii Hunter Cohort') && dmin > 12 + 1e-9 &&
            ((/\bSkitarii\b/i.test(t.kw || '') && /\b(Infantry|Mounted)\b/i.test(t.kw || '')) || t.name === 'Ironstrider Ballistarii');

          if (hasNativeStealth || hasCawlStealth || hasHaloStealth || hasShcStealth) {
            var stReason = hasCawlStealth ? 'Shroudpsalm (Belisarius Cawl 6" Aura)'
              : hasHaloStealth ? 'Muted Servomotors (Haloscreed Override)'
              : hasShcStealth ? 'Stealth Optimisation (Skitarii Hunter Cohort >12")'
              : 'Stealth';
            S.hm -= 1;
            S.ch.push(['bad', stReason + ': -1 to incoming ranged Hit rolls.']);
          }
        }

        // 3. Fulgurite Electro-Priests: Electro-infused (-1 to incoming Wound rolls while led by a Character)
        if (t.name === 'Fulgurite Electro-Priests' && t.ldr) {
          S.wm -= 1;
          S.cw.push(['bad', 'Electro-infused (Fulgurite Electro-Priests + Leader): -1 to incoming Wound rolls.']);
        }

        // 4. Onager Dunecrawler: Emanatus Force Field (4+ Invuln to friendly AdMech Battleline within 6")
        if (/\bBattleline\b/i.test(t.kw || '') && S.inv > 4) {
          var nearOnager = U.hasFriendlyWithin(t, 6, function (z) { return z.name === 'Onager Dunecrawler'; }, ctx, false);
          if (nearOnager) {
            S.inv = 4;
            S.cs.push(['ok', 'Emanatus Force Field (Onager Dunecrawler, 6" Aura): 4+ Invulnerable Save.']);
          }
        }

        // 5. Tech-Priest Manipulus: Defend the Divine Work (once-per-battle 4+ Invuln) & Bulwark Imperative Stratagem (4+ Invuln)
        if ((t.admManipulus4ppTurn === tNo || t.admBulwarkRound === round) && S.inv > 4) {
          S.inv = 4;
          S.cs.push(['ok', (t.admManipulus4ppTurn === tNo ? 'Defend the Divine Work (Manipulus)' : 'Bulwark Imperative') + ': 4+ Invulnerable Save!']);
        }

        // 6. Lords of the Forge: War-Form Mantles (4+ Invuln on Tech-Priest models)
        if (U.hasDet(armT, 'Lords of the Forge') && S.inv > 4) {
          var targetIsTp = t.ldr ? (!!S.lo && /\bTech-Priest\b/i.test(t.ldk || '')) : /\bTech-Priest\b/i.test(t.kw || '');
          if (targetIsTp) {
            S.inv = 4;
            S.cs.push(['ok', 'War-Form Mantles (Lords of the Forge): Tech-Priest has 4+ Invulnerable Save.']);
          }
        }
      }

      var out = U.finalizeAttackState(S, R, ctx);
      if (bsModDelta) out.bsMod = (R.bsMod || 0) + bsModDelta;
      if (setBSOverride != null) out.setBS = setBSOverride;
      if (kxOut && kxOut !== (out.kx || '')) out.kx = kxOut;
      if (critHitOut && (!out.critHit || critHitOut < out.critHit)) out.critHit = critHitOut;
      return out;
    }
  };

  /* ---- 10. Register Faction & Fallback AI Profiles ---- */

  WH.registerFaction('admech', {
    name: 'Adeptus Mechanicus',
    alliance: 'imperium',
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
    radiusFn: admechRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  U.registerProfiles('admech', 'skitarii-hunter', {
    'skitarii-hunter': {
      label: 'Skitarii Hunter Cohort & Battleline Web (Stealth Phalanx & Doctrina Crossfire)',
      preferredDetachments: ['Skitarii Hunter Cohort', 'Cohort Acquisitus', 'Cohort Cybernetica'],
      roleWeights: { gunline: 1.35, screen: 1.3, hybrid: 1.2, transport: 1.15, melee: 1.05, artillery: 1.05, aircraft: 0.85 },
      advanceBias: 0.95,
      stageInCover: 1.3,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Skorpius Dunerider', 'Sicarian Infiltrators', 'Sicarian Ruststalkers', 'Sydonian Dragoons with Taser Lances', 'Serberys Sulphurhounds', 'Hastarii Exterminators'],
        backlineUnits: ['Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Belisarius Cawl', 'Kataphron Breachers', 'Kataphron Destroyers', 'Sydonian Skatros', 'Tech-Priest Enginseer'],
        screenUnits: ['Skitarii Rangers', 'Skitarii Vanguard', 'Serberys Raiders', 'Servitor Battleclade'],
        reservesUnits: ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'],
        preferRuinsFor: ['Skitarii Rangers', 'Skitarii Vanguard', 'Kataphron Breachers', 'Hastarii Fusiliers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators', 'Corpuscarii Electro-Priests', 'Fulgurite Electro-Priests', 'Skitarii Marshal']
        }
      },
      command: { defaultDoctrina: 'protector', switchToConquerorRound: 2, tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 9, disembarkEnemyDist: 12, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Sydonian Dragoons with Taser Lances', 'Sicarian Ruststalkers', 'Kastelan Robots', 'Fulgurite Electro-Priests'] }
    },
    'haloscreed-clade': {
      label: 'Haloscreed Battle Clade (Kataphron Breachers, Cawl & Noospheric Overrides)',
      preferredDetachments: ['Haloscreed Battle Clade', 'Eradication Cohort', 'Cohort Cybernetica'],
      roleWeights: { gunline: 1.45, hybrid: 1.25, screen: 1.2, transport: 1.15, melee: 1.0, artillery: 1.0, aircraft: 0.85 },
      advanceBias: 1.05,
      stageInCover: 1.2,
      objectiveBias: 1.2,
      deploy: {
        forwardUnits: ['Kataphron Breachers', 'Thulia Ghuld', 'Skorpius Dunerider', 'Hastarii Fusiliers', 'Hastarii Exterminators', 'Kastelan Robots'],
        backlineUnits: ['Belisarius Cawl', 'Skorpius Disintegrator', 'Onager Dunecrawler', 'Ironstrider Ballistarii', 'Kataphron Destroyers', 'Tech-Priest Enginseer'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Serberys Raiders', 'Servitor Battleclade'],
        reservesUnits: ['Pteraxii Sterylizors', 'Pteraxii Skystalkers'],
        preferRuinsFor: ['Kataphron Breachers', 'Skitarii Vanguard', 'Skitarii Rangers', 'Hastarii Fusiliers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Fusiliers', 'Hastarii Exterminators']
        }
      },
      command: { defaultDoctrina: 'protector', switchToConquerorRound: 2, tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 12, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.2, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Character'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Thulia Ghuld', 'Kastelan Robots', 'Belisarius Cawl', 'Sicarian Ruststalkers'] }
    },
    'cybernetica-legion': {
      label: 'Cohort Cybernetica & Iron Forges (Kastelan Robots, Onagers & Skorpius Armour)',
      preferredDetachments: ['Cohort Cybernetica', 'Lords of the Forge', 'Rad-Zone Corps'],
      roleWeights: { gunline: 1.4, hybrid: 1.35, melee: 1.15, screen: 1.15, transport: 1.05, artillery: 0.95, aircraft: 0.85 },
      advanceBias: 1.1,
      stageInCover: 1.0,
      objectiveBias: 1.15,
      deploy: {
        forwardUnits: ['Kastelan Robots', 'Thulia Ghuld', 'Sydonian Dragoons with Taser Lances', 'Kataphron Breachers', 'Skorpius Dunerider'],
        backlineUnits: ['Belisarius Cawl', 'Onager Dunecrawler', 'Skorpius Disintegrator', 'Ironstrider Ballistarii', 'Tech-Priest Enginseer'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Serberys Raiders'],
        reservesUnits: ['Pteraxii Sterylizors'],
        preferRuinsFor: ['Skitarii Vanguard', 'Skitarii Rangers', 'Kataphron Breachers'],
        transportPairs: {
          'Skorpius Dunerider': ['Skitarii Vanguard', 'Hastarii Fusiliers']
        }
      },
      command: { defaultDoctrina: 'conqueror', tetherWithinBattleline: 6 },
      movement: { advanceVehiclesToMidboard: true, kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 7, disembarkEnemyDist: 11, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 2.9, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite'] },
      charge: { maxChargeDist: 9, chargeWithMeleeOnly: true, priorityOrder: ['Kastelan Robots', 'Thulia Ghuld', 'Sydonian Dragoons with Taser Lances', 'Belisarius Cawl'] }
    },
    'data-psalm-cult': {
      label: 'Data-Psalm Conclave (Kataphron Gunline & Electro-Priest Shock Choir)',
      preferredDetachments: ['Data-Psalm Conclave', 'Luminen Auto-choir', 'Cohort Cybernetica'],
      roleWeights: { hybrid: 1.35, melee: 1.25, gunline: 1.35, transport: 1.25, screen: 1.15, artillery: 0.9, aircraft: 0.8 },
      advanceBias: 1.1,
      stageInCover: 1.15,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Kataphron Breachers', 'Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Skorpius Dunerider', 'Thulia Ghuld'],
        backlineUnits: ['Kataphron Destroyers', 'Belisarius Cawl', 'Onager Dunecrawler', 'Skorpius Disintegrator'],
        screenUnits: ['Skitarii Vanguard', 'Skitarii Rangers', 'Servitor Battleclade'],
        reservesUnits: ['Pteraxii Sterylizors'],
        preferRuinsFor: ['Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Kataphron Breachers', 'Skitarii Vanguard'],
        transportPairs: {
          'Skorpius Dunerider': ['Fulgurite Electro-Priests', 'Corpuscarii Electro-Priests', 'Skitarii Vanguard']
        }
      },
      command: { defaultDoctrina: 'conqueror', tetherWithinBattleline: 6 },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 11, stageInRuinsAboveDist: 10, aggressiveDeepStrikeRound: 2 },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Elite', 'Infantry', 'Vehicle', 'Monster'] },
      charge: { maxChargeDist: 9, chargeWithMeleeOnly: true, priorityOrder: ['Fulgurite Electro-Priests', 'Thulia Ghuld', 'Belisarius Cawl'] }
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
