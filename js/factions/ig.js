// js/factions/ig.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/ig.js requires js/registry.js to be loaded first.');
  }

  var DETS = [
    'Combined Arms',
    'Hammer of the Emperor',
    'Steel Hammer',
    'Grizzled Company',
    'Bridgehead Strike',
    'Siege Regiment',
    'Mechanised Assault',
    'Recon Element'
  ];

  var UNITS = [
    // Epic Heroes
    'Lord Solar Leontus|120|1|Mounted, Character, Epic Hero, Officer|M12 T4 Sv3+ W7 Ld6+ OC2',
    'Ursula Creed|85|1|Infantry, Character, Epic Hero, Officer|M6 T3 Sv4+ W4 Ld7+ OC1',
    'Commissar Yarrick|110|1|Infantry, Character, Epic Hero, Officer|M6 T3 Sv4+ W4 Ld6+ OC1',
    'Commissar Graves on Foot|65|1|Infantry, Character, Epic Hero, Officer|M6 T3 Sv4+ W4 Ld6+ OC1',
    'Lord Marshal Dreir|70|1|Mounted, Character, Epic Hero, Officer|M10 T4 Sv4+ W6 Ld6+ OC2',
    // TODO(11e-verify): Confirm MFM v1.4 points & statlines for Gaunt's Ghosts, Sly Marbo, Straken, Nork Deddog
    "Gaunt's Ghosts|110|6|Infantry, Character, Epic Hero, Officer|M6 T3 Sv4+ W3 Ld6+ OC1",
    'Sly Marbo|65|1|Infantry, Character, Epic Hero|M6 T3 Sv5+ W4 Ld7+ OC1',
    "'Iron Hand' Straken|55|1|Infantry, Character, Epic Hero, Officer|M6 T3 Sv3+ W4 Ld7+ OC1",
    'Nork Deddog|60|1|Infantry, Character, Epic Hero, Ogryn|M6 T6 Sv4+ W6 Ld7+ OC1',

    // Characters & Command Squads
    'Rogal Dorn Commander|290|1|Vehicle, Character, Officer, Squadron|M10 T12 Sv2+ W18 Ld7+ OC5',
    'Tank Commander|195|1|Vehicle, Character, Officer, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Cadian Castellan|50|1|Infantry, Character, Officer, Regiment|M6 T3 Sv5+ W4 Ld7+ OC1',
    // TODO(11e-verify): Confirm MFM v1.4 points for Command Squads, Psyker, Priest, Enginseer, Ogryn Bodyguard
    'Cadian Command Squad|65|5|Infantry, Character, Officer, Command Squad, Regiment|M6 T3 Sv5+ W3 Ld7+ OC1',
    'Krieg Command Squad|65|6|Infantry, Character, Officer, Command Squad, Regiment|M6 T3 Sv5+ W3 Ld7+ OC1',
    'Catachan Command Squad|65|5|Infantry, Character, Officer, Command Squad, Regiment|M6 T3 Sv5+ W3 Ld7+ OC1',
    'Militarum Tempestus Command Squad|85|5|Infantry, Character, Officer, Command Squad, Regiment|M6 T3 Sv4+ W3 Ld6+ OC1',
    'Commissar|30|1|Infantry, Character, Officer, Regiment|M6 T3 Sv5+ W3 Ld6+ OC1',
    'Primaris Psyker|60|1|Infantry, Character, Psyker, Regiment|M6 T3 Sv5+ W3 Ld7+ OC1',
    'Ministorum Priest|35|1|Infantry, Character, Regiment|M6 T3 Sv6+ W3 Ld7+ OC1',
    'Regimental Enginseer|45|1|Infantry, Character|M6 T3 Sv4+ W3 Ld7+ OC1',
    'Ogryn Bodyguard|40|1|Infantry, Character, Ogryn|M6 T6 Sv5+ W6 Ld7+ OC1',

    // Battleline & Infantry
    'Cadian Shock Troops|65|10|Infantry, Battleline, Regiment|M6 T3 Sv5+ W1 Ld7+ OC2',
    'Death Korps of Krieg|65|10|Infantry, Battleline, Regiment|M6 T3 Sv5+ W1 Ld7+ OC2',
    // TODO(11e-verify): Confirm MFM v1.4 points for Catachan Jungle Fighters, Grenadiers, Engineers, Aquilons, Ratlings
    'Catachan Jungle Fighters|65|10|Infantry, Battleline, Regiment|M6 T3 Sv5+ W1 Ld7+ OC2',
    'Death Korps Grenadier Squad|95|10|Infantry, Elite, Regiment|M6 T3 Sv4+ W1 Ld7+ OC1',
    'Krieg Combat Engineers|70|5|Infantry, Regiment|M6 T3 Sv4+ W1 Ld7+ OC1',
    'Tempestus Scions|55|5|Infantry, Elite, Regiment|M6 T3 Sv4+ W1 Ld6+ OC1',
    'Tempestus Aquilons|100|10|Infantry, Elite, Regiment|M6 T3 Sv4+ W1 Ld6+ OC1',
    'Kasrkin|110|10|Infantry, Elite, Regiment|M6 T3 Sv4+ W1 Ld6+ OC1',
    'Heavy Weapons Squad|65|3|Infantry, Regiment|M6 T3 Sv5+ W2 Ld7+ OC2',
    'Krieg Heavy Weapons Squad|75|3|Infantry, Regiment|M6 T3 Sv5+ W2 Ld7+ OC2',
    'Catachan Heavy Weapons Squad|65|3|Infantry, Regiment|M6 T3 Sv5+ W2 Ld7+ OC2',
    'Ogryn Squad|60|3|Infantry, Ogryn|M6 T6 Sv5+ W3 Ld7+ OC1',
    'Bullgryn Squad|130|3|Infantry, Elite, Ogryn|M6 T6 Sv4+ W3 Ld7+ OC1',
    'Ratlings|60|5|Infantry|M6 T2 Sv6+ W1 Ld8+ OC1',

    // Mounted & Reconnaissance
    'Death Riders|60|5|Mounted, Regiment|M10 T4 Sv4+ W2 Ld7+ OC1',
    // TODO(11e-verify): Confirm MFM v1.4 points for Attilan Rough Riders, Taurox, Taurox Prime, Valkyrie
    'Attilan Rough Riders|60|5|Mounted, Regiment|M12 T4 Sv4+ W2 Ld7+ OC1',
    'Scout Sentinel|60|1|Vehicle, Walker, Squadron, Regiment|M10 T7 Sv3+ W7 Ld7+ OC2',
    'Armoured Sentinel|60|1|Vehicle, Walker, Squadron, Regiment|M8 T8 Sv2+ W7 Ld7+ OC2',

    // Dedicated Transports & Flyers
    'Chimera|80|1|Vehicle, Transport, Squadron|M10 T9 Sv3+ W11 Ld7+ OC2',
    'Taurox|65|1|Vehicle, Transport, Squadron|M12 T8 Sv3+ W10 Ld7+ OC2',
    'Taurox Prime|90|1|Vehicle, Transport, Squadron|M12 T8 Sv3+ W10 Ld7+ OC2',
    'Valkyrie|190|1|Vehicle, Transport, Aircraft, Fly|M20 T10 Sv2+ W14 Ld7+ OC0',

    // Battle Tanks & Artillery
    'Leman Russ Battle Tank|175|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Leman Russ Demolisher|190|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Leman Russ Exterminator|160|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    // TODO(11e-verify): Confirm MFM v1.4 points for remaining Leman Russ, Artillery, and Baneblade variants
    'Leman Russ Executioner|170|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Leman Russ Vanquisher|145|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Leman Russ Eradicator|150|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Leman Russ Punisher|150|1|Vehicle, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
    'Rogal Dorn Battle Tank|260|1|Vehicle, Heavy, Squadron|M10 T12 Sv2+ W18 Ld7+ OC5',
    'Hellhound|115|1|Vehicle, Squadron|M10 T10 Sv2+ W11 Ld7+ OC3',
    'Basilisk|115|1|Vehicle, Artillery, Squadron|M10 T9 Sv3+ W11 Ld7+ OC3',
    'Field Ordnance Battery|105|2|Infantry, Artillery, Regiment|M3 T5 Sv4+ W6 Ld7+ OC2',
    'Artillery Team|95|1|Infantry, Artillery, Regiment|M3 T7 Sv3+ W10 Ld7+ OC3',
    'Hydra|95|1|Vehicle, Squadron|M10 T9 Sv3+ W11 Ld7+ OC3',
    'Manticore|165|1|Vehicle, Artillery, Squadron|M10 T10 Sv3+ W11 Ld7+ OC3',
    'Wyvern|110|1|Vehicle, Artillery, Squadron|M10 T10 Sv3+ W11 Ld7+ OC3',
    'Deathstrike|145|1|Vehicle, Artillery, Squadron|M10 T10 Sv3+ W11 Ld7+ OC3',

    // Super-Heavy Vehicles & Fortifications
    'Baneblade|480|1|Vehicle, Titanic|M10 T13 Sv2+ W24 Ld7+ OC8',
    'Shadowsword|440|1|Vehicle, Titanic|M10 T13 Sv2+ W24 Ld7+ OC8',
    'Stormlord|460|1|Vehicle, Titanic, Transport|M10 T13 Sv2+ W24 Ld7+ OC8',
    'Hellhammer|450|1|Vehicle, Titanic|M10 T13 Sv2+ W24 Ld7+ OC8',
    'Aegis Defence Line|145|1|Fortification|M0 T12 Sv2+ W10 Ld7+ OC0'
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    'Lord Solar Leontus|Sol\u2019s Righteous Gaze|r|18|3|2|8|-3|2|',
    'Lord Solar Leontus|Conquest|m||6|2|6|-2|2|',
    'Lord Solar Leontus|Konstantin\u2019s Hooves|m||2|4|4|0|1|',
    'Ursula Creed|Duty and Vengeance|r|12|4|3|5|-2|1|PIS',
    'Ursula Creed|Power Weapon|m||4|3|4|-2|1|',
    'Commissar Yarrick|Storm Bolter|r|24|2|2|4|0|1|RF',
    'Commissar Yarrick|Bale Eye|r|12|2|2|6|-2|D3+1|PREC',
    'Commissar Yarrick|Laspistol|r|12|1|2|3|0|1|PIS',
    'Commissar Yarrick|Power Klaw|m||4|2|8|-2|2|',
    'Commissar Yarrick|Power Sword|m||6|2|4|-2|1|',
    'Commissar Graves on Foot|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Commissar Graves on Foot|Power Sword & Manus Mortis|m||5|3|5|-2|2|',
    'Lord Marshal Dreir|Laspistol|r|12|1|3|3|0|1|PIS',
    'Lord Marshal Dreir|Sabre of Sacrifice|m||6|2|6|-2|2|',
    'Lord Marshal Dreir|Savage Claws|m||2|4|4|0|1|',
    "Gaunt's Ghosts|Long-las|r|36|1|2|4|-2|2|HV PREC",
    "Gaunt's Ghosts|Autocannon|r|48|2|3|9|-1|3|HV",
    "Gaunt's Ghosts|Lascarbine|r|24|3|3|3|0|1|Assault",
    "Gaunt's Ghosts|Straight Silver|m||4|2|4|-1|1|",
    'Sly Marbo|Ripper Pistol|r|12|3|2|5|-1|2|PIS AT2',
    'Sly Marbo|Envenomed Blade|m||5|2|5|-1|2|AT2',
    "'Iron Hand' Straken|Plasma Pistol|r|12|1|3|8|-3|2|PIS HZ",
    "'Iron Hand' Straken|Bionic Arm & Devil's Claw|m||6|2|6|-2|2|",
    'Nork Deddog|Ripper Gun|r|18|3|3|5|-1|2|RF',
    'Nork Deddog|Huge Knife|m||6|2|8|-1|2|',

    // Characters & Command Squads
    'Rogal Dorn Commander|Twin Battle Cannon|r|48|D6+3|4|10|-1|3|BL',
    'Rogal Dorn Commander|Castigator Gatling|r|36|12|4|6|-1|1|',
    'Rogal Dorn Commander|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Rogal Dorn Commander|Armoured Tracks|m||6|4|7|0|1|',
    'Tank Commander|Battle Cannon|r|48|6|4|10|-1|3|BL',
    'Tank Commander|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Tank Commander|Heavy Bolters (x2 Sponsons)|r|36|6|4|5|-1|2|SH1',
    'Tank Commander|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Tank Commander|Armoured Tracks|m||6|4|7|0|1|',
    'Cadian Castellan|Laspistol|r|12|1|3|3|0|1|PIS',
    'Cadian Castellan|Chainsword|m||4|3|4|0|1|',
    'Cadian Command Squad|Lasgun|r|24|1|4|3|0|1|RF',
    'Cadian Command Squad|Chainsword|m||3|4|4|0|1|',
    'Krieg Command Squad|Lasgun|r|24|1|4|3|0|1|RF',
    'Krieg Command Squad|Power Weapon|m||3|3|4|-2|1|',
    'Catachan Command Squad|Lasgun|r|24|1|4|3|0|1|RF',
    'Catachan Command Squad|Close Combat Weapon|m||2|4|4|0|1|',
    'Militarum Tempestus Command Squad|Hot-shot Lasgun|r|18|1|3|3|-2|1|RF',
    'Militarum Tempestus Command Squad|Command Rod & Power Weapon|m||4|3|4|-2|1|',
    'Commissar|Bolt Pistol|r|12|1|3|4|0|1|PIS',
    'Commissar|Chainsword|m||4|3|4|0|1|',
    'Primaris Psyker|Psychic Maelstrom|r|18|D6|3|6|-2|2|BL',
    'Primaris Psyker|Force Weapon|m||3|4|6|-1|D3|',
    'Ministorum Priest|Zealot\u2019s Vindictor|r|12|D6|?|5|0|1|Torrent, Ignores Cover',
    'Ministorum Priest|Zealot\u2019s Vindictor (Melee)|m||3|4|5|-1|2|',
    'Regimental Enginseer|Archeotech Pistol|r|12|1|3|6|0|1|PIS DW',
    'Regimental Enginseer|Enginseer Axe & Servo-arm|m||4|4|6|-2|2|',
    'Ogryn Bodyguard|Ripper Gun|r|18|3|4|5|-1|2|RF',
    'Ogryn Bodyguard|Huge Knife|m||6|3|8|-1|2|',

    // Infantry & Abhumans
    'Cadian Shock Troops|Lasgun|r|24|1|4|3|0|1|RF',
    'Cadian Shock Troops|Close Combat Weapon|m||1|4|3|0|1|',
    'Death Korps of Krieg|Lasgun|r|24|1|4|3|0|1|RF',
    'Death Korps of Krieg|Close Combat Weapon|m||1|4|3|0|1|',
    'Catachan Jungle Fighters|Lasgun|r|24|1|4|3|0|1|RF',
    'Catachan Jungle Fighters|Close Combat Weapon|m||1|4|4|0|1|',
    'Death Korps Grenadier Squad|Hot-shot Lasgun|r|18|1|3|3|-2|1|RF',
    'Death Korps Grenadier Squad|Close Combat Weapon|m||2|3|3|0|1|',
    'Krieg Combat Engineers|Autopistol & Trench Club|m||3|3|4|-1|1|',
    'Krieg Combat Engineers|Combat Shotgun|r|12|2|3|4|0|1|Assault',
    'Tempestus Scions|Hot-shot Lasgun|r|18|1|3|3|-2|1|RF',
    'Tempestus Scions|Hot-shot Laspistol|r|12|1|3|3|-1|1|PIS',
    'Tempestus Aquilons|Hot-shot Lascarbine|r|18|2|3|3|-2|1|Assault',
    'Tempestus Aquilons|Sentry Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover',
    'Kasrkin|Hot-shot Lasgun|r|18|1|3|3|-2|1|RF',
    'Kasrkin|Hot-shot Laspistol|r|12|1|3|3|-1|1|PIS',
    'Heavy Weapons Squad|Lascannon|r|48|1|4|12|-3|D6+1|HV',
    'Krieg Heavy Weapons Squad|Krieg Heavy Flamer|r|18|D6|?|5|-1|2|Torrent, Ignores Cover',
    'Catachan Heavy Weapons Squad|Heavy Bolter|r|36|3|4|5|-1|2|HV SH1',
    'Ogryn Squad|Ripper Gun|r|18|3|4|5|-1|2|RF',
    'Ogryn Squad|Ripper Gun (Melee)|m||4|3|6|-1|1|',
    'Bullgryn Squad|Bullgryn Maul|m||4|3|7|-1|2|',
    'Ratlings|Sniper Rifle|r|36|1|3|4|-2|2|HV PREC',

    // Mounted & Walkers
    'Death Riders|Death Rider Lascarbine|r|18|2|4|3|0|1|Assault',
    'Death Riders|Frag Lance|m||3|3|4|0|1|',
    'Death Riders|Power Sabre|m||3|3|4|-2|1|',
    'Attilan Rough Riders|Hunting Lance (Frag)|m||D6|3|4|0|1|',
    'Attilan Rough Riders|Hunting Lance (Melta)|m||1|3|9|-4|D6|',
    'Scout Sentinel|Militarum Multi-laser|r|36|4|4|6|0|1|',
    'Scout Sentinel|Sentinel Chainsaw|m||3|4|6|-1|1|',
    'Armoured Sentinel|Lascannon|r|48|1|4|12|-3|D6+1|',
    'Armoured Sentinel|Sentinel Chainsaw|m||3|4|6|-1|1|',

    // Transports & Flyers
    'Chimera|Multi-laser|r|36|4|4|6|0|1|',
    'Chimera|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Chimera|Lasgun Array|r|24|6|4|3|0|1|RF',
    'Chimera|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Chimera|Armoured Tracks|m||3|4|6|0|1|',
    'Taurox|Taurox Battle Cannon|r|48|D6|4|8|-1|2|BL',
    'Taurox|Armoured Tracks|m||3|4|6|0|1|',
    'Taurox Prime|Taurox Gatling Cannon|r|24|20|3|4|0|1|',
    'Taurox Prime|Twin Autocannon|r|48|2|3|9|-1|3|',
    'Taurox Prime|Armoured Wheels|m||3|4|6|0|1|',
    'Valkyrie|Multi-laser|r|36|4|4|6|0|1|',
    'Valkyrie|Hellstrike Missiles (x2)|r|48|2|4|10|-2|3|',

    // Battle Tanks & Artillery
    'Leman Russ Battle Tank|Battle Cannon|r|48|6|4|10|-1|3|BL',
    'Leman Russ Battle Tank|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Battle Tank|Heavy Bolters (x2 Sponsons)|r|36|6|4|5|-1|2|SH1',
    'Leman Russ Battle Tank|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Leman Russ Battle Tank|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Demolisher|Demolisher Cannon|r|24|D6+3|4|14|-3|D6|BL NB',
    'Leman Russ Demolisher|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Demolisher|Multi-meltas (x2 Sponsons)|r|18|4|4|9|-4|D6|Melta 2',
    'Leman Russ Demolisher|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Leman Russ Demolisher|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Exterminator|Exterminator Autocannon|r|48|4|4|9|-1|3|RF',
    'Leman Russ Exterminator|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Exterminator|Heavy Bolters (x2 Sponsons)|r|36|6|4|5|-1|2|SH1',
    'Leman Russ Exterminator|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Executioner|Executioner Plasma Cannon|r|36|D6+3|4|8|-3|3|BL HZ',
    'Leman Russ Executioner|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Executioner|Plasma Cannons (x2 Sponsons)|r|36|2D3|4|8|-3|2|BL HZ',
    'Leman Russ Executioner|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Vanquisher|Vanquisher Battle Cannon|r|72|1|4|18|-4|D6+6|HV',
    'Leman Russ Vanquisher|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Vanquisher|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Eradicator|Eradicator Nova Cannon|r|36|D6+3|4|8|-3|3|BL Ignores Cover',
    'Leman Russ Eradicator|Lascannon (Hull)|r|48|1|4|12|-3|D6+1|',
    'Leman Russ Eradicator|Armoured Tracks|m||3|4|6|0|1|',
    'Leman Russ Punisher|Punisher Gatling Cannon|r|24|20|4|6|0|1|DW',
    'Leman Russ Punisher|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Leman Russ Punisher|Armoured Tracks|m||3|4|6|0|1|',
    'Rogal Dorn Battle Tank|Twin Battle Cannon|r|48|D6+3|4|10|-1|3|BL',
    'Rogal Dorn Battle Tank|Castigator Gatling|r|36|12|4|6|-1|1|',
    'Rogal Dorn Battle Tank|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Rogal Dorn Battle Tank|Armoured Tracks|m||6|4|7|0|1|',
    'Hellhound|Inferno Cannon|r|18|2D6|?|6|-2|1|Torrent, Ignores Cover',
    'Hellhound|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Hellhound|Armoured Tracks|m||3|4|6|0|1|',
    'Basilisk|Earthshaker Cannon|r|240|D6+3|4|8|-2|2|BL IND',
    'Basilisk|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Basilisk|Armoured Tracks|m||3|4|6|0|1|',
    'Field Ordnance Battery|Bombast Field Gun|r|48|D6|5|7|-1|2|BL IND HV',
    'Artillery Team|Heavy Mortar|r|48|D6+3|5|8|-1|2|BL IND HV',
    'Hydra|Hydra Autocannon|r|72|4|4|9|-1|3|',
    'Hydra|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Hydra|Armoured Tracks|m||3|4|6|0|1|',
    'Manticore|Storm Eagle Rockets|r|120|D6|4|10|-2|3|BL IND',
    'Manticore|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Manticore|Armoured Tracks|m||3|4|6|0|1|',
    'Wyvern|Wyvern Quad Stormshard Mortar|r|48|2D6|4|5|0|1|BL IND Ignores Cover',
    'Wyvern|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Wyvern|Armoured Tracks|m||3|4|6|0|1|',
    'Deathstrike|Deathstrike Missile|r|240|2D6|2|16|-4|1|BL',
    'Deathstrike|Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Deathstrike|Armoured Tracks|m||3|4|6|0|1|',

    // Super-Heavies
    'Baneblade|Baneblade Cannon|r|72|3D6|4|14|-3|4|BL',
    'Baneblade|Demolisher Cannon|r|24|D6+3|4|14|-3|D6|BL',
    'Baneblade|Coaxial Autocannon|r|48|2|4|9|-1|3|',
    'Baneblade|Lascannons (x2)|r|48|2|4|12|-3|D6+1|',
    'Baneblade|Twin Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Baneblade|Twin Heavy Flamers (x2)|r|12|2D6|?|5|-1|1|Torrent, Ignores Cover',
    'Baneblade|Heavy Stubber|r|36|3|4|4|0|1|RF',
    'Baneblade|Armoured Tracks|m||6|4|8|0|1|',
    'Shadowsword|Volcano Cannon|r|96|D3+1|4|24|-5|12|BL HV DW',
    'Shadowsword|Lascannons (x2)|r|48|2|4|12|-3|D6+1|',
    'Shadowsword|Twin Heavy Bolter (Hull)|r|36|3|4|5|-1|2|SH1',
    'Shadowsword|Armoured Tracks|m||6|4|8|0|1|',
    'Stormlord|Vulcan Mega-bolter|r|48|20|4|6|-1|2|SH1',
    'Stormlord|Heavy Stubbers (x5)|r|36|15|4|4|0|1|RF',
    'Stormlord|Lascannons (x2)|r|48|2|4|12|-3|D6+1|',
    'Stormlord|Armoured Tracks|m||6|4|8|0|1|',
    'Hellhammer|Hellhammer Cannon|r|36|3D6|4|14|-3|4|BL Ignores Cover',
    'Hellhammer|Demolisher Cannon|r|24|D6+3|4|14|-3|D6|BL',
    'Hellhammer|Lascannons (x2)|r|48|2|4|12|-3|D6+1|',
    'Hellhammer|Armoured Tracks|m||6|4|8|0|1|'
  ].join('\n');

  var INVL = {
    'Lord Solar Leontus': 4,
    'Ursula Creed': 5,
    'Commissar Yarrick': 4,
    'Commissar Graves on Foot': 5,
    'Lord Marshal Dreir': 4,
    "Gaunt's Ghosts": 5,
    'Primaris Psyker': 5,
    'Ministorum Priest': 4,
    'Bullgryn Squad': 4
  };

  var AB = {
    'Lord Solar Leontus': [
      'The Lord Solar: generates +1 CP in the Command Phase. Issues 3 Orders to any Regiment, Squadron, or Titanic unit.'
    ],
    'Ursula Creed': [
      'Lord Castellan: issues 3 Orders to Regiment units. Tactical Genius: once per battle round, reduce a Stratagem CP cost by 1 within 12 Units.'
    ],
    'Commissar Yarrick': [
      'Hero of Hades Hive: issues 2 Orders to Regiment, Squadron, or Titanic units. Inspiring Hero: re-roll Battle-shock and Leadership tests within 6 Units.'
    ],
    'Commissar Graves on Foot': [
      'Icon of Discipline: attached unit can shoot and declare a Charge in a turn in which it Fell Back.'
    ],
    'Lord Marshal Dreir': [
      'Leading from the Front: issues 2 Orders to Regiment units; attached Death Riders gain Devastating Wounds on Charge.'
    ],
    'Rogal Dorn Commander': [
      'Vox-net: issues 2 Orders to Squadron units up to 12 Units away.',
      'Called Shots: re-roll 1 Hit, 1 Wound, and 1 Damage roll each time this model shoots.'
    ],
    'Tank Commander': [
      'Vox-net: issues 2 Orders to Squadron units up to 12 Units away.',
      'Death Befitting An Officer: on a 2+ when destroyed in Shooting, shoots back before removal.'
    ],
    'Cadian Castellan': [
      'Issues 2 Orders per Command Phase. Senior Officer: attached unit gains Sustained Hits 1.'
    ],
    'Cadian Shock Troops': [
      'Shock Troops: sticky objectives; keeps control of an Objective after moving off it.'
    ],
    'Death Korps of Krieg': [
      'Grim Demeanour: +1 to Hit below starting strength, +1 to Wound at Half-Strength.',
      'Death Korps Medi-pack (wargear): in your Command Phase, if below Starting Strength, return D3 destroyed models (D3+1 if the unit is 20 strong).'
    ],
    'Tempestus Scions': [
      'Deep Strike (8" Ingress). Storm Troopers: re-roll Wound rolls of 1 (all Wound rolls if target is on an Objective).'
    ],
    'Tempestus Aquilons': [
      'Precision Drop: Deep Strike (6" Ingress).'
    ],
    'Kasrkin': [
      'Warrior Elite: can issue one Order to itself for free in addition to any Orders issued to it.'
    ],
    'Ogryn Squad': [
      'Feel No Pain 6+. Point-blank Barrage: +1 AP on ranged attacks against the closest eligible target.'
    ],
    'Ogryn Bodyguard': [
      'Ogryn Bodyguard: while an Officer is in the same unit, Officer models gain Feel No Pain 4+.'
    ],
    'Death Riders': [
      'Screening Line: when an enemy ends a move within 8 Units, make a 6-Unit Normal move.'
    ],
    'Scout Sentinel': [
      'Daring Recon: marks 1 enemy; it loses the Benefit of Cover and Hit rolls of 1 against it are re-rolled.'
    ],
    'Hellhound': [
      'Flush Them Out: enemy units hit by its Inferno Cannon lose the Benefit of Cover until end of phase.'
    ],
    'Leman Russ Exterminator': [
      'Withering Hail: enemy units hit by its Exterminator Autocannon suffer +1 AP from friendly Astra Militarum attacks until end of phase.'
    ],
    'Chimera': [
      'Carries 12 Infantry. Mobile Command Vehicle: embarked Officers can issue Orders.'
    ],
    'Taurox': [
      'Carries 12 Infantry. Rapid Deployment (11th Edition Shock Disembark): embarked unit may disembark after this Transport Advances.'
    ],
    'Leman Russ Demolisher': [
      'Line-breaker: can shoot Blast weapons into Engagement Range without penalty.'
    ],
    'Rogal Dorn Battle Tank': [
      'Ablative Plating: once per battle, reduce the damage of one attack to 0.'
    ],
    'Basilisk': [
      'Earthshaker Rounds: hit Infantry targets are Shaken (-2 Move and -2 Charge next turn).'
    ],
    'Regimental Enginseer': [
      'Omnissiah\u2019s Blessing: in your Command Phase, pick 1 friendly Imperial Guard Vehicle within 3 Units. It heals D3 wounds and gets a 4+ Invulnerable Save until your next Command Phase.'
    ]
  };

  var DB = {
    'Combined Arms': 'Born Soldiers: ranged attacks by Regiment units vs Infantry/Mounted, and by Squadron units vs Monster/Vehicle, gain Lethal Hits.',
    'Hammer of the Emperor': 'Iron Tread: Vehicles have no -1 Hit penalty when shooting while In Combat, and add 6 Units to their maximum move when they Advance.',
    'Steel Hammer': 'Ceaseless Cannonade: Squadron and Titanic vehicles ignore penalties to Hit rolls and improve AP by 1 against targets within 12 Units.',
    'Grizzled Company': 'Ruthless Discipline: Officers issue +1 additional Order, and units affected by an Order re-roll Hit rolls of 1.',
    'Bridgehead Strike': 'Fire Zone Purge: Infantry re-roll Hit rolls of 1 when shooting. Tempestus Scions and Kasrkin get +1 to Hit when shooting in a turn in which they arrived by Deep Strike or Disembarked from a Transport (Scions also get +1 to Wound).',
    'Siege Regiment': 'Artillery Support: ranged attacks ignore the Benefit of Cover against targets inside Ruins or a Crater.',
    'Mechanised Assault': 'Armoured Fist: units that Disembarked from a Transport this turn add +1 to Wound rolls in Shooting.',
    'Recon Element': 'Masters of Camouflage: Regiment Infantry and Walker units gain +1 to Save (max 3+) while in Cover.'
  };

  var DET = {
    'Combined Arms': 'Born Soldiers',
    'Hammer of the Emperor': 'Iron Tread',
    'Steel Hammer': 'Ceaseless Cannonade',
    'Grizzled Company': 'Ruthless Discipline',
    'Bridgehead Strike': 'Fire Zone Purge',
    'Siege Regiment': 'Artillery Support',
    'Mechanised Assault': 'Armoured Fist',
    'Recon Element': 'Masters of Camouflage'
  };

  // TODO(11e-verify): Confirm 11e Detachment Point (DP) costs across all Astra Militarum detachments
  var DPC = {
    'Combined Arms': 1,
    'Hammer of the Emperor': 1,
    'Steel Hammer': 1,
    'Grizzled Company': 1,
    'Bridgehead Strike': 1,
    'Siege Regiment': 1,
    'Mechanised Assault': 1,
    'Recon Element': 1
  };

  var EPIC = {
    'Lord Solar Leontus': ['Cadian Shock Troops', 'Death Korps of Krieg', 'Catachan Jungle Fighters', 'Kasrkin', 'Attilan Rough Riders'],
    'Ursula Creed': ['Cadian Shock Troops', 'Kasrkin'],
    'Commissar Yarrick': ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Death Korps Grenadier Squad', 'Death Korps of Krieg', 'Kasrkin', 'Krieg Combat Engineers', 'Tempestus Scions'],
    'Commissar Graves on Foot': ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Death Korps Grenadier Squad', 'Death Korps of Krieg', 'Kasrkin', 'Krieg Combat Engineers', 'Tempestus Scions'],
    'Lord Marshal Dreir': ['Death Riders'],
    "Gaunt's Ghosts": [],
    'Sly Marbo': [],
    "'Iron Hand' Straken": ['Catachan Jungle Fighters'],
    'Cadian Castellan': ['Cadian Shock Troops', 'Kasrkin'],
    'Cadian Command Squad': ['Cadian Shock Troops'],
    'Krieg Command Squad': ['Death Korps of Krieg'],
    'Catachan Command Squad': ['Catachan Jungle Fighters'],
    'Militarum Tempestus Command Squad': ['Tempestus Scions'],
    'Commissar': ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Death Korps of Krieg', 'Kasrkin', 'Tempestus Scions'],
    'Primaris Psyker': ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Death Korps of Krieg', 'Kasrkin', 'Tempestus Scions'],
    'Ministorum Priest': ['Cadian Shock Troops', 'Catachan Jungle Fighters', 'Death Korps of Krieg', 'Kasrkin'],
    'Ogryn Bodyguard': ['Cadian Command Squad', 'Krieg Command Squad', 'Catachan Command Squad', 'Militarum Tempestus Command Squad'],
    'Nork Deddog': ['Cadian Command Squad', 'Krieg Command Squad', 'Catachan Command Squad', 'Militarum Tempestus Command Squad'],
    'Regimental Enginseer': []
  };

  var MAXM = {
    'Cadian Shock Troops': 2,
    'Death Korps of Krieg': 2,
    'Catachan Jungle Fighters': 2,
    'Tempestus Scions': 2,
    'Ogryn Squad': 2,
    'Bullgryn Squad': 2,
    'Ratlings': 2,
    'Death Riders': 2,
    'Attilan Rough Riders': 2,
    'Scout Sentinel': 2,
    'Armoured Sentinel': 2
  };

  var SZ = {
    'Tempestus Scions': [[5, 55], [10, 100]],
    'Ogryn Squad': [[3, 60], [6, 120]],
    'Bullgryn Squad': [[3, 130], [6, 260]],
    'Death Riders': [[5, 60], [10, 120]],
    'Attilan Rough Riders': [[5, 60], [10, 120]]
  };

  var ALT = {
    'Cadian Castellan': {
      sq: [
        {
          n: 'Plasma Pistol & Power Fist',
          rep: ['Laspistol', 'Chainsword'],
          w: ['Plasma Pistol|r|12|1|3|8|-3|2|PIS HZ', 'Power Fist|m||3|3|6|-2|2|']
        },
        {
          n: 'Boltgun & Power Weapon',
          rep: ['Laspistol', 'Chainsword'],
          w: ['Boltgun|r|24|1|3|4|0|1|RF', 'Power Weapon|m||4|3|4|-2|1|']
        }
      ]
    },
    'Rogal Dorn Commander': {
      sq: [
        {
          n: 'Oppressor Cannon & Coaxial Autocannon',
          rep: ['Twin Battle Cannon'],
          w: ['Oppressor Cannon|r|48|D6+3|4|12|-2|3|BL', 'Coaxial Autocannon|r|48|2|4|9|-1|3|']
        }
      ],
      md: [
        {
          g: 'Hull / Sponson Weapons',
          cap: 2,
          o: [
            { n: 'Multi-meltas (x2)', slot: 'r', w: ['Multi-meltas (x2)|r|18|4|4|9|-4|D6|Melta 2'] },
            { n: 'Heavy Bolters (x2)', slot: 'r', w: ['Heavy Bolters (x2)|r|36|6|4|5|-1|2|SH1'] },
            { n: 'Meltaguns (x2)', slot: 'r', w: ['Meltaguns (x2)|r|12|2|4|9|-4|D6|'] },
            { n: 'Heavy Stubbers (x2)', slot: 'r', w: ['Heavy Stubbers (x2)|r|36|6|4|4|0|1|RF'] }
          ]
        }
      ]
    },
    'Tank Commander': {
      sq: [
        {
          n: 'Demolisher Battle Cannon',
          rep: ['Battle Cannon'],
          w: ['Demolisher Battle Cannon|r|24|D6+3|4|14|-3|D6|BL NB']
        },
        {
          n: 'Executioner Plasma Cannon',
          rep: ['Battle Cannon'],
          w: ['Executioner Plasma Cannon|r|36|D6+3|4|8|-3|3|BL HZ']
        },
        {
          n: 'Exterminator Autocannon',
          rep: ['Battle Cannon'],
          w: ['Exterminator Autocannon|r|48|4|4|9|-1|3|RF']
        },
        {
          n: 'Vanquisher Battle Cannon',
          rep: ['Battle Cannon'],
          w: ['Vanquisher Battle Cannon|r|72|1|4|18|-4|D6+6|HV']
        }
      ]
    },
    'Cadian Shock Troops': {
      md: [
        {
          g: 'Special weapons (up to 2 per 10 models)',
          cap: 2,
          o: [
            { n: 'Plasma Gun', slot: 'r', w: ['Plasma Gun|r|24|1|4|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|4|9|-4|D6|'] },
            { n: 'Grenade Launcher', slot: 'r', w: ['Grenade Launcher|r|24|1|4|9|-2|D3|'] },
            { n: 'Flamer', slot: 'r', w: ['Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Sergeant Wargear',
          cap: 1,
          o: [
            { n: 'Sergeant Autogun', slot: 'r', w: ['Sergeant Autogun|r|24|2|4|3|0|1|RF'] }
          ]
        }
      ]
    },
    'Death Korps of Krieg': {
      md: [
        {
          g: 'Special weapons (up to 2 per 10 models)',
          cap: 2,
          o: [
            { n: 'Plasma Gun', slot: 'r', w: ['Plasma Gun|r|24|1|4|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|4|9|-4|D6|'] },
            { n: 'Grenade Launcher', slot: 'r', w: ['Grenade Launcher|r|24|1|4|9|-2|D3|'] },
            { n: 'Flamer', slot: 'r', w: ['Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Death Korps Medi-pack (+0 pts)',
          cap: 1,
          o: [
            { n: 'Death Korps Medi-pack', slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Catachan Jungle Fighters': {
      md: [
        {
          g: 'Special weapons (2 Flamers per 10 models)',
          cap: 2,
          o: [
            { n: 'Flamer', slot: 'r', w: ['Flamer|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        }
      ]
    },
    'Tempestus Scions': {
      md: [
        {
          g: 'Special weapons (up to 2 per 5 models)',
          cap: 2,
          o: [
            { n: 'Hot-shot Volley Gun', slot: 'r', w: ['Hot-shot Volley Gun|r|24|2|3|4|-1|1|RF'] },
            { n: 'Plasma Gun', slot: 'r', w: ['Plasma Gun|r|24|1|3|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|'] }
          ]
        }
      ]
    },
    'Kasrkin': {
      md: [
        {
          g: 'Special weapons (up to 4)',
          cap: 4,
          o: [
            { n: 'Plasma Gun', slot: 'r', w: ['Plasma Gun|r|24|1|3|8|-3|2|RF HZ'] },
            { n: 'Meltagun', slot: 'r', w: ['Meltagun|r|12|1|3|9|-4|D6|'] },
            { n: 'Hot-shot Volley Gun', slot: 'r', w: ['Hot-shot Volley Gun|r|24|2|3|4|-1|1|RF'] },
            { n: 'Hot-shot Marksman Rifle', slot: 'r', w: ['Hot-shot Marksman Rifle|r|36|1|2|4|-2|3|HV PREC'] }
          ]
        }
      ]
    },
    'Heavy Weapons Squad': {
      md: [
        {
          g: 'Heavy weapons (default Lascannon)',
          cap: 3,
          o: [
            { n: 'Autocannon', slot: 'r', w: ['Autocannon|r|48|2|4|9|-1|3|HV'] },
            { n: 'Mortar', slot: 'r', w: ['Mortar|r|48|D6|4|5|0|1|BL IND HV'] },
            { n: 'Heavy Bolter', slot: 'r', w: ['Heavy Bolter|r|36|3|4|5|-1|2|HV SH1'] },
            { n: 'Missile Launcher', slot: 'r', w: ['Missile Launcher|r|48|1|4|9|-2|D6|HV'] }
          ]
        }
      ]
    },
    'Bullgryn Squad': {
      sq: [
        {
          n: 'Grenadier Gauntlets & Slabshields (+1 W, no invuln)',
          rep: ['Bullgryn Maul'],
          dW: 1,
          ninv: true,
          w: ['Grenadier Gauntlet|r|18|D6|4|4|0|1|BL', 'Close Combat Weapon|m||3|4|5|0|1|']
        },
        {
          n: 'Bullgryn Mauls & Slabshields (+1 W, no invuln)',
          rep: [],
          dW: 1,
          ninv: true,
          w: []
        }
      ]
    },
    'Ogryn Bodyguard': {
      sq: [
        {
          n: 'Bullgryn Maul & Brute Shield (4+ Invuln)',
          rep: ['Ripper Gun', 'Huge Knife'],
          w: ['Bullgryn Maul|m||4|3|7|-1|2|']
        },
        {
          n: 'Grenadier Gauntlet & Slabshield (W7)',
          rep: ['Ripper Gun', 'Huge Knife'],
          dW: 1,
          w: ['Grenadier Gauntlet|r|18|D6|4|4|0|1|BL', 'Close Combat Weapon|m||3|4|5|0|1|']
        }
      ]
    },
    'Scout Sentinel': {
      sq: [
        {
          n: 'Lascannon',
          rep: ['Militarum Multi-laser'],
          w: ['Lascannon|r|48|1|4|12|-3|D6+1|']
        },
        {
          n: 'Autocannon',
          rep: ['Militarum Multi-laser'],
          w: ['Autocannon|r|48|2|4|9|-1|3|']
        },
        {
          n: 'Plasma Cannon',
          rep: ['Militarum Multi-laser'],
          w: ['Plasma Cannon|r|36|D3|4|8|-3|2|BL HZ']
        }
      ]
    },
    'Armoured Sentinel': {
      sq: [
        {
          n: 'Plasma Cannon',
          rep: ['Lascannon'],
          w: ['Plasma Cannon|r|36|D3|4|8|-3|2|BL HZ']
        },
        {
          n: 'Autocannon',
          rep: ['Lascannon'],
          w: ['Autocannon|r|48|2|4|9|-1|3|']
        }
      ]
    },
    'Chimera': {
      sq: [
        {
          n: 'Heavy Bolter (Turret)',
          rep: ['Multi-laser'],
          w: ['Heavy Bolter|r|36|3|4|5|-1|2|SH1']
        },
        {
          n: 'Heavy Flamer (Turret)',
          rep: ['Multi-laser'],
          w: ['Heavy Flamer|r|12|D6|?|5|-1|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Leman Russ Battle Tank': {
      md: [
        {
          g: 'Sponson Weapons',
          cap: 1,
          o: [
            { n: 'Multi-meltas (x2 Sponsons)', slot: 'r', w: ['Multi-meltas (x2)|r|18|4|4|9|-4|D6|Melta 2'] },
            { n: 'Plasma Cannons (x2 Sponsons)', slot: 'r', w: ['Plasma Cannons (x2)|r|36|2D3|4|8|-3|2|BL HZ'] }
          ]
        }
      ]
    },
    'Rogal Dorn Battle Tank': {
      sq: [
        {
          n: 'Oppressor Cannon & Coaxial Autocannon',
          rep: ['Twin Battle Cannon'],
          w: ['Oppressor Cannon|r|48|D6+3|4|12|-2|3|BL', 'Coaxial Autocannon|r|48|2|4|9|-1|3|']
        },
        {
          n: 'Pulveriser Cannon (replaces Castigator Gatling)',
          rep: ['Castigator Gatling'],
          w: ['Pulveriser Cannon|r|24|D6|4|9|-3|3|BL']
        }
      ],
      md: [
        {
          g: 'Sponson & Hull Weapons',
          cap: 2,
          o: [
            { n: 'Multi-meltas (x2 Sponsons)', slot: 'r', w: ['Multi-meltas (x2)|r|18|4|4|9|-4|D6|Melta 2'] },
            { n: 'Heavy Bolters (x2 Sponsons)', slot: 'r', w: ['Heavy Bolters (x2)|r|36|6|4|5|-1|2|SH1'] },
            { n: 'Meltaguns (x2 Hull)', slot: 'r', w: ['Meltaguns (x2)|r|12|2|4|9|-4|D6|'] },
            { n: 'Heavy Stubbers (x2 Hull)', slot: 'r', w: ['Heavy Stubbers (x2)|r|36|6|4|4|0|1|RF'] }
          ]
        }
      ]
    },
    'Hellhound': {
      sq: [
        {
          n: 'Chem Cannon',
          rep: ['Inferno Cannon'],
          w: ['Chem Cannon|r|12|D6+1|?|2|-2|2|Torrent, AT2']
        },
        {
          n: 'Melta Cannon',
          rep: ['Inferno Cannon'],
          w: ['Melta Cannon|r|18|D3|4|9|-4|D6|BL Melta 4']
        }
      ]
    }
  };

  var CAP = {
    'Chimera': 12,
    'Taurox': 12,
    'Taurox Prime': 12,
    'Valkyrie': 12,
    'Stormlord': 40
  };

  var FDECK = {
    'Chimera': 2,
    'Stormlord': 24
  };

  // Rectangular hull footprints only (round-base Walkers Scout/Armoured Sentinel stay circular)
  var V_DIM = {
    'Chimera': { l: 4.5, w: 3 },
    'Taurox': { l: 4.5, w: 2.7 },
    'Taurox Prime': { l: 4.5, w: 2.7 },
    'Leman Russ Battle Tank': { l: 4.5, w: 3 },
    'Leman Russ Demolisher': { l: 4.5, w: 3 },
    'Leman Russ Exterminator': { l: 4.5, w: 3 },
    'Leman Russ Executioner': { l: 4.5, w: 3 },
    'Leman Russ Vanquisher': { l: 4.5, w: 3 },
    'Leman Russ Eradicator': { l: 4.5, w: 3 },
    'Leman Russ Punisher': { l: 4.5, w: 3 },
    'Tank Commander': { l: 4.5, w: 3 },
    'Hellhound': { l: 4.5, w: 3 },
    'Hydra': { l: 4.5, w: 3 },
    'Manticore': { l: 4.5, w: 3 },
    'Wyvern': { l: 4.5, w: 3 },
    'Deathstrike': { l: 4.5, w: 3 },
    'Basilisk': { l: 5.5, w: 3 },
    'Rogal Dorn Battle Tank': { l: 5.5, w: 3.5 },
    'Rogal Dorn Commander': { l: 5.5, w: 3.5 },
    'Valkyrie': { l: 7.5, w: 6.5 },
    'Baneblade': { l: 9.5, w: 5.5 },
    'Shadowsword': { l: 9.5, w: 5.5 },
    'Stormlord': { l: 9.5, w: 5.5 },
    'Hellhammer': { l: 9.5, w: 5.5 }
  };

  var ORDERS = {
    ta: 'Take Aim! (+1 to Hit, ranged)',
    mm: 'Move! Move! Move! (+2 M)',
    fb: 'Fix Bayonets! (+1 to Hit, melee)',
    fr: 'First Rank, Fire! (+1 A, Rapid Fire)',
    tc: 'Take Cover! (+1 Sv, max 3+)',
    dh: 'Duty and Honour! (+1 Ld, +1 OC)'
  };

  var ARMYRULE = {
    t: 'Voice of Command',
    d: 'In your Command Phase, friendly Officer models (and Kasrkin) issue Orders to friendly units within 6 Units (12 Units for Tank/Rogal Dorn Commanders with Vox-net). Battle-shocked units cannot receive Orders, and a unit can hold one Order at a time.',
    l: [
      ['Take Aim!', '+1 to Hit rolls for ranged attacks.'],
      ['Move! Move! Move!', '+2 Units to Move.'],
      ['Fix Bayonets!', '+1 to Hit rolls for melee attacks.'],
      ['First Rank, Fire! Second Rank, Fire!', '+1 Attack to ranged weapons with Rapid Fire.'],
      ['Take Cover!', '+1 to Save rolls (cannot improve Save better than 3+).'],
      ['Duty and Honour!', '+1 to Leadership and Objective Control characteristics.']
    ]
  };

  var DEEP_STRIKE = ['Tempestus Scions', 'Tempestus Aquilons'];

  var INFILTRATORS = ["Gaunt's Ghosts", 'Sly Marbo', 'Ratlings'];

  var SCOUTS = {
    'Scout Sentinel': 9,
    'Kasrkin': 6,
    'Catachan Jungle Fighters': 6,
    'Krieg Combat Engineers': 6
  };

  var FNP = {
    'Ogryn Squad': 6
  };

  var ROLES = {
    screen: [
      'Cadian Shock Troops',
      'Death Korps of Krieg',
      'Catachan Jungle Fighters',
      'Scout Sentinel',
      'Death Riders',
      'Ratlings',
      'Aegis Defence Line'
    ],
    artillery: [
      'Basilisk',
      'Heavy Weapons Squad',
      'Krieg Heavy Weapons Squad',
      'Catachan Heavy Weapons Squad',
      'Field Ordnance Battery',
      'Artillery Team',
      'Manticore',
      'Wyvern',
      'Deathstrike'
    ],
    gunline: [
      'Ursula Creed',
      'Cadian Castellan',
      'Cadian Command Squad',
      'Krieg Command Squad',
      'Catachan Command Squad',
      'Militarum Tempestus Command Squad',
      'Commissar',
      'Primaris Psyker',
      'Regimental Enginseer',
      'Death Korps Grenadier Squad',
      'Tempestus Scions',
      'Tempestus Aquilons',
      'Kasrkin',
      'Armoured Sentinel',
      'Tank Commander',
      'Rogal Dorn Commander',
      'Leman Russ Battle Tank',
      'Leman Russ Demolisher',
      'Leman Russ Exterminator',
      'Leman Russ Executioner',
      'Leman Russ Vanquisher',
      'Leman Russ Eradicator',
      'Leman Russ Punisher',
      'Rogal Dorn Battle Tank',
      'Hellhound',
      'Hydra',
      'Baneblade',
      'Shadowsword',
      'Stormlord',
      'Hellhammer'
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Lord Solar Leontus': 'hybrid',
    'Ursula Creed': 'gunline',
    'Commissar Yarrick': 'hybrid',
    'Commissar Graves on Foot': 'hybrid',
    'Lord Marshal Dreir': 'melee',
    "Gaunt's Ghosts": 'hybrid',
    'Sly Marbo': 'hybrid',
    "'Iron Hand' Straken": 'melee',
    'Nork Deddog': 'melee',
    'Rogal Dorn Commander': 'gunline',
    'Tank Commander': 'gunline',
    'Cadian Castellan': 'gunline',
    'Cadian Command Squad': 'gunline',
    'Krieg Command Squad': 'gunline',
    'Catachan Command Squad': 'gunline',
    'Militarum Tempestus Command Squad': 'gunline',
    'Commissar': 'gunline',
    'Primaris Psyker': 'gunline',
    'Ministorum Priest': 'melee',
    'Regimental Enginseer': 'gunline',
    'Ogryn Bodyguard': 'melee',
    'Cadian Shock Troops': 'screen',
    'Death Korps of Krieg': 'screen',
    'Catachan Jungle Fighters': 'screen',
    'Death Korps Grenadier Squad': 'gunline',
    'Krieg Combat Engineers': 'hybrid',
    'Tempestus Scions': 'gunline',
    'Tempestus Aquilons': 'gunline',
    'Kasrkin': 'gunline',
    'Heavy Weapons Squad': 'artillery',
    'Krieg Heavy Weapons Squad': 'artillery',
    'Catachan Heavy Weapons Squad': 'artillery',
    'Ogryn Squad': 'hybrid',
    'Bullgryn Squad': 'melee',
    'Ratlings': 'screen',
    'Death Riders': 'screen',
    'Attilan Rough Riders': 'melee',
    'Scout Sentinel': 'screen',
    'Armoured Sentinel': 'gunline',
    'Chimera': 'transport',
    'Taurox': 'transport',
    'Taurox Prime': 'transport',
    'Valkyrie': 'aircraft',
    'Leman Russ Battle Tank': 'gunline',
    'Leman Russ Demolisher': 'gunline',
    'Leman Russ Exterminator': 'gunline',
    'Leman Russ Executioner': 'gunline',
    'Leman Russ Vanquisher': 'gunline',
    'Leman Russ Eradicator': 'gunline',
    'Leman Russ Punisher': 'gunline',
    'Rogal Dorn Battle Tank': 'gunline',
    'Hellhound': 'gunline',
    'Basilisk': 'artillery',
    'Field Ordnance Battery': 'artillery',
    'Artillery Team': 'artillery',
    'Hydra': 'gunline',
    'Manticore': 'artillery',
    'Wyvern': 'artillery',
    'Deathstrike': 'artillery',
    'Baneblade': 'gunline',
    'Shadowsword': 'gunline',
    'Stormlord': 'transport',
    'Hellhammer': 'gunline',
    'Aegis Defence Line': 'screen'
  };

  /* ---- Helpers ---- */

  function isIgArmy(army) {
    return !!(army && army.f === 'ig');
  }

  function hasDet(armSide, detName) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function igRadius(kw, nm) {
    if (nm === 'Scout Sentinel' || nm === 'Armoured Sentinel') return 1.55;
    if (/Titanic|Aircraft/.test(kw || '')) return 3;
    if (/Walker|Transport|Vehicle|Fortification/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
    return 0.7;
  }

  function hasOrder(u, code) {
    return !!(u && !u.bs && Array.isArray(u.ords) && u.ords.some(function (o) { return o.k === code; }));
  }

  function hasAnyOrder(u) {
    return !!(u && !u.bs && Array.isArray(u.ords) && u.ords.length > 0);
  }

  function isHalfStrength(u) {
    if (!u) return false;
    if (u.n > 1) return (u.models || []).length * 2 <= u.n;
    var m0 = (u.models || [])[0];
    if (!m0 || m0.w == null) return false;
    var wMatch = /W(\d+)/.exec(u.stats || '');
    var mx = m0.mx != null ? m0.mx : (wMatch ? +wMatch[1] : 1);
    return m0.w * 2 <= mx;
  }

  function arrivedThisTurn(u) {
    return !!(u && (u.arrivedThisTurn || u.dis || (u.mv && /Deep Strike|Ingress|Disembark/i.test(u.mv.type || ''))));
  }

  function orderLimitOf(u, armSide) {
    var n = (u && (u.ldr || u.name)) || '';
    var base = 1;
    if (n === 'Lord Solar Leontus' || n === 'Ursula Creed') base = 3;
    else if (n === 'Cadian Castellan' || n === 'Commissar Yarrick' || n === 'Lord Marshal Dreir' || n === 'Tank Commander' || n === 'Rogal Dorn Commander') base = 2;
    if (hasDet(armSide, 'Grizzled Company') && /Officer/.test((u && u.kw) || '')) {
      base += 1;
    }
    return base;
  }

  function validOrderTargets(officer, allUnits, distFn) {
    var ld = (officer && (officer.ldr || officer.name)) || '';
    var isSelfKasrkin = officer && officer.name === 'Kasrkin' && !officer.ldr;
    var maxRange = (ld === 'Tank Commander' || ld === 'Rogal Dorn Commander') ? 12 : 6;
    var okUnit = function (x) {
      if (isSelfKasrkin) return x.id === officer.id;
      if (ld === 'Lord Solar Leontus' || ld === 'Commissar Yarrick') return true;
      if (ld === 'Tank Commander' || ld === 'Rogal Dorn Commander') return /Squadron/.test(x.kw || '');
      if (ld === 'Ursula Creed' || ld === 'Cadian Castellan' || ld === 'Lord Marshal Dreir') return /Regiment/.test(x.kw || '');
      return /Regiment|Squadron/.test(x.kw || '');
    };
    return (allUnits || []).filter(function (x) {
      if (x.p !== officer.p || x.status !== 'placed' || x.bs || !okUnit(x)) return false;
      if (typeof distFn === 'function') return distFn(officer, x) <= maxRange + 1e-9;
      return true;
    });
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    orders: ORDERS,
    orderLimitOf: orderLimitOf,
    validOrderTargets: validOrderTargets,

    onCommandPhaseCp: function (p, ctx) {
      var hasSolar = (ctx && ctx.units || []).some(function (z) {
        return z.p === p && z.status === 'placed' && (z.models || []).some(function (m) {
          return m.n === 'Lord Solar Leontus';
        });
      });
      return hasSolar ? 1 : 0;
    },

    onFnp: function (u) {
      return hooks.onFnpMod(u, false);
    },

    onFnpMod: function (u) {
      if (!u) return null;
      if (u.name === 'Ogryn Squad') return 6;
      return null;
    },

    onFightsFirst: function () {
      return false;
    },

    // Duty and Honour!: +1 Leadership (improves Ld target by -1) and +1 OC
    onTargetLdMod: function (u) {
      return hasOrder(u, 'dh') ? -1 : 0;
    },

    onTargetOcMod: function (u, oc) {
      if (!u || oc <= 0) return oc;
      return hasOrder(u, 'dh') ? oc + 1 : oc;
    },

    onMoveMod: function (u, ctx) {
      if (!u) return {};
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var isVehicle = /Vehicle/.test(u.kw || '');
      var hammer = isIgArmy(armU) && hasDet(armU, 'Hammer of the Emperor');
      return {
        moveBonus: hasOrder(u, 'mm') ? 2 : 0,
        ignoreEngagedVehicleHitPenalty: hammer && isVehicle
      };
    },

    onAdvanceMod: function (u, ctx) {
      if (!u) return 0;
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      if (isIgArmy(armU) && hasDet(armU, 'Hammer of the Emperor') && /Vehicle/.test(u.kw || '')) {
        return 6;
      }
      return 0;
    },

    onChargeMod: function () {
      return 0;
    },

    canShootAfterFallBack: function (u) {
      return !!(u && (u.name === 'Commissar Graves on Foot' || u.ldr === 'Commissar Graves on Foot'));
    },

    canChargeAfterFallBack: function (u) {
      return !!(u && (u.name === 'Commissar Graves on Foot' || u.ldr === 'Commissar Graves on Foot'));
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      return /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '');
    },

    canShockDisembark: function (transport) {
      return !!(transport && transport.name === 'Taurox');
    },

    onStickyObjective: function (u, ctx) {
      var A = ctx && ctx.arm && ctx.arm[u.p];
      if (isIgArmy(A) && u.name === 'Cadian Shock Troops' && !u.bs) {
        return 'Cadian Shock Troops (Shock Troops)';
      }
      return '';
    },

    onPostCharge: function () {
      return null;
    },

    // Ursula Creed: Tactical Genius (-1 CP once per battle round within 12")
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx || !Array.isArray(ctx.units)) return baseCost;
      var armU = ctx.arm && ctx.arm[u.p];
      if (!isIgArmy(armU)) return baseCost;
      var round = ctx.round || 1;
      var hasCreed = ctx.units.some(function (z) {
        if (z.p !== u.p || z.status !== 'placed') return false;
        if (z.name !== 'Ursula Creed' && z.ldr !== 'Ursula Creed') return false;
        if (z.creedRound === round) return false;
        if (typeof ctx.edU === 'function') return ctx.edU(z, u) <= 12 + 1e-9;
        if (typeof ctx.ed === 'function') {
          return (z.models || []).some(function (m) {
            return m.placed !== false && (u.models || []).some(function (o) {
              return o.placed !== false && ctx.ed(m, o) <= 12 + 1e-9;
            });
          });
        }
        return false;
      });
      return hasCreed ? Math.max(0, baseCost - 1) : baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var armT = ctx && ctx.arm && ctx.arm[t.p];
      var uIg = isIgArmy(armU);
      var tIg = isIgArmy(armT);
      if (!uIg && !tIg && !t.mkd && t.withered == null) return R;

      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo != null ? ctx.tNo : 0);
      var ed = ctx && ctx.ed;
      var units = (ctx && ctx.units) || [];
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var wm = R.wm || 0;
      var r1 = !!R.r1;
      var wr1 = !!R.wr1;
      var wra = !!R.wra;
      var lh = !!R.lh;
      var dw = !!R.dw;
      var sh1 = R.sh || 0;
      var ap = R.ap || 0;
      var cv = R.cv || 0;
      var ignoresCover = !!R.ignoresCover;
      var sg = !!R.sg;
      var mk2 = !!R.mk2;
      var sv = R.sv;
      var inv = R.inv != null ? R.inv : 9;
      var gh = !!R.gh;
      var gw = !!R.gw;
      var fz = Array.isArray(R.fz) ? R.fz.slice() : [];
      var models = R.models;

      var dmin = Infinity;
      if (typeof ed === 'function') {
        (u.models || []).forEach(function (m) {
          if (m.placed === false) return;
          (t.models || []).forEach(function (o) {
            if (o.placed === false) return;
            var d = ed(m, o);
            if (d < dmin) dmin = d;
          });
        });
      } else if (ctx && ctx.dist != null) {
        dmin = ctx.dist;
      }

      // Voice of Command Orders (when not Battle-shocked)
      if (sh && hasOrder(u, 'ta')) {
        hm += 1;
        ch.push(['ok', 'Take Aim!: +1 to Hit rolls for ranged attacks.']);
      }
      if (me && hasOrder(u, 'fb')) {
        hm += 1;
        ch.push(['ok', 'Fix Bayonets!: +1 to Hit rolls for melee attacks.']);
      }
      if (sh && hasOrder(u, 'fr') && /\bRF\b/.test(w.kw || '') && Array.isArray(models)) {
        models = models.map(function (entry) {
          return Object.assign({}, entry, { b: (entry.b || 0) + 1 });
        });
        ch.push(['ok', 'First Rank, Fire! Second Rank, Fire!: +1 Attack to Rapid Fire weapons.']);
      }

      // Attacker rules when attacker is Imperial Guard
      if (uIg) {
        if (u.ldr === 'Cadian Castellan') {
          sh1 = Math.max(sh1, 1);
          ch.push(['ok', 'Senior Officer (Cadian Castellan): attacks gain Sustained Hits 1.']);
        }

        if (me && u.ldr === 'Lord Marshal Dreir' && u.chg) {
          dw = true;
          cw.push(['ok', 'Leading from the Front (Lord Marshal Dreir): Devastating Wounds on Charge.']);
        }

        // Death Korps of Krieg: Grim Demeanour
        if (u.name === 'Death Korps of Krieg') {
          if ((u.models || []).length < u.n) {
            hm += 1;
            gh = true;
            ch.push(['ok', 'Grim Demeanour: +1 to Hit rolls (below starting strength).']);
          }
          if (isHalfStrength(u)) {
            wm += 1;
            gw = true;
            cw.push(['ok', 'Grim Demeanour: +1 to Wound rolls (at Half-Strength).']);
          }
        }

        // Tempestus Scions: Storm Troopers
        if (sh && u.name === 'Tempestus Scions') {
          wr1 = true;
          var onObj = typeof ctx.targetOnObjective === 'function'
            ? ctx.targetOnObjective(t)
            : !!ctx.onObj;
          if (onObj) {
            wra = true;
            cw.push(['ok', 'Storm Troopers (Tempestus Scions): target on an Objective, re-roll ALL Wound rolls.']);
          } else {
            cw.push(['ok', 'Storm Troopers (Tempestus Scions): re-roll Wound rolls of 1.']);
          }
        }

        // Ogryn Squad: Point-blank Barrage (+1 AP against closest eligible target)
        if (sh && u.name === 'Ogryn Squad') {
          var isClosest = !!(ctx && ctx.isClosestTarget);
          if (!isClosest && typeof ed === 'function' && dmin < Infinity) {
            isClosest = !units.some(function (other) {
              if (other.p === u.p || other.id === t.id || other.status !== 'placed' || !(other.models || []).length) return false;
              var od = Infinity;
              (u.models || []).forEach(function (m) {
                if (m.placed === false) return;
                other.models.forEach(function (om) {
                  if (om.placed === false) return;
                  var cur = ed(m, om);
                  if (cur < od) od = cur;
                });
              });
              return od < dmin - 0.05;
            });
          }
          if (isClosest) {
            ap += 1;
            cs.push(['ok', 'Point-blank Barrage (Ogryn Squad): +1 AP against closest eligible target.']);
          }
        }

        // Combined Arms (Born Soldiers)
        if (sh && hasDet(armU, 'Combined Arms')) {
          var regVsInf = /Regiment/.test(u.kw || '') && /Infantry|Mounted/.test(t.kw || '');
          var sqdVsVeh = /Squadron/.test(u.kw || '') && /Vehicle|Monster|Titanic/.test(t.kw || '');
          if (regVsInf || sqdVsVeh) {
            lh = true;
            ch.push(['ok', 'Born Soldiers (Combined Arms): ranged attacks gain Lethal Hits.']);
          }
        }

        // Grizzled Company (Ruthless Discipline)
        if (hasDet(armU, 'Grizzled Company') && hasAnyOrder(u)) {
          r1 = true;
          ch.push(['ok', 'Ruthless Discipline (Grizzled Company): re-roll Hit rolls of 1 while affected by an Order.']);
        }

        // Steel Hammer (Ceaseless Cannonade): ignore negative Hit penalties + +1 AP within 12"
        if (sh && hasDet(armU, 'Steel Hammer') && /Squadron|Titanic/.test(u.kw || '')) {
          if (hm < 0) {
            hm = 0;
            ch.push(['ok', 'Ceaseless Cannonade (Steel Hammer): ignores negative Hit roll penalties.']);
          }
          if (dmin <= 12 + 1e-9) {
            ap += 1;
            cs.push(['ok', 'Ceaseless Cannonade (Steel Hammer): +1 AP within 12 Units.']);
          }
        }

        // Mechanised Assault (Armoured Fist)
        if (sh && hasDet(armU, 'Mechanised Assault') && u.dis) {
          wm += 1;
          cw.push(['ok', 'Armoured Fist (Mechanised Assault): +1 to Wound after Disembarking this turn.']);
        }

        // Bridgehead Strike (Fire Zone Purge)
        if (sh && hasDet(armU, 'Bridgehead Strike')) {
          if (/Infantry/.test(u.kw || '')) {
            r1 = true;
            fz.push('Infantry re-roll Hit rolls of 1');
          }
          if (/^(Tempestus Scions|Tempestus Aquilons|Kasrkin)$/.test(u.name) && arrivedThisTurn(u)) {
            hm += 1;
            if (u.name === 'Tempestus Scions') {
              wm += 1;
              fz.push('+1 to Hit and +1 to Wound (arrived by Deep Strike or Disembarked this turn)');
            } else {
              fz.push('+1 to Hit (arrived by Deep Strike or Disembarked this turn)');
            }
          }
        }

        // Siege Regiment (Artillery Support): 11e Ignores Cover (no hm += cv)
        if (sh && hasDet(armU, 'Siege Regiment')) {
          var targetInCoverTerrain = typeof ctx.targetInRuinOrCrater === 'function'
            ? ctx.targetInRuinOrCrater(t)
            : !!ctx.inRuinOrCrater;
          if (targetInCoverTerrain) {
            sg = true;
            ignoresCover = true;
            if (cv) {
              cv = 0;
              ch.push(['ok', 'Artillery Support (Siege Regiment): ignores Benefit of Cover in Ruins/Craters.']);
            }
          }
        }
      }

      // Scout Sentinel Daring Recon & Exterminator Withering Hail marks on target (no hm += cv)
      if (sh && t.mkd) {
        r1 = true;
        mk2 = true;
        ignoresCover = true;
        cv = 0;
        ch.push(['ok', 'Daring Recon: target loses Benefit of Cover and Hit rolls of 1 are re-rolled.']);
      }
      if (t.withered != null && tNo <= t.withered) {
        ap += 1;
        cs.push(['ok', 'Withering Hail (Leman Russ Exterminator): +1 AP against this target.']);
      }

      // Defender rules when target is Imperial Guard
      if (tIg) {
        if (hasOrder(t, 'tc') && sv != null && sv > 3) {
          sv = Math.max(3, sv - 1);
          cs.push(['ok', 'Take Cover!: +1 to Save rolls (max 3+).']);
        }
        var targetHasCover = !!(t.inCover || R.cv || (typeof ctx.targetInRuinOrCrater === 'function' && ctx.targetInRuinOrCrater(t)));
        if (hasDet(armT, 'Recon Element') && /Regiment/.test(t.kw || '') && /Infantry|Walker/.test(t.kw || '') && targetHasCover && sv != null && sv > 3) {
          sv = Math.max(3, sv - 1);
          cs.push(['ok', 'Masters of Camouflage (Recon Element): +1 to Save in Cover (max 3+).']);
        }
        if (t.engInv != null && tNo <= t.engInv + 1 && inv > 4) {
          inv = 4;
          cs.push(['ok', 'Omnissiah\u2019s Blessing (Regimental Enginseer): 4+ Invulnerable Save.']);
        }
      }

      var sn = sv != null ? Math.min(sv + ap, inv) : R.sn;
      var snG = R.mk ? R.snG : sn;

      return Object.assign({}, R, {
        models: models,
        hm: hm,
        wm: wm,
        r1: r1,
        wr1: wr1,
        wra: wra,
        lh: lh,
        dw: dw,
        sh: sh1,
        ap: ap,
        cv: cv,
        ignoresCover: ignoresCover,
        sg: sg,
        mk2: mk2,
        sv: sv,
        inv: inv,
        sn: sn,
        snG: snG,
        gh: gh,
        gw: gw,
        fz: fz,
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('ig', {
    name: 'Imperial Guard',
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
    rad: igRadius,
    radiusFn: igRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    fnpMW: {},
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- AI Playstyle Profiles (Aligned with general.js Schema) ---- */

  var combinedArmsProfile = {
    label: 'Combined Arms Battlegroup (Infantry Screen & Tank Firepower)',
    preferredDetachments: ['Combined Arms', 'Grizzled Company', 'Siege Regiment'],
    roleWeights: {
      gunline: 1.35,
      screen: 1.25,
      artillery: 1.25,
      transport: 1.15,
      hybrid: 1.1,
      melee: 0.95,
      aircraft: 0.9
    },
    advanceBias: 0.85,
    stageInCover: 1.25,
    objectiveBias: 1.2,
    deploy: {
      forwardUnits: [
        'Bullgryn Squad',
        'Ogryn Squad',
        'Chimera',
        'Taurox',
        'Leman Russ Demolisher',
        'Rogal Dorn Battle Tank',
        'Hellhound'
      ],
      backlineUnits: [
        'Basilisk',
        'Artillery Team',
        'Field Ordnance Battery',
        'Heavy Weapons Squad',
        'Leman Russ Battle Tank',
        'Leman Russ Exterminator',
        'Tank Commander',
        'Rogal Dorn Commander',
        'Baneblade',
        'Regimental Enginseer'
      ],
      screenUnits: [
        'Cadian Shock Troops',
        'Death Korps of Krieg',
        'Catachan Jungle Fighters',
        'Scout Sentinel',
        'Death Riders'
      ],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Kasrkin', 'Heavy Weapons Squad'],
      transportPairs: {
        'Chimera': ['Cadian Shock Troops', 'Death Korps of Krieg', 'Kasrkin', 'Cadian Castellan'],
        'Taurox': ['Catachan Jungle Fighters', 'Kasrkin', 'Krieg Combat Engineers']
      }
    },
    command: {
      defaultRangedOrder: 'ta',
      defaultMeleeOrder: 'fb',
      meleeOrderEnemyDist: 8,
      prioritizeEnginseerOnHeavyTanks: true,
      prioritizeKriegMediPack: true
    },
    movement: {
      kiteArtilleryBelowDist: 12,
      kiteGunlineBelowDist: 10,
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 11,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      useDaringReconFirst: true,
      focusObjectivesMultiplier: 3.0,
      targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 8,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders', 'Lord Solar Leontus']
    }
  };

  WH.registerAI('ig', 'combined-arms', combinedArmsProfile);
  WH.registerAI('ig', 'default', combinedArmsProfile);

  WH.registerAI('ig', 'armoured-spearhead', {
    label: 'Hammer of the Emperor & Steel Hammer (Armoured Spearhead)',
    preferredDetachments: ['Hammer of the Emperor', 'Steel Hammer', 'Combined Arms'],
    roleWeights: {
      gunline: 1.5,
      transport: 1.3,
      screen: 1.1,
      artillery: 1.0,
      hybrid: 1.15,
      melee: 0.85,
      aircraft: 0.9
    },
    advanceBias: 1.1,
    stageInCover: 1.0,
    objectiveBias: 1.05,
    deploy: {
      forwardUnits: [
        'Leman Russ Demolisher',
        'Rogal Dorn Battle Tank',
        'Rogal Dorn Commander',
        'Hellhound',
        'Baneblade',
        'Chimera',
        'Tank Commander',
        'Regimental Enginseer'
      ],
      backlineUnits: [
        'Leman Russ Battle Tank',
        'Leman Russ Exterminator',
        'Leman Russ Vanquisher',
        'Basilisk',
        'Heavy Weapons Squad'
      ],
      screenUnits: ['Scout Sentinel', 'Armoured Sentinel', 'Cadian Shock Troops', 'Death Korps of Krieg'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Heavy Weapons Squad'],
      transportPairs: {
        'Chimera': ['Kasrkin', 'Cadian Shock Troops', 'Death Korps of Krieg'],
        'Taurox': ['Catachan Jungle Fighters', 'Krieg Combat Engineers']
      }
    },
    command: {
      defaultRangedOrder: 'ta',
      tankOrderTargets: [
        'Rogal Dorn Battle Tank',
        'Leman Russ Demolisher',
        'Leman Russ Exterminator',
        'Leman Russ Battle Tank',
        'Baneblade'
      ],
      prioritizeEnginseerOnHeavyTanks: true
    },
    movement: {
      advanceVehiclesToMidboard: true,
      escortTanksWithEnginseerWithin: 3,
      kiteArtilleryBelowDist: 12,
      kiteGunlineBelowDist: 8,
      disembarkEnemyDist: 11,
      stageInRuinsAboveDist: 11,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      useDaringReconFirst: true,
      focusObjectivesMultiplier: 2.8,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite']
    },
    charge: {
      maxChargeDist: 7,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Bullgryn Squad']
    }
  });

  WH.registerAI('ig', 'bridgehead-drop', {
    label: 'Bridgehead & Siege Strike (Scion Drop & Indirect Barrage)',
    preferredDetachments: ['Bridgehead Strike', 'Siege Regiment', 'Mechanised Assault', 'Recon Element'],
    roleWeights: {
      gunline: 1.4,
      artillery: 1.45,
      screen: 1.25,
      transport: 1.25,
      hybrid: 1.1,
      melee: 0.8,
      aircraft: 1.0
    },
    advanceBias: 0.8,
    stageInCover: 1.3,
    objectiveBias: 1.25,
    deploy: {
      forwardUnits: ['Chimera', 'Taurox', 'Taurox Prime', 'Kasrkin', 'Cadian Castellan', 'Bullgryn Squad'],
      backlineUnits: [
        'Basilisk',
        'Artillery Team',
        'Field Ordnance Battery',
        'Manticore',
        'Heavy Weapons Squad',
        'Leman Russ Battle Tank',
        'Tank Commander'
      ],
      screenUnits: ['Scout Sentinel', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Ratlings'],
      reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
      preferRuinsFor: ['Kasrkin', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Ratlings'],
      transportPairs: {
        'Chimera': ['Kasrkin', 'Cadian Castellan', 'Cadian Shock Troops'],
        'Taurox Prime': ['Tempestus Scions', 'Militarum Tempestus Command Squad']
      }
    },
    command: {
      defaultRangedOrder: 'ta',
      kasrkinSelfOrder: 'ta',
      prioritizeKriegMediPack: true
    },
    movement: {
      aggressiveDeepStrikeRound: 2,
      disembarkEnemyDist: 14,
      kiteArtilleryBelowDist: 14,
      kiteGunlineBelowDist: 11,
      stageInRuinsAboveDist: 11
    },
    shooting: {
      useDaringReconFirst: true,
      focusObjectivesMultiplier: 3.2,
      targetPriority: ['Infantry', 'Elite', 'Character', 'Vehicle']
    },
    charge: {
      maxChargeDist: 8,
      chargeWithMeleeOnly: true,
      priorityOrder: ['Bullgryn Squad', 'Lord Solar Leontus']
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
