// js/tests.js
// Warhammer 40,000 (11th Edition + Dec 2026 Balance Dataslate & MFM v1.7) — Automated Self-Test Runner
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});

  function run11eSelfTests() {
    var results = [];
    function check(name, pass, detail) {
      results.push({
        name: name,
        pass: !!pass,
        detail: detail || ''
      });
    }

    var G = WH.geometry || {};
    var M = WH.mapsAPI || {};
    var R = WH.rules || {};
    var D = WH.data || {};
    var F = WH.factions || {};
    var WP = WH.weapons || {};
    var Roster = WH.roster || {};
    var Sprites = WH.sprites || {};

    /* ---- 1. Core Namespace & All 33 Factions Boot ---- */
    var facIds = Object.keys(F);
    check(
      'Core Engine Modules Loaded',
      !!(WH.registerFaction && G.coh && M.boardForPoints && R.calcAtk && R.resolveWarlord11e),
      'factions=' + facIds.length + ', geometry=' + !!G.coh + ', rules=' + !!R.calcAtk
    );

    check(
      'All 33 Playable Armies Registered',
      facIds.length >= 33,
      facIds.length + ' factions loaded (' + facIds.slice(0, 8).join(', ') + (facIds.length > 8 ? '…' : '') + ')'
    );

    /* ---- 2. 11e Geometry, Coherency (2" Link & 9" Spread) & Board Scaling ---- */
    if (M.boardForPoints) {
      var b500 = M.boardForPoints(500);
      var b1000 = M.boardForPoints(1000);
      var b2000 = M.boardForPoints(2000);
      check(
        '11e Board Tier Dimensions (44"×30" & 44"×60")',
        b500 && b1000 && b2000 && b500.W === 44 && b500.H === 30 && b1000.H === 60 && b2000.H === 60,
        '500pt=' + b500.W + '×' + b500.H + ', 1000pt=' + b1000.W + '×' + b1000.H + ', 2000pt=' + b2000.W + '×' + b2000.H
      );
    }

    if (G.coh) {
      var ok5 = [0, 1, 2, 3, 4].map(function (i) { return { x: 10 + i * 1.5, y: 10, r: 0.63 }; });
      var broken5 = ok5.slice(0, 4).concat([{ x: 25, y: 10, r: 0.63 }]);
      var overSpread7 = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { x: 10 + i * 1.8, y: 10, r: 0.63 }; });
      var cluster7 = [
        { x: 10, y: 10, r: 0.63 }, { x: 11.5, y: 10, r: 0.63 }, { x: 13, y: 10, r: 0.63 },
        { x: 10, y: 11.5, r: 0.63 }, { x: 11.5, y: 11.5, r: 0.63 }, { x: 13, y: 11.5, r: 0.63 },
        { x: 11.5, y: 13, r: 0.63 }
      ];
      check(
        'Unit Coherency (2" Link & 9" Spread Rule)',
        G.coh(ok5).ok === true &&
        G.coh(broken5).ok === false &&
        G.coh(overSpread7).ok === false &&
        G.coh(cluster7).ok === true,
        '2" single-neighbor link and 9" max unit spread verified'
      );
    }

    /* ---- 3. 11e Wound Thresholds, Hit Gates & Dec 2026 Stealth vs [Ignores Cover] ---- */
    if (R.wnf) {
      check(
        '11e Strength vs Toughness Table',
        R.wnf(8, 4)[0] === 2 && R.wnf(5, 4)[0] === 3 && R.wnf(4, 4)[0] === 4 && R.wnf(3, 4)[0] === 5 && R.wnf(2, 4)[0] === 6,
        '2xT->2+, >T->3+, =T->4+, <T->5+, <=T/2->6+'
      );
    }

    if (R.clampA) {
      var stealthRes = R.clampA({ cv: 1, hasStealth: true, ignoresCover: true, hm: 0, wm: 0, sv: 4, ap: 0, inv: 9 }, { kind: 'shoot' }, { k: 3, kw: 'Ignores Cover' }, false, null);
      var normalCvRes = R.clampA({ cv: 1, hasStealth: false, ignoresCover: true, hm: 0, wm: 0, sv: 4, ap: 0, inv: 9 }, { kind: 'shoot' }, { k: 3, kw: 'Ignores Cover' }, false, null);
      check(
        'Dec 2026 Core Errata (24.18 [Ignores Cover] vs 24.33 Stealth)',
        stealthRes.trueCv === 1 && stealthRes.effBS === 4 && normalCvRes.trueCv === 0 && normalCvRes.effBS === 3,
        'Stealth keeps -1 BS Cover against [Ignores Cover], while terrain Cover is stripped'
      );
    }

    /* ---- 4. Dec 2026 Universal Leader Rules (Strategic Commander & Tactical Leader) & Overrun Fight ---- */
    if (R.resolveWarlord11e && R.hasBonusCommandCp11e && R.stratCost11e && R.fightType11e) {
      var mockUnits = [
        { id: 'u1', p: 0, name: 'Belisarius Cawl', kw: 'Monster, Character, Epic Hero', cost: 245, status: 'reserves', models: [{ id: 'm1', w: 10 }] },
        { id: 'u2', p: 0, name: 'Captain', kw: 'Infantry, Character, Captain', cost: 80, status: 'placed', models: [{ id: 'm2', w: 5 }] }
      ];
      var mockArm = [{ f: 'admech', warlordUid: 'u1' }, { f: 'spacemarines' }];
      var aliveBonus = R.hasBonusCommandCp11e(0, mockUnits, mockArm);
      var deadBonus = R.hasBonusCommandCp11e(0, [Object.assign({}, mockUnits[0], { status: 'destroyed', models: [] })], mockArm);

      var tlCtx = { units: [{ id: 'c1', p: 0, name: 'Captain', kw: 'Infantry, Character, Captain', status: 'placed', models: [{ id: 'cm1', x: 5, y: 5, r: 0.63 }] }], arm: [{ f: 'spacemarines', dets: ['Gladius Task Force'] }, { f: 'orcs' }], bt: { round: 1, idx: 0, ph: 2 } };
      var coreDiscounted = R.stratCost11e(0, 'c1', 1, tlCtx, 'rr');
      tlCtx.arm[0].tacticalLeaderRound = 1;
      var secondCoreSameRound = R.stratCost11e(0, 'c1', 1, tlCtx, 'gg');

      check(
        'Dec 2026 Strategic Commander & Tactical Leader Rules',
        aliveBonus === true && deadBonus === false && coreDiscounted === 0 && secondCoreSameRound === 1,
        'Warlord +1 CP active while alive (even in Reserves) and Tactical Leader capped at 1 Core Stratagem/round'
      );

      var overrunCharger = { id: 'oc1', p: 0, name: 'Assault Intercessor Squad', kw: 'Infantry', status: 'placed', chg: true, fought: false, wps: [{ n: 'Chainsword', t: 'm', A: '4', k: 3, S: 5, AP: -1, D: '1' }], models: [{ id: 'om1', x: 10, y: 10, r: 0.63, placed: true }] };
      var nearEnemy = { id: 'oe1', p: 1, name: 'Boyz Mob', kw: 'Infantry', status: 'placed', models: [{ id: 'em1', x: 15.5, y: 10, r: 0.63, placed: true }] };
      var ovCtx = { units: [overrunCharger, nearEnemy], arm: [{ f: 'spacemarines' }, { f: 'orcs' }], bt: { round: 2, idx: 0, ph: 4 } };
      check(
        '11e Overrun Fight Eligibility (12.06)',
        R.fightType11e(overrunCharger, ovCtx) === 'overrun' && R.canUnitFightNow11e(overrunCharger, ovCtx) === true,
        'Unengaged charger within 5" eligible for Overrun Pile-In & Fight'
      );
    }

    /* ---- 5. Secondary Deck (18 Cards + Determined Acquisition) & Space Marines Hydration ---- */
    if (Array.isArray(R.SEC_CARDS_11E)) {
      var hasDetAcq = R.SEC_CARDS_11E.some(function (c) { return /Determined Acquisition/i.test(c.n || ''); });
      check(
        'Chapter Approved 2026–27 Secondary Deck (v1.4)',
        R.SEC_CARDS_11E.length >= 18 && hasDetAcq,
        R.SEC_CARDS_11E.length + ' cards loaded including Determined Acquisition'
      );
    }

    if (WH.smCombined && WH.smCombined.POOL) {
      var poolCnt = (WH.smCombined.POOL.UNITS || []).length;
      var smLoaded = facIds.filter(function (fid) {
        return fid === 'spacemarines' || (WH.smCombined.isChapter && WH.smCombined.isChapter(fid));
      });
      var underHydrated = smLoaded.filter(function (fid) {
        return ((F[fid] && F[fid].units) || []).length < 75;
      });
      check(
        'Space Marines Shared Pool & 12-Chapter Hydration',
        poolCnt >= 75 && underHydrated.length === 0,
        'Shared pool=' + poolCnt + ' units across ' + smLoaded.length + ' Space Marine armies'
      );
    }

    /* ---- 6. Adeptus Mechanicus & Necrons AI Wiring Smoke Checks ---- */
    var admechFac = F.admech;
    var necProfiles = (WH.ai && WH.ai.listProfiles) ? WH.ai.listProfiles('necrons') : [];
    check(
      'Adeptus Mechanicus & Necrons AI / Datasheet Parity',
      !!(admechFac && (admechFac.units || []).length >= 34 && necProfiles.length >= 4),
      'AdMech units=' + ((admechFac && admechFac.units && admechFac.units.length) || 0) + ', Necrons AI profiles=' + necProfiles.length
    );

    /* ---- 7. All-Faction Datasheet, Weapons, Palettes & EPIC Leader Attachment Checks ---- */
    var badStats = [];
    var missingWeapons = [];
    var missingEpic = [];
    var defaultPalettes = [];

    facIds.forEach(function (fid) {
      var fac = F[fid];
      var units = (fac && fac.units) || [];
      if (!units.length) {
        badStats.push(fid + ':0 units');
        return;
      }
      if (Sprites.getPalette) {
        var pal = Sprites.getPalette(fid);
        if (pal && pal.body === '#6f7872' && fid !== 'default') defaultPalettes.push(fid);
      }
      units.forEach(function (u) {
        if (!u || !u.name || !(u.cost > 0) || !(u.n >= 1) || !/T\d+/.test(u.stats || '') || !/W\d+/.test(u.stats || '')) {
          badStats.push(fid + ':' + (u ? u.name : '?'));
        }
        var ws = (fac.weapons && fac.weapons[u.name]) || WP[u.name] || [];
        if (!ws.length) missingWeapons.push(fid + ':' + u.name);
        var abList = (fac.AB && fac.AB[u.name]) || (D.AB && D.AB[u.name]) || [];
        var hasLoneOp = /\bLone Operative\b/i.test(u.kw || '') || abList.some(function (e) {
          return /\bLone Operative\b/i.test(Array.isArray(e) ? (e[0] + ' ' + e[1]) : String(e || ''));
        });
        if (/\bCharacter\b/i.test(u.kw || '') && /\bInfantry\b/i.test(u.kw || '') && !hasLoneOp) {
          var epicTbl = fac.EPIC || {};
          if (!Object.prototype.hasOwnProperty.call(epicTbl, u.name) && !(D.EPIC && Object.prototype.hasOwnProperty.call(D.EPIC, u.name))) {
            missingEpic.push(fid + ':' + u.name);
          }
        }
      });
    });

    check(
      'All Factions: Valid Unit Stats & MFM v1.7 Points',
      badStats.length === 0,
      badStats.length ? ('Invalid: ' + badStats.slice(0, 5).join(', ')) : ('All datasheets across ' + facIds.length + ' factions valid')
    );

    check(
      'All Factions: Weapon Profiles Registered',
      missingWeapons.length === 0,
      missingWeapons.length ? ('No weapons: ' + missingWeapons.slice(0, 5).join(', ')) : 'Every datasheet has >=1 weapon profile'
    );

    check(
      'All Factions: Distinct SVG Color Palettes',
      defaultPalettes.length === 0,
      defaultPalettes.length ? ('Fallback grey palette: ' + defaultPalettes.join(', ')) : ('All ' + facIds.length + ' factions have custom palettes')
    );

    /* ---- 8. All-Faction 500 / 1000 / 2000pt Auto-Builder & Preset Cap Verification ---- */
    if (typeof Roster.buildArmy === 'function') {
      var buildFailures = [];
      var overPoints = [];
      var tiersToCheck = [
        { points: 500, dp: 1, map: 'dow' },
        { points: 1000, dp: 2, map: 'dow' },
        { points: 2000, dp: 3, map: 'dow' }
      ];

      facIds.forEach(function (fid) {
        var fac = F[fid];
        var profiles = (WH.ai && WH.ai.listProfiles) ? WH.ai.listProfiles(fid) : [];
        var pids = profiles.length ? profiles.map(function (p) { return p.id; }) : ['default'];
        pids.forEach(function (pid) {
          tiersToCheck.forEach(function (tCfg) {
            try {
              var built = Roster.buildArmy(fid, pid, tCfg, { variety: false });
              if (!built || !(built.squads && built.squads.length) || !(built.dets && built.dets.length)) {
                buildFailures.push(fid + ':' + pid + '@' + tCfg.points);
                return;
              }
              var pts = Roster.ptsOfSquads ? Roster.ptsOfSquads(fac, built.squads) : 0;
              if (pts <= 0 || pts > tCfg.points) {
                overPoints.push(fid + ':' + pid + '@' + tCfg.points + '(' + pts + 'pt)');
              }
            } catch (err) {
              buildFailures.push(fid + ':' + pid + '(' + (err && err.message ? err.message : 'err') + ')');
            }
          });
        });
      });

      check(
        'All 33 Armies: 500 / 1000 / 2000pt Presets & Auto-Builder Legal',
        buildFailures.length === 0 && overPoints.length === 0,
        buildFailures.length || overPoints.length
          ? ('Failed: ' + buildFailures.concat(overPoints).slice(0, 5).join(', '))
          : ('All AI profiles across ' + facIds.length + ' armies build legally at 500, 1000 & 2000 pts')
      );
    }

    /* ---- 9. 11e Enhancements Engine (25.04), Solo 3-DP Incursion & [Unique] Tag Locks ---- */
    var ENH = WH.enhancements;
    if (ENH) {
      var enhTotal = Object.keys(ENH.ENH_BY_ID || {}).length;
      var detEnhTotal = Object.keys(ENH.ENH_BY_DET || {}).length;
      var epicBlocked = F.ultramarines && F.ultramarines.units
        ? (function () {
            var guil = F.ultramarines.units.find(function (u) { return u.name === 'Roboute Guilliman'; });
            return guil ? ENH.listEligibleEnhancementsForUnit(F.ultramarines, guil, ['Gladius Task Force']).length === 0 : true;
          })()
        : true;
      var capOk = ENH.maxEnhancementsForPoints(500) === 1 &&
        ENH.maxEnhancementsForPoints(1000) === 2 &&
        ENH.maxEnhancementsForPoints(2000) === 4;
      var solo3Ok = ENH.isDetachmentSelectionLegal(['Gladius Task Force'], 1000, 2) === true &&
        ENH.isDetachmentSelectionLegal(['Gladius Task Force', 'Assault Brethren'], 1000, 2) === false;
      var tagLockOk = !!ENH.getDetachmentTagConflict(['Phobos Shadow Force', 'Phobos Shock Force']) &&
        !!ENH.getDetachmentTagConflict(['Ironstorm Spearhead', "Medusa's Wrath"]);
      var exemptOk = ENH.getEnhancement('so_hagiomnifex') && ENH.getEnhancement('so_hagiomnifex').exemptFromCap === true;

      check(
        '11e Enhancements Engine (25.04), Solo 3-DP & [Unique] Tags',
        enhTotal >= 200 && detEnhTotal >= 180 && epicBlocked && capOk && solo3Ok && tagLockOk && exemptOk,
        enhTotal + ' Enhancements across ' + detEnhTotal + ' Detachments; Epic Hero lock, 1/2/4 caps, solo 3-DP & tag locks verified'
      );
    }

    /* ---- 10. Declare Battle Formations, Wound HUD & AI Upfront Reserves ---- */
    check(
      'Declare Battle Formations & Visual Wound Indicators',
      !!(WH.ai && typeof WH.ai.aiDeclareReserves === 'function' && Sprites.resolveModelWounds && Sprites.getWoundMode),
      'Upfront Reserves/Transports step & on-board model Wound HUD active'
    );

    /* ---- 11. 11e Hit/Wound Gates (Unmodified 1/6, Indirect 1-3 Fail, Overwatch 6+) ---- */
    if (R.hitOk && R.wndOk) {
      var mockAtk = { hm: 1, wm: 1, ow: false, indBlind: false, wn: [4, 'S = T'], anti: 0 };
      var mockSpotted = { hm: 0, wm: 0, ow: false, indMode: 'spotted', indBlind: true, indFailMax: 3, wn: [4, 'S = T'], anti: 0 };
      var mockOw = { hm: 1, wm: 0, ow: true, indBlind: false, wn: [4, 'S = T'], anti: 0 };
      var mockWpn = { k: 3 };
      check(
        '11e Hit/Wound Gates (Nat 1/6, Indirect 1-3 Fail, Overwatch 6+)',
        R.hitOk(1, mockAtk, mockWpn) === false &&
        R.hitOk(2, mockAtk, mockWpn) === true &&
        R.hitOk(3, mockSpotted, mockWpn) === false &&
        R.hitOk(4, mockSpotted, mockWpn) === true &&
        R.hitOk(5, mockOw, mockWpn) === false &&
        R.hitOk(6, mockOw, mockWpn) === true &&
        R.wndOk(1, mockAtk) === false &&
        R.wndOk(3, mockAtk) === true,
        'Unmodified 1 fails, Spotted Indirect 1-3 fails, Overwatch requires 6+'
      );
    }

    /* ---- 12. [Precision] Character Kill & Bodyguard Spillover (05.03-05.04, 24.28) ---- */
    if (R.applyDamagePackets11e) {
      var precModels = [
        { id: 'bg1', n: 'Intercessor 1', w: 2, mx: 2, ld: false },
        { id: 'bg2', n: 'Intercessor 2', w: 2, mx: 2, ld: false },
        { id: 'ld1', n: 'Captain', w: 2, mx: 5, ld: true }
      ];
      // Two Damage-3 Precision packets: 1st kills 2W Captain (1 excess dmg lost), 2nd spills onto Intercessor 1 (kills 2W Intercessor, 1 excess dmg lost)
      var precRes = R.applyDamagePackets11e(precModels, [
        { dmg: 3, precision: true },
        { dmg: 3, precision: true }
      ], null);
      check(
        '11e [Precision] Allocation & Bodyguard Spillover (05.04 / 24.28)',
        precRes.destroyed.length === 2 &&
        precRes.destroyed[0].id === 'ld1' &&
        precRes.destroyed[1].id === 'bg1' &&
        precRes.models.length === 1 &&
        precRes.overflowLost === 2,
        'Killing blow excess damage lost; remaining attacks spill onto Bodyguard'
      );
    }

    /* ---- 13. [Blast X] / [Cleave X], Engaged-Target Shooting Block & Super-Heavy Walker ---- */
    if (WH.keywords && R.tgtsB && R.blockers) {
      var blKw = WH.keywords.BL, clKw = WH.keywords.Cleave;
      var blState = { tm: 10, models: [{ b: 0 }] };
      if (blKw && blKw.onAttackMods) blKw.onAttackMods(blState, { tm: 10, kwStr: 'BL 2', w: { kw: 'BL 2' } });
      var clState = { tm: 10, models: [{ b: 0 }] };
      if (clKw && clKw.onAttackMods) clKw.onAttackMods(clState, { tm: 10, c: { kind: 'melee' }, kwStr: 'Cleave 1', w: { kw: 'Cleave 1' } });

      var shooter = { id: 'sh', p: 0, name: 'Intercessor Squad', kw: 'Infantry', status: 'placed', stats: 'M6 T5 Sv3+ W2 Ld6+ OC2', models: [{ id: 'sm1', p: 0, x: 5, y: 5, r: 0.63, placed: true }] };
      var allyMelee = { id: 'am', p: 0, name: 'Assault Intercessor Squad', kw: 'Infantry', status: 'placed', stats: 'M6 T5 Sv3+ W2 Ld6+ OC2', models: [{ id: 'am1', p: 0, x: 15, y: 5, r: 0.63, placed: true }] };
      var engInf = { id: 'ei', p: 1, name: 'Boyz Mob', kw: 'Infantry', status: 'placed', stats: 'M6 T5 Sv5+ W1 Ld7+ OC2', models: [{ id: 'eim1', p: 1, x: 16.2, y: 5, r: 0.63, placed: true }] };
      var engTank = { id: 'et', p: 1, name: 'Battlewagon', kw: 'Vehicle, Transport', status: 'placed', stats: 'M10 T12 Sv3+ W16 Ld7+ OC5', models: [{ id: 'etm1', p: 1, x: 15, y: 6.4, r: 1.5, placed: true }] };
      var shootCtx = { units: [shooter, allyMelee, engInf, engTank], arm: [{ f: 'spacemarines' }, { f: 'orcs' }], terrain: { ruin: [], crater: [], wall: [], obj: [] }, board: { W: 44, H: 60 }, phase: 'Shooting', bt: { round: 2, idx: 0, ph: 1 } };
      var legalRifleTgts = R.tgtsB(shooter, { n: 'Bolt rifle', t: 'r', R: 24, A: '2', k: 3, S: 5, AP: -1, D: '1', kw: '' }, shootCtx).map(function (z) { return z && z.t ? z.t.id : z.id; });
      var legalBlastTgts = R.tgtsB(shooter, { n: 'Frag', t: 'r', R: 24, A: 'D6', k: 3, S: 4, AP: 0, D: '1', kw: 'BL' }, shootCtx).map(function (z) { return z && z.t ? z.t.id : z.id; });

      var bigKnight = { id: 'kn', p: 0, name: 'Knight Paladin', kw: 'Vehicle, Walker, Titanic', status: 'placed', models: [{ id: 'km1', p: 0, x: 10, y: 10, r: 2.55, placed: true }] };
      var mvCtx = { units: [bigKnight, engTank], arm: [{ f: 'imperialknights' }, { f: 'orcs' }], phase: 'Movement', bt: { round: 2, idx: 0, ph: 1 } };
      var knightBlockers = R.blockers(bigKnight, mvCtx);
      var pass13 = blState.models[0].b === 4 &&
        clState.models[0].b === 2 &&
        legalRifleTgts.indexOf('ei') < 0 &&
        legalRifleTgts.indexOf('et') >= 0 &&
        legalBlastTgts.indexOf('et') < 0 &&
        knightBlockers.length === 0;

      check(
        '11e [Blast X] / [Cleave X], Engaged Shooting (17.03) & Super-Heavy Walker (24.35)',
        pass13,
        pass13
          ? 'Blast 2 (+4), Cleave 1 (+2), engaged Infantry protected, Super-heavy Walker walks over non-Titanic Tank'
          : ('bl=' + blState.models[0].b + ', cl=' + clState.models[0].b + ', rifleTgts=[' + legalRifleTgts.join(',') + '], blastTgts=[' + legalBlastTgts.join(',') + '], blockers=' + knightBlockers.length)
      );
    }

    /* ---- 14. Live Enhancement Combat, FNP, Deep Strike & Battle-Shocked OC Hooks ---- */
    if (ENH && R.fnpOf && R.ocOf && R.hasDeepStrike11e && R.calcAtk) {
      var enhBearer = ENH.applyEnhancementToSpawnedUnit({
        id: 'eb1', p: 0, name: 'Shield-Captain', kw: 'Infantry, Character, Officer', stats: 'M6 T6 Sv2+ W6 Ld6+ OC2',
        cost: 180, status: 'placed', models: [{ id: 'ebm1', p: 0, x: 10, y: 10, r: 0.79, placed: true, w: 6, mx: 6 }]
      }, 'ac_hall_armouries');
      var dummyTgt = {
        id: 'dt1', p: 1, name: 'Chaos Terminators', kw: 'Infantry, Terminator', stats: 'M5 T5 Sv2+ W3 Ld6+ OC1',
        status: 'placed', models: [{ id: 'dtm1', p: 1, x: 11.2, y: 10, r: 0.79, placed: true, w: 3, mx: 3 }]
      };
      var wGuardian = { n: 'Guardian Spear', t: 'm', A: '7', k: 2, S: 7, AP: -2, D: '2', kw: '' };
      var enhAtkCtx = { units: [enhBearer, dummyTgt], arm: [{ f: 'custodes', dets: ['Guardians of the Throne'] }, { f: 'chaosspacemarines' }], terrain: { ruin: [], crater: [], wall: [], obj: [] }, board: { W: 44, H: 60 }, phase: 'Fight', bt: { round: 2, idx: 0, ph: 4 } };
      var enhAtk = R.calcAtk({ uid: 'eb1', tid: 'dt1', by: 0, kind: 'melee', w: wGuardian }, enhAtkCtx);

      var ollaniusUnit = { id: 'ig1', p: 0, name: 'Cadian Shock Troops', ldr: 'Cadian Castellan', ldrEnh: 'ig_death_mask', bs: true, kw: 'Infantry, Battleline', stats: 'M6 T3 Sv5+ W1 Ld7+ OC2', status: 'placed', models: [{ id: 'igm1', placed: true }] };
      var dsKnight = { id: 'ik1', p: 0, name: 'Knight Errant', enh: 'ik_mysterious_guardian', kw: 'Vehicle, Walker, Titanic, Character', stats: 'M10 T11 Sv3+ W26 Ld6+ OC10', status: 'reserves', models: [] };

      check(
        'Live Enhancement Tabletop Hooks (Combat, Deep Strike & Battle-Shocked OC)',
        !!(enhAtk && enhAtk.S === 8 && enhAtk.dw === true && (enhAtk.dmgMod || 0) >= 1 &&
           R.ocOf(ollaniusUnit, enhAtkCtx) >= 1 &&
           R.hasDeepStrike11e(dsKnight, enhAtkCtx) === true),
        'Hall of Armouries (+1S/+1D/DW), Death Mask (OC>=1 when shocked) & Mysterious Guardian (Deep Strike) active'
      );
    }

    /* ---- 15. Disembark Hazard Rolls (Aerialist Reactions) & AI Upfront Reserves 50% Cap ---- */
    if (R.resolveHazardRolls11e && WH.ai && WH.ai.aiDeclareReserves) {
      var fixedRng2 = function () { return 0.25; }; // r6 -> ceil(0.25*6)=2 (or floor(0.25*6)+1=2)
      var stdHz = R.resolveHazardRolls11e({ name: 'Intercessor Squad', kw: 'Infantry' }, 4, fixedRng2, { disembark: true, fid: 'spacemarines' });
      var druHz = R.resolveHazardRolls11e({ name: 'Kabalite Warriors', kw: 'Infantry, Kabal, Drukhari' }, 4, fixedRng2, { disembark: true, fid: 'drukhari' });

      var aiFormUnits = [
        { id: '1-a1', p: 1, name: 'Crimson Hunter', kw: 'Vehicle, Aircraft, Fly', cost: 145, status: 'reserves', models: [{}] },
        { id: '1-d1', p: 1, name: 'Warp Spiders', kw: 'Infantry, Jump Pack, Fly, Aspect Warriors', cost: 95, status: 'pending', models: [{}] },
        { id: '1-d2', p: 1, name: 'Swooping Hawks', kw: 'Infantry, Jump Pack, Fly, Aspect Warriors', cost: 85, status: 'pending', models: [{}] },
        { id: '1-g1', p: 1, name: 'Guardian Defenders', kw: 'Infantry, Battleline', cost: 100, status: 'pending', models: [{}] },
        { id: '1-w1', p: 1, name: 'Wraithknight', kw: 'Monster, Titanic, Walker', cost: 420, status: 'pending', models: [{}] }
      ];
      var aiRq = WH.ai.aiDeclareReserves({ p: 1, cfg: { points: 1000, map: 'dow' }, units: aiFormUnits, arm: [{ f: 'spacemarines' }, { f: 'aeldari', dets: ['Aspect Host'] }], board: { W: 44, H: 60 }, terrain: { obj: [], ruin: [], crater: [], wall: [] } }, {});
      var aiResSum = aiFormUnits.reduce(function (s, u) { return s + (aiRq[u.id] ? u.cost : 0); }, 0);

      check(
        'Aerialist Reactions Hazard Roll & AI Upfront Reserves <=50% Cap',
        stdHz.fails === 4 && druHz.fails === 0 && !!aiRq['1-a1'] && aiResSum <= 500,
        'Roll of 2 fails normal Hazard (4/4) but passes Drukhari Aerialist Reactions (0/4); AI Reserves=' + aiResSum + '/500pt'
      );
    }

    var passed = results.filter(function (r) { return r.pass; }).length;
    return {
      ok: passed === results.length,
      passed: passed,
      total: results.length,
      results: results
    };
  }

  WH.tests = {
    run11eSelfTests: run11eSelfTests
  };
  global.run11eSelfTests = run11eSelfTests;
})(typeof globalThis !== 'undefined' ? globalThis : window);
