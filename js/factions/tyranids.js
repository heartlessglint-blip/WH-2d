// js/factions/tyranids.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  if (typeof WH.registerFaction !== 'function' || !WH.factionUtils) {
    throw new Error('js/factions/tyranids.js requires js/registry.js to be loaded first.');
  }

  var U = WH.factionUtils;

  /* ---- 11th Edition Detachments & DP Costs ---- */

  var DETS = [
    'Invasion Fleet',
    'Subterranean Assault',
    'Crusher Stampede',
    'Vanguard Onslaught',
    'Synaptic Nexus',
    'Assimilation Swarm',
    'Unending Swarm',
    'Ambush Predators',
    'Talons of the Norn Queen',
    'Warrior Bioform Onslaught'
  ];

  var DPC = {
    'Invasion Fleet': 3,
    'Subterranean Assault': 3,
    'Crusher Stampede': 2,
    'Vanguard Onslaught': 2,
    'Synaptic Nexus': 2,
    'Assimilation Swarm': 2,
    'Unending Swarm': 2,
    'Ambush Predators': 1,
    'Talons of the Norn Queen': 1,
    'Warrior Bioform Onslaught': 1
  };

  var DET = {
    'Invasion Fleet': 'Hyper-adaptations',
    'Subterranean Assault': 'Surprise Assault',
    'Crusher Stampede': 'Enraged Behemoths',
    'Vanguard Onslaught': 'Questing Tendrils',
    'Synaptic Nexus': 'Synaptic Imperatives',
    'Assimilation Swarm': 'Feed the Swarm',
    'Unending Swarm': 'Insurmountable Odds',
    'Ambush Predators': 'Mindhunger',
    'Talons of the Norn Queen': 'Higher Imperatives',
    'Warrior Bioform Onslaught': 'Leader-beasts'
  };

  var DB = {
    'Invasion Fleet': 'Before the battle, select one Hyper-adaptation: Swarming Instincts (Sustained Hits 1 vs Infantry/Swarm), Hyper-Aggression (Lethal Hits vs Monster/Vehicle), or Hive Predators (Precision on Critical Hits vs Character units).',
    'Subterranean Assault': 'Tyranids models re-roll Hit rolls of 1. Mawloc and Trygon gain Burrower. When a Burrower arrives from Reserves, place a 40mm Tunnel Marker within 1" (>3" from enemies). Friendly Reserves may arrive wholly within 9" of a Tunnel Marker and >6" from enemies (enemies ending within 3" collapse it).',
    'Crusher Stampede': 'Tyranids Monsters gain +2 OC while undamaged and not Battle-shocked, +1 to Hit while below Starting Strength, and +1 to Wound while Below Half-strength.',
    'Vanguard Onslaught': 'Friendly Tyranids units can declare a Charge in a turn in which they Fell Back. Vanguard Invader units can also declare a Charge in a turn in which they Advanced.',
    'Synaptic Nexus': 'At the start of the battle round, select one once-per-battle Synaptic Imperative active for units within Synapse Range: Surging Vitality (+1" Advance & Charge), Synaptic Augmentation (5+ Invulnerable Save), or Goaded to Slaughter (+1 to Hit in melee).',
    'Assimilation Swarm': 'In your Command Phase, each Harvester unit within 6" of a controlled Objective Marker can regenerate 1 friendly Tyranids unit within 6": heal 1 model up to 3 W, return 1 destroyed Infantry model (W \u2264 4), or return D3+1 Endless Multitudes models.',
    'Unending Swarm': 'Endless Multitudes units gain enhanced swarm mobility: +2" Consolidate moves and once per Shooting phase when targeted, an Endless Multitudes unit that loses models may make a D6" Surge move toward the closest enemy.',
    'Ambush Predators': 'Deathleaper, Lictor, and Neurolictor units gain Deep Strike. Lictor and Neurolictor models re-roll Hit rolls of 1 when targeting Character units.',
    'Talons of the Norn Queen': 'Norn Emissary and Norn Assimilator units gain Protean Purpose: once per battle in your Command Phase, each Norn unit may select a new Singular Purpose objective or prey target.',
    'Warrior Bioform Onslaught': 'Tyranid Warriors with Ranged/Melee Bio-weapons gain Battleline. Tyranid Warriors, Tyranid Prime with Lash Whip, and Winged Tyranid Prime models have a 5+ Invulnerable Save.'
  };

  var HYPER_ADAPTATIONS = [
    ['Swarming Instincts', 'Attacks against enemy Infantry or Swarm units gain [Sustained Hits 1].'],
    ['Hyper-Aggression', 'Attacks against enemy Monster or Vehicle units gain [Lethal Hits].'],
    ['Hive Predators', 'Critical Hits against enemy Character units gain [Precision].']
  ];

  var SYNAPTIC_IMPERATIVES = {
    vitality: ['Surging Vitality', '+1 to Advance and Charge rolls while within Synapse Range.'],
    augmentation: ['Synaptic Augmentation', '5+ Invulnerable Save while within Synapse Range.'],
    slaughter: ['Goaded to Slaughter', '+1 to Hit rolls in melee while within Synapse Range.']
  };

  /* ---- Complete 11e Matched-Play Datasheets (50 Units) ---- */

  var UNITS = [
    // Epic Heroes
    'The Swarmlord|210|1|Monster, Character, Epic Hero, Psyker, Great Devourer, Synapse|M8 T10 Sv2+ W10 Ld7+ OC3',
    'Deathleaper|80|1|Infantry, Character, Epic Hero, Great Devourer, Vanguard Invader|M8 T6 Sv3+ W7 Ld7+ OC1',
    'Old One Eye|140|1|Monster, Character, Epic Hero, Great Devourer|M8 T9 Sv2+ W9 Ld8+ OC3',
    // TODO(11e-verify): Confirm exact W/T on The Red Terror from 11e Faction Pack p.8 (130 pts, Monster, Burrower, Vanguard Invader, Synapse)
    'The Red Terror|130|1|Monster, Character, Epic Hero, Mobile, Great Devourer, Burrower, Vanguard Invader, Synapse|M10 T8 Sv3+ W8 Ld8+ OC2',

    // Characters
    'Hive Tyrant|195|1|Monster, Character, Psyker, Great Devourer, Synapse|M8 T10 Sv2+ W10 Ld7+ OC3',
    'Winged Hive Tyrant|185|1|Monster, Character, Fly, Psyker, Great Devourer, Vanguard Invader, Synapse|M12 T9 Sv2+ W10 Ld7+ OC3',
    'Tervigon|175|1|Monster, Character, Psyker, Great Devourer, Synapse|M8 T11 Sv2+ W16 Ld7+ OC5',
    'Neurotyrant|105|1|Monster, Character, Fly, Psyker, Great Devourer, Synapse|M6 T8 Sv4+ W9 Ld7+ OC3',
    'Broodlord|85|1|Infantry, Character, Psyker, Great Devourer, Vanguard Invader, Synapse|M8 T5 Sv4+ W6 Ld7+ OC1',
    'Winged Tyranid Prime|65|1|Infantry, Character, Fly, Great Devourer, Vanguard Invader, Synapse|M12 T5 Sv4+ W6 Ld7+ OC1',
    'Tyranid Prime with Lash Whip|75|1|Infantry, Character, Great Devourer, Synapse|M10 T5 Sv3+ W6 Ld7+ OC2',
    'Parasite of Mortrex|80|1|Infantry, Character, Fly, Great Devourer, Vanguard Invader, Synapse|M12 T5 Sv4+ W5 Ld8+ OC1',
    'Hyperadapted Raveners|165|5|Infantry, Character, Great Devourer, Vanguard Invader, Burrower, Synapse|M10 T5 Sv4+ W3 Ld8+ OC1',

    // Battleline
    'Termagants|60|10|Infantry, Battleline, Great Devourer, Endless Multitudes|M6 T3 Sv5+ W1 Ld8+ OC2',
    'Hormagaunts|65|10|Infantry, Battleline, Great Devourer, Endless Multitudes|M10 T3 Sv5+ W1 Ld8+ OC2',
    'Gargoyles|85|10|Infantry, Battleline, Fly, Great Devourer, Endless Multitudes, Vanguard Invader|M12 T3 Sv6+ W1 Ld8+ OC2',

    // Infantry, Elites, Artillery, Beasts & Swarms
    'Tyranid Warriors with Ranged Bio-weapons|60|3|Infantry, Great Devourer, Synapse|M6 T5 Sv4+ W3 Ld7+ OC2',
    'Tyranid Warriors with Melee Bio-weapons|75|3|Infantry, Elite, Great Devourer, Synapse|M6 T5 Sv4+ W3 Ld7+ OC2',
    'Genestealers|70|5|Infantry, Elite, Great Devourer, Vanguard Invader|M8 T4 Sv5+ W2 Ld7+ OC1',
    'Zoanthropes|90|3|Infantry, Fly, Psyker, Great Devourer, Synapse|M5 T5 Sv5+ W3 Ld7+ OC1',
    'Venomthropes|85|3|Infantry, Fly, Great Devourer|M6 T5 Sv4+ W3 Ld8+ OC1',
    'Tyrant Guard|80|3|Infantry, Elite, Great Devourer|M6 T8 Sv3+ W4 Ld8+ OC1',
    'Hive Guard|90|3|Infantry, Great Devourer|M6 T7 Sv3+ W4 Ld8+ OC1',
    'Lictor|60|1|Infantry, Elite, Great Devourer, Vanguard Invader|M8 T6 Sv4+ W6 Ld7+ OC1',
    'Neurolictor|70|1|Infantry, Psyker, Great Devourer, Vanguard Invader, Synapse|M8 T5 Sv4+ W7 Ld7+ OC1',
    "Von Ryan's Leapers|55|3|Infantry, Great Devourer, Vanguard Invader|M10 T5 Sv4+ W3 Ld8+ OC1",
    'Barbgaunts|55|5|Infantry, Great Devourer|M6 T4 Sv4+ W2 Ld8+ OC1',
    'Neurogaunts|45|11|Infantry, Great Devourer, Endless Multitudes|M6 T3 Sv6+ W1 Ld8+ OC1',
    'Raveners|125|5|Infantry, Great Devourer, Vanguard Invader, Burrower|M10 T5 Sv4+ W3 Ld8+ OC1',
    'Pyrovores|40|1|Infantry, Great Devourer, Harvester|M5 T6 Sv3+ W5 Ld8+ OC1',
    'Biovores|50|1|Infantry, Artillery, Great Devourer|M5 T6 Sv4+ W5 Ld8+ OC1',
    'Ripper Swarms|25|1|Swarm, Great Devourer, Endless Multitudes, Harvester|M6 T2 Sv6+ W4 Ld8+ OC0',
    'Spore Mines|55|3|Beast, Fly, Great Devourer|M4 T1 Sv7+ W1 Ld8+ OC0',
    'Mucolid Spores|30|1|Beast, Fly, Great Devourer|M4 T4 Sv7+ W3 Ld8+ OC0',

    // Monsters, Transports, Flyers & Fortifications
    'Norn Emissary|250|1|Monster, Psyker, Great Devourer, Synapse|M10 T11 Sv2+ W16 Ld7+ OC5',
    'Norn Assimilator|255|1|Monster, Great Devourer, Harvester, Synapse|M10 T11 Sv2+ W16 Ld7+ OC5',
    'Exocrine|140|1|Monster, Great Devourer|M8 T10 Sv3+ W14 Ld8+ OC4',
    'Tyrannofex|200|1|Monster, Great Devourer|M9 T12 Sv2+ W16 Ld8+ OC5',
    'Maleceptor|180|1|Monster, Psyker, Great Devourer, Synapse|M8 T11 Sv3+ W14 Ld7+ OC4',
    'Haruspex|125|1|Monster, Great Devourer, Harvester|M8 T11 Sv3+ W14 Ld8+ OC4',
    'Psychophage|95|1|Monster, Great Devourer, Harvester|M8 T9 Sv3+ W10 Ld8+ OC3',
    'Screamer-Killer|135|1|Monster, Great Devourer|M8 T9 Sv2+ W10 Ld8+ OC3',
    'Carnifexes|90|1|Monster, Great Devourer|M8 T9 Sv2+ W8 Ld8+ OC3',
    'Trygon|150|1|Monster, Great Devourer, Burrower|M10 T10 Sv3+ W14 Ld8+ OC4',
    'Mawloc|135|1|Monster, Great Devourer, Burrower, Vanguard Invader|M10 T10 Sv3+ W14 Ld8+ OC4',
    'Toxicrene|135|1|Monster, Great Devourer|M8 T11 Sv3+ W14 Ld8+ OC4',
    'Tyrannocyte|105|1|Monster, Fly, Transport, Great Devourer|M8 T9 Sv3+ W10 Ld8+ OC2',
    'Harpy|175|1|Monster, Aircraft, Fly, Great Devourer, Vanguard Invader|M20 T9 Sv3+ W12 Ld8+ OC0',
    'Hive Crone|180|1|Monster, Aircraft, Fly, Great Devourer, Vanguard Invader|M20 T9 Sv3+ W12 Ld8+ OC0',
    'Sporocyst|135|1|Monster, Fortification, Great Devourer|M- T10 Sv3+ W10 Ld8+ OC0'
  ].join('\n');

  /* ---- Weapons Table (Unit|Name|t|R|A|k|S|AP|D|kw) ---- */

  var WEAPONS = [
    // Epic Heroes
    'The Swarmlord|Synaptic Pulse|r|18|D6+3|?|5|-1|2|Torrent Psychic',
    'The Swarmlord|Bone Sabres|m||8|2|9|-2|3|TL',
    'Deathleaper|Flesh Hooks|m||6|2|7|-2|2|PREC',
    'Old One Eye|Old One Eye Claws and Talons (Strike)|m||6|3|14|-3|D6+1|',
    // TODO(11e-verify): Confirm exact Attacks/Strength on The Red Terror's Scything Talons & Gaping Maw (Faction Pack p.8)
    'The Red Terror|Scything Talons|m||12|2|6|-2|1|',
    'The Red Terror|Gaping Maw|m||1|2|7|-2|3|DW EA',

    // Characters
    'Hive Tyrant|Heavy Venom Cannon|r|36|2|2|12|-3|D3+3|',
    'Hive Tyrant|Monstrous Bonesword and Lash Whip|m||6|2|9|-2|3|TL',
    'Winged Hive Tyrant|Monstrous Bonesword and Lash Whip|m||6|2|9|-2|3|TL',
    'Winged Hive Tyrant|Tyrant Talons|m||5|2|7|-2|2|EA',
    'Tervigon|Stinger Salvoes|r|24|8|3|5|0|1|',
    'Tervigon|Massive Scything Talons (Strike)|m||4|3|9|-2|D6|',
    'Neurotyrant|Psychic Scream|r|18|2D6|?|5|-1|2|Torrent Ignores Cover Psychic',
    'Neurotyrant|Neurotyrant Claws and Lashes|m||6|3|5|0|1|',
    'Broodlord|Broodlord Claws and Talons|m||5|2|6|-2|2|DW TL',
    'Winged Tyranid Prime|Prime Talons|m||6|2|6|-1|2|',
    // TODO(11e-verify): Confirm exact A/S/D values for Tyranid Prime with Lash Whip's 3 melee profiles
    'Tyranid Prime with Lash Whip|Rending Claw|m||4|2|6|-2|2|',
    'Tyranid Prime with Lash Whip|Scything Talons|m||3|2|5|-2|1|EA',
    'Tyranid Prime with Lash Whip|Lash Whip|m||3|2|4|-2|1|EA',
    'Parasite of Mortrex|Barbed Ovipositor|m||1|2|3|-2|3|Anti-Infantry 2+ EA',
    'Parasite of Mortrex|Clawed Limbs|m||6|2|5|-1|1|',
    'Hyperadapted Raveners|Ravener Heavy Claws and Talons|m||3|3|5|-2|2|Anti-Monster 5+ Anti-Vehicle 5+ TL',

    // Battleline
    'Termagants|Fleshborer|r|18|1|4|5|0|1|Assault',
    'Termagants|Chitinous Claws and Teeth|m||1|4|3|0|1|',
    'Hormagaunts|Hormagaunt Talons|m||3|4|3|-1|1|',
    'Gargoyles|Fleshborer|r|18|1|4|5|0|1|Assault',
    'Gargoyles|Blinding Venom|m||1|4|3|0|1|',

    // Infantry, Elites, Artillery, Beasts & Swarms
    'Tyranid Warriors with Ranged Bio-weapons|Deathspitter|r|24|3|4|5|-1|1|',
    'Tyranid Warriors with Ranged Bio-weapons|Tyranid Warrior Claws and Talons|m||5|3|5|-1|1|',
    'Tyranid Warriors with Melee Bio-weapons|Bio-weapons|m||6|3|5|-2|1|TL',
    'Genestealers|Genestealers Claws and Talons|m||4|2|4|-2|1|',
    'Zoanthropes|Warp Blast (Focused)|r|24|1|3|12|-3|D6+1|LH Psychic',
    'Zoanthropes|Chitinous Claws and Teeth|m||2|5|3|0|1|',
    'Venomthropes|Toxic Lashes|m||5|3|4|0|1|Anti-Infantry 2+',
    'Tyrant Guard|Scything Talons and Rending Claws|m||5|3|5|-1|1|',
    'Hive Guard|Shockcannon|r|24|2|3|7|-1|3|Anti-Vehicle 2+',
    'Hive Guard|Chitinous Claws and Teeth|m||2|4|3|0|1|',
    'Lictor|Lictor Claws and Talons|m||6|2|7|-2|2|PREC',
    'Neurolictor|Piercing Claws and Talons|m||6|2|6|-2|1|PREC',
    "Von Ryan's Leapers|Leaper's Talons|m||6|3|5|-1|1|",
    'Barbgaunts|Barblauncher|r|24|D6|4|5|0|1|BL HV',
    'Barbgaunts|Chitinous Claws and Teeth|m||1|4|4|0|1|',
    'Neurogaunts|Chitinous Claws and Teeth|m||1|4|3|0|1|',
    'Raveners|Ravener Claws and Talons|m||3|3|5|-2|2|TL',
    'Pyrovores|Flamespurt|r|12|D6+1|?|6|-1|1|Torrent Ignores Cover TL',
    'Pyrovores|Chitin-barbed Limbs|m||2|4|5|0|1|',
    'Biovores|Spore Mine Launcher|r|48|D3|4|6|-1|2|BL DW HV IND',
    'Biovores|Chitin-barbed Limbs|m||2|4|5|0|1|',
    'Ripper Swarms|Xenos Claws and Teeth|m||6|5|2|0|1|SH1',
    'Spore Mines|Bio-acid Sacs|m||1|5|1|0|1|',
    'Mucolid Spores|Bio-acid Sacs|m||1|5|2|0|1|',

    // Monsters, Transports, Flyers & Fortifications
    'Norn Emissary|Psychic Tendril (Neuroparasite)|r|18|2|2|12|-3|D6|Melta 2 Psychic',
    'Norn Emissary|Monstrous Scything Talons|m||6|2|9|-2|3|',
    'Norn Emissary|Monstrous Rending Claws|m||4|2|7|-2|2|EA',
    'Norn Assimilator|Toxinjector Harpoon|r|12|2|2|12|-3|D6+1|Assault',
    'Norn Assimilator|Monstrous Scything Talons|m||6|2|9|-2|3|',
    'Norn Assimilator|Toxinjector Harpoon (Melee)|m||4|2|12|-3|D6+1|EA',
    'Exocrine|Bio-plasmic Cannon|r|36|D6+3|3|9|-3|3|BL HV',
    'Exocrine|Powerful Limbs|m||3|3|7|0|2|',
    'Tyrannofex|Rupture Cannon|r|48|2|3|18|-4|D6+6|HV',
    'Tyrannofex|Stinger Salvoes|r|24|8|3|5|0|1|',
    'Tyrannofex|Powerful Limbs|m||4|3|8|0|2|',
    'Maleceptor|Psychic Overload|r|18|D6+3|3|10|-2|3|BL Psychic',
    'Maleceptor|Massive Scything Talons (Strike)|m||3|3|9|-2|D6+1|',
    'Haruspex|Grasping Tongue|r|12|1|3|6|-2|D6+1|PREC',
    'Haruspex|Ravenous Maw|m||14|3|7|-1|2|',
    'Haruspex|Shovelling Claws|m||4|3|14|-2|D6+1|EA',
    'Psychophage|Psychoclastic Torrent|r|12|D6|?|6|-1|1|Torrent Ignores Cover',
    'Psychophage|Talons and Betentacled Maw|m||D6+1|3|6|-1|2|Anti-Psyker 4+ DW',
    'Screamer-Killer|Bio-plasmic Scream|r|18|D6+3|4|8|-2|1|Assault BL',
    'Screamer-Killer|Screamer-Killer Talons|m||10|3|10|-2|3|',
    'Carnifexes|Bio-plasma|r|12|D3|4|7|-2|1|Assault BL',
    'Carnifexes|Spinebanks|r|6|5|4|5|0|1|Assault',
    'Carnifexes|Carnifex Scything Talons|m||6|4|9|-2|3|',
    'Carnifexes|Carnifex Extra Scything Talons|m||2|4|9|-2|3|EA',
    'Trygon|Bio-electric Pulse|r|12|6|3|5|0|1|SH2',
    'Trygon|Trygon Scything Talons|m||12|3|9|-2|3|',
    'Mawloc|Mawloc Scything Talons|m||16|3|8|-2|1|',
    'Mawloc|Distensible Jaw|m||1|3|5|0|3|Anti-Infantry 4+ DW EA',
    'Toxicrene|Massive Toxic Lashes (Ranged)|r|12|2D6|3|6|-1|2|Anti-Infantry 2+',
    'Toxicrene|Massive Toxic Lashes (Melee)|m||12|3|6|-1|2|Anti-Infantry 2+',
    'Tyrannocyte|Tyrannocyte Bio-weapons|r|24|5|4|5|-1|2|',
    'Tyrannocyte|Flensing Whips|m||6|4|7|-1|2|',
    'Harpy|Twin Stranglethorn Cannon|r|36|4|3|8|-2|2|BL 2 TL',
    'Harpy|Stinger Salvoes|r|24|8|3|5|0|1|',
    'Harpy|Scything Wings|m||4|4|7|-1|2|',
    'Hive Crone|Drool Cannon|r|12|2D6|?|6|-1|1|Torrent',
    'Hive Crone|Tentaclids|r|36|4|3|7|0|2|Anti-Vehicle 4+ DW',
    'Hive Crone|Stinger Salvoes|r|24|8|3|5|0|1|',
    'Hive Crone|Scything Wings|m||4|4|7|-1|2|',
    'Hive Crone|Thorax Spur|m||1|3|10|-3|D6|Anti-Fly 2+ EA',
    'Sporocyst|Sporocyst Bio-weapons|r|24|10|4|5|-1|2|HV',
    'Sporocyst|Flensing Whips|m||6|4|7|-1|2|'
  ].join('\n');

  /* ---- Invulnerable Saves, Feel No Pain & Squad Size Tables ---- */

  var INVL = {
    'The Swarmlord': 4,
    'Deathleaper': 4,
    'Hive Tyrant': 4,
    'Winged Hive Tyrant': 4,
    'Neurotyrant': 4,
    'Broodlord': 4,
    'Genestealers': 5,
    'Zoanthropes': 4,
    'Lictor': 5,
    'Neurolictor': 4,
    "Von Ryan's Leapers": 6,
    'Norn Emissary': 4,
    'Maleceptor': 4
  };

  var FNP = {
    'Old One Eye': 5,
    'Psychophage': 5
  };

  var FNP_MW = {
    'Norn Emissary': 4
  };

  var EPIC = {
    'The Swarmlord': ['Tyrant Guard'],
    'Deathleaper': [],
    'Old One Eye': ['Carnifexes'],
    'The Red Terror': [],
    'Hive Tyrant': ['Tyrant Guard'],
    'Winged Hive Tyrant': [],
    'Tervigon': [],
    'Neurotyrant': ['Neurogaunts', 'Tyrant Guard', 'Zoanthropes'],
    'Broodlord': ['Genestealers'],
    'Winged Tyranid Prime': [
      'Gargoyles',
      'Tyranid Warriors with Melee Bio-weapons',
      'Tyranid Warriors with Ranged Bio-weapons'
    ],
    'Tyranid Prime with Lash Whip': [
      'Hormagaunts',
      'Termagants',
      'Tyranid Warriors with Melee Bio-weapons',
      'Tyranid Warriors with Ranged Bio-weapons'
    ],
    'Parasite of Mortrex': [],
    'Hyperadapted Raveners': ['Raveners']
  };

  var MAXM = {
    'Termagants': 2,
    'Hormagaunts': 2,
    'Gargoyles': 2,
    'Tyranid Warriors with Ranged Bio-weapons': 2,
    'Tyranid Warriors with Melee Bio-weapons': 2,
    'Genestealers': 2,
    'Zoanthropes': 2,
    'Venomthropes': 2,
    'Tyrant Guard': 2,
    'Hive Guard': 2,
    "Von Ryan's Leapers": 2,
    'Barbgaunts': 2,
    'Neurogaunts': 2,
    'Pyrovores': 3,
    'Biovores': 3,
    'Ripper Swarms': 3,
    'Spore Mines': 2,
    'Mucolid Spores': 2,
    'Carnifexes': 2
  };

  var SZ = {
    'Termagants': [[10, 60], [20, 120]],
    'Hormagaunts': [[10, 65], [20, 120]],
    'Gargoyles': [[10, 85], [20, 170]],
    'Tyranid Warriors with Ranged Bio-weapons': [[3, 60], [6, 120]],
    'Tyranid Warriors with Melee Bio-weapons': [[3, 75], [6, 150]],
    'Genestealers': [[5, 70], [10, 140]],
    'Zoanthropes': [[3, 90], [6, 190]],
    'Venomthropes': [[3, 85], [6, 140]],
    'Tyrant Guard': [[3, 80], [6, 160]],
    'Hive Guard': [[3, 90], [6, 170]],
    "Von Ryan's Leapers": [[3, 55], [6, 105]],
    'Barbgaunts': [[5, 55], [10, 110]],
    'Neurogaunts': [[11, 45], [22, 90]],
    'Pyrovores': [[1, 40], [2, 70], [3, 100]],
    'Biovores': [[1, 50], [2, 100], [3, 150]],
    'Ripper Swarms': [[1, 25], [2, 40], [3, 50]],
    'Spore Mines': [[3, 55], [6, 110]],
    'Mucolid Spores': [[1, 30], [2, 60]],
    'Carnifexes': [[1, 90], [2, 180]]
  };

  /* ---- Wargear & Profile Swaps (ALT) ---- */

  var ALT = {
    'Old One Eye': {
      sq: [
        {
          n: 'Claws and Talons (Sweep)',
          rep: ['Old One Eye Claws and Talons (Strike)'],
          w: ['Old One Eye Claws and Talons (Sweep)|m||12|3|6|-1|1|']
        }
      ]
    },
    'Hive Tyrant': {
      sq: [
        {
          n: 'Stranglethorn Cannon & Bonesword',
          rep: ['Heavy Venom Cannon'],
          w: ['Stranglethorn Cannon|r|36|4|2|8|-2|2|BL 2']
        },
        {
          n: 'Bonesword & Monstrous Scything Talons',
          rep: ['Heavy Venom Cannon'],
          w: ['Monstrous Scything Talons|m||4|2|7|-2|2|EA']
        }
      ]
    },
    'Winged Hive Tyrant': {
      sq: [
        {
          n: 'Monstrous Scything Talons',
          rep: ['Monstrous Bonesword and Lash Whip'],
          w: ['Monstrous Scything Talons|m||6|2|7|-2|2|']
        },
        {
          n: 'Heavy Venom Cannon & Tyrant Talons',
          rep: ['Monstrous Bonesword and Lash Whip'],
          w: ['Heavy Venom Cannon|r|36|2|2|12|-3|D3+3|']
        }
      ]
    },
    'Tervigon': {
      sq: [
        {
          n: 'Massive Crushing Claws',
          rep: ['Massive Scything Talons (Strike)'],
          w: ['Massive Crushing Claws|m||4|4|12|-3|D6+1|']
        },
        {
          n: 'Massive Scything Talons (Sweep)',
          rep: ['Massive Scything Talons (Strike)'],
          w: ['Massive Scything Talons (Sweep)|m||8|3|7|-1|2|']
        }
      ]
    },
    'Hyperadapted Raveners': {
      md: [
        {
          g: 'Ravener Prime (1 model)',
          cap: 1,
          o: [
            {
              n: 'Prime Claws and Talons',
              slot: 'm',
              w: ['Prime Claws and Talons|m||6|3|5|-2|2|Anti-Monster 5+ Anti-Vehicle 5+ TL']
            }
          ]
        },
        {
          g: 'Venom-spitter Ravener (1 model)',
          cap: 1,
          o: [
            {
              n: 'Venom Bolt',
              slot: 'a',
              w: ['Venom Bolt|r|12|D6+3|?|6|-1|1|Assault Ignores Cover Torrent']
            }
          ]
        }
      ]
    },
    'Termagants': {
      sq: [
        {
          n: 'Termagant Spinefists',
          rep: ['Fleshborer'],
          w: ['Termagant Spinefists|r|12|2|4|3|0|1|Assault PIS TL']
        },
        {
          n: 'Termagant Devourers',
          rep: ['Fleshborer'],
          w: ['Termagant Devourer|r|18|2|4|4|0|1|']
        }
      ],
      md: [
        {
          g: 'Special Bio-weapon (1 per 10 Termagants)',
          cap: 1,
          o: [
            { n: 'Strangleweb', slot: 'r', w: ['Strangleweb|r|18|D6|?|2|0|1|Assault DW Torrent'] },
            { n: 'Shardlauncher', slot: 'r', w: ['Shardlauncher|r|18|D3|4|5|0|1|BL HV'] },
            { n: 'Spike Rifle', slot: 'r', w: ['Spike Rifle|r|24|1|4|4|-1|1|HV'] }
          ]
        }
      ]
    },
    'Tyranid Warriors with Ranged Bio-weapons': {
      sq: [
        {
          n: 'Devourers',
          rep: ['Deathspitter'],
          w: ['Devourer|r|18|5|4|4|0|1|']
        },
        {
          n: 'Spinefists',
          rep: ['Deathspitter'],
          w: ['Spinefists|r|12|2|4|4|0|1|Assault PIS TL']
        }
      ],
      md: [
        {
          g: 'Heavy Bio-cannon (1 per 3 Warriors)',
          cap: 1,
          o: [
            { n: 'Venom Cannon', slot: 'r', w: ['Venom Cannon|r|36|D3|4|9|-2|2|BL'] },
            { n: 'Barbed Strangler', slot: 'r', w: ['Barbed Strangler|r|36|D6+1|4|6|-1|1|BL'] }
          ]
        }
      ]
    },
    'Zoanthropes': {
      sq: [
        {
          n: 'Warp Blast (Witchfire Blast)',
          rep: ['Warp Blast (Focused)'],
          w: ['Warp Blast (Witchfire)|r|24|D3|3|7|-2|D3|BL Psychic']
        }
      ]
    },
    'Tyrant Guard': {
      sq: [
        {
          n: 'Crushing Claws and Rending Claws',
          rep: ['Scything Talons and Rending Claws'],
          w: ['Crushing Claws and Rending Claws|m||2|4|8|-2|2|TL']
        },
        {
          n: 'Bone Cleaver, Lash Whip and Rending Claws',
          rep: ['Scything Talons and Rending Claws'],
          w: ['Bone Cleaver, Lash Whip and Rending Claws|m||3|3|5|-1|2|']
        }
      ]
    },
    'Hive Guard': {
      sq: [
        {
          n: 'Impaler Cannons (Indirect)',
          rep: ['Shockcannon'],
          w: ['Impaler Cannon|r|36|4|4|5|-1|1|HV IND']
        }
      ]
    },
    'Ripper Swarms': {
      md: [
        {
          g: 'Spinemaws (1 per Swarm)',
          cap: 1,
          o: [
            { n: 'Spinemaws', slot: 'a', w: ['Spinemaws|r|6|4|5|3|0|1|PIS'] }
          ]
        }
      ]
    },
    'Norn Emissary': {
      sq: [
        {
          n: 'Neurolance (Precision) & Sweep Talons',
          rep: ['Psychic Tendril (Neuroparasite)'],
          w: ['Psychic Tendril (Neurolance)|r|18|4|2|9|-2|3|PREC Psychic']
        },
        {
          n: 'Neuroblast (Anti-Horde) & Talons',
          rep: ['Psychic Tendril (Neuroparasite)'],
          w: ['Psychic Tendril (Neuroblast)|r|18|2D6|2|6|-2|1|BL Psychic']
        }
      ]
    },
    'Tyrannofex': {
      sq: [
        {
          n: 'Acid Spray',
          rep: ['Rupture Cannon'],
          w: ['Acid Spray|r|18|D6+6|?|6|-2|2|Torrent']
        },
        {
          n: 'Fleshborer Hive',
          rep: ['Rupture Cannon'],
          w: ['Fleshborer Hive|r|24|20|3|5|0|1|HV SH1 TL']
        }
      ]
    },
    'Maleceptor': {
      sq: [
        {
          n: 'Massive Scything Talons (Sweep)',
          rep: ['Massive Scything Talons (Strike)'],
          w: ['Massive Scything Talons (Sweep)|m||6|3|7|-1|2|']
        }
      ]
    },
    'Carnifexes': {
      sq: [
        {
          n: 'Deathspitters with Slimer Maggots (x2)',
          rep: ['Carnifex Scything Talons', 'Carnifex Extra Scything Talons'],
          w: [
            'Deathspitters with Slimer Maggots (x2)|r|24|12|4|7|-2|1|',
            'Chitinous Claws and Teeth|m||4|4|6|0|1|'
          ]
        },
        {
          n: 'Crushing Claws & Heavy Venom Cannon',
          rep: ['Carnifex Scything Talons', 'Carnifex Extra Scything Talons'],
          w: [
            'Heavy Venom Cannon|r|36|2|4|12|-3|D3+3|',
            'Carnifex Crushing Claws|m||4|4|12|-3|D6+1|'
          ]
        },
        {
          n: 'Crushing Claws & Scything Talons',
          rep: ['Carnifex Extra Scything Talons'],
          w: ['Carnifex Crushing Claws|m||4|4|12|-3|D6+1|']
        }
      ]
    },
    'Harpy': {
      sq: [
        {
          n: 'Twin Heavy Venom Cannon',
          rep: ['Twin Stranglethorn Cannon'],
          w: ['Twin Heavy Venom Cannon|r|36|2|3|12|-3|D3+3|TL']
        }
      ]
    }
  };

  /* ---- Datasheet Special Abilities (Hover Cards & Rules Reference) ---- */

  var AB = {
    'The Swarmlord': [
      'Hive Commander: at the start of your Command Phase, if on the battlefield, gain +1 CP.',
      'Malign Presence (12" Aura): increases the CP cost of an opponent\u2019s Battle Tactic Stratagem targeting a unit within 12".',
      'Synaptic Pulse (Aura): Synapse & Shadow in the Warp.'
    ],
    'Deathleaper': [
      'Fights First',
      'Infiltrators, Lone Operative, Stealth.',
      'Fear of the Unseen (6" Aura): enemy units within 6" worsen Leadership by 1 and take Battle-shock below Starting Strength.'
    ],
    'Old One Eye': [
      'Feel No Pain 5+. Regenerating Monstrosity: regains up to D3 lost wounds at the start of either player\u2019s Command Phase.',
      'Alpha Leader: while leading Carnifexes, models in this unit re-roll Hit rolls.'
    ],
    'The Red Terror': [
      'Deep Strike, Synapse, Burrower.',
      'Swallow Whole: Gaping Maw wounds Infantry/Mounted/Beast on any unmodified 2+, healing D3+2 W per model destroyed.',
      'Subterranean Hunter: at the end of the Fight Phase, if unengaged, may return to Strategic Reserves.'
    ],
    'Hive Tyrant': [
      'Will of the Hive Mind (12" Aura): once per battle round, reduce the CP cost of a Stratagem targeting a friendly Tyranids unit within 12" by 1 CP.',
      'Onslaught (6" Aura): friendly Tyranids units within 6" gain [Assault] and [Lethal Hits] on ranged weapons.'
    ],
    'Winged Hive Tyrant': [
      'Deep Strike. Will of the Hive Mind (12" Aura): -1 CP Stratagem cost once per battle round.',
      'Paroxysm: in the Fight Phase, pick 1 enemy unit within 12" to suffer -1 Attack (min 1) on melee weapons.'
    ],
    'Tervigon': [
      'Spawn Termagants: in your Command Phase, return up to D3+3 destroyed models to a friendly Termagants unit within 6".',
      'Brood Progenitor (6" Aura): friendly Termagants units within 6" gain [Lethal Hits] on ranged weapons.'
    ],
    'Neurotyrant': [
      'Node Lash: while leading a unit, models in that unit add +1 to Hit rolls (+1 to Wound as well against Battle-shocked targets).',
      'Psychic Terror: if on the battlefield when Shadow in the Warp is unleashed, all enemy units subtract 1 from their Battle-shock test.',
      'Synaptic Relays: in your Command Phase, select up to 2 friendly Tyranids units within 18" to count as within Synapse Range.'
    ],
    'Broodlord': [
      'Scouts 8". Vicious Insight: while leading Genestealers, melee weapons in this unit gain [Devastating Wounds].',
      'Hypnotic Gaze: enemy melee attacks targeting this unit suffer -1 to Hit rolls.'
    ],
    'Winged Tyranid Prime': [
      'Deep Strike, Synapse.',
      'Alpha Warrior: while leading a unit, weapons equipped by models in that unit gain [Sustained Hits 1].'
    ],
    'Tyranid Prime with Lash Whip': [
      'Synapse. Alpha Warrior: while leading a unit, weapons equipped by models in that unit gain [Sustained Hits 1].',
      'Aggressive Leader-beast: D6" Surge move when models are lost in opponent\u2019s Shooting phase.'
    ],
    'Parasite of Mortrex': [
      'Deep Strike, Lone Operative, Stealth, Synapse.',
      'Parasitic Infection: Infantry targets losing wounds to Barbed Ovipositor risk spawning Ripper Swarms.'
    ],
    'Hyperadapted Raveners': [
      'Deep Strike, Synapse, Burrower.',
      'Alpha Invader: weapons equipped by models in this unit have [Sustained Hits 1].',
      'Hypersensory Array: once per battle round, target this unit with Heroic Intervention for -1 CP.'
    ],
    'Termagants': [
      'Skulking Horrors: once per turn, when an enemy ends a move within 9", may make a D6" reactive Normal Move.'
    ],
    'Hormagaunts': [
      'Bounding Leap: eligible to declare a Charge in a turn in which this unit Advanced.'
    ],
    'Gargoyles': [
      'Deep Strike. Winged Swarm: in your Shooting Phase, after shooting, may make a 6" Normal Move (cannot Charge this turn).'
    ],
    'Tyranid Warriors with Ranged Bio-weapons': [
      'Synapse. Adaptable Predators: eligible to shoot and declare a Charge in a turn in which this unit Fell Back.'
    ],
    'Tyranid Warriors with Melee Bio-weapons': [
      'Synapse. Adaptive Instincts: in the Fight Phase, re-roll melee Hit rolls of 1 (Aggression Imperative) or Armor Save rolls of 1 (Preservation Imperative).'
    ],
    'Genestealers': [
      'Scouts 8". Vanguard Predator: re-roll Hit rolls of 1; if target is within range of an Objective Marker, also re-roll Wound rolls of 1.'
    ],
    'Zoanthropes': [
      'Synapse. Warp Field (6" Aura): friendly Tyranids units within 6" have a 6+ Invulnerable Save.'
    ],
    'Venomthropes': [
      'Stealth. Foul Spores (6" Aura): friendly Tyranids units within 6" gain Benefit of Cover, and friendly non-Monster units within 6" gain Stealth (-1 to Hit vs ranged).'
    ],
    'Tyrant Guard': [
      'Guardian Organism: while led by a Character, that Character has Feel No Pain 5+.'
    ],
    'Hive Guard': [
      'Defensive Stance: Fire Overwatch hits on 5+ (or 4+ while within range of an Objective you control).'
    ],
    'Lictor': [
      'Fights First',
      'Infiltrators, Lone Operative, Stealth. Feeder Tendrils: gain +1 CP when destroying an enemy Character model in melee.'
    ],
    'Neurolictor': [
      'Infiltrators, Lone Operative, Stealth, Synapse.',
      'Neural Disruption: in your Command Phase, pick 1 enemy unit within 12" to take a Battle-shock test.',
      'Psychological Saboteur (12" Aura): Battle-shocked enemy units within 12" suffer -1 to Hit, and friendly Tyranids attacks against them gain +1 to Wound.'
    ],
    "Von Ryan's Leapers": [
      'Fights First',
      'Infiltrators, Stealth. Pouncing Leap: can be targeted with Heroic Intervention for 0 CP.'
    ],
    'Barbgaunts': [
      'Disruption Bombardment: non-Monster/Vehicle Infantry unit hit by Barblaunchers is Shaken (-2" Move and -2 to Charge rolls).'
    ],
    'Neurogaunts': [
      'Neurocyte: while within Synapse Range of a friendly non-Neurogaunt Synapse unit, this unit gains the Synapse keyword.'
    ],
    'Raveners': [
      'Deep Strike, Burrower. Death from Below: at the end of your opponent\u2019s turn, if unengaged, may return to Strategic Reserves.'
    ],
    'Pyrovores': [
      'Harvester. Burning Spray: select 1 enemy unit hit by Flamespurt this phase; until end of turn, that target cannot have the Benefit of Cover.'
    ],
    'Biovores': [
      'Seed Spore Mines: once per Shooting Phase, one Biovore/Sporocyst unit may forgo shooting to set up a Spore Mines unit within 48" and >8" from enemies.'
    ],
    'Ripper Swarms': [
      'Deep Strike, Harvester. Chitinous Horrors (Aura): enemy units within Engagement Range halve their Objective Control.'
    ],
    'Spore Mines': [
      'Deep Strike. Bio-minefield: enemies cannot start or end an Advance move within 6".',
      'Floating Death: detonates when within 3" of an enemy unit (2\u20135: 1 MW, 6: D3 MW per mine).'
    ],
    'Mucolid Spores': [
      'Deep Strike. Bio-minefield: enemies cannot start or end an Advance move within 6".',
      'Floating Death: detonates within 3" of an enemy unit (2\u20135: D3 MW, 6: D6 MW).'
    ],
    'Norn Emissary': [
      'Feel No Pain 4+ against Mortal Wounds.',
      'Singular Purpose: select either 1 Objective Marker (OC 15 & Feel No Pain 5+ while on it) or 1 enemy unit (re-roll Hit and Wound rolls against it).'
    ],
    'Norn Assimilator': [
      'Harvester. Harpoon Barbs: +2 to Charge rolls against an enemy unit hit by Toxinjector Harpoons this turn.',
      'Singular Purpose: select either 1 Objective Marker (OC 15 & Feel No Pain 5+ while on it) or 1 enemy unit (re-roll Hit and Wound rolls against it).'
    ],
    'Exocrine': [
      'Symbiotic Targeting: select 1 enemy unit hit by Bio-plasmic Cannon; friendly Tyranids re-roll Hit rolls of 1 in Shooting against it this phase.'
    ],
    'Tyrannofex': [
      'Resilient Organism: once per battle, when an attack is allocated to this model, change the Damage characteristic of that attack to 0.'
    ],
    'Maleceptor': [
      'Synapse. Encephalic Diffusion (6" Aura): enemy units within 6" suffer -1 to Hit rolls (and -1 to Wound rolls if Below Half-strength).'
    ],
    'Haruspex': [
      'Harvester. Grisly Spectacle: when this model destroys a unit in melee, enemy units within 6" take a Battle-shock test.'
    ],
    'Psychophage': [
      'Feel No Pain 5+, Harvester. Bio-stimulus (6" Aura): friendly Tyranids units within 6" have Feel No Pain 6+.'
    ],
    'Screamer-Killer': [
      'Death Scream: select 1 enemy unit hit by Bio-plasmic Scream to take a Battle-shock test at -1.'
    ],
    'Carnifexes': [
      'Battering Ram / Blistering Assault: brutal close-range bio-tanks.'
    ],
    'Trygon': [
      'Deep Strike, Burrower. Subterranean Tunnels: deep-striking alpha tunneler.'
    ],
    'Mawloc': [
      'Deep Strike, Burrower. Terror from the Deep: when arriving via Deep Strike, roll 1D6 for each enemy unit within 12" (2\u20134: D3 MW; 5+: 3 MW & Battle-shock).'
    ],
    'Toxicrene': [
      'Hypertoxic Miasma (6" Aura): roll 1D6 for each enemy unit within 6" at end of Movement (2\u20133: 1 MW, 4\u20135: D3 MW, 6: D6 MW).'
    ],
    'Tyrannocyte': [
      'Deep Strike, Transport: carries up to 20 Tyranids Infantry models.'
    ],
    'Harpy': [
      'Aircraft, Hover. Spore Mine Cysts: drops Spore Mines / Mortal Wounds along flight path.'
    ],
    'Hive Crone': [
      'Aircraft, Hover. Airborne Predator: +1 to Hit against targets that can Fly.'
    ],
    'Sporocyst': [
      'Immobile Fortification. Seed Spore Mines: spawns Spore Mines within 48" (>8" from enemies).'
    ]
  };

  var CAP = {
    'Tyrannocyte': 20
  };

  var ARMYRULE = {
    t: 'Synapse & Shadow in the Warp',
    d: 'Synapse (6" Aura): friendly Tyranids units within 6" of a Synapse model take Battle-shock tests on 3D6 instead of 2D6 and add +1 Strength to melee attacks. Shadow in the Warp (once per battle, either Command Phase): every enemy unit on the battlefield must take a Battle-shock test (-1 if within 6" of a friendly Synapse unit, and -1 if a friendly Neurotyrant is on the board).',
    l: HYPER_ADAPTATIONS
  };

  var DEEP_STRIKE = [
    'Winged Hive Tyrant',
    'The Red Terror',
    'Winged Tyranid Prime',
    'Parasite of Mortrex',
    'Hyperadapted Raveners',
    'Gargoyles',
    'Raveners',
    'Ripper Swarms',
    'Spore Mines',
    'Mucolid Spores',
    'Trygon',
    'Mawloc',
    'Tyrannocyte'
  ];

  var INFILTRATORS = [
    'Deathleaper',
    'Lictor',
    'Neurolictor',
    "Von Ryan's Leapers"
  ];

  var SCOUTS = {
    'Broodlord': 8,
    'Genestealers': 8
  };

  var ROLES = {
    screen: [
      'Termagants',
      'Neurogaunts',
      'Ripper Swarms',
      'Spore Mines',
      'Mucolid Spores'
    ],
    artillery: [
      'Biovores',
      'Sporocyst'
    ],
    gunline: [
      'Exocrine',
      'Tyrannofex',
      'Zoanthropes',
      'Hive Guard',
      'Barbgaunts',
      'Pyrovores',
      'Neurotyrant'
    ]
  };

  var AI_ROLE = {
    'The Swarmlord': 'melee',
    'Deathleaper': 'melee',
    'Old One Eye': 'melee',
    'The Red Terror': 'melee',
    'Hive Tyrant': 'hybrid',
    'Winged Hive Tyrant': 'melee',
    'Tervigon': 'hybrid',
    'Neurotyrant': 'gunline',
    'Broodlord': 'melee',
    'Winged Tyranid Prime': 'melee',
    'Tyranid Prime with Lash Whip': 'melee',
    'Parasite of Mortrex': 'melee',
    'Hyperadapted Raveners': 'melee',
    'Termagants': 'screen',
    'Hormagaunts': 'melee',
    'Gargoyles': 'hybrid',
    'Tyranid Warriors with Ranged Bio-weapons': 'hybrid',
    'Tyranid Warriors with Melee Bio-weapons': 'melee',
    'Genestealers': 'melee',
    'Zoanthropes': 'gunline',
    'Venomthropes': 'hybrid',
    'Tyrant Guard': 'melee',
    'Hive Guard': 'gunline',
    'Lictor': 'melee',
    'Neurolictor': 'melee',
    "Von Ryan's Leapers": 'melee',
    'Barbgaunts': 'gunline',
    'Neurogaunts': 'screen',
    'Raveners': 'melee',
    'Pyrovores': 'gunline',
    'Biovores': 'artillery',
    'Ripper Swarms': 'screen',
    'Spore Mines': 'screen',
    'Mucolid Spores': 'screen',
    'Norn Emissary': 'hybrid',
    'Norn Assimilator': 'melee',
    'Exocrine': 'gunline',
    'Tyrannofex': 'gunline',
    'Maleceptor': 'hybrid',
    'Haruspex': 'melee',
    'Psychophage': 'melee',
    'Screamer-Killer': 'melee',
    'Carnifexes': 'hybrid',
    'Trygon': 'melee',
    'Mawloc': 'melee',
    'Toxicrene': 'melee',
    'Tyrannocyte': 'transport',
    'Harpy': 'aircraft',
    'Hive Crone': 'aircraft',
    'Sporocyst': 'artillery'
  };

  /* ---- Footprint Radii & Internal Faction Helpers ---- */

  function tyranidRadius(kw, nm) {
    if (nm === 'Tyrannofex' || nm === 'Tervigon') return 2.15;
    if (/^(Norn Emissary|Norn Assimilator|Exocrine|Haruspex|Maleceptor|Trygon|Mawloc|Toxicrene|Harpy|Hive Crone)$/.test(nm)) return 1.9;
    if (/^(Screamer-Killer|Psychophage|Tyrannocyte|Sporocyst)$/.test(nm)) return 1.65;
    if (/^(Carnifexes|Old One Eye|Biovores|Pyrovores)$/.test(nm)) return 1.5;
    if (/^(The Swarmlord|Hive Tyrant|Winged Hive Tyrant|Deathleaper|The Red Terror|Broodlord)$/.test(nm)) return 1.15;
    if (/^(Neurotyrant|Lictor|Neurolictor|Tyrant Guard|Hive Guard|Tyranid Warriors with Ranged Bio-weapons|Tyranid Warriors with Melee Bio-weapons|Winged Tyranid Prime|Tyranid Prime with Lash Whip)$/.test(nm)) return 0.95;
    if (/^(Zoanthropes|Venomthropes|Raveners|Hyperadapted Raveners|Von Ryan's Leapers|Barbgaunts|Parasite of Mortrex|Ripper Swarms|Mucolid Spores)$/.test(nm)) return 0.78;
    if (/^(Gargoyles|Genestealers)$/.test(nm)) return 0.63;
    if (/^(Termagants|Hormagaunts|Neurogaunts|Spore Mines)$/.test(nm)) return 0.55;
    return /Monster/.test(kw || '') ? 1.65 : 0.7;
  }

  function isCoreSynapseUnit(z) {
    return !!(z && z.status === 'placed' && U.placedModels(z).length && /\bSynapse\b/i.test(z.kw || ''));
  }

  // Checks if `u` is within 6" Synapse Range (including Neurogaunt Neurocyte relay & Neurotyrant 18" Synaptic Relays)
  function isWithinSynapse(u, ctx) {
    if (!u || !ctx || !U.isFaction(ctx.arm && ctx.arm[u.p], 'tyranids')) return false;
    if (/\bSynapse\b/i.test(u.kw || '')) return true;
    if (u.synRelayTurn != null && U.tNo(ctx) <= u.synRelayTurn + 1) return true;

    var units = ctx.units || [];
    var synSources = units.filter(function (z) { return z.p === u.p && isCoreSynapseUnit(z); });
    if (synSources.some(function (s) { return U.unitDist(u, s, ctx) <= 6 + 1e-9; })) return true;

    return units.some(function (ng) {
      return ng.p === u.p && ng.status === 'placed' && ng.name === 'Neurogaunts' &&
        synSources.some(function (s) { return U.unitDist(ng, s, ctx) <= 6 + 1e-9; }) &&
        U.unitDist(u, ng, ctx) <= 6 + 1e-9;
    });
  }

  function isEnemyNearSynapse(enemyUnit, tyranidPlayer, ctx) {
    if (!enemyUnit || !ctx) return false;
    return (ctx.units || []).some(function (z) {
      return z.p === tyranidPlayer && isCoreSynapseUnit(z) && U.unitDist(enemyUnit, z, ctx) <= 6 + 1e-9;
    });
  }

  function isUnitOnChosenObj(u, objIdx, ctx) {
    if (!u || objIdx == null || objIdx < 0 || !ctx) return false;
    var objs = ctx.OBJ || (ctx.terrain && ctx.terrain.obj) || [];
    var o = objs[objIdx];
    if (!o) return false;
    var M = WH.mapsAPI || {};
    return U.placedModels(u).some(function (m) {
      return typeof ctx.objIn === 'function' ? ctx.objIn(m, o) : !!(M.objIn && M.objIn(m, o, ctx.terrain));
    });
  }

  /* ---- Standardized Faction Hooks ---- */

  var hooks = {
    hyperAdaptations: HYPER_ADAPTATIONS,
    synapticImperatives: SYNAPTIC_IMPERATIVES,
    isWithinSynapse: isWithinSynapse,
    isEnemyNearSynapse: isEnemyNearSynapse,

    hasDeepStrike: function (u, ctx) {
      if (!u) return false;
      if (DEEP_STRIKE.indexOf(u.name) >= 0 && (!u.ldr || DEEP_STRIKE.indexOf(u.ldr) >= 0)) return true;
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(armU, 'tyranids') && U.hasDet(armU, 'Ambush Predators') && /^(Deathleaper|Lictor|Neurolictor)$/.test(u.name);
    },

    isBurrower: function (u, ctx) {
      if (!u) return false;
      if (/\bBurrower\b/i.test(u.kw || '')) return true;
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(armU, 'tyranids') && U.hasDet(armU, 'Subterranean Assault') && /^(Mawloc|Trygon)$/.test(u.name);
    },

    onFnpMod: function (u, isMW, ctx) {
      if (!u) return null;
      var best = null;
      if (U.hasUnitOrLeader(u, 'Old One Eye') || u.name === 'Psychophage') best = U.minVal(best, 5);
      if (isMW && u.name === 'Norn Emissary') best = U.minVal(best, 4);
      if (isMW && u.name === 'Norn Assimilator' && u.catalyticBioTurn != null && ctx && U.tNo(ctx) === u.catalyticBioTurn) {
        best = U.minVal(best, 4);
      }
      if (u.ldr && u.name === 'Tyrant Guard' && !(u.models || []).some(function (m) { return !m.ld; })) {
        best = U.minVal(best, 5);
      }
      if (ctx) {
        var curT = U.tNo(ctx);
        if (/^Norn (Emissary|Assimilator)$/.test(u.name) && u.singularObj != null && isUnitOnChosenObj(u, u.singularObj, ctx)) {
          best = U.minVal(best, 5);
        }
        if (u.rapidRegen && u.rapidRegen.n === curT && u.rapidRegen.ph === (ctx.ph != null ? ctx.ph : (ctx.bt && ctx.bt.ph))) {
          best = U.minVal(best, isWithinSynapse(u, ctx) ? 5 : 6);
        }
        if (U.isFaction(ctx.arm && ctx.arm[u.p], 'tyranids') && u.status === 'placed' &&
            U.hasFriendlyWithin(u, 6, 'Psychophage', ctx, false)) {
          best = U.minVal(best, 6);
        }
      }
      return best;
    },

    onFightsFirst: function (u) {
      return !!(u && /^(Deathleaper|Lictor|Von Ryan's Leapers)$/.test(u.name));
    },

    onTargetLdMod: function (u, ctx) {
      if (!u || !ctx || u.status !== 'placed' || !U.isFaction(ctx.arm && ctx.arm[1 - u.p], 'tyranids')) return 0;
      return U.hasEnemyWithin(u, 6, 'Deathleaper', ctx) ? 1 : 0;
    },

    onTargetOcMod: function (u, oc, ctx) {
      if (!u || oc <= 0 || !ctx) return oc;
      var val = oc;
      var armU = ctx.arm && ctx.arm[u.p];
      var armOpp = ctx.arm && ctx.arm[1 - u.p];

      if (U.isFaction(armU, 'tyranids')) {
        if (/^Norn (Emissary|Assimilator)$/.test(u.name) && u.singularObj != null && isUnitOnChosenObj(u, u.singularObj, ctx)) {
          val = Math.max(val, 15);
        }
        if (U.hasDet(armU, 'Crusher Stampede') && /Monster/i.test(u.kw || '') && !u.bs && U.isUndamaged(u, ctx)) {
          val += 2;
        }
      }
      if (U.isFaction(armOpp, 'tyranids') && u.status === 'placed' && U.hasEnemyWithin(u, 2.0, 'Ripper Swarms', ctx)) {
        val = Math.ceil(val / 2);
      }
      return val;
    },

    onEnemyMoveMod: function (enemyUnit, C) {
      if (!enemyUnit || !C) return null;
      return enemyUnit.tetheredUntil != null && (C.tNo || 0) <= enemyUnit.tetheredUntil ? { movePenalty: 2 } : null;
    },

    onAdvanceMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var armU = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(armU, 'tyranids') && U.hasDet(armU, 'Synaptic Nexus') &&
          armU.imperative === 'vitality' && armU.imperativeRound === U.roundOf(ctx) && isWithinSynapse(u, ctx)) {
        return 1;
      }
      return 0;
    },

    canShootAfterAdvance: function (u, ctx) {
      if (!u || !ctx || !U.isFaction(ctx.arm && ctx.arm[u.p], 'tyranids')) return false;
      return U.hasFriendlyWithin(u, 6, 'Hive Tyrant', ctx, true);
    },

    canShootAfterFallBack: function (u, ctx) {
      return !!(u && U.isFaction(ctx && ctx.arm && ctx.arm[u.p], 'tyranids') && u.name === 'Tyranid Warriors with Ranged Bio-weapons');
    },

    canChargeAfterAdvance: function (u, ctx) {
      if (!u) return false;
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(armU, 'tyranids')) return false;
      return u.name === 'Hormagaunts' || (U.hasDet(armU, 'Vanguard Onslaught') && /Vanguard Invader/i.test(u.kw || ''));
    },

    canChargeAfterFallBack: function (u, ctx) {
      if (!u) return false;
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      if (!U.isFaction(armU, 'tyranids')) return false;
      return u.name === 'Tyranid Warriors with Ranged Bio-weapons' || U.hasDet(armU, 'Vanguard Onslaught');
    },

    onChargeMod: function (u, ctx) {
      if (!u || !ctx) return 0;
      var bonus = 0;
      var armU = ctx.arm && ctx.arm[u.p];
      if (U.isFaction(armU, 'tyranids') && U.hasDet(armU, 'Synaptic Nexus') &&
          armU.imperative === 'vitality' && armU.imperativeRound === U.roundOf(ctx) && isWithinSynapse(u, ctx)) {
        bonus += 1;
      }
      if (u.name === 'Norn Assimilator' && u.harpoonHitTurn === U.tNo(ctx)) bonus += 2;
      return bonus;
    },

    canChargeReroll: function (u, ctx) {
      if (!u || !ctx || !U.isFaction(ctx.arm && ctx.arm[u.p], 'tyranids')) return false;
      var curT = U.tNo(ctx);
      return U.hasFriendlyWithin(u, 6, function (z) { return z.subChargeAuraTurn === curT; }, ctx, true);
    },

    canEmbark: function (u, transport) {
      return !!(u && transport && transport.name === 'Tyrannocyte' &&
        /Infantry/i.test(u.kw || '') && !/Monster|Vehicle/i.test(u.kw || ''));
    },

    // Lone Operative (>12") & Vanguard Onslaught Unseen Lurkers (18", or 6" if Lone Op)
    onTargetFilter: function (u, t, w, d, ctx) {
      if (!t) return true;
      var isLoneOp = /^(Deathleaper|Lictor|Neurolictor|Parasite of Mortrex)$/.test(t.name);
      if (t.unseenTurn != null && U.tNo(ctx) === t.unseenTurn && d > (isLoneOp ? 6 : 18) + 1e-9) return false;
      return !(isLoneOp && d > 12 + 1e-9);
    },

    onStickyObjective: function (u, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      return U.isFaction(armU, 'tyranids') && u.micronodeObj && !u.bs ? (u.label + ' (Synaptic Micronodes)') : '';
    },

    onStratCost: function (u, stratName, baseCost, ctx) {
      if (!u || !ctx) return baseCost;
      var cost = baseCost != null ? baseCost : 1;
      if (!U.isFaction(ctx.arm && ctx.arm[u.p], 'tyranids')) return cost;

      if (stratName === 'hi' && (u.name === "Von Ryan's Leapers" || (u.name === 'Hyperadapted Raveners' && !u.freeStratUsed))) {
        cost = Math.max(0, cost - 1);
      }
      var round = U.roundOf(ctx);
      if (cost > 0 && U.hasFriendlyWithin(u, 12, function (z) {
        return /^(Hive Tyrant|Winged Hive Tyrant)$/.test(z.name) && z.willRound !== round;
      }, ctx, true)) {
        cost = Math.max(0, cost - 1);
      }
      return cost;
    },

    onAttackMod: function (R, u, t, c, w, ctx) {
      var armU = ctx && ctx.arm && ctx.arm[u.p];
      var armT = ctx && ctx.arm && ctx.arm[t.p];
      var uTyr = U.isFaction(armU, 'tyranids');
      var tTyr = U.isFaction(armT, 'tyranids');
      if (!uTyr && !tTyr) return R;

      var S = U.cloneAttackState(R, w);
      var curT = U.tNo(ctx);
      var round = U.roundOf(ctx);
      var sh = c.kind === 'shoot';
      var me = c.kind === 'melee';
      S.lp = !!R.lp;
      S.precision = !!R.precision;

      /* ---- 1. Tyranid Debuff Auras Affecting Enemy Attackers ---- */
      if (tTyr) {
        if (U.hasEnemyWithin(u, 6, 'Maleceptor', ctx)) {
          S.hm -= 1;
          S.ch.push(['bad', 'Encephalic Diffusion (Maleceptor 6" Aura): -1 to Hit rolls.']);
          if (U.isHalfOrBelow(u, ctx)) {
            S.wm -= 1;
            S.cw.push(['bad', 'Encephalic Diffusion (Below Half-strength): -1 to Wound rolls.']);
          }
        }
        if (u.bs && U.hasEnemyWithin(u, 12, 'Neurolictor', ctx)) {
          S.hm -= 1;
          S.ch.push(['bad', 'Psychological Saboteur (Neurolictor 12" Aura): Battle-shocked attacker suffers -1 to Hit.']);
        }
        if (me && U.hasUnitOrLeader(t, 'Broodlord')) {
          S.hm -= 1;
          S.ch.push(['bad', 'Hypnotic Gaze (Broodlord): -1 to Hit rolls in melee.']);
        }
      }

      /* ---- 2. Attacker Is Tyranids ---- */
      if (uTyr) {
        var inSyn = isWithinSynapse(u, ctx);

        if (me && inSyn) {
          S.S += 1;
          S.cw.push(['ok', 'Synapse (6" Aura): +1 Strength on melee attacks (S' + w.S + ' \u2192 S' + S.S + ').']);
        }
        if (U.hasDet(armU, 'Invasion Fleet')) {
          var adapt = armU.adaptation || 'Hyper-Aggression';
          if (adapt === 'Swarming Instincts' && /Infantry|Swarm/i.test(t.kw || '')) {
            S.sh = Math.max(S.sh, 1);
            S.ch.push(['ok', 'Hyper-adaptation (Swarming Instincts): Sustained Hits 1 vs Infantry/Swarm.']);
          } else if (adapt === 'Hyper-Aggression' && /Monster|Vehicle/i.test(t.kw || '')) {
            S.lh = true;
            S.ch.push(['ok', 'Hyper-adaptation (Hyper-Aggression): Lethal Hits vs Monster/Vehicle.']);
          } else if (adapt === 'Hive Predators' && (/Character/i.test(t.kw || '') || !!t.ldr)) {
            S.precision = true;
            S.lp = !!(t.ldr && U.placedModels(t).some(function (m) { return m.ld; }));
            S.cw.push(['ok', 'Hyper-adaptation (Hive Predators): Critical Hits gain [Precision] vs Character unit.']);
          }
        }
        if (U.hasDet(armU, 'Subterranean Assault')) {
          S.r1 = true;
          S.ch.push(['ok', 'Surprise Assault (Subterranean Assault): re-roll Hit rolls of 1.']);
        }
        if (U.hasDet(armU, 'Crusher Stampede') && /Monster/i.test(u.kw || '')) {
          if (U.isBelowStarting(u, ctx)) {
            S.hm += 1;
            S.ch.push(['ok', 'Enraged Behemoths (Crusher Stampede): Monster below Starting Strength gains +1 to Hit.']);
          }
          if (U.isHalfOrBelow(u, ctx)) {
            S.wm += 1;
            S.cw.push(['ok', 'Enraged Behemoths (Crusher Stampede): Monster Below Half-strength gains +1 to Wound.']);
          }
        }
        if (me && U.hasDet(armU, 'Synaptic Nexus') && armU.imperative === 'slaughter' && armU.imperativeRound === round && inSyn) {
          S.hm += 1;
          S.ch.push(['ok', 'Synaptic Imperative (Goaded to Slaughter): +1 to Hit in melee.']);
        }
        if (U.hasDet(armU, 'Ambush Predators') && /^(Lictor|Neurolictor)$/.test(u.name) && (/Character/i.test(t.kw || '') || !!t.ldr)) {
          S.r1 = true;
          S.ch.push(['ok', 'Mindhunger (Ambush Predators): re-roll Hit rolls of 1 against Character unit.']);
        }
        if (me && u.lesserPreyTurn === curT && /^Norn (Emissary|Assimilator)$/.test(u.name)) {
          S.S += 2;
          S.cw.push(['ok', 'Lesser Prey (Talons of the Norn Queen): +2 Strength in melee (S' + S.S + ').']);
        }
        if (u.enfiladingTurn === curT) {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Enfilading Emergence: Sustained Hits 1.']);
          if (sh) U.stripCover(S, 'Enfilading Emergence: ranged attacks ignore Benefit of Cover.');
        }
        if (sh && u.parasiticPayloadTurn === curT) {
          U.stripCover(S, 'Parasitic Payload: ranged attacks ignore Benefit of Cover.');
        }

        // Leader & Unit Datasheet Abilities
        if (u.ldr === 'Old One Eye') {
          S.rha = true;
          S.ch.push(['ok', 'Alpha Leader (Old One Eye): re-roll Hit rolls.']);
        }
        if (u.ldr === 'Winged Tyranid Prime' || u.ldr === 'Tyranid Prime with Lash Whip') {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Alpha Warrior (' + u.ldr + '): weapons gain Sustained Hits 1.']);
        }
        if (U.hasUnitOrLeader(u, 'Hyperadapted Raveners')) {
          S.sh = Math.max(S.sh, 1);
          S.ch.push(['ok', 'Alpha Invader (Hyperadapted Raveners): weapons gain Sustained Hits 1.']);
        }
        if (me && u.ldr === 'Broodlord') {
          S.dw = true;
          S.cw.push(['ok', 'Vicious Insight (Broodlord): melee weapons gain Devastating Wounds.']);
        }
        if (u.ldr === 'Neurotyrant') {
          S.hm += 1;
          S.ch.push(['ok', 'Node Lash (Neurotyrant): +1 to Hit rolls.']);
          if (t.bs) {
            S.wm += 1;
            S.cw.push(['ok', 'Node Lash (Neurotyrant): +1 to Wound rolls against Battle-shocked target.']);
          }
        }
        if (sh) {
          if (U.hasFriendlyWithin(u, 6, 'Hive Tyrant', ctx, true)) {
            S.lh = true;
            S.ch.push(['ok', 'Onslaught (Hive Tyrant 6" Aura): ranged weapons gain Lethal Hits.']);
          }
          if (u.name === 'Termagants' && U.hasFriendlyWithin(u, 6, 'Tervigon', ctx, true)) {
            S.lh = true;
            S.ch.push(['ok', 'Brood Progenitor (Tervigon 6" Aura): Termagant ranged weapons gain Lethal Hits.']);
          }
        }
        if (u.name === 'Genestealers') {
          S.r1 = true;
          S.ch.push(['ok', 'Vanguard Predator (Genestealers): re-roll Hit rolls of 1.']);
          if (U.unitOnObj(t, ctx)) {
            S.wr1 = true;
            S.cw.push(['ok', 'Vanguard Predator (Target on Objective): re-roll Wound rolls of 1.']);
          }
        }
        if (me && u.name === 'Tyranid Warriors with Melee Bio-weapons' && u.warriorStance !== 'preservation') {
          S.r1 = true;
          S.ch.push(['ok', 'Adaptive Instincts (Aggression Imperative): re-roll melee Hit rolls of 1.']);
        }
        if (sh && u.name === 'Hive Crone' && /Fly/i.test(t.kw || '')) {
          S.hm += 1;
          S.ch.push(['ok', 'Airborne Predator (Hive Crone): +1 to Hit against Fly target.']);
        }
        if (me && u.name === 'The Red Terror' && w.n === 'Gaping Maw' && /Infantry|Mounted|Beast/i.test(t.kw || '')) {
          S.anti = S.anti ? Math.min(S.anti, 2) : 2;
          S.cw.push(['ok', 'Swallow Whole (The Red Terror): unmodified 2+ scores a Critical Wound against Infantry/Mounted/Beast.']);
        }
        if (/^Norn (Emissary|Assimilator)$/.test(u.name) && u.singularTargetId && u.singularTargetId === t.id) {
          S.rha = true;
          S.wra = true;
          S.ch.push(['ok', 'Singular Purpose: re-roll Hit rolls against nominated prey.']);
          S.cw.push(['ok', 'Singular Purpose: re-roll Wound rolls against nominated prey.']);
        }

        // Cross-unit Tyranid Target Debuffs
        if (sh && t.symbiotic === curT) {
          S.r1 = true;
          S.ch.push(['ok', 'Symbiotic Targeting (Exocrine): re-roll Hit rolls of 1 in Shooting.']);
        }
        if (sh && t.pyroStrip === curT) {
          U.stripCover(S, 'Burning Spray (Pyrovores): target cannot have the Benefit of Cover.');
        }
        if (t.bs && U.hasEnemyWithin(t, 12, 'Neurolictor', ctx)) {
          S.wm += 1;
          S.cw.push(['ok', 'Psychological Saboteur (Neurolictor 12" Aura): +1 to Wound against Battle-shocked target.']);
        }
      }

      /* ---- 3. Defender Is Tyranids ---- */
      if (tTyr) {
        var innateStealth = /^(Deathleaper|Lictor|Neurolictor|Parasite of Mortrex|Von Ryan's Leapers|Venomthropes)$/.test(t.name);
        var nearVenomthropes = U.hasFriendlyWithin(t, 6, 'Venomthropes', ctx, true);

        if (sh) {
          if (innateStealth) {
            S.hm -= 1;
            S.ch.push(['bad', 'Stealth (' + t.name + '): incoming ranged attacks suffer -1 to Hit.']);
          } else if (nearVenomthropes && !/Monster/i.test(t.kw || '')) {
            S.hm -= 1;
            S.ch.push(['bad', 'Foul Spores (Venomthropes 6" Aura): Stealth (-1 to Hit vs ranged).']);
          }
          if (nearVenomthropes && !S.ignoresCover && !S.cv) {
            S.cv = 1;
            S.ch.push(['bad', 'Foul Spores (Venomthropes 6" Aura): grants Benefit of Cover (-1 BS).']);
          }
        }
        if (S.inv > 6 && U.hasFriendlyWithin(t, 6, 'Zoanthropes', ctx, true)) {
          S.inv = 6;
          S.cs.push(['ok', 'Warp Field (Zoanthropes 6" Aura): 6+ Invulnerable Save.']);
        }
        if (U.hasDet(armT, 'Synaptic Nexus') && armT.imperative === 'augmentation' &&
            armT.imperativeRound === round && isWithinSynapse(t, ctx) && S.inv > 5) {
          S.inv = 5;
          S.cs.push(['ok', 'Synaptic Imperative (Synaptic Augmentation): 5+ Invulnerable Save.']);
        }
        if (U.hasDet(armT, 'Warrior Bioform Onslaught') && S.inv > 5 &&
            (U.hasUnitOrLeader(t, /^(Tyranid Prime with Lash Whip|Winged Tyranid Prime)$/) ||
             /^Tyranid Warriors with (Ranged|Melee) Bio-weapons$/.test(t.name))) {
          S.inv = 5;
          S.cs.push(['ok', 'Leader-beasts (Warrior Bioform Onslaught): 5+ Invulnerable Save.']);
        }
        if (t.alienPhysTurn === curT && S.S > R.T) {
          S.wm -= 1;
          S.cw.push(['bad', 'Alien Physiology: incoming attacks with S > T suffer -1 to Wound.']);
        }
      }

      return U.finalizeAttackState(S, R, ctx);
    }
  };

  /* ---- Register Custom Terrain, Keyword Fallback, Faction & Fallback AI Profiles ---- */

  if (typeof WH.registerTerrainType === 'function' && !(WH.terrainTypes && WH.terrainTypes.tunnel)) {
    WH.registerTerrainType('tunnel', {
      name: 'Tunnel Marker',
      radius: 0.7874,
      desc: '40mm Subterranean Assault marker: friendly Reserves may arrive wholly within 9" and >6" from enemies; collapses if an enemy non-Aircraft unit ends a move within 3".'
    });
  }

  if (typeof WH.registerKeyword === 'function' && !(WH.keywords && WH.keywords.TL)) {
    WH.registerKeyword('TL', {
      name: 'Twin-linked',
      label: 'Twin-linked',
      desc: 'Re-roll failed Wound rolls.',
      onWoundMods: function (s) {
        s.wra = true;
        if (Array.isArray(s.cw)) s.cw.push(['ok', 'Twin-linked: re-roll failed Wound rolls.']);
      }
    });
  }

  WH.registerFaction('tyranids', {
    name: 'Tyranids',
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
    ARMYRULE: ARMYRULE,
    radiusFn: tyranidRadius,
    deepStrike: DEEP_STRIKE,
    infiltrators: INFILTRATORS,
    scouts: SCOUTS,
    fnp: FNP,
    fnpMW: FNP_MW,
    roles: ROLES,
    aiRole: AI_ROLE,
    hooks: hooks
  });

  U.registerProfiles('tyranids', 'invasion-fleet', {
    'invasion-fleet': {
      label: 'Invasion Fleet (Synapse Web, Exocrines & Balanced Bio-Swarm)',
      preferredDetachments: ['Invasion Fleet', 'Warrior Bioform Onslaught', 'Synaptic Nexus'],
      roleWeights: { hybrid: 1.35, gunline: 1.35, melee: 1.25, screen: 1.15, artillery: 1.15, transport: 0.9, aircraft: 0.85 },
      advanceBias: 1.15,
      stageInCover: 1.15,
      objectiveBias: 1.25,
      deploy: {
        forwardUnits: ['Norn Emissary', 'Maleceptor', 'Hive Tyrant', 'Hormagaunts', 'Genestealers', 'Broodlord', 'Lictor', 'Neurolictor', 'Tyranid Warriors with Melee Bio-weapons'],
        backlineUnits: ['Exocrine', 'Tyrannofex', 'Zoanthropes', 'Neurotyrant', 'Biovores'],
        screenUnits: ['Termagants', 'Neurogaunts'],
        reservesUnits: ['Gargoyles', 'Trygon', 'Raveners'],
        preferRuinsFor: ['Genestealers', 'Zoanthropes', 'Hive Guard', 'Barbgaunts']
      },
      shooting: { focusObjectivesMultiplier: 3.1, targetPriority: ['Vehicle', 'Monster', 'Elite', 'Infantry', 'Character'] },
      charge: { maxChargeDist: 9, priorityOrder: ['Genestealers', 'Broodlord', 'Norn Emissary', 'Maleceptor', 'Tyranid Warriors with Melee Bio-weapons', 'Hormagaunts'] }
    }
  }, true);
})(typeof globalThis !== 'undefined' ? globalThis : window);
