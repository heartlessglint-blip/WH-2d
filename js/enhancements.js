// js/enhancements.js
// Warhammer 40,000 (11th Edition + Dec 2026 Balance Dataslate & MFM v1.7)
// Complete Army Muster Enhancements Engine (25.03-25.04), [Unique] Detachment Tag Locks,
// 1,000pt Solo 3-DP Exception, All-33-Army Enhancement Catalog & Live Tabletop Hooks.
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var D = WH.ensureDataTables ? WH.ensureDataTables() : (WH.data = WH.data || {});
  var R = (WH.rules = WH.rules || {});
  var F = (WH.factions = WH.factions || {});

  /* ============================================================================
   * 1. 11E [UNIQUE] DETACHMENT TAGS & SOLO 3-DP INCURSION VALIDATION (25.03)
   * ============================================================================ */

  var DET_TAGS = {
    // Space Marines Codex & Chapters
    'Assault Brethren': 'Doctrines',
    'Tactical Brethren': 'Doctrines',
    'Devastator Brethren': 'Doctrines',
    'Tacticus Attack Force': 'Tacticus',
    'Tacticus Firestorm Force': 'Tacticus',
    'Phobos Shadow Force': 'Phobos',
    'Phobos Shock Force': 'Phobos',
    'Shadowmark Talon': 'Phobos',
    'Gravis Linebreaker Force': 'Gravis',
    'Gravis Siege Force': 'Gravis',
    'Terminator Storm Force': 'Terminator',
    'Wrath of the Rock': 'Terminator',
    'Ironstorm Spearhead': 'Ironstorm',
    "Medusa's Wrath": 'Ironstorm',
    'Darkflight Pursuit': 'Ironstorm',
    // Adeptus Custodes
    'Aquilon Shield': 'Shield Host',
    'Dread Host': 'Shield Host',
    'Emissaries Imperatus': 'Shield Host',
    "Emperor's Chosen": 'Shield Host',
    'Shadowkeepers': 'Shield Host',
    'Solar Watch': 'Shield Host',
    // Imperial Knights
    'Spearhead-At-Arms': 'Armigers',
    'Throne-Bonded Outriders': 'Armigers',
    // Adepta Sororitas
    'Champions of Faith': 'Reverend',
    'Sacred Champions': 'Reverend',
    // Adeptus Mechanicus
    'Data-Psalm Conclave': 'Data-Psalm',
    'Luminen Auto-choir': 'Data-Psalm',
    // Necrons
    'Hypercrypt Legion': 'Hypercrypt',
    'Skyshroud Spearhead': 'Hypercrypt',
    'Awakened Dynasty': 'Dynasty',
    'Hand of the Dynasty': 'Dynasty',
    // T'au Empire
    'Retaliation Cadre': 'Retaliation',
    'Experimental Prototype Cadre': 'Retaliation'
  };

  D.DET_TAGS = Object.assign(D.DET_TAGS || {}, DET_TAGS);

  function detTagOf(detName) {
    return DET_TAGS[detName] || null;
  }

  function getDetachmentTagConflict(dets) {
    var seen = {};
    var list = Array.isArray(dets) ? dets : [];
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      var tag = detTagOf(d);
      if (!tag) continue;
      if (seen[tag] && seen[tag] !== d) {
        return '[' + tag + '] tag conflict: cannot combine ' + seen[tag] + ' with ' + d;
      }
      seen[tag] = d;
    }
    return '';
  }

  function dpOfDets11e(dets) {
    var DPC = D.DPC || {};
    return (dets || []).reduce(function (s, d) { return s + (DPC[d] != null ? DPC[d] : 1); }, 0);
  }

  function isSolo3DpIncursionAllowed(dets, maxPoints, maxDp) {
    var pts = +maxPoints || 1000;
    var lim = +maxDp || (pts <= 500 ? 1 : pts >= 2000 ? 3 : 2);
    if (lim >= 3) return false;
    if (pts >= 900 && pts <= 1250 && Array.isArray(dets) && dets.length === 1) {
      return dpOfDets11e(dets) === 3;
    }
    return false;
  }

  function isDetachmentSelectionLegal(dets, maxPoints, maxDp) {
    if (!Array.isArray(dets) || !dets.length) return false;
    if (getDetachmentTagConflict(dets)) return false;
    var dp = dpOfDets11e(dets);
    var pts = +maxPoints || 1000;
    var lim = +maxDp || (pts <= 500 ? 1 : pts >= 2000 ? 3 : 2);
    return dp <= lim || isSolo3DpIncursionAllowed(dets, pts, lim);
  }

  /* ============================================================================
   * 2. ENHANCEMENT REGISTRY & CATALOG BUILDER
   * ============================================================================ */

  var ENH_BY_ID = {};
  var ENH_BY_DET = {};

  function E(id, det, name, cost, desc, opts) {
    var o = opts || {};
    var obj = {
      id: id,
      det: det,
      name: name,
      cost: cost,
      desc: desc,
      kwReq: o.kwReq || null,
      kwExclude: o.kwExclude || null,
      unitNames: o.unitNames || null,
      isUpgrade: !!o.isUpgrade,
      exemptFromCap: !!o.exemptFromCap,
      extraLeads: o.extraLeads || null,
      effects: o.effects || {}
    };
    ENH_BY_ID[id] = obj;
    if (!ENH_BY_DET[det]) ENH_BY_DET[det] = [];
    if (!ENH_BY_DET[det].some(function (x) { return x.id === id; })) {
      ENH_BY_DET[det].push(obj);
    }
    return obj;
  }

  /* ---- BATCH E2: IMPERIUM (NON-SM) ---- */

  // 1. Adeptus Custodes (13 Detachments — Oct 2026 11e Codex & Dec 2026 MFM v1.7)
  E('ac_hall_armouries', 'Guardians of the Throne', 'From the Hall of Armouries', 15, 'Bearer melee weapons gain +1 Strength, +1 Damage, and [Devastating Wounds].', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', meleeS: 1, meleeD: 1, devWounds: true } });
  E('ac_radiant_mantle', 'Guardians of the Throne', 'Radiant Mantle', 30, 'Enemy ranged attacks targeting the bearer\u2019s unit from within 12" suffer -1 to Hit.', { kwExclude: /Anathema Psykana/i, effects: { minus1HitRanged: true } });
  E('ac_castellans_mark', 'Guardians of the Throne', "Castellan's Mark", 20, 'Bearer\u2019s unit gains Scouts 6" and pre-battle tactical redeployment.', { kwExclude: /Anathema Psykana/i, effects: { scouts: 6 } });
  E('ac_augury_uplink', 'Guardians of the Throne', 'Augury Uplink', 40, 'Bearer gains Feel No Pain 5+ and once per battle round reduces a Core Stratagem by 1 CP.', { kwExclude: /Anathema Psykana/i, effects: { fnp: 5 } });

  E('ac_praesidium_shield', 'Aquilon Shield', 'Praesidium Aegis', 15, 'Add +2 to the bearer\u2019s Wounds characteristic and worsen incoming AP by 1.', { kwExclude: /Anathema Psykana/i, effects: { dW: 2, minus1Ap: true } });
  E('ac_inspirational', 'Aquilon Shield', 'Inspirational Exemplar', 10, 'Add +1 to Objective Control and improve Leadership by 1 for models in the bearer\u2019s unit.', { kwExclude: /Anathema Psykana/i, effects: { dOc: 1, dLd: -1 } });

  E('ac_unstoppable_dest', 'Dread Host', 'Unstoppable Destroyer', 25, 'Bearer\u2019s unit adds +1 to Charge rolls and melee weapons gain [Sustained Hits 1] on the charge.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'unit', sustainedHits: 1 } });
  E('ac_arae_shrike', 'Dread Host', 'Arae-Shrike', 20, 'Bearer\u2019s unit can arrive via Deep Strike in Battle Round 1 and denies enemy Overwatch on arrival.', { kwExclude: /Anathema Psykana/i, effects: { deepStrike: true, noOverwatch: true } });

  E('ac_mantle_emissary', 'Emissaries Imperatus', 'Mantle of the Emissary', 15, 'Bearer\u2019s unit ignores negative Hit and Wound modifiers and adds +1" Move.', { kwExclude: /Anathema Psykana/i, effects: { dMove: 1, scope: 'unit', rerollHit1: true } });
  E('ac_voice_throne', 'Emissaries Imperatus', 'Voice of the Golden Throne', 20, 'Bearer\u2019s unit is eligible to Shoot and Charge in a turn in which it Fell Back.', { kwExclude: /Anathema Psykana/i, effects: { fallBackShoot: true, fallBackCharge: true } });

  E('ac_auric_exemplar', "Emperor's Chosen", 'Auric Exemplar', 15, 'Bearer gains +2 melee Attacks and re-rolls Wound rolls against Monster and Vehicle units.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', meleeA: 2, antiMonsterVehicle4: true } });
  E('ac_emperors_light', "Emperor's Chosen", "Emperor's Light", 15, 'Models in the bearer\u2019s unit gain Feel No Pain 4+ against Mortal Wounds and Psychic Attacks.', { kwExclude: /Anathema Psykana/i, effects: { fnpMW: 4 } });

  E('ac_bane_abom', 'Shadowkeepers', 'Bane of Abominations', 20, 'Bearer\u2019s melee weapons gain [Anti-Monster 4+, Anti-Vehicle 4+] and +1 Damage.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', meleeD: 1, antiMonsterVehicle4: true } });
  E('ac_stasis_oubliette', 'Shadowkeepers', 'Stasis Oubliette', 25, 'Bearer\u2019s unit has Fights First.', { kwExclude: /Anathema Psykana/i, effects: { fightsFirst: true } });

  E('ac_sally_forth', 'Solar Watch', 'Sally Forth', 20, 'Bearer\u2019s unit adds +2" Move and can Charge after Advancing.', { kwExclude: /Anathema Psykana/i, effects: { dMove: 2, advCharge: true } });
  E('ac_eagles_eye', 'Solar Watch', "Eagle's Eye", 15, 'Improve bearer\u2019s Invulnerable Save and add +1 AP to ranged attacks.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', rangeAP: 1, rerollHit1: true } });

  E('ac_edge_blade', 'Auric Champions', 'Edge of the Blade', 15, 'Bearer gains +2 melee Attacks and [Precision].', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', meleeA: 2, precision: true } });
  E('ac_flawless_blade', 'Auric Champions', 'Flawless Bladework', 15, 'Bearer scores Critical Hits on 5+ in melee.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', critHit5: true } });

  E('ac_caducatrix', 'Honoured Companions', "Pareldor's Caducatrix", 20, 'Bearer gains Feel No Pain 5+ and +1 Wound.', { kwExclude: /Anathema Psykana/i, effects: { dW: 1, fnp: 5 } });
  E('ac_superior_creation', 'Lions of the Emperor', 'Superior Creation', 25, 'Bearer gains Feel No Pain 5+ and +1 Toughness.', { kwExclude: /Anathema Psykana/i, effects: { dT: 1, fnp: 5 } });
  E('ac_leonine_ferocity', 'Lions of the Emperor', 'Leonine Ferocity', 15, 'Bearer gains +1 melee Strength and +1 melee AP.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'bearer', meleeS: 1, meleeAP: 1 } });

  E('ac_moritoi_ward', 'Might of the Moritoi', 'Genalchemic Warding', 15, 'Bearer\u2019s unit suffers -1 to incoming Wound rolls when Strength > Toughness.', { kwExclude: /Anathema Psykana/i, effects: { minus1Wound: true } });
  E('ac_not_shell_wasted', 'Grav-assault Force', 'Not a Shell Wasted', 10, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover] and re-roll Hit rolls of 1.', { kwExclude: /Anathema Psykana/i, effects: { scope: 'unit', ignoresCover: true, rerollHit1: true } });
  E('ac_lightning_descent', 'Grav-assault Force', 'Lightning Descent', 15, 'Bearer\u2019s unit gains Scouts 6" and [Assault] on ranged weapons.', { kwExclude: /Anathema Psykana/i, effects: { scouts: 6, advShoot: true } });

  E('ac_enhanced_voidsheen', 'Null Maiden Vigil', 'Enhanced Voidsheen Cloak', 10, 'Anathema Psykana only: bearer gains Stealth and -1 incoming Damage (min 1).', { kwReq: /Anathema Psykana/i, effects: { stealth: true, minus1Dmg: true } });
  E('ac_oblivion_knight', 'Null Maiden Vigil', 'Oblivion Knight', 10, 'Anathema Psykana only: +1 to Hit and +1 to Wound in melee.', { kwReq: /Anathema Psykana/i, effects: { scope: 'unit', meleeHit: 1, meleeWound: 1 } });

  // 2. Grey Knights (9 Detachments — v1.3)
  E('gk_radiant_champ', 'Warpbane Task Force', 'Radiant Champion', 15, 'Bearer melee weapons gain [Precision] and inflict +1 Damage against Characters/Daemons.', { kwReq: /Infantry/i, effects: { scope: 'bearer', meleeD: 1, precision: true } });
  E('gk_paragon_sanctity', 'Warpbane Task Force', 'Paragon of Sanctity', 10, 'Bearer\u2019s unit always counts as wholly within Hallowed Ground (+1 Hit / reroll Hit 1s).', { effects: { scope: 'unit', rerollHit1: true } });
  E('gk_phial_abyss', 'Warpbane Task Force', 'Phial of the Abyss', 25, 'Models in the bearer\u2019s unit gain Stealth.', { kwReq: /Infantry/i, effects: { stealth: true } });
  E('gk_mandulian', 'Warpbane Task Force', 'Mandulian Reliquary', 20, 'Add +3 to the Objective Control characteristic of the bearer\u2019s unit.', { effects: { dOc: 3 } });

  E('gk_purity_purpose', 'Brotherhood Strike', 'Purity of Purpose', 15, 'Re-roll Charge rolls on a turn arriving from Deep Strike and add +1 melee Hit.', { effects: { scope: 'unit', meleeHit: 1 } });
  E('gk_blinding_aura', 'Brotherhood Strike', 'Blinding Aura', 10, 'Enemy units cannot use Fire Overwatch against the bearer\u2019s unit.', { effects: { noOverwatch: true } });
  E('gk_banishing_wave', 'Brotherhood Strike', 'Banishing Wave', 20, 'Psychic weapons in the bearer\u2019s unit gain [Devastating Wounds] on Deep Strike arrival.', { effects: { scope: 'bearer', devWounds: true } });
  E('gk_tome_forbidden', 'Brotherhood Strike', 'Tome of Forbidden Ways', 25, 'Bearer\u2019s unit gains +1 to Wound with Psychic weapons.', { effects: { scope: 'unit', rangeWound: 1 } });

  E('gk_sanctic_reaper', 'Hallowed Conclave', 'Sanctic Reaper', 15, 'Terminator model only: add +3 to the Attacks characteristic of the bearer\u2019s melee weapons.', { kwReq: /Terminator/i, effects: { scope: 'bearer', meleeA: 3 } });
  E('gk_eye_augurium', 'Hallowed Conclave', 'Eye of the Augurium', 20, 'Target the bearer\u2019s unit with Heroic Intervention for -1 CP.', { effects: { stratDiscountHi: true } });
  E('gk_nemesis_rounds', 'Hallowed Conclave', 'Nemesis Rounds', 10, 'Ranged weapons equipped by the bearer\u2019s unit improve AP by 1.', { effects: { scope: 'unit', rangeAP: 1 } });
  E('gk_inescapable', 'Hallowed Conclave', 'Inescapable Judgement', 15, 'Enemy units within Engagement Range suffer mortal peril when Falling Back; +1 melee AP.', { effects: { scope: 'bearer', meleeAP: 1 } });

  E('gk_sixty_sixth', 'Banishers', 'The Sixty-sixth Seal', 25, 'Ranged weapons equipped by the bearer\u2019s unit improve AP by 1.', { effects: { scope: 'unit', rangeAP: 1 } });
  E('gk_sigil_hunt', 'Banishers', 'Sigil of the Hunt', 15, 'Models in the bearer\u2019s unit re-roll ranged Hit rolls of 1.', { effects: { scope: 'unit', rerollHit1: true } });
  E('gk_pyresoul', 'Banishers', 'Pyresoul', 20, 'Bearer\u2019s Psychic attacks gain +1 Strength and +1 Damage.', { effects: { scope: 'bearer', psychicS: 1, psychicD: 1 } });
  E('gk_ephemeral_tome', 'Banishers', 'The Ephemeral Tome', 15, 'Add +2" Move to the bearer\u2019s unit.', { effects: { dMove: 2 } });

  E('gk_driven_duty', 'Sanctic Spearhead', 'Driven by Duty', 15, 'Bearer\u2019s unit can Pile In and Consolidate up to 6".', { effects: { pile6: true } });
  E('gk_sigil_exigence', 'Sanctic Spearhead', 'Sigil of Exigence', 30, 'Once per battle reactive teleport when targeted by shooting; grants Stealth.', { effects: { stealth: true } });
  E('gk_quickening_foci', 'Sanctic Spearhead', 'Quickening Foci', 15, 'Bearer\u2019s unit is eligible to Charge after Advancing.', { effects: { advCharge: true } });

  E('gk_doomseer', 'Augurium Task Force', "Doomseer's Amulet", 20, 'Enemy units targeting the bearer\u2019s unit beyond 12" suffer -1 to Hit.', { effects: { minus1HitRanged: true } });
  E('gk_shield_prophecy', 'Augurium Task Force', 'Shield of Prophecy', 15, 'Bearer gains Feel No Pain 5+.', { effects: { fnp: 5 } });
  E('gk_psychic_celerity', 'Argent Assault', 'Psychic Celerity', 15, 'Bearer\u2019s unit adds +2" Move and [Assault] on ranged weapons.', { effects: { dMove: 2, advShoot: true } });
  E('gk_purgation_focus', 'Fires of Purgation', 'Cleansing Halo', 15, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover] and [Sustained Hits 1].', { effects: { scope: 'unit', ignoresCover: true, sustainedHits: 1 } });
  E('gk_immaterial_ward', 'Immaterial Interdiction', 'Aegis Reliquary', 15, 'Models in the bearer\u2019s unit gain Feel No Pain 4+ against Mortal Wounds and Psychic Attacks.', { effects: { fnpMW: 4 } });

  // 3. Astra Militarum (8 Detachments — v1.4)
  E('ig_grand_strategist', 'Combined Arms', 'Grand Strategist', 15, 'Officer only: bearer can issue 1 additional Order in your Command phase and unit re-rolls Hit 1s.', { kwReq: /Officer/i, effects: { scope: 'unit', rerollHit1: true, orderBonus: 1 } });
  E('ig_drill_commander', 'Combined Arms', 'Drill Commander', 20, 'Officer only (11e Errata): bearer can issue 1 additional Order and can issue Orders to Regiment, Squadron, and Titanic units.', { kwReq: /Officer/i, effects: { orderBonus: 1, orderAllTypes: true } });
  E('ig_death_mask', 'Combined Arms', 'Death Mask of Ollanius', 10, 'While Battle-shocked, models in the bearer\u2019s unit keep Objective Control 1 instead of 0.', { kwReq: /Infantry/i, effects: { keepOcWhenShocked: true, dLd: -1 } });
  E('ig_reactive_cmd', 'Combined Arms', 'Reactive Command', 15, 'Officer only: issue Orders reactively and improve unit Save against ranged fire.', { kwReq: /Officer/i, effects: { fnp: 6 } });

  E('ig_calm_under_fire', 'Hammer of the Emperor', 'Calm Under Fire', 15, 'Squadron Officer only: +1 to ranged Hit rolls and issue 1 extra Squadron Order.', { kwReq: /Squadron/i, effects: { scope: 'bearer', rangeHit: 1, orderBonus: 1 } });
  E('ig_veteran_crew', 'Hammer of the Emperor', 'Veteran Crew', 20, 'Squadron Officer only: re-roll Hit rolls of 1 and Wound rolls of 1 with ranged weapons.', { kwReq: /Squadron/i, effects: { scope: 'bearer', rerollHit1: true, rerollWound1: true } });
  E('ig_indomitable_steed', 'Hammer of the Emperor', 'Indomitable Steed', 15, 'Bearer gains Feel No Pain 5+.', { effects: { fnp: 5 } });

  E('ig_titan_killer', 'Steel Hammer', 'Titan Killer', 20, 'Squadron Officer only: main turret ranged weapons gain +1 AP and [Anti-Vehicle 4+].', { kwReq: /Squadron/i, effects: { scope: 'bearer', rangeAP: 1, antiMonsterVehicle4: true } });
  E('ig_engine_speaker', 'Steel Hammer', 'Engine Speaker', 15, 'Regimental Enginseer only: Lone Operative shroud and +1 Hit to repaired Vehicle.', { unitNames: ['Regimental Enginseer'], effects: { loneOp: true, fnp: 5 } });

  E('ig_spec_ops', 'Grizzled Company', 'Spec Ops Veteran', 15, 'Infantry Officer only: bearer\u2019s unit gains Stealth and Infiltrators.', { kwReq: /Infantry/i, effects: { stealth: true, infiltrators: true } });
  E('ig_aquilan_eye', 'Grizzled Company', 'Aquilan Eye', 20, 'Ranged weapons in the bearer\u2019s unit improve AP by 1.', { kwReq: /Infantry/i, effects: { scope: 'unit', rangeAP: 1 } });

  E('ig_bombast_vox', 'Bridgehead Strike', 'Bombast-class Vox-array', 20, 'Tempestus Officer: extend Order range to 24" and re-roll Hit rolls of 1.', { kwReq: /Infantry/i, effects: { scope: 'unit', rerollHit1: true, orderRange: 24 } });
  E('ig_priority_beacon', 'Bridgehead Strike', 'Priority-drop Beacon', 25, 'Bearer\u2019s unit gains Deep Strike and can arrive in Battle Round 1.', { kwReq: /Infantry/i, effects: { deepStrike: true, turn1DeepStrike: true } });

  E('ig_eager_advance', 'Siege Regiment', 'Eager Advance', 15, 'Bearer\u2019s unit gains Scouts 6".', { kwReq: /Infantry/i, effects: { scouts: 6 } });
  E('ig_stalwart_honours', 'Siege Regiment', "Stalwart's Honours", 15, 'Models in the bearer\u2019s unit gain Feel No Pain 6+ and +1 Leadership.', { kwReq: /Infantry/i, effects: { fnp: 6, dLd: -1 } });

  E('ig_vanguard_honours', 'Mechanised Assault', 'Vanguard Honours', 15, 'Bearer\u2019s unit can Shoot and Charge after disembarking from an Advancing Transport.', { kwReq: /Infantry/i, effects: { advShoot: true, advCharge: true } });
  E('ig_sacred_unguents', 'Mechanised Assault', 'Sacred Unguents', 10, 'Ranged weapons in the bearer\u2019s unit re-roll Wound rolls of 1.', { effects: { scope: 'unit', rerollWound1: true } });

  E('ig_guerrilla_honours', 'Recon Element', 'Guerrilla Honours', 20, 'Bearer\u2019s unit gains Infiltrators and Stealth.', { kwReq: /Infantry/i, effects: { infiltrators: true, stealth: true } });
  E('ig_survival_gear', 'Recon Element', 'Survival Gear', 15, 'Bearer\u2019s unit gains Scouts 6" and Feel No Pain 6+.', { kwReq: /Infantry/i, effects: { scouts: 6, fnp: 6 } });

  // 4. Imperial Knights (8 Detachments; Throne-Bonded Outriders has 0 Enhancements)
  E('ik_mysterious_guardian', 'Freeblade Company', 'Mysterious Guardian', 35, 'Bearer gains Deep Strike and once per battle can redeploy via Strategic Reserves.', { effects: { deepStrike: true } });
  E('ik_sanctuary', 'Freeblade Company', 'Sanctuary', 20, 'Bearer has a 5+ Invulnerable Save against melee attacks as well as ranged attacks.', { effects: { inv: 5 } });
  E('ik_hunters_eye', 'Freeblade Company', "Hunter's Eye", 15, 'Ranged weapons equipped by the bearer gain [Ignores Cover] and +1 AP vs Monsters/Vehicles.', { effects: { scope: 'bearer', ignoresCover: true } });
  E('ik_bringer_justice', 'Freeblade Company', 'Bringer of Justice', 25, 'Bearer melee weapons gain +1 Attack and [Lethal Hits].', { effects: { scope: 'bearer', meleeA: 1, lethalHits: true } });

  E('ik_pennant_fury', 'Questoris Companions', 'Pennant of Silvered Fury', 25, 'Questoris model only: melee weapons gain [Sustained Hits 1] (+2 Attacks when Honoured).', { kwReq: /Questoris/i, effects: { scope: 'bearer', meleeA: 1, sustainedHits: 1 } });
  E('ik_wyrmslayer', 'Questoris Companions', 'Wyrmslayer Divination', 20, 'Ranged attacks gain [Anti-Monster 4+, Anti-Fly 4+].', { effects: { scope: 'bearer', antiMonsterVehicle4: true } });

  E('ik_iron_chalice', 'Valourstrike Lance', 'Bearer of the Iron Chalice', 20, 'Bearer heals D3 lost wounds in Command phase and gains Feel No Pain 6+.', { effects: { fnp: 6 } });
  E('ik_evanescent_ion', 'Valourstrike Lance', 'Bearer of the Evanescent Ion', 15, 'Bearer gains Stealth against ranged attacks.', { effects: { stealth: true } });
  E('ik_lancers_sigil', 'Valourstrike Lance', "Bearer of the Lancer's Sigil", 25, 'Bearer can Charge after Advancing.', { effects: { advCharge: true } });

  E('ik_mentors_pride', 'Spearhead-At-Arms', "Mentor's Pride", 20, 'Questoris model: +1 melee Hit and extends Bondsman range.', { effects: { scope: 'bearer', meleeHit: 1 } });
  E('ik_martial_tuition', 'Spearhead-At-Arms', 'Martial Tuition', 15, 'Bearer re-rolls Hit rolls of 1.', { effects: { scope: 'bearer', rerollHit1: true } });

  E('ik_vengeful_tread', 'Gate Warden Lance', 'Vengeful Tread', 20, 'Bearer adds +2 Objective Control and +1 melee AP.', { effects: { dOc: 2, scope: 'bearer', meleeAP: 1 } });
  E('ik_augury_halo', 'Gate Warden Lance', 'Augury Halo', 15, 'Bearer ranged weapons gain [Ignores Cover].', { effects: { scope: 'bearer', ignoresCover: true } });

  E('ik_opus_machina', 'Questor Forgepact', 'Knight of the Opus Machina', 15, 'Bearer re-rolls Hit rolls of 1 in Shooting and regains +1 extra wound when repaired.', { effects: { scope: 'bearer', rerollHit1: true } });
  E('ik_blessed_plate', 'Dominus Foebreakers', 'Blessed Plate', 25, 'Dominus model only: gain a 2+ Save and Feel No Pain 6+.', { kwReq: /Dominus/i, effects: { setSv: 2, fnp: 6 } });
  E('ik_autoloaders', 'Dominus Foebreakers', 'Archeotech Autoloaders', 20, 'Dominus model only: ranged weapons gain [Sustained Hits 1].', { kwReq: /Dominus/i, effects: { scope: 'bearer', sustainedHits: 1 } });

  // 5. Adepta Sororitas (8 Detachments — Sanctified Orators exemptFromCap!)
  E('so_blade_ellynor', 'Hallowed Martyrs', 'Blade of Saint Ellynor', 15, 'Bearer melee weapons gain +1 Attacks, +1 Strength, +1 Damage, and [Precision] (+2 while wounded).', { effects: { scope: 'bearer', meleeA: 1, meleeS: 1, meleeD: 1, precision: true } });
  E('so_mantle_ophelia', 'Hallowed Martyrs', 'Mantle of Ophelia', 20, 'Reduce incoming Damage allocated to the bearer by 1 (to a minimum of 1).', { effects: { minus1Dmg: true } });
  E('so_chaplet_sacrifice', 'Hallowed Martyrs', 'Chaplet of Sacrifice', 25, 'Re-roll 1 Miracle Die at end of turn and bearer gains Feel No Pain 5+.', { effects: { fnp: 5 } });
  E('so_through_suffering', 'Hallowed Martyrs', 'Through Suffering, Strength', 25, 'Bearer gains +1 Attacks, +1 Strength, and +1 Wounds (+2 while injured).', { effects: { dW: 1, scope: 'bearer', meleeA: 1, meleeS: 1 } });

  E('so_triptych_judgement', 'Champions of Faith', 'Triptych of Judgement', 15, 'Models in the bearer\u2019s unit ignore BS/WS/Hit penalties and re-roll Hit 1s.', { effects: { scope: 'unit', rerollHit1: true } });
  E('so_mark_devotion', 'Champions of Faith', 'Mark of Devotion', 20, 'Bearer gains +2 melee Attacks and +1 melee Damage while Righteous.', { effects: { scope: 'bearer', meleeA: 2, meleeD: 1 } });
  E('so_eyes_oracle', 'Champions of Faith', 'Eyes of the Oracle', 10, 'Bearer\u2019s weapons gain [Precision] (+1 CP when destroying an enemy Character).', { effects: { scope: 'bearer', precision: true } });

  E('so_fire_and_fury', 'Bringers of Flame', 'Fire and Fury', 30, 'Torrent weapons in the bearer\u2019s unit gain +1 Attacks and other ranged weapons gain [Sustained Hits 1].', { effects: { scope: 'unit', sustainedHits: 1 } });
  E('so_iron_surplice', 'Bringers of Flame', 'Iron Surplice of Saint Istalela', 10, 'Bearer has a 2+ Save and Feel No Pain 5+.', { effects: { setSv: 2, fnp: 5 } });
  E('so_righteous_rage', 'Bringers of Flame', 'Righteous Rage', 15, 'Bearer gains +1 melee Attacks and +1 Strength.', { effects: { scope: 'bearer', meleeA: 1, meleeS: 1 } });

  E('so_catechism_penitence', 'Penitent Host', 'Catechism of Divine Penitence', 20, 'Penitent model only: unit gains [Sustained Hits 1] and Critical Hits on 5+ in melee.', { kwReq: /Penitent/i, effects: { scope: 'unit', sustainedHits: 1, critHit5: true } });
  E('so_psalm_judgement', 'Penitent Host', 'Psalm of Righteous Judgement', 30, 'Penitent unit gains Feel No Pain 5+.', { effects: { fnp: 5 } });

  E('so_litanies_faith', 'Army of Faith', 'Litanies of Faith', 10, 'Canoness/Palatine: improve Leadership by 1 and re-roll Wound rolls of 1.', { effects: { dLd: -1, scope: 'unit', rerollWound1: true } });
  E('so_divine_aspect', 'Army of Faith', 'Divine Aspect', 5, 'Worsen enemy Leadership within 12" and add +1 OC to bearer.', { effects: { dOc: 1 } });

  E('so_hagiomnifex', 'Sanctified Orators', 'Hagiomnifex', 15, 'Hymns of Battle (Free Slot — does not count toward army Enhancement cap): +1 OC and Feel No Pain 6+ for led unit.', { exemptFromCap: true, effects: { dOc: 1, fnp: 6 } });
  E('so_writ_compunction', 'Sacred Champions', 'Writ of Compunction', 15, 'Add +1 to Objective Control of models in the bearer\u2019s unit.', { effects: { dOc: 1 } });
  E('so_condemnation_torch', 'Chorus of Condemnation', 'Brazier of Condemnation', 15, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover] and +1 AP.', { effects: { scope: 'unit', ignoresCover: true, rangeAP: 1 } });

  // 6. Adeptus Mechanicus (10 Detachments — v1.5)
  E('am_dyad_wafers', 'Haloscreed Battle Clade', 'Transoracular Dyad Wafers', 15, 'Cybernetica Datasmith only: Kastelan Robots gain Halo Override and re-roll Hit 1s.', { unitNames: ['Cybernetica Datasmith'], effects: { scope: 'unit', rerollHit1: true, dMove: 2 } });
  E('am_cognitive_reinf', 'Haloscreed Battle Clade', 'Cognitive Reinforcement', 35, 'Tech-Priest only: Conqueror and Protector Imperatives are both active for the bearer\u2019s unit.', { kwReq: /Tech-Priest/i, effects: { scope: 'unit', rangeHit: 1, meleeHit: 1, advShoot: true } });
  E('am_inloaded_lethality', 'Haloscreed Battle Clade', 'Inloaded Lethality', 15, 'Tech-Priest Dominus/Manipulus: +3 melee Attacks and +1 Damage.', { kwReq: /Tech-Priest/i, effects: { scope: 'bearer', meleeA: 3, meleeD: 1 } });
  E('am_sanctified_ord', 'Haloscreed Battle Clade', 'Sanctified Ordnance', 10, 'Ranged weapons in the bearer\u2019s unit gain +6" Range and re-roll Hazardous rolls.', { effects: { scope: 'unit', rerollWound1: true } });

  E('am_cantic_thrallnet', 'Skitarii Hunter Cohort', 'Cantic Thrallnet', 25, 'Skitarii Marshal: select 1 friendly Skitarii unit within 12" to have both Doctrina Imperatives active.', { kwReq: /Skitarii/i, effects: { scope: 'unit', rangeHit: 1, meleeHit: 1 } });
  E('am_clandestine', 'Skitarii Hunter Cohort', 'Clandestine Infiltrator', 20, 'Skitarii model only: bearer\u2019s unit gains Infiltrators and Scouts 6".', { kwReq: /Skitarii/i, effects: { infiltrators: true, scouts: 6 } });
  E('am_veiled_hunter', 'Skitarii Hunter Cohort', 'Veiled Hunter', 10, 'Skitarii Marshal: redeploy up to 3 Skitarii Infantry units and gain Stealth.', { kwReq: /Skitarii/i, effects: { stealth: true } });
  E('am_battlesphere', 'Skitarii Hunter Cohort', 'Battle-sphere Uplink', 30, 'Skitarii model: bearer\u2019s unit can make a 6" Normal move after shooting (+1" Move).', { kwReq: /Skitarii/i, effects: { dMove: 1, advShoot: true } });

  E('am_peerless_erad', 'Rad-Zone Corps', 'Peerless Eradicator', 20, 'Ranged weapons equipped by models in the bearer\u2019s unit gain [Sustained Hits 1].', { effects: { scope: 'unit', sustainedHits: 1 } });
  E('am_malphonic', 'Rad-Zone Corps', 'Malphonic Susurrus', 20, 'While leading a unit, models in that unit have Stealth.', { effects: { stealth: true } });
  E('am_radial_suffusion', 'Rad-Zone Corps', 'Radial Suffusion', 20, 'Expands Rad-Bombardment fallout to 6" beyond enemy DZ; unit gains [Ignores Cover].', { effects: { scope: 'unit', ignoresCover: true } });
  E('am_autoclavic', 'Rad-Zone Corps', 'Autoclavic Denunciation', 15, 'Bearer ranged weapons gain [Anti-Infantry 2+, Anti-Monster 4+].', { effects: { scope: 'bearer', antiMonsterVehicle4: true } });

  E('am_temporcopia', 'Data-Psalm Conclave', 'Temporcopia', 25, 'Cult Mechanicus model only: bearer\u2019s unit has Fights First.', { kwReq: /Cult Mechanicus/i, effects: { fightsFirst: true } });
  E('am_mantle_gnosticarch', 'Data-Psalm Conclave', 'Mantle of the Gnosticarch', 15, 'Reduce Damage allocated to the bearer to 1 and gain Feel No Pain 5+.', { kwReq: /Cult Mechanicus/i, effects: { fnp: 5, minus1Dmg: true } });

  E('am_necromechanic', 'Cohort Cybernetica', 'Necromechanic', 25, 'Tech-Priest only: once per turn change failed save on a Vehicle within 12" to 0 Damage; bearer gains 5+ FNP.', { kwReq: /Tech-Priest/i, effects: { fnp: 5 } });
  E('am_lord_machines', 'Cohort Cybernetica', 'Lord of Machines', 20, 'Tech-Priest: suppress enemy Vehicle shooting within 12" and +1 Hit.', { kwReq: /Tech-Priest/i, effects: { scope: 'unit', rerollHit1: true } });

  E('am_genetor', 'Explorator Maniple', 'Genetor', 25, 'While on Acquisition objective, unit gains 4+ Invulnerable Save.', { effects: { inv: 4 } });
  E('am_logis', 'Explorator Maniple', 'Logis', 20, 'Add +1 to Hit rolls against units on Acquisition objectives.', { effects: { scope: 'unit', rangeHit: 1 } });
  E('am_erad_focus', 'Eradication Cohort', 'Omnissian Targeter', 15, 'Ranged weapons in the bearer\u2019s unit re-roll Wound rolls of 1.', { effects: { scope: 'unit', rerollWound1: true } });
  E('am_forge_master', 'Lords of the Forge', 'Masterwork Bionics', 20, 'Tech-Priest: Vehicle aura re-rolls Hit rolls of 1 and bearer gains 2+ Save.', { kwReq: /Tech-Priest/i, effects: { setSv: 2, scope: 'unit', rerollHit1: true } });
  E('am_acquisitus_array', 'Cohort Acquisitus', 'Acquisitus Servo-skull', 15, 'Add +1 Objective Control to models in the bearer\u2019s unit.', { effects: { dOc: 1 } });
  E('am_luminen_capacitor', 'Luminen Auto-choir', 'Luminen Capacitor', 15, 'Cult Mechanicus unit gains +1 Strength and +1 AP in melee.', { kwReq: /Cult Mechanicus/i, effects: { scope: 'unit', meleeS: 1, meleeAP: 1 } });

  /* ---- BATCH E3: SPACE MARINES (16 SHARED CODEX + 11 CHAPTER SUPPLEMENTS) ---- */

  // Shared 16 Codex Detachments
  E('sm_std_emperor', 'Gladius Task Force', 'Standard of the Emperor Ascendant', 25, 'Ancient/Character: +1 OC, +1 Ld, Feel No Pain 5+, and +1 melee Attack surge.', { effects: { dOc: 1, dLd: -1, fnp: 5 } });
  E('sm_adept_codex', 'Gladius Task Force', 'Adept of the Codex', 20, 'Captain only: Tactical Doctrine (Fall Back & Shoot/Charge) stays active for the bearer\u2019s unit.', { kwReq: /Captain/i, effects: { fallBackShoot: true, fallBackCharge: true } });
  E('sm_laurels_triumph', 'Gladius Task Force', 'Laurels of Triumph', 15, 'Bearer melee weapons gain +1 Strength and +1 AP (+2 in Assault Doctrine).', { effects: { scope: 'bearer', meleeS: 1, meleeAP: 1 } });
  E('sm_artificer_armour', 'Gladius Task Force', 'Artificer Armour', 15, 'Bearer has a 2+ Save and Feel No Pain 5+.', { effects: { setSv: 2, fnp: 5 } });

  E('sm_imperiums_sword', 'Assault Brethren', "Imperium's Sword", 30, 'Bearer melee weapons gain +2 Attacks, +2 Strength, and +1 Damage.', { effects: { scope: 'bearer', meleeA: 2, meleeS: 2, meleeD: 1 } });
  E('sm_furious_assault', 'Assault Brethren', 'Furious Assault [UPGRADE]', 10, 'UPGRADE (Infantry Squad): Melee weapons gain [Sustained Hits 1] against non-Monster/Vehicle units.', { isUpgrade: true, kwReq: /Infantry/i, effects: { scope: 'unit', sustainedHits: 1 } });

  E('sm_laurels_vigilance', 'Tactical Brethren', 'Laurels of Vigilance', 10, 'Reduce Heroic Intervention / Overwatch CP cost by 1 CP and re-roll Hit 1s.', { effects: { stratDiscountHi: true, scope: 'unit', rerollHit1: true } });
  E('sm_tactical_insight', 'Tactical Brethren', 'Tactical Insight', 15, 'Bearer\u2019s unit can Shoot and Charge after Falling Back.', { effects: { fallBackShoot: true, fallBackCharge: true } });

  E('sm_master_firearms', 'Devastator Brethren', 'Master-forged Firearms', 15, 'Bearer non-Psychic ranged weapons gain +1 Attacks, +1 Strength, +1 AP, and +1 Damage.', { effects: { scope: 'bearer', rangeA: 1, rangeS: 1, rangeAP: 1, rangeD: 1 } });
  E('sm_honour_vigilance', 'Devastator Brethren', 'Honour of Vigilance', 20, 'Ranged weapons in the bearer\u2019s unit gain [Sustained Hits 1].', { effects: { scope: 'unit', sustainedHits: 1 } });

  E('sm_corporeum', 'Terminator Storm Force', 'Corporeum Reliquary', 25, 'Terminator model only: unit can arrive via Deep Strike in Battle Round 1.', { kwReq: /Terminator/i, effects: { deepStrike: true, turn1DeepStrike: true } });
  E('sm_champ_first', 'Terminator Storm Force', 'Champion of the First Company', 15, 'Terminator model only: melee weapons in the bearer\u2019s unit gain [Lethal Hits].', { kwReq: /Terminator/i, effects: { scope: 'unit', lethalHits: true } });

  E('sm_spearpoint_ldr', 'Tacticus Attack Force', 'Spearpoint War Leader', 15, 'Tacticus model only: bearer\u2019s unit gains Scouts 6".', { kwReq: /Tacticus/i, effects: { scouts: 6 } });
  E('sm_wrathful_ex', 'Tacticus Attack Force', 'Wrathful Exemplar', 15, 'Tacticus model only: +1 melee Attack and +1 melee Strength on the charge.', { kwReq: /Tacticus/i, effects: { scope: 'bearer', meleeA: 1, meleeS: 1 } });

  E('sm_cyber_familiar', 'Tacticus Firestorm Force', 'Cyber-familiar', 15, 'Tacticus model: tactical redeploy and ranged weapons gain [Ignores Cover].', { kwReq: /Tacticus/i, effects: { scope: 'unit', ignoresCover: true } });
  E('sm_tempered_battle', 'Tacticus Firestorm Force', 'Tempered in Battle (Aura)', 10, 'Improve Leadership by 1 and add +1 OC.', { effects: { dLd: -1, dOc: 1 } });

  E('sm_shroud_field', 'Phobos Shadow Force', 'Shroud Field', 20, 'Phobos model only: bearer gains Lone Operative (12") and Stealth.', { kwReq: /Phobos/i, effects: { loneOp: true, stealth: true } });
  E('sm_shadow_cloak', 'Phobos Shadow Force', 'Shadow-cloak', 15, 'Phobos model only: bearer\u2019s unit gains Infiltrators and Stealth.', { kwReq: /Phobos/i, effects: { infiltrators: true, stealth: true } });

  E('sm_feinting_with', 'Phobos Shock Force', 'Feinting Withdrawal', 10, 'Phobos model only: bearer\u2019s unit can Shoot after Falling Back.', { kwReq: /Phobos/i, effects: { fallBackShoot: true } });
  E('sm_hunters_guile', 'Phobos Shock Force', "Hunter's Guile", 20, 'Phobos model only: Scouts 6" and re-roll Hit rolls of 1.', { kwReq: /Phobos/i, effects: { scouts: 6, scope: 'unit', rerollHit1: true } });

  E('sm_adamantine_mantle', 'Gravis Linebreaker Force', 'Adamantine Mantle', 20, 'Gravis model only: reduce incoming Damage by 1 (min 1) and gain Feel No Pain 5+.', { kwReq: /Gravis/i, effects: { minus1Dmg: true, fnp: 5 } });
  E('sm_living_fortress', 'Gravis Linebreaker Force', 'Living Fortress', 15, 'Gravis model only: +1 Toughness.', { kwReq: /Gravis/i, effects: { dT: 1 } });

  E('sm_narthecis', 'Gravis Siege Force', 'Narthecis Gauntlet', 20, 'Apothecary Biologis only: heal unit in Command phase and grant Feel No Pain 6+.', { unitNames: ['Apothecary Biologis'], effects: { fnp: 6 } });
  E('sm_immovable_conq', 'Gravis Siege Force', 'Immovable Conquerors', 15, 'Gravis model only: add +1 Objective Control to models in the bearer\u2019s unit.', { kwReq: /Gravis/i, effects: { dOc: 1 } });

  E('sm_fury_storm', 'Stormlance Task Force', 'Fury of the Storm', 20, 'Mounted/Jump Pack model: +1 Strength and +1 AP (+2 on Charge) in melee.', { kwReq: /Mounted|Jump Pack|Fly/i, effects: { scope: 'bearer', meleeS: 2, meleeAP: 2 } });
  E('sm_supercharged', 'Stormlance Task Force', 'Supercharged Engines', 15, 'Mounted/Fly model: +2" Move and re-roll Advance rolls.', { kwReq: /Mounted|Jump Pack|Fly/i, effects: { dMove: 2 } });

  E('sm_war_tempered', 'Ironclad Champions', 'War-tempered Artifice', 25, 'Add +3 to the Strength characteristic of the bearer\u2019s melee weapons.', { effects: { scope: 'bearer', meleeS: 3 } });
  E('sm_ancient_warden', 'Ironclad Champions', 'Venerable Warden', 15, 'Techmarine/Character: Feel No Pain 5+ while near Walkers.', { effects: { fnp: 5 } });

  E('sm_mech_strategist', 'Gauntlet Task Force', 'Mechanised Strategist', 15, 'Ranged weapons in the bearer\u2019s unit re-roll Wound rolls of 1 after disembarking.', { effects: { scope: 'unit', rerollWound1: true } });
  E('sm_clavitine', 'Gauntlet Task Force', 'Clavitine Reliquary', 20, 'Bearer\u2019s unit gains [Ignores Cover] and +1 OC.', { effects: { dOc: 1, scope: 'unit', ignoresCover: true } });

  E('sm_redoubtable_ms', 'Ironstorm Spearhead', 'Redoubtable Machine Spirit [UPGRADE]', 25, 'UPGRADE (Vehicle/Walker): Unit gains a 5+ Invulnerable Save and regains 1 lost wound each Command phase.', { isUpgrade: true, kwReq: /Vehicle|Walker/i, effects: { inv: 5 } });
  E('sm_master_machine', 'Ironstorm Spearhead', 'Master of Machine War', 20, 'Techmarine/Character: Vehicles within 6" gain [Assault] and Fall Back & Shoot.', { effects: { advShoot: true, fallBackShoot: true } });

  E('sm_dw_support_tome', 'Deathwatch Support', 'Tome of Ectoclades', 25, 'Once per battle grant full Mission Tactics & re-roll Wound 1s.', { effects: { scope: 'unit', rerollWound1: true } });
  E('sm_dw_support_thief', 'Deathwatch Support', 'Thief of Secrets', 15, 'Bearer melee weapons improve Strength, AP, and Damage by 1.', { effects: { scope: 'bearer', meleeS: 1, meleeAP: 1, meleeD: 1 } });

  // Named Space Marine Chapter Detachments
  E('um_honour_macragge', 'Blade of Ultramar', 'Honour of Macragge', 20, 'Ultramarines Character: +1 melee Attack, +1 Strength, and Feel No Pain 5+.', { effects: { fnp: 5, scope: 'bearer', meleeA: 1, meleeS: 1 } });
  E('um_celerity', 'Blade of Ultramar', 'Celerity', 15, 'Psyker/Character: +2" Move and can Charge after Advancing.', { effects: { dMove: 2, advCharge: true } });
  E('um_adept_ultramar', 'Blade of Ultramar', 'Strategium Laurel', 20, 'Models in the bearer\u2019s unit re-roll Hit rolls of 1 and add +1 OC.', { effects: { dOc: 1, scope: 'unit', rerollHit1: true } });

  E('ws_huntmaster', 'Spearpoint Task Force', 'Chogorian Huntmaster', 20, 'Bearer\u2019s unit gains Scouts 6" and +1" Move.', { effects: { scouts: 6, dMove: 1 } });
  E('ws_plainsrunner', 'Spearpoint Task Force', 'Plume of the Plainsrunner', 15, 'Add +1 to Advance and Charge rolls; unit can Fall Back and Charge.', { effects: { fallBackCharge: true, dMove: 1 } });

  E('if_architect_war', 'Ceramite Sentinels', 'Architect of War', 25, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover] and +1 AP vs entrenched foes.', { effects: { scope: 'unit', ignoresCover: true, rangeAP: 1 } });
  E('if_indomitable', 'Ceramite Sentinels', 'Indomitable Bastion', 15, 'Bearer\u2019s unit gains Feel No Pain 6+ (+1 OC on Objectives).', { effects: { fnp: 6, dOc: 1 } });
  E('if_shield_eternal', "Emperor's Shield", 'Shield Eternal', 25, 'Terminator Character: 4+ Invulnerable Save and Feel No Pain 5+.', { kwReq: /Terminator/i, effects: { inv: 4, fnp: 5 } });

  E('ih_augury_web', "Medusa's Wrath", 'Target Augury Web', 30, 'Techmarine/Character: ranged weapons gain [Lethal Hits].', { effects: { scope: 'unit', lethalHits: true } });
  E('ih_flesh_weak', 'Hammer of Avernii', 'The Flesh Is Weak', 20, 'Bearer gains Feel No Pain 4+.', { effects: { fnp: 4 } });

  E('sa_forged_battle', "Forgefather's Seekers", 'Forged in Battle', 15, 'Once per turn treat a Hit or Save roll as unmodified 6; re-roll Hit 1s.', { effects: { scope: 'unit', rerollHit1: true } });
  E('sa_drake_smiter', "Forgefather's Seekers", 'Drake-smiter', 20, 'Bearer melee weapons gain +1 AP and +2 Damage.', { effects: { scope: 'bearer', meleeAP: 1, meleeD: 2 } });

  E('rg_blade_driven', 'Shadowmark Talon', 'The Blade Driven Deep', 25, 'Infantry Character: bearer\u2019s unit gains Infiltrators.', { kwReq: /Infantry/i, effects: { infiltrators: true } });
  E('rg_ghostweave', 'Shadowmark Talon', 'Ghostweave Cloak', 15, 'Bearer gains Stealth and Lone Operative (12").', { effects: { stealth: true, loneOp: true } });

  E('ba_speed_primarch', 'Angelic Inheritors', 'Speed of the Primarch', 25, 'Bearer\u2019s unit has Fights First.', { effects: { fightsFirst: true } });
  E('ba_ordained_sac', 'Angelic Inheritors', 'Ordained Sacrifice', 25, 'Bearer gains Feel No Pain 5+ and revives once on 2+ at end of phase.', { effects: { fnp: 5 } });
  E('ba_avenging_angel', 'Encarmine Speartip', 'Avenging Angel', 15, 'Jump Pack Character: enemy units cannot fire Overwatch at the bearer\u2019s unit.', { kwReq: /Jump Pack|Fly/i, effects: { noOverwatch: true } });
  E('ba_icon_angel', 'Wrath of the Doomed', 'Icon of the Angel', 15, 'Death Company unit re-rolls Charge rolls and adds +1 melee AP.', { effects: { scope: 'unit', meleeAP: 1 } });

  E('da_ancient_weapons', 'Wrath of the Rock', 'Ancient Weapons', 25, 'Bearer melee weapons gain +2 Strength, +1 AP, and +1 Damage.', { effects: { scope: 'bearer', meleeS: 2, meleeAP: 1, meleeD: 1 } });
  E('da_dw_assault', 'Inner Circle Task Force', 'Deathwing Assault', 30, 'Terminator Character: unit can arrive from Deep Strike in Battle Round 1.', { kwReq: /Terminator/i, effects: { deepStrike: true, turn1DeepStrike: true } });
  E('da_bellicose', 'Darkflight Pursuit', 'Bellicose Weapon Spirits [UPGRADE]', 15, 'UPGRADE (Ravenwing/Fly Vehicle): Ranged weapons gain [Sustained Hits 1].', { isUpgrade: true, kwReq: /Vehicle|Mounted/i, effects: { scope: 'unit', sustainedHits: 1 } });

  E('sw_black_death', 'Champions of Russ', 'Black Death', 25, 'Bearer melee weapons gain [Anti-Monster 4+, Anti-Vehicle 4+, Devastating Wounds].', { effects: { scope: 'bearer', antiMonsterVehicle4: true, devWounds: true } });
  E('sw_frost_weapon', 'Champions of Russ', 'Frost Weapon', 15, 'Bearer melee weapons gain +1 Strength, +1 AP, and [Precision].', { effects: { scope: 'bearer', meleeS: 1, meleeAP: 1, precision: true } });
  E('sw_wolf_touched', 'Saga of the Bold', 'Wolf-Touched', 15, 'Add +2" Move and bearer can attach to Wulfen squads.', { extraLeads: ['Wulfen'], effects: { dMove: 2 } });
  E('sw_feral_rage', 'Saga of the Hunter', 'Feral Rage', 10, 'Bearer\u2019s unit gains +1 melee Attack on the charge.', { effects: { scope: 'bearer', meleeA: 1 } });

  E('bt_tannhauser', 'Righteous Crusaders', "Tannhauser's Bones", 35, 'Models in the bearer\u2019s unit gain Feel No Pain 5+ (and -1 Damage on bearer).', { effects: { fnp: 5, minus1Dmg: true } });
  E('bt_sigismund_seal', 'Righteous Crusaders', "Sigismund's Seal", 20, 'Bearer\u2019s unit scores Critical Hits on 5+ in melee and +1 Attack.', { effects: { scope: 'unit', critHit5: true } });
  E('bt_witchseeker', 'Righteous Crusaders', 'Witchseeker Bolts', 10, 'Bearer ranged weapons gain [Precision, Anti-Psyker 4+, Devastating Wounds].', { effects: { scope: 'bearer', precision: true, devWounds: true, antiPsyker4: true } });
  E('bt_pyrebrand', 'Wrathful Procession', 'Pyrebrand', 20, 'Models in the bearer\u2019s unit gain Stealth and +1 melee Strength.', { effects: { stealth: true, scope: 'unit', meleeS: 1 } });

  E('dw_tome_ectoclades', 'Black Spear Task Force', 'The Tome of Ectoclades', 30, 'Once per battle double Oath / full Mission Tactics; unit re-rolls Wound 1s.', { effects: { scope: 'unit', rerollWound1: true } });
  E('dw_beacon_angelis', 'Black Spear Task Force', 'Beacon Angelis', 25, 'Bearer\u2019s unit gains Deep Strike and Turn 1 Rapid Ingress.', { effects: { deepStrike: true, turn1DeepStrike: true } });
  E('dw_thief_secrets', 'Black Spear Task Force', 'Thief of Secrets', 25, 'Bearer melee weapons improve Strength, AP, and Damage by 1 (+2 after Character kill).', { effects: { scope: 'bearer', meleeS: 1, meleeAP: 1, meleeD: 1 } });
  E('dw_osseus_key', 'Black Spear Task Force', 'Osseus Key', 15, 'Techmarine/Watch Master: enemy Vehicles within 12" suffer -1 to Hit.', { effects: { minus1HitRanged: true } });

  /* ---- BATCH E4: CHAOS (7 ARMIES) ---- */

  // 1. Chaos Space Marines (9 Detachments — v1.4)
  E('csm_eager_vengeance', 'Veterans of the Long War', 'Eager for Vengeance', 20, 'Unit can Fall Back & Shoot/Charge (+1 Hit vs Focus of Hatred).', { kwExclude: /Damned/i, effects: { fallBackShoot: true, fallBackCharge: true } });
  E('csm_warmasters_gift', 'Veterans of the Long War', "Warmaster's Gift", 15, 'Chaos Lord only: bearer weapons score Critical Wounds/Devastating hits vs Focus of Hatred.', { kwReq: /Chaos Lord/i, unitNames: ['Chaos Lord', 'Chaos Lord in Terminator Armour', 'Chaos Lord with Jump Pack'], effects: { scope: 'bearer', devWounds: true } });
  E('csm_eye_abaddon', 'Veterans of the Long War', 'Eye of Abaddon', 15, 'Gain +1 CP on 4+ when Focus of Hatred is destroyed; +1 OC.', { kwExclude: /Damned/i, effects: { dOc: 1 } });
  E('csm_mark_legend', 'Veterans of the Long War', 'Mark of Legend', 10, 'Bearer re-rolls Hit rolls of 1 and Wound rolls of 1.', { kwExclude: /Damned/i, effects: { scope: 'bearer', rerollHit1: true, rerollWound1: true } });

  E('csm_mark_hound', 'Renegade Raiders', 'Mark of the Hound', 25, 'Bearer\u2019s unit gains Scouts 6".', { kwExclude: /Damned/i, effects: { scouts: 6 } });
  E('csm_dread_reaver', 'Renegade Raiders', 'Dread Reaver', 15, 'Bearer re-rolls Hit and Wound rolls within 12" of enemy DZ.', { kwExclude: /Damned/i, effects: { scope: 'bearer', rerollAllHits: true } });
  E('csm_despots_claim', 'Renegade Raiders', "Despot's Claim", 15, 'Roll for +1 CP in Command phase (+1 Ld & OC).', { kwExclude: /Damned/i, effects: { dOc: 1, dLd: -1 } });

  E('csm_talisman_blood', 'Pactbound Zealots', 'Talisman of Burning Blood', 15, 'Khorne Character: +1 melee Attacks and +1 Strength (+D3 on Dark Pact).', { kwExclude: /Damned/i, effects: { scope: 'bearer', meleeA: 2, meleeS: 2 } });
  E('csm_intoxicating', 'Pactbound Zealots', 'Intoxicating Elixir', 15, 'Slaanesh Character: bearer gains Feel No Pain 5+.', { kwExclude: /Damned/i, effects: { fnp: 5 } });
  E('csm_liber_hereticus', 'Pactbound Zealots', 'Liber Hereticus', 40, 'Dark Pacts grant BOTH [Lethal Hits] and [Sustained Hits 1] to the bearer\u2019s unit.', { kwExclude: /Damned/i, effects: { scope: 'unit', lethalHits: true, sustainedHits: 1 } });

  E('csm_prime_subject', 'Creations of Bile', 'Prime Test Subject', 35, 'Bearer melee weapons gain +1 Damage and re-roll Hit rolls.', { kwExclude: /Damned/i, effects: { scope: 'bearer', meleeD: 1, rerollAllHits: true } });
  E('csm_surgical_prec', 'Creations of Bile', 'Surgical Precision', 15, 'Bearer melee weapons gain [Precision].', { kwExclude: /Damned/i, effects: { scope: 'bearer', precision: true } });

  E('csm_tempting_add', 'Soulforged Warpack', 'Tempting Addendum', 25, 'Warpsmith/Character: Daemon Vehicles within 6" re-roll Hit rolls.', { kwExclude: /Damned/i, effects: { scope: 'unit', rerollHit1: true } });
  E('csm_forges_blessing', 'Soulforged Warpack', "Forge's Blessing", 20, 'Grant Feel No Pain 6+ to a friendly Vehicle within 12".', { kwExclude: /Damned/i, effects: { fnp: 6 } });

  E('csm_bastion_plate', 'Fellhammer Siege-Host', 'Bastion Plate', 10, 'Once per battle round reduce incoming attack Damage to 0; bearer gains 5+ FNP.', { kwExclude: /Damned/i, effects: { fnp: 5 } });
  E('csm_warp_tracer', 'Fellhammer Siege-Host', 'Warp Tracer', 20, 'Ranged weapons strip Cover from hit enemy targets.', { kwExclude: /Damned/i, effects: { scope: 'unit', ignoresCover: true } });

  E('csm_nights_shroud', 'Dread Talons', "Night's Shroud", 20, 'Chaos Lord: bearer\u2019s unit gains Stealth.', { kwExclude: /Damned/i, effects: { stealth: true } });
  E('csm_willbreaker', 'Dread Talons', 'Willbreaker', 10, 'Force Battle-shock test on hit targets; +1 melee Hit.', { kwExclude: /Damned/i, effects: { scope: 'bearer', meleeHit: 1 } });

  E('csm_soul_link', 'Deceptors', 'Soul Link', 5, 'Infantry Character (v1.4): channel another Character\u2019s datasheet abilities / once-per-battle revive.', { kwReq: /Infantry/i, kwExclude: /Damned/i, effects: { fnp: 6 } });
  E('csm_shroud_obfus', 'Deceptors', 'Shroud of Obfuscation', 15, 'Bearer gains Stealth and Lone Operative (12").', { kwReq: /Infantry/i, kwExclude: /Damned/i, effects: { stealth: true, loneOp: true } });

  E('csm_amulets_damned', 'Chaos Cult', 'Amulet of Tainted Vigour', 20, 'Damned Character: revive Cultists and grant Feel No Pain 6+.', { kwReq: /Damned/i, effects: { fnp: 6, dOc: 1 } });

  // 2. Chaos Daemons (9 Detachments — v1.3)
  E('cd_argath', 'Daemonic Incursion', "A'rgath, the King of Blades", 20, 'Khorne Daemon: +1 Attacks & +1 Strength in melee (+2 in Shadow of Chaos).', { kwReq: /Khorne|Daemon Prince/i, effects: { scope: 'bearer', meleeA: 2, meleeS: 2 } });
  E('cd_endless_gift', 'Daemonic Incursion', 'The Endless Gift', 30, 'Nurgle Daemon: bearer gains Feel No Pain 4+ in Shadow of Chaos (5+ otherwise).', { kwReq: /Nurgle|Daemon Prince/i, effects: { fnp: 4 } });
  E('cd_everstave', 'Daemonic Incursion', 'The Everstave', 25, 'Tzeentch Daemon: +2 ranged Strength and +6" Range.', { kwReq: /Tzeentch|Daemon Prince/i, effects: { scope: 'bearer', rangeS: 2 } });
  E('cd_soulstealer', 'Daemonic Incursion', 'Soulstealer', 15, 'Slaanesh Daemon: heal 1 lost wound on each melee kill (+1 melee AP).', { kwReq: /Slaanesh|Daemon Prince/i, effects: { scope: 'bearer', meleeAP: 1, fnp: 6 } });

  E('cd_leaping_shadows', 'Shadow Legion', 'Leaping Shadows', 25, 'Bearer\u2019s unit gains Scouts 9".', { effects: { scouts: 9 } });
  E('cd_mantle_gloom', 'Shadow Legion', 'Mantle of Gloom', 20, 'Reduce enemy OC in Engagement Range and gain Stealth.', { effects: { stealth: true } });

  E('cd_slaughterthirst', 'Blood Legion', 'Slaughterthirst (Aura)', 25, 'Khorne Daemon: friendly Khorne units gain +1 melee Attack on the charge.', { kwReq: /Khorne/i, effects: { scope: 'unit', meleeA: 1 } });
  E('cd_brazenmaw', 'Blood Legion', 'Brazenmaw', 15, 'Khorne Daemon: +2 to Charge rolls.', { kwReq: /Khorne/i, effects: { dMove: 2 } });

  E('cd_droning_shroud', 'Plague Legion', 'Droning Shroud (Aura)', 15, 'Nurgle Daemon: 18" ranged targeting shroud.', { kwReq: /Nurgle/i, effects: { shroud18: true } });
  E('cd_cankerblight', 'Plague Legion', 'Cankerblight', 15, 'Nurgle Daemon: melee weapons gain [Devastating Wounds].', { kwReq: /Nurgle/i, effects: { scope: 'bearer', devWounds: true } });

  E('cd_improbable_shield', 'Scintillating Legion', 'Improbable Shield (Aura)', 30, 'Tzeentch Daemon: friendly Tzeentch units gain Feel No Pain 4+ vs Mortal/Psychic Wounds.', { kwReq: /Tzeentch/i, effects: { fnpMW: 4 } });
  E('cd_inescapable_eye', 'Scintillating Legion', 'Inescapable Eye', 15, 'Tzeentch Daemon: ranged weapons gain [Ignores Cover].', { kwReq: /Tzeentch/i, effects: { scope: 'unit', ignoresCover: true } });

  E('cd_soul_glutton', 'Legion of Excess', 'Soul Glutton', 20, 'Slaanesh Daemon: +1 melee Damage and Feel No Pain 5+.', { kwReq: /Slaanesh/i, effects: { fnp: 5, scope: 'bearer', meleeD: 1 } });
  E('cd_dreaming_crown', 'Legion of Excess', 'Dreaming Crown', 15, 'Slaanesh Daemon: Fights First.', { kwReq: /Slaanesh/i, effects: { fightsFirst: true } });

  E('cd_warptide_focus', 'Warptide', 'Empyric Conduit', 15, 'Bearer\u2019s unit re-rolls Hit rolls of 1.', { effects: { scope: 'unit', rerollHit1: true } });
  E('cd_cavalcade_spur', 'Cavalcade of Chaos', 'Warp-runner Banner', 15, 'Mounted Daemon: +2" Move and Charge after Advancing.', { kwReq: /Mounted/i, effects: { dMove: 2, advCharge: true } });
  E('cd_lords_warp_crown', 'Lords of the Warp', 'Crown of Dominion', 25, 'Monster Daemon: +2 OC and -1 incoming Damage (min 1).', { kwReq: /Monster/i, effects: { dOc: 2, minus1Dmg: true } });

  // 3. Chaos Knights (8 Detachments — Dec 2026 MFM v1.7 point drops!)
  E('ck_fleshmetal', 'Infernal Lance', 'Fleshmetal Fusion', 35, 'Add +1 to the bearer\u2019s Toughness and improve Save to 2+.', { effects: { dT: 1, setSv: 2 } });
  E('ck_blasphemous_eng', 'Infernal Lance', 'Blasphemous Engine', 25, 'MFM v1.7 (25 pts): +2 Wounds and auto-pass Malefic Surge tests.', { effects: { dW: 2 } });
  E('ck_knight_diabolus', 'Infernal Lance', 'Knight Diabolus', 25, 'Improve bearer melee WS by 1 and gain [Lance].', { effects: { scope: 'bearer', meleeHit: 1, meleeWound: 1 } });

  E('ck_malevolent_her', 'Traitoris Lance', 'Malevolent Heraldry', 20, 'MFM v1.7 (20 pts): re-roll Dread / Battle-shock penalties and add +1 AP.', { effects: { scope: 'bearer', meleeAP: 1 } });
  E('ck_veil_medrengard', 'Traitoris Lance', 'Veil of Medrengard', 35, 'Bearer has a 4+ Invulnerable Save against ranged attacks (5+ in melee).', { effects: { inv: 4 } });

  E('ck_blade_celerity', 'Lords of Dread', 'Blade of Celerity', 25, 'MFM v1.7 (25 pts): bearer has Fights First.', { effects: { fightsFirst: true } });
  E('ck_warp_stalker', 'Lords of Dread', 'Warp-borne Stalker', 25, 'Bearer gains Deep Strike.', { effects: { deepStrike: true } });

  E('ck_lashmaster', 'Houndpack Lance', 'Lashmaster (Aura)', 25, 'Friendly War Dogs within 9" re-roll Wound rolls of 1.', { effects: { scope: 'bearer', rerollWound1: true } });
  E('ck_helhunt_pack', 'Helhunt Lance', 'Alpha Dread-hound', 20, 'Bearer adds +2" Move and re-rolls Hit rolls of 1.', { effects: { dMove: 2, scope: 'bearer', rerollHit1: true } });
  E('ck_bastion_iron', 'Bastions of Tyranny', 'Tyrannical Carapace', 20, 'Bearer gains Feel No Pain 6+.', { effects: { fnp: 6 } });
  E('ck_warpack_scent', 'Hunting Warpack', 'Blood-scent Engines', 15, 'Bearer can Charge after Advancing.', { effects: { advCharge: true } });
  E('ck_iconoclast_crown', 'Iconoclast Fiefdom', 'Profane Altar', 20, 'Bearer melee and ranged weapons gain [Sustained Hits 1].', { effects: { scope: 'bearer', sustainedHits: 1 } });

  // 4. Death Guard (9 Detachments — Dec 2026 MFM v1.7)
  E('dg_revolting_regen', 'Virulent Vectorium', 'Revolting Regeneration', 30, 'Bearer gains Feel No Pain 5+.', { kwExclude: /Plague Legions/i, effects: { fnp: 5 } });
  E('dg_arch_contam', 'Virulent Vectorium', 'Arch Contaminator', 25, 'Models in the bearer\u2019s unit re-roll Wound rolls near Objectives.', { kwExclude: /Plague Legions/i, effects: { scope: 'unit', rerollWound1: true } });
  E('dg_furnace_plagues', 'Virulent Vectorium', 'Furnace of Plagues', 25, 'Bearer gains +1 Attacks, +1 Strength, and [Devastating Wounds] in melee.', { kwExclude: /Plague Legions/i, effects: { scope: 'bearer', meleeA: 1, meleeS: 1, devWounds: true } });
  E('dg_daemon_wpn', 'Virulent Vectorium', 'Daemon Weapon of Nurgle', 10, 'Bearer melee weapons score Critical Hits on 5+.', { kwExclude: /Plague Legions/i, effects: { scope: 'bearer', critHit5: true } });

  E('dg_shriekworm', "Mortarion's Hammer", 'Shriekworm Familiar', 15, 'Psyker/Character: +12" Psychic range and Overwatch at -1 CP.', { kwExclude: /Plague Legions/i, effects: { scope: 'bearer', rangeHit: 1 } });
  E('dg_eye_affliction', "Mortarion's Hammer", 'Eye of Affliction', 20, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover].', { kwExclude: /Plague Legions/i, effects: { scope: 'unit', ignoresCover: true } });

  E('dg_cornucophagus', 'Champions of Contagion', 'Cornucophagus', 20, 'MFM v1.7 (20 pts): bearer gains +2 Wounds and Feel No Pain 5+.', { kwExclude: /Plague Legions/i, effects: { dW: 2, fnp: 5 } });
  E('dg_final_ingred', 'Champions of Contagion', 'Final Ingredient', 15, 'Bearer melee weapons improve AP by 1 and Damage by 1.', { kwExclude: /Plague Legions/i, effects: { scope: 'bearer', meleeAP: 1, meleeD: 1 } });

  E('dg_tallyband_bell', 'Tallyband Summoners', 'Entropic Knell', 20, 'Death Guard or Plague Legions Character: +1 OC and re-roll Hit 1s.', { effects: { dOc: 1, scope: 'unit', rerollHit1: true } });
  E('dg_shamblerot_lord', 'Shamblerot Vectorium', 'Lord of the Walking Pox', 15, 'Led Poxwalkers/Infantry gain Feel No Pain 5+.', { kwExclude: /Plague Legions/i, effects: { fnp: 5 } });
  E('dg_death_lord_plate', "Death Lord's Chosen", 'Putrid Periapt', 20, 'Terminator Character: -1 incoming Damage and +1 melee Attack.', { kwReq: /Terminator/i, effects: { minus1Dmg: true, scope: 'bearer', meleeA: 1 } });
  E('dg_hybridised_pox', 'Paragons of Putrescence', 'Host of the Hybridised Pox', 25, 'MFM v1.7 (25 pts): +1 melee Wound and Stealth.', { kwExclude: /Plague Legions/i, effects: { stealth: true, scope: 'unit', meleeWound: 1 } });
  E('dg_rusted_hull', 'Contagion Engines', 'Cankerous Mechadendrites', 15, 'Bearer gains Lone Operative near Daemon Engines and +1 melee S.', { kwExclude: /Plague Legions/i, effects: { scope: 'bearer', meleeS: 1, fnp: 6 } });
  E('dg_rejuv_swarm', 'Flyblown Host', 'Rejuvenating Swarm', 30, 'MFM v1.7 (30 pts): bearer regains all lost wounds at end of phase and has Stealth.', { kwExclude: /Plague Legions/i, effects: { stealth: true, fnp: 5 } });

  // 5. Emperor's Children (10 Detachments — v1.4 + Flawless Blades [UPGRADE])
  E('ec_pledge_pain', 'Coterie of the Conceited', 'Pledge of Mortal Pain', 25, 'Bearer melee weapons gain [Devastating Wounds] and +1 Damage.', { effects: { scope: 'bearer', meleeD: 1, devWounds: true } });
  E('ec_pledge_servitude', 'Coterie of the Conceited', 'Pledge of Eternal Servitude', 25, 'Bearer revives on 2+ once per battle and gains Feel No Pain 5+.', { effects: { fnp: 5 } });

  E('ec_possessed_blade', 'Carnival of Excess', 'Possessed Blade', 25, 'Bearer melee weapons gain +1 Attacks, +1 Damage, and [Devastating Wounds].', { effects: { scope: 'bearer', meleeA: 1, meleeD: 1, devWounds: true } });
  E('ec_warp_walker', 'Carnival of Excess', 'Warp Walker', 30, 'Auto-Advance 6" and move through enemy models.', { effects: { dMove: 2, fallBackCharge: true } });

  E('ec_blinding_speed', 'Peerless Bladesmen', 'Blinding Speed', 25, 'Bearer\u2019s unit has Fights First.', { effects: { fightsFirst: true } });
  E('ec_distortion', 'Peerless Bladesmen', 'Distortion', 25, 'Bearer melee weapons gain +1 Attacks and +1 Damage.', { effects: { scope: 'bearer', meleeA: 1, meleeD: 1 } });
  E('ec_faultless_opp', 'Peerless Bladesmen', 'Faultless Opportunist', 15, 'v1.4: Target bearer\u2019s unit with Heroic Intervention for -1 CP.', { effects: { stratDiscountHi: true } });

  E('ec_intox_musk', 'Mercurial Host', 'Intoxicating Musk', 20, 'Incoming melee attacks targeting the bearer\u2019s unit suffer -1 to Hit.', { effects: { minus1HitMelee: true } });
  E('ec_tactical_perf', 'Mercurial Host', 'Tactical Perfection', 15, 'Redeploy 2 units and grant Scouts 6".', { effects: { scouts: 6 } });

  E('ec_spearhead_drive', 'Rapid Evisceration', 'Sublime Prescience', 20, 'Disembarking unit re-rolls Hit rolls of 1 and Wound rolls of 1.', { effects: { scope: 'unit', rerollHit1: true, rerollWound1: true } });
  E('ec_phoenician_grace', 'Court of the Phoenician', 'Phoenician Panoply', 20, 'Bearer gains 2+ Save and +1 melee AP.', { effects: { setSv: 2, scope: 'bearer', meleeAP: 1 } });
  E('ec_beguiling_grot', 'Spectacle of Slaughter', 'Beguiling Grotesquerie [UPGRADE]', 15, 'UPGRADE (Flawless Blades): Incoming melee attacks suffer -1 to Hit.', { isUpgrade: true, unitNames: ['Flawless Blades'], effects: { minus1HitMelee: true } });
  E('ec_eager_patrons', 'Frenzied Host', 'Eager Patrons [UPGRADE]', 20, 'UPGRADE (Flawless Blades): Add +1 OC and re-roll Hit rolls of 1.', { isUpgrade: true, unitNames: ['Flawless Blades'], effects: { dOc: 1, scope: 'unit', rerollHit1: true } });
  E('ec_elegant_poise', 'Elegant Brutes', 'Quicksilver Elixir', 15, 'Bearer gains Feel No Pain 5+.', { effects: { fnp: 5 } });
  E('ec_slaanesh_favour', "Slaanesh's Chosen", 'Mark of Excess', 15, 'Bearer\u2019s unit scores Critical Hits on 5+ in melee.', { effects: { scope: 'unit', critHit5: true } });

  // 6. Thousand Sons (6 Detachments — v1.4)
  E('ts_eldritch_vortex', 'Grand Coven', "Eldritch Vortex of E'Taph", 25, 'Add +1 Strength and +1 Damage to Psychic weapons equipped by the bearer.', { kwReq: /Psyker/i, effects: { scope: 'bearer', psychicS: 1, psychicD: 1 } });
  E('ts_umbralefic', 'Grand Coven', 'Umbralefic Crystal', 20, 'Bearer\u2019s unit gains once-per-battle Deep Strike teleport (including Round 1).', { effects: { deepStrike: true, turn1DeepStrike: true } });
  E('ts_forbidden_lore', 'Grand Coven', 'Lord of Forbidden Lore', 25, 'Psyker: +6" Cabal Ritual range and re-roll Hit rolls of 1.', { kwReq: /Psyker/i, effects: { scope: 'unit', rerollHit1: true } });
  E('ts_incandaeum', 'Grand Coven', 'Incandaeum', 15, 'Once per battle cast Doombolt and +1 Psychic AP.', { kwReq: /Psyker/i, effects: { scope: 'bearer', rangeAP: 1 } });

  E('ts_tome_true_names', 'Changehost of Deceit', 'Tome of True Names', 20, 'Bearer improves Invulnerable Save to 4+ (2+ once per battle).', { effects: { inv: 4 } });
  E('ts_duplicitous', 'Changehost of Deceit', 'Duplicitous Malediction', 15, 'Redeploy up to 3 units and grant Stealth.', { effects: { stealth: true } });

  E('ts_risen_rubricae', 'Rubricae Phalanx', 'Risen Rubricae', 30, 'Grant Infiltrators to Rubricae / bearer\u2019s unit.', { effects: { infiltrators: true } });
  E('ts_perplexing_cloak', 'Rubricae Phalanx', 'The Perplexing Cloak', 20, 'Infantry Character: Lone Operative while within 3" of Rubricae.', { kwReq: /Infantry/i, effects: { loneOp: true } });

  E('ts_warpforged_master', 'Warpforged Cabal', 'Biomechanical Mutation', 20, 'Heal friendly Vehicles D3 wounds and grant unit Feel No Pain 5+.', { effects: { fnp: 5 } });
  E('ts_empyric_onslaught', 'Hexwarp Thrallband', 'Empyric Onslaught', 25, 'Ranged Psychic weapons gain +3 Attacks inside Flow of Magic.', { kwReq: /Psyker/i, effects: { scope: 'bearer', rangeA: 2 } });
  E('ts_noctilith_mantle', 'Hexwarp Thrallband', 'Noctilith Mantle', 15, 'Bearer\u2019s unit is always in Flow of Magic and gains Stealth.', { effects: { stealth: true, scope: 'unit', rerollWound1: true } });
  E('ts_warpmeld_crown', 'Warpmeld Pact', 'Diamond of Distortion', 15, 'Tzaangor/Psyker unit suffers -1 to incoming ranged Hit rolls.', { effects: { minus1HitRanged: true } });

  // 7. World Eaters (8 Detachments — v1.4)
  E('we_berzerker_glaive', 'Berzerker Warband', 'Berzerker Glaive', 25, 'Add +1 Attacks and +1 Damage to the bearer\u2019s melee weapons (+2 on Charge).', { kwExclude: /Blood Legions/i, effects: { scope: 'bearer', meleeA: 2, meleeD: 1 } });
  E('we_helm_brazen', 'Berzerker Warband', 'Helm of Brazen Ire', 25, 'Reduce incoming Damage allocated to the bearer by 1 (minimum 1).', { kwExclude: /Blood Legions/i, effects: { minus1Dmg: true } });
  E('we_favoured_khorne', 'Berzerker Warband', 'Favoured of Khorne', 15, 'Re-roll up to 2 Blessings of Khorne dice and re-roll Hit 1s.', { kwExclude: /Blood Legions/i, effects: { scope: 'bearer', rerollHit1: true } });
  E('we_battle_lust', 'Berzerker Warband', 'Battle-lust', 15, 'Target bearer\u2019s unit with Heroic Intervention for 0 CP.', { kwExclude: /Blood Legions/i, effects: { stratDiscountHi: true } });

  E('we_strategic_slaughter', 'Cult of Blood', 'Strategic Slaughter', 20, 'Add +1 Toughness and Feel No Pain 5+ to the bearer.', { kwExclude: /Blood Legions/i, effects: { dT: 1, fnp: 5 } });
  E('we_disciple_khorne', 'Khorne Daemonkin', 'Disciple of Khorne', 20, 'Lord on Juggernaut only: gains Deep Strike and can lead Bloodcrushers.', { unitNames: ['Lord on Juggernaut'], extraLeads: ['Bloodcrushers'], effects: { deepStrike: true } });
  E('we_blade_bloodshed', 'Khorne Daemonkin', 'Blade of Endless Bloodshed', 25, 'World Eaters or Blood Legions Character: +1 melee A & D.', { effects: { scope: 'bearer', meleeA: 1, meleeD: 1 } });

  E('we_archslaughterer', 'Possessed Slaughterband', 'Archslaughterer', 25, 'Possessed Character: melee weapons gain +1 AP and +1 Damage on the charge.', { effects: { scope: 'bearer', meleeAP: 1, meleeD: 1 } });
  E('we_aggressive_dep', 'Goretrack Onslaught', 'Aggressive Deployment', 20, 'Bearer\u2019s unit (and embarked Rhino) gains Scouts 6".', { kwExclude: /Blood Legions/i, effects: { scouts: 6 } });
  E('we_brazen_collar', 'Brazen Engines', 'Collar of Brass Fury', 15, 'Bearer gains Feel No Pain 4+ vs Psychic/Mortal Wounds and +1 melee S.', { effects: { fnpMW: 4, scope: 'bearer', meleeS: 1 } });
  E('we_butchers_cleaver', 'Butchers of Khorne', 'Skull-taker Cleaver', 20, 'Bearer melee weapons gain [Devastating Wounds].', { effects: { scope: 'bearer', devWounds: true } });
  E('we_vessels_wrath', 'Vessels of Wrath', 'Gateways to Glory', 15, 'Mounted/Daemon Prince: move through enemies and +2" Move.', { effects: { dMove: 2 } });

  /* ---- BATCH E5: XENOS (8 ARMIES) ---- */

  // 1. Aeldari (15 Detachments — v1.5)
  E('ae_aspect_murder', 'Aspect Host', 'Aspect of Murder', 25, 'Autarch only: bearer melee weapons gain +1 Damage and [Precision].', { kwReq: /Asuryani/i, unitNames: ['Autarch', 'Autarch Wayleaper'], effects: { scope: 'bearer', meleeD: 1, precision: true } });
  E('ae_mantle_wisdom', 'Aspect Host', 'Mantle of Wisdom', 30, 'Autarch only: bearer\u2019s unit re-rolls BOTH Hit rolls of 1 and Wound rolls of 1.', { unitNames: ['Autarch', 'Autarch Wayleaper'], effects: { scope: 'unit', rerollHit1: true, rerollWound1: true } });
  E('ae_shimmerstone', 'Aspect Host', 'Shimmerstone', 15, 'Autarch only: incoming ranged attacks targeting led Aspect Warriors suffer -1 to Wound.', { unitNames: ['Autarch', 'Autarch Wayleaper'], effects: { minus1Wound: true } });
  E('ae_strategic_savant', 'Aspect Host', 'Strategic Savant', 15, 'Autarch only: add +1 Objective Control to models in the bearer\u2019s unit.', { unitNames: ['Autarch', 'Autarch Wayleaper', 'Autarch Skyrunner'], effects: { dOc: 1 } });

  E('ae_phoenix_gem', 'Warhost', 'Phoenix Gem', 35, 'Asuryani Character: revives on 2+ with full wounds once per battle and gains 5+ FNP.', { kwReq: /Asuryani/i, effects: { fnp: 5 } });
  E('ae_psychic_dest', 'Warhost', 'Psychic Destroyer', 30, 'Asuryani Psyker: add +1 Damage to ranged Psychic weapons.', { kwReq: /Psyker/i, effects: { scope: 'bearer', psychicD: 1 } });
  E('ae_timeless_strat', 'Warhost', 'Timeless Strategist', 15, 'Asuryani Character: +1 Battle Focus token & unit re-rolls Hit 1s.', { kwReq: /Asuryani/i, effects: { scope: 'unit', rerollHit1: true } });

  E('ae_firstdrawn_blade', 'Windrider Host', 'Firstdrawn Blade', 15, 'Mounted Character: +2 melee Attacks and [Lance].', { kwReq: /Mounted/i, effects: { scope: 'bearer', meleeA: 2, meleeWound: 1 } });
  E('ae_light_clarity', 'Spirit Conclave', 'Light of Clarity', 30, 'Spiritseer: +2 OC to nearby Wraiths and unit Feel No Pain 6+.', { unitNames: ['Spiritseer'], effects: { dOc: 1, fnp: 6 } });
  E('ae_runes_warding', 'Seer Council', 'Runes of Warding', 25, 'Asuryani Psyker: bearer\u2019s unit gains Feel No Pain 4+ vs Mortal/Psychic Wounds.', { kwReq: /Psyker/i, effects: { fnpMW: 4 } });
  E('ae_torc_morai', 'Seer Council', 'Torc of Morai-Heg', 20, 'Enemy Stratagems within 12" cost +1 CP.', { kwReq: /Psyker/i, effects: { enemyStratTax12: true } });

  E('ae_protector_paths', 'Guardian Battlehost', 'Protector of the Paths', 20, 'Led Guardians gain Stealth and +1 Hit on Objectives.', { effects: { stealth: true } });
  E('ae_mistweave', 'Ghosts of the Webway', 'Mistweave', 15, 'Shadowseer only: bearer\u2019s unit gains Infiltrators.', { unitNames: ['Shadowseer'], effects: { infiltrators: true } });
  E('ae_cegorach_coil', 'Ghosts of the Webway', "Cegorach's Coil", 25, 'Troupe Master only: +1 melee Attack and Charge mortal wounds.', { unitNames: ['Troupe Master'], effects: { scope: 'bearer', meleeA: 1, devWounds: true } });
  E('ae_murders_jest', 'Ghosts of the Webway', "Murder's Jest", 10, 'Death Jester only: Critical Hits on 5+.', { unitNames: ['Death Jester'], effects: { scope: 'bearer', critHit5: true } });

  E('ae_serpent_fang', "Serpent's Brood", 'Serpent Scale', 15, 'Harlequins Character: Feel No Pain 5+.', { kwReq: /Harlequins/i, effects: { fnp: 5 } });
  E('ae_ynnead_gaze', 'Devoted of Ynnead', 'Gaze of Ynnead', 15, 'Psyker: ranged Psychic attacks gain [Devastating Wounds].', { kwReq: /Psyker/i, effects: { scope: 'bearer', devWounds: true } });
  E('ae_archraider_cor', 'Corsair Coterie', 'Void-prince Plume', 20, 'Scouts 6" and +1 OC.', { effects: { scouts: 6, dOc: 1 } });
  E('ae_infamy_upg', 'Eldritch Raiders', 'Infamy [UPGRADE]', 15, 'UPGRADE (Corsair Unit): Worsen enemy OC in Engagement Range and re-roll Hit 1s.', { isUpgrade: true, unitNames: ['Corsair Voidreavers', 'Corsair Voidscarred'], effects: { dOc: 1, scope: 'unit', rerollHit1: true } });
  E('ae_guiding_presence', 'Armoured Warhost', 'Guiding Presence', 25, 'Psyker: grant +1 ranged Hit to a friendly Vehicle.', { kwReq: /Psyker/i, effects: { scope: 'unit', rangeHit: 1 } });
  E('ae_outcast_cloak', 'Path of the Outcast', 'Cameleoline Shroud', 15, 'Bearer gains Stealth and Scouts 6".', { effects: { stealth: true, scouts: 6 } });
  E('ae_fateful_mask', 'Fateful Performance', 'Mask of Fates', 15, 'Harlequins Character: 4+ Invulnerable Save and +1 melee AP.', { kwReq: /Harlequins/i, effects: { inv: 4, scope: 'bearer', meleeAP: 1 } });
  E('ae_twilight_blade', 'Twilight Flickers', 'Twilight Fang', 15, 'Harlequins Character: +2 melee Attacks.', { kwReq: /Harlequins/i, effects: { scope: 'bearer', meleeA: 2 } });

  // 2. Drukhari (9 Detachments — v1.3)
  E('dr_archraider', "Reaper's Wager", 'Archraider', 15, 'Bearer\u2019s unit (and embarked Transport) gains Scouts 9".', { effects: { scouts: 9 } });
  E('dr_webway_walker', "Reaper's Wager", 'Webway Walker', 15, 'Bearer\u2019s unit gains Deep Strike.', { effects: { deepStrike: true } });
  E('dr_reapers_cowl', "Reaper's Wager", "Reaper's Cowl", 25, 'Bearer\u2019s unit gains Stealth and Infiltrators.', { effects: { stealth: true, infiltrators: true } });

  E('dr_nightmare_shroud', 'Skysplinter Assault', 'Nightmare Shroud', 20, 'Enemy units cannot use Fire Overwatch against the bearer\u2019s unit.', { effects: { noOverwatch: true } });
  E('dr_phantasmal_smoke', 'Skysplinter Assault', 'Phantasmal Smoke', 20, 'Bearer\u2019s unit gains Stealth and Benefit of Cover near Transports.', { effects: { stealth: true } });
  E('dr_sadistic_fulcrum', 'Skysplinter Assault', 'Sadistic Fulcrum', 15, 'Empowering the bearer\u2019s unit also Empowers its nearby Transport; re-roll Hit 1s.', { effects: { scope: 'unit', rerollHit1: true } });

  E('dr_cartel_venom', 'Kabalite Cartel', 'Soul-trap Signet', 20, 'Archon: +1 melee Strength, +1 Damage, and 4+ Feel No Pain after killing a Character.', { unitNames: ['Archon'], effects: { scope: 'bearer', meleeS: 1, meleeD: 1, fnp: 5 } });
  E('dr_art_pain', 'Realspace Raiders', 'The Art of Pain', 25, 'Gain +1 extra Pain Token and Feel No Pain 6+ for unit.', { effects: { fnp: 6 } });
  E('dr_crucible', 'Realspace Raiders', 'Labyrinthine Cunning', 20, 'Archon: refund CP on 4+ and +1 OC.', { unitNames: ['Archon'], effects: { dOc: 1 } });

  E('dr_blood_dancer', 'Spectacle of Spite', 'Blood Dancer', 20, 'Succubus: melee weapons gain +2 Attacks and +1 AP.', { unitNames: ['Succubus'], effects: { scope: 'bearer', meleeA: 2, meleeAP: 1 } });
  E('dr_master_reg', 'Covenite Coterie', 'Master Regenesist', 20, 'Haemonculus: heal/revive Coven models and Feel No Pain 4+ on bearer.', { unitNames: ['Haemonculus'], effects: { fnp: 4 } });

  E('dr_prelude_perf', 'Kabalite Agonysts', 'Prelude Performer', 15, 'v1.3: Bearer\u2019s unit gains Scouts 8" and weapons gain [Precision].', { effects: { scouts: 8, scope: 'unit', precision: true } });
  E('dr_towering_arrog', 'Kabalite Agonysts', 'Towering Arrogance', 10, 'Improve Leadership by 1 and add +1 Objective Control to the bearer\u2019s unit.', { effects: { dLd: -1, dOc: 1 } });
  E('dr_periapt_torments', 'Exhibition of Slaughter', 'Periapt of Torments', 15, 'Succubus only: enemy units cannot fire Overwatch at the bearer\u2019s unit.', { unitNames: ['Succubus'], effects: { noOverwatch: true } });
  E('dr_elixir_corpse', 'Tools of Torment', 'Elixir of the Corpse Courts [UPGRADE]', 20, 'UPGRADE (Cronos/Talos): Unit gains a 5+ Invulnerable Save.', { isUpgrade: true, unitNames: ['Cronos', 'Talos'], effects: { inv: 5 } });
  E('dr_gnarlskin', 'Tools of Torment', 'Gnarlskin Experimentor', 15, 'Haemonculus: +1 Toughness and +1 Wound.', { unitNames: ['Haemonculus'], effects: { dT: 1, dW: 1 } });

  // 3. Genestealer Cults (7 Detachments — v1.2)
  E('gsc_chink_armour', 'Host of Ascension', 'A Chink in Their Armour', 20, 'Ranged weapons in the bearer\u2019s unit gain [Lethal Hits] when arriving from Reserves.', { effects: { scope: 'unit', lethalHits: true } });
  E('gsc_our_time', 'Host of Ascension', 'Our Time Is Nigh', 20, 'Add +2 to Charge rolls when arriving from Reserves (+1 melee Hit).', { effects: { scope: 'unit', meleeHit: 1 } });
  E('gsc_prowling_agit', 'Host of Ascension', 'Prowling Agitant', 15, 'Reactive D6" move when enemies approach and Stealth.', { effects: { stealth: true } });
  E('gsc_assassin_edict', 'Host of Ascension', 'Assassination Edict', 15, 'Models in the bearer\u2019s unit add +1 to Hit against Character units and gain [Precision].', { effects: { scope: 'bearer', precision: true } });

  E('gsc_predatory_inst', 'Biosanctic Broodsurge', 'Predatory Instincts', 20, 'Abominant/Biophagus/Patriarch: bearer\u2019s unit gains Infiltrators and Heroic Intervention at 0 CP.', { unitNames: ['Patriarch', 'Abominant', 'Biophagus'], effects: { infiltrators: true, stratDiscountHi: true } });
  E('gsc_biomorph_adapt', 'Biosanctic Broodsurge', 'Biomorph Adaptation', 25, 'Improve bearer melee AP by 1 and Damage by 1.', { unitNames: ['Patriarch', 'Abominant', 'Biophagus'], effects: { scope: 'bearer', meleeAP: 1, meleeD: 1 } });

  E('gsc_serpentine', 'Outlander Claw', 'Serpentine Tactics', 10, 'Bearer\u2019s unit can Shoot after Falling Back.', { effects: { fallBackShoot: true } });
  E('gsc_cartographic', 'Outlander Claw', 'Cartographic Data-leech', 10, 'Embarked firing deck / unit ranged attacks gain +1 Hit.', { effects: { scope: 'unit', rangeHit: 1 } });

  E('gsc_deeds_masses', 'Xenocreed Congregation', 'Deeds That Speak to the Masses', 25, 'Magus/Primus/Iconward: start the battle with +2 additional Resurgence Points!', { unitNames: ['Magus', 'Primus', 'Acolyte Iconward'], effects: { extraGscRp: 2 } });
  E('gsc_incendiary', 'Xenocreed Congregation', 'Incendiary Inspiration', 15, 'Magus/Primus/Iconward: bearer\u2019s unit can Charge after Advancing.', { unitNames: ['Magus', 'Primus', 'Acolyte Iconward'], effects: { advCharge: true } });

  E('gsc_final_synapse', 'Final Day', 'Synaptic Auger', 15, 'Bearer\u2019s unit re-rolls Wound rolls of 1.', { effects: { scope: 'unit', rerollWound1: true } });
  E('gsc_martial_esp', 'Brood Brothers Auxilia', 'Martial Espionage', 25, 'Improve AP by 1 for friendly attacks within 9".', { effects: { scope: 'unit', rangeAP: 1 } });
  E('gsc_sub_ambush', 'Subterranean Uprising', 'Tunnel Saboteur', 15, 'Bearer\u2019s unit gains Scouts 6" and Stealth.', { effects: { scouts: 6, stealth: true } });

  // 4. Necrons (10 Detachments — v1.4)
  E('ne_veil_darkness', 'Awakened Dynasty', 'Veil of Darkness', 20, 'Bearer\u2019s unit gains Deep Strike and once-per-battle end-of-opponent-turn teleport.', { effects: { deepStrike: true } });
  E('ne_dermal_bond', 'Awakened Dynasty', 'Enaegic Dermal Bond', 30, 'Bearer gains Feel No Pain 4+.', { effects: { fnp: 4 } });
  E('ne_nether_casket', 'Awakened Dynasty', 'Nether-realm Casket', 20, 'While leading a unit, models in that unit have Stealth.', { effects: { stealth: true } });
  E('ne_phasal_sub', 'Awakened Dynasty', 'Phasal Subjugator (Aura)', 35, 'Friendly non-Character Necrons within 6" add +1 to Hit rolls.', { effects: { scope: 'unit', rangeHit: 1, meleeHit: 1 } });

  E('ne_dread_majesty', 'Starshatter Arsenal', 'Dread Majesty (Aura)', 30, 'Overlord/Catacomb: re-roll Hit rolls of 1 and Wound rolls of 1.', { effects: { scope: 'unit', rerollHit1: true, rerollWound1: true } });
  E('ne_nebuloscope', 'Starshatter Arsenal', 'Miniaturised Nebuloscope', 15, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover].', { effects: { scope: 'unit', ignoresCover: true } });
  E('ne_chrono_fields', 'Starshatter Arsenal', 'Chrono-impedance Fields', 25, 'Reduce incoming Damage by 1 (min 1).', { effects: { minus1Dmg: true } });

  E('ne_dim_sanctum', 'Canoptek Court', 'Dimensional Sanctum', 20, 'Cryptek only: bearer\u2019s unit gains Infiltrators.', { kwReq: /Cryptek/i, effects: { infiltrators: true } });
  E('ne_tesla_weave', 'Canoptek Court', 'Metalodermal Tesla Weave', 10, 'Cryptek only: mortal shock against chargers and +1 melee S.', { kwReq: /Cryptek/i, effects: { scope: 'bearer', meleeS: 1 } });

  E('ne_cursed_mantle', 'Cursed Legion', 'Shroud of Madness', 20, 'Destroyer Cult Character: +1 melee AP and Feel No Pain 5+.', { kwReq: /Destroyer Cult/i, effects: { fnp: 5, scope: 'bearer', meleeAP: 1 } });
  E('ne_osteoclave', 'Hypercrypt Legion', 'Osteoclave Fulcrum', 20, 'Bearer\u2019s unit gains Deep Strike.', { effects: { deepStrike: true } });
  E('ne_arisen_tyrant', 'Hypercrypt Legion', 'Arisen Tyrant', 25, 'Re-roll Hit rolls of 1 (all Hit rolls on turn arriving from Reserves).', { effects: { scope: 'unit', rerollHit1: true } });

  E('ne_eternal_conq', 'Obeisance Phalanx', 'Eternal Conqueror', 25, 'Noble: re-roll Hit rolls against targets on Objectives.', { kwReq: /Noble/i, effects: { scope: 'unit', rerollHit1: true, dOc: 1 } });
  E('ne_soulless_reaper', 'Annihilation Legion', 'Soulless Reaper', 20, 'Destroyer Cult: Fights First / prevent Fall Back and +1 melee Attack.', { kwReq: /Destroyer Cult/i, effects: { scope: 'bearer', meleeA: 1, fightsFirst: true } });
  E('ne_cryptek_prism', 'Cryptek Conclave', 'Chronometron Focus', 15, 'Cryptek: 5+ Invulnerable Save for led unit.', { kwReq: /Cryptek/i, effects: { inv: 5 } });
  E('ne_recursive_reanim', 'Hand of the Dynasty', 'Recursive Reanimation [UPGRADE]', 15, 'UPGRADE (Tomb Blades): Gain Feel No Pain 6+ and re-roll Reanimation.', { isUpgrade: true, unitNames: ['Tomb Blades'], effects: { fnp: 6 } });
  E('ne_skyshroud_beacon', 'Skyshroud Spearhead', 'Translocation Matrix', 15, 'Bearer\u2019s unit gains Scouts 6" and Deep Strike.', { effects: { scouts: 6, deepStrike: true } });

  // 5. Orks (11 Detachments — Aug 2026 11e Codex)
  E('or_supa_cybork', 'War Horde', 'Supa-Cybork Body', 15, 'Bearer gains Feel No Pain 4+.', { effects: { fnp: 4 } });
  E('or_killchoppa', 'War Horde', "Headwoppa's Killchoppa", 20, 'Bearer melee weapons (non-Extra Attacks) gain [Devastating Wounds].', { effects: { scope: 'bearer', devWounds: true } });
  E('or_kunnin_brutal', 'War Horde', "Kunnin' But Brutal", 15, 'Bearer\u2019s unit is eligible to Shoot and Charge after Falling Back.', { effects: { fallBackShoot: true, fallBackCharge: true } });
  E('or_follow_me', 'War Horde', 'Follow Me Ladz', 25, 'While leading a unit, add +2" to the Move characteristic of models in that unit.', { effects: { dMove: 2 } });

  E('or_eavy_armour', 'Green Tide', "'Eavy Armour [UPGRADE]", 15, 'UPGRADE (Boyz Mob): Models in this Boyz Mob have a 4+ Save.', { isUpgrade: true, unitNames: ['Boyz Mob'], effects: { setSv: 4 } });
  E('or_ferocious_show', 'Green Tide', 'Ferocious Show Off', 10, 'Add +1 Strength (+D3 on Waaagh!) to bearer melee weapons.', { effects: { scope: 'bearer', meleeS: 2 } });

  E('or_faster_than_yooz', 'Kult of Speed', 'Fasta Than Yooz', 25, 'Bearer\u2019s unit can Charge after disembarking from a moving Transport (+1" Move).', { effects: { dMove: 1, advCharge: true } });
  E('or_press_it_fasta', 'Dread Mob', 'Press It Fasta!', 25, 'Mek/Big Mek: roll 2 Try Dat Button! effects (+1 ranged Hit & Sustained Hits 1).', { unitNames: ['Mek', 'Big Mek', 'Big Mek in Mega Armour', 'Big Mek with Shokk Attack Gun', 'Big Mek Dakkarig'], effects: { scope: 'unit', sustainedHits: 1 } });
  E('or_gitfinder', 'Dread Mob', 'Gitfinder Gogglez', 10, 'Mek/Big Mek: ranged weapons in the bearer\u2019s unit gain [Ignores Cover].', { unitNames: ['Mek', 'Big Mek', 'Big Mek in Mega Armour', 'Big Mek with Shokk Attack Gun', 'Big Mek Dakkarig'], effects: { scope: 'unit', ignoresCover: true } });

  E('or_tellyporta', 'Bully Boyz', 'Tellyporta', 25, 'Warboss/Mega Armour: bearer\u2019s unit gains Deep Strike.', { kwReq: /Warboss|Elite/i, effects: { deepStrike: true } });
  E('or_eadstompa', 'Bully Boyz', "'Eadstompa", 10, 'Re-roll Wound rolls of 1 in melee (all Wound rolls vs Below Half-strength).', { effects: { scope: 'bearer', rerollWound1: true } });

  E('or_proper_killy', 'Da Big Hunt', 'Proper Killy', 15, 'Beast Snagga Character: +1 melee Damage.', { kwReq: /Beast Snagga/i, effects: { scope: 'bearer', meleeD: 1 } });
  E('or_glory_hog', 'Da Big Hunt', 'Glory Hog', 30, 'Beast Snagga Character: bearer\u2019s unit gains Scouts 9".', { kwReq: /Beast Snagga/i, effects: { scouts: 9 } });

  E('or_blitzboss', 'Brute Bosses', 'Blitzboss', 20, 'Warboss only: +2 melee Attacks and Charge after disembarking.', { kwReq: /Warboss/i, effects: { scope: 'bearer', meleeA: 2, advCharge: true } });
  E('or_da_biggest', 'Brute Bosses', 'Da Biggest Boss', 20, 'Warboss only: +2 Wounds and 4+ Invulnerable Save.', { kwReq: /Warboss/i, effects: { dW: 2, inv: 4 } });

  E('or_wrecka_hammer', 'Wreckas', 'Tank-krumpa Rig', 15, 'Bearer weapons gain [Anti-Vehicle 4+].', { effects: { scope: 'bearer', antiMonsterVehicle4: true } });
  E('or_more_dakka', 'Shoota Boyz', 'Shiny Shoota', 15, 'Ranged weapons in the bearer\u2019s unit gain [Sustained Hits 1].', { effects: { scope: 'unit', sustainedHits: 1 } });
  E('or_dreadherder', 'Madcap Meks', 'Dreadherder', 15, 'Mek/Big Mek: Lone Operative near Walkers and +1 Hit.', { unitNames: ['Mek', 'Big Mek', 'Big Mek in Mega Armour', 'Big Mek with Shokk Attack Gun'], effects: { loneOp: true } });
  E('or_super_runtherd', 'Runt Swarm', 'Supa-Prodder', 10, 'Runtherd: +1 OC and Feel No Pain 6+ for Gretchin.', { unitNames: ['Runtherd', 'Bigboss'], effects: { dOc: 1, fnp: 6 } });

  // 6. T'au Empire (7 Detachments — v1.3)
  E('ta_strike_swiftly', "Mont'ka", 'Strike Swiftly', 25, 'Grant Scouts 6" to friendly units / bearer\u2019s unit.', { effects: { scouts: 6 } });
  E('ta_coord_exploit', "Mont'ka", 'Coordinated Exploitation', 40, 'Guided attacks against targets Spotted by the bearer\u2019s unit gain [Sustained Hits 1].', { effects: { scope: 'unit', sustainedHits: 1 } });
  E('ta_strategic_conq', "Mont'ka", 'Strategic Conqueror', 15, 'Add +1 Objective Control to models in the bearer\u2019s unit.', { effects: { dOc: 1 } });

  E('ta_starflare', 'Retaliation Cadre', 'Starflare Ignition System', 20, 'Battlesuit Commander only: redeploy via Strategic Reserves and +2" Move.', { kwReq: /Battlesuit/i, effects: { deepStrike: true, dMove: 2 } });
  E('ta_proto_weapon', 'Retaliation Cadre', 'Prototype Weapon System', 15, 'Battlesuit Commander only: bearer ranged weapons gain [Lethal Hits] and [Sustained Hits 1].', { kwReq: /Battlesuit/i, effects: { scope: 'bearer', lethalHits: true, sustainedHits: 1 } });
  E('ta_neurochip', 'Retaliation Cadre', 'Puretide Engram Neurochip', 25, 'Battlesuit Commander: re-roll Hit 1s and CP efficiency.', { kwReq: /Battlesuit/i, effects: { scope: 'bearer', rerollHit1: true } });

  E('ta_exemplar_kauyon', 'Kauyon', 'Exemplar of the Kauyon', 20, 'Kauyon [Sustained Hits] activates from Battle Round 2 for the bearer\u2019s unit.', { effects: { scope: 'unit', sustainedHits: 1 } });
  E('ta_through_unity', 'Kauyon', 'Through Unity, Devastation', 40, 'Guided ranged attacks gain [Lethal Hits].', { effects: { scope: 'unit', lethalHits: true } });

  E('ta_nomadic_hunter', 'Kroot Hunting Pack', 'Nomadic Hunter', 20, 'Kroot Shaper: +3" Move and [Assault] on ranged weapons.', { kwReq: /Kroot/i, effects: { dMove: 3, advShoot: true } });
  E('ta_root_carved', 'Kroot Hunting Pack', 'Root-carved Weapons', 10, 'Kroot Character: bearer weapons gain [Precision] and [Devastating Wounds].', { kwReq: /Kroot/i, effects: { scope: 'bearer', precision: true, devWounds: true } });

  E('ta_student_kauyon', 'Auxiliary Cadre', 'Student of Kauyon', 15, 'Kroot Shaper: 3-unit Kroot redeploy and Scouts 7".', { kwReq: /Kroot/i, effects: { scouts: 7 } });
  E('ta_plasma_accel', 'Experimental Prototype Cadre', 'Plasma Accelerator Rifle', 15, 'Battlesuit Commander: +1 Strength, +1 AP, and +1 Damage on ranged attacks.', { kwReq: /Battlesuit/i, effects: { scope: 'bearer', rangeS: 1, rangeAP: 1, rangeD: 1 } });
  E('ta_negation_emit', 'Advanced Acquisition Cadre', 'Negation Emitters [UPGRADE]', 15, 'UPGRADE (Stealth Battlesuits / Ghostkeel): Lone Operative / 12" detection shroud.', { isUpgrade: true, unitNames: ['Stealth Battlesuits', 'Ghostkeel Battlesuit', 'Pathfinder Team'], effects: { loneOp: true, stealth: true } });

  // 7. Tyranids (10 Detachments — v1.4)
  E('ty_adaptive_bio', 'Invasion Fleet', 'Adaptive Biology', 25, 'Bearer gains Feel No Pain 5+ (4+ once wounded).', { effects: { fnp: 4 } });
  E('ty_alien_cunning', 'Invasion Fleet', 'Alien Cunning', 30, 'Redeploy up to 3 Tyranids units and grant Scouts 6".', { effects: { scouts: 6 } });
  E('ty_synaptic_linch', 'Invasion Fleet', 'Synaptic Linchpin', 20, 'Extend Synapse range to 9" and improve Leadership by 1.', { effects: { dLd: -1 } });
  E('ty_perfectly_adapt', 'Invasion Fleet', 'Perfectly Adapted', 15, 'Once per turn re-roll Hit, Wound, Advance, or Charge roll for bearer.', { effects: { scope: 'bearer', rerollHit1: true, rerollWound1: true } });

  E('ty_trygon_prime', 'Subterranean Assault', 'Trygon Prime [UPGRADE]', 25, 'UPGRADE (Trygon): Gains SYNAPSE, +1 melee Hit, and +1 melee Strength.', { isUpgrade: true, unitNames: ['Trygon'], effects: { synapse: true, scope: 'unit', meleeHit: 1, meleeS: 1 } });
  E('ty_vanguard_intel', 'Subterranean Assault', 'Vanguard Intellect', 20, 'Bearer\u2019s unit can arrive from Deep Strike in Battle Round 1.', { effects: { deepStrike: true, turn1DeepStrike: true } });

  E('ty_monstrous_nem', 'Crusher Stampede', 'Monstrous Nemesis', 25, 'Tyranids Monster only: +1 to melee Wound rolls vs Monster and Vehicle units.', { kwReq: /Monster/i, effects: { scope: 'bearer', meleeWound: 1 } });
  E('ty_ominous_pres', 'Crusher Stampede', 'Ominous Presence', 15, 'Tyranids Monster only: add +3 to Objective Control.', { kwReq: /Monster/i, effects: { dOc: 3 } });

  E('ty_chameleonic', 'Vanguard Onslaught', 'Chameleonic', 15, 'Vanguard Invader only: bearer gains Stealth and always has Benefit of Cover.', { kwReq: /Vanguard Invader/i, effects: { stealth: true } });
  E('ty_hunting_grounds', 'Vanguard Onslaught', 'Hunting Grounds', 20, 'Force Battle-shock on enemy Reserve arrivals; +1 melee Hit.', { effects: { scope: 'unit', meleeHit: 1 } });

  E('ty_power_hivemind', 'Synaptic Nexus', 'Power of the Hive Mind', 10, 'Psyker only: improve Strength and AP of Psychic weapons by 1.', { kwReq: /Psyker/i, effects: { scope: 'bearer', psychicS: 1, rangeAP: 1 } });
  E('ty_parasitic_bio', 'Assimilation Swarm', 'Parasitic Biomorphology', 25, 'Melee weapons in the bearer\u2019s unit gain +1 Strength (+1 Attack after melee kill).', { effects: { scope: 'unit', meleeS: 1 } });
  E('ty_relentless_hun', 'Unending Swarm', 'Relentless Hunger', 20, 'Add +2" Move to models in the bearer\u2019s unit.', { effects: { dMove: 2 } });
  E('ty_adrenalised', 'Unending Swarm', 'Adrenalised Onslaught', 15, 'Bearer\u2019s unit can Pile In and Consolidate up to 6".', { effects: { pile6: true } });
  E('ty_ambush_claws', 'Ambush Predators', 'Predatory Lunge', 15, 'Vanguard Character: Charge after Advancing.', { effects: { advCharge: true } });
  E('ty_norn_crown', 'Talons of the Norn Queen', 'Norn Crown', 20, 'Monster Character: Feel No Pain 5+.', { kwReq: /Monster/i, effects: { fnp: 5 } });
  E('ty_warrior_alpha', 'Warrior Bioform Onslaught', 'Sensory Assimilation', 20, 'Incoming ranged attacks suffer -1 to Hit.', { effects: { minus1HitRanged: true } });

  // 8. Leagues of Votann (10 Detachments — v1.3)
  E('vo_ironskein', 'Hearthband', 'Ironskein', 10, 'Add +2 to the bearer\u2019s Wounds characteristic.', { effects: { dW: 2 } });
  E('vo_high_kahl', 'Hearthband', 'High K\u00e2hl', 25, 'K\u00e2hl: 4+ fight-on-death for led unit and +1 melee Attack.', { kwReq: /K\u00e2hl/i, effects: { scope: 'bearer', meleeA: 1 } });
  E('vo_bastion_shield', 'Hearthband', 'Bastion Shield', 20, 'Worsen incoming AP by 1 against the bearer\u2019s unit.', { effects: { minus1Ap: true } });

  E('vo_oathbound_spec', 'Needga\u00e2rd Oathband', 'Oathbound Speculator', 30, 'Models in the bearer\u2019s unit re-roll Wound rolls of 1 (+1 Wound with YP).', { effects: { scope: 'unit', rerollWound1: true } });
  E('vo_iron_ambassador', 'Needga\u00e2rd Oathband', 'Iron Ambassador', 15, 'Add +1 Damage to bearer ranged weapons.', { effects: { scope: 'bearer', rangeD: 1 } });

  E('vo_graviton_vault', 'Hearthfyre Arsenal', 'Graviton Vault', 20, 'Br\u00f4khyr/Evaluator: ranged attacks gain [Anti-Vehicle 4+] and suppress Hit rolls.', { unitNames: ['Br\u00f4khyr Iron-master', 'Arkanyst Evaluator'], effects: { scope: 'bearer', antiMonsterVehicle4: true } });
  E('vo_mantle_elders', 'Hearthfyre Arsenal', 'Mantle of Elders', 15, 'Ranged weapons in the bearer\u2019s unit gain [Ignores Cover].', { effects: { scope: 'unit', ignoresCover: true } });

  E('vo_brandfast_crest', 'Brandfast Oathband', 'Wayfarer\u2019s Grace', 25, 'Bearer revives on 2+ once per battle and gains Feel No Pain 5+.', { effects: { fnp: 5 } });
  E('vo_delve_hammer', 'D\u00ealve Assault Shift', 'Mass-driver Crest', 15, 'Einhyr/Character: +1 melee Damage and re-roll Charge rolls.', { effects: { scope: 'bearer', meleeD: 1 } });

  E('vo_eye_weakness', 'Persecution Prospect', 'Eye for Weakness', 25, 'Add +1 to Wound rolls against Assailed/marked targets.', { effects: { scope: 'unit', rangeWound: 1 } });
  E('vo_nomad_strat', 'Persecution Prospect', 'Nomad Strategist', 15, 'Scouts 6" and end-of-turn Hernkyn redeployment.', { effects: { scouts: 6 } });

  E('vo_mercenary_ledger', 'Mercenary Oathband', 'Appraising Glare', 20, '+1 AP against targets on Objectives.', { effects: { scope: 'unit', rangeAP: 1 } });
  E('vo_trailblazer_sag', 'Armoured Trailblazers', 'OverchargedEngines [UPGRADE]', 15, 'UPGRADE (Sagitaur): +2" Move and 5+ Invulnerable Save.', { isUpgrade: true, unitNames: ['Sagitaur'], effects: { dMove: 2, inv: 5 } });
  E('vo_covenant_aegis', 'Hearthguard Covenant', 'Exo-armour Field', 15, 'Einhyr Champion: 4+ Invulnerable Save.', { unitNames: ['Einhyr Champion'], effects: { inv: 4 } });
  E('vo_farseeker_scanner', 'Farseekers', 'Farseeker Crest', 15, 'Grimnyr/Strategist: unit gains Infiltrators.', { unitNames: ['Grimnyr', 'Memnyr Strategist'], effects: { infiltrators: true } });

  D.ENH_BY_ID = ENH_BY_ID;
  D.ENH_BY_DET = ENH_BY_DET;

  // Hydrate onto every registered faction in WH.factions
  Object.keys(F).forEach(function (fid) {
    var fac = F[fid];
    if (!fac) return;
    var map = {};
    (fac.dets || []).forEach(function (d) {
      if (ENH_BY_DET[d]) map[d] = ENH_BY_DET[d].slice();
    });
    fac.enhancements = map;
  });

  /* ============================================================================
   * 3. 11E MUSTER RULES: CAPS, ELIGIBILITY & EXTRA BODYGUARD ATTACHMENTS (25.04)
   * ============================================================================ */

  function maxEnhancementsForPoints(points) {
    var pts = +points || 1000;
    if (pts <= 500) return 1;
    if (pts <= 1000) return 2;
    return 4;
  }

  function getEnhancement(enhId) {
    return (enhId && ENH_BY_ID[enhId]) || null;
  }

  function canUnitTakeEnhancement(fac, unitDef, enh, dets) {
    if (!unitDef || !enh) return false;
    var activeDets = Array.isArray(dets) ? dets : [];
    if (activeDets.indexOf(enh.det) < 0) return false;
    var kw = unitDef.kw || '';
    if (/\bEpic Hero\b/i.test(kw)) return false;

    if (enh.isUpgrade) {
      if (/\bCharacter\b/i.test(kw)) return false;
    } else {
      if (!/\bCharacter\b/i.test(kw)) return false;
    }

    // Black Templars never allow Psyker Enhancements
    if (fac && fac.id === 'blacktemplars' && enh.kwReq && String(enh.kwReq).indexOf('Psyker') >= 0) return false;

    // Allied Daemons in Cult Legions only unlock Enhancements in their dedicated Daemon-pact detachment
    if (/\b(Plague Legions|Legions of Excess|Scintillating Legions|Blood Legions)\b/i.test(kw)) {
      if (!/^(Tallyband Summoners|Carnival of Excess|Changehost of Deceit|Khorne Daemonkin)$/.test(enh.det)) return false;
    }

    if (Array.isArray(enh.unitNames) && enh.unitNames.indexOf(unitDef.name) < 0) return false;
    if (enh.kwReq && !enh.kwReq.test(kw + ' ' + unitDef.name)) return false;
    if (enh.kwExclude && enh.kwExclude.test(kw + ' ' + unitDef.name)) return false;
    return true;
  }

  function listEligibleEnhancementsForUnit(fac, unitDef, dets) {
    if (!unitDef || /\bEpic Hero\b/i.test(unitDef.kw || '')) return [];
    var activeDets = Array.isArray(dets) ? dets : [];
    var out = [];
    activeDets.forEach(function (d) {
      (ENH_BY_DET[d] || []).forEach(function (enh) {
        if (canUnitTakeEnhancement(fac, unitDef, enh, activeDets)) out.push(enh);
      });
    });
    return out;
  }

  function unitCanEverTakeAnyEnhancement(fac, unitDef, dets) {
    return listEligibleEnhancementsForUnit(fac, unitDef, dets).length > 0;
  }

  function countCapUsedEnhancements(squads) {
    return (squads || []).reduce(function (n, q) {
      var enh = q && q.enh && ENH_BY_ID[q.enh];
      return n + (enh && !enh.exemptFromCap ? 1 : 0);
    }, 0);
  }

  function enhancementPtsOfSquads(squads) {
    return (squads || []).reduce(function (s, q) {
      var enh = q && q.enh && ENH_BY_ID[q.enh];
      return s + (enh ? (enh.cost || 0) : 0);
    }, 0);
  }

  function extraBodyguardsForSquad(q) {
    var enh = q && q.enh && ENH_BY_ID[q.enh];
    return (enh && Array.isArray(enh.extraLeads)) ? enh.extraLeads : [];
  }

  /* ============================================================================
   * 4. LIVE BATTLEFIELD & COMBAT HOOKS FOR ACTIVE ENHANCEMENTS
   * ============================================================================ */

  function activeEnhListForUnit(u) {
    if (!u) return [];
    var list = [];
    if (u.enh && ENH_BY_ID[u.enh]) list.push({ enh: ENH_BY_ID[u.enh], fromLeader: !u.ldr && /\bCharacter\b/i.test(u.kw || '') });
    if (u.ldrEnh && ENH_BY_ID[u.ldrEnh] && u.ldr) list.push({ enh: ENH_BY_ID[u.ldrEnh], fromLeader: true });
    return list;
  }

  function applyEnhancementToSpawnedUnit(u, enhId) {
    var enh = enhId && ENH_BY_ID[enhId];
    if (!u || !enh) return u;
    var ef = enh.effects || {};
    var nextStats = u.stats || '';
    if (ef.dW) {
      nextStats = nextStats.replace(/W(\d+)/, function (_, w) { return 'W' + (+w + ef.dW); });
    }
    if (ef.dT) {
      nextStats = nextStats.replace(/T(\d+)/, function (_, t) { return 'T' + (+t + ef.dT); });
    }
    if (ef.setSv) {
      nextStats = nextStats.replace(/Sv(\d)\+/, function (_, sv) { return 'Sv' + Math.min(+sv, ef.setSv) + '+'; });
    }
    var nextKw = u.kw || '';
    if (ef.synapse && !/\bSynapse\b/i.test(nextKw)) nextKw = nextKw + ', Synapse';
    var nextCost = (u.cost || 0) + (enh.cost || 0);
    return Object.assign({}, u, {
      enh: enh.id,
      cost: nextCost,
      stats: nextStats,
      kw: nextKw
    });
  }

  // Install clean wrappers onto WH.rules once combat-rules.js has loaded
  function installRulesHooks() {
    if (!R || R._enhHooksInstalled) return;
    R._enhHooksInstalled = true;

    var hasEff = function (u, fn) {
      var list = activeEnhListForUnit(u);
      for (var i = 0; i < list.length; i++) {
        if (fn(list[i].enh.effects || {}, list[i].enh, list[i].fromLeader)) return true;
      }
      return false;
    };

    var origFnpOf = R.fnpOf;
    if (typeof origFnpOf === 'function') {
      R.fnpOf = function (u, isMW, ctx, opts) {
        var best = origFnpOf(u, isMW, ctx, opts);
        var take = function (v) { if (v && (!best || v < best)) best = v; };
        var forLdr = !!(opts && (opts.forLeader || (opts.model && opts.model.ld)));
        activeEnhListForUnit(u).forEach(function (item) {
          var ef = item.enh.effects || {};
          // Bearer-only FNP on an attached unit protects the Leader model; unit-wide protects all
          if (!item.fromLeader || !u.ldr || forLdr || item.enh.isUpgrade || /unit|models in/i.test(item.enh.desc || '')) {
            if (ef.fnp) take(ef.fnp);
            if ((isMW || (opts && opts.isPsychic)) && ef.fnpMW) take(ef.fnpMW);
          }
        });
        return best;
      };
    }

    var origOcOf = R.ocOf;
    if (typeof origOcOf === 'function') {
      R.ocOf = function (u, ctx) {
        var base = origOcOf(u, ctx);
        if (!u) return base;
        if (u.bs && hasEff(u, function (ef) { return !!ef.keepOcWhenShocked; })) {
          return Math.max(1, base);
        }
        if (u.bs) return base;
        var bonus = 0;
        activeEnhListForUnit(u).forEach(function (item) {
          if (item.enh.effects && item.enh.effects.dOc) bonus += item.enh.effects.dOc;
        });
        return base + bonus;
      };
    }

    var origOcU = R.ocU;
    if (typeof origOcU === 'function') {
      R.ocU = function (u, m, ctx) {
        var base = origOcU(u, m, ctx);
        if (!u) return base;
        if (u.bs && hasEff(u, function (ef) { return !!ef.keepOcWhenShocked; })) {
          return Math.max(1, base);
        }
        if (u.bs) return base;
        var bonus = 0;
        activeEnhListForUnit(u).forEach(function (item) {
          if (item.enh.effects && item.enh.effects.dOc) bonus += item.enh.effects.dOc;
        });
        return base + bonus;
      };
    }

    var origLdn = R.Ldn;
    if (typeof origLdn === 'function') {
      R.Ldn = function (u, ctx) {
        var base = origLdn(u, ctx);
        var delta = 0;
        activeEnhListForUnit(u).forEach(function (item) {
          if (item.enh.effects && item.enh.effects.dLd) delta += item.enh.effects.dLd;
        });
        return delta ? Math.max(2, Math.min(9, base + delta)) : base;
      };
    }

    var origGetMoveMod = R.getMoveMod;
    if (typeof origGetMoveMod === 'function') {
      R.getMoveMod = function (u, ctx) {
        var m = origGetMoveMod(u, ctx) || { moveBonus: 0, advanceBonus: 0, chargeBonus: 0 };
        var dM = 0;
        activeEnhListForUnit(u).forEach(function (item) {
          if (item.enh.effects && item.enh.effects.dMove) dM += item.enh.effects.dMove;
        });
        return dM ? Object.assign({}, m, { moveBonus: (m.moveBonus || 0) + dM }) : m;
      };
    }

    var wrapBool = function (fnName, pred) {
      var orig = R[fnName];
      if (typeof orig !== 'function') return;
      R[fnName] = function (u, ctx) {
        return !!(orig(u, ctx) || hasEff(u, pred));
      };
    };

    wrapBool('hasDeepStrike11e', function (ef) { return !!ef.deepStrike; });
    wrapBool('hasInfiltrators11e', function (ef) { return !!ef.infiltrators; });
    wrapBool('hasFightsFirst11e', function (ef) { return !!ef.fightsFirst; });
    wrapBool('canShootAfterAdvance11e', function (ef) { return !!ef.advShoot; });
    wrapBool('canShootAfterFallBack11e', function (ef) { return !!ef.fallBackShoot; });
    wrapBool('canChargeAfterAdvance11e', function (ef) { return !!ef.advCharge; });
    wrapBool('canChargeAfterFallBack11e', function (ef) { return !!ef.fallBackCharge; });
    wrapBool('unitHasInnateStealth11e', function (ef) { return !!ef.stealth; });

    var origScouts = R.scoutMoveOf11e;
    if (typeof origScouts === 'function') {
      R.scoutMoveOf11e = function (u, ctx) {
        var base = origScouts(u, ctx) || 0;
        var best = base;
        activeEnhListForUnit(u).forEach(function (item) {
          var sc = item.enh.effects && item.enh.effects.scouts;
          if (sc && sc > best) best = sc;
        });
        return best;
      };
    }

    var origRangeCap = R.targetRangeCap11e;
    if (typeof origRangeCap === 'function') {
      R.targetRangeCap11e = function (att, defU, w, ctx) {
        var cap = origRangeCap(att, defU, w, ctx);
        var applyCap = function (v) { if (v && (cap == null || v < cap)) cap = v; };
        activeEnhListForUnit(defU).forEach(function (item) {
          var ef = item.enh.effects || {};
          if (ef.loneOp && !defU.ldr) applyCap(12);
          if (ef.shroud18) applyCap(18);
        });
        return cap;
      };
    }

    var origPile = R.wePileLimit;
    if (typeof origPile === 'function') {
      R.wePileLimit = function (u, ctx) {
        var base = origPile(u, ctx) || 3;
        return hasEff(u, function (ef) { return !!ef.pile6; }) ? Math.max(base, 6) : base;
      };
    }

    var origStratCost = R.stratCost11e;
    if (typeof origStratCost === 'function') {
      R.stratCost11e = function (p, uid, base, ctx, stratName) {
        var cost = origStratCost(p, uid, base, ctx, stratName);
        var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
        var u = typeof uid === 'string' ? (C.units || []).find(function (x) { return x.id === uid; }) : uid;
        if (!u || u.status !== 'placed') return cost;
        if (stratName === 'hi' && cost > 0 && hasEff(u, function (ef) { return !!ef.stratDiscountHi; })) {
          cost = Math.max(0, cost - 1);
        }
        // Enemy 12" Stratagem tax Enhancements (e.g. Torc of Morai-Heg)
        var tax = (C.units || []).some(function (en) {
          return en && en.p !== p && en.status === 'placed' &&
            hasEff(en, function (ef) { return !!ef.enemyStratTax12; }) &&
            (R.edU ? R.edU(u, en, C) <= 12 + 1e-9 : false);
        });
        if (tax) cost += 1;
        return Math.max(0, cost);
      };
    }

    var origCalcAtk = R.calcAtk;
    if (typeof origCalcAtk === 'function') {
      R.calcAtk = function (c, ctx) {
        var res = origCalcAtk(c, ctx);
        if (!res || !c) return res;
        var C = R.normCtx ? R.normCtx(ctx) : (ctx || {});
        var u = (C.units || []).find(function (z) { return z.id === c.uid; });
        var t = (C.units || []).find(function (z) { return z.id === c.tid; });
        if (!u || !t) return res;

        var attEnhs = activeEnhListForUnit(u);
        var defEnhs = activeEnhListForUnit(t);
        if (!attEnhs.length && !defEnhs.length) return res;

        var isShoot = c.kind === 'shoot', isMelee = c.kind === 'melee';
        var w = c.w || {};
        var isPsyW = /\b(?:PSY|Psychic)\b/i.test((res.kx || w.kw || ''));
        var changed = false;
        var S = Object.assign({}, res, {
          ch: (res.ch || []).slice(),
          cw: (res.cw || []).slice(),
          cs: (res.cs || []).slice(),
          models: Array.isArray(res.models) ? res.models.map(function (m) { return Object.assign({}, m); }) : res.models
        });

        attEnhs.forEach(function (item) {
          var enh = item.enh, ef = enh.effects || {};
          var isBearerWpn = !u.ldr || (item.fromLeader ? w.own === 'ld' : w.own !== 'ld');
          if (ef.scope === 'bearer' && !isBearerWpn) return;
          var tagTxt = enh.name + ' (Enhancement): ';

          if (isMelee) {
            if (ef.meleeA && Array.isArray(S.models)) {
              S.models = S.models.map(function (m) { return Object.assign({}, m, { b: (m.b || 0) + ef.meleeA }); });
              S.ch.push(['ok', tagTxt + '+' + ef.meleeA + ' melee Attack' + (ef.meleeA > 1 ? 's' : '') + '.']);
              changed = true;
            }
            if (ef.meleeS) {
              S.S = (S.S || w.S) + ef.meleeS;
              if (R.wnf) S.wn = R.wnf(S.S, S.T);
              S.cw.push(['ok', tagTxt + '+' + ef.meleeS + ' melee Strength.']);
              changed = true;
            }
            if (ef.meleeAP) {
              S.ap = (S.ap || 0) + ef.meleeAP;
              S.cs.push(['bad', tagTxt + '+' + ef.meleeAP + ' melee AP.']);
              changed = true;
            }
            if (ef.meleeD) {
              S.dmgMod = (S.dmgMod || 0) + ef.meleeD;
              S.cw.push(['ok', tagTxt + '+' + ef.meleeD + ' melee Damage.']);
              changed = true;
            }
            if (ef.meleeHit) { S.hm = (S.hm || 0) + ef.meleeHit; S.ch.push(['ok', tagTxt + '+' + ef.meleeHit + ' to Hit.']); changed = true; }
            if (ef.meleeWound) { S.wm = (S.wm || 0) + ef.meleeWound; S.cw.push(['ok', tagTxt + '+' + ef.meleeWound + ' to Wound.']); changed = true; }
          }

          if (isShoot) {
            if (ef.rangeA && Array.isArray(S.models)) {
              S.models = S.models.map(function (m) { return Object.assign({}, m, { b: (m.b || 0) + ef.rangeA }); });
              S.ch.push(['ok', tagTxt + '+' + ef.rangeA + ' ranged Attack' + (ef.rangeA > 1 ? 's' : '') + '.']);
              changed = true;
            }
            if (ef.rangeS) {
              S.S = (S.S || w.S) + ef.rangeS;
              if (R.wnf) S.wn = R.wnf(S.S, S.T);
              S.cw.push(['ok', tagTxt + '+' + ef.rangeS + ' ranged Strength.']);
              changed = true;
            }
            if (ef.rangeAP) { S.ap = (S.ap || 0) + ef.rangeAP; S.cs.push(['bad', tagTxt + '+' + ef.rangeAP + ' ranged AP.']); changed = true; }
            if (ef.rangeD) { S.dmgMod = (S.dmgMod || 0) + ef.rangeD; S.cw.push(['ok', tagTxt + '+' + ef.rangeD + ' ranged Damage.']); changed = true; }
            if (ef.rangeHit) { S.hm = (S.hm || 0) + ef.rangeHit; S.ch.push(['ok', tagTxt + '+' + ef.rangeHit + ' to Hit.']); changed = true; }
            if (ef.rangeWound) { S.wm = (S.wm || 0) + ef.rangeWound; S.cw.push(['ok', tagTxt + '+' + ef.rangeWound + ' to Wound.']); changed = true; }
            if (ef.ignoresCover) {
              S.ignoresCover = true;
              if (!S.hasStealth) S.cv = 0;
              S.ch.push(['ok', tagTxt + '[Ignores Cover].']);
              changed = true;
            }
          }

          if (isPsyW && (ef.psychicS || ef.psychicD)) {
            if (ef.psychicS) { S.S = (S.S || w.S) + ef.psychicS; if (R.wnf) S.wn = R.wnf(S.S, S.T); }
            if (ef.psychicD) S.dmgMod = (S.dmgMod || 0) + ef.psychicD;
            S.cw.push(['ok', tagTxt + 'Psychic power boost.']);
            changed = true;
          }
          if (ef.rerollHit1) { S.r1 = true; S.ch.push(['ok', tagTxt + 're-roll Hit rolls of 1.']); changed = true; }
          if (ef.rerollAllHits) { S.rha = true; S.ch.push(['ok', tagTxt + 're-roll Hit rolls.']); changed = true; }
          if (ef.rerollWound1) { S.wr1 = true; S.cw.push(['ok', tagTxt + 're-roll Wound rolls of 1.']); changed = true; }
          if (ef.lethalHits) { S.lh = true; S.ch.push(['ok', tagTxt + '[Lethal Hits].']); changed = true; }
          if (ef.sustainedHits) { S.sh = Math.max(S.sh || 0, ef.sustainedHits); S.ch.push(['ok', tagTxt + '[Sustained Hits ' + ef.sustainedHits + '].']); changed = true; }
          if (ef.devWounds) { S.dw = true; S.cw.push(['ok', tagTxt + '[Devastating Wounds].']); changed = true; }
          if (ef.precision && /\bCharacter\b/i.test(t.kw || '')) { S.lp = true; changed = true; }
          if (ef.critHit5) { S.critHit = Math.min(S.critHit || 6, 5); S.ch.push(['ok', tagTxt + 'Critical Hits on 5+.']); changed = true; }
          if (ef.antiMonsterVehicle4 && /\b(Monster|Vehicle)\b/i.test(t.kw || '')) {
            S.anti = S.anti ? Math.min(S.anti, 4) : 4;
            S.cw.push(['ok', tagTxt + 'Anti-Monster/Vehicle 4+.']);
            changed = true;
          }
          if (ef.antiPsyker4 && /\bPsyker\b/i.test(t.kw || '')) {
            S.anti = S.anti ? Math.min(S.anti, 4) : 4;
            S.cw.push(['ok', tagTxt + 'Anti-Psyker 4+.']);
            changed = true;
          }
        });

        defEnhs.forEach(function (item) {
          var enh = item.enh, ef = enh.effects || {};
          var tagTxt = enh.name + ' (Enhancement): ';
          if (isShoot && ef.stealth) {
            S.hasStealth = true;
            if (!S.cannotHaveCover) S.cv = 1;
            S.ch.push(['bad', tagTxt + 'Stealth (-1 BS Cover).']);
            changed = true;
          }
          if (isShoot && ef.minus1HitRanged) { S.hm = (S.hm || 0) - 1; S.ch.push(['bad', tagTxt + '-1 to ranged Hit rolls.']); changed = true; }
          if (isMelee && ef.minus1HitMelee) { S.hm = (S.hm || 0) - 1; S.ch.push(['bad', tagTxt + '-1 to melee Hit rolls.']); changed = true; }
          if (ef.minus1Wound) { S.wm = (S.wm || 0) - 1; S.cw.push(['bad', tagTxt + '-1 to Wound rolls.']); changed = true; }
          if (ef.minus1Ap && (S.ap || 0) > 0) { S.ap = Math.max(0, S.ap - 1); S.cs.push(['ok', tagTxt + 'worsens incoming AP by 1.']); changed = true; }
          if (ef.inv && (!item.fromLeader || !t.ldr || S.lo || enh.isUpgrade)) {
            if (ef.inv < (S.inv || 9)) { S.inv = ef.inv; S.cs.push(['ok', tagTxt + ef.inv + '+ Invulnerable Save.']); changed = true; }
          }
          if (ef.minus1Dmg && (!item.fromLeader || !t.ldr || S.lo)) {
            S.dmgMod = (S.dmgMod || 0) - 1;
            S.cs.push(['ok', tagTxt + '-1 incoming Damage (min 1).']);
            changed = true;
          }
        });

        return changed && R.clampA ? R.clampA(S, c, w, false, S.indMode) : res;
      };
    }
  }

  installRulesHooks();

  // Also add GSC extra starting Resurgence Points hook if Deeds That Speak to the Masses is taken
  if (F.gsc && F.gsc.hooks && typeof F.gsc.hooks.getStartingResurgencePoints === 'function') {
    var origGscRp = F.gsc.hooks.getStartingResurgencePoints;
    F.gsc.hooks.getStartingResurgencePoints = function (ctx) {
      var base = origGscRp(ctx);
      var us = (ctx && ctx.units) || [];
      var bonus = us.some(function (u) {
        return u && (u.enh === 'gsc_deeds_masses' || u.ldrEnh === 'gsc_deeds_masses') &&
          ctx.arm && ctx.arm[u.p] && ctx.arm[u.p].f === 'gsc';
      }) ? 2 : 0;
      return base + bonus;
    };
  }

  WH.enhancements = {
    DET_TAGS: DET_TAGS,
    ENH_BY_ID: ENH_BY_ID,
    ENH_BY_DET: ENH_BY_DET,
    detTagOf: detTagOf,
    getDetachmentTagConflict: getDetachmentTagConflict,
    dpOfDets11e: dpOfDets11e,
    isSolo3DpIncursionAllowed: isSolo3DpIncursionAllowed,
    isDetachmentSelectionLegal: isDetachmentSelectionLegal,
    maxEnhancementsForPoints: maxEnhancementsForPoints,
    getEnhancement: getEnhancement,
    canUnitTakeEnhancement: canUnitTakeEnhancement,
    listEligibleEnhancementsForUnit: listEligibleEnhancementsForUnit,
    unitCanEverTakeAnyEnhancement: unitCanEverTakeAnyEnhancement,
    countCapUsedEnhancements: countCapUsedEnhancements,
    enhancementPtsOfSquads: enhancementPtsOfSquads,
    extraBodyguardsForSquad: extraBodyguardsForSquad,
    activeEnhListForUnit: activeEnhListForUnit,
    applyEnhancementToSpawnedUnit: applyEnhancementToSpawnedUnit,
    installRulesHooks: installRulesHooks
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
