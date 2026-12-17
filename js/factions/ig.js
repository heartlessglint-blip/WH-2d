// js/factions/ig.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/ig.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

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
    'Rogal Dorn Commander|275|1|Vehicle, Character, Officer, Squadron|M10 T12 Sv2+ W18 Ld7+ OC5',
    'Tank Commander|180|1|Vehicle, Character, Officer, Squadron|M10 T11 Sv2+ W13 Ld7+ OC3',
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
    'Rogal Dorn Battle Tank|245|1|Vehicle, Heavy, Squadron|M10 T12 Sv2+ W18 Ld7+ OC5',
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
      'Lord Castellan: issues 3 Orders to Regiment units; her led unit can be affected by up to 2 different Orders at once. Tactical Genius: once per battle round, reduce a Stratagem CP cost by 1 within 12 Units.'
    ],
    'Commissar Yarrick': [
      'Hero of Hades Hive: issues 2 Orders to Regiment, Squadron, or Titanic units. Inspiring Hero: re-roll Battle-shock and Leadership tests within 6 Units.'
    ],
    'Commissar Graves on Foot': [
      'Icon of Discipline: attached unit can shoot and declare a Charge in a turn in which it Fell Back.'
    ],
    'Lord Marshal Dreir': [
      'Leading from the Front: issues 3 Orders to Regiment units; attached Death Riders gain Devastating Wounds on Charge.'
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
    'Cadian Shock Troops': [[10, 65], [20, 120]],
    'Death Korps of Krieg': [[10, 65], [20, 130]],
    'Catachan Jungle Fighters': [[10, 65], [20, 120]],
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
    ta: 'Take Aim! (Improve BS by 1)',
    mm: 'Move! Move! Move! (+3" M)',
    fb: 'Fix Bayonets! (Improve WS by 1)',
    fr: 'First Rank, Fire! (+1 A, Rapid Fire)',
    tc: 'Take Cover! (+1 Sv, max 3+)',
    dh: 'Duty and Honour! (+1 Ld, +1 OC)'
  };

  var ARMYRULE = {
    t: 'Voice of Command',
    d: 'In your Command Phase (and at the end of a phase in which an Officer disembarked or was set up on the battlefield), Officers issue Orders within 6" (12" Vox-net for Tank/Rogal Dorn Commanders; 24" Master Vox for Command Squads). Battle-shocked units cannot receive new Orders, but existing Orders stay active.',
    l: [
      ['Take Aim!', 'Improve Ballistic Skill (BS) of ranged weapons by 1 (stacks with Heavy +1 Hit and counters Cover).'],
      ['Move! Move! Move!', '+3" to Move characteristic.'],
      ['Fix Bayonets!', 'Improve Weapon Skill (WS) of melee weapons by 1.'],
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

  function igRadius(kw, nm) {
    if (nm === 'Scout Sentinel' || nm === 'Armoured Sentinel') return 1.55;
    if (/Titanic|Aircraft/.test(kw || '')) return 3;
    if (/Walker|Transport|Vehicle|Fortification/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
    return 0.7;
  }

  function hasOrder(u, code) {
    return !!(u && Array.isArray(u.ords) && u.ords.some(function (o) { return o.k === code; }));
  }

  function hasAnyOrder(u) {
    return !!(u && Array.isArray(u.ords) && u.ords.length > 0);
  }

  function arrivedThisTurn(u) {
    return !!(u && (u.arrivedThisTurn || u.dis || (u.mv && /Deep Strike|Ingress|Disembark/i.test(u.mv.type || ''))));
  }

  function officerEnhBonus(u) {
    if (!u) return { extraOrders: 0, range24: false, allTypes: false };
    var ids = [u.enh, u.ldrEnh].filter(Boolean);
    var extraOrders = 0, range24 = false, allTypes = false;
    ids.forEach(function (id) {
      if (id === 'ig_grand_strategist' || id === 'ig_drill_commander' || id === 'ig_calm_under_fire') extraOrders += 1;
      if (id === 'ig_bombast_vox') range24 = true;
      if (id === 'ig_drill_commander') allTypes = true;
    });
    return { extraOrders: extraOrders, range24: range24, allTypes: allTypes };
  }

  function isOfficerUnit(u) {
    return !!(u && /Officer/i.test((u.kw || '') + ' ' + (u.ldk || '')));
  }

  function orderLimitOf(u, armSide) {
    if (!u || !isOfficerUnit(u)) return 0;
    var n = (u.ldr || u.name) || '';
    var base = /^(Lord Solar Leontus|Ursula Creed|Lord Marshal Dreir)$/.test(n) ? 3
      : /^(Cadian Castellan|Commissar Yarrick|Gaunt's Ghosts|'Iron Hand' Straken|Tank Commander|Rogal Dorn Commander)$/.test(n) ? 2 : 1;
    var detBonus = U.hasDet(armSide, 'Grizzled Company') ? 1 : 0;
    var enhB = officerEnhBonus(u).extraOrders;
    return base + detBonus + enhB;
  }

  function orderRangeOf(u) {
    if (!u) return 6;
    if (officerEnhBonus(u).range24) return 24;
    var n = (u.ldr || u.name) || '';
    if (/Command Squad$/i.test(n)) return 24;
    if (n === 'Tank Commander' || n === 'Rogal Dorn Commander') return 12;
    return 6;
  }

  function allowedOrdersFor(officer, isSelfKasrkin) {
    if (isSelfKasrkin) return ['ta', 'mm', 'fb', 'fr', 'tc', 'dh'];
    var n = (officer && (officer.ldr || officer.name)) || '';
    if (n === 'Commissar') return ['dh', 'fb'];
    if (n === 'Commissar Graves on Foot') return ['mm', 'dh', 'fb'];
    return ['ta', 'mm', 'fb', 'fr', 'tc', 'dh'];
  }

  function maxOfficerOrdersOn(targetUnit) {
    if (!targetUnit) return 1;
    if (U.hasUnitOrLeader(targetUnit, 'Ursula Creed') || U.hasUnitOrLeader(targetUnit, 'Militarum Tempestus Command Squad')) {
      return 2;
    }
    return 1;
  }

  function validOrderTargets(officer, allUnits, distFn) {
    if (!officer) return [];
    var ld = (officer.ldr || officer.name) || '';
    var isSelfKasrkin = officer.name === 'Kasrkin' && !isOfficerUnit(officer);
    if (isSelfKasrkin) {
      return officer.status === 'placed' ? [officer] : [];
    }
    if (!isOfficerUnit(officer)) return [];
    var maxRange = orderRangeOf(officer);
    var allTypes = officerEnhBonus(officer).allTypes;
    var okUnit = function (x) {
      var kw = x.kw || '';
      if (ld === 'Lord Solar Leontus' || ld === 'Commissar Yarrick' || allTypes) {
        return /\b(Regiment|Squadron|Titanic)\b/i.test(kw);
      }
      if (ld === 'Tank Commander' || ld === 'Rogal Dorn Commander') {
        return /\bSquadron\b/i.test(kw);
      }
      if (ld === "Gaunt's Ghosts") {
        return /\bRegiment\b/i.test(kw) || x.name === "Gaunt's Ghosts";
      }
      return /\bRegiment\b/i.test(kw);
    };
    return (allUnits || []).filter(function (x) {
      return x.p === officer.p && x.status === 'placed' && !x.bs && okUnit(x) &&
        (typeof distFn !== 'function' || distFn(officer, x) <= maxRange + 1e-9);
    });
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    orders: ORDERS,
    orderLimitOf: orderLimitOf,
    orderRangeOf: orderRangeOf,
    allowedOrdersFor: allowedOrdersFor,
    maxOfficerOrdersOn: maxOfficerOrdersOn,
    validOrderTargets: validOrderTargets,

    onCommandPhaseCp: function (p, ctx) {
      var hasSolar = ((ctx && ctx.units) || []).some(function (z) {
        return z.p === p && z.status === 'placed' && (z.models || []).some(function (m) {
          return m.n === 'Lord Solar Leontus';
        });
      });
      return hasSolar ? 1 : 0;
    },

    onFnpMod: function (u) {
      return u && u.name === 'Ogryn Squad' ? 6 : null;
    },

    // Duty and Honour!: +1 Leadership (improves Ld target by -1) and +1 OC
    onTargetLdMod: function (u) {
      return hasOrder(u, 'dh') ? -1 : 0;
    },

    onTargetOcMod: function (u, oc) {
      return u && oc > 0 && hasOrder(u, 'dh') ? oc + 1 : oc;
    },

    onMoveMod: function (u, ctx) {
      if (!u) return {};
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return {
        moveBonus: hasOrder(u, 'mm') ? 3 : 0,
        ignoreEngagedVehicleHitPenalty: U.isFaction(armU, 'ig') && U.hasDet(armU, 'Hammer of the Emperor') && /Vehicle/.test(u.kw || '')
      };
    },

    onAdvanceMod: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return u && U.isFaction(armU, 'ig') && U.hasDet(armU, 'Hammer of the Emperor') && /Vehicle/.test(u.kw || '') ? 6 : 0;
    },

    canShootAfterFallBack: function (u) {
      return U.hasUnitOrLeader(u, 'Commissar Graves on Foot');
    },

    canChargeAfterFallBack: function (u) {
      return U.hasUnitOrLeader(u, 'Commissar Graves on Foot');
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
      return U.isFaction(A, 'ig') && u.name === 'Cadian Shock Troops' && !u.bs ? 'Cadian Shock Troops (Shock Troops)' : '';
    },

    // Ursula Creed: Tactical Genius (-1 CP once per battle round within 12")
    onStratCost: function (u, stratId, baseCost, ctx) {
      if (!u || !ctx || !U.isFaction(ctx.arm && ctx.arm[u.p], 'ig')) return baseCost;
      var round = U.roundOf(ctx);
      var hasCreed = U.hasFriendlyWithin(u, 12, function (z) {
        return U.hasUnitOrLeader(z, 'Ursula Creed') && z.creedRound !== round;
      }, ctx, true);
      return hasCreed ? Math.max(0, baseCost - 1) : baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var armT = ctx && ctx.arm && ctx.arm[t.p];
      var uIg = U.isFaction(armU, 'ig');
      var tIg = U.isFaction(armT, 'ig');
      if (!uIg && !tIg && !t.mkd && t.withered == null) return R;

      var S = U.cloneAttackState(R, w);
      var tNo = U.tNo(ctx);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var dmin = U.unitDist(u, t, ctx);

      S.sg = !!R.sg;
      S.mk2 = !!R.mk2;
      S.gh = !!R.gh;
      S.gw = !!R.gw;
      S.fz = Array.isArray(R.fz) ? R.fz.slice() : [];

      // Voice of Command Orders (11e: Take Aim! improves BS by 1; Fix Bayonets! improves WS by 1)
      if (sh && hasOrder(u, 'ta')) {
        S.bsMod = (S.bsMod || 0) - 1;
        S.ch.push(['ok', 'Take Aim!: improves Ballistic Skill (BS) by 1.']);
      }
      if (me && hasOrder(u, 'fb')) {
        S.bsMod = (S.bsMod || 0) - 1;
        S.ch.push(['ok', 'Fix Bayonets!: improves Weapon Skill (WS) by 1.']);
      }
      if (sh && hasOrder(u, 'fr') && /\bRF\b/.test(w.kw || '')) {
        S.models = U.addBonusAttacks(S.models, 1);
        S.ch.push(['ok', 'First Rank, Fire! Second Rank, Fire!: +1 Attack to Rapid Fire weapons.']);
      }

      if (uIg) {
        if (u.ldr === 'Cadian Castellan') {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Senior Officer (Cadian Castellan): attacks gain Sustained Hits 1.']);
        }
        if (me && u.ldr === 'Lord Marshal Dreir' && u.chg) {
          S.dw = true;
          S.cw.push(['ok', 'Leading from the Front (Lord Marshal Dreir): Devastating Wounds on Charge.']);
        }
        if (u.name === 'Death Korps of Krieg') {
          if ((u.models || []).length < u.n) {
            S.hm += 1;
            S.gh = true;
            S.ch.push(['ok', 'Grim Demeanour: +1 to Hit rolls (below starting strength).']);
          }
          if (U.isHalfOrBelow(u, ctx)) {
            S.wm += 1;
            S.gw = true;
            S.cw.push(['ok', 'Grim Demeanour: +1 to Wound rolls (at Half-Strength).']);
          }
        }
        if (sh && u.name === 'Tempestus Scions') {
          S.wr1 = true;
          if (U.unitOnObj(t, ctx)) {
            S.wra = true;
            S.cw.push(['ok', 'Storm Troopers (Tempestus Scions): target on an Objective, re-roll ALL Wound rolls.']);
          } else {
            S.cw.push(['ok', 'Storm Troopers (Tempestus Scions): re-roll Wound rolls of 1.']);
          }
        }
        if (sh && u.name === 'Ogryn Squad' && U.isClosestEligible(u, t, dmin, ctx)) {
          S.ap += 1;
          S.cs.push(['ok', 'Point-blank Barrage (Ogryn Squad): +1 AP against closest eligible target.']);
        }

        // Astra Militarum Detachments
        if (sh && U.hasDet(armU, 'Combined Arms')) {
          var regVsInf = /Regiment/.test(u.kw || '') && /Infantry|Mounted/.test(t.kw || '');
          var sqdVsVeh = /Squadron/.test(u.kw || '') && /Vehicle|Monster|Titanic/.test(t.kw || '');
          if (regVsInf || sqdVsVeh) {
            S.lh = true;
            S.ch.push(['ok', 'Born Soldiers (Combined Arms): ranged attacks gain Lethal Hits.']);
          }
        }
        if (U.hasDet(armU, 'Grizzled Company') && hasAnyOrder(u)) {
          S.r1 = true;
          S.ch.push(['ok', 'Ruthless Discipline (Grizzled Company): re-roll Hit rolls of 1 while affected by an Order.']);
        }
        if (sh && U.hasDet(armU, 'Steel Hammer') && /Squadron|Titanic/.test(u.kw || '')) {
          if (S.hm < 0) {
            S.hm = 0;
            S.ch.push(['ok', 'Ceaseless Cannonade (Steel Hammer): ignores negative Hit roll penalties.']);
          }
          if (dmin <= 12 + 1e-9) {
            S.ap += 1;
            S.cs.push(['ok', 'Ceaseless Cannonade (Steel Hammer): +1 AP within 12 Units.']);
          }
        }
        if (sh && U.hasDet(armU, 'Mechanised Assault') && u.dis) {
          S.wm += 1;
          S.cw.push(['ok', 'Armoured Fist (Mechanised Assault): +1 to Wound after Disembarking this turn.']);
        }
        if (sh && U.hasDet(armU, 'Bridgehead Strike')) {
          if (/Infantry/.test(u.kw || '')) {
            S.r1 = true;
            S.fz.push('Infantry re-roll Hit rolls of 1');
          }
          if (/^(Tempestus Scions|Tempestus Aquilons|Kasrkin)$/.test(u.name) && arrivedThisTurn(u)) {
            S.hm += 1;
            if (u.name === 'Tempestus Scions') {
              S.wm += 1;
              S.fz.push('+1 to Hit and +1 to Wound (arrived by Deep Strike or Disembarked this turn)');
            } else {
              S.fz.push('+1 to Hit (arrived by Deep Strike or Disembarked this turn)');
            }
          }
        }
        if (sh && U.hasDet(armU, 'Siege Regiment')) {
          var targetInCoverTerrain = typeof ctx.targetInRuinOrCrater === 'function'
            ? ctx.targetInRuinOrCrater(t) : !!ctx.inRuinOrCrater;
          if (targetInCoverTerrain) {
            S.sg = true;
            U.stripCover(S, 'Artillery Support (Siege Regiment): ignores Benefit of Cover in Ruins/Craters.');
          }
        }
      }

      // Scout Sentinel Daring Recon & Exterminator Withering Hail marks on target
      if (sh && t.mkd) {
        S.r1 = true;
        S.mk2 = true;
        S.ignoresCover = true;
        S.cv = 0;
        S.ch.push(['ok', 'Daring Recon: target loses Benefit of Cover and Hit rolls of 1 are re-rolled.']);
      }
      if (t.withered != null && tNo <= t.withered) {
        S.ap += 1;
        S.cs.push(['ok', 'Withering Hail (Leman Russ Exterminator): +1 AP against this target.']);
      }

      if (tIg) {
        if (hasOrder(t, 'tc') && S.sv != null && S.sv > 3) {
          S.sv = Math.max(3, S.sv - 1);
          S.cs.push(['ok', 'Take Cover!: +1 to Save rolls (max 3+).']);
        }
        var targetHasCover = !!(t.inCover || R.cv || (typeof ctx.targetInRuinOrCrater === 'function' && ctx.targetInRuinOrCrater(t)));
        if (U.hasDet(armT, 'Recon Element') && /Regiment/.test(t.kw || '') && /Infantry|Walker/.test(t.kw || '') && targetHasCover && S.sv != null && S.sv > 3) {
          S.sv = Math.max(3, S.sv - 1);
          S.cs.push(['ok', 'Masters of Camouflage (Recon Element): +1 to Save in Cover (max 3+).']);
        }
        if (t.engInv != null && tNo <= t.engInv + 1 && S.inv > 4) {
          S.inv = 4;
          S.cs.push(['ok', 'Omnissiah\u2019s Blessing (Regimental Enginseer): 4+ Invulnerable Save.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Register Faction & Fallback AI Profiles ---- */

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
    radiusFn: igRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  U.registerProfiles('ig', 'combined-arms', {
    'combined-arms': {
      label: 'Combined Arms Battlegroup (Infantry Screen & Tank Firepower)',
      preferredDetachments: ['Combined Arms', 'Grizzled Company', 'Siege Regiment'],
      roleWeights: { gunline: 1.35, screen: 1.25, artillery: 1.25, transport: 1.15, hybrid: 1.1, melee: 0.95, aircraft: 0.9 },
      advanceBias: 0.85,
      stageInCover: 1.25,
      objectiveBias: 1.2,
      deploy: {
        forwardUnits: ['Bullgryn Squad', 'Ogryn Squad', 'Chimera', 'Taurox', 'Leman Russ Demolisher', 'Rogal Dorn Battle Tank', 'Hellhound'],
        backlineUnits: ['Basilisk', 'Artillery Team', 'Field Ordnance Battery', 'Heavy Weapons Squad', 'Leman Russ Battle Tank', 'Leman Russ Exterminator', 'Tank Commander', 'Rogal Dorn Commander', 'Baneblade', 'Regimental Enginseer'],
        screenUnits: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Catachan Jungle Fighters', 'Scout Sentinel', 'Death Riders'],
        reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
        preferRuinsFor: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Kasrkin', 'Heavy Weapons Squad'],
        transportPairs: {
          'Chimera': ['Cadian Shock Troops', 'Death Korps of Krieg', 'Kasrkin', 'Cadian Castellan'],
          'Taurox': ['Catachan Jungle Fighters', 'Kasrkin', 'Krieg Combat Engineers']
        }
      },
      command: { defaultRangedOrder: 'ta', defaultMeleeOrder: 'fb', meleeOrderEnemyDist: 8, prioritizeEnginseerOnHeavyTanks: true, prioritizeKriegMediPack: true },
      movement: { kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 10, disembarkEnemyDist: 11, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { useDaringReconFirst: true, focusObjectivesMultiplier: 3.0, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Bullgryn Squad', 'Attilan Rough Riders', 'Lord Solar Leontus'] }
    },
    'armoured-spearhead': {
      label: 'Hammer of the Emperor & Steel Hammer (Armoured Spearhead)',
      preferredDetachments: ['Hammer of the Emperor', 'Steel Hammer', 'Combined Arms'],
      roleWeights: { gunline: 1.5, transport: 1.3, screen: 1.1, artillery: 1.0, hybrid: 1.15, melee: 0.85, aircraft: 0.9 },
      advanceBias: 1.1,
      stageInCover: 1.0,
      objectiveBias: 1.05,
      deploy: {
        forwardUnits: ['Leman Russ Demolisher', 'Rogal Dorn Battle Tank', 'Rogal Dorn Commander', 'Hellhound', 'Baneblade', 'Chimera', 'Tank Commander', 'Regimental Enginseer'],
        backlineUnits: ['Leman Russ Battle Tank', 'Leman Russ Exterminator', 'Leman Russ Vanquisher', 'Basilisk', 'Heavy Weapons Squad'],
        screenUnits: ['Scout Sentinel', 'Armoured Sentinel', 'Cadian Shock Troops', 'Death Korps of Krieg'],
        reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
        preferRuinsFor: ['Cadian Shock Troops', 'Death Korps of Krieg', 'Heavy Weapons Squad'],
        transportPairs: {
          'Chimera': ['Kasrkin', 'Cadian Shock Troops', 'Death Korps of Krieg'],
          'Taurox': ['Catachan Jungle Fighters', 'Krieg Combat Engineers']
        }
      },
      command: { defaultRangedOrder: 'ta', tankOrderTargets: ['Rogal Dorn Battle Tank', 'Leman Russ Demolisher', 'Leman Russ Exterminator', 'Leman Russ Battle Tank', 'Baneblade'], prioritizeEnginseerOnHeavyTanks: true },
      movement: { advanceVehiclesToMidboard: true, escortTanksWithEnginseerWithin: 3, kiteArtilleryBelowDist: 12, kiteGunlineBelowDist: 8, disembarkEnemyDist: 11, stageInRuinsAboveDist: 11, aggressiveDeepStrikeRound: 2 },
      shooting: { useDaringReconFirst: true, focusObjectivesMultiplier: 2.8, targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite'] },
      charge: { maxChargeDist: 7, chargeWithMeleeOnly: true, priorityOrder: ['Bullgryn Squad'] }
    },
    'bridgehead-drop': {
      label: 'Bridgehead & Siege Strike (Scion Drop & Indirect Barrage)',
      preferredDetachments: ['Bridgehead Strike', 'Siege Regiment', 'Mechanised Assault', 'Recon Element'],
      roleWeights: { gunline: 1.4, artillery: 1.45, screen: 1.25, transport: 1.25, hybrid: 1.1, melee: 0.8, aircraft: 1.0 },
      advanceBias: 0.8,
      stageInCover: 1.3,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Chimera', 'Taurox', 'Taurox Prime', 'Kasrkin', 'Cadian Castellan', 'Bullgryn Squad'],
        backlineUnits: ['Basilisk', 'Artillery Team', 'Field Ordnance Battery', 'Manticore', 'Heavy Weapons Squad', 'Leman Russ Battle Tank', 'Tank Commander'],
        screenUnits: ['Scout Sentinel', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Ratlings'],
        reservesUnits: ['Tempestus Scions', 'Tempestus Aquilons'],
        preferRuinsFor: ['Kasrkin', 'Cadian Shock Troops', 'Death Korps of Krieg', 'Ratlings'],
        transportPairs: {
          'Chimera': ['Kasrkin', 'Cadian Castellan', 'Cadian Shock Troops'],
          'Taurox Prime': ['Tempestus Scions', 'Militarum Tempestus Command Squad']
        }
      },
      command: { defaultRangedOrder: 'ta', kasrkinSelfOrder: 'ta', prioritizeKriegMediPack: true },
      movement: { aggressiveDeepStrikeRound: 2, disembarkEnemyDist: 14, kiteArtilleryBelowDist: 14, kiteGunlineBelowDist: 11, stageInRuinsAboveDist: 11 },
      shooting: { useDaringReconFirst: true, focusObjectivesMultiplier: 3.2, targetPriority: ['Infantry', 'Elite', 'Character', 'Vehicle'] },
      charge: { maxChargeDist: 8, chargeWithMeleeOnly: true, priorityOrder: ['Bullgryn Squad', 'Lord Solar Leontus'] }
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
