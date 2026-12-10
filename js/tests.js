// js/tests.js
// Warhammer 40,000 (11th Edition) — Automated Rule, Geometry & All-Faction Smoke Test Runner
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

    /* ---- 1. Core Namespace & Engine Boot ---- */
    var facIds = Object.keys(F);
    check(
      'Core Engine Modules Loaded',
      !!(WH.registerFaction && G.coh && M.boardForPoints && R.calcAtk),
      'factions=' + facIds.length + ', geometry=' + !!G.coh + ', rules=' + !!R.calcAtk
    );

    check(
      'Factions Registered',
      facIds.length >= 8,
      facIds.length + ' factions loaded (' + facIds.slice(0, 8).join(', ') + (facIds.length > 8 ? '…' : '') + ')'
    );

    /* ---- 2. 11e Geometry, Coherency & Board Scaling ---- */
    if (M.boardForPoints) {
      var b500 = M.boardForPoints(500);
      var b1000 = M.boardForPoints(1000);
      var b2000 = M.boardForPoints(2000);
      check(
        '11e Board Tier Dimensions',
        b500 && b1000 && b2000 && b500.W > 0 && b2000.H >= 60,
        '500pt=' + b500.W + '×' + b500.H + ', 1000pt=' + b1000.W + '×' + b1000.H + ', 2000pt=' + b2000.W + '×' + b2000.H
      );
    }

    if (G.coh) {
      var ok5 = [0, 1, 2, 3, 4].map(function (i) { return { x: 10 + i * 1.5, y: 10, r: 0.63 }; });
      var broken5 = ok5.slice(0, 4).concat([{ x: 25, y: 10, r: 0.63 }]);
      var swarmline7 = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { x: 10 + i * 1.8, y: 10, r: 0.63 }; });
      var swarmCluster7 = [
        { x: 10, y: 10, r: 0.63 }, { x: 11.5, y: 10, r: 0.63 }, { x: 13, y: 10, r: 0.63 },
        { x: 10, y: 11.5, r: 0.63 }, { x: 11.5, y: 11.5, r: 0.63 }, { x: 13, y: 11.5, r: 0.63 },
        { x: 11.5, y: 13, r: 0.63 }
      ];
      check(
        'Unit Coherency (2" Link & 7+ Model 2-Link Rule)',
        G.coh(ok5).ok === true &&
        G.coh(broken5).ok === false &&
        G.coh(swarmline7).ok === false &&
        G.coh(swarmCluster7).ok === true,
        '5-man ok/broken & 7-man single-file rejected, 2-rank cluster accepted'
      );
    }

    /* ---- 3. 11e Wound Thresholds & Hit/Wound Modifier Caps ---- */
    if (R.wnf) {
      var w2 = R.wnf(8, 4)[0];
      var w3 = R.wnf(5, 4)[0];
      var w4 = R.wnf(4, 4)[0];
      var w5 = R.wnf(3, 4)[0];
      var w6 = R.wnf(2, 4)[0];
      check(
        '11e Strength vs Toughness Table',
        w2 === 2 && w3 === 3 && w4 === 4 && w5 === 5 && w6 === 6,
        '2xT->2+, >T->3+, =T->4+, <T->5+, <=T/2->6+'
      );
    }

    if (R.hitOk && R.wndOk) {
      var mockAtk = { hm: 1, wm: 1, ow: false, indBlind: false, wn: [4, 'S = T'], anti: 0 };
      var mockBlind = { hm: -1, wm: 0, ow: false, indBlind: true, wn: [4, 'S = T'], anti: 0 };
      var mockOw = { hm: 1, wm: 0, ow: true, indBlind: false, wn: [4, 'S = T'], anti: 0 };
      var mockWpn = { k: 3 };
      check(
        '11e Hit/Wound Gates (Unmodified 1/6, Indirect 1–3 Fail, Overwatch 6+)',
        R.hitOk(1, mockAtk, mockWpn) === false &&
        R.hitOk(2, mockAtk, mockWpn) === true &&
        R.hitOk(3, mockBlind, mockWpn) === false &&
        R.hitOk(4, mockBlind, mockWpn) === true &&
        R.hitOk(5, mockOw, mockWpn) === false &&
        R.hitOk(6, mockOw, mockWpn) === true &&
        R.wndOk(1, mockAtk) === false &&
        R.wndOk(3, mockAtk) === true,
        'Nat 1 fails, Indirect 1-3 fails, Overwatch requires 6'
      );
    }

    /* ---- 4. Secondary Mission Deck (18 Cards) ---- */
    if (Array.isArray(R.SEC_CARDS_11E)) {
      var fixedCnt = R.SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }).length;
      check(
        'Chapter Approved 2026–27 Secondary Deck',
        R.SEC_CARDS_11E.length >= 18 && fixedCnt >= 4,
        R.SEC_CARDS_11E.length + ' Tactical cards (' + fixedCnt + ' Fixed-eligible)'
      );
    }

    /* ---- 5. Space Marines Shared Codex Pool Hydration ---- */
    if (WH.smCombined && WH.smCombined.POOL) {
      var poolCnt = (WH.smCombined.POOL.UNITS || []).length;
      var smLoaded = facIds.filter(function (fid) {
        return fid === 'spacemarines' || (WH.smCombined.isChapter && WH.smCombined.isChapter(fid));
      });
      var underHydrated = smLoaded.filter(function (fid) {
        return ((F[fid] && F[fid].units) || []).length < 75;
      });
      check(
        'Space Marines Shared Pool & Chapter Hydration',
        poolCnt >= 75 && underHydrated.length === 0,
        'Shared pool=' + poolCnt + ' units across ' + smLoaded.length + ' SM armies' +
        (underHydrated.length ? ' (UNDER-HYDRATED: ' + underHydrated.join(', ') + ')' : '')
      );
    }

    /* ---- 6. All-Faction Datasheet, Weapons, Palettes & EPIC Smoke Checks ---- */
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
        if (/\bCharacter\b/i.test(u.kw || '') && /\bInfantry\b/i.test(u.kw || '') && !/\bLone Operative\b/i.test(u.kw || '')) {
          var epicTbl = (fac.EPIC || D.EPIC || {});
          if (!Object.prototype.hasOwnProperty.call(epicTbl, u.name) && !(D.EPIC && Object.prototype.hasOwnProperty.call(D.EPIC, u.name))) {
            missingEpic.push(fid + ':' + u.name);
          }
        }
      });
    });

    check(
      'All Factions: Valid Unit Stats & Points',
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

    /* ---- 7. All-Faction 1000pt Auto-Builder & Preset Verification ---- */
    if (typeof Roster.buildArmy === 'function') {
      var buildFailures = [];
      var overPoints = [];
      var testCfg = { points: 1000, dp: 2, map: 'dow' };

      facIds.forEach(function (fid) {
        var fac = F[fid];
        var profiles = (WH.ai && WH.ai.listProfiles) ? WH.ai.listProfiles(fid) : [];
        var pid = (profiles[0] && profiles[0].id) || 'default';
        try {
          var built = Roster.buildArmy(fid, pid, testCfg, { variety: false });
          if (!built || !(built.squads && built.squads.length) || !(built.dets && built.dets.length)) {
            buildFailures.push(fid);
            return;
          }
          var pts = Roster.ptsOfSquads ? Roster.ptsOfSquads(fac, built.squads) : 0;
          if (pts <= 0 || pts > 1000) overPoints.push(fid + '(' + pts + 'pt)');
        } catch (err) {
          buildFailures.push(fid + '(' + (err && err.message ? err.message : 'err') + ')');
        }
      });

      check(
        'All Factions: 1000pt Auto-Builder & Presets',
        buildFailures.length === 0 && overPoints.length === 0,
        buildFailures.length || overPoints.length
          ? ('Failed: ' + buildFailures.concat(overPoints).slice(0, 5).join(', '))
          : ('Built legal <=1000pt rosters for all ' + facIds.length + ' factions')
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