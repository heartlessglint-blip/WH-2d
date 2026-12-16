// js/ui/prebattle.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);

  function S() { return WH.ui.shared || {}; }
  function roster() { return WH.roster || {}; }

  function unpack(params) {
    return S().unpack ? S().unpack(params) : { state: (params && params.state) || {}, ctx: (params && params.ctx) || {}, actions: (params && params.actions) || {} };
  }

  function tag(p) {
    return S().tag ? S().tag(p) : html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`;
  }

  function badge(p, t, ai) {
    return S().badge ? S().badge(p, t, ai) : html`<div className=${'badge b' + p}>PLAYER ${p ? 'B' : 'A'} ROLLING${t ? ': ' + t : ''}</div>`;
  }

  function hvProps(actions, d, k) {
    return S().hvProps ? S().hvProps(actions, d, k) : (actions && typeof actions.hv === 'function' ? (actions.hv(d, k) || {}) : {});
  }

  function renderHeader(crumbsEl, state, actions) {
    return S().renderHeader ? S().renderHeader(crumbsEl, state, actions) : null;
  }

  function renderGlobalModals(params, includeCard) {
    return S().renderGlobalModals ? S().renderGlobalModals(params, includeCard) : null;
  }

  function canUnitEmbark(u, transport, ctx) {
    if (S().canUnitEmbark) return S().canUnitEmbark(u, transport, ctx);
    return !!(u && transport && /Infantry/.test(u.kw || '') && !/Mounted/.test(u.kw || ''));
  }

  /* ---- Army & Squad Math (Delegates to WH.roster) ---- */

  function maxMult(u) {
    if (roster().maxMult) return roster().maxMult(u);
    return (u && WH.data && WH.data.MAXM && WH.data.MAXM[u.name]) || 1;
  }

  function sqN(u, m) {
    if (roster().sqN) return roster().sqN(u, m);
    var SZ = (WH.data && WH.data.SZ) || {};
    return (u && SZ[u.name] && SZ[u.name][m - 1]) ? SZ[u.name][m - 1][0] : (u ? u.n * m : 0);
  }

  function sqC(u, m) {
    if (roster().sqC) return roster().sqC(u, m);
    var SZ = (WH.data && WH.data.SZ) || {};
    return (u && SZ[u.name] && SZ[u.name][m - 1]) ? SZ[u.name][m - 1][1] : (u ? u.cost * m : 0);
  }

  function dpOf(a) {
    if (roster().dpOfDets) return roster().dpOfDets((a && a.dets) || []);
    var DPC = (WH.data && WH.data.DPC) || {};
    return ((a && a.dets) || []).reduce(function (s, d) { return s + (DPC[d] != null ? DPC[d] : 1); }, 0);
  }

  function ptsOf(arm, p) {
    var F = WH.factions || {};
    var side = arm && arm[p];
    var fac = side && F[side.f];
    if (!fac) return 0;
    if (roster().ptsOfSquads) return roster().ptsOfSquads(fac, side.squads || []);
    return (side.squads || []).reduce(function (s, q) {
      var u = fac.units[q.uIdx];
      return u ? s + sqC(u, q.mult) : s;
    }, 0);
  }

  function isSideDpOk(side, cfg) {
    if (!side || !(side.dets || []).length) return false;
    if (WH.enhancements && WH.enhancements.isDetachmentSelectionLegal) {
      return WH.enhancements.isDetachmentSelectionLegal(side.dets, cfg.points, cfg.dp);
    }
    return dpOf(side) <= cfg.dp;
  }

  function sideEnhIssue(side, cfg) {
    if (!side || !WH.enhancements) return '';
    var F = WH.factions || {}, fac = F[side.f];
    if (!fac) return '';
    var seen = new Set(), capCnt = 0, lim = WH.enhancements.maxEnhancementsForPoints(cfg.points);
    var badMsg = '';
    (side.squads || []).forEach(function (q) {
      if (!q.enh || badMsg) return;
      var u = fac.units[q.uIdx];
      var enh = WH.enhancements.getEnhancement(q.enh);
      if (!enh || !WH.enhancements.canUnitTakeEnhancement(fac, u, enh, side.dets || [])) {
        badMsg = 'invalid Enhancement on ' + (u ? u.name : 'unit');
        return;
      }
      if (seen.has(enh.id)) { badMsg = 'duplicate Enhancement ' + enh.name; return; }
      seen.add(enh.id);
      if (!enh.exemptFromCap) capCnt += 1;
    });
    if (badMsg) return badMsg;
    if (capCnt > lim) return 'over Enhancement cap (' + capCnt + '/' + lim + ')';
    return '';
  }

  function armyOk(arm, cfg, p) {
    var t = ptsOf(arm, p);
    var side = arm && arm[p];
    var secOk = !side || side.secMode !== 'fixed' || (Array.isArray(side.fixedSecs) && side.fixedSecs.length === 2);
    return !!(side && t > 0 && t <= cfg.points && isSideDpOk(side, cfg) && !sideEnhIssue(side, cfg) && secOk);
  }

  function getFactionAIEntries(factionId) {
    if (WH.ai && typeof WH.ai.listProfiles === 'function') {
      return WH.ai.listProfiles(factionId).map(function (entry) { return [entry.id, entry.profile || { label: entry.label }]; });
    }
    var raw = Object.entries((WH.aiProfiles && WH.aiProfiles[factionId]) || {});
    var nonDefault = raw.filter(function (entry) { return entry[0] !== 'default'; });
    return nonDefault.length ? nonDefault : raw;
  }

  function hasRosterBuilder() {
    return typeof roster().buildArmy === 'function';
  }

  function hasRosterPreset(factionId, profileId) {
    return !!(typeof roster().getPreset === 'function' && roster().getPreset(factionId, profileId));
  }

  function autoBuildSide(p, factionId, profileId, cfgObj, actions, opts) {
    if (!hasRosterBuilder() || !actions || typeof actions.upd !== 'function') return null;
    var built = roster().buildArmy(factionId, profileId, cfgObj, opts);
    if (!built) return null;
    actions.upd(p, function (prev) {
      var keepSec = prev && prev.secMode ? { secMode: prev.secMode, fixedSecs: prev.fixedSecs } : {};
      return Object.assign({}, built, keepSec, { autoBuilt: true });
    });
    if (p === 1 && actions.setAiProfile && built.aiProfile) actions.setAiProfile(built.aiProfile);
    return built;
  }

  function clearSide(p, armSide, actions) {
    if (!actions || typeof actions.upd !== 'function') return;
    actions.upd(p, function (x) {
      var cur = x || armSide || {};
      return {
        f: cur.f || '',
        squads: [],
        dets: [],
        att: {},
        plague: cur.plague,
        adaptation: cur.adaptation,
        secMode: cur.secMode || 'tactical',
        fixedSecs: cur.fixedSecs || ['assassination', 'engage_all_fronts'],
        aiProfile: cur.aiProfile,
        autoBuilt: false
      };
    });
  }

  /* ---- Saved Army Lists Manager (localStorage Slots + .json Export / Import) ---- */

  var SAVED_ARMIES_KEY = 'wh40k_11e_saved_armies_v1';

  function loadSavedArmiesStore() {
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVED_ARMIES_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeSavedArmiesStore(list) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SAVED_ARMIES_KEY, JSON.stringify(list || []));
      }
    } catch (_) {}
  }

  function serializeArmyList(side, fac, pts, cfg) {
    var units = (fac && fac.units) || [];
    return {
      format: 'wh40k-11e-army-v1',
      savedAt: new Date().toISOString(),
      pointsTotal: pts,
      pointsLimit: (cfg && cfg.points) || 1000,
      dpLimit: (cfg && cfg.dp) || 2,
      f: fac ? fac.id : (side.f || ''),
      factionName: fac ? fac.name : (side.f || ''),
      dets: Array.isArray(side.dets) ? side.dets.slice() : [],
      squads: (side.squads || []).map(function (q) {
        var uDef = units[q.uIdx];
        return {
          uid: q.uid,
          uIdx: q.uIdx,
          unitName: uDef ? uDef.name : '',
          mult: q.mult || 1,
          loadout: q.loadout || '',
          spec: Object.assign({}, q.spec || {})
        };
      }),
      att: Object.assign({}, side.att || {}),
      plague: side.plague || undefined,
      adaptation: side.adaptation || undefined,
      secMode: side.secMode || 'tactical',
      fixedSecs: Array.isArray(side.fixedSecs) ? side.fixedSecs.slice() : ['assassination', 'engage_all_fronts'],
      aiProfile: side.aiProfile || ''
    };
  }

  function hydrateArmyList(payload) {
    if (!payload || typeof payload !== 'object') return { err: 'Invalid army list data.' };
    var F = WH.factions || {};
    var fid = String(payload.f || payload.faction || '').trim();
    var fac = F[fid];
    if (!fac && payload.factionName) {
      fac = Object.values(F).find(function (fObj) {
        return String(fObj.name || '').toLowerCase() === String(payload.factionName).toLowerCase();
      });
      if (fac) fid = fac.id;
    }
    if (!fac) return { err: 'Faction "' + (payload.factionName || fid || 'unknown') + '" is not loaded.' };

    var units = fac.units || [];
    var uidRemap = {};
    var stamp = Date.now().toString(36).slice(-4);
    var squads = [];
    var skipped = [];

    (payload.squads || []).forEach(function (sq, idx) {
      var uIdx = -1;
      if (sq.unitName) {
        uIdx = units.findIndex(function (u) { return u.name === sq.unitName; });
      }
      if (uIdx < 0 && sq.uIdx != null && units[sq.uIdx]) {
        uIdx = sq.uIdx;
      }
      if (uIdx < 0) {
        skipped.push(sq.unitName || ('Unit #' + (idx + 1)));
        return;
      }
      var uDef = units[uIdx];
      var mm = maxMult(uDef);
      var mult = Math.min(Math.max(+(sq.mult || 1), 1), mm);
      var spec = roster().clampSquadSpec
        ? roster().clampSquadSpec(uDef, mult, sq.spec || {})
        : Object.assign({}, sq.spec || {});
      var newUid = 'imp_' + stamp + '_' + idx + '_';
      if (sq.uid) uidRemap[sq.uid] = newUid;
      squads.push({
        uid: newUid,
        uIdx: uIdx,
        mult: mult,
        loadout: sq.loadout || '',
        spec: spec
      });
    });

    var att = {};
    Object.entries(payload.att || {}).forEach(function (pair) {
      var lk = uidRemap[pair[0]], bk = uidRemap[pair[1]];
      if (lk && bk && lk !== bk) att[lk] = bk;
    });

    var validDets = (payload.dets || []).filter(function (d) {
      return (fac.dets || []).indexOf(d) >= 0;
    });
    if (!validDets.length && Array.isArray(fac.dets) && fac.dets.length) {
      validDets = [fac.dets[0]];
    }

    return {
      army: {
        f: fid,
        squads: squads,
        dets: validDets,
        att: att,
        plague: payload.plague,
        adaptation: payload.adaptation,
        secMode: payload.secMode || 'tactical',
        fixedSecs: Array.isArray(payload.fixedSecs) && payload.fixedSecs.length === 2
          ? payload.fixedSecs.slice()
          : ['assassination', 'engage_all_fronts'],
        aiProfile: payload.aiProfile || '',
        autoBuilt: false
      },
      facName: fac.name,
      skipped: skipped
    };
  }

  function ArmyListStorageBox(props) {
    var React = global.React;
    var useState = React.useState;
    var useRef = React.useRef;

    var _open = useState(false), isOpen = _open[0], setIsOpen = _open[1];
    var _name = useState(''), listName = _name[0], setListName = _name[1];
    var _saved = useState(loadSavedArmiesStore), savedLists = _saved[0], setSavedLists = _saved[1];
    var _status = useState(''), statusMsg = _status[0], setStatusMsg = _status[1];
    var fileRef = useRef(null);

    var p = props.p, side = props.side, fac = props.fac, pts = props.pts, cfg = props.cfg, actions = props.actions;
    var hasSquads = (side.squads || []).length > 0;

    var refreshStore = function () {
      var latest = loadSavedArmiesStore();
      setSavedLists(latest);
      return latest;
    };

    var applyHydrated = function (res, label) {
      if (res.err) {
        setStatusMsg(res.err);
        return;
      }
      if (actions && typeof actions.upd === 'function') {
        actions.upd(p, function () { return res.army; });
        if (p === 1 && actions.setAiProfile && res.army.aiProfile) {
          actions.setAiProfile(res.army.aiProfile);
        }
      }
      var warn = res.skipped && res.skipped.length ? (' (skipped: ' + res.skipped.join(', ') + ')') : '';
      setStatusMsg('Loaded "' + label + '" (' + res.facName + ')' + warn + '.');
    };

    var onSaveSlot = function () {
      if (!hasSquads) return;
      var payload = serializeArmyList(side, fac, pts, cfg);
      var cleanName = (listName || '').trim() || ((fac.name || side.f) + ' ' + pts + 'pts');
      var entry = {
        id: 'lst_' + Date.now() + '_' + Math.floor(Math.random() * 999),
        name: cleanName,
        data: payload
      };
      var latest = loadSavedArmiesStore();
      var filtered = latest.filter(function (x) { return String(x.name || '').toLowerCase() !== cleanName.toLowerCase(); });
      var next = [entry].concat(filtered).slice(0, 40);
      writeSavedArmiesStore(next);
      setSavedLists(next);
      setListName('');
      setStatusMsg('Saved "' + cleanName + '" to browser lists.');
    };

    var onDeleteSlot = function (id, nm) {
      var next = loadSavedArmiesStore().filter(function (x) { return x.id !== id; });
      writeSavedArmiesStore(next);
      setSavedLists(next);
      setStatusMsg('Deleted "' + nm + '".');
    };

    var onExportJson = function () {
      if (!hasSquads) return;
      var payload = serializeArmyList(side, fac, pts, cfg);
      var cleanName = (listName || '').trim() || ((fac.name || side.f) + '-' + pts + 'pts');
      payload.listName = cleanName;
      var slug = cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'army-list';
      var blob = new global.Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      var url = global.URL.createObjectURL(blob);
      var aEl = global.document.createElement('a');
      aEl.href = url;
      aEl.download = slug + '.json';
      global.document.body.appendChild(aEl);
      aEl.click();
      global.document.body.removeChild(aEl);
      setTimeout(function () { global.URL.revokeObjectURL(url); }, 500);
      setStatusMsg('Exported ' + slug + '.json.');
    };

    var onImportFile = function (e) {
      var file = e.target && e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new global.FileReader();
      reader.onload = function (ev) {
        try {
          var parsed = JSON.parse(String(ev.target.result || '{}'));
          var dataObj = parsed && parsed.data && parsed.data.squads ? parsed.data : parsed;
          var label = parsed.listName || parsed.name || file.name.replace(/\.json$/i, '');
          applyHydrated(hydrateArmyList(dataObj), label);
        } catch (_) {
          setStatusMsg('Could not parse JSON file.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    };

    return html`<div className="step" style=${{ marginTop: '6px' }}>
      <div className="row" style=${{ alignItems: 'center', borderBottom: 'none', padding: 0 }}>
        <b className="sans" style=${{ fontSize: '12px' }}>Saved Army Lists (${savedLists.length})</b>
        <div className="btns" style=${{ margin: 0, gap: '4px' }}>
          <button type="button" style=${{ fontSize: '11.5px', padding: '2px 8px' }}
            onClick=${function () { refreshStore(); setIsOpen(function (v) { return !v; }); }}>
            ${isOpen ? 'Hide Lists \u25b4' : 'Save / Load List \u25be'}
          </button>
          <button type="button" disabled=${!hasSquads} style=${{ fontSize: '11.5px', padding: '2px 8px' }}
            title="Download this army list as a .json file"
            onClick=${onExportJson}>
            Export .json
          </button>
          <button type="button" style=${{ fontSize: '11.5px', padding: '2px 8px' }}
            title="Load an army list from a .json file"
            onClick=${function () { if (fileRef.current) fileRef.current.click(); }}>
            Import .json
          </button>
          <input ref=${fileRef} type="file" accept=".json,application/json" style=${{ display: 'none' }} onChange=${onImportFile}/>
        </div>
      </div>

      ${isOpen ? html`<div style=${{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--line)' }}>
        <div style=${{ display: 'flex', gap: '5px', alignItems: 'center', marginBottom: '6px' }}>
          <input type="text"
            placeholder=${(fac.name || 'Army') + ' ' + pts + 'pts list name\u2026'}
            value=${listName}
            style=${{ flex: 1, padding: '3px 7px', fontSize: '12px' }}
            onChange=${function (e) { setListName(e.target.value); }}
            onKeyDown=${function (e) { if (e.key === 'Enter' && hasSquads) { e.preventDefault(); onSaveSlot(); } }}/>
          <button type="button" className=${hasSquads ? 'go' : ''} disabled=${!hasSquads}
            style=${{ fontSize: '12px', padding: '3px 9px', whiteSpace: 'nowrap' }}
            onClick=${onSaveSlot}>
            Save Current (${pts} pts)
          </button>
        </div>

        ${savedLists.length
          ? html`<div style=${{ maxHeight: '175px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '3px' }}>
              ${savedLists.map(function (entry) {
                var d = entry.data || {};
                var sqCnt = Array.isArray(d.squads) ? d.squads.length : 0;
                return html`<div key=${entry.id} className="row" style=${{ fontSize: '12px', padding: '3px 4px' }}>
                  <span style=${{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    <b>${entry.name}</b>
                    <small className="mute"> · ${d.factionName || d.f} · ${d.pointsTotal || 0} pts · ${sqCnt} unit${sqCnt === 1 ? '' : 's'}</small>
                  </span>
                  <span className="btns" style=${{ margin: 0, gap: '3px', flexShrink: 0 }}>
                    <button type="button" className="go" style=${{ fontSize: '11px', padding: '1px 7px' }}
                      onClick=${function () { applyHydrated(hydrateArmyList(d), entry.name); }}>
                      Load
                    </button>
                    <button type="button" style=${{ fontSize: '11px', padding: '1px 6px' }}
                      title="Delete saved list"
                      onClick=${function () { onDeleteSlot(entry.id, entry.name); }}>
                      ✕
                    </button>
                  </span>
                </div>`;
              })}
            </div>`
          : html`<small className="mute">No saved lists in browser yet. Build an army and click Save Current, or Import a .json file.</small>`}
      </div>` : null}

      ${statusMsg ? html`<small className="ok" style=${{ display: 'block', marginTop: '4px' }}>${statusMsg}</small>` : null}
    </div>`;
  }

  /* ---- Super-Faction Alliance Grouping & Accordion Picker (Chaos / Imperium [with Space Marines Sub-Accordion] / Xenos) ---- */

  var FACTION_ALLIANCES = [
    { id: 'chaos',    label: 'Chaos',    accent: '#a63232' },
    { id: 'imperium', label: 'Imperium', accent: '#2b62c9' },
    { id: 'xenos',    label: 'Xenos',    accent: '#2b8a5a' }
  ];

  var SM_CHAPTER_ID_RE = /^(spacemarines|space_marines|astartes|ultramarines|whitescars|white_scars|imperialfists|imperial_fists|ironhands|iron_hands|salamanders|ravenguard|raven_guard|bloodangels|blood_angels|darkangels|dark_angels|spacewolves|space_wolves|blacktemplars|black_templars|deathwatch)$/i;

  var SM_CHAPTER_ACCENTS = {
    spacemarines:  '#2a5699',
    ultramarines:  '#2a5699',
    whitescars:    '#c42b2b',
    imperialfists: '#d99e26',
    ironhands:     '#7c8794',
    salamanders:   '#2f7a3e',
    ravenguard:    '#4b515c',
    bloodangels:   '#a82224',
    darkangels:    '#234a34',
    spacewolves:   '#6c8396',
    blacktemplars: '#26282e',
    deathwatch:    '#8a96a3'
  };

  var CHAOS_ID_RE = /^(deathguard|worldeaters|chaosknights|csm|chaosspacemarines|chaos_space_marines|thousandsons|thousand_sons|emperorschildren|emperors_children|chaosdaemons|chaos_daemons|daemons)$/i;
  var IMPERIUM_ID_RE = /^(ig|astramilitarum|astra_militarum|custodes|adeptuscustodes|greyknights|grey_knights|imperialknights|imperial_knights|sororitas|adeptasororitas|adepta_sororitas|sisters|spacemarines|space_marines|astartes|ultramarines|whitescars|white_scars|imperialfists|imperial_fists|ironhands|iron_hands|salamanders|ravenguard|raven_guard|bloodangels|blood_angels|darkangels|dark_angels|spacewolves|space_wolves|blacktemplars|black_templars|deathwatch|admech|adeptusmechanicus|adeptus_mechanicus|imperialagents|imperial_agents|agents)$/i;
  var XENOS_ID_RE = /^(orcs|orks|tau|drukhari|tyranids|votann|leaguesofvotann|necrons|aeldari|eldar|harlequins|gsc|genestealercults|genestealer_cults)$/i;

  function isSpaceMarineFaction(fObj) {
    if (!fObj) return false;
    var id = String(fObj.id || '').trim();
    if (/^grey_?knights$/i.test(id)) return false;
    if (SM_CHAPTER_ID_RE.test(id)) return true;
    if (WH.smCombined && typeof WH.smCombined.isChapter === 'function' && WH.smCombined.isChapter(id)) {
      return true;
    }
    var sub = String(fObj.subAlliance || fObj.parentFaction || '').trim().toLowerCase();
    return sub === 'spacemarines' || sub === 'adeptus_astartes' || sub === 'astartes';
  }

  function classifyFactionAlliance(fObj) {
    if (!fObj) return 'xenos';
    var explicit = String(fObj.alliance || fObj.superFaction || '').trim().toLowerCase();
    if (explicit === 'chaos' || explicit === 'imperium' || explicit === 'xenos') return explicit;
    if (isSpaceMarineFaction(fObj)) return 'imperium';

    var id = String(fObj.id || '').trim();
    var nm = String(fObj.name || '').trim();
    if (CHAOS_ID_RE.test(id) || /\b(Chaos|Death Guard|World Eaters|Thousand Sons|Emperor\u2019s Children|Emperor's Children|Daemon)/i.test(nm)) {
      return 'chaos';
    }
    if (IMPERIUM_ID_RE.test(id) || /\b(Imperium|Imperial|Astra Militarum|Adeptus|Adepta|Custodes|Grey Knights|Sororitas|Sisters of Battle|Space Marines|Ultramarines|White Scars|Imperial Fists|Iron Hands|Salamanders|Raven Guard|Blood Angels|Dark Angels|Space Wolves|Black Templars|Deathwatch|Mechanicus)\b/i.test(nm)) {
      return 'imperium';
    }
    if (XENOS_ID_RE.test(id) || /\b(Ork|Orc|T'au|T\u2019au|Tau|Drukhari|Tyranid|Votann|Necron|Aeldari|Eldar|Genestealer|Harlequin)/i.test(nm)) {
      return 'xenos';
    }
    var units = Array.isArray(fObj.units) ? fObj.units : [];
    for (var i = 0; i < Math.min(units.length, 5); i++) {
      var kw = (units[i] && units[i].kw) || '';
      if (/\bChaos\b/i.test(kw)) return 'chaos';
      if (/\bImperium\b/i.test(kw)) return 'imperium';
    }
    return 'xenos';
  }

  function sortSpaceMarineFactions(list) {
    return (list || []).slice().sort(function (a, b) {
      var aGeneric = /^space_?marines$/i.test(String(a.id || '')) ? 0 : 1;
      var bGeneric = /^space_?marines$/i.test(String(b.id || '')) ? 0 : 1;
      if (aGeneric !== bGeneric) return aGeneric - bGeneric;
      return String(a.name || a.id).localeCompare(String(b.name || b.id));
    });
  }

  function groupFactionsByAlliance(factionList) {
    var buckets = { chaos: [], imperium: [], xenos: [] };
    (factionList || []).forEach(function (fObj) {
      var aid = classifyFactionAlliance(fObj);
      (buckets[aid] = buckets[aid] || []).push(fObj);
    });
    return FACTION_ALLIANCES.map(function (al) {
      var items = (buckets[al.id] || []).slice().sort(function (a, b) {
        return String(a.name || a.id).localeCompare(String(b.name || b.id));
      });
      if (al.id !== 'imperium') {
        return { id: al.id, label: al.label, accent: al.accent, items: items, directItems: items, smItems: [] };
      }
      var directItems = items.filter(function (fObj) { return !isSpaceMarineFaction(fObj); });
      var smItems = sortSpaceMarineFactions(items.filter(isSpaceMarineFaction));
      return { id: al.id, label: al.label, accent: al.accent, items: items, directItems: directItems, smItems: smItems };
    });
  }

  function renderFactionButton(fObj, effF, onSelect, accentColor) {
    var isCur = fObj.id === effF;
    var uCnt = Array.isArray(fObj.units) ? fObj.units.length : 0;
    var isGenericSm = /^space_?marines$/i.test(String(fObj.id || ''));
    var btnStyle = {
      margin: 0,
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center'
    };
    if (accentColor && !isCur) {
      btnStyle.borderLeft = '3px solid ' + accentColor;
    }
    return html`<button
      key=${fObj.id}
      type="button"
      className=${'u' + (isCur ? ' go' : '')}
      style=${btnStyle}
      onClick=${function () { if (onSelect) onSelect(fObj.id); }}>
      <span>
        ${isCur ? '\u2714 ' : ''}${fObj.name}
        ${isGenericSm ? html` <small className=${isCur ? '' : 'mute'}>(Codex)</small>` : null}
      </span>
      <small className=${isCur ? '' : 'mute'}>${uCnt} unit${uCnt === 1 ? '' : 's'}</small>
    </button>`;
  }

  function FactionPicker(props) {
    var useState = global.React.useState;
    var _open = useState(null), openGroup = _open[0], setOpenGroup = _open[1];
    var _openSm = useState(false), openSm = _openSm[0], setOpenSm = _openSm[1];

    var effF = props.effF;
    var fac = props.fac || {};
    var factionList = props.factionList || [];
    var onSelect = props.onSelect;

    if (!factionList.length) {
      return html`<div className="step" style=${{ marginTop: '4px' }}>
        <small className="mute">No factions loaded — check index.html &amp; Console</small>
      </div>`;
    }

    var groups = groupFactionsByAlliance(factionList);
    var activeAllianceId = classifyFactionAlliance(fac);
    var activeIsSm = isSpaceMarineFaction(fac);
    var activeAllianceObj = FACTION_ALLIANCES.find(function (a) { return a.id === activeAllianceId; }) || FACTION_ALLIANCES[0];

    var toggleGroup = function (gid) {
      setOpenGroup(function (prev) { return prev === gid ? null : gid; });
    };

    var toggleSmGroup = function () {
      setOpenSm(function (prev) { return !prev; });
    };

    var crumbLabel = activeIsSm && !/^space_?marines$/i.test(String(fac.id || ''))
      ? (activeAllianceObj.label + ' \u00b7 Space Marines')
      : activeAllianceObj.label;

    return html`<div style=${{ marginBottom: '8px' }}>
      <div className="row" style=${{ alignItems: 'center', marginBottom: '4px' }}>
        <span className="sans" style=${{ fontSize: '12px', fontWeight: 700 }}>Faction</span>
        <span className="chip" style=${{
          padding: '1px 8px',
          fontWeight: 700,
          fontSize: '12px',
          borderLeft: '3px solid ' + (activeIsSm ? (SM_CHAPTER_ACCENTS[String(fac.id || '').toLowerCase()] || '#c9a03b') : activeAllianceObj.accent)
        }}>
          ${fac.name || effF} <small className="mute" style=${{ fontWeight: 400 }}>(${crumbLabel})</small>
        </span>
      </div>

      <div style=${{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        ${groups.map(function (grp) {
          var isOpen = openGroup === grp.id;
          var hasSelected = grp.items.some(function (fObj) { return fObj.id === effF; });
          var isEmpty = !grp.items.length;
          var smItems = grp.smItems || [];
          var directItems = grp.directItems || grp.items;
          var smHasSelected = smItems.some(function (fObj) { return fObj.id === effF; });

          return html`<div key=${grp.id} style=${{
            border: '1px solid var(--line)',
            borderLeft: '3px solid ' + grp.accent,
            borderRadius: '4px',
            overflow: 'hidden'
          }}>
            <button
              type="button"
              disabled=${isEmpty}
              aria-expanded=${isOpen}
              onClick=${function () { toggleGroup(grp.id); }}
              style=${{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 9px',
                border: 'none',
                borderRadius: 0,
                textAlign: 'left',
                fontWeight: 700,
                background: isOpen ? 'rgba(128,128,128,0.14)' : 'transparent',
                cursor: isEmpty ? 'default' : 'pointer'
              }}>
              <span>
                ${isOpen ? '\u25be' : '\u25b8'} ${grp.label}
                <small className="mute" style=${{ fontWeight: 400 }}> (${grp.items.length})</small>
              </span>
              ${hasSelected && !isOpen
                ? html`<small className="ok" style=${{ fontWeight: 700 }}>\u2714 ${fac.name}</small>`
                : (isEmpty ? html`<small className="mute">None loaded</small>` : null)}
            </button>

            ${isOpen ? html`<div style=${{
              padding: '5px 7px 6px',
              borderTop: '1px solid var(--line)',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}>
              ${smItems.length > 0 ? html`<div style=${{
                border: '1px solid var(--line)',
                borderLeft: '3px solid #c9a03b',
                borderRadius: '4px',
                overflow: 'hidden',
                marginBottom: directItems.length ? '2px' : 0
              }}>
                <button
                  type="button"
                  aria-expanded=${openSm}
                  onClick=${toggleSmGroup}
                  style=${{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    border: 'none',
                    borderRadius: 0,
                    textAlign: 'left',
                    fontWeight: 700,
                    background: openSm ? 'rgba(201,160,59,0.14)' : 'rgba(128,128,128,0.07)',
                    cursor: 'pointer'
                  }}>
                  <span>
                    ${openSm ? '\u25be' : '\u25b8'} Space Marines <small className="mute" style=${{ fontWeight: 400 }}>\u2014 Adeptus Astartes (${smItems.length})</small>
                  </span>
                  ${smHasSelected && !openSm
                    ? html`<small className="ok" style=${{ fontWeight: 700 }}>\u2714 ${fac.name}</small>`
                    : null}
                </button>

                ${openSm ? (function () {
                  var poolMap = (WH.smCombined && WH.smCombined.POOL && WH.smCombined.POOL.UNIT_MAP) || {};
                  var expectedPools = [
                    ['Captain', 'js/factions/sm/characters.js'],
                    ['Intercessor Squad', 'js/factions/sm/infantry.js'],
                    ['Terminator Squad', 'js/factions/sm/elite.js'],
                    ['Outrider Squad', 'js/factions/sm/mounted_jump.js'],
                    ['Redemptor Dreadnought', 'js/factions/sm/walkers.js'],
                    ['Impulsor', 'js/factions/sm/tanks_transports.js'],
                    ['Stormraven Gunship', 'js/factions/sm/aircraft_fortifications.js']
                  ];
                  var missingPools = WH.smCombined
                    ? expectedPools.filter(function (pair) { return !poolMap[pair[0]]; }).map(function (pair) { return pair[1]; })
                    : [];
                  return html`<div style=${{
                    padding: '5px 6px 6px 10px',
                    borderTop: '1px solid var(--line)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '3px'
                  }}>
                    ${missingPools.length ? html`<div className="step" style=${{ borderLeft: '3px solid var(--bad)', margin: '0 0 4px', padding: '5px 8px' }}>
                      <b className="bad">Missing Shared Space Marine Pool Scripts (${missingPools.length}/7):</b><br/>
                      <small>Add these <code>&lt;script&gt;</code> tags to <code>index.html</code> right after <code>sm_core.js</code>:<br/>
                      <code>${missingPools.join(', ')}</code></small>
                    </div>` : null}
                    ${smItems.map(function (fObj) {
                      var chAccent = SM_CHAPTER_ACCENTS[String(fObj.id || '').toLowerCase()] || '#2a5699';
                      return renderFactionButton(fObj, effF, onSelect, chAccent);
                    })}
                  </div>`;
                })() : null}
              </div>` : null}

              ${directItems.map(function (fObj) {
                return renderFactionButton(fObj, effF, onSelect, null);
              })}
            </div>` : null}
          </div>`;
        })}
      </div>
    </div>`;
  }

  /* ---- Automatic Datasheet Categorization ---- */

  var UNIT_CATEGORIES = [
    { id: 'characters',     label: 'Characters' },
    { id: 'infantry',       label: 'Infantry' },
    { id: 'elites',         label: 'Elites' },
    { id: 'mounted',        label: 'Mounted & Beasts' },
    { id: 'transports',     label: 'Transports' },
    { id: 'walkers',        label: 'Walkers & Monsters' },
    { id: 'tanks',          label: 'Tanks & Vehicles' },
    { id: 'artillery',      label: 'Artillery' },
    { id: 'flyers',         label: 'Flyers' },
    { id: 'fortifications', label: 'Fortifications' }
  ];

  var CORE_CHAFF_RE = /^(Gretchin|Death Guard Cultists|Cultist Mob|Traitor Guardsmen Squad|Fellgor Beastmen|Jakhals|Goremongers|Tzaangors|Poxwalkers|Nurglings|Prosecutors|Witchseekers|Vigilators|Scout Squad|Ratlings|Fenrisian Wolves|Canoptek Scarab Swarms|Ripper Swarms|Neurogaunts|Kroot Hounds|Rangers|Mandrakes)$/;

  function isArtilleryDatasheet(u, fac) {
    if (!u) return false;
    var kw = u.kw || '', nm = u.name || '';
    if (/\bArtillery\b/i.test(kw)) return true;
    if (fac && fac.aiRole && fac.aiRole[nm] === 'artillery') return true;
    if (fac && fac.roles && Array.isArray(fac.roles.artillery) && fac.roles.artillery.indexOf(nm) >= 0) return true;
    var D = WH.data || {};
    if (D.ROLE_ARTILLERY_11E && D.ROLE_ARTILLERY_11E.has && D.ROLE_ARTILLERY_11E.has(nm)) return true;
    var ws = (WH.weapons && WH.weapons[nm]) || [];
    var ranged = ws.filter(function (w) { return w.t === 'r'; });
    return ranged.length > 0 &&
      ranged.some(function (w) { return /\b(IND|Indirect)\b/i.test(w.kw || ''); }) &&
      !/\b(Character|Transport|Aircraft|Hover|Walker|Monster|Titanic|Battleline)\b/i.test(kw);
  }

  function classifyUnit(u, fac) {
    if (!u) return 'infantry';
    var kw = u.kw || '', st = u.stats || '', nm = u.name || '';
    if (/\bCharacter\b/i.test(kw)) return 'characters';
    if (/\bFortification\b/i.test(kw) || /\bM(-|0)\b/.test(st)) return 'fortifications';
    if (/\b(Aircraft|Hover)\b/i.test(kw)) return 'flyers';
    if (isArtilleryDatasheet(u, fac)) return 'artillery';
    if (/^Crisis\b/i.test(nm) || (/\bBattlesuit\b/i.test(kw) && (u.n || 1) >= 3)) return 'elites';
    if (nm === 'Tyrannocyte') return 'transports';
    if (/\b(Walker|Monster)\b/i.test(kw)) return 'walkers';
    if (/\bTransport\b/i.test(kw) && !/\bTitanic\b/i.test(kw)) return 'transports';
    if (/\bVehicle\b/i.test(kw)) return 'tanks';
    if (/\b(Mounted|Beast|Cavalry)\b/i.test(kw)) return 'mounted';
    if (/\b(Battleline|Swarm)\b/i.test(kw) || CORE_CHAFF_RE.test(nm) || ((u.n || 1) >= 10 && (u.cost / u.n) <= 7)) {
      return 'infantry';
    }
    return 'elites';
  }

  function unitSubSortRank(entry, catId) {
    var kw = (entry.u && entry.u.kw) || '';
    if (catId === 'characters') return /\bEpic Hero\b/i.test(kw) ? 0 : (/\bOfficer\b/i.test(kw) ? 1 : 2);
    if (catId === 'infantry') return /\bBattleline\b/i.test(kw) ? 0 : 1;
    if (catId === 'transports') return (entry.u.cost || 0) <= 130 ? 0 : 1;
    return 0;
  }

  var _catGroupCache = {};

  function groupUnitsByCategory(fac) {
    var cacheId = fac && fac.id;
    var units = (fac && fac.units) || [];
    if (cacheId && _catGroupCache[cacheId] && _catGroupCache[cacheId].len === units.length) {
      return _catGroupCache[cacheId].groups;
    }
    var buckets = {};
    UNIT_CATEGORIES.forEach(function (c) { buckets[c.id] = []; });

    units.forEach(function (u, i) {
      var cid = classifyUnit(u, fac);
      (buckets[cid] = buckets[cid] || []).push({ u: u, i: i, catId: cid });
    });

    var groupedOut = UNIT_CATEGORIES
      .map(function (c) {
        var items = (buckets[c.id] || []).slice().sort(function (a, b) {
          var ra = unitSubSortRank(a, c.id), rb = unitSubSortRank(b, c.id);
          return ra !== rb ? ra - rb : a.i - b.i;
        });
        return { id: c.id, label: c.label, items: items };
      })
      .filter(function (g) { return g.items.length > 0; });
    if (cacheId && units.length) _catGroupCache[cacheId] = { len: units.length, groups: groupedOut };
    return groupedOut;
  }

  function DatasheetCatalog(props) {
    var useState = global.React.useState;
    var _cat = useState('all'), activeCat = _cat[0], setActiveCat = _cat[1];
    var _q = useState(''), query = _q[0], setQuery = _q[1];

    var p = props.p, fac = props.fac, side = props.side, actions = props.actions;
    var D = WH.data || {}, SZ = D.SZ || {}, CAP = D.CAP || {};
    var facRules = roster().getFactionRules ? roster().getFactionRules(fac.id) : {};
    var blGrants = facRules.battlelineGrants || [];

    var groups = groupUnitsByCategory(fac);
    var effCat = groups.some(function (g) { return g.id === activeCat; }) ? activeCat : 'all';
    var qTrim = (query || '').trim().toLowerCase();

    var visibleGroups = groups
      .filter(function (g) { return effCat === 'all' || g.id === effCat; })
      .map(function (g) {
        if (!qTrim) return g;
        return {
          id: g.id,
          label: g.label,
          items: g.items.filter(function (entry) {
            return (entry.u.name || '').toLowerCase().indexOf(qTrim) >= 0 ||
              (entry.u.kw || '').toLowerCase().indexOf(qTrim) >= 0;
          })
        };
      })
      .filter(function (g) { return g.items.length > 0; });

    var totalUnits = (fac.units || []).length;

    return html`<div>
      <div className="btns" style=${{ marginBottom: '6px', alignItems: 'center', gap: '4px' }}>
        <button className=${effCat === 'all' ? 'go' : ''} style=${{ fontSize: '12px', padding: '2px 7px' }}
          onClick=${function () { setActiveCat('all'); }}>
          All (${totalUnits})
        </button>
        ${groups.map(function (g) {
          return html`<button key=${g.id} className=${effCat === g.id ? 'go' : ''}
            style=${{ fontSize: '12px', padding: '2px 7px' }}
            onClick=${function () { setActiveCat(effCat === g.id ? 'all' : g.id); }}>
            ${g.label} (${g.items.length})
          </button>`;
        })}
        <input type="search" placeholder="Filter units\u2026" value=${query}
          style=${{ marginLeft: 'auto', maxWidth: '150px', padding: '2px 6px', fontSize: '12px' }}
          onChange=${function (e) { setQuery(e.target.value); }}/>
      </div>

      ${visibleGroups.length
        ? visibleGroups.map(function (g) {
            return html`<div key=${g.id} style=${{ marginBottom: '10px' }}>
              <div className="sans" style=${{
                fontWeight: 700, fontSize: '12px', textTransform: 'uppercase',
                letterSpacing: '0.04em', borderBottom: '1px solid rgba(128, 128, 128, 0.3)',
                padding: '4px 0 2px', marginBottom: '4px', opacity: 0.9
              }}>
                ${g.label}:
              </div>
              ${g.items.map(function (entry) {
                var u = entry.u, i = entry.i, kw = u.kw || '';
                var isEpic = /\bEpic Hero\b/i.test(kw);
                var isBattleline = /\bBattleline\b/i.test(kw) || blGrants.some(function (bg) {
                  return (side.dets || []).indexOf(bg.det) >= 0 &&
                    (bg.match instanceof RegExp ? bg.match.test(u.name || '') : u.name === bg.match);
                });
                var capVal = CAP[u.name] || 0;
                var hasEpic = isEpic && (side.squads || []).some(function (sq) { return sq.uIdx === i; });
                var addedCnt = (side.squads || []).filter(function (sq) { return sq.uIdx === i; }).length;
                var multNote = SZ[u.name] && SZ[u.name].length > 1
                  ? ', or ' + SZ[u.name].slice(1).map(function (tier) { return tier[0] + ' models (' + tier[1] + ' pts)'; }).join(' / ')
                  : (maxMult(u) > 1 ? ', up to ' + maxMult(u) + 'x' : '');
                var roleTags = []
                  .concat(isEpic ? ['Named Epic Hero'] : [])
                  .concat(isBattleline ? ['Battleline'] : [])
                  .concat(capVal ? ['carries ' + capVal] : []);
                var tagSuffix = roleTags.length ? ' \u00b7 ' + roleTags.join(' \u00b7 ') : '';

                return html`<div className="row" key=${i} style=${{ paddingLeft: '6px' }}
                  ...${hvProps(actions, { t: 'def', f: fac.id, i: i, p: p })}>
                  <span>
                    ${u.name}
                    ${addedCnt > 0 ? html` <span className="chip y" style=${{ padding: '0 5px', fontSize: '11px' }}>\u00d7${addedCnt}</span>` : null}
                    <small className="mute"> ${u.n} model${u.n > 1 ? 's' : ''}, ${u.cost} pts${multNote}${tagSuffix}</small>
                  </span>
                  <span>
                    <button disabled=${hasEpic} onClick=${function () { if (actions.addSq) actions.addSq(p, i); }}>+ Add</button>
                    ${isEpic ? html`<small className="mute"> (max 1)</small>` : null}
                  </span>
                </div>`;
              })}
            </div>`;
          })
        : html`<p className="mute">No datasheets match "${query}".</p>`}
    </div>`;
  }

  function renderGroupedSquads(p, arm, fac, actions) {
    var squads = (arm[p] && arm[p].squads) || [];
    if (!squads.length) return html`<p className="mute">No squads yet. Use + Add above.</p>`;
    var units = (fac && fac.units) || [];
    var buckets = {};
    UNIT_CATEGORIES.forEach(function (c) { buckets[c.id] = []; });

    squads.forEach(function (q) {
      var cid = classifyUnit(units[q.uIdx], fac);
      (buckets[cid] = buckets[cid] || []).push(q);
    });

    return UNIT_CATEGORIES
      .filter(function (c) { return (buckets[c.id] || []).length > 0; })
      .map(function (c) {
        return html`<div key=${'sqg-' + c.id} style=${{ marginBottom: '8px' }}>
          <div className="sans mute" style=${{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '4px 0 3px' }}>
            ${c.label} (${buckets[c.id].length})
          </div>
          ${buckets[c.id].map(function (q) {
            return html`<${SquadCard} key=${q.uid} p=${p} q=${q} arm=${arm} actions=${actions} />`;
          })}
        </div>`;
      });
  }

  /* ---- 1. Setup Screen (leadUI, sqCard, setupP, renderSetup) ---- */

  function leadUI(p, arm, actions) {
    var F = WH.factions || {}, EPIC = (WH.data && WH.data.EPIC) || {}, SZ = (WH.data && WH.data.SZ) || {};
    var a = arm[p], fac = a && F[a.f];
    if (!fac) return null;

    var U = fac.units || [];
    var cp = (a.squads || []).map(function (q) {
      var ks = a.squads.filter(function (z) { return z.uIdx === q.uIdx; });
      return { key: q.uid, u: U[q.uIdx], k: ks.indexOf(q), c: ks.length, q: q };
    }).filter(function (x) { return !!x.u; });

    var nm = function (x) {
      var szSuffix = SZ[x.u.name] ? ' (' + sqN(x.u, x.q.mult) + ' models)' : (x.q.mult > 1 ? ' \u00d7' + x.q.mult : '');
      return x.u.name + (x.c > 1 ? ' #' + (x.k + 1) : '') + szSuffix;
    };
    var att = a.att || {};
    var allowedFor = function (ldrU, ldrSq) {
      if (roster().getAllowedBodyguardNames) return roster().getAllowedBodyguardNames(fac, ldrU, ldrSq);
      if (Object.prototype.hasOwnProperty.call(EPIC, ldrU.name)) return Array.isArray(EPIC[ldrU.name]) ? EPIC[ldrU.name] : [];
      if (/Infantry/i.test(ldrU.kw || '') && !/Epic Hero/i.test(ldrU.kw || '')) {
        return U.filter(function (u) { return /Infantry/i.test(u.kw || '') && !/Character/i.test(u.kw || ''); }).map(function (u) { return u.name; });
      }
      return [];
    };

    var ls = cp.filter(function (x) {
      return Object.prototype.hasOwnProperty.call(EPIC, x.u.name) ||
        (/Character/.test(x.u.kw) && /Infantry/.test(x.u.kw) && !/Epic Hero/.test(x.u.kw));
    });

    if (!ls.length) {
      return html`<div>
        <h3>Leader attachments</h3>
        <p className="mute">Add a Character with the Infantry keyword (Warboss, Weirdboy, Cadian Castellan, Shield-Captain, Blade Champion) to attach it to an Infantry unit. Characters with datasheet restrictions can only lead their listed bodyguard units.</p>
      </div>`;
    }

    var attachedVals = Object.values(att).filter(Boolean);
    return html`<div>
      <h3>Leader attachments</h3>
      ${ls.map(function (l) {
        var allowed = allowedFor(l.u, l.q);
        if (!allowed.length) return html`<div key=${l.key}>${nm(l)}: (cannot attach to a unit)</div>`;
        var validBodyguards = cp.filter(function (b) {
          return b.key !== l.key && allowed.indexOf(b.u.name) >= 0 && (att[l.key] === b.key || attachedVals.indexOf(b.key) < 0);
        });
        return html`<label key=${l.key}>
          ${nm(l)} leads
          <select value=${att[l.key] || ''} onChange=${function (e) {
            var val = e.target.value;
            if (actions.upd) {
              actions.upd(p, function (x) {
                var nextAtt = Object.assign({}, x.att || {});
                if (val) nextAtt[l.key] = val;
                else delete nextAtt[l.key];
                return Object.assign({}, x, { att: nextAtt, autoBuilt: false });
              });
            }
          }}>
            <option value="">(no unit)</option>
            ${validBodyguards.map(function (b) { return html`<option key=${b.key} value=${b.key}>${nm(b)}</option>`; })}
          </select>
        </label>`;
      })}
    </div>`;
  }

  function parseWeaponProfile(x) {
    var PW = WH.PW || function (s) { return typeof s === 'object' ? s : { n: String(s || '') }; };
    var w = typeof x === 'string' ? PW(x) : (x || {});
    var R = WH.rules || {};
    var kwRaw = String(w.kw || '').trim();
    var isTor = /Torrent|\bTOR\b/i.test(kwRaw);
    var skillTxt = isTor
      ? 'Auto'
      : ((w.k != null && !isNaN(w.k) && w.k > 0) ? (w.k + '+') : '\u2014');
    var apNum = w.AP != null && w.AP !== '' ? +w.AP : 0;
    var apTxt = apNum === 0 ? '0' : (apNum > 0 ? '-' + apNum : String(apNum));
    var kwFull = kwRaw;
    if (kwRaw && typeof R.wfmt === 'function') {
      var m = /\[([^\]]+)\]\s*$/.exec(R.wfmt(w));
      if (m) kwFull = m[1];
    }
    return {
      n: w.n || 'Weapon',
      t: w.t === 'm' ? 'm' : 'r',
      typeLabel: w.t === 'm' ? 'Melee' : 'Ranged',
      rng: w.t === 'm' ? 'Melee' : ((w.R || 0) + '"'),
      A: w.A != null && w.A !== '' ? String(w.A) : '1',
      skill: skillTxt,
      S: w.S != null && w.S !== '' ? String(w.S) : '\u2014',
      AP: apTxt,
      D: w.D != null && w.D !== '' ? String(w.D) : '1',
      kw: kwFull
    };
  }

  function buildOptionWeapons(baseWps, opt) {
    var base = (baseWps || []).map(parseWeaponProfile);
    var combined;
    if (!opt) {
      combined = base.map(function (w) { return Object.assign({}, w, { status: 'base' }); });
    } else {
      var repSet = new Set(opt.rep || []);
      var added = (opt.w || []).map(function (x) {
        return Object.assign(parseWeaponProfile(x), { status: 'added' });
      });
      var kept = base
        .filter(function (w) { return !repSet.has(w.n); })
        .map(function (w) { return Object.assign({}, w, { status: 'kept' }); });
      combined = added.concat(kept);
    }
    // Group Ranged weapons first, then Close Combat (Melee) weapons for clean side-by-side scanning
    var rangedRows = combined.filter(function (w) { return w.t !== 'm'; });
    var meleeRows = combined.filter(function (w) { return w.t === 'm'; });
    return rangedRows.concat(meleeRows);
  }

  function renderWeaponComparisonTable(rows) {
    if (!rows || !rows.length) {
      return html`<div className="mute" style=${{ fontSize: '12px', padding: '4px 0' }}>No weapon profile changes (stat/ability option only).</div>`;
    }
    return html`<div style=${{ overflowX: 'auto', marginTop: '6px' }}>
      <table className="wpn-cmp-table sans" style=${{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
        <thead>
          <tr style=${{ borderBottom: '1px solid var(--line)', color: 'var(--mute)', fontSize: '11px', textTransform: 'uppercase' }}>
            <th style=${{ textAlign: 'left', padding: '3px 6px' }}>Weapon</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>Type</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>Rng</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>A</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>BS/WS</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>S</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>AP</th>
            <th style=${{ textAlign: 'center', padding: '3px 4px' }}>D</th>
            <th style=${{ textAlign: 'left', padding: '3px 6px' }}>Abilities</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(function (w, idx) {
            var isAdded = w.status === 'added';
            var isKept = w.status === 'kept';
            return html`<tr key=${w.n + '_' + idx} style=${{
              borderBottom: '1px dotted var(--line)',
              opacity: isKept ? 0.78 : 1,
              background: isAdded ? 'color-mix(in srgb, var(--ok) 11%, transparent)' : 'transparent'
            }}>
              <td style=${{ padding: '4px 6px', fontWeight: isKept ? 500 : 700 }}>
                ${isAdded ? html`<span className="chip y" style=${{ padding: '0 4px', marginRight: '5px', fontSize: '10px', animation: 'none' }}>NEW</span>` : null}
                ${w.n}
                ${isKept ? html` <small className="mute">(kept)</small>` : null}
              </td>
              <td style=${{ textAlign: 'center', padding: '4px' }}>
                <small style=${{
                  fontWeight: 700,
                  color: w.t === 'm' ? 'var(--p1)' : 'var(--p0)'
                }}>${w.typeLabel}</small>
              </td>
              <td style=${{ textAlign: 'center', padding: '4px' }}>${w.rng}</td>
              <td style=${{ textAlign: 'center', padding: '4px', fontWeight: 700 }}>${w.A}</td>
              <td style=${{ textAlign: 'center', padding: '4px' }}>${w.skill}</td>
              <td style=${{ textAlign: 'center', padding: '4px', fontWeight: 700 }}>${w.S}</td>
              <td style=${{ textAlign: 'center', padding: '4px' }}>${w.AP}</td>
              <td style=${{ textAlign: 'center', padding: '4px', fontWeight: 700 }}>${w.D}</td>
              <td style=${{ padding: '4px 6px', fontSize: '11.5px' }}>
                ${w.kw ? html`<span className="ok">${w.kw}</span>` : html`<span className="mute">\u2014</span>`}
              </td>
            </tr>`;
          })}
        </tbody>
      </table>
    </div>`;
  }

  function LoadoutComparisonModal(props) {
    var useEffect = global.React.useEffect;
    var p = props.p, q = props.q, u = props.u, A = props.A, baseWps = props.baseWps, n = props.n, pts = props.pts, actions = props.actions, onClose = props.onClose;
    var D = WH.data || {}, INVL = D.INVL || {};
    var sqOpts = A.sq || [];
    var mdGroups = A.md || [];
    var sp = q.spec || {};
    var curLoadout = q.loadout || '';
    var activeSo = sqOpts.find(function (o) { return o.n === curLoadout; }) || null;
    var baseInv = INVL[u.name] || null;
    var effStats = activeSo && activeSo.dW
      ? (u.stats || '').replace(/W(\d+)/, function (_, w) { return 'W' + (+w + activeSo.dW); })
      : (u.stats || '');
    if ((sp["'Ard Case"] || 0) > 0) effStats = effStats.replace(/Sv\d\+/, 'Sv2+');

    useEffect(function () {
      var onKey = function (e) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      };
      global.window.addEventListener('keydown', onKey, true);
      return function () { global.window.removeEventListener('keydown', onKey, true); };
    }, [onClose]);

    var pickWholeSquadLoadout = function (val) {
      if (actions.setSq) {
        actions.setSq(p, q.uid, function (z) {
          var clean = Object.assign({}, z, { loadout: val });
          delete clean.loadoutR;
          delete clean.loadoutM;
          return clean;
        });
      }
      if (!mdGroups.length) onClose();
    };

    var adjustMdCount = function (optName, delta, cap, maxHere, used) {
      if (!actions.setSq) return;
      actions.setSq(p, q.uid, function (z) {
        var nextSpec = Object.assign({}, z.spec || {});
        var cur = nextSpec[optName] || 0;
        var nextVal = cur + delta;
        if (nextVal < 0 || nextVal > maxHere || (delta > 0 && used >= cap)) return z;
        nextSpec[optName] = nextVal;
        return Object.assign({}, z, { spec: nextSpec });
      });
    };

    var allLoadoutCards = [{ key: '', title: 'Standard / Default Arsenal', opt: null }].concat(
      sqOpts.map(function (o) { return { key: o.n, title: o.n, opt: o }; })
    );

    return html`<div className="modal" onClick=${onClose}>
      <div className="mbox loadout-modal" role="dialog" aria-modal="true"
        aria-label=${'Loadout comparison for ' + u.name}
        style=${{ maxWidth: '820px', width: '96vw' }}
        onClick=${function (e) { e.stopPropagation(); }}>

        <div className="row" style=${{ borderBottom: '2px solid var(--ink)', paddingBottom: '8px', marginBottom: '10px' }}>
          <div>
            <h2 style=${{ margin: 0, fontSize: '17px' }}>${u.name} \u2014 Loadout &amp; Weapon Comparison</h2>
            <div className="sans mute" style=${{ fontSize: '12px', marginTop: '2px' }}>
              ${tag(p)} \u00b7 <b>${n} model${n > 1 ? 's' : ''}</b> (${pts} pts) \u00b7 Statline: <b>${effStats}</b>${baseInv && !(activeSo && activeSo.ninv) ? (' \u00b7 Invuln ' + baseInv + '++') : ''}
            </div>
          </div>
          <button onClick=${onClose} title="Close (Esc)">\u2715 Close</button>
        </div>

        ${sqOpts.length ? html`<div>
          <div className="sans" style=${{ fontSize: '12.5px', marginBottom: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <b>${mdGroups.length ? '1. Click a Primary / Whole-Squad Loadout to Select:' : 'Click Any Loadout Card Below to Equip It:'}</b>
            <small className="mute">Showing full resulting weapon arsenal for each configuration</small>
          </div>

          <div style=${{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            ${allLoadoutCards.map(function (card) {
              var isSelected = curLoadout === card.key;
              var o = card.opt;
              var rows = buildOptionWeapons(baseWps, o);
              var repList = (o && o.rep) || [];
              return html`<div key=${card.key || '__default__'}
                className=${'loadout-card' + (isSelected ? ' selected' : '')}
                role="button" tabIndex="0"
                aria-pressed=${isSelected}
                onClick=${function () { pickWholeSquadLoadout(card.key); }}
                onKeyDown=${function (e) {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    pickWholeSquadLoadout(card.key);
                  }
                }}
                style=${{
                  border: isSelected ? '2px solid var(--ok)' : '1px solid var(--line)',
                  borderRadius: '7px',
                  padding: '10px 12px',
                  cursor: 'pointer',
                  background: isSelected
                    ? 'color-mix(in srgb, var(--ok) 10%, var(--panel))'
                    : 'var(--bg)',
                  transition: 'border-color 0.12s ease, background 0.12s ease'
                }}>
                <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <div className="sans" style=${{ fontSize: '13.5px', fontWeight: 700 }}>
                    ${isSelected ? html`<span className="ok" style=${{ marginRight: '6px' }}>\u2714</span>` : null}
                    ${card.title}
                  </div>
                  <div style=${{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    ${o && o.dW ? html`<span className="chip y" style=${{ padding: '1px 6px', animation: 'none' }}>+${o.dW} Wounds</span>` : null}
                    ${o && o.ninv ? html`<span className="chip n" style=${{ padding: '1px 6px', animation: 'none' }}>Loses Invuln Save</span>` : null}
                    ${!o && baseInv ? html`<span className="chip y" style=${{ padding: '1px 6px', animation: 'none' }}>Keeps ${baseInv}++ Invuln</span>` : null}
                    <span className="sans" style=${{
                      fontSize: '11.5px', fontWeight: 700, padding: '2px 9px', borderRadius: '4px',
                      background: isSelected ? 'var(--ok)' : 'var(--panel)',
                      color: isSelected ? '#fff' : 'var(--ink)',
                      border: '1px solid ' + (isSelected ? 'var(--ok)' : 'var(--ink)')
                    }}>
                      ${isSelected ? 'Equipped' : 'Click to Equip'}
                    </span>
                  </div>
                </div>
                ${repList.length ? html`<div className="sans mute" style=${{ fontSize: '11.5px', marginTop: '3px' }}>
                  Replaces: <span className="bad">${repList.join(', ')}</span>
                </div>` : null}
                ${renderWeaponComparisonTable(rows)}
              </div>`;
            })}
          </div>
        </div>` : html`<div style=${{ marginBottom: '10px' }}>
          <div className="sans" style=${{ fontSize: '12.5px', fontWeight: 700, marginBottom: '4px' }}>Base Datasheet Arsenal</div>
          <div style=${{ border: '1px solid var(--line)', borderRadius: '7px', padding: '8px 12px', background: 'var(--bg)' }}>
            ${renderWeaponComparisonTable(buildOptionWeapons(baseWps, null))}
          </div>
        </div>`}

        ${mdGroups.length ? html`<div style=${{ marginTop: '14px', paddingTop: '10px', borderTop: '2px solid var(--line)' }}>
          <div className="sans" style=${{ fontSize: '12.5px', fontWeight: 700, marginBottom: '6px' }}>
            ${sqOpts.length ? '2. Hardpoints, Sponsons & Special Wargear Upgrades:' : 'Hardpoints, Sponsons & Special Wargear Upgrades:'}
          </div>
          ${mdGroups.map(function (g) {
            var isFlagGroup = (g.o || []).length > 0 && g.o.every(function (o) { return o.slot === 'x'; });
            var cap = isFlagGroup ? g.cap : g.cap * q.mult;
            var used = (g.o || []).reduce(function (t, o) { return t + (sp[o.n] || 0); }, 0);
            var isMultiModelSwap = !isFlagGroup && u.n >= 3 && cap < n;
            var restModels = Math.max(0, n - used);

            return html`<div key=${g.g} style=${{
              border: '1px solid var(--line)', borderRadius: '7px', padding: '9px 12px', marginBottom: '8px', background: 'var(--bg)'
            }}>
              <div className="row" style=${{ borderBottom: 'none', paddingBottom: '4px' }}>
                <b className="sans" style=${{ fontSize: '12.5px' }}>${g.g}</b>
                <span className=${'chip ' + (used > 0 ? 'y' : '')} style=${{ padding: '1px 7px', animation: 'none' }}>
                  ${used} / ${cap} selected${isMultiModelSwap ? (' \u00b7 ' + restModels + ' keep default') : ''}
                </span>
              </div>

              ${(g.o || []).map(function (o) {
                var curVal = sp[o.n] || 0;
                var maxHere = (o.slot === 'x' || (u.n === 1 && q.mult === 1)) ? 1 : cap;
                var wRows = (o.w || []).map(function (x) {
                  return Object.assign(parseWeaponProfile(x), { status: curVal > 0 ? 'added' : 'base' });
                });
                var canToggleSingle = cap === 1 || maxHere === 1;

                return html`<div key=${o.n} style=${{
                  border: curVal > 0 ? '1.5px solid var(--ok)' : '1px solid var(--line)',
                  borderRadius: '6px', padding: '7px 10px', marginTop: '6px',
                  background: curVal > 0 ? 'color-mix(in srgb, var(--ok) 9%, var(--panel))' : 'var(--panel)',
                  cursor: canToggleSingle ? 'pointer' : 'default'
                }}
                onClick=${function () {
                  if (!canToggleSingle) return;
                  if (curVal > 0) adjustMdCount(o.n, -1, cap, maxHere, used);
                  else if (cap === 1 && used >= 1 && actions.setSq) {
                    actions.setSq(p, q.uid, function (z) {
                      var nextSpec = Object.assign({}, z.spec || {});
                      (g.o || []).forEach(function (other) { nextSpec[other.n] = 0; });
                      nextSpec[o.n] = 1;
                      return Object.assign({}, z, { spec: nextSpec });
                    });
                  } else if (used < cap) {
                    adjustMdCount(o.n, 1, cap, maxHere, used);
                  }
                }}>
                  <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                    <span className="sans" style=${{ fontWeight: 700, fontSize: '12.5px' }}>
                      ${curVal > 0 ? html`<span className="ok" style=${{ marginRight: '5px' }}>\u2714</span>` : null}
                      ${o.n}
                      ${o.slot === 'x' ? html` <small className="mute">(Wargear ability)</small>` : null}
                    </span>
                    <span className="sans" style=${{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      onClick=${function (e) { e.stopPropagation(); }}>
                      <button disabled=${!curVal} onClick=${function () { adjustMdCount(o.n, -1, cap, maxHere, used); }}>\u2212</button>
                      <b style=${{ minWidth: '18px', textAlign: 'center' }}>${curVal}</b>
                      <button disabled=${used >= cap || curVal >= maxHere} onClick=${function () { adjustMdCount(o.n, 1, cap, maxHere, used); }}>+</button>
                    </span>
                  </div>
                  ${wRows.length ? renderWeaponComparisonTable(wRows) : null}
                </div>`;
              })}
            </div>`;
          })}
        </div>` : null}

        <div className="btns" style=${{ justifyContent: 'flex-end', marginTop: '12px', marginBottom: 0 }}>
          <button className="go" onClick=${onClose}>Done \u2713</button>
        </div>
      </div>
    </div>`;
  }

  function SquadCard(props) {
    var useState = global.React.useState;
    var _modal = useState(false), showLoadoutModal = _modal[0], setShowLoadoutModal = _modal[1];

    var p = props.p, q = props.q, arm = props.arm, actions = props.actions;
    var F = WH.factions || {}, WP = WH.weapons || {}, D = WH.data || {};
    var ALT = D.ALT || {}, SZ = D.SZ || {};

    var a = arm[p], fac = a && F[a.f];
    if (!fac || !fac.units[q.uIdx]) return null;

    var u = fac.units[q.uIdx], mm = maxMult(u), n = sqN(u, q.mult);
    var A = ALT[u.name] || {};
    var baseWps = WP[u.name] || [];
    var so = (A.sq || []).find(function (o) { return o.n === q.loadout; });
    var ks = a.squads.filter(function (z) { return z.uIdx === q.uIdx; });
    var sp = q.spec || {};
    var enhObj = (q.enh && WH.enhancements && WH.enhancements.getEnhancement(q.enh)) || null;
    var totalPts = sqC(u, q.mult) + (enhObj ? enhObj.cost : 0);

    var activeWps = buildOptionWeapons(baseWps, so);
    var activeMdPicks = [];
    var totalMdSlots = 0;
    (A.md || []).forEach(function (g) {
      var isFlag = (g.o || []).length > 0 && g.o.every(function (o) { return o.slot === 'x'; });
      totalMdSlots += isFlag ? g.cap : g.cap * q.mult;
      (g.o || []).forEach(function (o) {
        var cnt = sp[o.n] || 0;
        if (cnt > 0) activeMdPicks.push(cnt > 1 ? (cnt + '\u00d7 ' + o.n) : o.n);
      });
    });

    var hasCustomizableWargear = !!(A.sq || A.md);
    var canInspectArsenal = hasCustomizableWargear || baseWps.length >= 3;
    var sqOptionCount = (A.sq ? A.sq.length + 1 : 0);

    return html`<div className="sqc" key=${q.uid}>
      <div className="row">
        <b>${u.name}${ks.length > 1 ? ' #' + (ks.indexOf(q) + 1) : ''}</b>
        <span style=${{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
          ${/\bCharacter\b/i.test(u.kw || '') ? html`<button
            className=${a.warlordUid === q.uid ? 'go' : ''}
            title="Designate Warlord (Strategic Commander Warlords generate +1 CP at the start of each Battle Round while alive)"
            onClick=${function () {
              if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { warlordUid: q.uid }); });
            }}>${a.warlordUid === q.uid ? '\u2605 Warlord' : 'Set Warlord'}</button>` : null}
          <button onClick=${function () { if (actions.delSq) actions.delSq(p, q.uid); }}>Remove</button>
        </span>
      </div>

      <div className="sans" style=${{ margin: '4px 0' }}>
        ${mm > 1
          ? Array.from({ length: mm }, function (_, i) { return i + 1; }).map(function (m) {
              return html`<button key=${m} className=${q.mult === m ? 'go' : ''}
                onClick=${function () {
                  if (actions.setSq) actions.setSq(p, q.uid, function (z) { return Object.assign({}, z, { mult: m }); });
                }}>${SZ[u.name] ? sqN(u, m) + ' models' : m + 'x'}</button>`;
            })
          : html`<small className="mute">1x only</small>`}
        <b> ${SZ[u.name] ? '' : q.mult + 'x = '}${n} model${n > 1 ? 's' : ''}, ${totalPts} pts${enhObj ? ' (incl. +' + enhObj.cost + ' pt Enhancement)' : ''}</b>
      </div>

      ${(function () {
        var ENH = WH.enhancements;
        if (!ENH) return null;
        var isEligChar = /\bCharacter\b/i.test(u.kw || '') && !/\bEpic Hero\b/i.test(u.kw || '');
        var eligList = ENH.listEligibleEnhancementsForUnit(fac, u, a.dets || []);
        if (!isEligChar && !eligList.length && !q.enh) return null;
        var curEnh = q.enh ? ENH.getEnhancement(q.enh) : null;
        var maxCap = ENH.maxEnhancementsForPoints((actions.getCfgPoints && actions.getCfgPoints()) || 1000);
        var usedCap = ENH.countCapUsedEnhancements(a.squads || []);
        var takenIds = new Set((a.squads || []).filter(function (z) { return z.uid !== q.uid && z.enh; }).map(function (z) { return z.enh; }));
        var capFullForNew = (!curEnh || curEnh.exemptFromCap) && usedCap >= maxCap;
        return html`<div className="cust" style=${{ marginTop: '4px', borderTop: '1px dashed var(--line)', paddingTop: '4px' }}>
          <label>
            <span style=${{ fontWeight: 700 }}>\u2726 Enhancement</span> <small className="mute">(${usedCap}/${maxCap} army slots)</small>
            <select value=${q.enh || ''} disabled=${!eligList.length && !q.enh}
              onChange=${function (e) {
                var val = e.target.value || null;
                if (actions.setSq) actions.setSq(p, q.uid, function (z) { return Object.assign({}, z, { enh: val }); });
              }}>
              <option value="">${eligList.length ? '(no Enhancement)' : '(select a Detachment with eligible Enhancements)'}</option>
              ${eligList.map(function (enh) {
                var dup = takenIds.has(enh.id);
                var blockedByCap = !enh.exemptFromCap && capFullForNew && q.enh !== enh.id;
                return html`<option key=${enh.id} value=${enh.id} disabled=${dup || blockedByCap}>
                  ${enh.name} (+${enh.cost} pts \u00b7 ${enh.det}${enh.exemptFromCap ? ' \u00b7 FREE SLOT' : ''})${dup ? ' [already taken]' : (blockedByCap ? ' [cap full]' : '')}
                </option>`;
              })}
            </select>
          </label>
          ${curEnh ? html`<small className="ok" style=${{ display: 'block', marginTop: '2px' }}>
            <b>${curEnh.name} (+${curEnh.cost} pts${curEnh.exemptFromCap ? ', exempt from cap' : ''}):</b> ${curEnh.desc}
          </small>` : null}
        </div>`;
      })()}

      ${canInspectArsenal ? html`<div className="cust">
        <div style=${{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style=${{ minWidth: 0, flex: '1 1 180px' }}>
            <div className="sans" style=${{ fontSize: '12px' }}>
              <b>Loadout:</b> ${so ? html`<span className="ok"><b>${so.n}</b></span>` : 'Standard Arsenal'}
              ${so && so.dW ? html` <span className="chip y" style=${{ padding: '0 4px', animation: 'none' }}>+${so.dW}W</span>` : null}
              ${so && so.ninv ? html` <span className="chip n" style=${{ padding: '0 4px', animation: 'none' }}>No Invuln</span>` : null}
            </div>
            <small className="mute" style=${{ display: 'block', marginTop: '1px' }}>
              ${activeWps.map(function (w) { return w.n; }).concat(activeMdPicks).join(' \u00b7 ') || 'Default datasheet weapons'}
              ${A.md && !activeMdPicks.length ? (' (' + totalMdSlots + ' optional upgrade slot' + (totalMdSlots === 1 ? '' : 's') + ' available)') : ''}
            </small>
          </div>
          <button type="button" className=${hasCustomizableWargear ? 'go' : ''}
            onClick=${function () { setShowLoadoutModal(true); }}>
            ${A.sq
              ? ('\u2694 Compare Loadouts (' + sqOptionCount + ')')
              : A.md
                ? '\u2694 Customize Weapons'
                : ('Inspect Arsenal (' + baseWps.length + ')')}
          </button>
        </div>
      </div>` : null}

      ${showLoadoutModal ? html`<${LoadoutComparisonModal}
        p=${p} q=${q} u=${u} A=${A} baseWps=${baseWps} n=${n} pts=${totalPts}
        actions=${actions} onClose=${function () { setShowLoadoutModal(false); }} />` : null}
    </div>`;
  }

  function sqCard(p, q, arm, actions) {
    return html`<${SquadCard} key=${q.uid} p=${p} q=${q} arm=${arm} actions=${actions} />`;
  }

  function setupP(p, state, actions) {
    var F = WH.factions || {}, D = WH.data || {};
    var ARMYRULE = D.ARMYRULE || {}, DPC = D.DPC || {};

    var arm = state.arm || [{ f: '', squads: [], dets: [] }, { f: '', squads: [], dets: [] }];
    var cfg = state.cfg || { points: 1000, dp: 2, map: 'dow' };
    var a = arm[p] || { f: '', squads: [], dets: [] };
    var factionList = Object.values(F);
    var fac = F[a.f] || factionList[0] || { id: a.f || '', name: a.f || '(no factions loaded)', dets: [], units: [] };
    var effF = fac.id || a.f;

    var t = ptsOf(arm, p);
    var valid = armyOk(arm, cfg, p);
    var armyRule = ARMYRULE[effF];

    var ai = !!state.ai;
    var rosterReady = hasRosterBuilder();
    var sideProfiles = getFactionAIEntries(effF);
    var sideProfileId = a.aiProfile || (p === 1 ? state.aiProfile : '') || (sideProfiles[0] && sideProfiles[0][0]) || 'default';
    var sideHasPreset = hasRosterPreset(effF, sideProfileId);
    var hasAnyPicks = (a.squads || []).length > 0 || (a.dets || []).length > 0;

    var onFactionChange = function (eOrId) {
      var nextF = typeof eOrId === 'string' ? eOrId : (eOrId && eOrId.target ? eOrId.target.value : '');
      if (!nextF || nextF === effF) return;
      var firstProfileEntries = getFactionAIEntries(nextF);
      var defaultProfileId = firstProfileEntries.length ? firstProfileEntries[0][0] : 'default';
      if (p === 1 && ai && rosterReady) {
        autoBuildSide(1, nextF, defaultProfileId, cfg, actions, { variety: false });
        return;
      }
      if (actions.upd) {
        actions.upd(p, function () {
          return { f: nextF, squads: [], dets: [], att: {}, aiProfile: defaultProfileId, autoBuilt: false };
        });
      }
      if (p === 1 && actions.setAiProfile) actions.setAiProfile(defaultProfileId);
    };

    var onSideStyleChange = function (e) {
      var pid = e.target.value;
      if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { aiProfile: pid }); });
      if (p === 1 && actions.setAiProfile) actions.setAiProfile(pid);
    };

    return html`<div className="panel" key=${p}>
      <h2>${tag(p)} army</h2>
      <${FactionPicker} key=${'fp-' + p} p=${p} effF=${effF} fac=${fac} factionList=${factionList} onSelect=${onFactionChange} />

      ${!factionList.length ? html`<div className="step" style=${{ borderLeft: '3px solid var(--bad)', marginTop: '6px' }}>
        <b className="bad">No faction packs registered!</b><br/>
        <small>
          Open Browser DevTools (F12 \u2192 Console) to see the script error. Most common causes:<br/>
          1. <code>js/registry.js</code> is outdated (missing <code>WH.factionUtils</code>).<br/>
          2. A faction file in <code>js/factions/</code> still has a <code>-v2.js</code> filename suffix or failed to load in <code>index.html</code>.
        </small>
      </div>` : null}

      ${rosterReady && factionList.length ? html`<div className="step" style=${{ marginTop: '6px' }}>
        ${!(p === 1 && ai) && sideProfiles.length ? html`<label>Quick-Build Style
          <select value=${sideProfileId} onChange=${onSideStyleChange}>
            ${sideProfiles.map(function (entry) {
              var id = entry[0], def = entry[1] || {};
              return html`<option key=${id} value=${id}>${def.label || id}</option>`;
            })}
          </select>
        </label>` : null}
        <div className="btns" style=${{ marginTop: '4px' }}>
          <button className=${!valid ? 'go' : ''}
            onClick=${function () { autoBuildSide(p, effF, sideProfileId, cfg, actions, { variety: false }); }}>
            ${p === 1 && ai ? 'Auto-Build AI Army' : 'Auto-Build Starter Army'}
          </button>
          <button disabled=${!hasAnyPicks}
            onClick=${function () { clearSide(p, a, actions); }}>
            Clear
          </button>
        </div>
        <small className="mute">
          ${a.autoBuilt
            ? ('Auto-built (' + (sideHasPreset ? 'curated tournament preset' : 'procedural builder') + '). You can still customize any unit below.')
            : (sideHasPreset ? 'Curated tournament preset available for this style.' : 'Procedural auto-builder will match this playstyle\u2019s detachments & roles.')}
        </small>
      </div>` : null}

      <${ArmyListStorageBox} key=${'als-' + p} p=${p} side=${a} fac=${fac} pts=${t} cfg=${cfg} actions=${actions} />

      ${effF === 'deathguard' ? html`<label>Chosen plague (selected before battle)
        <select value=${a.plague || 'Skullsquirm Blight'} onChange=${function (e) {
          var val = e.target.value;
          if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { plague: val }); });
        }}>
          ${['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'].map(function (z) {
            return html`<option key=${z} value=${z}>${z}</option>`;
          })}
        </select>
      </label>` : null}

      ${effF === 'tyranids' && (a.dets || []).indexOf('Invasion Fleet') >= 0 ? html`<label>Hyper-adaptation (Invasion Fleet \u2014 selected before battle)
        <select value=${a.adaptation || 'Hyper-Aggression'} onChange=${function (e) {
          var val = e.target.value;
          if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { adaptation: val }); });
        }}>
          ${['Swarming Instincts', 'Hyper-Aggression', 'Hive Predators'].map(function (z) {
            return html`<option key=${z} value=${z}>${z}</option>`;
          })}
        </select>
      </label>` : null}

      ${armyRule ? html`<div className="step">
        <b>Army rule: ${armyRule.t || armyRule.name || 'Faction Rule'}</b>
        ${armyRule.d ? html`<br/><small>${armyRule.d}</small>` : null}
        ${(effF !== 'tyranids' || (a.dets || []).indexOf('Invasion Fleet') >= 0) ? (armyRule.l || []).map(function (pair) {
          var n = pair[0], x = pair[1];
          var chosen = (effF === 'deathguard' && (a.plague === n || (!a.plague && n === 'Skullsquirm Blight'))) ||
            (effF === 'tyranids' && (a.adaptation === n || (!a.adaptation && n === 'Hyper-Aggression')));
          return html`<div key=${n} style=${{ marginTop: 4, fontWeight: chosen ? 700 : 400 }}>
            <small><b>${n}${chosen ? ' (chosen)' : ''}:</b> ${x}</small>
          </div>`;
        }) : null}
      </div>` : null}

      <h3>Detachments (${dpOf(a)}/${cfg.dp} DP${cfg.points === 1000 && cfg.dp === 2 ? ' · or 1 solo 3-DP Detachment' : ''})</h3>
      ${(fac.dets || []).map(function (d) {
        var checked = (a.dets || []).indexOf(d) >= 0;
        var dTag = WH.enhancements && WH.enhancements.detTagOf ? WH.enhancements.detTagOf(d) : null;
        var tagConflict = !checked && dTag && WH.enhancements && WH.enhancements.getDetachmentTagConflict
          ? WH.enhancements.getDetachmentTagConflict((a.dets || []).concat([d]))
          : '';
        return html`<label key=${d} title=${tagConflict || undefined}
          style=${tagConflict ? { opacity: 0.55 } : undefined}
          ...${hvProps(actions, { t: 'det', d: d, f: effF })}>
          <input type="checkbox" checked=${checked} disabled=${!!tagConflict} onChange=${function () {
            if (actions.upd) {
              actions.upd(p, function (x) {
                var cur = x.dets || [];
                var next = cur.indexOf(d) >= 0 ? cur.filter(function (y) { return y !== d; }) : cur.concat([d]);
                var nextSquads = (x.squads || []).map(function (sq) {
                  if (!sq.enh || !WH.enhancements) return sq;
                  var eObj = WH.enhancements.getEnhancement(sq.enh);
                  var uObj = fac.units[sq.uIdx];
                  return (eObj && WH.enhancements.canUnitTakeEnhancement(fac, uObj, eObj, next)) ? sq : Object.assign({}, sq, { enh: null });
                });
                return Object.assign({}, x, { dets: next, squads: nextSquads, autoBuilt: false });
              });
            }
          }}/> ${d} (${DPC[d] != null ? DPC[d] : 1} DP)${dTag ? html` <small className="mute">[${dTag}]</small>` : null}
        </label>`;
      })}

      <h3>Secondary Missions (Chapter Approved 2026\u201327)</h3>
      <div className="step" style=${{ marginBottom: '8px' }}>
        <label>Mission Mode
          <select value=${a.secMode || 'tactical'} onChange=${function (e) {
            var mode = e.target.value;
            if (actions.upd) {
              actions.upd(p, function (x) {
                var defFixed = Array.isArray(x.fixedSecs) && x.fixedSecs.length ? x.fixedSecs : ['assassination', 'engage_all_fronts'];
                return Object.assign({}, x, { secMode: mode, fixedSecs: defFixed });
              });
            }
          }}>
            <option value="tactical">Tactical Missions (18-card deck \u2014 draw 2 per Command Phase, +1 CP discard)</option>
            <option value="fixed">Fixed Missions (choose 2 active all battle \u2014 max 20 VP per card)</option>
          </select>
        </label>
        ${a.secMode === 'fixed' ? (function () {
          var fixedPool = (WH.rules && WH.rules.SEC_CARDS_11E
            ? WH.rules.SEC_CARDS_11E.filter(function (c) { return c.fixedOk; })
            : [
                { k: 'assassination', n: 'Assassination', summary: '3 VP per enemy Character model destroyed (4 VP if 4+ Wounds).' },
                { k: 'bring_it_down', n: 'Bring It Down', summary: '4 VP per enemy 10+ Wound model destroyed (max 5 VP/turn).' },
                { k: 'grievous_blow', n: 'A Grievous Blow', summary: '4 VP per enemy 13+ Starting Strength unit destroyed (max 5 VP/turn).' },
                { k: 'engage_all_fronts', n: 'Engage on All Fronts', summary: 'Units wholly in 3 quarters (>6" from centre) = 2 VP; 4 quarters = 4 VP.' }
              ]);
          var chosenFixed = Array.isArray(a.fixedSecs) ? a.fixedSecs : ['assassination', 'engage_all_fronts'];
          return html`<div style=${{ marginTop: '6px' }}>
            <small className=${chosenFixed.length === 2 ? 'ok' : 'bad'}>
              Select exactly 2 Fixed Missions (${chosenFixed.length}/2 chosen):
            </small>
            ${fixedPool.map(function (fc) {
              var checked = chosenFixed.indexOf(fc.k) >= 0;
              var disableAdd = !checked && chosenFixed.length >= 2;
              return html`<label key=${fc.k} style=${{ marginTop: '3px' }}>
                <input type="checkbox" checked=${checked} disabled=${disableAdd} onChange=${function () {
                  if (actions.upd) {
                    actions.upd(p, function (x) {
                      var curF = Array.isArray(x.fixedSecs) ? x.fixedSecs.slice() : ['assassination', 'engage_all_fronts'];
                      var nxF = curF.indexOf(fc.k) >= 0 ? curF.filter(function (id) { return id !== fc.k; }) : curF.concat([fc.k]).slice(0, 2);
                      return Object.assign({}, x, { fixedSecs: nxF });
                    });
                  }
                }}/> <b>${fc.n}</b> <small className="mute">\u2014 ${fc.summary}</small>
              </label>`;
            })}
          </div>`;
        })() : html`<small className="mute">All 18 Chapter Approved 2026\u201327 cards shuffled into your deck (up to 15 VP/round, 45 VP max).</small>`}
      </div>

      <h3>Datasheets</h3>
      <${DatasheetCatalog} key=${effF} p=${p} fac=${fac} side=${a} state=${state} actions=${actions} />

      <h3>Your squads (${(a.squads || []).length})</h3>
      ${renderGroupedSquads(p, arm, fac, actions)}

      ${leadUI(p, arm, actions)}
      <h3 className=${t > cfg.points || !isSideDpOk(a, cfg) || sideEnhIssue(a, cfg) ? 'bad' : valid ? 'ok' : ''}>
        ${t} / ${cfg.points} pts ${valid
          ? (dpOf(a) === 3 && cfg.dp === 2 ? '\u2013 valid (1000pt Solo 3-DP Detachment)' : '\u2013 valid')
          : t > cfg.points
            ? '\u2013 over the points limit'
            : (WH.enhancements && WH.enhancements.getDetachmentTagConflict && WH.enhancements.getDetachmentTagConflict(a.dets || []))
              ? ('\u2013 ' + WH.enhancements.getDetachmentTagConflict(a.dets || []))
              : !isSideDpOk(a, cfg)
                ? ((a.dets || []).length ? ('\u2013 over the DP limit (' + dpOf(a) + '/' + cfg.dp + ' DP; 3-DP must run solo at 1000 pts)') : ('\u2013 select at least 1 Detachment'))
                : sideEnhIssue(a, cfg)
                  ? ('\u2013 ' + sideEnhIssue(a, cfg))
                  : a.secMode === 'fixed' && (!Array.isArray(a.fixedSecs) || a.fixedSecs.length !== 2)
                    ? '\u2013 select exactly 2 Fixed Secondary Missions'
                    : '\u2013 needs at least 1 unit'}
      </h3>
    </div>`;
  }

  function renderSetup(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var cfg = state.cfg || { points: 1000, dp: 2, map: 'dow' };
    var arm = state.arm || [{ f: '', squads: [], dets: [] }, { f: '', squads: [], dets: [] }];
    var ai = !!state.ai;
    var board = S().resolveBoard ? S().resolveBoard(ctx, state, cfg) : { W: 44, H: 44 };

    var tiers = (WH.mapsAPI && WH.mapsAPI.BOARD_TIERS) || {
      500: { points: 500, label: '500 pts \u2014 Combat Patrol (44" \u00d7 30", 1 DP)' },
      1000: { points: 1000, label: '1000 pts \u2014 Incursion (44" \u00d7 60", 2 DP)' },
      2000: { points: 2000, label: '2000 pts \u2014 Strike Force (44" \u00d7 60", 3 DP)' }
    };
    var tierList = Object.values(tiers).sort(function (a, b) { return a.points - b.points; });
    var mapList = Object.values(WH.maps || {});
    var layoutList = (WH.mapsAPI && typeof WH.mapsAPI.listTerrainLayouts === 'function')
      ? WH.mapsAPI.listTerrainLayouts()
      : [
          { id: 'A', name: 'Layout A \u2014 Citadel Bastions (Balanced Standard)', desc: 'Balanced 11e Chapter Approved layout with 5 Terrain Objectives and blocked Home-to-Home sniping.' },
          { id: 'B', name: 'Layout B \u2014 Twin Fortress (Melee & Staging Lanes)', desc: 'Twin No Man\u2019s Land fortress ruins for 15" Hidden melee staging with wide outer vehicle lanes.' },
          { id: 'C', name: 'Layout C \u2014 Shattered Sector (Combined Arms)', desc: 'Large central monolith ruin paired with Exposed Crater Expansion Objectives and diagonal crossfire.' }
        ];
    var activeLayoutId = String(cfg.layout || 'A').toUpperCase();
    var activeLayoutObj = layoutList.find(function (l) { return l.id === activeLayoutId; }) || layoutList[0];

    var F = WH.factions || {};
    var firstLoadedF = Object.keys(F)[0] || '';
    var p1Side = arm[1] || { f: '', squads: [], dets: [] };
    var p1Faction = (p1Side.f && F[p1Side.f]) ? p1Side.f : firstLoadedF;
    var aiProfileEntries = getFactionAIEntries(p1Faction);
    var activeProfileId = p1Side.aiProfile || state.aiProfile || (aiProfileEntries[0] && aiProfileEntries[0][0]) || '';
    var rosterReady = hasRosterBuilder();
    var p1HasPreset = hasRosterPreset(p1Faction, activeProfileId);

    var shouldAutoSyncAi = function () {
      return !!(ai && rosterReady && (p1Side.autoBuilt || !(p1Side.squads && p1Side.squads.length)));
    };

    var onPointsChange = function (e) {
      var nextPts = +e.target.value;
      var tierObj = tiers[nextPts] || (WH.mapsAPI && WH.mapsAPI.boardForPoints ? WH.mapsAPI.boardForPoints(nextPts) : null);
      var nextDp = (tierObj && tierObj.dp) || (nextPts === 500 ? 1 : nextPts === 2000 ? 3 : 2);
      if (actions.setTier) actions.setTier(nextPts);
      if (ai && rosterReady && p1Side.autoBuilt) {
        autoBuildSide(1, p1Faction, activeProfileId, Object.assign({}, cfg, { points: nextPts, dp: nextDp }), actions, { variety: false });
      }
    };

    var onDpChange = function (e) {
      var v = +e.target.value || 1;
      var nextCfg = Object.assign({}, cfg, { dp: v });
      if (actions.setCfg) actions.setCfg(nextCfg);
      if (ai && rosterReady && p1Side.autoBuilt) {
        autoBuildSide(1, p1Faction, activeProfileId, nextCfg, actions, { variety: false });
      }
    };

    var onAiToggle = function (e) {
      var checked = e.target.checked;
      if (actions.setAi) actions.setAi(checked);
      if (checked && rosterReady && !(p1Side.squads && p1Side.squads.length) && p1Faction) {
        autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: false });
      }
    };

    var onAiProfileChange = function (e) {
      var pid = e.target.value;
      if (actions.setAiProfile) actions.setAiProfile(pid);
      if (shouldAutoSyncAi() && p1Faction) {
        autoBuildSide(1, p1Faction, pid, cfg, actions, { variety: false });
        return;
      }
      if (actions.upd) actions.upd(1, function (x) { return Object.assign({}, x, { aiProfile: pid }); });
    };

    return html`<div>
      ${renderHeader(html`<b>1 Setup</b> \u203a 2 Map Builder \u203a 3 Deployment Roll-off \u203a 4 Deployment`, state, actions)}
      ${renderGlobalModals(params, true)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Match initialization</h2>
          <div className="two">
            <label>Points limit
              <select value=${cfg.points} onChange=${onPointsChange}>
                ${tierList.map(function (tObj) { return html`<option key=${tObj.points} value=${tObj.points}>${tObj.label}</option>`; })}
              </select>
            </label>
            <label>Detachment Point (DP) limit
              <input type="number" min="1" max="6" value=${cfg.dp} onChange=${onDpChange}/>
            </label>
          </div>
          <div className="two" style=${{ marginTop: '6px' }}>
            <div>
              <label>
                <input type="checkbox" checked=${ai} onChange=${onAiToggle}/>
                <b> AI Controls Player B</b>
              </label>
              <label style=${{ marginTop: '6px' }}>Player B AI Playstyle
                <select value=${activeProfileId} disabled=${!ai || !aiProfileEntries.length} onChange=${onAiProfileChange}>
                  ${aiProfileEntries.length
                    ? aiProfileEntries.map(function (entry) {
                        var id = entry[0], def = entry[1] || {};
                        return html`<option key=${id} value=${id}>${def.label || id}</option>`;
                      })
                    : html`<option value="">No AI profiles registered</option>`}
                </select>
              </label>
              ${rosterReady ? html`<div className="btns" style=${{ marginTop: '6px' }}>
                <button className=${ai && !armyOk(arm, cfg, 1) ? 'go' : ''} disabled=${!ai || !p1Faction}
                  onClick=${function () { autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: false }); }}>
                  Auto-Build AI Army
                </button>
                <button disabled=${!ai || !p1Faction}
                  onClick=${function () { autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: true }); }}>
                  Fresh Variation
                </button>
              </div>
              <small className="mute">
                ${p1HasPreset ? 'Tournament preset ready for this AI playstyle.' : 'Procedural builder active for this faction/playstyle.'}
              </small>` : null}
            </div>
            <div>
              <label>Deployment map
                <select value=${cfg.map} onChange=${function (e) {
                  var val = e.target.value;
                  if (actions.setCfg) actions.setCfg(Object.assign({}, cfg, { map: val }));
                }}>
                  ${mapList.map(function (mObj) {
                    var label = typeof mObj.describe === 'function' ? mObj.describe(board) : mObj.name;
                    return html`<option key=${mObj.id} value=${mObj.id}>${label}</option>`;
                  })}
                </select>
              </label>
              <label style=${{ marginTop: '6px' }}>Terrain layout (11e Chapter Approved)
                <select value=${activeLayoutId} onChange=${function (e) {
                  var val = e.target.value;
                  if (actions.setCfg) actions.setCfg(Object.assign({}, cfg, { layout: val }));
                }}>
                  ${layoutList.map(function (lObj) {
                    return html`<option key=${lObj.id} value=${lObj.id}>${lObj.name}</option>`;
                  })}
                </select>
              </label>
              ${activeLayoutObj && activeLayoutObj.desc ? html`<small className="mute" style=${{ display: 'block', marginTop: '3px' }}>${activeLayoutObj.desc}</small>` : null}
            </div>
          </div>
          <p className="mute">The board is a 2D grid of ${board.W} \u00d7 ${board.H} Units, sized to fit the deployment zones in the rules.</p>
        </div>

        <div className="two">
          ${setupP(0, state, actions)}
          ${setupP(1, state, actions)}
        </div>

        <div>
          <button className="go" disabled=${!(armyOk(arm, cfg, 0) && armyOk(arm, cfg, 1))}
            onClick=${function () { if (actions.lock) actions.lock(); }}>
            Lock armies and build map
          </button>
        </div>
      </div>
    </div>`;
  }

  /* ---- 2. Roll-Off Screen (renderRoll) ---- */

  function renderRoll(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    var roll = state.roll || { r: null, win: null, defender: null, note: '' };
    var ai = !!state.ai;
    var M = (WH.ui && WH.ui.modals) || {};

    var onRollClick = function () {
      if (actions.spin && actions.doRoll) actions.spin(actions.doRoll);
      else if (actions.doRoll) actions.doRoll();
    };

    var defPlayer = roll.defender;
    var attPlayer = defPlayer != null ? (1 - defPlayer) : null;

    return html`<div>
      ${renderHeader(html`1 Setup \u203a 2 Map Builder \u203a <b>3 Deployment Roll-off</b> \u203a 4 Deployment`, state, actions)}
      ${renderGlobalModals(params, false)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Roll Off for Deployment</h2>
          <p>
            Both players roll 1D6 (ties re-rolled). The winner chooses whether to <b>deploy first</b> or <b>deploy second</b>.
            Once both armies are deployed, you\u2019ll roll off for Turn 1 — <b>the winner goes first (no choice)</b>.
          </p>
          <div>${badge(0, '1D6', ai)}${badge(1, '1D6', ai)}</div>
          ${M.fxEl ? M.fxEl(params) : null}
          <div className="btns">
            <button className="go" onClick=${onRollClick}>Roll 1D6 each</button>
          </div>
          ${roll.r ? html`<div className="dice"><span className="tag0">A: ${roll.r[0]}</span> vs <span className="tag1">B: ${roll.r[1]}</span></div>` : null}
          ${roll.note ? html`<p>${roll.note}</p>` : null}
          ${roll.win !== null && roll.win !== undefined ? html`<div>
            <p>Player ${roll.win ? 'B' : 'A'} wins the roll-off and picks:</p>
            ${ai && roll.win === 1
              ? html`<p className="ok">Player B (AI) chose to deploy first; Player A deploys second.</p>`
              : html`<div className="btns">
                  <button className=${defPlayer === roll.win ? 'go' : ''}
                    onClick=${function () { if (actions.setRoll) actions.setRoll(Object.assign({}, roll, { defender: roll.win })); }}>
                    Deploy First
                  </button>
                  <button className=${defPlayer === (1 - roll.win) ? 'go' : ''}
                    onClick=${function () { if (actions.setRoll) actions.setRoll(Object.assign({}, roll, { defender: 1 - roll.win })); }}>
                    Deploy Second
                  </button>
                </div>`}
            ${defPlayer !== null && defPlayer !== undefined ? html`<div>
              <p className="mute">
                <b>Deploys 1st:</b> Player ${defPlayer ? 'B' : 'A'} \u00b7 <b>Deploys 2nd:</b> Player ${attPlayer ? 'B' : 'A'}. Placing a TITANIC unit skips your next deployment drop.
              </p>
              <button className="go" onClick=${function () { if (actions.begin) actions.begin(); }}>Begin Deployment</button>
            </div>` : null}
          </div>` : null}
        </div>
      </div>
    </div>`;
  }

  /* ---- 3. Load Transports Screen (renderLoad) ---- */

  function renderLoad(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var units = ctx.units || state.units || [];
    var cfg = state.cfg || (ctx && ctx.cfg) || { points: 1000 };
    var arm = ctx.arm || state.arm || [{}, {}];
    var lq = state.lq || {}, rq = state.rq || {}, ai = !!state.ai;
    var CAP = (WH.data && WH.data.CAP) || {};
    var R0 = WH.rules || {};
    var loadCtx = Object.assign({}, ctx, { arm: arm });
    var resCap = Math.floor((+cfg.points || 1000) * 0.50);

    var slotsOf = function (c, t) {
      return R0.transportSlots11e ? R0.transportSlots11e(c, t, loadCtx) : (c.models || []).length;
    };
    var used = function (t) {
      return units.filter(function (c) { return lq[c.id] === t.id; }).reduce(function (s, c) { return s + slotsOf(c, t); }, 0);
    };
    var cargoPtsOf = function (tId) {
      return units.filter(function (c) { return lq[c.id] === tId; }).reduce(function (s, c) { return s + (c.cost || 0); }, 0);
    };
    var resPtsOfSide = function (pIdx) {
      return units.reduce(function (sum, x) {
        if (x.p !== pIdx) return sum;
        var isAir = /Aircraft/i.test(x.kw || '') || x.status === 'reserves';
        var inTr = !!lq[x.id];
        if (inTr) {
          var trId = lq[x.id];
          if (rq[trId]) return sum + (x.cost || 0);
          return sum;
        }
        return (isAir || rq[x.id]) ? sum + (x.cost || 0) : sum;
      }, 0);
    };

    var togTransport = function (unit, t) {
      if (!actions.setLq || (!canUnitEmbark(unit, t, loadCtx) && lq[unit.id] !== t.id)) return;
      var embarking = lq[unit.id] !== t.id;
      if (embarking && rq[t.id] && resPtsOfSide(unit.p) - (rq[unit.id] ? unit.cost : 0) + unit.cost > resCap) {
        if (actions.setMsg) actions.setMsg('Cannot embark into a Reserved Transport: total Strategic Reserves would exceed ' + resCap + ' pts (50%).');
        return;
      }
      actions.setLq(function (q) {
        var n = Object.assign({}, q || {});
        if (n[unit.id] === t.id) delete n[unit.id];
        else n[unit.id] = t.id;
        return n;
      });
      if (embarking && rq[unit.id] && actions.setRq) {
        actions.setRq(function (r0) {
          var nr = Object.assign({}, r0 || {});
          delete nr[unit.id];
          return nr;
        });
      }
    };

    var togReserve = function (unit, modeVal) {
      if (!actions.setRq || /Aircraft|Fortification/i.test(unit.kw || '') || lq[unit.id]) return;
      var curOn = !!rq[unit.id];
      if (!curOn) {
        var addCost = (unit.cost || 0) + cargoPtsOf(unit.id);
        var usedNow = resPtsOfSide(unit.p);
        if (usedNow + addCost > resCap) {
          if (actions.setMsg) actions.setMsg('Strategic Reserves limit (20.01): max 50% (' + resCap + ' pts). Adding ' + unit.label + ' (' + addCost + ' pts) would exceed cap.');
          return;
        }
      }
      actions.setRq(function (r0) {
        var nr = Object.assign({}, r0 || {});
        if (curOn) delete nr[unit.id];
        else nr[unit.id] = modeVal || true;
        return nr;
      });
    };

    var filterMapByPlayer = function (src, keepP) {
      var out = {};
      Object.entries(src || {}).forEach(function (pair) {
        var found = units.find(function (x) { return x.id === pair[0]; });
        if (found && found.p === keepP) out[pair[0]] = pair[1];
      });
      return out;
    };

    var clearMine = function () {
      if (actions.setLq) actions.setLq(ai ? filterMapByPlayer(lq, 1) : {});
      if (actions.setRq) {
        var keepRq = ai ? filterMapByPlayer(rq, 1) : {};
        units.forEach(function (x) { if (/Aircraft/i.test(x.kw || '')) keepRq[x.id] = true; });
        actions.setRq(keepRq);
      }
    };

    var runAiFormations = function () {
      if (actions.aiDeclareFormations) actions.aiDeclareFormations();
    };

    var side = function (p) {
      var ts = units.filter(function (t) { return t.p === p && /Transport/.test(t.kw || '') && !/Aircraft/i.test(t.kw || ''); });
      var us = units.filter(function (x) { return x.p === p && /Infantry/.test(x.kw || '') && !/Mounted/.test(x.kw || ''); });
      var allSide = units.filter(function (x) { return x.p === p; });
      var lk = ai && p === 1;
      var usedResPts = resPtsOfSide(p);
      var isUm = arm[p] && arm[p].f === 'ultramarines';
      var umMasters = isUm ? allSide.filter(function (u0) { return u0.name === 'Uriel Ventris' || u0.ldr === 'Uriel Ventris' || u0.name === 'Marneus Calgar' || u0.ldr === 'Marneus Calgar'; }).length : 0;
      var umUsed = isUm ? allSide.filter(function (u0) { return rq[u0.id] === 'um_ds'; }).length : 0;

      return html`<div className="panel" key=${p}>
        <h2>${tag(p)} ${lk ? '(AI Declared Formations)' : ''}</h2>

        <div className="step" style=${{ borderLeft: '3px solid ' + (usedResPts > resCap ? 'var(--bad)' : 'var(--ok)'), marginBottom: '10px' }}>
          <div className="row">
            <b>1. Strategic Reserves &amp; Deep Strike (20.01)</b>
            <b className=${usedResPts > resCap ? 'bad' : 'ok'}>${usedResPts} / ${resCap} pts (50% max)</b>
          </div>
          <small className="mute" style=${{ display: 'block', marginBottom: '6px' }}>
            Declare all Reserves BEFORE Deployment begins. Aircraft must start in Reserves; Fortifications cannot enter Reserves.
          </small>
          ${allSide.map(function (unit) {
            var isAir = /Aircraft/i.test(unit.kw || '') || unit.status === 'reserves';
            var isFort = /Fortification/i.test(unit.kw || '');
            var inTrId = lq[unit.id];
            var inTr = inTrId ? units.find(function (z) { return z.id === inTrId; }) : null;
            var cargoCost = cargoPtsOf(unit.id);
            var totUnitPts = (unit.cost || 0) + cargoCost;
            var checked = !!(isAir || (inTr ? rq[inTr.id] : rq[unit.id]));
            var hasDS = !!(R0.hasDeepStrike11e && R0.hasDeepStrike11e(unit, loadCtx)) || rq[unit.id] === 'um_ds';
            var overCap = !checked && !inTr && (usedResPts + totUnitPts > resCap);
            var canGrantUmDs = isUm && !hasDS && /Infantry/i.test(unit.kw || '') && !inTr && umMasters > umUsed && !overCap && !lk;
            return html`<div key=${'res_' + unit.id} style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', padding: '2px 0' }}
              ...${hvProps(actions, { t: 'unit', id: unit.id }, 1)}>
              <label style=${{ margin: 0, flex: 1 }}>
                <input type="checkbox" checked=${checked}
                  disabled=${lk || isAir || isFort || !!inTr || overCap}
                  onChange=${function () { togReserve(unit, true); }}/>
                ${' '}<b>${unit.label}</b>
                <small className="mute">
                  ${' '} (${totUnitPts} pts${cargoCost ? ' incl. cargo' : ''})
                  ${isAir ? ' \u00b7 [Aircraft \u2014 Mandatory Reserves]' : ''}
                  ${isFort ? ' \u00b7 [Fortification \u2014 Cannot Reserve]' : ''}
                  ${hasDS ? ' \u00b7 [Deep Strike]' : ''}
                  ${inTr ? (' \u00b7 Embarked in ' + inTr.label) : ''}
                  ${overCap ? ' \u00b7 exceeds 50% cap' : ''}
                </small>
              </label>
              ${canGrantUmDs && !checked ? html`<button style=${{ fontSize: '11px', padding: '1px 6px' }}
                onClick=${function () { togReserve(unit, 'um_ds'); }}>Master of Fleet (Deep Strike)</button>` : null}
            </div>`;
          })}
        </div>

        <div className="step">
          <b>2. Transport Embarkations (18.01)</b>
          ${ts.length
            ? ts.map(function (t) {
                var cap = CAP[t.name] || 0;
                return html`<div key=${t.id} style=${{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid var(--line)' }}>
                  <div style=${{ padding: '2px 0', cursor: 'help' }} ...${hvProps(actions, { t: 'unit', id: t.id }, 1)}>
                    <b>${t.label}</b> <small className="mute">(${used(t)} / ${cap} capacity used${rq[t.id] ? ' \u00b7 In Strategic Reserves' : ''})</small>
                  </div>
                  ${us.map(function (unit) {
                    var here = lq[unit.id] === t.id;
                    var other = !!lq[unit.id] && !here;
                    var incompat = !canUnitEmbark(unit, t, loadCtx);
                    var uSlots = slotsOf(unit, t);
                    var mCnt = (unit.models || []).length;
                    var over = !here && used(t) + uSlots > cap;
                    var slotNote = uSlots !== mCnt ? (' (' + uSlots + ' slots)') : '';
                    var note = other ? ', in another Transport' : incompat ? ', incompatible' : over ? ', full' : '';
                    return html`<label key=${unit.id} ...${hvProps(actions, { t: 'unit', id: unit.id, trId: t.id }, 1)}>
                      <input type="checkbox" checked=${here} disabled=${lk || other || incompat || over}
                        onChange=${function () { togTransport(unit, t); }}/>
                      ${' '}${unit.label}
                      <small className="mute"> ${mCnt} model${mCnt > 1 ? 's' : ''}${slotNote}${note}</small>
                    </label>`;
                  })}
                </div>`;
              })
            : html`<p className="mute" style=${{ margin: '4px 0 0' }}>No Transports in this army.</p>`}
        </div>
      </div>`;
    };

    return html`<div>
      ${renderHeader(html`1 Setup \u203a 2 Map Builder \u203a 3 Deployment Roll-off \u203a <b>4 Declare Battle Formations</b> \u203a 5 Deployment`, state, actions)}
      ${renderGlobalModals(params, true)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Step 4: Declare Battle Formations (18.01 &amp; 20.01)</h2>
          <p>Before deploying any models, both commanders declare which units start in <b>Strategic Reserves / Deep Strike</b> (up to 50% of the battle points limit) and which Infantry squads start embarked inside <b>Transports</b>.</p>
          <div className="btns">
            <button onClick=${clearMine}>Clear my choices</button>
            ${ai ? html`<button onClick=${runAiFormations}>Re-run AI Battle Formations</button>` : null}
          </div>
        </div>
        <div className="two">
          ${side(0)}
          ${side(1)}
        </div>
        <div>
          <button className="go" onClick=${function () { if (actions.confirmLoad) actions.confirmLoad(); }}>
            Confirm Battle Formations &amp; Begin Deployment
          </button>
        </div>
      </div>
    </div>`;
  }

  WH.ui.prebattle = {
    FACTION_ALLIANCES: FACTION_ALLIANCES,
    isSpaceMarineFaction: isSpaceMarineFaction,
    classifyFactionAlliance: classifyFactionAlliance,
    groupFactionsByAlliance: groupFactionsByAlliance,
    UNIT_CATEGORIES: UNIT_CATEGORIES,
    classifyUnit: classifyUnit,
    groupUnitsByCategory: groupUnitsByCategory,
    renderSetup: renderSetup,
    renderRoll: renderRoll,
    renderLoad: renderLoad,
    setupP: setupP,
    sqCard: sqCard,
    SquadCard: SquadCard,
    LoadoutComparisonModal: LoadoutComparisonModal,
    leadUI: leadUI,
    ptsOf: ptsOf,
    dpOf: dpOf,
    armyOk: armyOk,
    sqN: sqN,
    sqC: sqC,
    maxMult: maxMult
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
