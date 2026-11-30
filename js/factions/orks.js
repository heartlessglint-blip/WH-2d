// js/factions/orks.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function') {
    throw new Error('js/factions/orks.js requires js/registry.js to be loaded first.');
  }

  // Register Anti-Vehicle 4+ shorthand if not already defined in rules-extensions.js
  if (typeof WH.registerKeyword === 'function' && (!WH.keywords || !WH.keywords.AV4)) {
    WH.registerKeyword('AV4', {
      label: 'Anti-Vehicle 4+',
      pattern: /\bAV4\b/g,
      priority: 85,
      onWoundMods: function (state, ctx) {
        if (ctx && ctx.t && /Vehicle/i.test(ctx.t.kw || '')) {
          state.anti = state.anti ? Math.min(state.anti, 4) : 4;
        }
      }
    });
  }

  var DETS = [
    'Green Tide',
    'War Horde',
    'Kult of Speed',
    'Dread Mob',
    'Bully Boyz',
    'Da Big Hunt',
    'Brute Bosses',
    'Wreckas',
    'Shoota Boyz',
    'Madcap Meks',
    'Runt Swarm'
  ];

  var UNITS = [
    // Epic Heroes
    'Ghazghkull Thraka|290|1|Infantry, Character, Epic Hero, Warboss|M5 T10 Sv2+ W16 Ld5+ OC4',
    'Boss Snikrot|80|1|Infantry, Character, Epic Hero|M6 T5 Sv5+ W6 Ld6+ OC1',
    'Mozrog Skragbad|170|1|Monster, Character, Epic Hero, Beast Snagga|M10 T10 Sv3+ W10 Ld6+ OC3',
    // TODO(11e-verify): Confirm exact MFM points & statline for Nazdreg and Zodgrod Wortsnagga
    'Nazdreg|135|1|Infantry, Character, Epic Hero, Warboss|M5 T6 Sv2+ W7 Ld6+ OC1',
    'Zodgrod Wortsnagga|80|1|Infantry, Character, Epic Hero|M6 T5 Sv5+ W5 Ld6+ OC1',

    // Characters
    'Warboss|100|1|Infantry, Character, Officer, Warboss|M6 T5 Sv4+ W6 Ld6+ OC1',
    'Warboss in Mega Armour|125|1|Infantry, Character, Officer, Elite, Warboss|M5 T6 Sv2+ W7 Ld6+ OC1',
    'Bigboss|50|1|Infantry, Character, Officer|M6 T5 Sv4+ W5 Ld6+ OC1',
    'Bannernob|35|1|Infantry, Character|M6 T5 Sv4+ W4 Ld7+ OC1',
    'Beastboss|85|1|Infantry, Character, Officer, Beast Snagga|M6 T5 Sv4+ W6 Ld6+ OC1',
    'Beastboss on Squigosaur|140|1|Monster, Character, Officer, Beast Snagga|M10 T10 Sv3+ W9 Ld6+ OC3',
    'Big Mek|85|1|Infantry, Character, Elite|M6 T5 Sv5+ W5 Ld7+ OC1',
    'Big Mek in Mega Armour|90|1|Infantry, Character, Elite|M5 T6 Sv2+ W5 Ld7+ OC1',
    'Big Mek with Shokk Attack Gun|110|1|Infantry, Character, Elite|M6 T5 Sv5+ W5 Ld7+ OC1',
    'Big Mek Dakkarig|160|1|Vehicle, Character, Walker|M8 T9 Sv3+ W10 Ld7+ OC3',
    'Deffkilla Wartrike|80|1|Mounted, Character, Officer|M12 T6 Sv4+ W9 Ld6+ OC3',
    'Mek|45|1|Infantry, Character|M6 T5 Sv5+ W4 Ld7+ OC1',
    'Painboy|45|1|Infantry, Character|M6 T5 Sv5+ W3 Ld7+ OC1',
    'Painboss|60|1|Infantry, Character, Beast Snagga|M6 T5 Sv4+ W4 Ld7+ OC1',
    'Runtherd|10|1|Infantry, Character|M6 T5 Sv5+ W3 Ld7+ OC1',
    'Weirdboy|60|1|Infantry, Character, Psyker|M6 T5 Sv6+ W4 Ld7+ OC1',
    // TODO(11e-verify): Confirm MFM points for Wurrboy (50-60 pts)
    'Wurrboy|55|1|Infantry, Character, Psyker, Beast Snagga|M6 T5 Sv5+ W4 Ld7+ OC1',

    // Standard Boyz, Nobz & Infantry
    'Boyz Mob|85|10|Infantry, Battleline, Boyz|M6 T5 Sv5+ W1 Ld7+ OC2',
    'Beast Snagga Boyz|85|10|Infantry, Battleline, Boyz, Beast Snagga|M6 T5 Sv5+ W1 Ld7+ OC2',
    'Gretchin|45|10|Infantry, Grots|M6 T2 Sv6+ W1 Ld8+ OC1',
    'Nobz|115|5|Infantry, Elite|M6 T5 Sv4+ W2 Ld7+ OC1',
    'Meganobz|105|3|Infantry, Elite|M5 T6 Sv2+ W3 Ld7+ OC1',
    'Breaka Boyz|120|6|Infantry, Elite|M6 T5 Sv4+ W2 Ld7+ OC1',
    // TODO(11e-verify): Confirm MFM points for Burna Boyz (60-65 pts)
    'Burna Boyz|60|5|Infantry|M6 T5 Sv5+ W1 Ld7+ OC1',
    'Kommandos|125|10|Infantry, Elite|M6 T5 Sv5+ W1 Ld7+ OC1',
    'Flash Gitz|105|5|Infantry, Elite|M6 T5 Sv4+ W2 Ld7+ OC1',
    // TODO(11e-verify): Confirm MFM points for Lootas (50-55 pts)
    'Lootas|50|5|Infantry|M6 T5 Sv5+ W1 Ld7+ OC1',
    'Tankbustas|145|6|Infantry|M6 T5 Sv5+ W1 Ld7+ OC1',
    'Stormboyz|70|5|Infantry|M12 T5 Sv5+ W1 Ld7+ OC1',

    // Squig Boyz, Beast Snagga Rigs & Speed Freeks
    'Squighog Boyz|130|4|Mounted, Beast Snagga|M10 T7 Sv4+ W3 Ld7+ OC2',
    'Rukkatrukk Squigbuggies|85|1|Vehicle|M12 T7 Sv4+ W9 Ld7+ OC3',
    'Kill Rig|175|1|Monster, Transport, Psyker, Beast Snagga|M10 T10 Sv3+ W16 Ld7+ OC5',
    'Hunta Rig|165|1|Monster, Transport, Beast Snagga|M10 T10 Sv3+ W16 Ld7+ OC5',
    'Warbikers|75|3|Mounted|M12 T6 Sv4+ W3 Ld7+ OC2',
    'Deffkoptas|80|3|Mounted, Fly|M12 T6 Sv4+ W4 Ld7+ OC2',
    'Wartrakks|70|1|Mounted|M12 T6 Sv4+ W6 Ld7+ OC2',
    'Warbuggies|70|1|Vehicle|M12 T7 Sv4+ W8 Ld7+ OC3',
    'Megatrakk Scrapjet|90|1|Vehicle|M12 T7 Sv4+ W9 Ld7+ OC3',

    // Mech Units (Walkers, Nauts, Artillery, Transports & Flyers)
    'Gorkanaut|325|1|Vehicle, Titanic, Transport, Walker|M9 T12 Sv2+ W20 Ld7+ OC8',
    'Morkanaut|345|1|Vehicle, Titanic, Transport, Walker|M9 T12 Sv2+ W20 Ld7+ OC8',
    'Stompa|700|1|Vehicle, Titanic, Transport, Walker|M10 T12 Sv2+ W30 Ld7+ OC12',
    'Deff Dread|130|1|Vehicle, Walker|M8 T9 Sv3+ W8 Ld7+ OC3',
    'Killa Kans|130|3|Vehicle, Walker, Grots|M6 T6 Sv3+ W5 Ld8+ OC2',
    'Mek Gunz|55|1|Vehicle, Artillery, Grots|M3 T5 Sv5+ W6 Ld8+ OC2',
    'Trukk|60|1|Vehicle, Transport|M12 T8 Sv4+ W10 Ld7+ OC2',
    'Battlewagon|150|1|Vehicle, Transport|M10 T12 Sv3+ W16 Ld7+ OC5',
    'Gunwagon|150|1|Vehicle|M10 T12 Sv3+ W16 Ld7+ OC5',
    'Dakkajet|125|1|Vehicle, Aircraft, Fly|M20 T9 Sv3+ W12 Ld7+ OC0',
    'Burna-bommer|125|1|Vehicle, Aircraft, Fly|M20 T9 Sv3+ W12 Ld7+ OC0',
    'Blitza-bommer|115|1|Vehicle, Aircraft, Fly|M20 T9 Sv3+ W12 Ld7+ OC0',
    "Big'ed Bossbunka|135|1|Vehicle, Fortification, Transport|M0 T10 Sv3+ W12 Ld7+ OC0"
  ].join('\n');

  var WEAPONS = [
    // Epic Heroes
    "Ghazghkull Thraka|Mork's Roar (Aimed)|r|36|12|5|5|-1|1|RF4",
    "Ghazghkull Thraka|Gork's Klaw|m||7|2|14|-3|4|DW",
    "Ghazghkull Thraka|Adamantine 'Eadbutt|m||1|2|14|-2|D3+3|DW PREC",
    "Boss Snikrot|Slugga|r|12|1|5|4|0|1|PIS PREC",
    "Boss Snikrot|Mork's Teef|m||6|2|6|-2|2|AT2 PREC",
    "Mozrog Skragbad|Thump Gun|r|18|D3|5|6|0|2|BL",
    "Mozrog Skragbad|Gutrippa|m||6|2|8|-2|3|",
    "Mozrog Skragbad|Big Chompa's Jaws|m||4|3|7|-2|4|DW",
    "Nazdreg|Kustom Blasta X (Gatler)|r|24|6|4|8|-2|3|HZ",
    "Nazdreg|Kustom Blasta X (Melee)|m||6|2|8|-1|2|",
    "Zodgrod Wortsnagga|Slugga|r|12|1|4|4|0|1|PIS",
    "Zodgrod Wortsnagga|Da Grabzappa|m||5|2|7|-2|2|",

    // Characters
    "Warboss|Kustom Shoota|r|18|4|5|4|0|1|RF",
    "Warboss|Twin Slugga|r|12|2|5|4|0|1|PIS",
    "Warboss|Power Klaw|m||4|3|10|-2|2|",
    "Warboss in Mega Armour|Big Shoota|r|36|3|5|5|0|1|RF",
    "Warboss in Mega Armour|Power Klaw|m||4|3|10|-2|2|",
    "Bigboss|Slugga|r|12|1|5|4|0|1|PIS",
    "Bigboss|Big Choppa|m||4|3|7|-1|2|",
    "Bannernob|Slugga|r|12|1|5|4|0|1|PIS",
    "Bannernob|Kustom Choppa|m||4|3|6|-1|1|",
    "Beastboss|Shoota|r|18|2|5|4|0|1|RF",
    "Beastboss|Beast Snagga Klaw|m||4|3|10|-2|2|",
    "Beastboss|Beastchoppa|m||6|2|6|-1|2|",
    "Beastboss on Squigosaur|Slugga|r|12|1|5|4|0|1|PIS",
    "Beastboss on Squigosaur|Beastchoppa|m||6|2|6|-1|2|",
    "Beastboss on Squigosaur|Squigosaur's Jaws|m||3|4|7|-2|3|DW",
    "Big Mek|Kustom Mega-blasta|r|24|3|5|9|-2|D6|HZ",
    "Big Mek|Power Klaw|m||4|3|9|-2|2|",
    "Big Mek in Mega Armour|Kustom Mega-blasta|r|24|3|5|9|-2|D6|HZ",
    "Big Mek in Mega Armour|Power Klaw|m||4|3|9|-2|2|",
    "Big Mek with Shokk Attack Gun|Shokk Attack Gun|r|60|D3+3|5|9|-4|D6|BL HV",
    "Big Mek with Shokk Attack Gun|Big Mek's Toolz|m||4|3|5|0|1|",
    "Big Mek Dakkarig|Blitzkannon|r|36|2D6|5|8|-2|2|BL",
    "Big Mek Dakkarig|Multi-busta Launcha|r|24|D6|5|9|-2|3|BL",
    "Big Mek Dakkarig|Stompy Feet|m||4|3|6|0|1|",
    "Deffkilla Wartrike|Killa Jet (Burna)|r|12|D6|?|5|-1|1|Torrent, Ignores Cover",
    "Deffkilla Wartrike|Twin Boomstikks|r|12|6|5|5|0|1|Assault",
    "Deffkilla Wartrike|Snagga Klaw|m||4|3|10|-2|2|",
    "Mek|Kustom mega-slugga|r|12|D3|5|8|-2|D6|PIS HZ",
    "Mek|Wrench|m||3|3|6|-1|1|",
    "Painboy|Slugga|r|12|1|5|4|0|1|PIS",
    "Painboy|Power klaw|m||3|4|9|-2|2|",
    "Painboy|'Urty syringe|m||1|3|2|0|1|PREC",
    "Painboss|Beast Snagga Klaw|m||3|4|9|-2|2|",
    "Runtherd|Slugga|r|12|1|5|4|0|1|PIS",
    "Runtherd|Runtherd's Toolz|m||3|3|5|0|1|",
    "Weirdboy|'Eadbanger|r|24|1|3|8|-2|D6|",
    "Weirdboy|Weirdboy Staff|m||3|4|6|-1|D3|",
    "Wurrboy|Eyez of Mork|r|18|D6|3|8|-3|2|",
    "Wurrboy|Close Combat Weapon|m||3|3|5|0|1|",

    // Standard Boyz, Nobz & Infantry (Boyz default to Slugga & Choppa; Shoota is an ALT whole-squad swap)
    "Boyz Mob|Slugga|r|12|1|5|4|0|1|PIS",
    "Boyz Mob|Choppa|m||3|3|4|-1|1|",
    "Beast Snagga Boyz|Slugga|r|12|1|5|4|0|1|PIS",
    "Beast Snagga Boyz|Choppa|m||3|3|5|-1|1|",
    "Gretchin|Grot Blaster|r|12|1|4|3|0|1|PIS",
    "Nobz|Slugga|r|12|1|5|4|0|1|PIS",
    "Nobz|Kustom Krumpas|m||3|3|10|-2|2|",
    "Meganobz|Kustom Shoota|r|18|4|5|4|0|1|RF",
    "Meganobz|Power Klaw|m||3|3|10|-2|2|",
    "Breaka Boyz|Smash Hammer|m||2|3|9|-2|3|AV4",
    "Breaka Boyz|Rokkit Pistol|r|12|1|5|9|-2|3|PIS",
    "Burna Boyz|Burna|r|12|D6|?|4|0|1|Torrent, Ignores Cover",
    "Burna Boyz|Cuttin' Flames|m||2|4|4|-2|1|",
    "Kommandos|Slugga|r|12|1|5|4|0|1|PIS",
    "Kommandos|Choppa|m||3|3|4|-1|1|",
    "Flash Gitz|Snazzgun|r|24|3|5|6|-1|2|HV SH1",
    "Flash Gitz|Choppa|m||4|3|5|-1|1|",
    "Lootas|Deffgun|r|48|2|6|8|-1|2|HV",
    "Tankbustas|Rokkit Launcha|r|24|1|5|9|-2|3|BL",
    "Stormboyz|Slugga|r|12|1|5|4|0|1|PIS",
    "Stormboyz|Choppa|m||3|3|4|-1|1|",

    // Squig Boyz, Beast Snagga Rigs & Speed Freeks
    "Squighog Boyz|Stikka|m||3|3|5|-1|2|",
    "Squighog Boyz|Squig's Jaws|m||3|4|6|-1|2|",
    "Squighog Boyz|Saddlegit Weapons|r|9|1|4|3|0|1|Assault",
    "Rukkatrukk Squigbuggies|Squig Launchas|r|36|D6+6|5|5|-1|2|BL IND Ignores Cover",
    "Rukkatrukk Squigbuggies|Sawn-off Shotgun|r|12|2|5|4|0|1|Assault",
    "Rukkatrukk Squigbuggies|Saw Blades|m||4|4|7|-1|2|",
    "Kill Rig|Wurrtower|r|24|D3|?|12|-3|D6|Torrent",
    "Kill Rig|'Eavy Lobba|r|48|D6|5|6|0|2|BL IND",
    "Kill Rig|Stikka Kannon|r|12|1|5|12|-2|3|",
    "Kill Rig|Butcha Boyz|m||4|3|5|-1|1|",
    "Kill Rig|Savage Horns and Hooves|m||4|4|8|-1|3|",
    "Kill Rig|Saw Blades|m||6|3|10|-2|2|",
    "Hunta Rig|'Eavy Lobba|r|48|D6|5|6|0|2|BL IND",
    "Hunta Rig|Stikka Kannon|r|12|1|5|12|-2|3|",
    "Hunta Rig|Butcha Boyz|m||4|3|5|-1|1|",
    "Hunta Rig|Savage Horns and Hooves|m||4|4|8|-1|3|",
    "Hunta Rig|Saw Blades|m||6|3|10|-2|2|",
    "Warbikers|Twin Dakkagun|r|18|6|5|5|0|1|LH",
    "Warbikers|Choppa|m||3|3|4|-1|1|",
    "Deffkoptas|Kopta Rokkits|r|24|D3|5|9|-2|3|BL",
    "Deffkoptas|Slugga|r|12|1|5|4|0|1|PIS",
    "Deffkoptas|Spinnin' Blades|m||6|3|5|0|1|",
    "Wartrakks|Twin Big Shoota|r|36|6|5|5|0|1|RF",
    "Wartrakks|Spiked Wheels|m||3|4|6|0|1|",
    "Warbuggies|Twin Big Shoota|r|36|6|5|5|0|1|RF",
    "Warbuggies|Saw Blades|m||4|4|7|-1|2|",
    "Megatrakk Scrapjet|Rokkit Cannon|r|24|2D3|5|9|-2|3|",
    "Megatrakk Scrapjet|Twin Big Shoota|r|36|6|5|5|0|1|RF",
    "Megatrakk Scrapjet|Wing Missiles|r|24|1|5|9|-2|3|",
    "Megatrakk Scrapjet|Nose Drill|m||4|4|8|-1|2|",

    // Mech Units (Gorkanaut, Morkanaut, Walkers, Artillery, Transports & Flyers)
    "Gorkanaut|Deffstorm Mega-shoota|r|36|20|5|6|-1|1|RF",
    "Gorkanaut|Dual Big Shootas (x2)|r|36|12|5|5|0|1|RF",
    "Gorkanaut|Rokkit Launchas (x2)|r|24|2D3|5|9|-2|3|BL",
    "Gorkanaut|Skorcha|r|12|D6|?|5|-1|1|Torrent, Ignores Cover",
    "Gorkanaut|Klaw of Gork|m||6|3|18|-3|6|",
    "Morkanaut|Kustom Mega-zappa|r|36|D6+3|5|10|-2|D6|BL HZ",
    "Morkanaut|Kustom Mega-blasta|r|24|3|5|9|-2|D6|HZ",
    "Morkanaut|Dual Big Shootas (x2)|r|36|12|5|5|0|1|RF",
    "Morkanaut|Rokkit Launchas (x2)|r|24|2D3|5|9|-2|3|BL",
    "Morkanaut|Klaw of Mork|m||5|3|18|-3|6|",
    "Stompa|Deffkannon|r|72|3D6|5|14|-3|D6|BL",
    "Stompa|Supa-gatler|r|24|20|5|7|-1|2|SH1",
    "Stompa|Big Shootas (x5)|r|36|15|5|5|0|1|RF",
    "Stompa|Skorcha|r|12|D6|?|5|-1|1|Torrent, Ignores Cover",
    "Stompa|Supa-rokkits|r|100|D6|5|12|-3|D6+2|BL",
    "Stompa|Mega-Choppa|m||6|3|24|-5|10|",
    "Deff Dread|Dread Klaw|m||5|3|12|-2|3|",
    "Deff Dread|Big Shoota|r|36|3|5|5|0|1|RF",
    "Deff Dread|Skorcha|r|12|D6|?|5|-1|1|Torrent, Ignores Cover",
    "Killa Kans|Kan Blasta|r|24|3|4|8|-2|D6|HZ",
    "Killa Kans|Kan Klaw|m||3|4|9|-2|3|",
    "Mek Gunz|Smasha Gun|r|48|D3|4|9|-3|3|BL",
    "Trukk|Big Shoota|r|36|3|5|5|0|1|RF",
    "Trukk|Spiked Wheels|m||3|4|6|0|1|",
    "Battlewagon|Killcannon|r|36|D6|5|9|-2|2|BL",
    "Battlewagon|Big Shootas (x4)|r|36|12|5|5|0|1|RF",
    "Battlewagon|Lobba|r|48|D6|5|5|0|1|BL IND",
    "Battlewagon|Deff Rolla|m||6|3|9|-1|2|",
    "Gunwagon|Killcannon|r|36|D6+3|5|9|-2|2|BL",
    "Gunwagon|Big Shootas (x4)|r|36|12|5|5|0|1|RF",
    "Gunwagon|Deff Rolla|m||6|3|9|-1|2|",
    "Dakkajet|Twin Supa-shootas (x3)|r|36|18|5|6|-1|1|RF SH1",
    "Burna-bommer|Skorcha Missiles|r|36|2D6|5|5|-1|1|BL Ignores Cover",
    "Burna-bommer|Twin Big Shoota|r|36|6|5|5|0|1|RF",
    "Blitza-bommer|Boom Bomb|r|6|D6|4|10|-2|3|BL",
    "Blitza-bommer|Big Shootas (x2)|r|36|6|5|5|0|1|RF",
    "Big'ed Bossbunka|Gaze of Gork|r|24|1|5|12|-4|D6+1|",
    "Big'ed Bossbunka|Big Shootas (x3)|r|36|9|5|5|0|1|RF"
  ].join('\n');

  var INVL = {
    'Ghazghkull Thraka': 4,
    'Boss Snikrot': 5,
    'Mozrog Skragbad': 4,
    'Nazdreg': 4,
    'Warboss': 5,
    'Warboss in Mega Armour': 4,
    'Beastboss': 5,
    'Beastboss on Squigosaur': 4,
    'Big Mek in Mega Armour': 4,
    'Deffkilla Wartrike': 5,
    'Gorkanaut': 6,
    'Morkanaut': 5,
    'Stompa': 6,
    'Deffkoptas': 6
  };

  var AB = {
    'Ghazghkull Thraka': [
      'Prophet of da Great Waaagh! (Aura): friendly Orks units within 6 Units add +1 to Hit and +1 to Wound rolls in melee.',
      'Da Grand Warlord\u2019s Ladz: Lone Operative while within 3 Units of a friendly Orks Infantry unit.'
    ],
    'Boss Snikrot': [
      'Infiltrators, Stealth, Lone Operative. Leads Kommandos.'
    ],
    'Mozrog Skragbad': [
      'Feel No Pain 4+. One Last Kill: fights on death on a 2+.'
    ],
    'Nazdreg': [
      'Da Flashiest Git: attached unit\u2019s ranged attacks gain Ignores Cover and Deep Strike.'
    ],
    'Zodgrod Wortsnagga': [
      'Super Runts: attached Gretchin add +1 to Hit and +1 to Wound rolls.'
    ],
    'Warboss': [
      'Da Boss is Watchin\u2019: attached unit adds +1 to Hit rolls in melee.'
    ],
    'Warboss in Mega Armour': [
      'Ughest An\u2019 Tuffest: attached unit has a 4+ Feel No Pain against Mortal Wounds.'
    ],
    'Beastboss': [
      'Dodge Dis!: attached Beast Snagga Boyz add +1 to Hit rolls in melee.'
    ],
    'Beastboss on Squigosaur': [
      'Feel No Pain 5+. Thumpin\u2019 Beast: +1 to Charge rolls.'
    ],
    'Big Mek': [
      'More Dakka: attached unit re-rolls Hit rolls of 1 on ranged attacks.'
    ],
    'Big Mek in Mega Armour': [
      'Kustom Force Field: attached unit has a 4+ Invulnerable Save against ranged attacks.'
    ],
    'Big Mek with Shokk Attack Gun': [
      'More Dakka: attached unit\u2019s ranged attacks gain Ignores Cover (and Sustained Hits 1 while Riled Up).'
    ],
    'Deffkilla Wartrike': [
      'Speedboss: attached Warbikers add +1 to Hit rolls in melee.'
    ],
    'Weirdboy': [
      'Da Jump: in your Movement Phase, relocate a friendly Boyz Mob within 6 Units to anywhere more than 8 Units from enemies.'
    ],
    'Gretchin': [
      'Thievin\u2019 Scavengers: on an Objective at the start of the Movement Phase, a 4+ on 1D6 gains 1 CP.'
    ],
    'Boyz Mob': [
      'Get Da Good Bitz: at the end of your Command Phase, if this unit controls an Objective Marker, it becomes sticky and remains under your control even after you move off it.',
      'Tide of Muscle: melee attacks gain Lethal Hits on a turn in which this unit charged.'
    ],
    'Beast Snagga Boyz': [
      'Monster Hunters: re-roll Hit rolls against Monster and Vehicle units.'
    ],
    'Breaka Boyz': [
      'Tankbusta Bombs & Smash Hammers: +1 to Charge rolls; Anti-Vehicle 4+ in melee.'
    ],
    'Burna Boyz': [
      'Pyromaniaks: re-roll Wound rolls of 1 within 6 Units.'
    ],
    'Kommandos': [
      'Infiltrators, Stealth.'
    ],
    'Flash Gitz': [
      'Gun-crazy Show-offs: +1 Attack with Snazzguns against the closest eligible target.'
    ],
    'Tankbustas': [
      '+1 to Hit against Monster and Vehicle units.'
    ],
    'Stormboyz': [
      'Ignores terrain penalties. Deep Strike (8" Ingress).'
    ],
    'Squighog Boyz': [
      'Brutal Impact: +1 Damage on melee attacks in a turn in which this unit charged.'
    ],
    'Rukkatrukk Squigbuggies': [
      'Squig Barrage: non-Monster/Vehicle units hit by Squig Launchas suffer -1 to Hit until your next turn.'
    ],
    'Gorkanaut': [
      'Carries 12 Orks Infantry.',
      'Gut Hatch (11th Edition Assault Disembark): if the Gorkanaut made a Normal Move, its embarked unit may disembark, shoot, and declare a Charge.',
      'Big an\u2019 Stompy: re-roll melee Hit rolls of 1.'
    ],
    'Morkanaut': [
      'Carries 12 Orks Infantry.',
      'Gut Hatch (11th Edition Assault Disembark): if the Morkanaut made a Normal Move, its embarked unit may disembark, shoot, and declare a Charge.',
      'Kustom Force Field: 5+ Invulnerable Save.'
    ],
    'Stompa': [
      'Carries 22 Orks Infantry.',
      'Gut Hatch (11th Edition Assault Disembark): if the Stompa made a Normal Move, its embarked unit may disembark, shoot, and declare a Charge.'
    ],
    'Trukk': [
      'Carries 12 Infantry.'
    ],
    'Battlewagon': [
      'Carries 22 Infantry (12 if equipped with a Killcannon).',
      'Gut Hatch (11th Edition Assault Disembark): if the Battlewagon made a Normal Move, its embarked unit may disembark, shoot, and declare a Charge.'
    ],
    'Kill Rig': [
      'Carries 11 Beast Snagga Infantry. Deadly Demise D6.'
    ],
    'Hunta Rig': [
      'Carries 22 Beast Snagga Infantry. Fully Loaded Butchery.'
    ],
    'Mek': [
      'Mekaniak: at the end of your Movement Phase, pick 1 friendly Orks Vehicle within 3 Units. It heals D3 wounds and gets +1 to Hit until your next Movement Phase.'
    ],
    'Painboy': [
      'Dok\u2019s Toolz: his unit has Feel No Pain 5+.',
      '\u2019Urty syringe: an unmodified Wound roll of 6 against a non-Vehicle inflicts D6 Mortal Wounds.'
    ],
    'Painboss': [
      'Sawbonez: attached Beast Snagga unit has Feel No Pain 5+.'
    ]
  };

  var DB = {
    'War Horde': 'All melee weapons gain Sustained Hits 1.',
    'Green Tide': 'Boyz melee weapons gain Sustained Hits 1. Orks Infantry melee attacks against non-Vehicle targets gain Lethal Hits in a turn in which they charged. On a Charge roll, re-roll any die showing a 1, free of CP.',
    'Kult of Speed': 'Mounted and Vehicle (not Walker) units may shoot (their ranged weapons count as Assault) and declare a Charge in a turn in which they Advanced or Fell Back.',
    'Dread Mob': 'Walker/Vehicle ranged weapons gain +1 Damage; each time they shoot, a 1 on 1D6 inflicts 1 Mortal Wound on the firer.',
    'Bully Boyz': 'Nobz and Meganobz melee weapons gain Sustained Hits 1. Elite and Character models get +1 to Hit in melee while Riled Up.',
    'Da Big Hunt': 'Beast Snagga attacks improve AP by 1 against Monster and Vehicle targets and may re-roll Charge rolls against them.',
    'Brute Bosses': 'Warboss, Nobz, and Meganobz models add +1 to Wound rolls in melee while Riled Up.',
    'Wreckas': 'Tankbustas and Breaka Boyz gain +1 to Wound against Vehicle and Fortification targets.',
    'Shoota Boyz': 'Boyz ranged weapons add +6 Units to Range and gain Ignores Cover while Riled Up.',
    'Madcap Meks': 'Mek, Big Mek, and Walker units re-roll Hit rolls of 1 in Shooting.',
    'Runt Swarm': 'Gretchin and Killa Kans gain +1 OC and 5+ Invulnerable Save while Riled Up.'
  };

  var DET = {
    'War Horde': 'Get Stuck In!',
    'Green Tide': 'Mob-handed Brutality',
    'Kult of Speed': 'Adrenaline Junkies',
    'Dread Mob': 'Try Dat Button!',
    'Bully Boyz': 'Displays of Savagery',
    'Da Big Hunt': 'Da Hunt Is On',
    'Brute Bosses': 'Biggest & Da Best',
    'Wreckas': 'Wreckin\u2019 Crew',
    'Shoota Boyz': 'More Dakka!',
    'Madcap Meks': 'Kustom Jobz',
    'Runt Swarm': 'Grot Revolushun'
  };

  // 11th Edition Codex: Orks DP costs (War Horde = 3 DP; focused detachments = 1 DP)
  var DPC = {
    'War Horde': 3,
    'Green Tide': 1,
    'Kult of Speed': 1,
    'Dread Mob': 1,
    'Bully Boyz': 1,
    'Da Big Hunt': 1,
    'Brute Bosses': 1,
    'Wreckas': 1,
    'Shoota Boyz': 1,
    'Madcap Meks': 1,
    'Runt Swarm': 1
  };

  var EPIC = {
    'Ghazghkull Thraka': ['Meganobz', 'Boyz Mob', 'Nobz'],
    'Boss Snikrot': ['Kommandos'],
    'Nazdreg': ['Meganobz', 'Flash Gitz'],
    'Zodgrod Wortsnagga': ['Gretchin'],
    'Warboss': ['Boyz Mob', 'Nobz', 'Breaka Boyz'],
    'Warboss in Mega Armour': ['Meganobz'],
    'Bigboss': ['Boyz Mob', 'Nobz', 'Burna Boyz', 'Lootas'],
    'Bannernob': ['Boyz Mob', 'Nobz', 'Meganobz'],
    'Beastboss': ['Beast Snagga Boyz'],
    'Beastboss on Squigosaur': ['Squighog Boyz'],
    'Mozrog Skragbad': ['Squighog Boyz'],
    'Big Mek': ['Boyz Mob', 'Nobz', 'Lootas', 'Tankbustas', 'Breaka Boyz', 'Burna Boyz'],
    'Big Mek in Mega Armour': ['Meganobz'],
    'Big Mek with Shokk Attack Gun': ['Boyz Mob', 'Nobz', 'Tankbustas', 'Lootas', 'Mek Gunz'],
    'Big Mek Dakkarig': [],
    'Deffkilla Wartrike': ['Warbikers'],
    'Mek': ['Boyz Mob', 'Nobz', 'Lootas', 'Tankbustas', 'Burna Boyz', 'Mek Gunz'],
    'Painboy': ['Boyz Mob', 'Nobz', 'Lootas', 'Tankbustas', 'Burna Boyz', 'Breaka Boyz'],
    'Painboss': ['Beast Snagga Boyz', 'Squighog Boyz'],
    'Runtherd': ['Gretchin'],
    'Weirdboy': ['Boyz Mob', 'Breaka Boyz'],
    'Wurrboy': ['Beast Snagga Boyz']
  };

  var MAXM = {
    'Boyz Mob': 2,
    'Beast Snagga Boyz': 2,
    'Gretchin': 2,
    'Nobz': 2,
    'Meganobz': 2,
    'Burna Boyz': 2,
    'Flash Gitz': 2,
    'Lootas': 2,
    'Stormboyz': 2,
    'Squighog Boyz': 2,
    'Warbikers': 2,
    'Deffkoptas': 2,
    'Killa Kans': 2,
    'Mek Gunz': 3
  };

  // Non-linear squad size / points tiers in 11th Edition
  var SZ = {
    'Meganobz': [[3, 105], [6, 210]],
    'Warbikers': [[3, 75], [6, 140]],
    'Killa Kans': [[3, 130], [6, 275]]
  };

  var ALT = {
    'Mek': {
      sq: [
        { n: 'Killsaw', rep: ['Wrench'], w: ['Killsaw|m||2|4|12|-3|2|'] }
      ]
    },
    'Warboss': {
      sq: [
        { n: 'Big Choppa', rep: ['Power Klaw'], w: ['Big Choppa|m||5|2|7|-1|2|'] }
      ]
    },
    'Big Mek': {
      sq: [
        { n: 'Drilla & Traktor Blasta', rep: ['Kustom Mega-blasta', 'Power Klaw'], w: ['Traktor Blasta|r|36|1|5|10|-2|D6+1|', 'Drilla|m||2|3|12|-3|3|'] }
      ]
    },
    'Big Mek in Mega Armour': {
      sq: [
        { n: 'Tellyport Blasta & Killsaw', rep: ['Kustom Mega-blasta', 'Power Klaw'], w: ['Tellyport Blasta|r|12|3|5|8|-1|3|BL', 'Killsaw|m||3|4|12|-3|2|'] }
      ]
    },
    'Boyz Mob': {
      sq: [
        {
          n: 'Shoota & Close Combat Weapon',
          rep: ['Slugga', 'Choppa'],
          w: ['Shoota|r|18|2|5|4|0|1|RF', 'Close Combat Weapon|m||2|3|4|0|1|']
        }
      ],
      md: [
        {
          g: 'Heavy Gun (1 per 10 Boyz)',
          cap: 1,
          o: [
            { n: 'Rokkit Launcha', slot: 'r', w: ['Rokkit Launcha|r|24|1|5|9|-2|3|BL'] },
            { n: 'Big Shoota', slot: 'r', w: ['Big Shoota|r|36|3|5|5|0|1|RF'] },
            { n: 'Burna', slot: 'r', w: ['Burna|r|12|D6|?|4|0|1|Torrent, Ignores Cover'] }
          ]
        },
        {
          g: 'Boss Nob',
          cap: 1,
          o: [
            { n: 'Boss Nob Power Klaw', slot: 'm', w: ['Boss Nob Power Klaw|m||3|4|9|-2|2|'] },
            { n: 'Boss Nob Big Choppa', slot: 'm', w: ['Boss Nob Big Choppa|m||4|3|7|-1|2|'] }
          ]
        }
      ]
    },
    'Beast Snagga Boyz': {
      md: [
        {
          g: 'Heavy Gun (1 per 10 Boyz)',
          cap: 1,
          o: [
            { n: 'Thump Gun', slot: 'r', w: ['Thump Gun|r|18|D3|5|6|0|2|BL'] }
          ]
        }
      ]
    },
    'Nobz': {
      md: [
        {
          g: 'Each model chooses its melee weapon (default Kustom Krumpas)',
          cap: 5,
          o: [
            { n: 'Big Choppa', slot: 'm', w: ['Big Choppa|m||4|3|7|-1|2|'] },
            { n: 'Paired Krumpas', slot: 'm', w: ['Paired Krumpas|m||4|3|10|-2|2|'] }
          ]
        }
      ]
    },
    'Meganobz': {
      md: [
        {
          g: 'Each model chooses its weapon (default Kustom Shoota & Power Klaw)',
          cap: 3,
          o: [
            { n: 'Twin Killsaws', slot: 'rm', w: ['Twin Killsaws|m||3|4|12|-3|2|'] },
            { n: 'Kombi-weapon & Power Klaw', slot: 'r', w: ['Kombi-weapon|r|24|1|5|4|0|1|RF AT DW'] }
          ]
        }
      ]
    },
    'Burna Boyz': {
      md: [
        {
          g: 'Spanner (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Kustom Mega-blasta', slot: 'r', w: ['Kustom Mega-blasta|r|24|3|5|9|-2|D6|HZ'] },
            { n: 'Rokkit Launcha', slot: 'r', w: ['Rokkit Launcha|r|24|1|5|9|-2|3|BL'] }
          ]
        }
      ]
    },
    'Lootas': {
      md: [
        {
          g: 'Spanner (1 per 5 models)',
          cap: 1,
          o: [
            { n: 'Kustom Mega-blasta', slot: 'r', w: ['Kustom Mega-blasta|r|24|3|5|9|-2|D6|HZ'] },
            { n: 'Rokkit Launcha', slot: 'r', w: ['Rokkit Launcha|r|24|1|5|9|-2|3|BL'] }
          ]
        }
      ]
    },
    'Stormboyz': {
      md: [
        {
          g: 'Boss Nob',
          cap: 1,
          o: [
            { n: 'Boss Nob Power Klaw', slot: 'm', w: ['Boss Nob Power Klaw|m||3|4|9|-2|2|'] }
          ]
        }
      ]
    },
    'Battlewagon': {
      sq: [
        { n: 'Zzap Gun', rep: ['Killcannon'], w: ['Zzap Gun|r|36|1|5|10|-3|D6+2|'] },
        { n: 'Kannon', rep: ['Killcannon'], w: ['Kannon|r|36|D6|5|9|-2|D3|BL'] }
      ],
      md: [
        {
          g: "'Ard Case (Sv 2+, removes Firing Deck)",
          cap: 1,
          o: [
            { n: "'Ard Case", slot: 'x', w: [] }
          ]
        }
      ]
    },
    'Gunwagon': {
      sq: [
        { n: 'Da Boomer', rep: ['Killcannon'], w: ['Da Boomer|r|36|2D6|5|10|-2|3|BL'] },
        { n: 'Zzap Gun', rep: ['Killcannon'], w: ['Zzap Gun|r|36|1|5|10|-3|D6+2|'] }
      ]
    },
    'Deff Dread': {
      sq: [
        {
          n: 'Dread Klaws & Rokkits',
          rep: ['Dread Klaw'],
          w: ['Dread Klaw|m||4|3|12|-2|3|', 'Rokkit Launchas|r|24|2|5|9|-2|3|BL']
        },
        {
          n: 'Dread Klaws & Skorchas',
          rep: ['Dread Klaw'],
          w: ['Dread Klaw|m||4|3|12|-2|3|', 'Skorchas|r|12|2D6|?|5|-1|1|Torrent, Ignores Cover']
        }
      ]
    },
    'Killa Kans': {
      sq: [
        { n: 'Rokkit Launchas', rep: ['Kan Blasta'], w: ['Rokkit Launcha|r|24|1|4|9|-2|3|BL'] },
        { n: 'Skorchas', rep: ['Kan Blasta'], w: ['Skorcha|r|12|D6|?|5|-1|1|Torrent, Ignores Cover'] },
        { n: 'Grotzookas', rep: ['Kan Blasta'], w: ['Grotzooka|r|18|D3+3|4|6|0|1|BL Ignores Cover'] }
      ]
    },
    'Mek Gunz': {
      sq: [
        { n: 'Bubblechukka', rep: ['Smasha Gun'], w: ['Bubblechukka|r|48|D6|4|9|-2|3|BL'] },
        { n: 'Kustom Mega-kannon', rep: ['Smasha Gun'], w: ['Kustom Mega-kannon|r|36|D6|4|12|-2|D6|BL HZ'] },
        { n: 'Traktor Kannon', rep: ['Smasha Gun'], w: ['Traktor Kannon|r|48|1|4|10|-2|D6+1|DW'] }
      ]
    }
  };

  var CAP = {
    'Trukk': 12,
    'Battlewagon': 22,
    'Gorkanaut': 12,
    'Morkanaut': 12,
    'Stompa': 22,
    'Kill Rig': 11,
    'Hunta Rig': 22,
    "Big'ed Bossbunka": 11
  };

  var FDECK = {
    'Trukk': 12,
    'Battlewagon': 22,
    'Kill Rig': 11,
    'Hunta Rig': 11,
    "Big'ed Bossbunka": 11
  };

  // Rectangular hull & rig footprints (round-base Walkers Deff Dread, Killa Kans, Dakkarig, Nauts, Stompa stay circular)
  var V_DIM = {
    'Trukk': { l: 5.5, w: 3 },
    'Battlewagon': { l: 6.5, w: 3.5 },
    'Gunwagon': { l: 6.5, w: 3.5 },
    'Mek Gunz': { l: 3.3, w: 2.6 },
    'Kill Rig': { l: 6.7, w: 3.7 },
    'Hunta Rig': { l: 6.7, w: 3.7 },
    'Rukkatrukk Squigbuggies': { l: 5.9, w: 3.6 },
    'Megatrakk Scrapjet': { l: 5.9, w: 3.6 },
    'Warbuggies': { l: 5.9, w: 3.6 },
    'Dakkajet': { l: 4.7, w: 3.6 },
    'Burna-bommer': { l: 4.7, w: 3.6 },
    'Blitza-bommer': { l: 4.7, w: 3.6 },
    "Big'ed Bossbunka": { l: 4.5, w: 4.5 }
  };

  var ARMYRULE = {
    t: 'Waaagh! and Riled Up',
    d: 'Waaagh!: friendly Orks units may re-roll Advance rolls for the whole battle. Riled Up: in your Command Phase an Orks Character may make its attached unit Riled Up until your next Command Phase. The unit can charge after Advancing, its ranged weapons gain Assault, and all its models get a 5+ Invulnerable Save.'
  };

  var DEEP_STRIKE = ['Stormboyz', 'Deffkoptas'];

  var INFILTRATORS = ['Boss Snikrot', 'Kommandos'];

  var FNP = {
    'Mozrog Skragbad': 4,
    'Beastboss on Squigosaur': 5,
    'Painboy': 5,
    'Painboss': 5
  };

  var FNP_MW = {
    'Warboss in Mega Armour': 4
  };

  var ROLES = {
    screen: ['Gretchin', 'Runtherd', 'Zodgrod Wortsnagga'],
    artillery: ['Mek Gunz'],
    gunline: [
      'Lootas',
      'Tankbustas',
      'Flash Gitz',
      'Big Mek with Shokk Attack Gun',
      'Big Mek Dakkarig',
      'Mek',
      'Weirdboy',
      'Wurrboy',
      'Rukkatrukk Squigbuggies',
      'Megatrakk Scrapjet',
      'Warbuggies',
      'Gunwagon',
      'Dakkajet',
      'Burna-bommer',
      'Blitza-bommer',
      "Big'ed Bossbunka"
    ]
  };

  // Canonical general.js role classification ('melee' | 'hybrid' | 'gunline' | 'artillery' | 'transport' | 'screen' | 'aircraft')
  var AI_ROLE = {
    'Ghazghkull Thraka': 'melee',
    'Boss Snikrot': 'melee',
    'Mozrog Skragbad': 'melee',
    'Nazdreg': 'hybrid',
    'Zodgrod Wortsnagga': 'screen',
    'Warboss': 'melee',
    'Warboss in Mega Armour': 'melee',
    'Bigboss': 'melee',
    'Bannernob': 'melee',
    'Beastboss': 'melee',
    'Beastboss on Squigosaur': 'melee',
    'Big Mek': 'hybrid',
    'Big Mek in Mega Armour': 'hybrid',
    'Big Mek with Shokk Attack Gun': 'gunline',
    'Big Mek Dakkarig': 'gunline',
    'Deffkilla Wartrike': 'melee',
    'Mek': 'gunline',
    'Painboy': 'melee',
    'Painboss': 'melee',
    'Runtherd': 'screen',
    'Weirdboy': 'gunline',
    'Wurrboy': 'gunline',
    'Boyz Mob': 'melee',
    'Beast Snagga Boyz': 'melee',
    'Gretchin': 'screen',
    'Nobz': 'melee',
    'Meganobz': 'melee',
    'Breaka Boyz': 'melee',
    'Burna Boyz': 'hybrid',
    'Kommandos': 'melee',
    'Flash Gitz': 'gunline',
    'Lootas': 'gunline',
    'Tankbustas': 'gunline',
    'Stormboyz': 'melee',
    'Squighog Boyz': 'melee',
    'Rukkatrukk Squigbuggies': 'gunline',
    'Kill Rig': 'transport',
    'Hunta Rig': 'transport',
    'Warbikers': 'hybrid',
    'Deffkoptas': 'hybrid',
    'Wartrakks': 'hybrid',
    'Warbuggies': 'gunline',
    'Megatrakk Scrapjet': 'gunline',
    'Gorkanaut': 'hybrid',
    'Morkanaut': 'hybrid',
    'Stompa': 'hybrid',
    'Deff Dread': 'melee',
    'Killa Kans': 'hybrid',
    'Mek Gunz': 'artillery',
    'Trukk': 'transport',
    'Battlewagon': 'transport',
    'Gunwagon': 'gunline',
    'Dakkajet': 'aircraft',
    'Burna-bommer': 'aircraft',
    'Blitza-bommer': 'aircraft',
    "Big'ed Bossbunka": 'gunline'
  };

  /* ---- Helpers ---- */

  function isOrkArmy(army) {
    return !!(army && (army.f === 'orcs' || army.f === 'orks'));
  }

  function hasDet(armSide, detName) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function isKultUnit(u, armSide) {
    return !!(u && isOrkArmy(armSide) && hasDet(armSide, 'Kult of Speed') &&
      /Mounted|Vehicle/.test(u.kw || '') && !/Walker/.test(u.kw || ''));
  }

  function orkRadius(kw, nm) {
    if (nm === 'Stompa') return 3.4;
    if (nm === 'Gorkanaut' || nm === 'Morkanaut') return 2.2;
    if (nm === 'Deff Dread' || nm === 'Big Mek Dakkarig' || nm === 'Killa Kans') return 1.25;
    if (/Titanic|Aircraft/.test(kw || '')) return 3;
    if (/Walker|Transport|Vehicle|Monster|Fortification/.test(kw || '')) return 1.5;
    if (/Mounted/.test(kw || '')) return 1.2;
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
      if (isMW && (u.name === 'Warboss in Mega Armour' || u.ldr === 'Warboss in Mega Armour')) {
        best = best ? Math.min(best, 4) : 4;
      }
      if (u.name === 'Mozrog Skragbad' || u.ldr === 'Mozrog Skragbad') {
        best = best ? Math.min(best, 4) : 4;
      }
      if (u.ldr === 'Painboy' || u.name === 'Painboy' || u.ldr === 'Painboss' || u.name === 'Painboss' ||
          u.name === 'Beastboss on Squigosaur' || u.ldr === 'Beastboss on Squigosaur') {
        best = best ? Math.min(best, 5) : 5;
      }
      return best;
    },

    onFightsFirst: function () {
      return false;
    },

    // Runt Swarm: Gretchin and Killa Kans gain +1 OC while Riled Up
    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var armU = ctx.arm && ctx.arm[u.p];
      if (isOrkArmy(armU) && hasDet(armU, 'Runt Swarm') && u.ru && /^(Gretchin|Killa Kans)$/.test(u.name)) {
        return oc + 1;
      }
      return oc;
    },

    onMoveMod: function () {
      return 0;
    },

    onAdvanceMod: function () {
      return 0;
    },

    canAdvanceReroll: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return isOrkArmy(armU);
    },

    canShootAfterAdvance: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return !!(u && (u.ru || isKultUnit(u, armU)));
    },

    canShootAfterFallBack: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return isKultUnit(u, armU);
    },

    canChargeAfterAdvance: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return !!(u && (u.ru || isKultUnit(u, armU)));
    },

    canChargeAfterFallBack: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return isKultUnit(u, armU);
    },

    onChargeMod: function (u) {
      if (!u) return 0;
      if (u.name === 'Breaka Boyz' || u.name === 'Beastboss on Squigosaur' || u.ldr === 'Beastboss on Squigosaur') {
        return 1;
      }
      return 0;
    },

    canChargeReroll: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return !!(u && isOrkArmy(armU) && hasDet(armU, 'Da Big Hunt') && /Beast Snagga/.test(u.kw || ''));
    },

    canEmbark: function (u, transport) {
      if (!u || !transport) return true;
      if (/^(Kill Rig|Hunta Rig)$/.test(transport.name)) {
        return /Infantry/.test(u.kw || '') && /Beast Snagga/.test(u.kw || '');
      }
      return /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || '');
    },

    canAssaultDisembark: function (transport) {
      return !!(transport && /^(Battlewagon|Gorkanaut|Morkanaut|Stompa)$/.test(transport.name) &&
        transport.mv && transport.mv.moved && transport.mv.type === 'Normal');
    },

    // Lone Operative (>12"): solo Boss Snikrot, and solo Ghazghkull Thraka within 3" of friendly Orks Infantry
    onTargetFilter: function (u, t, w, d, ctx) {
      if (!t || d <= 12 + 1e-9) return true;
      if (t.name === 'Boss Snikrot') return false;
      if (t.name === 'Ghazghkull Thraka' && ctx && typeof ctx.ed === 'function') {
        var nearLadz = (ctx.units || []).some(function (z) {
          return z.p === t.p && z.id !== t.id && z.status === 'placed' && /Infantry/.test(z.kw || '') &&
            (z.models || []).some(function (m) {
              return m.placed !== false && (t.models || []).some(function (gm) {
                return gm.placed !== false && ctx.ed(m, gm) <= 3 + 1e-9;
              });
            });
        });
        if (nearLadz) return false;
      }
      return true;
    },

    onStickyObjective: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      if (isOrkArmy(armU) && u.name === 'Boyz Mob' && !u.bs) {
        return 'Boyz Mob (Get Da Good Bitz)';
      }
      return '';
    },

    onPostCharge: function () {
      return null;
    },

    onStratCost: function (u, stratId, baseCost) {
      return baseCost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var armT = ctx && ctx.arm && ctx.arm[t.p];
      var uOrk = isOrkArmy(armU);
      var tOrk = isOrkArmy(armT);
      if (!uOrk && !tOrk && u.mekBuff == null && u.squigged == null) return R;

      var tNo = ctx && typeof ctx.tNo === 'function' ? ctx.tNo() : (ctx && ctx.tNo != null ? ctx.tNo : 0);
      var ed = ctx && ctx.ed;
      var units = (ctx && ctx.units) || [];
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      var kw = w.kw || '';

      var ch = (R.ch || []).slice();
      var cw = (R.cw || []).slice();
      var cs = (R.cs || []).slice();
      var hm = R.hm || 0;
      var wm = R.wm || 0;
      var r1 = !!R.r1;
      var rha = !!R.rha;
      var wr1 = !!R.wr1;
      var lh = !!R.lh;
      var dw = !!R.dw;
      var dm = !!R.dm;
      var sh1 = R.sh || 0;
      var ap = R.ap || 0;
      var inv = R.inv != null ? R.inv : 9;
      var cv = R.cv || 0;
      var ignoresCover = !!R.ignoresCover;
      var anti = R.anti || 0;
      var hz = R.hz || 0;
      var hzt = R.hzt || 1;
      var usd6 = !!R.usd6;
      var bb = !!R.bb;
      var pr = !!R.pr;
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
      }

      // Mekaniak buff on friendly Vehicle & Squig Barrage debuff on enemy
      if (u.mekBuff != null && tNo <= u.mekBuff + 1) {
        hm += 1;
        ch.push(['ok', 'Mekaniak: a Mek worked on this Vehicle, so +1 to Hit.']);
      }
      if (u.squigged != null && tNo <= u.squigged + 1 && !/Monster|Vehicle/.test(u.kw || '')) {
        hm -= 1;
        ch.push(['bad', 'Squig Barrage: -1 to Hit until the Ork player\u2019s next turn.']);
      }

      if (uOrk) {
        // Fallback AV4 check for Breaka Boyz Smash Hammer
        if (/\bAV4\b/.test(kw) && /Vehicle/i.test(t.kw || '')) {
          anti = anti ? Math.min(anti, 4) : 4;
          cw.push(['ok', 'Anti-Vehicle 4+: an unmodified Wound roll of 4+ scores a Critical Wound.']);
        }

        if (me && u.ldr === 'Warboss') {
          hm += 1;
          ch.push(['ok', 'Da Boss is Watchin\u2019: +1 to Hit rolls in melee.']);
        }
        if (me && u.ldr === 'Beastboss' && u.name === 'Beast Snagga Boyz') {
          hm += 1;
          ch.push(['ok', 'Dodge Dis! (Beastboss): +1 to Hit rolls in melee.']);
        }
        if (me && u.ldr === 'Deffkilla Wartrike' && u.name === 'Warbikers') {
          hm += 1;
          ch.push(['ok', 'Speedboss (Deffkilla Wartrike): +1 to Hit rolls in melee.']);
        }
        if (me && u.name === 'Gorkanaut') {
          r1 = true;
          ch.push(['ok', 'Big an\u2019 Stompy: re-roll Hit rolls of 1 in melee.']);
        }

        // Prophet of da Great Waaagh! (Ghazghkull self, attached, or 6" Aura for friendly Orks)
        var nearGhaz = u.name === 'Ghazghkull Thraka' || u.ldr === 'Ghazghkull Thraka' ||
          (typeof ed === 'function' && units.some(function (z) {
            return z.p === u.p && z.status === 'placed' &&
              (z.name === 'Ghazghkull Thraka' || z.ldr === 'Ghazghkull Thraka') &&
              (z.models || []).some(function (gm) {
                return gm.placed !== false && (u.models || []).some(function (um) {
                  return um.placed !== false && ed(um, gm) <= 6 + 1e-9;
                });
              });
          }));
        if (me && nearGhaz) {
          hm += 1;
          wm += 1;
          pr = true;
          ch.push(['ok', 'Prophet of da Great Waaagh!: +1 to Hit rolls in melee.']);
          cw.push(['ok', 'Prophet of da Great Waaagh!: +1 to Wound rolls in melee.']);
        }

        if (u.ldr === 'Zodgrod Wortsnagga' && u.name === 'Gretchin') {
          hm += 1;
          wm += 1;
          ch.push(['ok', 'Super Runts (Zodgrod): +1 to Hit rolls.']);
          cw.push(['ok', 'Super Runts (Zodgrod): +1 to Wound rolls.']);
        }
        if (sh && u.ldr === 'Big Mek') {
          r1 = true;
          ch.push(['ok', 'More Dakka (Big Mek): re-roll Hit rolls of 1 in Shooting.']);
        }

        // 11e Ignores Cover: clear cv & set ignoresCover without adding +1 to Hit
        if (sh && (u.name === 'Nazdreg' || u.ldr === 'Nazdreg')) {
          ignoresCover = true;
          if (cv) {
            cv = 0;
            ch.push(['ok', 'Da Flashiest Git (Nazdreg): ranged attacks ignore Benefit of Cover.']);
          }
        }
        if (sh && u.ldr === 'Big Mek with Shokk Attack Gun') {
          ignoresCover = true;
          if (cv) {
            cv = 0;
            ch.push(['ok', 'More Dakka (Shokk Attack Gun): ranged attacks ignore Benefit of Cover.']);
          }
          if (u.ru) {
            sh1 = Math.max(sh1, 1);
            ch.push(['ok', 'More Dakka (Riled Up): ranged attacks gain Sustained Hits 1.']);
          }
        }

        if (u.name === 'Beast Snagga Boyz' && /Monster|Vehicle/i.test(t.kw || '')) {
          rha = true;
          ch.push(['ok', 'Monster Hunters: re-roll Hit rolls against Monster and Vehicle units.']);
        }
        if (sh && u.name === 'Tankbustas' && /Monster|Vehicle/i.test(t.kw || '')) {
          hm += 1;
          ch.push(['ok', 'Tank Hunters (Tankbustas): +1 to Hit against Monster or Vehicle targets.']);
        }
        if (me && u.name === 'Boyz Mob' && u.chg) {
          lh = true;
          ch.push(['ok', 'Tide of Muscle: Boyz melee attacks gain Lethal Hits after charging.']);
        }
        if (u.name === 'Burna Boyz' && dmin <= 6 + 1e-9) {
          wr1 = true;
          cw.push(['ok', 'Pyromaniaks (Burna Boyz): re-roll Wound rolls of 1 within 6 Units.']);
        }
        if (me && u.name === 'Squighog Boyz' && u.chg) {
          dm = true;
          ch.push(['ok', 'Brutal Impact (Squighog Boyz): +1 Damage on melee attacks after charging.']);
        }

        // Flash Gitz: Gun-crazy Show-offs (+1 Attack with Snazzgun against closest eligible target)
        if (sh && u.name === 'Flash Gitz' && w.n === 'Snazzgun' && Array.isArray(models) && typeof ed === 'function' && dmin < Infinity) {
          var isClosest = !units.some(function (other) {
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
          if (isClosest) {
            models = models.map(function (entry) {
              return Object.assign({}, entry, { b: (entry.b || 0) + 1 });
            });
            ch.push(['ok', 'Gun-crazy Show-offs (Flash Gitz): +1 Attack against closest eligible target.']);
          }
        }

        if (w.n === "'Urty syringe" && !/Vehicle/.test(t.kw || '')) {
          dw = true;
          usd6 = true;
          cw.push(['ok', '\u2019Urty syringe: an unmodified Wound roll of 6 inflicts D6 Mortal Wounds (no save) on a non-Vehicle target.']);
        }

        // Ork Detachments
        if (me && hasDet(armU, 'War Horde')) {
          sh1 = Math.max(sh1, 1);
          ch.push(['ok', 'Get Stuck In! (War Horde): melee weapons gain Sustained Hits 1.']);
        }
        if (me && hasDet(armU, 'Green Tide')) {
          if (/Boyz/.test(u.kw || '') || u.name === 'Boyz Mob') {
            sh1 = Math.max(sh1, 1);
            ch.push(['ok', 'Mob-handed Brutality (Green Tide): Boyz melee weapons gain Sustained Hits 1.']);
          }
          if (/Infantry/.test(u.kw || '') && !/Vehicle/.test(t.kw || '') && u.chg) {
            lh = true;
            ch.push(['ok', 'Mob-handed Brutality (Green Tide): Infantry melee attacks gain Lethal Hits after charging.']);
          }
        }
        if (me && hasDet(armU, 'Bully Boyz')) {
          if (/^(Nobz|Meganobz)$/.test(u.name)) {
            sh1 = Math.max(sh1, 1);
            ch.push(['ok', 'Displays of Savagery (Bully Boyz): melee weapons gain Sustained Hits 1.']);
          }
          if (u.ru && /Elite|Character/.test(u.kw || '')) {
            hm += 1;
            bb = true;
            ch.push(['ok', 'Bully Boyz: +1 to Hit in melee (Riled Up Elite or Character).']);
          }
        }
        if (sh && hasDet(armU, 'Dread Mob') && /Vehicle|Walker/.test(u.kw || '')) {
          dm = true;
          if (!hz) {
            hz = 1;
            hzt = 1;
          }
          ch.push(['ok', 'Try Dat Button! (Dread Mob): +1 Damage (roll 1D6 after shooting; on 1 suffer 1 MW).']);
        }
        if (hasDet(armU, 'Da Big Hunt') && /Beast Snagga/.test(u.kw || '') && /Monster|Vehicle/.test(t.kw || '')) {
          ap += 1;
          cs.push(['ok', 'Da Hunt Is On (Da Big Hunt): Beast Snagga attacks improve AP by 1 against Monster/Vehicle.']);
        }
        if (me && hasDet(armU, 'Brute Bosses') && u.ru && (/Warboss/.test(u.kw || '') || /^(Nobz|Meganobz)$/.test(u.name))) {
          wm += 1;
          cw.push(['ok', 'Biggest & Da Best (Brute Bosses): +1 to Wound in melee while Riled Up.']);
        }
        if (hasDet(armU, 'Wreckas') && /^(Tankbustas|Breaka Boyz)$/.test(u.name) && /Vehicle|Fortification/.test(t.kw || '')) {
          wm += 1;
          cw.push(['ok', 'Wreckin\u2019 Crew (Wreckas): +1 to Wound against Vehicle/Fortification targets.']);
        }
        if (sh && hasDet(armU, 'Shoota Boyz') && u.ru && (/Boyz/.test(u.kw || '') || u.name === 'Boyz Mob')) {
          ignoresCover = true;
          if (cv) {
            cv = 0;
            ch.push(['ok', 'More Dakka! (Shoota Boyz): Boyz ranged weapons ignore Cover while Riled Up.']);
          }
        }
        if (sh && hasDet(armU, 'Madcap Meks') && (/Walker/.test(u.kw || '') || /Mek/.test(u.name))) {
          r1 = true;
          ch.push(['ok', 'Kustom Jobz (Madcap Meks): re-roll Hit rolls of 1 in Shooting.']);
        }
      }

      // Defender rules (when target is Orks)
      if (tOrk) {
        if (sh && (t.name === 'Boss Snikrot' || t.name === 'Kommandos')) {
          hm -= 1;
          ch.push(['bad', 'Stealth (' + t.name + '): incoming ranged attacks suffer -1 to Hit.']);
        }
        if (sh && (t.name === 'Big Mek in Mega Armour' || t.ldr === 'Big Mek in Mega Armour') && inv > 4) {
          inv = 4;
          cs.push(['ok', 'Kustom Force Field (Big Mek in Mega Armour): 4+ Invulnerable Save against ranged attacks.']);
        }
        if (t.ru && inv > 5) {
          inv = 5;
          cs.push(['ok', 'Riled Up: 5+ Invulnerable Save.']);
        }
      }

      var sn = R.sv != null ? Math.min(R.sv + ap, inv) : R.sn;
      var snG = R.mk ? R.snG : sn;

      return Object.assign({}, R, {
        models: models,
        hm: hm,
        wm: wm,
        r1: r1,
        rha: rha,
        wr1: wr1,
        lh: lh,
        dw: dw,
        dm: dm,
        sh: sh1,
        ap: ap,
        inv: inv,
        cv: cv,
        ignoresCover: ignoresCover,
        anti: anti,
        sn: sn,
        snG: snG,
        hz: hz,
        hzt: hzt,
        usd6: usd6,
        bb: bb,
        pr: pr,
        ch: ch,
        cw: cw,
        cs: cs
      });
    }
  };

  /* ---- Register Faction ---- */

  WH.registerFaction('orcs', {
    name: 'Orks',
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
    rad: orkRadius,
    radiusFn: orkRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: {},
    fnp: FNP,
    fnpMW: FNP_MW,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  /* ---- Fallback AI Profiles (only registered if dedicated js/ai/orks.js has not already registered them) ---- */

  function registerFallbackAI(profileId, def) {
    if (WH.aiProfiles && WH.aiProfiles.orcs && WH.aiProfiles.orcs[profileId]) return;
    WH.registerAI('orcs', profileId, def);
  }

  var greenTideProfile = {
    label: 'Green Tide Rush (Horde Pressure & Objective Flood)',
    preferredDetachments: ['Green Tide', 'War Horde', 'Bully Boyz', 'Brute Bosses', 'Wreckas'],
    roleWeights: {
      melee: 1.45,
      transport: 1.25,
      screen: 1.15,
      hybrid: 1.15,
      gunline: 0.85,
      artillery: 0.75,
      aircraft: 0.9
    },
    advanceBias: 1.4,
    stageInCover: 1.05,
    objectiveBias: 1.3,
    deploy: {
      forwardUnits: [
        'Boyz Mob',
        'Beast Snagga Boyz',
        'Nobz',
        'Meganobz',
        'Breaka Boyz',
        'Warboss',
        'Painboy',
        'Ghazghkull Thraka',
        'Trukk',
        'Battlewagon'
      ],
      backlineUnits: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Mek', 'Mek Gunz'],
      screenUnits: ['Gretchin', 'Runtherd'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz'],
      transportPairs: {
        'Battlewagon': ['Nobz', 'Meganobz', 'Breaka Boyz', 'Ghazghkull Thraka', 'Warboss in Mega Armour'],
        'Gorkanaut': ['Nobz', 'Meganobz', 'Breaka Boyz', 'Warboss in Mega Armour'],
        'Morkanaut': ['Nobz', 'Meganobz', 'Flash Gitz', 'Big Mek in Mega Armour'],
        'Trukk': ['Boyz Mob', 'Breaka Boyz', 'Burna Boyz', 'Warboss', 'Painboy', 'Mek']
      }
    },
    command: {
      riledUpMaxEnemyDist: 18,
      riledUpTargets: ['Boyz Mob', 'Beast Snagga Boyz', 'Nobz', 'Meganobz', 'Breaka Boyz'],
      prioritizeGretchinHomeObjective: true
    },
    movement: {
      advanceInfantryAboveDist: 9,
      rerollAdvanceMax: 3,
      disembarkEnemyDist: 11,
      riledUpDisembarkDist: 14,
      battlewagonAssaultDisembarkDist: 12,
      stageInRuinsAboveDist: 11,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 3.0,
      targetPriority: ['Vehicle', 'Monster', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 11,
      greenTideMaxDist: 11,
      defaultMaxDist: 10,
      priorityOrder: [
        'Ghazghkull Thraka',
        'Warboss in Mega Armour',
        'Meganobz',
        'Breaka Boyz',
        'Nobz',
        'Boyz Mob',
        'Warboss'
      ]
    }
  };

  registerFallbackAI('green-tide', greenTideProfile);
  registerFallbackAI('default', greenTideProfile);

  registerFallbackAI('dread-mech', {
    label: 'Dread Mob & Mek Dakka (Nauts, Walkers & Big Meks)',
    preferredDetachments: ['Dread Mob', 'Madcap Meks', 'Shoota Boyz', 'Runt Swarm'],
    roleWeights: {
      gunline: 1.4,
      hybrid: 1.35,
      melee: 1.1,
      transport: 1.05,
      screen: 1.1,
      artillery: 1.25,
      aircraft: 0.95
    },
    advanceBias: 0.9,
    stageInCover: 1.15,
    objectiveBias: 1.05,
    deploy: {
      forwardUnits: [
        'Gorkanaut',
        'Morkanaut',
        'Deff Dread',
        'Killa Kans',
        'Stompa',
        'Battlewagon',
        'Meganobz',
        'Big Mek in Mega Armour',
        'Mek'
      ],
      backlineUnits: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Mek Gunz', 'Big Mek with Shokk Attack Gun', 'Gunwagon'],
      screenUnits: ['Gretchin', 'Boyz Mob'],
      reservesUnits: ['Stormboyz', 'Deffkoptas'],
      preferRuinsFor: ['Lootas', 'Tankbustas', 'Flash Gitz', 'Big Mek with Shokk Attack Gun'],
      transportPairs: {
        'Gorkanaut': ['Meganobz', 'Nobz', 'Breaka Boyz'],
        'Morkanaut': ['Meganobz', 'Flash Gitz', 'Big Mek in Mega Armour'],
        'Battlewagon': ['Meganobz', 'Big Mek in Mega Armour', 'Nobz'],
        'Trukk': ['Tankbustas', 'Lootas', 'Boyz Mob', 'Mek']
      }
    },
    command: {
      riledUpMaxEnemyDist: 15,
      riledUpTargets: ['Meganobz', 'Nobz', 'Boyz Mob'],
      prioritizeGretchinHomeObjective: true
    },
    movement: {
      advanceInfantryAboveDist: 12,
      rerollAdvanceMax: 3,
      escortVehiclesWithMekWithin: 3,
      holdFiringDeckUntilDist: 24,
      stageInRuinsAboveDist: 11,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.5,
      targetPriority: ['Vehicle', 'Titanic', 'Monster', 'Elite', 'Infantry']
    },
    charge: {
      maxChargeDist: 9,
      priorityOrder: ['Stompa', 'Gorkanaut', 'Morkanaut', 'Deff Dread', 'Killa Kans', 'Meganobz']
    }
  });

  registerFallbackAI('squig-stampede', {
    label: 'Da Big Hunt & Squig Stampede (Squighogs, Rigs & Speed Freeks)',
    preferredDetachments: ['Da Big Hunt', 'Kult of Speed', 'War Horde'],
    roleWeights: {
      melee: 1.45,
      transport: 1.35,
      hybrid: 1.25,
      screen: 1.0,
      gunline: 0.95,
      artillery: 0.7,
      aircraft: 1.0
    },
    advanceBias: 1.5,
    stageInCover: 0.85,
    objectiveBias: 1.15,
    deploy: {
      forwardUnits: [
        'Squighog Boyz',
        'Mozrog Skragbad',
        'Beastboss on Squigosaur',
        'Kill Rig',
        'Hunta Rig',
        'Beast Snagga Boyz',
        'Beastboss',
        'Warbikers',
        'Deffkilla Wartrike',
        'Trukk'
      ],
      backlineUnits: ['Rukkatrukk Squigbuggies', 'Lootas', 'Tankbustas', 'Mek'],
      screenUnits: ['Gretchin'],
      reservesUnits: ['Deffkoptas', 'Stormboyz'],
      preferRuinsFor: ['Lootas', 'Tankbustas'],
      transportPairs: {
        'Kill Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        'Hunta Rig': ['Beast Snagga Boyz', 'Beastboss', 'Painboss', 'Wurrboy'],
        'Trukk': ['Boyz Mob', 'Warboss', 'Painboy']
      }
    },
    command: {
      riledUpMaxEnemyDist: 20,
      riledUpTargets: ['Beast Snagga Boyz', 'Nobz', 'Boyz Mob'],
      prioritizeGretchinHomeObjective: true
    },
    movement: {
      advanceInfantryAboveDist: 8,
      advanceCavalryAndVehicles: true,
      rerollAdvanceMax: 3,
      disembarkEnemyDist: 12,
      battlewagonAssaultDisembarkDist: 12,
      stageInRuinsAboveDist: 12,
      aggressiveDeepStrikeRound: 2
    },
    shooting: {
      focusObjectivesMultiplier: 2.8,
      targetPriority: ['Monster', 'Vehicle', 'Transport', 'Infantry', 'Character']
    },
    charge: {
      maxChargeDist: 11,
      priorityOrder: [
        'Mozrog Skragbad',
        'Beastboss on Squigosaur',
        'Squighog Boyz',
        'Kill Rig',
        'Beastboss',
        'Beast Snagga Boyz',
        'Warbikers'
      ]
    }
  });
})(typeof globalThis !== 'undefined' ? globalThis : window);
