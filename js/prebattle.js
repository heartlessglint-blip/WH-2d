(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);

  function unpack(params) {
    var p = params || {};
    return { state: p.state || {}, ctx: p.ctx || {}, actions: p.actions || {} };
  }

  function tag(p) {
    var M = WH.ui && WH.ui.modals;
    return M && typeof M.tag === 'function'
      ? M.tag(p)
      : html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`;
  }

  function badge(p, t, ai) {
    var M = WH.ui && WH.ui.modals;
    if (M && typeof M.badge === 'function') return M.badge(p, t, ai);
    var label = 'PLAYER ' + (p ? 'B' : 'A') + (ai ? (p ? ' (AI)' : ' (YOU)') : '');
    return html`<div className=${'badge b' + p}>${label} ROLLING${t ? ': ' + t : ''}</div>`;
  }

  var _pbHoverTimer = null;
  var _pbHoverKey = null;

  function hoverKeyOf(d) {
    if (!d) return '';
    if (d.t === 'det') return 'det:' + d.f + ':' + d.d;
    if (d.t === 'def') return 'def:' + d.f + ':' + d.i + ':' + d.p;
    return d.t === 'unit' ? 'unit:' + d.id : JSON.stringify(d);
  }

  function getHoverProps(actions, d, k, state) {
    if (!actions || typeof actions.hv !== 'function') return {};
    var raw = actions.hv(d, k);
    if (!raw || typeof raw !== 'object') return {};
    var hKey = hoverKeyOf(d), cardRef = state && state.cardRef;
    if (WH.ui && typeof WH.ui.fastHover === 'function') return WH.ui.fastHover(raw, hKey, cardRef);

    var clearT = function () { if (_pbHoverTimer) { clearTimeout(_pbHoverTimer); _pbHoverTimer = null; } };
    return {
      onMouseEnter: function (e) {
        if (!raw.onMouseEnter) return;
        var cx = e.clientX, cy = e.clientY, ct = e.currentTarget, tg = e.target;
        clearT();
        if (_pbHoverKey === hKey) return;
        _pbHoverTimer = setTimeout(function () {
          _pbHoverTimer = null;
          _pbHoverKey = hKey;
          raw.onMouseEnter({ clientX: cx, clientY: cy, currentTarget: ct, target: tg });
        }, 55);
      },
      onMouseMove: function (e) {
        var el = cardRef && cardRef.current;
        if (!el || !el.style) return;
        var iw = global.innerWidth || 1280, ih = global.innerHeight || 800;
        var w = el.offsetWidth || 340, h = el.offsetHeight || 360;
        el.style.left = ((e.clientX + 18 + w > iw - 8) ? Math.max(8, e.clientX - w - 18) : Math.max(8, e.clientX + 18)) + 'px';
        el.style.top = ((e.clientY + 18 + h > ih - 8) ? Math.max(8, e.clientY - Math.min(h, e.clientY - 8) - 12) : Math.max(8, e.clientY + 18)) + 'px';
      },
      onMouseLeave: function (e) {
        clearT();
        if (_pbHoverKey !== null) {
          _pbHoverKey = null;
          if (raw.onMouseLeave) raw.onMouseLeave(e);
        }
      },
      onMouseDown: clearT
    };
  }

  function renderHeader(crumbsEl, state, actions) {
    var hoverOn = state.hoverOn !== false;
    return html`<header>
      <h1>Warhammer 40k \u2013 11th Edition Simulator</h1>
      <span className="crumbs">${crumbsEl}</span>
      <button style=${{ marginLeft: 'auto' }} aria-pressed=${hoverOn} className=${hoverOn ? 'go' : ''}
        title="Show or hide the unit info card that appears when you hover a unit"
        onClick=${function () { if (actions.setHoverOn) actions.setHoverOn(function (v) { return !v; }); }}>Unit hover info: ${hoverOn ? 'ON' : 'OFF'}</button>
      <button style=${{ marginLeft: '6px' }} onClick=${function () { if (actions.setShowHelp) actions.setShowHelp(true); }}>Help / Glossary</button>
      <button style=${{ marginLeft: '6px' }} onClick=${function () {
        var fn = (WH.tests && WH.tests.run11eSelfTests) || global.run11eSelfTests;
        if (actions.setTestRep && typeof fn === 'function') actions.setTestRep(fn());
      }}>Self-Test</button>
    </header>`;
  }

  function renderGlobalModals(params, includeCard) {
    var M = (WH.ui && WH.ui.modals) || {};
    return html`${M.helpModal ? M.helpModal(params) : null}${M.testModal ? M.testModal(params) : null}${includeCard && M.cardEl ? M.cardEl(params) : null}`;
  }

  /* ---- Army & Squad Math Helpers ---- */

  function maxMult(u) { return (u && WH.data && WH.data.MAXM && WH.data.MAXM[u.name]) || 1; }

  function sqN(u, m) {
    var sz = u && WH.data && WH.data.SZ && WH.data.SZ[u.name];
    return sz && sz[m - 1] ? sz[m - 1][0] : (u ? u.n * m : 0);
  }

  function sqC(u, m) {
    var sz = u && WH.data && WH.data.SZ && WH.data.SZ[u.name];
    return sz && sz[m - 1] ? sz[m - 1][1] : (u ? u.cost * m : 0);
  }

  function dpOf(a) {
    var DPC = (WH.data && WH.data.DPC) || {};
    return ((a && a.dets) || []).reduce(function (s, d) { return s + (DPC[d] || 1); }, 0);
  }

  function ptsOf(arm, p) {
    var side = arm && arm[p], fac = side && WH.factions && WH.factions[side.f];
    if (!fac) return 0;
    var units = fac.units || [];
    return (side.squads || []).reduce(function (s, q) {
      var u = units[q.uIdx];
      return u ? s + sqC(u, q.mult) : s;
    }, 0);
  }

  function armyOk(arm, cfg, p) {
    var t = ptsOf(arm, p), side = arm && arm[p];
    var secOk = !side || side.secMode !== 'fixed' || (Array.isArray(side.fixedSecs) && side.fixedSecs.length === 2);
    return !!(side && t > 0 && t <= cfg.points && (side.dets || []).length >= 1 && dpOf(side) <= cfg.dp && secOk);
  }

  function getFactionAIEntries(factionId) {
    var raw = Object.entries((WH.aiProfiles && WH.aiProfiles[factionId]) || {});
    var nonDefault = raw.filter(function (e) { return e[0] !== 'default'; });
    return nonDefault.length ? nonDefault : raw;
  }

  function canUnitEmbark(u, transport, ctx) {
    if (!u || !transport || !/Infantry/.test(u.kw || '') || /Mounted/.test(u.kw || '')) return false;
    var R = WH.rules || {}, arm = (ctx && ctx.arm) || [], fid = arm[u.p] && arm[u.p].f;
    var fh = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    if (fh && typeof fh.canEmbark === 'function') return !!fh.canEmbark(u, transport, ctx);
    return !(transport.name === 'Chaos Rhino' && /Terminator/.test(u.kw || ''));
  }

  function hasRosterBuilder() { return !!(WH.roster && typeof WH.roster.buildArmy === 'function'); }
  function hasRosterPreset(fid, pid) { return !!(WH.roster && typeof WH.roster.getPreset === 'function' && WH.roster.getPreset(fid, pid)); }

  function autoBuildSide(p, factionId, profileId, cfgObj, actions, opts) {
    if (!hasRosterBuilder() || !actions || typeof actions.upd !== 'function') return null;
    var built = WH.roster.buildArmy(factionId, profileId, cfgObj, opts);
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
        f: cur.f || '', squads: [], dets: [], att: {}, plague: cur.plague,
        secMode: cur.secMode || 'tactical', fixedSecs: cur.fixedSecs || ['assassination', 'engage_all_fronts'],
        aiProfile: cur.aiProfile, autoBuilt: false
      };
    });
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

  var CORE_CHAFF_RE = /^(Gretchin|Death Guard Cultists|Poxwalkers|Nurglings|Prosecutors|Witchseekers)$/;

  function isArtilleryDatasheet(u, fac) {
    if (!u) return false;
    var kw = u.kw || '', nm = u.name || '', D = WH.data || {};
    if (/\bArtillery\b/i.test(kw) || (fac && fac.aiRole && fac.aiRole[nm] === 'artillery') ||
        (fac && fac.roles && Array.isArray(fac.roles.artillery) && fac.roles.artillery.indexOf(nm) >= 0) ||
        (D.ROLE_ARTILLERY_11E && D.ROLE_ARTILLERY_11E.has && D.ROLE_ARTILLERY_11E.has(nm))) return true;
    var ws = (WH.weapons && WH.weapons[nm]) || [];
    return ws.some(function (w) { return w.t === 'r' && /\b(IND|Indirect)\b/i.test(w.kw || ''); }) &&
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
    if (/\b(Walker|Monster)\b/i.test(kw)) return 'walkers';
    if (/\bTransport\b/i.test(kw) && !/\bTitanic\b/i.test(kw)) return 'transports';
    if (/\bVehicle\b/i.test(kw)) return 'tanks';
    if (/\b(Mounted|Beast|Cavalry)\b/i.test(kw)) return 'mounted';
    if (/\b(Battleline|Swarm)\b/i.test(kw) || CORE_CHAFF_RE.test(nm) || ((u.n || 1) >= 10 && (u.cost / u.n) <= 7)) return 'infantry';
    return 'elites';
  }

  function unitSubSortRank(entry, catId) {
    var kw = (entry.u && entry.u.kw) || '';
    if (catId === 'characters') return /\bEpic Hero\b/i.test(kw) ? 0 : (/\bOfficer\b/i.test(kw) ? 1 : 2);
    if (catId === 'infantry') return /\bBattleline\b/i.test(kw) ? 0 : 1;
    if (catId === 'transports') return (entry.u.cost || 0) <= 130 ? 0 : 1;
    return 0;
  }

  function groupUnitsByCategory(fac) {
    var buckets = {};
    ((fac && fac.units) || []).forEach(function (u, i) {
      var cid = classifyUnit(u, fac);
      (buckets[cid] = buckets[cid] || []).push({ u: u, i: i, catId: cid });
    });
    return UNIT_CATEGORIES
      .filter(function (c) { return buckets[c.id] && buckets[c.id].length; })
      .map(function (c) {
        return {
          id: c.id,
          label: c.label,
          items: buckets[c.id].slice().sort(function (a, b) {
            return (unitSubSortRank(a, c.id) - unitSubSortRank(b, c.id)) || (a.i - b.i);
          })
        };
      });
  }

  function DatasheetCatalog(props) {
    var useState = global.React.useState;
    var _cat = useState('all'), activeCat = _cat[0], setActiveCat = _cat[1];
    var _q = useState(''), query = _q[0], setQuery = _q[1];

    var p = props.p, fac = props.fac, side = props.side, state = props.state, actions = props.actions;
    var D = WH.data || {}, SZ = D.SZ || {}, CAP = D.CAP || {};
    var groups = groupUnitsByCategory(fac);
    var effCat = groups.some(function (g) { return g.id === activeCat; }) ? activeCat : 'all';
    var qTrim = (query || '').trim().toLowerCase();

    var visibleGroups = groups
      .filter(function (g) { return effCat === 'all' || g.id === effCat; })
      .map(function (g) {
        return !qTrim ? g : {
          id: g.id, label: g.label,
          items: g.items.filter(function (e) {
            return (e.u.name || '').toLowerCase().indexOf(qTrim) >= 0 || (e.u.kw || '').toLowerCase().indexOf(qTrim) >= 0;
          })
        };
      })
      .filter(function (g) { return g.items.length > 0; });

    return html`<div>
      <div className="btns" style=${{ marginBottom: '6px', alignItems: 'center', gap: '4px' }}>
        <button className=${effCat === 'all' ? 'go' : ''} style=${{ fontSize: '12px', padding: '2px 7px' }}
          onClick=${function () { setActiveCat('all'); }}>All (${(fac.units || []).length})</button>
        ${groups.map(function (g) {
          return html`<button key=${g.id} className=${effCat === g.id ? 'go' : ''}
            style=${{ fontSize: '12px', padding: '2px 7px' }}
            onClick=${function () { setActiveCat(effCat === g.id ? 'all' : g.id); }}>${g.label} (${g.items.length})</button>`;
        })}
        <input type="search" placeholder="Filter units\u2026" value=${query}
          style=${{ marginLeft: 'auto', maxWidth: '150px', padding: '2px 6px', fontSize: '12px' }}
          onChange=${function (e) { setQuery(e.target.value); }}/>
      </div>

      ${visibleGroups.length
        ? visibleGroups.map(function (g) {
            return html`<div key=${g.id} style=${{ marginBottom: '10px' }}>
              <div className="sans" style=${{
                fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.04em',
                borderBottom: '1px solid rgba(128, 128, 128, 0.3)', padding: '4px 0 2px', marginBottom: '4px', opacity: 0.9
              }}>${g.label}:</div>
              ${g.items.map(function (entry) {
                var u = entry.u, i = entry.i, kw = u.kw || '';
                var isEpic = /\bEpic Hero\b/i.test(kw), isBl = /\bBattleline\b/i.test(kw), capVal = CAP[u.name] || 0;
                var addedCnt = (side.squads || []).filter(function (sq) { return sq.uIdx === i; }).length;
                var multNote = SZ[u.name] && SZ[u.name].length > 1
                  ? ', or ' + SZ[u.name].slice(1).map(function (t) { return t[0] + ' models (' + t[1] + ' pts)'; }).join(' / ')
                  : (maxMult(u) > 1 ? ', up to ' + maxMult(u) + 'x' : '');
                var tags = [].concat(isEpic ? ['Named Epic Hero'] : [], isBl ? ['Battleline'] : [], capVal ? ['carries ' + capVal] : []);

                return html`<div className="row" key=${i} style=${{ paddingLeft: '6px' }}
                  ...${getHoverProps(actions, { t: 'def', f: side.f, i: i, p: p }, undefined, state)}>
                  <span>
                    ${u.name}
                    ${addedCnt > 0 ? html` <span className="chip y" style=${{ padding: '0 5px', fontSize: '11px' }}>\u00d7${addedCnt}</span>` : null}
                    <small className="mute"> ${u.n} model${u.n > 1 ? 's' : ''}, ${u.cost} pts${multNote}${tags.length ? ' \u00b7 ' + tags.join(' \u00b7 ') : ''}</small>
                  </span>
                  <span>
                    <button disabled=${isEpic && addedCnt > 0} onClick=${function () { if (actions.addSq) actions.addSq(p, i); }}>+ Add</button>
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
    var units = (fac && fac.units) || [], buckets = {};
    squads.forEach(function (q) {
      var cid = classifyUnit(units[q.uIdx], fac);
      (buckets[cid] = buckets[cid] || []).push(q);
    });
    return UNIT_CATEGORIES
      .filter(function (c) { return buckets[c.id] && buckets[c.id].length; })
      .map(function (c) {
        return html`<div key=${'sqg-' + c.id} style=${{ marginBottom: '8px' }}>
          <div className="sans mute" style=${{ fontWeight: 700, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.04em', margin: '4px 0 3px' }}>
            ${c.label} (${buckets[c.id].length})
          </div>
          ${buckets[c.id].map(function (q) { return sqCard(p, q, arm, actions); })}
        </div>`;
      });
  }

  /* ---- 1. Setup Screen (leadUI, sqCard, setupP, renderSetup) ---- */

  function leadUI(p, arm, actions) {
    var F = WH.factions || {}, EPIC = (WH.data && WH.data.EPIC) || {}, SZ = (WH.data && WH.data.SZ) || {};
    var a = arm[p], fac = F[a.f];
    if (!fac) return null;

    var U = fac.units || [];
    var cp = (a.squads || []).map(function (q) {
      var ks = a.squads.filter(function (z) { return z.uIdx === q.uIdx; });
      return { key: q.uid, u: U[q.uIdx], k: ks.indexOf(q), c: ks.length, q: q };
    }).filter(function (x) { return !!x.u; });

    var nm = function (x) {
      var sfx = SZ[x.u.name] ? ' (' + sqN(x.u, x.q.mult) + ' models)' : (x.q.mult > 1 ? ' \u00d7' + x.q.mult : '');
      return x.u.name + (x.c > 1 ? ' #' + (x.k + 1) : '') + sfx;
    };
    var att = a.att || {}, hasEpicKey = function (n) { return Object.prototype.hasOwnProperty.call(EPIC, n); };
    var ls = cp.filter(function (x) { return hasEpicKey(x.u.name) || (/Character/.test(x.u.kw) && /Infantry/.test(x.u.kw) && !/Epic Hero/.test(x.u.kw)); });
    var epicLists = Object.values(EPIC);
    var bs = cp.filter(function (x) {
      return (/Infantry/.test(x.u.kw) && !/Character/.test(x.u.kw)) ||
        epicLists.some(function (list) { return Array.isArray(list) && list.indexOf(x.u.name) >= 0; });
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
        if (hasEpicKey(l.u.name) && (!Array.isArray(EPIC[l.u.name]) || !EPIC[l.u.name].length)) {
          return html`<div key=${l.key}>${nm(l)}: (cannot attach to a unit)</div>`;
        }
        var validBg = bs.filter(function (b) {
          return b.key !== l.key &&
            (!hasEpicKey(l.u.name) || EPIC[l.u.name].indexOf(b.u.name) >= 0) &&
            (att[l.key] === b.key || attachedVals.indexOf(b.key) < 0);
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
            ${validBg.map(function (b) { return html`<option key=${b.key} value=${b.key}>${nm(b)}</option>`; })}
          </select>
        </label>`;
      })}
    </div>`;
  }

  function sqCard(p, q, arm, actions) {
    var F = WH.factions || {}, WP = WH.weapons || {}, D = WH.data || {};
    var ALT = D.ALT || {}, SZ = D.SZ || {};
    var PW = WH.PW || function (s) { return { n: s }; };
    var pf = (WH.rules && WH.rules.pf) || function (x) { return typeof x === 'string' ? x : (x && x.n) || ''; };

    var a = arm[p], fac = F[a.f];
    if (!fac || !fac.units[q.uIdx]) return null;

    var u = fac.units[q.uIdx], mm = maxMult(u), n = sqN(u, q.mult), A = ALT[u.name] || {};
    var so = (A.sq || []).find(function (o) { return o.n === q.loadout; });
    var ks = a.squads.filter(function (z) { return z.uIdx === q.uIdx; }), sp = q.spec || {};
    var adjSpec = function (name, delta) {
      if (!actions.setSq) return;
      actions.setSq(p, q.uid, function (z) {
        var nx = Object.assign({}, z.spec || {});
        nx[name] = (nx[name] || 0) + delta;
        return Object.assign({}, z, { spec: nx });
      });
    };

    return html`<div className="sqc" key=${q.uid}>
      <div className="row">
        <b>${u.name}${ks.length > 1 ? ' #' + (ks.indexOf(q) + 1) : ''}</b>
        <button onClick=${function () { if (actions.delSq) actions.delSq(p, q.uid); }}>Remove</button>
      </div>
      <div className="sans" style=${{ margin: '4px 0' }}>
        ${mm > 1
          ? Array.from({ length: mm }, function (_, i) { return i + 1; }).map(function (m) {
              return html`<button key=${m} className=${q.mult === m ? 'go' : ''}
                onClick=${function () { if (actions.setSq) actions.setSq(p, q.uid, function (z) { return Object.assign({}, z, { mult: m }); }); }}>
                ${SZ[u.name] ? sqN(u, m) + ' models' : m + 'x'}
              </button>`;
            })
          : html`<small className="mute">1x only</small>`}
        <b> ${SZ[u.name] ? '' : q.mult + 'x = '}${n} model${n > 1 ? 's' : ''}, ${sqC(u, q.mult)} pts</b>
      </div>
      ${A.sq || A.md ? html`<div className="cust">
        ${A.sq ? html`<div>
          <label>Whole-Squad weapons
            <select value=${q.loadout || ''} onChange=${function (e) {
              var val = e.target.value;
              if (actions.setSq) actions.setSq(p, q.uid, function (z) { return Object.assign({}, z, { loadout: val }); });
            }}>
              <option value="">Default: ${(WP[u.name] || []).map(function (w) { return w.n; }).join(', ')}</option>
              ${A.sq.map(function (o) { return html`<option key=${o.n} value=${o.n}>${o.n}</option>`; })}
            </select>
          </label>
          ${so ? html`<small className="mute">
            ${so.w.map(function (x) { return PW(x).n + ' (' + pf(x) + ')'; }).join('; ')}${so.dW ? '. +' + so.dW + ' W per model' : ''}${so.ninv ? '. Loses its Invulnerable Save' : ''}.
          </small>` : null}
        </div>` : null}
        ${(A.md || []).map(function (g) {
          var cap = g.cap * q.mult, used = g.o.reduce(function (t, o) { return t + (sp[o.n] || 0); }, 0);
          var rem = Math.max(0, n - used);
          return html`<div key=${g.g}>
            <small className="mute">${g.g}: ${used} / ${cap} (${g.cap} per 1x). The other ${rem} model${rem === 1 ? '' : 's'} keep the default weapon.</small>
            ${g.o.map(function (o) {
              return html`<div className="row" key=${o.n}>
                <span>${o.n} <small className="mute">${o.w.map(pf).join('; ')}</small></span>
                <span className="sans">
                  <button disabled=${!sp[o.n]} onClick=${function () { adjSpec(o.n, -1); }}>\u2212</button>
                  ${' '}${sp[o.n] || 0}${' '}
                  <button disabled=${used >= cap} onClick=${function () { adjSpec(o.n, 1); }}>+</button>
                </span>
              </div>`;
            })}
          </div>`;
        })}
      </div>` : null}
    </div>`;
  }

  function setupP(p, state, actions) {
    var F = WH.factions || {}, D = WH.data || {}, ARMYRULE = D.ARMYRULE || {}, DPC = D.DPC || {};
    var arm = state.arm || [{ f: '', squads: [], dets: [] }, { f: '', squads: [], dets: [] }];
    var cfg = state.cfg || { points: 1000, dp: 2, map: 'dow' };
    var a = arm[p] || { f: '', squads: [], dets: [] };
    var factionList = Object.values(F);
    var fac = F[a.f] || factionList[0] || { id: a.f, name: a.f, dets: [], units: [] };
    var t = ptsOf(arm, p), valid = armyOk(arm, cfg, p), armyRule = ARMYRULE[a.f];

    var ai = !!state.ai, rosterReady = hasRosterBuilder(), sideProfiles = getFactionAIEntries(a.f);
    var sideProfileId = a.aiProfile || (p === 1 ? state.aiProfile : '') || (sideProfiles[0] && sideProfiles[0][0]) || 'default';
    var sideHasPreset = hasRosterPreset(a.f, sideProfileId);
    var hasAnyPicks = (a.squads || []).length > 0 || (a.dets || []).length > 0;
    var fixedPool = (WH.rules && WH.rules.SEC_CARDS_11E ? WH.rules.SEC_CARDS_11E.filter(function (c) { return c.fixedOk; }) : []);
    var chosenFixed = Array.isArray(a.fixedSecs) ? a.fixedSecs : ['assassination', 'engage_all_fronts'];

    var onFactionChange = function (e) {
      var nextF = e.target.value;
      var entries = getFactionAIEntries(nextF);
      var defProf = entries.length ? entries[0][0] : 'default';
      if (p === 1 && ai && rosterReady) {
        autoBuildSide(1, nextF, defProf, cfg, actions, { variety: false });
        return;
      }
      if (actions.upd) actions.upd(p, function () { return { f: nextF, squads: [], dets: [], att: {}, aiProfile: defProf, autoBuilt: false }; });
      if (p === 1 && actions.setAiProfile) actions.setAiProfile(defProf);
    };

    var statusMsg = valid ? '\u2013 valid'
      : t > cfg.points ? '\u2013 over the points limit'
      : dpOf(a) > cfg.dp ? '\u2013 over the DP limit (' + dpOf(a) + '/' + cfg.dp + ' DP)'
      : a.secMode === 'fixed' && chosenFixed.length !== 2 ? '\u2013 select exactly 2 Fixed Secondary Missions'
      : '\u2013 needs units and at least 1 detachment (max ' + cfg.dp + ' DP)';

    return html`<div className="panel" key=${p}>
      <h2>${tag(p)} army</h2>
      <label>Faction
        <select value=${a.f} onChange=${onFactionChange}>
          ${factionList.map(function (fObj) { return html`<option key=${fObj.id} value=${fObj.id}>${fObj.name}</option>`; })}
        </select>
      </label>

      ${rosterReady ? html`<div className="step" style=${{ marginTop: '6px' }}>
        ${!(p === 1 && ai) && sideProfiles.length ? html`<label>Quick-Build Style
          <select value=${sideProfileId} onChange=${function (e) {
            var pid = e.target.value;
            if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { aiProfile: pid }); });
            if (p === 1 && actions.setAiProfile) actions.setAiProfile(pid);
          }}>
            ${sideProfiles.map(function (entry) { return html`<option key=${entry[0]} value=${entry[0]}>${(entry[1] && entry[1].label) || entry[0]}</option>`; })}
          </select>
        </label>` : null}
        <div className="btns" style=${{ marginTop: '4px' }}>
          <button className=${!valid ? 'go' : ''}
            onClick=${function () { autoBuildSide(p, a.f, sideProfileId, cfg, actions, { variety: false }); }}>
            ${p === 1 && ai ? 'Auto-Build AI Army' : 'Auto-Build Starter Army'}
          </button>
          <button disabled=${!hasAnyPicks} onClick=${function () { clearSide(p, a, actions); }}>Clear</button>
        </div>
        <small className="mute">
          ${a.autoBuilt
            ? ('Auto-built (' + (sideHasPreset ? 'curated tournament preset' : 'procedural builder') + '). You can still customize any unit below.')
            : (sideHasPreset ? 'Curated tournament preset available for this style.' : 'Procedural auto-builder will match this playstyle\u2019s detachments & roles.')}
        </small>
      </div>` : null}

      ${a.f === 'deathguard' ? html`<label>Chosen plague (selected before battle)
        <select value=${a.plague || 'Skullsquirm Blight'} onChange=${function (e) {
          var val = e.target.value;
          if (actions.upd) actions.upd(p, function (x) { return Object.assign({}, x, { plague: val }); });
        }}>
          ${['Skullsquirm Blight', 'Rattlejoint Ague', 'Scabrous Soulrot'].map(function (z) { return html`<option key=${z} value=${z}>${z}</option>`; })}
        </select>
      </label>` : null}

      ${armyRule ? html`<div className="step">
        <b>Army rule: ${armyRule.t}</b><br/>
        <small>${armyRule.d}</small>
        ${(armyRule.l || []).map(function (pair) {
          var chosen = a.f === 'deathguard' && (a.plague === pair[0] || (!a.plague && pair[0] === 'Skullsquirm Blight'));
          return html`<div key=${pair[0]} style=${{ marginTop: 4, fontWeight: chosen ? 700 : 400 }}>
            <small><b>${pair[0]}${chosen ? ' (chosen)' : ''}:</b> ${pair[1]}</small>
          </div>`;
        })}
      </div>` : null}

      <h3>Detachments (${dpOf(a)}/${cfg.dp} DP)</h3>
      ${(fac.dets || []).map(function (d) {
        return html`<label key=${d} ...${getHoverProps(actions, { t: 'det', d: d, f: a.f }, undefined, state)}>
          <input type="checkbox" checked=${(a.dets || []).indexOf(d) >= 0} onChange=${function () {
            if (actions.upd) {
              actions.upd(p, function (x) {
                var cur = x.dets || [];
                var next = cur.indexOf(d) >= 0 ? cur.filter(function (y) { return y !== d; }) : cur.concat([d]);
                return Object.assign({}, x, { dets: next, autoBuilt: false });
              });
            }
          }}/> ${d} (${DPC[d] || 1} DP)
        </label>`;
      })}

      <h3>Secondary Missions (Chapter Approved 2026\u201327)</h3>
      <div className="step" style=${{ marginBottom: '8px' }}>
        <label>Mission Mode
          <select value=${a.secMode || 'tactical'} onChange=${function (e) {
            var mode = e.target.value;
            if (actions.upd) {
              actions.upd(p, function (x) {
                return Object.assign({}, x, {
                  secMode: mode,
                  fixedSecs: Array.isArray(x.fixedSecs) && x.fixedSecs.length ? x.fixedSecs : ['assassination', 'engage_all_fronts']
                });
              });
            }
          }}>
            <option value="tactical">Tactical Missions (18-card deck \u2014 draw 2 per Command Phase, +1 CP discard)</option>
            <option value="fixed">Fixed Missions (choose 2 active all battle \u2014 max 20 VP per card)</option>
          </select>
        </label>
        ${a.secMode === 'fixed'
          ? html`<div style=${{ marginTop: '6px' }}>
              <small className=${chosenFixed.length === 2 ? 'ok' : 'bad'}>Select exactly 2 Fixed Missions (${chosenFixed.length}/2 chosen):</small>
              ${fixedPool.map(function (fc) {
                var checked = chosenFixed.indexOf(fc.k) >= 0;
                return html`<label key=${fc.k} style=${{ marginTop: '3px' }}>
                  <input type="checkbox" checked=${checked} disabled=${!checked && chosenFixed.length >= 2} onChange=${function () {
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
            </div>`
          : html`<small className="mute">All 18 Chapter Approved 2026\u201327 cards shuffled into your deck (up to 15 VP/round, 45 VP max).</small>`}
      </div>

      <h3>Datasheets</h3>
      <${DatasheetCatalog} key=${a.f} p=${p} fac=${fac} side=${a} state=${state} actions=${actions} />

      <h3>Your squads (${(a.squads || []).length})</h3>
      ${renderGroupedSquads(p, arm, fac, actions)}

      ${leadUI(p, arm, actions)}
      <h3 className=${t > cfg.points || dpOf(a) > cfg.dp ? 'bad' : valid ? 'ok' : ''}>${t} / ${cfg.points} pts ${statusMsg}</h3>
    </div>`;
  }

  function renderSetup(params) {
    var u = unpack(params), state = u.state, ctx = u.ctx, actions = u.actions;
    var cfg = state.cfg || { points: 1000, dp: 2, map: 'dow' };
    var arm = state.arm || [{ f: '', squads: [], dets: [] }, { f: '', squads: [], dets: [] }];
    var ai = !!state.ai;
    var MAPI = WH.mapsAPI || {};
    var board = ctx.board || state.board || (MAPI.boardForPoints ? MAPI.boardForPoints(cfg.points) : { W: 44, H: 60 });
    var tiers = MAPI.BOARD_TIERS || {};
    var tierList = Object.values(tiers).sort(function (a, b) { return a.points - b.points; });
    var mapList = Object.values(WH.maps || {});

    var p1Side = arm[1] || { f: '', squads: [], dets: [] }, p1Faction = p1Side.f || '';
    var aiProfiles = getFactionAIEntries(p1Faction);
    var activeProfileId = p1Side.aiProfile || state.aiProfile || (aiProfiles[0] && aiProfiles[0][0]) || '';
    var rosterReady = hasRosterBuilder(), p1HasPreset = hasRosterPreset(p1Faction, activeProfileId);

    var syncAiIfAuto = function (nextCfg, pid) {
      if (ai && rosterReady && (p1Side.autoBuilt || !(p1Side.squads && p1Side.squads.length))) {
        autoBuildSide(1, p1Faction, pid || activeProfileId, nextCfg || cfg, actions, { variety: false });
        return true;
      }
      return false;
    };

    return html`<div>
      ${renderHeader(html`<b>1 Setup</b> \u203a 2 Roll-off \u203a 3 Deployment`, state, actions)}
      ${renderGlobalModals(params, true)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Match initialization</h2>
          <div className="two">
            <label>Points limit
              <select value=${cfg.points} onChange=${function (e) {
                var nextPts = +e.target.value;
                var tierObj = tiers[nextPts] || (MAPI.boardForPoints ? MAPI.boardForPoints(nextPts) : null);
                var nextDp = (tierObj && tierObj.dp) || (nextPts === 500 ? 1 : nextPts === 2000 ? 3 : 2);
                if (actions.setTier) actions.setTier(nextPts);
                if (ai && rosterReady && p1Side.autoBuilt) {
                  autoBuildSide(1, p1Faction, activeProfileId, Object.assign({}, cfg, { points: nextPts, dp: nextDp }), actions, { variety: false });
                }
              }}>
                ${tierList.map(function (tObj) { return html`<option key=${tObj.points} value=${tObj.points}>${tObj.label}</option>`; })}
              </select>
            </label>
            <label>Detachment Point (DP) limit
              <input type="number" min="1" max="6" value=${cfg.dp} onChange=${function (e) {
                var nextCfg = Object.assign({}, cfg, { dp: +e.target.value || 1 });
                if (actions.setCfg) actions.setCfg(nextCfg);
                if (ai && rosterReady && p1Side.autoBuilt) autoBuildSide(1, p1Faction, activeProfileId, nextCfg, actions, { variety: false });
              }}/>
            </label>
          </div>
          <div className="two" style=${{ marginTop: '6px' }}>
            <div>
              <label>
                <input type="checkbox" checked=${ai} onChange=${function (e) {
                  var checked = e.target.checked;
                  if (actions.setAi) actions.setAi(checked);
                  if (checked && rosterReady && !(p1Side.squads && p1Side.squads.length)) {
                    autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: false });
                  }
                }}/>
                <b> AI Controls Player B</b>
              </label>
              <label style=${{ marginTop: '6px' }}>Player B AI Playstyle
                <select value=${activeProfileId} disabled=${!ai || !aiProfiles.length} onChange=${function (e) {
                  var pid = e.target.value;
                  if (actions.setAiProfile) actions.setAiProfile(pid);
                  if (!syncAiIfAuto(cfg, pid) && actions.upd) {
                    actions.upd(1, function (x) { return Object.assign({}, x, { aiProfile: pid }); });
                  }
                }}>
                  ${aiProfiles.length
                    ? aiProfiles.map(function (e) { return html`<option key=${e[0]} value=${e[0]}>${(e[1] && e[1].label) || e[0]}</option>`; })
                    : html`<option value="">No AI profiles registered</option>`}
                </select>
              </label>
              ${rosterReady ? html`<div className="btns" style=${{ marginTop: '6px' }}>
                <button className=${ai && !armyOk(arm, cfg, 1) ? 'go' : ''} disabled=${!ai}
                  onClick=${function () { autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: false }); }}>Auto-Build AI Army</button>
                <button disabled=${!ai}
                  onClick=${function () { autoBuildSide(1, p1Faction, activeProfileId, cfg, actions, { variety: true }); }}>Fresh Variation</button>
              </div>
              <small className="mute">${p1HasPreset ? 'Tournament preset ready for this AI playstyle.' : 'Procedural builder active for this faction/playstyle.'}</small>` : null}
            </div>
            <label>Deployment map
              <select value=${cfg.map} onChange=${function (e) {
                if (actions.setCfg) actions.setCfg(Object.assign({}, cfg, { map: e.target.value }));
              }}>
                ${mapList.map(function (mObj) {
                  return html`<option key=${mObj.id} value=${mObj.id}>${typeof mObj.describe === 'function' ? mObj.describe(board) : mObj.name}</option>`;
                })}
              </select>
            </label>
          </div>
          <p className="mute">The board is a 2D grid of ${board.W} \u00d7 ${board.H} Units, sized to fit the deployment zones in the rules.</p>
        </div>

        <div className="two">${setupP(0, state, actions)}${setupP(1, state, actions)}</div>

        <div>
          <button className="go" disabled=${!(armyOk(arm, cfg, 0) && armyOk(arm, cfg, 1))}
            onClick=${function () { if (actions.lock) actions.lock(); }}>Lock armies and roll for first player</button>
        </div>
      </div>
    </div>`;
  }

  /* ---- 2. Roll-Off Screen (renderRoll) ---- */

  function renderRoll(params) {
    var u = unpack(params), state = u.state, actions = u.actions;
    var roll = state.roll || { r: null, win: null, turn: null, note: '' }, ai = !!state.ai;
    var M = (WH.ui && WH.ui.modals) || {};

    return html`<div>
      ${renderHeader(html`1 Setup \u203a <b>2 Roll-off</b> \u203a 3 Deployment`, state, actions)}
      ${renderGlobalModals(params, false)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Determine first player</h2>
          <p>Both players roll 1D6. Ties are re-rolled. The highest roller chooses Turn 1 or Turn 2.</p>
          <div>${badge(0, '1D6', ai)}${badge(1, '1D6', ai)}</div>
          ${M.fxEl ? M.fxEl(params) : null}
          <div className="btns">
            <button className="go" onClick=${function () {
              if (actions.spin && actions.doRoll) actions.spin(actions.doRoll);
              else if (actions.doRoll) actions.doRoll();
            }}>Roll 1D6 each</button>
          </div>
          ${roll.r ? html`<div className="dice"><span className="tag0">A: ${roll.r[0]}</span> vs <span className="tag1">B: ${roll.r[1]}</span></div>` : null}
          ${roll.note ? html`<p>${roll.note}</p>` : null}
          ${roll.win != null ? html`<div>
            <p>Player ${roll.win ? 'B' : 'A'} wins the roll-off and chooses:</p>
            ${ai && roll.win === 1
              ? html`<p className="ok">Player B (AI) chose Turn 1, so it goes first. Read the dice above, then confirm below.</p>`
              : html`<div className="btns">
                  ${[1, 2].map(function (t) {
                    return html`<button key=${t} className=${roll.turn === t ? 'go' : ''}
                      onClick=${function () { if (actions.setRoll) actions.setRoll(Object.assign({}, roll, { turn: t })); }}>Take Turn ${t}</button>`;
                  })}
                </div>`}
            ${roll.turn ? html`<div>
              <p className="mute">Assumption: the roll-off winner also places the first unit in deployment.</p>
              <button className="go" onClick=${function () { if (actions.begin) actions.begin(); }}>Begin deployment</button>
            </div>` : null}
          </div>` : null}
        </div>
      </div>
    </div>`;
  }

  /* ---- 3. Load Transports Screen (renderLoad) ---- */

  function renderLoad(params) {
    var u = unpack(params), state = u.state, ctx = u.ctx, actions = u.actions;
    var units = ctx.units || state.units || [], lq = state.lq || {}, ai = !!state.ai;
    var CAP = (WH.data && WH.data.CAP) || {};
    var loadCtx = Object.assign({}, ctx, { arm: ctx.arm || state.arm || [] });

    var keepSideLq = function (src, playerIdx) {
      var kept = {};
      Object.entries(src || {}).forEach(function (pair) {
        var found = units.find(function (x) { return x.id === pair[0]; });
        if (found && found.p === playerIdx) kept[pair[0]] = pair[1];
      });
      return kept;
    };

    var used = function (t) {
      return units.filter(function (c) { return lq[c.id] === t.id; }).reduce(function (s, c) { return s + (c.models || []).length; }, 0);
    };

    var tog = function (unit, t) {
      if (!actions.setLq || (!canUnitEmbark(unit, t, loadCtx) && lq[unit.id] !== t.id)) return;
      actions.setLq(function (q) {
        var n = Object.assign({}, q || {});
        if (n[unit.id] === t.id) delete n[unit.id];
        else n[unit.id] = t.id;
        return n;
      });
    };

    var side = function (p) {
      var ts = units.filter(function (t) { return t.p === p && /Transport/.test(t.kw || '') && t.status === 'pending'; });
      var us = units.filter(function (x) { return x.p === p && /Infantry/.test(x.kw || '') && !/Mounted/.test(x.kw || '') && x.status === 'pending'; });
      var lk = ai && p === 1;

      return html`<div className="panel" key=${p}>
        <h2>${tag(p)} ${lk ? '(AI has chosen)' : ''}</h2>
        ${ts.length
          ? ts.map(function (t) {
              var cap = CAP[t.name] || 0;
              return html`<div key=${t.id} className="step" ...${getHoverProps(actions, { t: 'unit', id: t.id }, 1, state)}>
                <b>${t.label}</b> <small className="mute">${used(t)} / ${cap} models inside</small>
                ${us.map(function (unit) {
                  var here = lq[unit.id] === t.id, other = !!lq[unit.id] && !here;
                  var incompat = !canUnitEmbark(unit, t, loadCtx), over = !here && used(t) + (unit.models || []).length > cap;
                  var note = other ? ', assigned to another Transport' : incompat ? ', cannot embark in this Transport' : over ? ', does not fit' : '';
                  return html`<label key=${unit.id}>
                    <input type="checkbox" checked=${here} disabled=${lk || other || incompat || over} onChange=${function () { tog(unit, t); }}/>
                    ${' '}${unit.label}
                    <small className="mute"> ${(unit.models || []).length} model${(unit.models || []).length > 1 ? 's' : ''}${note}</small>
                  </label>`;
                })}
              </div>`;
            })
          : html`<p className="mute">No Transports in this army.</p>`}
      </div>`;
    };

    return html`<div>
      ${renderHeader(html`1 Setup \u203a 2 Roll-off \u203a 3 Map Builder \u203a <b>4 Load Transports</b> \u203a 5 Deployment`, state, actions)}
      ${renderGlobalModals(params, true)}
      <div className="wrap" style=${{ gridTemplateColumns: '1fr' }}>
        <div className="panel">
          <h2>Load Transports</h2>
          <p>Choose which Infantry units start the battle inside each Transport. Embarked units are removed from the board and deploy when the Transport does. Units you leave out are deployed on the table as normal. Hover a name to see its datasheet.</p>
          <div className="btns">
            <button onClick=${function () { if (actions.setLq) actions.setLq(ai ? keepSideLq(lq, 1) : {}); }}>Clear my choices</button>
            ${ai ? html`<button onClick=${function () {
              var assignFn = actions.aiAssign || (WH.ai && WH.ai.aiAssign);
              if (actions.setLq && typeof assignFn === 'function') {
                var aiMap = assignFn(ctx) || {};
                actions.setLq(function (q) { return Object.assign(keepSideLq(q, 0), aiMap); });
              }
            }}>Re-run AI transport loading</button>` : null}
          </div>
        </div>
        <div className="two">${side(0)}${side(1)}</div>
        <div>
          <button className="go" onClick=${function () { if (actions.confirmLoad) actions.confirmLoad(); }}>Confirm loading and begin deployment</button>
        </div>
      </div>
    </div>`;
  }

  WH.ui.prebattle = {
    UNIT_CATEGORIES: UNIT_CATEGORIES,
    classifyUnit: classifyUnit,
    groupUnitsByCategory: groupUnitsByCategory,
    renderSetup: renderSetup,
    renderRoll: renderRoll,
    renderLoad: renderLoad,
    setupP: setupP,
    sqCard: sqCard,
    leadUI: leadUI,
    ptsOf: ptsOf,
    dpOf: dpOf,
    armyOk: armyOk,
    sqN: sqN,
    sqC: sqC,
    maxMult: maxMult
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
