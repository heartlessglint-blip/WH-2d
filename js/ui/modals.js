// js/ui/modals.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);

  var DEFAULT_ORD = {
    ta: 'Take Aim! (Improve BS by 1)',
    mm: 'Move! Move! Move! (+3" M)',
    fb: 'Fix Bayonets! (Improve WS by 1)',
    fr: 'First Rank, Fire! (+1 A, Rapid Fire)',
    tc: 'Take Cover! (+1 Sv, max 3+)',
    dh: 'Duty and Honour! (+1 Ld, +1 OC)'
  };

  var DEFAULT_KT = {
    con: ['Conservai', 'May perform actions while Engaged or Battle-shocked, and shoot while performing actions.'],
    cal: ['Calistus', 'May move through all models during Normal, Advance or Fall Back moves (+2" Move in Solar Watch).'],
    sal: ['Salvus', 'Ranged attacks ignore negative modifiers to BS, Hit rolls and Wound rolls (+6" Range in Aquilon Shield).'],
    dac: ['Dacatarai', 'Re-roll Hit rolls of 1 in melee against targets that are not Monster, Vehicle or Titanic.'],
    kap: ['Kaptaris', 'Incoming melee attacks suffer -1 to Hit rolls.'],
    ren: ['Rendax', 'Melee attacks gain Lethal Hits against Monster, Vehicle and Titanic targets.']
  };

  /* ============================================================================
   * 1. SHARED UI PRIMITIVES (WH.ui.shared — loaded first among js/ui/*)
   * ============================================================================ */

  function unpack(params) {
    var p = params || {};
    return {
      state: p.state || {},
      ctx: p.ctx || {},
      actions: p.actions || {}
    };
  }

  function pl(p) {
    return 'Player ' + (p ? 'B' : 'A');
  }

  function tag(p) {
    return html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`;
  }

  function pn(p, ai) {
    return 'PLAYER ' + (p ? 'B' : 'A') + (ai ? (p ? ' (AI)' : ' (YOU)') : '');
  }

  function badge(p, t, ai) {
    return html`<div className=${'badge b' + p}>${pn(p, ai)} ROLLING${t ? ': ' + t : ''}</div>`;
  }

  function ownerBar(c, t, ai) {
    return html`<p className="sans"><span className=${'badge b' + c.by}>ATTACKER: ${pn(c.by, ai)} rolls Hit and Wound dice</span> <span className=${'badge b' + t.p}>DEFENDER: ${pn(t.p, ai)} rolls Saves and allocates casualties</span></p>`;
  }

  function hvProps(actions, d, k) {
    return actions && typeof actions.hv === 'function' ? (actions.hv(d, k) || {}) : {};
  }

  function renderOptionsMenu(state, actions) {
    var hoverOn = state.hoverOn !== false;
    var isOpen = state.openPop === 'options';
    var closePop = function () {
      if (actions && actions.setOpenPop) actions.setOpenPop(null);
    };
    var toggleMenu = function (e) {
      e.stopPropagation();
      if (actions && actions.togglePop) actions.togglePop('options');
      else if (actions && actions.setOpenPop) actions.setOpenPop(isOpen ? null : 'options');
    };
    var toggleHover = function () {
      if (actions && actions.setHoverOn) actions.setHoverOn(function (v) { return !v; });
    };
    var openDiceStats = function () {
      closePop();
      if (actions && actions.setShowDiceStats) actions.setShowDiceStats(1);
    };
    var openShortcuts = function () {
      closePop();
      if (actions && actions.setShowShortcuts) actions.setShowShortcuts(true);
      else if (actions && actions.setShowHelp) actions.setShowHelp('keys');
    };
    var openHelp = function () {
      closePop();
      if (actions && actions.setShowHelp) actions.setShowHelp(true);
    };
    var runTests = function () {
      closePop();
      var fn = (WH.tests && WH.tests.run11eSelfTests) || global.run11eSelfTests;
      var rep = typeof fn === 'function' ? fn() : { ok: true, passed: 0, total: 0, results: [] };
      if (WH.mapsAPI && typeof WH.mapsAPI.verifyAllLayouts11e === 'function' &&
          !(rep.results || []).some(function (r) { return r && r.id === 'maps_42_blueprints'; })) {
        var mRep = WH.mapsAPI.verifyAllLayouts11e();
        var merged = (rep.results || []).concat(mRep.results || []);
        var passed = merged.filter(function (r) { return r && r.pass; }).length;
        rep = { ok: passed === merged.length, passed: passed, total: merged.length, results: merged };
      }
      if (actions && actions.setTestRep && rep.total > 0) actions.setTestRep(rep);
    };

    return html`<div className="hud-pop-wrap auto">
      <button aria-expanded=${isOpen} aria-haspopup="menu"
        className=${isOpen ? 'go' : ''} onClick=${toggleMenu}>
        Options \u25be
      </button>
      ${isOpen ? html`<div className="hud-popover" role="menu" onClick=${function (e) { e.stopPropagation(); }}>
        <h4>Options</h4>
        <button className=${'hud-pop-item' + (hoverOn ? ' go' : '')} aria-pressed=${hoverOn}
          title="Show or hide the unit info card that appears when you hover a unit"
          onClick=${toggleHover}>
          <span>Unit hover info</span>
          <b>${hoverOn ? 'ON' : 'OFF'}</b>
        </button>
        ${WH.diceTray ? html`<button className=${'hud-pop-item' + (WH.diceTray.getMode() === 'classic' ? ' go' : '')}
          title="Switch between Classic fast tumbling dice (default) and the optional 2D Dice Tray"
          onClick=${function () {
            var nextM = WH.diceTray.getMode() === 'tray' ? 'classic' : 'tray';
            WH.diceTray.setMode(nextM);
            if (actions && actions.setMsg) actions.setMsg('Dice style: ' + (nextM === 'classic' ? 'CLASSIC' : '2D TRAY'));
          }}>
          <span>Dice Roll Style</span>
          <b>${WH.diceTray.getMode() === 'classic' ? 'CLASSIC' : '2D TRAY'}</b>
        </button>
        <button className=${'hud-pop-item' + (WH.diceTray.getAutoSort() ? ' go' : '')}
          title="Automatically sort settled tray dice from highest (6s) to lowest (1s)"
          onClick=${function () {
            var nextS = !WH.diceTray.getAutoSort();
            WH.diceTray.setAutoSort(nextS);
            if (actions && actions.setMsg) actions.setMsg('Tray auto-sort: ' + (nextS ? 'ON' : 'OFF'));
          }}>
          <span>Auto-sort settled dice</span>
          <b>${WH.diceTray.getAutoSort() ? 'ON' : 'OFF'}</b>
        </button>` : null}
        ${WH.sprites && WH.sprites.getWoundMode ? html`<button className="hud-pop-item go"
          title="Cycle on-board model wound bars & remaining W pills (SMART: damaged models + Vehicles/Monsters/Characters; ALL: all multi-wound models; DAMAGED: wounded models only)"
          onClick=${function () {
            var order = ['smart', 'all', 'damaged'];
            var curM = WH.sprites.getWoundMode();
            var nextW = order[(order.indexOf(curM) + 1) % order.length];
            WH.sprites.setWoundMode(nextW);
            if (actions && actions.setMsg) actions.setMsg('Board wound indicators: ' + nextW.toUpperCase());
          }}>
          <span>Board Wound Indicators</span>
          <b>${WH.sprites.getWoundMode().toUpperCase()}</b>
        </button>` : null}
        <button className="hud-pop-item"
          title="Inspect Web Crypto CSPRNG source, per-face D6 distribution (1–6), player averages, and fairness check"
          onClick=${openDiceStats}>
          <span>Dice Roll Stats</span>
          <small className="mute">RNG</small>
        </button>
        <button className="hud-pop-item"
          title="Show all keyboard and trackpad shortcuts"
          onClick=${openShortcuts}>
          <span>Keyboard Shortcuts</span>
          <small className="mute">?</small>
        </button>
        <button className="hud-pop-item" onClick=${openHelp}>
          <span>Help / Glossary</span>
          <small className="mute">11e</small>
        </button>
        <button className="hud-pop-item" onClick=${runTests}>
          <span>Self-Test</span>
          <small className="mute">Verify</small>
        </button>
      </div>` : null}
    </div>`;
  }

  function renderHeader(crumbsEl, state, actions) {
    return html`<header>
      <h1>Warhammer 40k \u2013 11th Edition Simulator</h1>
      <span className="crumbs">${crumbsEl}</span>
      <div style=${{ marginLeft: 'auto' }}>${renderOptionsMenu(state, actions)}</div>
    </header>`;
  }

  function renderGlobalModals(params, includeCard) {
    return html`${heroicFlowBar(params)}${firstTurnModal(params)}${diceStatsModal(params)}${shortcutsModal(params)}${helpModal(params)}${testModal(params)}${includeCard ? cardEl(params) : null}`;
  }

  function resolveBoard(ctx, state, cfg) {
    var b = (ctx && ctx.board) || (state && state.board);
    if (b && b.W != null && b.H != null) return { W: b.W, H: b.H };
    if (WH.mapsAPI && typeof WH.mapsAPI.boardForPoints === 'function') {
      var pts = (cfg && cfg.points) || (ctx && ctx.cfg && ctx.cfg.points) || (state && state.cfg && state.cfg.points) || 1000;
      return WH.mapsAPI.boardForPoints(pts);
    }
    return { W: 44, H: 44 };
  }

  function resolveZoneRect(mapId, p, board) {
    if (WH.mapsAPI && typeof WH.mapsAPI.zoneRect === 'function') {
      return WH.mapsAPI.zoneRect(mapId, p, board);
    }
    var mapDef = (WH.maps && WH.maps[mapId]) || (WH.maps && WH.maps.dow);
    if (mapDef && typeof mapDef.zoneRect === 'function') return mapDef.zoneRect(p, board);
    var zd = board.H >= 60 ? 15 : 11;
    return p === 0 ? [0, board.H - zd, board.W, board.H] : [0, 0, board.W, zd];
  }

  function normTerrain(ctx) {
    var raw = (ctx && ctx.terrain) || ctx || {};
    if (typeof WH.normTerrain === 'function') return WH.normTerrain(raw);
    return {
      obj: Array.isArray(raw.obj) ? raw.obj : [],
      ruin: Array.isArray(raw.ruin) ? raw.ruin : [],
      crater: Array.isArray(raw.crater) ? raw.crater : (Array.isArray(raw.cra) ? raw.cra : []),
      wall: Array.isArray(raw.wall) ? raw.wall : [].concat(raw.wallx || [], raw.wally || [], raw.lwall || []),
      tunnel: Array.isArray(raw.tunnel) ? raw.tunnel : []
    };
  }

  function getAllModels(ctx, units) {
    if (ctx && Array.isArray(ctx.all)) return ctx.all;
    return (units || []).reduce(function (acc, u) {
      (u.models || []).forEach(function (m) { acc.push(Object.assign({}, m, { p: u.p })); });
      return acc;
    }, []);
  }

  function canUnitEmbark(u, transport, ctx) {
    if (!u || !transport) return false;
    if (!/Infantry/.test(u.kw || '') || /Mounted/.test(u.kw || '')) return false;
    var R = WH.rules || {};
    var arm = (ctx && ctx.arm) || [];
    var fid = arm[u.p] && arm[u.p].f;
    var fh = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    if (fh && typeof fh.canEmbark === 'function') return !!fh.canEmbark(u, transport, ctx);
    if (transport.name === 'Chaos Rhino' && /Terminator/.test(u.kw || '')) return false;
    return true;
  }

  function getOrdTable() {
    var R = WH.rules || {};
    var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
    return (igHooks && igHooks.orders) || (WH.data && WH.data.ORD) || DEFAULT_ORD;
  }

  function getKtTable() {
    return (WH.data && WH.data.KT) || DEFAULT_KT;
  }

  function hasDet(armSide, name) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(name) >= 0);
  }

  function conLimitOf(u, ctx) {
    if (!u) return 3;
    var AI = WH.ai || {};
    if (typeof AI.getHooks === 'function' && ctx) {
      var h = AI.getHooks(ctx, u.p);
      if (h && typeof h.consolidateDistance === 'function') {
        return h.consolidateDistance(u, ctx) || 3;
      }
    }
    var side = ctx && ctx.arm && ctx.arm[u.p];
    return (side && side.f === 'tyranids' && hasDet(side, 'Unending Swarm') && /Endless Multitudes/i.test(u.kw || '')) ? 5 : 3;
  }

  /* ---- Smart Non-Blocking Tooltip Positioning ---- */

  function computeTooltipCoords(x, y, cardW, cardH) {
    var iw = global.innerWidth || 1280;
    var ih = global.innerHeight || 800;
    var w = cardW || 340;
    var h = cardH || 380;
    var left = (x + 18 + w > iw - 8) ? Math.max(8, x - w - 18) : Math.max(8, x + 18);
    var top = (y + 18 + h > ih - 8) ? Math.max(8, y - Math.min(h, y - 8) - 12) : Math.max(8, y + 18);
    return { left: left, top: top };
  }

  function positionHoverCard(el, x, y, cardW, cardH) {
    if (!el || !el.style) return;
    var pos = computeTooltipCoords(x, y, el.offsetWidth || cardW || 340, el.offsetHeight || cardH || 360);
    el.style.left = pos.left + 'px';
    el.style.top = pos.top + 'px';
  }

  // Backward-compatible passthrough: app.js hv() already debounces by 60ms & updates DOM via positionHoverCard
  function fastHover(rawProps) {
    return rawProps && typeof rawProps === 'object' ? rawProps : {};
  }

  /* ---- Internal Combat Modal Helpers ---- */

  function ro(c, st) {
    return st === 2 ? 1 - c.by : c.by;
  }

  function gtOn(u, arm) {
    var side = arm && u && arm[u.p];
    return !!(side && side.f === 'orcs' && hasDet(side, 'Green Tide'));
  }

  function hasDice(c, rs, ctx, preAtk) {
    var R = WH.rules || {};
    var st = rs ? rs.st : 0;
    var a = preAtk || (R.calcAtk ? R.calcAtk(c, ctx) : null);
    var w = c && c.w;
    if (!a || !w) return false;
    if (st === 0) return true;
    if (st === 1) {
      var h = (rs.hr || []).filter(function (x) { return x.ok; });
      var critMin = a.critHit || 6;
      var crit = h.filter(function (x) { return !x.auto && x.v >= critMin; }).length;
      var lh = a.lh ? crit : 0;
      var sus = a.shd ? (crit > 0 ? 1 : 0) : (a.sh || 0) * crit;
      return h.length - lh + sus > 0;
    }
    if (st === 2) {
      var dw = a.dw
        ? (rs.wr || []).filter(function (x) { return x.ok && (x.v === 6 || (a.anti && x.v >= a.anti)); }).length
        : 0;
      var nw = (rs.wr || []).filter(function (x) { return x.ok; }).length + (rs.lh || 0);
      var saveCount = nw - dw;
      var bgSpillSave = !!(a.lo && a.snBg != null && a.snBg <= 6 && a.failsToKillLdr > 0 && saveCount > a.failsToKillLdr);
      return saveCount > 0 && (a.sn <= 6 || !!a.mk || bgSpillSave);
    }
    if (st === 3) return /D/.test(String(w.D)) || !!a.hz;
    return true;
  }

  function stLab(c, st, rs, ctx, ai, preAtk) {
    var R = WH.rules || {};
    var isAiRoll = ai && ro(c, st) === 1;
    var names = ['hit dice', 'wound dice', 'save dice', 'damage dice'];
    var n = names[st] || 'dice';
    var a = preAtk || (R.calcAtk ? R.calcAtk(c, ctx) : null);
    if (!hasDice(c, rs, ctx, a)) {
      return st === 2 && a && a.sn > 6 && !a.mk
        ? 'Continue (impossible save)'
        : 'Continue (no dice to roll)';
    }
    if (st === 0 && a && a.tor) {
      var isAiWound = ai && ro(c, 1) === 1;
      return (isAiWound ? 'AI rolls ' : 'Roll ') + 'wound dice (Torrent auto-hits)';
    }
    if (st === 0) return (isAiRoll ? 'AI rolls ' : 'Roll ') + n;
    if (st === 3) return isAiRoll ? 'Confirm & Continue: AI rolls damage dice' : 'Resolve damage';
    return isAiRoll ? 'Confirm & Continue: AI rolls ' + n : 'Continue: roll your ' + n;
  }

  /* ============================================================================
   * 2. HELP / GLOSSARY, SELF-TEST & DICE TUMBLE OVERLAY
   * ============================================================================ */

  function firstTurnModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    if (!state.showFirstRollModal || state.step !== 'deploy') return null;

    var fr = state.firstRoll || { r: null, win: null, note: '' };
    if (!fr.r) return null;
    var ai = !!state.ai;
    var rA = fr.r[0], rB = fr.r[1];
    var isTie = fr.win === null || fr.win === undefined;
    var close = function () {
      if (actions.setShowFirstRollModal) actions.setShowFirstRollModal(false);
    };
    var reroll = function () {
      if (actions.spin && actions.doFirstTurnRoll) actions.spin(actions.doFirstTurnRoll);
      else if (actions.doFirstTurnRoll) actions.doFirstTurnRoll();
    };
    var startGame = function () {
      if (actions.beginBattle) actions.beginBattle();
    };

    return html`<div className="modal" onClick=${close}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="First Turn Roll-Off Result" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>First-Turn Roll-Off</h2>
        <p className="mute">Both armies are deployed! Highest 1D6 takes Turn 1 (ties re-rolled).</p>

        <div style=${{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '12px', margin: '14px 0', textAlign: 'center' }}>
          <div style=${{
            padding: '12px 10px', borderRadius: '8px',
            border: '2px solid ' + (fr.win === 0 ? 'var(--ok)' : 'var(--p0)'),
            background: 'color-mix(in srgb, var(--p0) 14%, var(--panel))'
          }}>
            <div className="sans" style=${{ fontWeight: 700, fontSize: '12px', color: 'var(--p0)' }}>
              PLAYER A${ai ? ' (YOU)' : ''}
            </div>
            <div style=${{ fontSize: '46px', lineHeight: 1.05, margin: '4px 0' }}>${String.fromCharCode(0x267F + rA)}</div>
            <div className="sans" style=${{ fontWeight: 800, fontSize: '20px' }}>${rA}</div>
          </div>

          <div className="sans mute" style=${{ fontWeight: 800, fontSize: '16px' }}>VS</div>

          <div style=${{
            padding: '12px 10px', borderRadius: '8px',
            border: '2px solid ' + (fr.win === 1 ? 'var(--ok)' : 'var(--p1)'),
            background: 'color-mix(in srgb, var(--p1) 14%, var(--panel))'
          }}>
            <div className="sans" style=${{ fontWeight: 700, fontSize: '12px', color: 'var(--p1)' }}>
              PLAYER B${ai ? ' (AI)' : ''}
            </div>
            <div style=${{ fontSize: '46px', lineHeight: 1.05, margin: '4px 0' }}>${String.fromCharCode(0x267F + rB)}</div>
            <div className="sans" style=${{ fontWeight: 800, fontSize: '20px' }}>${rB}</div>
          </div>
        </div>

        ${isTie
          ? html`<div className="step" style=${{ borderLeftColor: '#e08a1e', fontSize: '14px' }}>
              <b>Tie (${rA} vs ${rB})!</b> Both players rolled a ${rA} \u2014 roll again to decide Turn 1.
            </div>`
          : html`<div className="step" style=${{ borderLeftColor: 'var(--ok)', fontSize: '14px' }}>
              <b className="ok">
                Player ${fr.win ? 'B' : 'A'}${ai ? (fr.win ? ' (AI)' : ' (YOU)') : ''} wins (${rA} vs ${rB}) and goes FIRST!
              </b>
            </div>`}

        <div className="btns" style=${{ marginTop: '12px' }}>
          ${isTie
            ? html`<button className="go" onClick=${reroll}>Re-Roll 1D6 Each</button>`
            : html`<button className="go" onClick=${startGame}>Begin Battle (Turn 1: Player ${fr.win ? 'B' : 'A'}) \u203a</button>`}
          <button onClick=${close}>View Board First</button>
        </div>
      </div>
    </div>`;
  }

  function shortcutsModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    if (!state.showShortcuts && state.showHelp !== 'keys') return null;

    var close = function () {
      if (actions.setShowShortcuts) actions.setShowShortcuts(false);
      if (state.showHelp === 'keys' && actions.setShowHelp) actions.setShowHelp(false);
    };

    var groups = [
      {
        title: 'Board & Camera',
        items: [
          ['Space + Drag', 'Pan zoomed map (or Right-drag / Middle-drag / Pan Mode)'],
          ['+ / - / 0', 'Zoom in / Zoom out / Reset zoom to 100%'],
          ['R', 'Toggle Measuring Ruler ON/OFF']
        ]
      },
      {
        title: 'Unit & Phase Actions',
        items: [
          ['Enter', 'Confirm modal / Lock move / Roll declared shots / Next Phase'],
          ['Tab / Shift+Tab', 'Cycle to Next / Previous ready unit'],
          ['M / A', 'Start Normal Move / Advance for selected unit'],
          ['Q / E', 'Rotate vehicle ±15° (Shift+Q / Shift+E for ±90°)'],
          ['F', 'Auto Pile-In / Finish Pile-In or Consolidate']
        ]
      },
      {
        title: 'UI & Menus',
        items: [
          ['H', 'Toggle unit hover info cards ON/OFF'],
          ['?', 'Toggle Keyboard Shortcuts'],
          ['Esc', 'Close popup/modal or cancel active tool/selection']
        ]
      }
    ];

    return html`<div className="modal" onClick=${close}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="Keyboard Shortcuts" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>Keyboard &amp; Trackpad Shortcuts</h2>
        <p className="mute">Quick reference for board navigation, unit movement, vehicle rotation, and phase hotkeys.</p>
        <div className="step" style=${{ marginBottom: '10px' }}>
          <div style=${{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px 14px', fontSize: '12px' }}>
            ${groups.map(function (g) {
              return html`<div key=${g.title}>
                <div className="mute" style=${{ fontWeight: 700, marginBottom: '3px', textTransform: 'uppercase', fontSize: '10.5px', letterSpacing: '0.4px' }}>${g.title}</div>
                ${g.items.map(function (pair) {
                  return html`<div key=${pair[0]} style=${{ margin: '3px 0' }}><code>${pair[0]}</code> — ${pair[1]}</div>`;
                })}
              </div>`;
            })}
          </div>
        </div>
        <div className="btns"><button className="go" onClick=${close}>Close</button></div>
      </div>
    </div>`;
  }

  function helpModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    if (!state.showHelp || state.showHelp === 'keys') return null;

    var GL = (WH.data && WH.data.GL) || (WH.rules && WH.rules.GL) || [];
    var close = function () { if (actions.setShowHelp) actions.setShowHelp(false); };

    return html`<div className="modal" onClick=${close}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="Help and Glossary" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>Help / Glossary (11th Edition)</h2>
        <p className="mute">A cheat sheet for 11th Edition Core Rules &amp; Universal Rules Updates v1.1.</p>
        ${GL.map(function (entry) {
          var cat = entry[0], items = entry[1] || [];
          return html`<div key=${cat}>
            <h3>${cat}</h3>
            ${items.map(function (pair) {
              return html`<p key=${pair[0]} style=${{ margin: '4px 0' }}><b>${pair[0]}:</b> ${pair[1]}</p>`;
            })}
          </div>`;
        })}
        <div className="btns"><button className="go" onClick=${close}>Close</button></div>
      </div>
    </div>`;
  }

  var _benchSample = null;

  function renderRollBucketSection(title, bk) {
    var tot = bk.total || 0;
    var verdict = tot < 18
      ? 'Small sample (tabletop streaks are normal below ~30 rolls)'
      : (bk.chi2 <= 11.07 ? '✔ Fair distribution (χ² = ' + bk.chi2.toFixed(2) + ', p > 0.05)' : '⚠ Hot/cold streak (χ² = ' + bk.chi2.toFixed(2) + ')');
    return html`<div className="step" style=${{ marginBottom: '8px' }}>
      <div className="row" style=${{ marginBottom: '4px' }}>
        <b>${title} (${tot} D6)</b>
        <small className="mute">Mean: <b>${tot ? bk.mean.toFixed(2) : '—'}</b> (exp 3.50) · ${verdict}</small>
      </div>
      ${[1, 2, 3, 4, 5, 6].map(function (face) {
        var cnt = (bk.counts && bk.counts[face - 1]) || 0;
        var pct = tot > 0 ? (cnt / tot) * 100 : 0;
        var barW = Math.min(100, pct * 2.4);
        return html`<div key=${face} style=${{ display: 'grid', gridTemplateColumns: '28px 1fr 92px', alignItems: 'center', gap: '8px', fontSize: '12px', margin: '2px 0' }}>
          <span><span className=${'chip' + (face === 6 ? ' y' : face === 1 ? ' n' : '')} style=${{ padding: '0 5px' }}>${face}</span></span>
          <div style=${{ height: '8px', background: 'rgba(128,128,128,0.18)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style=${{ width: barW + '%', height: '100%', background: face === 6 ? '#c9971c' : face === 1 ? '#b84a39' : 'var(--ink)' }}></div>
          </div>
          <span className="sans" style=${{ textAlign: 'right', fontSize: '11.5px' }}><b>${cnt}</b> <small className="mute">(${pct.toFixed(1)}%)</small></span>
        </div>`;
      })}
    </div>`;
  }

  function diceStatsModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    if (!state.showDiceStats) return null;

    var R = WH.rules || {};
    var st = R.getRollStats ? R.getRollStats() : {
      source: 'Standard PRNG',
      all: { total: 0, mean: 0, chi2: 0, counts: [0, 0, 0, 0, 0, 0] },
      p0: { total: 0, mean: 0, chi2: 0, counts: [0, 0, 0, 0, 0, 0] },
      p1: { total: 0, mean: 0, chi2: 0, counts: [0, 0, 0, 0, 0, 0] },
      recent: []
    };
    var bump = function () {
      if (actions.setShowDiceStats) actions.setShowDiceStats(function (v) { return (typeof v === 'number' ? v : 1) + 1; });
    };
    var close = function () {
      if (actions.setShowDiceStats) actions.setShowDiceStats(false);
    };

    return html`<div className="modal" onClick=${close}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="Dice Roll Fairness and Statistics" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>Dice Roll Fairness &amp; RNG Stats</h2>
        <p className="mute" style=${{ marginBottom: '8px' }}>
          Entropy Source: <b className="ok">${st.source}</b><br/>
          <small>Uses OS cryptographic bytes (<code>crypto.getRandomValues</code>) with rejection sampling (&lt; 252), giving each face 1–6 an exact 1/6 (16.67%) probability.</small>
        </p>
        ${renderRollBucketSection('All Match Rolls', st.all)}
        ${renderRollBucketSection('Player A' + (state.ai ? ' (YOU)' : ''), st.p0)}
        ${renderRollBucketSection('Player B' + (state.ai ? ' (AI)' : ''), st.p1)}
        ${st.recent && st.recent.length ? html`<div className="step" style=${{ marginBottom: '8px' }}>
          <b>Last ${st.recent.length} Rolls:</b>${' '}
          ${st.recent.map(function (item, idx) {
            return html`<span key=${idx} className=${'chip' + (item.v === 6 ? ' y' : item.v === 1 ? ' n' : '')}
              title=${item.p === 0 ? 'Player A' : item.p === 1 ? 'Player B' : 'Roll-off'}
              style=${{ padding: '0 4px', margin: '1px' }}>${item.v}</span>`;
          })}
        </div>` : null}
        ${_benchSample ? renderRollBucketSection('Sandboxed Self-Check (600 Fresh Crypto Rolls)', _benchSample) : null}
        <div className="btns">
          ${R.sampleCryptoBench ? html`<button onClick=${function () {
            _benchSample = R.sampleCryptoBench(600);
            bump();
          }}>Test 600 Crypto Rolls</button>` : null}
          ${R.resetRollStats ? html`<button onClick=${function () {
            R.resetRollStats();
            _benchSample = null;
            bump();
          }}>Reset Match Stats</button>` : null}
          <button className="go" onClick=${close}>Close</button>
        </div>
      </div>
    </div>`;
  }

  function testModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    var testRep = state.testRep;
    if (!testRep) return null;

    var close = function () { if (actions.setTestRep) actions.setTestRep(null); };

    return html`<div className="modal" onClick=${close}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="11th Edition Self-Test Results" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>11th Edition Rule Self-Tests</h2>
        <p className=${testRep.ok ? 'ok sans' : 'bad sans'}>
          <b>${testRep.passed} / ${testRep.total} checks passed</b> ${testRep.ok ? '\u2014 ALL PASS' : '\u2014 FAILURES DETECTED'}
        </p>
        <div style=${{ maxHeight: '60vh', overflowY: 'auto', paddingRight: '4px' }}>
          ${(testRep.results || []).map(function (r, i) {
            return html`<div key=${i} className="row">
              <span><b>${r.name}</b>${r.detail ? html` <small className="mute">— ${r.detail}</small>` : ''}</span>
              <span className=${'chip ' + (r.pass ? 'y' : 'n')} style=${{ padding: '0 6px', flexShrink: 0 }}>${r.pass ? 'PASS' : 'FAIL'}</span>
            </div>`;
          })}
        </div>
        <div className="btns"><button className="go" onClick=${close}>Close</button></div>
      </div>
    </div>`;
  }

  function fxEl(params) {
    var u = unpack(params);
    var state = u.state;
    var fx = state.fx;
    if (!fx) return null;

    var fxF = Array.isArray(state.fxF) && state.fxF.length ? state.fxF : [1, 2, 3];
    var ai = !!state.ai;
    var showTray = fx.useTray != null
      ? !!fx.useTray
      : !!(WH.diceTray && WH.diceTray.getMode() === 'tray' && !(ai && fx.p === 1));
    if (WH.diceTray && showTray) {
      return React.createElement(WH.diceTray.DiceTrayOverlay, {
        fx: fx,
        faces: Array.isArray(fx.faces) && fx.faces.length ? fx.faces : fxF,
        onFinish: function () {
          if (u.actions && u.actions.finishFxNow) u.actions.finishFxNow();
        }
      });
    }

    return html`<div className="fx" role="status" aria-label="Rolling dice" style=${{ pointerEvents: 'none' }}>
      <div>${fx.p === 0 || fx.p === 1 ? badge(fx.p, '', ai) : null}</div>
      <div className="dice3">
        ${fxF.map(function (f, i) {
          return html`<span key=${i} className=${'die d' + i}>${String.fromCharCode(0x267F + f)}</span>`;
        })}
      </div>
      <div className="fxt">ROLLING\u2026</div>
    </div>`;
  }

  /* ============================================================================
   * 3. HOVER DATASHEET, DETACHMENT & SECONDARY CARDS
   * ============================================================================ */

  function detCard(params) {
    var u = unpack(params);
    var state = u.state, hc = state.hc;
    if (!hc || !hc.d) return null;

    var d = hc.d;
    var F = WH.factions || {}, D = WH.data || {};
    var fac = F[d.f] || { name: d.f };
    var dpCost = (D.DPC && D.DPC[d.d]) || 1;
    var detRuleName = (D.DET && D.DET[d.d]) || d.d;
    var detDesc = (D.DB && D.DB[d.d]) || '';
    var pos = computeTooltipCoords(hc.x, hc.y, 340, 210);

    return html`<div className="hcard" role="tooltip" ref=${state.cardRef}
      style=${{ left: pos.left + 'px', top: pos.top + 'px', pointerEvents: 'none', userSelect: 'none' }}>
      <h2>${d.d}</h2>
      <div className="mute">${fac.name} \u00b7 Detachment \u00b7 Cost: ${dpCost} DP</div>
      <h4>Rule: ${detRuleName}</h4>
      <div>${detDesc}</div>
    </div>`;
  }

  function secCard(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, hc = state.hc;
    if (!hc || !hc.d) return null;

    var R = WH.rules || {};
    var d = hc.d, pIdx = d.p || 0;
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var vp = state.vp || [[0, 0], [0, 0]];
    var bt = (ctx && ctx.bt) || state.bt || { round: 1 };
    var pDeck = dk[pIdx] || { deck: [], hand: [], disc: [] };
    var isFixed = pDeck.mode === 'fixed';
    var roundScored = (pDeck.scoredByRound && pDeck.scoredByRound[bt.round]) || 0;
    var totalSecScored = (vp[pIdx] && vp[pIdx][1]) || 0;
    var secCtx = Object.assign({}, ctx, { secPlayer: pIdx, turnOwner: state.ap != null ? state.ap : ctx.ap, vp: vp });
    var rows = R.secRows ? R.secRows(secCtx) : [];
    var r = rows.find(function (z) { return z.k === d.k; });
    var pos = computeTooltipCoords(hc.x, hc.y, 350, 240);

    if (!r) {
      return html`<div className="hcard" role="tooltip" ref=${state.cardRef}
        style=${{ left: pos.left + 'px', top: pos.top + 'px', pointerEvents: 'none', userSelect: 'none' }}>
        <h2>${isFixed ? 'Fixed' : 'Tactical'} Secondary Missions (${tag(pIdx)})</h2>
        <div className="mute">Open Info \u00b7 Round ${bt.round}: ${roundScored}/15 VP \u00b7 Total: ${totalSecScored}/45 VP${isFixed ? '' : ' \u00b7 Deck: ' + (pDeck.deck || []).length + ', Discard: ' + (pDeck.disc || []).length}</div>
        <p style=${{ marginTop: '6px' }}>${isFixed ? 'Fixed Missions remain active all battle (max 20 VP per card).' : 'Draws 2 Secondary Mission cards at the start of each Command Phase. Discard 1+ unscored cards at End of Turn for +1 CP.'}</p>
      </div>`;
    }

    var cardEarned = (pDeck.scoredByCard && pDeck.scoredByCard[r.k]) || 0;
    var liveWorth = r.vp || r.previewVp || 0;

    return html`<div className="hcard" role="tooltip" ref=${state.cardRef}
      style=${{ left: pos.left + 'px', top: pos.top + 'px', pointerEvents: 'none', userSelect: 'none' }}>
      <h2>${r.n} <small className="mute">(${r.v})</small></h2>
      <div className="mute">
        ${tag(pIdx)} \u00b7 ${isFixed ? 'Fixed (' + cardEarned + '/20 VP)' : 'Tactical (Deck ' + (pDeck.deck || []).length + ')'} \u00b7 Round: ${roundScored}/15 VP \u00b7 Total: ${totalSecScored}/45 VP
      </div>
      ${r.whenLabel ? html`<div className="mute" style=${{ marginTop: '2px' }}><b>When:</b> ${r.whenLabel}</div>` : null}
      <h4>Progress &amp; Condition</h4>
      <div>${r.d}</div>
      <h4 className=${r.vp || liveWorth ? 'ok' : 'mute'} style=${{ marginTop: '8px' }}>
        ${r.vp
          ? '\u2714 Scorable this turn: worth +' + r.vp + ' VP!'
          : liveWorth
            ? ('Currently meeting condition (' + liveWorth + ' VP) \u2014 scores at ' + (r.whenLabel || 'specified window') + '.')
            : (isFixed ? 'Not yet met this turn (Fixed card stays active all battle).' : 'Not yet met (stays active, or discard at End of Turn for +1 CP).')}
      </h4>
    </div>`;
  }

  function cardEl(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var hc = state.hc;
    var hoverOn = state.hoverOn !== false;
    var diceBusy = !!(state.cb || state.cg || state.fx || state.ex || state.sc || state.stkPop || state.skipConfirm || state.hiPrompt || state.secPrompt);
    var isSec = !!(hc && hc.d && hc.d.t === 'sec');
    if (!hc || (!hoverOn && !isSec) || diceBusy) return null;
    if (isSec) return secCard(params);
    if (hc.d && hc.d.t === 'det') return detCard(params);

    var F = WH.factions || {}, WP = WH.weapons || {}, D = WH.data || {}, R = WH.rules || {};
    var INVL = D.INVL || {}, AB = D.AB || {}, DB = D.DB || {}, DET = D.DET || {}, ARMYRULE = D.ARMYRULE || {};
    var ORD = getOrdTable(), KT = getKtTable();

    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var tNoVal = R.tNo ? R.tNo(ctx) : (ctx.tNo != null ? ctx.tNo : 0);

    var d = hc.d, def = d.t === 'def';
    var unit = def
      ? (F[d.f] && F[d.f].units && F[d.f].units[d.i] ? Object.assign({}, F[d.f].units[d.i]) : null)
      : units.find(function (z) { return z.id === d.id; });
    if (!unit) return null;

    var p = def ? d.p : unit.p;
    var A = arm[p] || { f: '', dets: [] };
    var att = !def && !!unit.ldr;
    var prof = att ? [[unit.name, unit.stats, unit.bgk], [unit.ldr, unit.lst, unit.ldk]] : [[unit.name, unit.stats, unit.kw]];
    var ocKwFn = R.ocKw || function () { return 1; };
    var curBt = (ctx && ctx.bt) || state.bt || { round: 1 };

    var rows = [];
    prof.forEach(function (entry) {
      var nm = entry[0], st = entry[1] || '', kw = entry[2] || '';
      st.split(' / ').forEach(function (q) {
        var g = function (re) { return (re.exec(q) || [])[1] || '?'; };
        var nn = (/^([A-Za-z]+) M/.exec(q) || [])[1] || nm;
        var oc = /OC(\d+|-)/.exec(q);
        var effInv = nn === 'Makari' ? 2 : ((!def && unit.ninv) ? 9 : (INVL[nm] || 9));
        if (A.f === 'tyranids' && hasDet(A, 'Warrior Bioform Onslaught') &&
            /^(Tyranid Warriors with Ranged Bio-weapons|Tyranid Warriors with Melee Bio-weapons|Tyranid Prime with Lash Whip|Winged Tyranid Prime)$/.test(nm)) {
          effInv = Math.min(effInv, 5);
        }
        if (!def && A.f === 'tyranids' && hasDet(A, 'Synaptic Nexus') &&
            A.imperative === 'augmentation' && A.imperativeRound === curBt.round &&
            R.isInSynapse11e && R.isInSynapse11e(unit, ctx)) {
          effInv = Math.min(effInv, 5);
        }
        var isLdRow = att && nm === unit.ldr;
        var fnpAll = !def && R.fnpOf ? R.fnpOf(unit, false, ctx, { forLeader: isLdRow }) : ((F[A.f] && F[A.f].fnp && F[A.f].fnp[nm]) || null);
        var fnpMw = !def && R.fnpOf ? R.fnpOf(unit, true, ctx, { forLeader: isLdRow }) : ((F[A.f] && F[A.f].fnpMW && F[A.f].fnpMW[nm]) || null);
        var fnpLabel = fnpAll
          ? (fnpAll + '+' + (fnpMw && fnpMw < fnpAll ? ('/' + fnpMw + '+MW') : ''))
          : (fnpMw ? (fnpMw + '+MW') : '-');
        rows.push({
          n: nn, M: g(/M(\d+|-)/), T: g(/T(\d+)/), Sv: g(/Sv(\d)\+/) + '+',
          I: effInv < 9 ? effInv + '+' : '-', FNP: fnpLabel, W: g(/W(\d+)/), Ld: g(/Ld(\d)\+/) + '+', OC: oc ? oc[1] : ocKwFn(kw)
        });
      });
    });

    var ws = def ? (WP[unit.name] || []) : (R.WPof ? R.WPof(unit, ctx) : (WP[unit.name] || []));
    var ab = (AB[unit.name] || []).concat(att ? (AB[unit.ldr] || []) : []);
    var bf = [];

    if (A.f === 'orcs') {
      bf.push('Waaagh!: friendly Orks units may re-roll Advance rolls (whole battle).');
    } else if (A.f === 'tyranids') {
      var inSynHover = !def && R.isInSynapse11e && R.isInSynapse11e(unit, ctx);
      bf.push(inSynHover
        ? 'Within Synapse Range (6"): Battle-shock tests use 3D6 and melee attacks gain +1 Strength.'
        : 'Synapse (6" Aura): 3D6 Battle-shock & +1 melee Strength while within 6" of a friendly Synapse model.');
      if (hasDet(A, 'Invasion Fleet')) bf.push('Active Hyper-adaptation: ' + (A.adaptation || 'Hyper-Aggression') + '.');
      if (hasDet(A, 'Synaptic Nexus') && A.imperative && A.imperativeRound === curBt.round) {
        var tyrH = R.getFactionHooks ? R.getFactionHooks('tyranids') : null;
        var impEntry = tyrH && tyrH.synapticImperatives && tyrH.synapticImperatives[A.imperative];
        bf.push('Active Synaptic Imperative: ' + (impEntry ? impEntry[0] + ' (' + impEntry[1] + ')' : A.imperative));
      }
    } else if (/Officer/.test((unit.kw || '') + ' ' + (unit.ldk || '')) || unit.name === 'Kasrkin') {
      var igHooksM = R.getFactionHooks ? R.getFactionHooks('ig') : null;
      if (unit.name === 'Kasrkin' && !/Officer/.test((unit.kw || '') + ' ' + (unit.ldk || ''))) {
        bf.push('Warrior Elite: can issue 1 free self-Order at the start of any phase (once per battle round, usable while Battle-shocked, stacks with Officer Orders).');
      } else {
        var oLimM = igHooksM && igHooksM.orderLimitOf ? igHooksM.orderLimitOf(unit, A) : 1;
        var oRngM = igHooksM && igHooksM.orderRangeOf ? igHooksM.orderRangeOf(unit) : (/^(Tank Commander|Rogal Dorn Commander)$/.test(unit.ldr || unit.name) ? 12 : 6);
        bf.push('Voice of Command: issues up to ' + oLimM + ' Order' + (oLimM === 1 ? '' : 's') + ' within ' + oRngM + '" (Command Phase, or after Disembarking / Reserves Set-Up).');
      }
    }
    (A.dets || []).forEach(function (x) {
      if (DB[x]) bf.push(x + ' (' + (DET[x] || x) + '): ' + DB[x]);
    });

    if (!def) {
      (unit.ords || []).forEach(function (o) {
        bf.push('Order' + (o.s === 'self' ? ' (Warrior Elite)' : '') + ': ' + (ORD[o.k] || o.k));
      });
      if (unit.ru) bf.push('Riled Up: may charge after Advancing, ranged weapons have Assault, 5+ Invulnerable Save.');
      if (unit.gg) bf.push('Go to Ground: Benefit of Cover and 6+ Invulnerable Save.');
      if (unit.mkd) bf.push('Marked (Daring Recon): no Benefit of Cover; Hit rolls of 1 against it are re-rolled.');
      if (unit.bs) bf.push('Battleshocked: 0 Objective Control.');

      var isAff = typeof actions.isAfflicted === 'function' ? actions.isAfflicted(unit) : false;
      if (isAff) {
        var plagueName = (arm[1 - unit.p] && arm[1 - unit.p].plague) || 'Skullsquirm Blight';
        var dgRule = ARMYRULE.deathguard;
        var plagueDesc = dgRule && dgRule.l ? ((dgRule.l.find(function (z) { return z[0] === plagueName; }) || [])[1] || '') : '';
        bf.push('Afflicted (Nurgle\u2019s Gift): -1 Toughness. Active plague, ' + plagueName + ': ' + plagueDesc);
      }
      if (unit.gc != null && tNoVal <= unit.gc + 1) bf.push('Gift of Contagion: -2 Move until the end of its next turn.');
      if (unit.withered != null && tNoVal <= unit.withered) bf.push('Withering Hail: incoming attacks gain +1 AP this phase.');
      if (unit.squigged != null && tNoVal <= unit.squigged + 1 && !/Monster|Vehicle/.test(unit.kw || '')) {
        bf.push('Squig Barrage: -1 to Hit until the Orks player\u2019s next turn.');
      }
      if (unit.rv === tNoVal) bf.push('Riven (Kharseth): incoming Drukhari attacks gain +1 Strength this turn.');
      if (unit.engInv != null && tNoVal <= unit.engInv + 1) bf.push('Omnissiah\u2019s Blessing: 4+ Invulnerable Save.');
      if (unit.mekBuff != null && tNoVal <= unit.mekBuff + 1) bf.push('Mekaniak: +1 to Hit.');
      if (unit.techBuff != null && tNoVal <= unit.techBuff + 1) bf.push('Blessing of the Omnissiah: +1 to Hit.');
      if (R.isShaken && R.isShaken(unit, ctx)) bf.push('Shaken / Pinned: -2" Move and -2 to Charge rolls.');
      if (unit.thrillTurn === tNoVal) bf.push('Thrilling Spectacle active: 3+ Invulnerable Save, A12 and AP -4.');
      if (unit.novaTurn === tNoVal) bf.push('Nova Charge active: ranged weapons gain Devastating Wounds.');
      if (unit.bbm && unit.bbm.n === tNoVal) bf.push('Blight Bombardment target: Death Guard re-roll Hit rolls of 1 against it, and Blast weapons re-roll failed Hit rolls.');
      if (R.brk && R.brk(unit)) bf.push('Damaged: -2 Move and -1 to Hit rolls.');
      if (A.f === 'orcs' && unit.ldr === 'Warboss') bf.push('Da Boss is Watchin\u2019: +1 to Hit in melee.');
      if (unit.name === 'Ghazghkull Thraka' || unit.ldr === 'Ghazghkull Thraka') bf.push('Prophet of da Great Waaagh!: +1 to Hit and +1 to Wound in melee (6" Aura).');
      if (unit.name === 'Death Korps of Krieg' && (unit.models || []).length < unit.n) {
        var halfKrieg = R.half && R.half(unit);
        bf.push('Grim Demeanor active: +1 to Hit' + (halfKrieg ? ', +1 to Wound' : '') + '.');
      }
      if (unit.abl) bf.push('Ablative Plating has been used.');
      if (unit.resilUsed) bf.push('Resilient Organism (0-Damage reaction) has been used.');
      if (unit.singularObj != null) bf.push('Singular Purpose: Objective ' + (unit.singularObj + 1) + ' (OC 15 & 5+ Feel No Pain while on it).');
      if (unit.singularTargetId) {
        var spPrey = units.find(function (z) { return z.id === unit.singularTargetId; });
        bf.push('Singular Purpose: re-roll Hit & Wound rolls against ' + (spPrey ? spPrey.label : 'nominated prey') + '.');
      }
      if (unit.symbiotic === tNoVal) bf.push('Symbiotic Targeting (Exocrine): Tyranids re-roll Hit rolls of 1 in Shooting against this unit.');
      if (unit.pyroStrip === tNoVal) bf.push('Burning Spray (Pyrovores): cannot have Benefit of Cover this turn.');
      if (unit.paroxysmTurn === tNoVal) bf.push('Paroxysm (Winged Hive Tyrant): -1 Attack (min 1) on melee weapons this Fight Phase.');
      if (unit.harpoonHitTurn === tNoVal) bf.push('Harpoon Barbs (Norn Assimilator): +2" to Charge rolls this turn.');
      if (unit.kt && KT[unit.kt]) bf.push('Martial Ka\u2019tah (' + KT[unit.kt][0] + '): ' + KT[unit.kt][1]);
    }

    var wfmtFn = R.wfmt || function (w) { return w.n; };
    var strengthFn = R.strength || function (x) { return (x.models || []).length + ' models'; };
    var pos = computeTooltipCoords(hc.x, hc.y, 346, 410);

    return html`<div className="hcard" role="tooltip" ref=${state.cardRef}
      style=${{ left: pos.left + 'px', top: pos.top + 'px', pointerEvents: 'none', userSelect: 'none' }}>
      <h2>${def ? unit.name + ' (' + unit.cost + ' pts)' : unit.label}</h2>
      <div className="mute">${unit.kw} \u00b7 ${def ? unit.n + ' model' + (unit.n > 1 ? 's' : '') : (function () {
        var baseStr = strengthFn(unit);
        var woundedNotes = [];
        (unit.models || []).forEach(function (m) {
          var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(unit, m.j) : 1);
          if (m.w != null && m.w < mx && (unit.models || []).length > 1) {
            woundedNotes.push((m.ld && unit.ldr ? unit.ldr : m.n) + ': ' + m.w + '/' + mx + ' W');
          }
        });
        return baseStr + (woundedNotes.length ? ' \u00b7 Wounded: ' + woundedNotes.join(', ') : '');
      })()}</div>
      ${!def && d.trId ? (function () {
        var trU = units.find(function (z) { return z.id === d.trId; });
        if (!trU) return null;
        var cap = (D.CAP && D.CAP[trU.name]) || 0;
        var lqNow = state.lq || {};
        var isPreDep = state.step === 'load';
        var curCargo = units.filter(function (c) {
          if (c.p !== trU.p) return false;
          return isPreDep ? (lqNow[c.id] === trU.id) : (c.inT === trU.id && c.status === 'embarked');
        });
        var usedSlots = curCargo.reduce(function (sum, c) {
          return sum + (R.transportSlots11e ? R.transportSlots11e(c, trU, ctx) : (c.models || []).length);
        }, 0);
        var reqSlots = R.transportSlots11e ? R.transportSlots11e(unit, trU, ctx) : (unit.models || []).length;
        var alreadyIn = curCargo.some(function (c) { return c.id === unit.id; });
        var fd = D.FDECK && D.FDECK[trU.name];
        return html`<div className="step" style=${{
          margin: '6px 0', padding: '5px 8px',
          borderLeft: '3px solid #38bdf8', background: 'rgba(56, 189, 248, 0.10)', fontSize: '12px'
        }}>
          <b style=${{ color: '#7dd3fc' }}>\ud83d\ude9a Embarking into ${trU.label}:</b>
          ${' '}Takes <b>${reqSlots}</b> slot${reqSlots === 1 ? '' : 's'} (${alreadyIn ? 'currently embarked \u00b7 ' : ''}${usedSlots}/${cap} used)${fd ? ' \u00b7 Firing Deck ' + fd : ''}
        </div>`;
      })() : null}
      ${!def && /\bTransport\b/i.test(unit.kw || '') ? (function () {
        var cap = (D.CAP && D.CAP[unit.name]) || 0;
        var lqNow = state.lq || {};
        var isPreDep = state.step === 'load';
        var cargo = units.filter(function (c) {
          if (c.p !== unit.p) return false;
          if (isPreDep) return lqNow[c.id] === unit.id;
          return c.inT === unit.id && c.status === 'embarked' && (c.models || []).length > 0;
        });
        var usedSlots = cargo.reduce(function (sum, c) {
          return sum + (R.transportSlots11e ? R.transportSlots11e(c, unit, ctx) : (c.models || []).length);
        }, 0);
        return html`<div className="step" style=${{
          margin: '6px 0', padding: '6px 8px',
          borderLeft: '3px solid ' + (cargo.length ? '#38bdf8' : 'var(--mute)'),
          background: cargo.length ? 'rgba(56, 189, 248, 0.10)' : 'rgba(128,128,128,0.06)'
        }}>
          <div style=${{ fontWeight: 700, color: cargo.length ? '#7dd3fc' : undefined }}>
            \ud83d\ude9a Embarked Inside (${usedSlots}${cap ? ' / ' + cap : ''} capacity):
          </div>
          ${cargo.length
            ? html`<div style=${{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '5px' }}>
                ${cargo.map(function (cu) {
                  var mLeft = (cu.models || []).length;
                  var enhList = WH.enhancements && WH.enhancements.activeEnhListForUnit ? WH.enhancements.activeEnhListForUnit(cu) : [];
                  var cInv = INVL[cu.name] || (cu.ldr && INVL[cu.ldr]) || null;
                  var cWs = R.WPof ? R.WPof(cu, ctx) : (WP[cu.name] || []);
                  return html`<div key=${cu.id} style=${{ paddingTop: '4px', borderTop: '1px dashed rgba(125,211,252,0.28)', fontSize: '12px' }}>
                    <div>
                      <b>${cu.label}</b> <small className="mute">(${mLeft} model${mLeft > 1 ? 's' : ''})</small>
                      ${enhList.length ? html` <small className="ok">\u2726 ${enhList.map(function (e) { return e.enh.name; }).join(', ')}</small>` : null}
                    </div>
                    <div className="sans" style=${{ fontSize: '11.5px', opacity: 0.92, marginTop: '1px' }}>
                      <b>Stats:</b> ${cu.stats}${cInv && cInv < 9 ? ' Inv' + cInv + '++' : ''}${cu.ldr && cu.lst ? ' \u00b7 ' + cu.ldr + ': ' + cu.lst : ''}
                    </div>
                    ${cWs.length ? html`<div style=${{ fontSize: '11.5px', marginTop: '2px' }}>
                      ${cWs.slice(0, 5).map(function (cw) {
                        return html`<div key=${cw.n + (cw.own || '')}>
                          \u2022 <b>${cw.n}</b> <span className="mute">(${cw.t === 'r' ? 'Ranged' : 'Melee'}${cw.own === 'ld' ? ', Ldr' : ''}: ${wfmtFn(cw)})</span>
                        </div>`;
                      })}
                    </div>` : null}
                  </div>`;
                })}
              </div>`
            : html`<div className="mute" style=${{ fontSize: '12px', marginTop: '2px' }}>Empty (no units currently embarked).</div>`}
        </div>`;
      })() : null}
      ${!def && WH.enhancements && WH.enhancements.activeEnhListForUnit ? (function () {
        var eList = WH.enhancements.activeEnhListForUnit(unit);
        if (!eList.length) return null;
        return html`<div className="step" style=${{ margin: '5px 0', padding: '5px 8px', borderLeft: '3px solid #f2c94c' }}>
          ${eList.map(function (item) {
            return html`<div key=${item.enh.id} style=${{ fontSize: '12px' }}>
              <b style=${{ color: '#f2c94c' }}>\u2726 ${item.enh.name} (+${item.enh.cost} pts):</b> ${item.enh.desc}
            </div>`;
          })}
        </div>`;
      })() : null}
      <table>
        <thead>
          <tr><th></th>${['M', 'T', 'Sv', 'Inv', 'FNP', 'W', 'Ld', 'OC'].map(function (h) { return html`<th key=${h}>${h}</th>`; })}</tr>
        </thead>
        <tbody>
          ${rows.map(function (r, i) {
            return html`<tr key=${i}>
              <td>${r.n}</td><td>${r.M}</td><td>${r.T}</td><td>${r.Sv}</td><td>${r.I}</td><td>${r.FNP}</td><td>${r.W}</td><td>${r.Ld}</td><td>${r.OC}</td>
            </tr>`;
          })}
        </tbody>
      </table>
      <h4>Weapons</h4>
      ${ws.map(function (w) {
        return html`<div key=${w.n + (w.own || '')}>
          <b>${w.n}</b> <span className="mute">${w.t === 'r' ? 'Ranged' : 'Melee'}${w.own === 'ld' ? ', Leader' : ''}</span><br/>
          ${wfmtFn(w)}
        </div>`;
      })}
      <h4>Active buffs and Orders</h4>
      ${bf.length ? html`<ul>${bf.map(function (t, i) { return html`<li key=${i}>${t}</li>`; })}</ul>` : html`<div className="mute">None.</div>`}
      <h4>Special abilities</h4>
      ${ab.length ? html`<ul>${ab.map(function (t, i) { return html`<li key=${i}>${t}</li>`; })}</ul>` : html`<div className="mute">None.</div>`}
    </div>`;
  }

  /* ============================================================================
   * 4. COMBAT MATH MODAL & STAGE VIEW
   * ============================================================================ */

  function stageView(params, preAtk) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var R = WH.rules || {};
    var c = state.cb;
    if (!c) return null;

    var rs = c.res, st = rs ? rs.st : 0;
    var k = ['', 'hr', 'wr', 'sr'][st];
    var p = st === 3 ? 1 - c.by : c.by;
    var uid = st === 3 ? c.tid : c.uid;
    var units = ctx.units || state.units || [];
    var t = units.find(function (x) { return x.id === c.tid; });
    if (!t) return null;

    var ai = !!state.ai;
    var cp = ctx.cp || state.cp || [0, 0];
    var phase = ctx.phase || state.phase || '';
    var a0 = preAtk || (R.calcAtk ? R.calcAtk(c, ctx) : null);
    if (!a0) return null;

    var ggCost = R.stratCost11e ? R.stratCost11e(t.p, t.id, 1, ctx, 'gg') : 1;
    var rrCost = R.stratCost11e ? R.stratCost11e(p, uid, 1, ctx, 'rr') : 1;
    var canS = function (plIdx, code, targetId) { return R.canS ? R.canS(plIdx, code, targetId, ctx) : true; };

    var gg = st === 0 && c.kind === 'shoot' && !c.ow && phase === 'Shooting' &&
      (t.kw || '').indexOf('Infantry') >= 0 && !t.gg && cp[t.p] >= ggCost && canS(t.p, 'gg', t.id) && !(ai && t.p === 1);

    var onAdvance = function () {
      if (hasDice(c, rs, ctx, a0) && actions.spin && actions.rollStep) actions.spin(actions.rollStep, ro(c, st));
      else if (actions.rollStep) actions.rollStep();
    };

    var precAttackerLocked = !!(ai && c.by === 1);
    var spilledSaveCount = st === 3 && rs && Array.isArray(rs.sr)
      ? rs.sr.filter(function (x) { return x.spilledToBg; }).length
      : 0;

    return html`${rs ? (rs.log || []).map(function (l, i) { return html`<div key=${i} className="mute">${l}</div>`; }) : null}
      ${st < 3 && a0.lp ? html`<div className="step" style=${{ borderLeftColor: a0.lo ? 'var(--ok)' : undefined }}>
        <b>[PRECISION] (24.28)</b> — ${tag(c.by)} (Attacker) chooses Allocation Order (05.03):
        <div className="btns" style=${{ marginTop: '5px', gap: '6px' }}>
          <button type="button" className=${a0.lo ? 'go' : ''} disabled=${precAttackerLocked}
            onClick=${function () { if (actions.setCb) actions.setCb(Object.assign({}, c, { ld: true })); }}>
            🎯 Attached Leader: ${a0.ldrName || t.ldr} (Sv ${a0.svLdr}+${a0.invLdr < 9 ? '/' + a0.invLdr + '++' : ''}, ${a0.ldrWLeft}W)
          </button>
          <button type="button" className=${!a0.lo ? 'go' : ''} disabled=${precAttackerLocked}
            onClick=${function () { if (actions.setCb) actions.setCb(Object.assign({}, c, { ld: false })); }}>
            🛡️ Bodyguard: ${t.name} (Sv ${a0.svBg}+${a0.invBg < 9 ? '/' + a0.invBg + '++' : ''})
          </button>
        </div>
        <small className="mute">
          ${a0.lo
            ? 'Attacks target ' + (a0.ldrName || t.ldr) + ' first using their Save/Invuln; any excess attacks after they are destroyed spill onto the Bodyguard.'
            : 'Targeting Bodyguard models instead of the attached Leader.'}
        </small>
      </div>` : null}
      ${st < 3 && a0.lpBlockedByLos ? html`<div className="step">
        <b>[PRECISION] (24.28) — Leader Not Visible:</b> No attacking model has Line of Sight to <b>${t.ldr}</b> (blocked by terrain or &gt;15" Hidden). Attacks must be allocated to the Bodyguard.
      </div>` : null}
      ${gg ? html`<div className="step">
        <b>Go to Ground</b> (${ggCost} CP, ${tag(t.p)}): the target gets the Benefit of Cover and a 6+ Invulnerable Save.
        <button onClick=${function () { if (actions.goToGround) actions.goToGround(t); }}>Use</button>
      </div>` : null}
      ${k ? html`<h3>
        ${['', 'Hit', 'Wound', 'Save'][st]} rolls: ${ai && p === 1
          ? 'dice rolled by Player B (AI)'
          : (st === 1 && (a0.ow || a0.indBlind)
            ? 'Hit re-rolls prohibited (' + (a0.ow ? 'Snap Shooting, 15.09' : 'Indirect Fire, 10.07') + ')'
            : html`click a die to Command Re-Roll (${rrCost} CP; ${tag(p)} has ${cp[p]}${canS(p, 'rr', uid) ? '' : ', unavailable for this unit/phase'})`)}
      </h3>
      <p>
        ${(rs[k] || []).map(function (x, i) {
          var noClick = x.rr || (st === 1 && (a0.ow || a0.indBlind));
          var tipTxt = st === 3 && x.spilledToBg
            ? ('Spilled to Bodyguard save (' + (x.need > 6 ? 'impossible' : x.need + '+') + ')')
            : (st === 3 && a0.lo ? ('Leader save (' + (x.need > 6 ? 'impossible' : x.need + '+') + ')') : undefined);
          return html`<span key=${i} className=${'chip ' + (x.ok ? 'y' : 'n')} title=${tipTxt}
            style=${{
              cursor: noClick ? 'default' : 'pointer',
              outline: x.rr ? '2px solid var(--ink)' : (st === 3 && x.spilledToBg ? '2px dashed var(--ink)' : 'none')
            }}
            onClick=${function () { if (actions.rerollDie) actions.rerollDie(st, i); }}>${x.v}</span>`;
        })}
        ${spilledSaveCount ? html`<br/><small className="mute">Dashed outline = ${spilledSaveCount} excess save${spilledSaveCount > 1 ? 's' : ''} spilled to Bodyguard (${a0.snBg > 6 ? 'impossible' : a0.snBg + '+'}) after ${a0.ldrName || t.ldr} was slain (05.04).</small>` : null}
      </p>` : null}
      ${badge(
        st === 0 && a0.tor ? ro(c, 1) : ro(c, st),
        (st === 0 && a0.tor) ? 'wound dice (Torrent)' : ['hit dice', 'wound dice', 'save dice', 'damage dice'][st],
        ai
      )}
      ${(st === 1 || st === 2) && !(ai && c.by === 1) && WH.factions && WH.factions.aeldari &&
        (ctx.arm && ctx.arm[c.by] && ctx.arm[c.by].f === 'aeldari') ? (function () {
          var attU = units.find(function (z) { return z.id === c.uid; });
          var maxTok = attU && /\bAspect Warriors\b/i.test(attU.kw || '') ? Math.max(1, Math.floor((attU.initN || attU.n || 5) / 5)) : 0;
          var usedTok = (attU && attU.shrineTokensUsed) || 0;
          var arrNow = rs && rs[k];
          var failIdx = Array.isArray(arrNow) ? arrNow.findIndex(function (d) { return !d.ok && !d.shrine6; }) : -1;
          if (maxTok > usedTok && failIdx >= 0 && actions.useAspectShrineToken) {
            return html`<div className="step">
              <b>Aspect Shrine Token (${maxTok - usedTok}/${maxTok} left)</b>: change 1 failed ${st === 1 ? 'Hit' : 'Wound'} die into an unmodified <b>6</b>!
              <button className="go" style=${{ marginLeft: '8px' }}
                onClick=${function () { actions.useAspectShrineToken(attU.id, st, failIdx); }}>
                Spend Shrine Token (→ 6)
              </button>
            </div>`;
          }
          return null;
        })() : null}
      <div className="btns">
        <button className="go" onClick=${onAdvance}>${stLab(c, st, rs, ctx, ai, a0)}</button>
        ${st === 0 && !(ai && c.by === 1) && !(c.salvoIdx > 0) ? html`<button onClick=${function () {
          if (actions.setCb) actions.setCb(null);
          if (actions.setQa) actions.setQa(null);
        }}>Cancel</button>` : null}
      </div>`;
  }

  function combatModal(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var R = WH.rules || {};
    var c = state.cb;
    if (!c) return null;

    var units = ctx.units || state.units || [];
    var ai = !!state.ai, useLH = state.useLH !== false;
    var w = c.w, a = R.calcAtk ? R.calcAtk(c, ctx) : null;
    var attacker = units.find(function (x) { return x.id === c.uid; });
    var t = units.find(function (x) { return x.id === c.tid; });
    if (!a || !attacker || !t) return null;

    var rs = c.res, sk = c.kind === 'shoot' ? 'BS' : 'WS';
    var effSkill = w.k != null ? (a.effBS != null ? a.effBS : (w.k + (c.kind === 'shoot' ? (a.trueCv || 0) : 0))) : w.k;
    var minFail = a.indMode === 'blind' ? 6 : a.indMode === 'spotted' ? 4 : 2;
    var hn = a.ow ? (a.owMin || 6) : Math.min(6, Math.max((effSkill || 4) - (a.hm || 0), minFail));
    var sn = a.sn;
    var nd = function (n) { return n > 6 ? 'impossible (' + n + '+)' : n + '+'; };
    var chips = function (arr) {
      return (arr || []).map(function (x, i) {
        return html`<span key=${i} className=${'chip ' + (x.ok ? 'y' : 'n')}>${x.auto ? '\u2713' : x.v}</span>`;
      });
    };

    var indDesc = a.indMode === 'direct'
      ? 'Indirect Fire (10.07) \u2014 Mode: DIRECT (visible target: normal BS & re-rolls).'
      : a.indMode === 'spotted'
        ? 'Indirect Fire (10.07) \u2014 Mode: SPOTTED (stationary + friendly unit has LoS: target gets Benefit of Cover, unmodified 1\u20133 fail, NO Hit re-rolls).'
        : a.indMode === 'blind'
          ? 'Indirect Fire (10.07) \u2014 Mode: BLIND (no friendly spotter or moved: target gets Benefit of Cover, unmodified 1\u20135 fail, NO Hit re-rolls).'
          : '';

    var armedFn = R.armed || function () { return true; };
    var armedCount = (attacker.models || []).filter(function (m) { return armedFn(attacker, m); }).length;
    var woundNeed = a.anti > 0
      ? Math.min(a.anti, Math.max(a.wn[0] - (a.wm || 0), 2))
      : Math.min(6, Math.max(a.wn[0] - (a.wm || 0), 2));
    var critHitNeed = a.critHit || 6;
    var antiLabel = (function () {
      if (!a.anti) return '';
      var kwStr = (a.kx || w.kw || '');
      var mAnti = /\bAnti-([A-Za-z][A-Za-z -]*?)\s+\d\+/i.exec(kwStr);
      if (mAnti) return 'Anti-' + mAnti[1].trim() + ' ' + a.anti + '+';
      if (/\bAV4\b/.test(kwStr) && /Vehicle/i.test(t.kw || '')) return 'Anti-Vehicle ' + a.anti + '+';
      return 'Anti-Infantry ' + a.anti + '+';
    })();
    var rrDmgCost = R.stratCost11e ? R.stratCost11e(c.by, c.uid, 1, ctx, 'rr') : 1;

    var hzTriggered = function (hz) {
      return !!(hz && ((hz.fails != null && hz.fails > 0) || (hz.fails == null && hz.v <= (hz.t || 1))));
    };

    var closeLabel = rs
      ? (rs.fail && !hzTriggered(rs.hz) && !rs.sporeMW
        ? 'Confirm & Continue'
        : (rs.dmg && rs.dmg.length) || rs.mw || rs.sporeMW || hzTriggered(rs.hz)
          ? (ai && t.p === 1 ? 'Confirm & Continue: AI allocates casualties' : 'Allocate damage')
          : (ai && c.by === 1 ? 'Confirm & Continue' : 'Close'))
      : 'Close';

    return html`<div className="modal"><div className="mbox">
      <h2>
        ${c.kind === 'shoot' ? 'Shooting' : 'Melee'}: ${attacker.label} \u2192 ${t.label}
        ${c.salvoTotal > 1 ? html` <small className="mute">(Weapon ${(c.salvoIdx || 0) + 1} of ${c.salvoTotal})</small>` : null}
      </h2>
      ${ownerBar(c, t, ai)}
      <p className="mute">
        ${w.n}. ${a.models.length} model${a.models.length > 1 ? 's' : ''} attacking${c.kind === 'melee'
          ? ' (models within 2" horizontal Engagement Range of the target, 03.04 & 04.02; ' + armedCount + ' armed in the unit)'
          : ''}. Check the math before rolling.
      </p>

      <div className="step">
        <b>Attacks</b>: ${a.models.length} \u00d7 A ${w.A}${a.models.some(function (x) { return x.b; })
          ? ' + bonus per model (' + a.models.map(function (x) { return x.b; }).join(', ') + ')'
          : ''}${(w.kw || '').indexOf('RF') >= 0 ? '. Rapid Fire: +1 inside half range.' : ''}${(w.kw || '').indexOf('BL') >= 0
          ? '. Blast: +1 per 5 target models (target has ' + a.tm + ').' : ''}
      </div>

      <div className="step">
        <b>Step A: Hit</b><br/>
        ${a.bg ? html`<span className="bad">Close-Quarters / Engaged Vehicle (10.06 / 17.03): -1 to Hit.</span><br/>` : null}
        ${a.fz && a.fz.length ? html`<span className="ok">Fire Zone Purge: ${a.fz.join('; ')}.</span><br/>` : null}
        ${a.bk ? html`<span className="bad">Damaged vehicle (at or below 1/3 of starting Wounds): -1 to all Hit rolls.</span><br/>` : null}
        ${a.trueCv ? html`<span className="bad">Benefit of Cover (13.08): Base BS ${w.k}+ \u2192 Effective BS ${effSkill}+ (+1 BS; stacks with Hit modifiers).</span><br/>` : null}
        ${indDesc ? html`<span className=${a.indMode === 'direct' ? 'ok' : 'bad'}>${indDesc}</span><br/>` : null}
        ${(a.ch || []).map(function (x, i) { return html`<span key=${'h' + i} className=${x[0]}>${x[1]}<br/></span>`; })}
        ${a.tor ? 'Torrent weapon' : (effSkill != null && effSkill !== w.k ? 'Base ' + sk + ' ' + w.k + '+ \u2192 Effective ' + sk + ' ' + effSkill + '+' : sk + ' ' + w.k + '+')}${a.hm && !a.tor ? ', Hit modifier ' + (a.hm > 0 ? '+' : '') + a.hm : ''}${a.ow ? '. Fire Overwatch (Snap Shooting, 15.09): hits only on unmodified ' + (a.owMin || 6) + ((a.owMin && a.owMin < 6) ? '+' : '') + ', no re-rolls' : ''}.
        ${a.tor
          ? html` <b>Torrent: every attack hits automatically (no Hit roll).</b>`
          : html` <b>Needs a ${hn}+ to Hit.</b> An unmodified 6 always hits, and an unmodified 1 always fails.`}
        ${a.lh ? ' Lethal Hits (24.23): Critical Hits (unmodified ' + critHitNeed + '+) may auto-wound.' : ''}
        ${a.shd ? ' Sustained Hits D3: each unmodified ' + critHitNeed + '+ adds D3 extra hits.' : ''}
        ${a.sh ? ' Sustained Hits ' + a.sh + ': each unmodified ' + critHitNeed + '+ adds ' + a.sh + ' extra hit' + (a.sh > 1 ? 's' : '') + '.' : ''}
        ${a.lh && a.dw && (!rs || rs.st < 2) ? html`<div style=${{ marginTop: '4px' }}>
          <label>
            <input type="checkbox" disabled=${ai && c.by === 1} checked=${useLH}
              onChange=${function (e) { if (actions.setUseLH) actions.setUseLH(e.target.checked); }}/>
            <b>Use Lethal Hits (24.23)</b> <small className="mute">(uncheck to roll Wounds and fish for Devastating Wounds)</small>
          </label>
        </div>` : null}
      </div>

      <div className="step">
        <b>Step B: Wound</b><br/>
        ${(a.cw || []).map(function (x, i) { return html`<span key=${'w' + i} className=${x[0]}>${x[1]}<br/></span>`; })}
        Attacker S ${a.S} vs Defender T ${a.T}: ${a.wn[1]}. <b>Needs a ${woundNeed}+ to Wound</b>${a.anti > 0 ? ' (' + antiLabel + ' Critical Wound overrides S vs T)' : ''}${a.wm ? ' (base ' + a.wn[0] + '+, ' + (a.wm > 0 ? 'improved by +' + a.wm : 'worsened by ' + a.wm) + ')' : ''}. An unmodified 6 always wounds, and an unmodified 1 always fails.${a.dw ? ' Devastating Wounds (24.10): each Critical Wound inflicts Mortal Wounds equal to Damage (no saves), capped at 1 model max per Critical Wound (excess damage does not spill).' : ''}
      </div>

      <div className="step">
        <b>Step C: Armor Save (defender)</b><br/>
        Sv ${a.sv}+ with AP -${a.ap} gives ${a.sv + a.ap}+ (armor).${a.inv < 9 ? ' Invulnerable save ' + a.inv + '+ (ignores AP).' : ''}
        ${a.lo ? ' [PRECISION] (24.28): saves use the Leader (' + t.ldr + '): Sv ' + a.sv + '+' + (a.inv < 9 ? ', Invulnerable ' + a.inv + '+' : ', no Invulnerable save') + (a.failsToKillLdr > 0 && a.snBg !== a.sn ? ' (lowest dice first until ' + a.failsToKillLdr + ' fail' + (a.failsToKillLdr > 1 ? 's' : '') + ' slay ' + t.ldr + ', then remaining saves spill to Bodyguard ' + nd(a.snBg) + ')' : '') + '. ' : ' '}
        ${(a.cs || []).map(function (x, i) { return html`<span key=${'s' + i} className=${x[0]}>${x[1]} </span>`; })}
        <b>Uses the better: needs a ${nd(sn)} to Save.</b>
        ${a.mk ? ' Makari is alive, so saves are rolled one by one at his 2+ Invulnerable Save. The first failed save destroys Makari; every remaining wound then uses Ghazghkull: needs a ' + nd(a.snG) + ' (better of armour ' + (a.sv + a.ap) + '+ or his 4+ Invulnerable Save).' : ''}
      </div>

      ${(function () {
        var isPsyW = /\b(?:PSY|Psychic)\b/i.test((w && w.kw) || '');
        var fnpNorm = R.fnpOf ? R.fnpOf(t, false, ctx, { forLeader: !!a.lo, isPsychic: isPsyW }) : null;
        var fnpMw = R.fnpOf ? R.fnpOf(t, true, ctx, { forLeader: !!a.lo, isPsychic: isPsyW }) : null;
        var fnpNote = '';
        if (fnpNorm) {
          fnpNote = 'Defender Feel No Pain ' + fnpNorm + '+ (24.12): rolled per point of damage during casualty allocation' +
            (fnpMw && fnpMw < fnpNorm ? (' (' + fnpMw + '+ vs Mortal/Devastating Wounds)') : '') + '.';
        } else if (fnpMw && (a.dw || /Plagueburst Mortar/i.test(w.n || ''))) {
          fnpNote = 'Defender Feel No Pain ' + fnpMw + '+ vs Mortal/Devastating Wounds (24.12): rolled per Mortal Wound during casualty allocation.';
        }
        return html`<div className="step">
          <b>Step D: Damage</b><br/>
          ${w.D}${a.dm ? ' +1' : ''}${a.dmgMod ? (a.dmgMod > 0 ? ' +' + a.dmgMod : ' ' + a.dmgMod) + ' (min 1)' : ''} Wounds lost per failed save.${a.dw ? ' Devastating Wounds packets are resolved per attack (1-model max cap per packet, 24.10).' : ''}${a.mtX ? ' Melta ' + a.mtX + ': a failed save from a model within half range (' + (w.R / 2) + ' Units) adds +' + a.mtX + ' Damage (' + a.mtn + ' of ' + a.models.length + ' attacking model' + (a.models.length === 1 ? ' is' : 's are') + ' in half range).' : ''}${a.hz ? ' Hazard Roll (06.03 / 24.15): on a ' + (a.hzt > 1 ? '1 or 2' : '1') + ' the firing unit suffers ' + a.hz + ' Mortal Wound' + (a.hz > 1 ? 's' : '') + ' per failed roll.' : ''}
          ${fnpNote ? html`<br/><span className="ok"><b>${fnpNote}</b></span>` : null}
        </div>`;
      })()}

      ${!rs || rs.st < 4
        ? stageView(params, a)
        : html`<h3>${attacker.label} ${c.kind === 'shoot' ? 'shot' : 'fought'} ${t.label} and rolled... (green = success)</h3>
          ${rs.fail ? html`<p className="bad" style=${{ fontWeight: 700 }}>${rs.fail}</p>` : null}
          <p>Attacks: ${(rs.ats || []).join(' + ')} = ${rs.total}</p>
          <p>${a.tor ? 'Hit rolls (Torrent \u2014 auto-hit)' : ('Hit rolls (' + hn + '+)')}: ${chips(rs.hr)} \u2192 ${rs.hits} hit${rs.hits === 1 ? '' : 's'}${rs.lh ? ' (' + rs.lh + ' Lethal: auto-wound)' : ''}${rs.sus ? ' (+' + rs.sus + ' Sustained extra hits)' : ''}</p>
          <p>Wound rolls (${woundNeed}+): ${chips(rs.wr)} \u2192 ${rs.nw} wound${rs.nw === 1 ? '' : 's'}${rs.dw ? ' (' + rs.dw + ' Devastating: [' + (rs.dwPkts || []).map(function (p) { return p.dmg; }).join(', ') + '] non-spilling MW packets, 1-model cap)' : ''}</p>
          <p>Save rolls (${nd(sn)}): ${chips(rs.sr)} \u2192 ${(rs.dmg || []).length} failed${(rs.dmg || []).length ? '. Damage per failed save: ' : ''}${(rs.dmg || []).map(function (v, i) {
            var alreadyRr = (rs.dr || []).indexOf(i) >= 0;
            var canRr = /D/.test(String(w.D)) && !alreadyRr;
            return html`<span key=${i} className="chip"
              style=${{ cursor: canRr ? 'pointer' : 'default', outline: alreadyRr ? '2px solid var(--ink)' : 'none', padding: '0 4px' }}
              onClick=${function () { if (actions.rerollDmg) actions.rerollDmg(i); }}>${v}</span>`;
          })}${(rs.dmg || []).length && /D/.test(String(w.D)) ? ' (click a damage die to Command Re-Roll, ' + rrDmgCost + ' CP)' : ''}</p>
          ${rs.sporeNote ? html`<p className="ok">${rs.sporeNote}</p>` : null}
          ${rs.shakenNote ? html`<p className="ok">${rs.shakenNote}</p>` : null}
          ${rs.hz ? html`<p>${rs.hz.t > 1 ? 'Hazard Roll (06.03)' : 'Push Dat Button'}: rolled ${(rs.hz.rolls || [rs.hz.v]).join(', ')} (fails on ${rs.hz.t > 1 ? '1\u20132' : '1'}). ${rs.hz.mw > 0 && hzTriggered(rs.hz) ? 'The firing unit suffers ' + rs.hz.mw + ' Mortal Wound' + (rs.hz.mw > 1 ? 's' : '') + '.' : 'No effect.'}</p>` : null}
          <div className="btns">
            <button className="go" onClick=${function () { if (actions.afterRes) actions.afterRes(); }}>${closeLabel}</button>
          </div>`}
    </div></div>`;
  }

  /* ============================================================================
   * 5. CHARGE, EXPLOSION, OBJECTIVE CONTROL, STICKY, SKIP & AI REPORT MODALS
   * ============================================================================ */

  function cgModal(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var R = WH.rules || {};
    var cg = state.cg;
    if (!cg) return null;

    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var cp = ctx.cp || state.cp || [0, 0];
    var bt = (ctx && ctx.bt) || state.bt || { round: 1, idx: 0, ph: 0 };
    var ai = !!state.ai;
    var charger = units.find(function (x) { return x.id === cg.uid; });
    if (!charger) return null;

    var r = cg.res;
    var shPen = R.isShaken && R.isShaken(charger, ctx) ? 2 : 0;
    var mvMod = R.getMoveMod ? R.getMoveMod(charger, ctx) : {};
    var chBonus = mvMod.chargeBonus || 0;
    var chFid = arm[charger.p] && arm[charger.p].f;
    var chHooks = R.getFactionHooks ? R.getFactionHooks(chFid) : null;
    var isEmpowered = chFid === 'drukhari' && charger.emp === (bt.round + '-' + bt.idx + '-' + bt.ph);
    var hasFreeChargeReroll = !!(
      charger.ldr === 'Blade Champion' || isEmpowered ||
      (chHooks && typeof chHooks.canChargeReroll === 'function' && chHooks.canChargeReroll(charger, ctx))
    );
    var freeLabel = charger.ldr === 'Blade Champion' ? 'Blade Champion'
      : isEmpowered ? 'Empowered (Power From Pain)'
      : chFid === 'custodes' ? 'Dread Host'
      : chFid === 'orcs' ? 'Da Big Hunt'
      : chFid === 'tyranids' ? 'Synaptic Charge Aura'
      : 'Free Charge Re-Roll';
    var rrCost = R.stratCost11e ? R.stratCost11e(charger.p, charger.id, 1, ctx, 'rr') : 1;
    var canRr = R.canS ? R.canS(charger.p, 'rr', charger.id, ctx) : true;
    var runRoll = function (arg) {
      var hint = (arg === 3 || arg === 4) ? { count: 1, label: '1D6 Charge Re-Roll' } : { count: 2, label: '2D6 Charge Roll' };
      if (actions.spin && actions.rollCharge) actions.spin(function () { actions.rollCharge(arg); }, charger.p, hint);
      else if (actions.rollCharge) actions.rollCharge(arg);
    };

    // Standard 11e Roll-First Charge Modal (11.02 & 11.04)
    if (cg.stage === 'roll') {
      var skyPen = (cg.sky && !/Hover/i.test(charger.kw || '')) ? 2 : 0;
      var eligAfter = new Set(cg.eligibleTids || []);
      var enemies12 = (cg.enemyIds12 || [])
        .map(function (tid) {
          var tu = units.find(function (z) { return z.id === tid && z.status === 'placed'; });
          return tu ? { t: tu, d: R.edU ? R.edU(charger, tu, ctx) : 0 } : null;
        })
        .filter(Boolean)
        .sort(function (a, b) { return a.d - b.d; });
      var wantReroll = !!(r && (!r.ok || r.canTryHigher));

      return html`<div className="modal"><div className="mbox">
        <h2>${cg.heroicMode ? 'Heroic Intervention' : 'Declare Charge'}: ${charger.label}</h2>
        ${badge(charger.p, 'charge 2D6 (11.02)', ai)}

        <div className="step">
          <b>11e Charge Roll (11.02 &amp; 11.04):</b> Roll 2D6 first to set your <b>Maximum Distance</b>${cg.heroicMode === 'fray' ? ' (Into the Fray: capped at 6")' : ''}, then select any enemy unit(s) within that distance base-to-base.
          ${chBonus ? html`<br/><span className="ok">Charge bonus: +${chBonus}"</span>` : null}
          ${shPen ? html`<br/><span className="bad">Shaken penalty: \u2212${shPen}"</span>` : null}
          ${cg.sky ? html`<br/><span className="ok">Taking to the Skies (21.03): ${skyPen ? '\u2212' + skyPen + '" to roll, ' : ''}ignores terrain &amp; models while moving</span>` : null}
        </div>

        ${enemies12.length ? html`<div className="step">
          <b>Enemy units within 12":</b>
          ${enemies12.map(function (item) {
            var reqRoll = Math.max(2, Math.ceil(item.d - chBonus + shPen + skyPen));
            var reached = r ? eligAfter.has(item.t.id) : false;
            return html`<div key=${item.t.id} style=${{ marginTop: '2px', fontSize: '13px' }}>
              <b>${item.t.label}</b> \u2014 ${item.d.toFixed(1)}" away
              ${!r
                ? html` <small className="mute">(needs 2D6 \u2265 ${reqRoll})</small>`
                : reached
                  ? html` <span className="ok" style=${{ fontWeight: 700 }}>\u2714 Reachable</span>`
                  : html` <small className="bad">\u2717 Out of range (${item.d.toFixed(1)}" &gt; ${r.maxDist}")</small>`}
            </div>`;
          })}
        </div>` : null}

        ${!r && /Fly/i.test(charger.kw || '') && !(ai && charger.p === 1) ? html`<div className="btns" style=${{ marginBottom: '6px' }}>
          <button className=${cg.sky ? 'go' : ''} onClick=${function () { if (actions.toggleChargeSky) actions.toggleChargeSky(); }}>
            Take to the Skies (21.03): ${cg.sky ? 'ON' : 'OFF'}${/Hover/i.test(charger.kw || '') ? ' (Hover 0")' : ' (\u22122")'}
          </button>
        </div>` : null}

        ${!r
          ? html`<div className="btns">
              <button className="go" onClick=${function () { runRoll(); }}>${ai && charger.p === 1 ? 'AI rolls 2D6' : 'Roll 2D6'}</button>
              ${(ai && charger.p === 1) || cg.heroicMode ? null : html`<button onClick=${function () { if (actions.closeCg) actions.closeCg(); }}>Cancel</button>`}
            </div>`
          : html`<div>
              <p>
                <span className="chip">${r.a}</span><span className="chip">${r.b}</span>
                Rolled ${r.a} + ${r.b} = ${r.a + r.b}${r.cb ? ' + ' + r.cb + ' (bonus)' : ''}${r.pen ? ' \u2212 ' + r.pen + ' (Shaken)' : ''}${r.skyPen ? ' \u2212 ' + r.skyPen + ' (Skies)' : ''} \u2192 <b>${r.maxDist}"</b>.
                <br/><b>${r.msg}</b>
              </p>
              ${(r.fr || []).map(function (x, fi) {
                return html`<div key=${'f' + fi + '_' + x[0]} className="step">
                  <b>Free Charge re-roll</b>: Die ${x[0]} showed ${x[1]} \u2192
                  <span className="chip y">${x[2]}</span>${ai && charger.p === 1 ? ' (automatic, no CP)' : ' (no CP spent)'}.
                </div>`;
              })}
              ${gtOn(charger, arm) && !(ai && charger.p === 1) && wantReroll
                ? [[1, r.a], [2, r.b]]
                    .filter(function (pair) { return pair[1] === 1 && !(r.fr || []).some(function (x) { return x[0] === pair[0]; }); })
                    .map(function (pair) {
                      return html`<div key=${'g' + pair[0]} className="btns">
                        <button onClick=${function () { runRoll(pair[0] + 2); }}>Green Tide: re-roll die ${pair[0]} (free, no CP)</button>
                      </div>`;
                    })
                : null}
              ${wantReroll && !r.rr && cp[charger.p] >= rrCost && canRr && !(ai && charger.p === 1)
                ? html`<div className="btns">
                    <button onClick=${function () { runRoll(6); }}>Command Re-Roll: re-roll BOTH 2D6 (${rrCost} CP, 15.02)</button>
                  </div>`
                : null}
              ${hasFreeChargeReroll && !(ai && charger.p === 1) && wantReroll && !r.bc
                ? html`<div className="btns">
                    <button onClick=${function () { runRoll(5); }}>${freeLabel}: re-roll the Charge roll (free, no CP)</button>
                  </div>`
                : null}
              <div className="btns">
                <button className="go" onClick=${function () { if (actions.closeCg) actions.closeCg(); }}>
                  ${r.ok ? 'Select Charge Targets (' + (cg.eligibleTids || []).length + ' in range) \u203a' : 'Close (Charge Failed)'}
                </button>
              </div>
            </div>`}
      </div></div>`;
    }

    // Compact AI Impact-Mortal Charge Modal (!cg.stage — used for Contemptor-Achillus / Warboss in Mega Armour / Krootox Rampagers)
    var ts = (cg.tids || [cg.tid]).map(function (id) { return units.find(function (x) { return x.id === id; }); }).filter(Boolean);
    var reqVal = Math.max(2, Math.ceil((cg.d || 0) - (cg.e || 0)) + shPen - chBonus);

    return html`<div className="modal"><div className="mbox">
      <h2>Charge: ${charger.label} \u2192 ${ts.map(function (x) { return x.label; }).join(' + ')}</h2>
      ${badge(charger.p, 'charge 2D6', ai)}
      <div className="step"><b>Distance</b>: ${(cg.d || 0).toFixed(1)}" base-to-base \u2014 needs <b>${reqVal}+</b>${shPen ? ' (Shaken \u2212' + shPen + ')' : ''}${chBonus ? ' (bonus +' + chBonus + ')' : ''}.</div>
      ${!r
        ? html`<div className="btns">
            <button className="go" onClick=${function () { runRoll(); }}>${ai && charger.p === 1 ? 'AI rolls 2D6' : 'Roll 2D6'}</button>
            ${ai && charger.p === 1 ? null : html`<button onClick=${function () { if (actions.setCg) actions.setCg(null); }}>Cancel</button>`}
          </div>`
        : html`<p>
            <span className="chip">${r.a}</span><span className="chip">${r.b}</span>
            Rolled ${r.a} + ${r.b} = ${r.a + r.b}${r.cb ? ' + ' + r.cb : ''}${r.pen ? ' \u2212 ' + r.pen + ' (Shaken)' : ''}. <b>${r.msg}</b>
          </p>
          ${r.krush ? html`<div className="step">
            <b>${r.krush.name}</b>: rolled ${r.krush.v} (${r.krush.need || 3}+ = D3 MW).
            ${r.krush.mw ? r.krush.tlabel + ' suffers ' + r.krush.mw + ' Mortal Wound' + (r.krush.mw > 1 ? 's' : '') + '!' : 'No effect.'}
          </div>` : null}
          ${(r.fr || []).map(function (x, fi) {
            return html`<div key=${'f' + fi + '_' + x[0]} className="step">
              <b>Free Charge re-roll</b>: Die ${x[0]} showed ${x[1]} \u2192 <span className="chip y">${x[2]}</span>.
            </div>`;
          })}
          <div className="btns">
            <button className="go" onClick=${function () { if (actions.closeCg) actions.closeCg(); }}>Confirm &amp; Continue</button>
          </div>`}
    </div></div>`;
  }

  function exModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions, ex = state.ex;
    if (!ex) return null;

    return html`<div className="modal"><div className="mbox">
      <h2>${ex.isTransport ? 'Transport destroyed' : 'Deadly Demise'}: ${ex.name}</h2>
      ${badge(ex.p, ex.isTransport ? 'Emergency Disembark & Deadly Demise' : ('Deadly Demise ' + (ex.ddSpec || '1') + ' (24.08)'), !!state.ai)}
      ${(ex.rep || []).map(function (r, i) {
        return html`<div key=${i} className="step">
          ${r.h ? html`<b>${r.h}</b><br/>` : null}${r.t}
          ${r.d ? r.d.map(function (v, j) { return html`<span key=${j} className=${'chip' + (v <= 2 ? ' n' : '')}>${v}</span>`; }) : null}
        </div>`;
      })}
      <div className="btns">
        <button className="go" onClick=${function () { if (actions.exGo) actions.exGo(); }}>
          ${ex.items && ex.items.length ? 'Allocate mortal wounds' : 'Close'}
        </button>
      </div>
    </div></div>`;
  }

  function scModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions, sc = state.sc;
    if (!sc) return null;

    return html`<div className="modal"><div className="mbox">
      <h2>End of Command Phase: Objective Control</h2>
      ${(sc.c || []).map(function (o, i) {
        return html`<div key=${i} className="step">
          <b>Objective ${i + 1}</b><br/>
          Player A: ${o.oc[0]} OC ${o.det[0].length ? '(' + o.det[0].join(', ') + ')' : ''}<br/>
          Player B: ${o.oc[1]} OC ${o.det[1].length ? '(' + o.det[1].join(', ') + ')' : ''}<br/>
          ${o.h == null
            ? 'Tied: nobody controls it.'
            : o.sticky
              ? 'Player ' + (o.h ? 'B' : 'A') + ' keeps it (Sticky Objective).'
              : 'Player ' + (o.h ? 'B' : 'A') + ' controls it (highest total OC).'}
        </div>`;
      })}
      <div className="step"><b>Primary VP for Player ${sc.ap ? 'B' : 'A'}</b>: ${sc.pts} VP. ${sc.why}</div>
      <div className="btns">
        <button className="go" onClick=${function () { if (actions.setSc) actions.setSc(null); }}>Close</button>
      </div>
    </div></div>`;
  }

  function stkModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions, stkPop = state.stkPop;
    if (!stkPop) return null;

    var items = stkPop.items || [];
    var hasVirulent = items.some(function (z) { return /Virulent Vectorium/.test(z.why || ''); });

    return html`<div className="modal"><div className="mbox">
      <h2>Sticky Objective${items.length > 1 ? 's' : ''}: ${tag(stkPop.p)}</h2>
      ${items.map(function (z) {
        return html`<div key=${z.i} className="step">
          <b>Objective ${z.i + 1}</b> just became Sticky.<br/>
          Triggered by: ${z.why}.
        </div>`;
      })}
      <div className="step">
        <b>What Sticky Objective means</b><br/>
        You keep control of the Objective Marker, and keep scoring Primary VP from it, even after your units move off it.
        You only lose control if the opponent has more total Objective Control (OC) on it than you at the start or end of a turn.${hasVirulent
          ? ' With Virulent Vectorium, enemy units within 3 Units of your sticky Objective are also Afflicted.' : ''}
      </div>
      <div className="btns">
        <button className="go" onClick=${function () { if (actions.setStkPop) actions.setStkPop(null); }}>Close</button>
      </div>
    </div></div>`;
  }

  function repModal(params, opts) {
    var u = unpack(params);
    var state = u.state, actions = u.actions;
    var o = opts || {};
    var aiRep = o.rep || state.aiRep;
    if (!aiRep) return null;

    var ai = state.ai !== false;
    var aiTrails = Array.isArray(state.aiTrails) ? state.aiTrails : [];
    var isPast = !!o.isPast;

    return html`<div className=${isPast ? 'panelrep aisum-past' : 'panelrep aisum-live'}>
      ${!o.hideBadge ? html`<div className="badge b1" style=${isPast ? { opacity: 0.72 } : undefined}>
        ${isPast ? 'LAST AI ACTION' : (pn(1, ai) + ((aiRep.dice || []).length ? ' ROLLING' : ' REPORT'))}
      </div>` : null}
      <h2 style=${{ fontSize: '13px', margin: '3px 0 4px' }}>${aiRep.title}</h2>
      ${(aiRep.dice || []).map(function (d, i) {
        return html`<div key=${i} className="step" style=${{ margin: '4px 0' }}>
          <b>${d.l}</b>: ${(d.v || []).map(function (v, j) {
            return html`<span key=${j} className=${'chip' + (d.ok === undefined ? '' : d.ok ? ' y' : ' n')}>${v}</span>`;
          })}
        </div>`;
      })}
      ${(aiRep.lines || []).map(function (l, i) { return html`<p key=${i} style=${{ margin: '3px 0' }}>${l}</p>`; })}
      ${!isPast && /^Movement/.test(aiRep.title || '') && aiTrails.length
        ? html`<h3>All AI moves this phase</h3>
          ${aiTrails.map(function (t, i) { return html`<div key=${i} className="mute">${t.label}: ${t.note}</div>`; })}`
        : null}
      ${!o.inline && !isPast ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.repOk) actions.repOk(); }}>Confirm &amp; Continue</button>
      </div>` : null}
    </div>`;
  }

  function skipPhaseModal(params) {
    var u = unpack(params);
    var state = u.state, actions = u.actions, scf = state.skipConfirm;
    if (!scf) return null;

    var onNo = function () { if (actions.cancelNextPhase) actions.cancelNextPhase(); };
    var onYes = function () { if (actions.confirmNextPhase) actions.confirmNextPhase(); };

    return html`<div className="modal" onClick=${onNo}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="Confirm Next Phase" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>${scf.phase || 'Next'} Phase: ${tag(scf.p || 0)}</h2>
        <p>${scf.text}</p>
        <div className="btns">
          <button className="go" onClick=${onYes}>Yes</button>
          <button onClick=${onNo}>No</button>
        </div>
      </div>
    </div>`;
  }

  function secPromptModal(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var sp = state.secPrompt;
    if (!sp) return null;

    var R = WH.rules || {};
    var ai = !!state.ai;
    var units = ctx.units || state.units || [];
    var terrain = normTerrain(ctx);
    var objs = terrain.obj || [];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var vp = state.vp || [[0, 0], [0, 0]];
    var ob = state.ob || (typeof actions.ctrl === 'function' ? actions.ctrl() : null);

    if (sp.kind === 'tempting_pick') {
      var ownerP = sp.cardOwner != null ? sp.cardOwner : 0;
      var chooserP = sp.chooser != null ? sp.chooser : (1 - ownerP);
      var ownerDeck = dk[ownerP] || {};
      var cands = R.eligibleTemptingObjectives11e
        ? R.eligibleTemptingObjectives11e(ownerP, ctx)
        : objs.map(function (_, idx) { return idx; });
      var selObj = sp.selectedObj != null
        ? sp.selectedObj
        : (ownerDeck.temptingObj != null ? ownerDeck.temptingObj : (cands[0] || 0));

      return html`<div className="modal">
        <div className="mbox" role="dialog" aria-modal="true" aria-label="A Tempting Target Nomination" onClick=${function (e) { e.stopPropagation(); }}>
          <h2>A Tempting Target — Opponent Nomination</h2>
          <div className=${'badge b' + chooserP}>${pn(chooserP, ai)} CHOOSES OBJECTIVE</div>
          <p>
            ${tag(ownerP)} drew <b>A Tempting Target</b>! As their opponent, ${tag(chooserP)} must nominate one <b>No Man’s Land Objective Marker</b>.
            If ${tag(ownerP)} controls that objective at the end of their turn, they score <b>5 VP</b>.
          </p>
          <div className="step">
            <b>Select Tempting Target Objective Marker:</b>
            <div style=${{ marginTop: '6px' }}>
              ${cands.map(function (oIdx) {
                var o = objs[oIdx] || { x: 0, y: 0 };
                var holder = ob && ob[oIdx] ? ob[oIdx].h : null;
                var hTxt = holder === 0 ? 'Controlled by Player A' : holder === 1 ? 'Controlled by Player B' : 'Uncontrolled';
                var activePick = selObj === oIdx;
                return html`<button key=${'tt_pick_' + oIdx}
                  className=${'u' + (activePick ? ' act sg' : '')}
                  style=${{ fontWeight: activePick ? 700 : 500 }}
                  onClick=${function () {
                    if (actions.updateSecPrompt) actions.updateSecPrompt({ selectedObj: oIdx });
                    if (actions.setTemptingObj) actions.setTemptingObj(ownerP, oIdx, true);
                  }}>
                  ${activePick ? '✔ ' : ''}Objective ${oIdx + 1} <small className="mute">(X ${o.x}, Y ${o.y} · ${hTxt})</small>
                </button>`;
              })}
            </div>
          </div>
          <div className="btns">
            <button className="go" onClick=${function () {
              if (actions.confirmSecPrompt) actions.confirmSecPrompt({ selectedObj: selObj });
            }}>
              Confirm Objective ${selObj + 1} as Tempting Target
            </button>
          </div>
        </div>
      </div>`;
    }

    if (sp.kind === 'tempting_ai_picked') {
      var oIdxAi = sp.objIdx != null ? sp.objIdx : ((dk[0] && dk[0].temptingObj) || 0);
      var oAi = objs[oIdxAi] || null;
      return html`<div className="modal">
        <div className="mbox" role="dialog" aria-modal="true" aria-label="A Tempting Target Drawn" onClick=${function (e) { e.stopPropagation(); }}>
          <h2>A Tempting Target Drawn</h2>
          <div className="badge b1">${pn(1, true)} NOMINATED OBJECTIVE ${oIdxAi + 1}</div>
          <p>
            You drew <b>A Tempting Target</b>! Your opponent (${tag(1)}) nominated <b>Objective ${oIdxAi + 1}</b>${oAi ? ' (X ' + oAi.x + ', Y ' + oAi.y + ')' : ''} in No Man’s Land.
          </p>
          <div className="step">
            Control <b>Objective ${oIdxAi + 1}</b> at the end of your turn to score <b>5 VP</b>.
          </div>
          <div className="btns">
            <button className="go" onClick=${function () { if (actions.confirmSecPrompt) actions.confirmSecPrompt(); }}>
              Got It — Target Objective ${oIdxAi + 1}
            </button>
          </div>
        </div>
      </div>`;
    }

    if (sp.kind === 'beacon_pick') {
      var bOwner = sp.cardOwner != null ? sp.cardOwner : 0;
      var bDeck = dk[bOwner] || {};
      var bUnits = R.eligibleBeaconUnits11e
        ? R.eligibleBeaconUnits11e(bOwner, ctx)
        : units.filter(function (z) { return z.p === bOwner && z.status === 'placed' && !/Aircraft|Fortification/i.test(z.kw || ''); });
      var selUid = sp.selectedUid || bDeck.beaconUid || (bUnits[0] ? bUnits[0].id : '');

      return html`<div className="modal">
        <div className="mbox" role="dialog" aria-modal="true" aria-label="Beacon Unit Nomination" onClick=${function (e) { e.stopPropagation(); }}>
          <h2>Beacon — Nominate Friendly Unit</h2>
          <div className=${'badge b' + bOwner}>${pn(bOwner, ai)} NOMINATES BEACON UNIT</div>
          <p>
            ${tag(bOwner)} drew <b>Beacon</b>! Select <b>1 friendly unit</b> on the battlefield.
            At the end of your opponent’s turn, score <b>3 VP</b> if this unit is wholly outside your Deployment Zone, or <b>5 VP</b> if it is wholly outside your territory.
          </p>
          ${bUnits.length
            ? html`<div className="step">
                <b>Choose your Beacon Unit:</b>
                <div style=${{ marginTop: '6px', maxHeight: '260px', overflowY: 'auto' }}>
                  ${bUnits.map(function (bu) {
                    var mv = R.Mof ? R.Mof(bu, ctx) : '?';
                    var st = R.beaconUnitStatus11e ? R.beaconUnitStatus11e(bu, bOwner, ctx) : { label: '', vp: 0 };
                    var isPicked = selUid === bu.id;
                    return html`<button key=${'bc_pick_' + bu.id}
                      className=${'u' + (isPicked ? ' act sg' : '')}
                      style=${{ fontWeight: isPicked ? 700 : 500 }}
                      onClick=${function () {
                        if (actions.updateSecPrompt) actions.updateSecPrompt({ selectedUid: bu.id });
                        if (actions.setBeaconUnit) actions.setBeaconUnit(bOwner, bu.id, true);
                      }}>
                      ${isPicked ? '✔ ' : ''}${bu.label}
                      <small className=${st.vp >= 3 ? 'ok' : 'mute'}> · M ${mv}" · ${(bu.models || []).length}/${bu.n} models · ${st.label}</small>
                    </button>`;
                  })}
                </div>
              </div>`
            : html`<div className="step">
                <b className="bad">No eligible non-Aircraft / non-Fortification unit is currently on the battlefield.</b><br/>
                <small className="mute">You may discard Beacon at the end of your turn for +1 CP.</small>
              </div>`}
          <div className="btns">
            <button className="go" onClick=${function () {
              if (actions.confirmSecPrompt) actions.confirmSecPrompt({ selectedUid: selUid });
            }}>
              ${bUnits.length ? 'Confirm Beacon Unit' : 'Close'}
            </button>
          </div>
        </div>
      </div>`;
    }

    if (sp.kind === 'burden_pick') {
      var gOwner = sp.cardOwner != null ? sp.cardOwner : 0;
      var gDeck = dk[gOwner] || {};
      var entries = R.eligibleBurdenGuardsByObj11e
        ? R.eligibleBurdenGuardsByObj11e(gOwner, ctx, gDeck)
        : [];
      var guardsMap = gDeck.burdenGuards || {};

      return html`<div className="modal">
        <div className="mbox" role="dialog" aria-modal="true" aria-label="Burden of Trust Guard Nomination" onClick=${function (e) { e.stopPropagation(); }}>
          <h2>Burden of Trust — Assign Objective Guards</h2>
          <div className=${'badge b' + gOwner}>${pn(gOwner, ai)} ASSIGNS GUARD UNITS</div>
          <p>
            For each Objective Marker you control, nominate <b>1 friendly unit</b> within range to guard it.
            At the end of your opponent’s turn, score <b>2 VP</b> for each guarded objective you still control with its guard unit still within range (max <b>5 VP</b>).
          </p>
          ${entries.length
            ? html`<div className="step">
                ${entries.map(function (entry) {
                  var oIdx = entry.objIdx;
                  var curVal = Object.prototype.hasOwnProperty.call(guardsMap, oIdx) ? (guardsMap[oIdx] || '') : (entry.currentUid || '');
                  return html`<div key=${'bgm_' + oIdx} style=${{ marginBottom: '8px' }}>
                    <b>Objective ${oIdx + 1}</b> <small className="mute">(X ${entry.obj.x}, Y ${entry.obj.y})</small>
                    ${entry.candidates.length
                      ? html`<select style=${{ marginTop: '3px' }} value=${curVal} onChange=${function (e) {
                          if (actions.setBurdenGuard) actions.setBurdenGuard(gOwner, oIdx, e.target.value);
                        }}>
                          <option value="">(do not guard Objective ${oIdx + 1})</option>
                          ${entry.candidates.map(function (gu) {
                            return html`<option key=${gu.id} value=${gu.id}>${gu.label} (${(gu.models || []).length}/${gu.n} models)</option>`;
                          })}
                        </select>`
                      : html`<div><small className="mute">Controlled via Sticky Objective — no unit currently in range to guard.</small></div>`}
                  </div>`;
                })}
              </div>`
            : html`<div className="step"><small className="mute">You do not currently control any Objective Markers with units in range.</small></div>`}
          <div className="btns">
            <button className="go" onClick=${function () { if (actions.confirmSecPrompt) actions.confirmSecPrompt(); }}>
              ${sp.resumeNextPhase ? 'Confirm Guards & End Turn ›' : 'Confirm Objective Guards'}
            </button>
          </div>
        </div>
      </div>`;
    }

    if (sp.kind === 'opp_turn_score') {
      var sPlayer = sp.playerIdx != null ? sp.playerIdx : 0;
      var tOwner = sp.turnOwner != null ? sp.turnOwner : (1 - sPlayer);
      var sDeck = dk[sPlayer] || { mode: 'tactical', hand: [], disc: [] };
      var sHand = sDeck.hand || [];
      var rowsOpp = R.secRows
        ? R.secRows(Object.assign({}, ctx, { secPlayer: sPlayer, turnOwner: tOwner, vp: vp, onlyHand: true }))
        : [];
      var readyRows = sHand
        .map(function (k) { return rowsOpp.find(function (z) { return z.k === k; }); })
        .filter(function (r) { return r && r.vp > 0; });

      return html`<div className="modal">
        <div className="mbox" role="dialog" aria-modal="true" aria-label="End of Opponent Turn Secondaries" onClick=${function (e) { e.stopPropagation(); }}>
          <h2>End of ${pl(tOwner)}’s Turn: Secondary Missions (${tag(sPlayer)})</h2>
          <div className=${'badge b' + sPlayer}>${pn(sPlayer, ai)} SCORING WINDOW</div>
          <p className="mute">
            Your opponent’s turn has ended! Score any active Secondary Mission cards whose conditions were fulfilled during ${pl(tOwner)}’s turn.
          </p>
          ${readyRows.length
            ? readyRows.map(function (r) {
                return html`<div key=${'ots_' + r.k} className="step" style=${{ borderLeftColor: 'var(--ok)' }}>
                  <b>${r.n}</b> <small className="mute">(${r.whenLabel || r.v})</small><br/>
                  <small className="ok">${r.d} Worth <b>+${r.vp} VP</b>!</small>
                  <div className="btns" style=${{ marginTop: '5px' }}>
                    <button className="go" onClick=${function () {
                      if (actions.scoreCard) actions.scoreCard(r.k, r.vp, sPlayer);
                    }}>
                      Score ${r.n} (+${r.vp} VP)
                    </button>
                  </div>
                </div>`;
              })
            : html`<div className="step"><b className="ok">✔ All eligible Secondary Missions scored!</b></div>`}
          <div className="btns">
            ${readyRows.length > 0 ? html`<button className="go" onClick=${function () {
              if (actions.confirmSecPrompt) actions.confirmSecPrompt({ scoreAllReady: true });
            }}>
              Score All Ready &amp; Continue ›
            </button>` : null}
            <button className=${readyRows.length === 0 ? 'go' : ''} onClick=${function () {
              if (actions.confirmSecPrompt) actions.confirmSecPrompt({ scoreAllReady: false });
            }}>
              ${readyRows.length > 0 ? 'Keep Unscored & Continue ›' : 'Continue ›'}
            </button>
          </div>
        </div>
      </div>`;
    }

    return null;
  }

  function hiPromptModal(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    if (!state.hiPrompt) return null;

    var R = WH.rules || {};
    var pIdx = state.hiPrompt.p != null ? state.hiPrompt.p : 0;
    var ai = !!state.ai;
    var cpAvail = (state.cp && state.cp[pIdx]) || 0;
    var cands = R.eligibleHeroicUnits11e ? R.eligibleHeroicUnits11e(pIdx, ctx) : [];
    var onPass = function () { if (actions.passHeroicPrompt) actions.passHeroicPrompt(); };

    return html`<div className="modal" onClick=${onPass}>
      <div className="mbox" role="dialog" aria-modal="true" aria-label="Heroic Intervention Window" onClick=${function (e) { e.stopPropagation(); }}>
        <h2>End of Opponent\u2019s Charge Phase: Heroic Intervention (15.11)</h2>
        <div className=${'badge b' + pIdx}>${pn(pIdx, ai)} REACTION WINDOW \u00b7 ${cpAvail} CP AVAILABLE</div>
        <p className="mute">
          Counter-charge with an eligible unit before the Fight Phase begins. Intervening units still trigger on-charge melee abilities (such as <b>[LANCE]</b>), but do not gain <b>Fights First</b> from charging.
        </p>
        ${cands.length
          ? cands.map(function (item) {
              var hu = item.unit;
              return html`<div key=${hu.id} className="step" style=${{ marginBottom: '8px' }}>
                <div><b>${hu.label}</b> <small className="mute">(${(hu.models || []).length}/${hu.n} models)</small></div>
                <div className="btns" style=${{ marginTop: '6px' }}>
                  ${item.canLeap ? html`<button className="go" onClick=${function () {
                    if (actions.triggerHeroicFromPrompt) actions.triggerHeroicFromPrompt(hu.id, 'leap');
                  }}>
                    Leap to Defend (${item.leapCost} CP \u00b7 12" vs charger, ${item.leapDist.toFixed(1)}" away)
                  </button>` : null}
                  ${item.canFray ? html`<button className=${item.canLeap ? '' : 'go'} onClick=${function () {
                    if (actions.triggerHeroicFromPrompt) actions.triggerHeroicFromPrompt(hu.id, 'fray');
                  }}>
                    Into the Fray (${item.frayCost} CP \u00b7 max 6" vs any enemy, ${item.frayDist.toFixed(1)}" away)
                  </button>` : null}
                </div>
              </div>`;
            })
          : html`<div className="step"><small className="mute">No eligible units remaining.</small></div>`}
        <div className="btns">
          <button className=${cands.length ? '' : 'go'} onClick=${onPass}>Pass \u2014 Proceed to Fight Phase \u203a</button>
        </div>
      </div>
    </div>`;
  }

  function heroicFlowBar(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var cf = state.cgFlow;
    if (!cf || (cf.stage !== 'targets' && cf.stage !== 'move')) return null;
    if (!cf.heroicMode && cf.p === state.ap) return null;

    var units = ctx.units || state.units || [];
    var charger = units.find(function (z) { return z.id === cf.uid; });
    if (!charger) return null;

    return html`<div style=${{
      position: 'fixed', top: '58px', left: '50%', transform: 'translateX(-50%)', zIndex: 55,
      background: 'var(--panel)', border: '2px solid var(--ink)', borderRadius: '8px',
      padding: '8px 12px', boxShadow: '0 8px 24px rgba(0,0,0,0.38)', maxWidth: '640px', width: 'calc(100vw - 24px)'
    }}>
      <div style=${{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <span className="sans" style=${{ fontSize: '12.5px' }}>
          <span className=${'badge b' + cf.p} style=${{ margin: '0 6px 0 0', padding: '3px 7px' }}>HEROIC INTERVENTION</span>
          <b>${charger.label}</b> \u00b7 Max Distance <b>${cf.maxDist}"</b>
        </span>
        ${cf.stage === 'targets'
          ? html`<div className="btns" style=${{ margin: 0 }}>
              ${(cf.eligibleTids || []).map(function (tid) {
                var tu = units.find(function (z) { return z.id === tid; });
                var picked = (cf.tids || []).indexOf(tid) >= 0;
                return tu ? html`<button key=${tid} className=${picked ? 'go' : ''}
                  onClick=${function () { if (actions.toggleChargeTarget11e) actions.toggleChargeTarget11e(tid); }}>
                  ${picked ? '\u2714 ' : ''}${tu.label}
                </button>` : null;
              })}
              <button className="go" disabled=${!(cf.tids && cf.tids.length)}
                onClick=${function () { if (actions.confirmChargeTargets11e) actions.confirmChargeTargets11e(); }}>
                Lock Targets &amp; Move \u203a
              </button>
              <button onClick=${function () { if (actions.declineCharge11e) actions.declineCharge11e(); }}>Decline</button>
            </div>`
          : html`<div className="btns" style=${{ margin: 0 }}>
              <button onClick=${function () { if (actions.autoMoveCharge11e) actions.autoMoveCharge11e(); }}>Auto-Move All</button>
              <button onClick=${function () { if (actions.stepOneChargeModel11e) actions.stepOneChargeModel11e(false); }}>Auto-Move Next</button>
              <button className="go" onClick=${function () { if (actions.finishChargeMove11e) actions.finishChargeMove11e(); }}>Finish Heroic Intervention \u203a</button>
              <button onClick=${function () { if (actions.resetChargeMove11e) actions.resetChargeMove11e(); }}>Reset</button>
              <button onClick=${function () { if (actions.declineCharge11e) actions.declineCharge11e(); }}>Snap Back (Fail)</button>
            </div>`}
      </div>
    </div>`;
  }

  function activeModal(params) {
    var state = unpack(params).state;
    if (state.ex) return exModal(params);
    if (state.sc) return scModal(params);
    if (state.stkPop) return stkModal(params);
    if (state.secPrompt) return secPromptModal(params);
    if (state.hiPrompt) return hiPromptModal(params);
    if (state.cg) return cgModal(params);
    if (state.cb) return combatModal(params);
    if (state.skipConfirm) return skipPhaseModal(params);
    return null;
  }

  /* ---- Export Shared UI Helpers & Modals ---- */

  WH.ui.computeTooltipCoords = computeTooltipCoords;
  WH.ui.positionHoverCard = positionHoverCard;
  WH.ui.fastHover = fastHover;

  WH.ui.shared = Object.assign(WH.ui.shared || {}, {
    unpack: unpack,
    pl: pl,
    tag: tag,
    pn: pn,
    badge: badge,
    ownerBar: ownerBar,
    hvProps: hvProps,
    renderOptionsMenu: renderOptionsMenu,
    renderHeader: renderHeader,
    renderGlobalModals: renderGlobalModals,
    computeTooltipCoords: computeTooltipCoords,
    positionHoverCard: positionHoverCard,
    resolveBoard: resolveBoard,
    resolveZoneRect: resolveZoneRect,
    normTerrain: normTerrain,
    getAllModels: getAllModels,
    canUnitEmbark: canUnitEmbark,
    getOrdTable: getOrdTable,
    getKtTable: getKtTable,
    hasDet: hasDet,
    conLimitOf: conLimitOf
  });

  WH.ui.modals = {
    firstTurnModal: firstTurnModal,
    diceStatsModal: diceStatsModal,
    shortcutsModal: shortcutsModal,
    helpModal: helpModal,
    testModal: testModal,
    fxEl: fxEl,
    detCard: detCard,
    secCard: secCard,
    cardEl: cardEl,
    stageView: stageView,
    combatModal: combatModal,
    cgModal: cgModal,
    exModal: exModal,
    scModal: scModal,
    stkModal: stkModal,
    skipPhaseModal: skipPhaseModal,
    hiPromptModal: hiPromptModal,
    heroicFlowBar: heroicFlowBar,
    secPromptModal: secPromptModal,
    repModal: repModal,
    activeModal: activeModal,
    tag: tag,
    pn: pn,
    badge: badge,
    ownerBar: ownerBar
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
