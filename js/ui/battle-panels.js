(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  WH.ui = WH.ui || {};

  var html = global.htm.bind(global.React.createElement);

  var PHASES = ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of Turn'];

  var DEFAULT_ORD = {
    ta: 'Take Aim! (+1 to Hit, ranged)',
    mm: 'Move! Move! Move! (+2 M)',
    fb: 'Fix Bayonets! (+1 to Hit, melee)',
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

  var DEFAULT_AIDESC = {
    Deployment: 'Deploys Transports first, then Infantry (embarked if a Transport has room), then everything else.',
    Command: 'Rolls Battleshock tests, grants Riled Up (Orcs) or issues Take Aim! and Fix Bayonets! (Imperial Guard).',
    Movement: 'Disembarks cargo when enemies are close, then moves unengaged units toward the nearest Objective it does not hold (or the nearest enemy), staying in Coherency.',
    Shooting: 'Picks the unit, weapon and target with the highest expected damage.',
    Charge: 'Charges enemy units within 8 Units edge to edge.',
    Fight: 'Piles In, then attacks the target with the highest expected damage.',
    'End of Turn': 'Scores any Tactical Deck cards whose conditions are met.'
  };

  /* ---- Shared Context & UI Helpers ---- */

  function unpack(params) {
    var p = params || {};
    return {
      state: p.state || {},
      ctx: p.ctx || {},
      actions: p.actions || {}
    };
  }

  function tag(p) {
    var M = WH.ui && WH.ui.modals;
    if (M && typeof M.tag === 'function') return M.tag(p);
    return html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`;
  }

  function pn(p, ai) {
    var M = WH.ui && WH.ui.modals;
    if (M && typeof M.pn === 'function') return M.pn(p, ai);
    return 'PLAYER ' + (p ? 'B' : 'A') + (ai ? (p ? ' (AI)' : ' (YOU)') : '');
  }

  function badge(p, t, ai) {
    var M = WH.ui && WH.ui.modals;
    if (M && typeof M.badge === 'function') return M.badge(p, t, ai);
    return html`<div className=${'badge b' + p}>${pn(p, ai)} ROLLING${t ? ': ' + t : ''}</div>`;
  }

  function pl(p) {
    return 'Player ' + (p ? 'B' : 'A');
  }

  function hvProps(actions, d, k) {
    if (actions && typeof actions.hv === 'function') return actions.hv(d, k);
    return {};
  }

  function noteEl(state) {
    return state.msg ? html`<p className="sans" style=${{ fontSize: 13 }}>${state.msg}</p>` : null;
  }

  function getOrdTable() {
    var R = WH.rules || {};
    var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
    return (igHooks && igHooks.orders) || (WH.data && WH.data.ORD) || DEFAULT_ORD;
  }

  function getKtTable() {
    return (WH.data && WH.data.KT) || DEFAULT_KT;
  }

  function hasDet(armSide, detName) {
    return !!(armSide && Array.isArray(armSide.dets) && armSide.dets.indexOf(detName) >= 0);
  }

  function normTerrain(ctx) {
    var raw = (ctx && ctx.terrain) || {};
    return {
      obj: Array.isArray(raw.obj) ? raw.obj : [],
      ruin: Array.isArray(raw.ruin) ? raw.ruin : [],
      crater: Array.isArray(raw.crater) ? raw.crater : (Array.isArray(raw.cra) ? raw.cra : []),
      wall: Array.isArray(raw.wall) ? raw.wall : []
    };
  }

  function getAllModels(ctx, units) {
    if (ctx && Array.isArray(ctx.all)) return ctx.all;
    return (units || []).reduce(function (acc, u) {
      (u.models || []).forEach(function (m) { acc.push(Object.assign({}, m, { p: u.p })); });
      return acc;
    }, []);
  }

  function getBT(state, ctx) {
    return (ctx && ctx.bt) || (state && state.bt) || { round: 1, idx: 0, ph: 0 };
  }

  function getPhase(state, ctx) {
    var bt = getBT(state, ctx);
    return (ctx && ctx.phase) || PHASES[bt.ph] || 'Command';
  }

  function getAP(state, ctx) {
    if (ctx && ctx.ap != null) return ctx.ap;
    if (state && state.ap != null) return state.ap;
    var bt = getBT(state, ctx);
    var roll = (state && state.roll) || {};
    var first = roll.turn === 1 ? roll.win : 1 - (roll.win || 0);
    return bt.idx === 0 ? first : 1 - first;
  }

  function getTNo(state, ctx) {
    var R = WH.rules || {};
    if (R.tNo) return R.tNo(ctx);
    var bt = getBT(state, ctx);
    return (bt.round - 1) * 2 + bt.idx;
  }

  function eKey(state, ctx) {
    var bt = getBT(state, ctx);
    return bt.round + '-' + bt.idx + '-' + bt.ph;
  }

  function empOn(u, state, ctx) {
    return !!(u && u.emp === eKey(state, ctx));
  }

  function cRange(state, ctx) {
    var bt = getBT(state, ctx);
    return bt.round < 2 ? 3 : bt.round < 3 ? 6 : 9;
  }

  function isAfflicted(t, state, ctx, actions) {
    if (actions && typeof actions.isAfflicted === 'function') return actions.isAfflicted(t);
    var arm = (ctx && ctx.arm) || (state && state.arm) || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var opp = 1 - t.p;
    var A = arm[opp];
    if (!A || A.f !== 'deathguard' || t.status !== 'placed') return false;
    var curT = getTNo(state, ctx);
    if (t.inf != null && curT <= t.inf + 1) return true;
    var terrain = normTerrain(ctx);
    var stk = (ctx && ctx.stk) || (state && state.stk) || [];
    var M = WH.mapsAPI || {};
    var G = WH.geometry || {};
    if (hasDet(A, 'Virulent Vectorium') && terrain.obj.some(function (ob, i) {
      return stk[i] === opp && (t.models || []).some(function (z) {
        return z.placed !== false && M.objIn && M.objIn(z, ob, terrain);
      });
    })) return true;

    return units.some(function (x) {
      if (x.p !== opp || x.status !== 'placed') return false;
      var r = Math.min(
        12,
        cRange(state, ctx) +
          (hasDet(A, 'Tallyband Summoners') && /Daemon/.test(x.kw || '') ? 3 : 0) +
          (hasDet(A, 'Paragons of Putrescence') && /Character/.test(x.kw || '') ? 3 : 0) +
          (x.ldr === 'Lord of Poxes' || x.name === 'Lord of Poxes' ? 3 : 0)
      );
      return (x.models || []).some(function (m) {
        return m.placed !== false && (t.models || []).some(function (z) {
          return z.placed !== false && G.ed && G.ed(m, z) <= r;
        });
      });
    });
  }

  function ctrlOf(state, ctx, actions) {
    if (actions && typeof actions.ctrl === 'function') return actions.ctrl();
    var M = WH.mapsAPI || {};
    var R = WH.rules || {};
    var terrain = normTerrain(ctx);
    if (M.computeObjectiveControl) {
      return M.computeObjectiveControl({
        units: (ctx && ctx.units) || (state && state.units) || [],
        objectives: terrain.obj,
        terrain: terrain,
        sticky: (ctx && ctx.stk) || (state && state.stk) || [],
        ocOfModel: function (u, m) { return R.ocU ? R.ocU(u, m, ctx) : 1; }
      });
    }
    return terrain.obj.map(function () { return { oc: [0, 0], det: [[], []], h: null, sticky: false }; });
  }

  function lordOnBoard(p, units) {
    return (units || []).some(function (z) {
      return z.p === p && z.status === 'placed' && (z.models || []).some(function (m) {
        return m.n === 'Lord Solar Leontus' || m.n === 'Trajann Valoris';
      });
    });
  }

  function hasU(u, n) {
    return !!(u && (u.name === n || u.ldr === n));
  }

  function bgStartOf(u) {
    return u.n - (u.ln || 0);
  }

  function bgAliveOf(u) {
    return (u.models || []).filter(function (m) { return !m.ld; }).length;
  }

  function dmgOf(v) {
    var R = WH.rules || {};
    return (v.models || []).reduce(function (s, m) {
      var mx = m.mx != null ? m.mx : (R.Wof ? R.Wof(v, m.j) : 1);
      return s + (mx > 1 ? mx - (m.w != null ? m.w : mx) : 0);
    }, 0);
  }

  function nearOf(x, pred, ctx) {
    var R = WH.rules || {};
    var units = (ctx && ctx.units) || [];
    return units.filter(function (t) {
      return t.p === x.p && t.status === 'placed' && (t.models || []).length &&
        pred(t) && R.edU && R.edU(x, t, ctx) <= 3;
    });
  }

  function visT(u, r, ctx) {
    var G = WH.geometry || {};
    var R = WH.rules || {};
    var units = (ctx && ctx.units) || [];
    var terrain = normTerrain(ctx);
    var curT = R.tNo ? R.tNo(ctx) : 0;
    return units.filter(function (t) {
      return t.p !== u.p && t.status === 'placed' && (t.models || []).length &&
        G.los && G.los(u, t, curT, terrain) &&
        (!r || (u.models || []).some(function (m) {
          return (t.models || []).some(function (o) { return G.ed(m, o) <= r; });
        }));
    });
  }

  function fst(x, state, ctx) {
    var R = WH.rules || {};
    if (typeof R.fst === 'function') return R.fst(x, ctx);
    var arm = (ctx && ctx.arm) || (state && state.arm) || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var side = arm[x.p] || {};
    return !!(
      x.chg ||
      (side.f === 'drukhari' && hasDet(side, 'Exhibition of Slaughter') && /Wych Cult/.test(x.kw || '') && empOn(x, state, ctx)) ||
      (side.f === 'custodes' && hasDet(side, 'Emissaries Imperatus')) ||
      x.ldr === 'Foul Blightspawn' ||
      x.name === 'Succubus' || x.ldr === 'Succubus' ||
      x.name === 'Lelith Hesperax' || x.ldr === 'Lelith Hesperax'
    );
  }

  function canUnitEmbark(u, transport, ctx) {
    if (!u || !transport) return false;
    if (!/Infantry/.test(u.kw || '') || /Mounted/.test(u.kw || '')) return false;
    var R = WH.rules || {};
    var arm = (ctx && ctx.arm) || [];
    var fid = arm[u.p] && arm[u.p].f;
    var fh = R.getFactionHooks ? R.getFactionHooks(fid) : null;
    if (fh && typeof fh.canEmbark === 'function') {
      return !!fh.canEmbark(u, transport, ctx);
    }
    if (transport.name === 'Chaos Rhino' && /Terminator/.test(u.kw || '')) return false;
    return true;
  }

  var _unitsWeakCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

  function getUnitsBucket(units) {
    if (!_unitsWeakCache || !Array.isArray(units)) return null;
    var b = _unitsWeakCache.get(units);
    if (!b) {
      b = { fs: {}, ch: {}, sh: {}, st: {} };
      _unitsWeakCache.set(units, b);
    }
    return b;
  }

  function cachedChTargets(x, state, ctx) {
    var R = WH.rules || {};
    if (!R.chTargets) return [];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var bucket = getUnitsBucket(units);
    var key = getTNo(state, ctx) + '|' + x.id;
    if (bucket && bucket.ch[key]) return bucket.ch[key];
    var res = R.chTargets(x, ctx);
    if (bucket) bucket.ch[key] = res;
    return res;
  }

  function cachedShootTargets(u, w, state, ctx) {
    var R = WH.rules || {};
    if (!R.tgts) return [];
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var bucket = getUnitsBucket(units);
    var key = getTNo(state, ctx) + '|' + u.id + '|' + w.n + '|' + (w.own || '');
    if (bucket && bucket.sh[key]) return bucket.sh[key];
    var res = R.tgts(u, w, ctx);
    if (bucket) bucket.sh[key] = res;
    return res;
  }

  function getFightState(state, ctx) {
    var R = WH.rules || {};
    var units = (ctx && ctx.units) || (state && state.units) || [];
    var ap = getAP(state, ctx);
    var fbk = state.fbk || [];
    var bucket = getUnitsBucket(units);
    var fsKey = ap + '|' + getTNo(state, ctx) + '|' + fbk.join(',');
    if (bucket && bucket.fs[fsKey]) return bucket.fs[fsKey];

    var hasM = function (x) { return R.hasM ? R.hasM(x, ctx) : false; };
    var engMap = {};
    var engU = function (x) {
      if (!engMap[x.id]) engMap[x.id] = R.engU ? R.engU(x, ctx) : [];
      return engMap[x.id];
    };

    var ff = units.some(function (x) {
      return fst(x, state, ctx) && !x.fought && x.status === 'placed' && hasM(x) && engU(x).length;
    });
    var feLists = [null, null];
    var fe = function (p) {
      if (!feLists[p]) {
        feLists[p] = units.filter(function (x) {
          return x.p === p && x.status === 'placed' && !x.fought &&
            hasM(x) && engU(x).length && (!ff || fst(x, state, ctx) || x.cof);
        });
      }
      return feLists[p];
    };
    var cofU = units.find(function (z) { return z.cof && !z.fought; });
    var fbq = fe(1 - ap).filter(function (x) { return fbk.indexOf(x.id) >= 0; });
    var fp = cofU ? cofU.p : (fbq.length ? 1 - ap : (fe(ap).length ? ap : 1 - ap));

    var out = { ff: ff, fe: fe, fbq: fbq, fp: fp, cofU: cofU };
    if (bucket) bucket.fs[fsKey] = out;
    return out;
  }

  function asl(tr, state, ctx) {
    var R = WH.rules || {};
    if (!tr || !tr.mv || !tr.mv.moved || tr.mv.type !== 'Normal') return false;
    var mvMod = R.getMoveMod ? R.getMoveMod(tr, ctx) : {};
    if (mvMod.assaultDisembark) return true;
    var arm = (ctx && ctx.arm) || (state && state.arm) || [{ f: '', dets: [] }, { f: '', dets: [] }];
    return /^(Battlewagon|Venerable Land Raider)$/.test(tr.name) ||
      (/^(Venom|Raider)$/.test(tr.name) && arm[tr.p] && arm[tr.p].f === 'drukhari' && hasDet(arm[tr.p], 'Skysplinter Assault'));
  }

  function kos2(u, state, ctx) {
    var R = WH.rules || {};
    var mvMod = R.getMoveMod ? R.getMoveMod(u, ctx) : {};
    if (u && u.mv) {
      if (u.mv.type === 'Advance' && mvMod.canShootAfterAdvance) return true;
      if (u.mv.type === 'Fall Back' && mvMod.canShootAfterFallBack) return true;
    }
    return false;
  }

  function ucol(x, state, ctx) {
    if (state.ai && x.p === 1) return '';
    var R = WH.rules || {};
    var ph = getPhase(state, ctx);
    var s = '';
    if (ph === 'Movement') {
      s = !x.mv ? 'g' : x.mv.locked ? 'r' : 'o';
    } else if (ph === 'Shooting') {
      var n = (R.WPof ? R.WPof(x, ctx) : []).filter(function (w) { return w.t === 'r' && R.usable(w); }).length;
      var k = (x.shot || []).length;
      var blocked = R.cant ? R.cant(x, null, ctx) : '';
      var actDone = (x.cl || x.plundered) && x.kt !== 'con';
      s = x.selectedToShoot || actDone || ((!n || blocked) && !k) ? 'r' : !k ? 'g' : k >= n ? 'r' : 'o';
    } else if (ph === 'Charge') {
      var cBlock = R.cantCh ? R.cantCh(x, ctx) : '';
      var cTgts = cBlock ? [] : cachedChTargets(x, state, ctx);
      s = x.cd || cBlock || !cTgts.length ? 'r' : 'g';
    } else if (ph === 'Fight') {
      var fs = getFightState(state, ctx);
      s = !fs.fe(x.p).some(function (z) { return z.id === x.id; })
        ? 'r'
        : (x.pi || (state.pin && state.pin.uid === x.id)) ? 'o' : 'g';
    }
    return s ? ' s' + s : '';
  }

  function evb(k, title, desc, x, body) {
    return html`<div key=${k + x.id} className="step">
      <b>${title}</b> (${x.label})<br/>
      <small className="mute">${desc}</small><br/>
      ${body}
    </div>`;
  }

  function aerList(p, ctx) {
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = (ctx && ctx.units) || [];
    var out = [];
    units
      .filter(function (v) { return v.p === p && v.name === 'Venom' && v.status === 'placed' && (v.models || []).length; })
      .forEach(function (v) {
        var used = units
          .filter(function (c) { return c.inT === v.id && c.status === 'embarked'; })
          .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
        var u = units.find(function (x) {
          return x.p === p && x.status === 'placed' && (x.models || []).length &&
            /Infantry/.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.ed &&
            used + x.models.length <= 6 &&
            x.models.every(function (m) { return G.ed(m, v.models[0]) <= 3; });
        });
        if (u) out.push({ u: u, v: v });
      });
    return out;
  }

  /* ---- 1. Tracker & Stratagems Panels ---- */

  function stratHeal(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var out = [];

    units
      .filter(function (x) {
        return x.status === 'placed' && (x.models || []).length &&
          x.name === 'Custodian Wardens' && !x.rw && !(ai && x.p === 1);
      })
      .forEach(function (x) {
        out.push(html`<div key=${'rw' + x.id}>
          <button className="u" onClick=${function () { if (actions.rwAct) actions.rwAct(x); }}>
            Resolute Will: ${x.label} (Feel No Pain 4+ this phase, once per battle)
          </button>
        </div>`);
      });

    if (phase === 'Command' && cp[ap] >= 1 && !(ai && ap === 1)) {
      var A = arm[ap] || {};
      if (A.f === 'tau' && hasDet(A, 'Experimental Prototype Cadre')) {
        units
          .filter(function (x) { return x.p === ap && x.status === 'placed' && /Vehicle|Battlesuit/.test(x.kw || '') && dmgOf(x) > 0; })
          .forEach(function (x) {
            out.push(html`<div key=${'ad' + x.id}>
              <button className="u" onClick=${function () { if (actions.dronesAct) actions.dronesAct(x); }}>
                Automated Repair Drones (1 CP): heal D3+1 on ${x.label} (${dmgOf(x)} wounds lost)
              </button>
            </div>`);
          });
      }
      if (A.f === 'custodes') {
        units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' &&
              /^(Custodian Guard|Sentinel Guard|Custodian Wardens|Allarus Custodians)$/.test(x.name) &&
              !x.vu && bgAliveOf(x) < bgStartOf(x);
          })
          .forEach(function (x) {
            out.push(html`<div key=${'vu' + x.id}>
              <button className="u" onClick=${function () { if (actions.vigilAct) actions.vigilAct(x); }}>
                Vigil Unending (1 CP): return 1 model to ${x.label}
              </button>
            </div>`);
          });
      }
    }
    return out.length ? html`<h3>Healing stratagems</h3>${out}` : null;
  }

  function aerO(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var ph = getPhase(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari') return null;

    var out = [];
    if (ph === 'Shooting') {
      units
        .filter(function (x) {
          return x.p === ap && /^Scourges/.test(x.name) && x.status === 'placed' &&
            (x.models || []).length && (x.shot || []).length && !x.ws && !(R.eng && R.eng(x, ctx));
        })
        .forEach(function (x) {
          out.push(html`<button key=${'w' + x.id} className="u" onClick=${function () { if (actions.winged) actions.winged(x); }}>
            Winged Strike: ${x.label} moves 6 Units away
          </button>`);
        });
    }
    if (ph === 'Fight') {
      aerList(ap, ctx).forEach(function (o) {
        out.push(html`<button key=${'a' + o.u.id} className="u" onClick=${function () { if (actions.embark) actions.embark(o.u, o.v); }}>
          Athletic Aerialists: ${o.u.label} embarks in ${o.v.label}
        </button>`);
      });
    }
    return out.length ? html`<h3>Hit and run</h3>${out}` : null;
  }

  function drPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var pain = ctx.pain || state.pain || [0, 0];
    var ap = getAP(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari') return null;

    var ph = getPhase(state, ctx);
    var ok = ['Movement', 'Charge', 'Shooting', 'Fight'].indexOf(ph) >= 0;
    var L = ok ? units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; }) : [];

    return html`<div>
      <h3>Power From Pain</h3>
      <p className="mute">
        Pain Tokens: ${pain[ap]}. ${ok
          ? 'Spend 1 to Empower a unit until the end of this phase: re-roll Advance and Charge rolls, or all Hit rolls in Shooting and Fight, plus its Pain bonus.'
          : 'Tokens can be spent in the Movement, Charge, Shooting and Fight phases.'}
      </p>
      ${L.map(function (x) {
        var isEmp = empOn(x, state, ctx);
        return html`<button key=${x.id} className="u" disabled=${isEmp || pain[ap] < 1}
          onClick=${function () { if (actions.empower) actions.empower(x); }}>
          ${isEmp ? '\u2714 Empowered: ' : 'Empower '}${x.label}
        </button>`;
      })}
      ${aerO(params)}
    </div>`;
  }

  function pounceO(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var ph = getPhase(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'drukhari' || (ph !== 'Movement' && ph !== 'Charge') || cp[ap] < 1) return null;

    var L = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && x.mv && x.mv.type === 'Disembarked';
    });
    return L.length ? html`<div>
      <h3>Pounce on the Prey (1 CP)</h3>
      ${L.map(function (x) {
        return html`<button key=${'pz' + x.id} className="u" onClick=${function () { if (actions.pounce) actions.pounce(x); }}>
          ${x.label}: Assault Disembark, may declare a Charge
        </button>`;
      })}
    </div>` : null;
  }

  function computeStratOptions(state, ctx) {
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    var ct = getTNo(state, ctx);
    var terrain = normTerrain(ctx);
    var busy = !!(state.cb || state.al || state.qa || state.cn || state.pin);

    var canS = function (plIdx, code, uid) {
      return R.canS ? R.canS(plIdx, code, uid, ctx) : true;
    };
    var costOf = function (plIdx, uid, base) {
      return R.stratCost11e ? R.stratCost11e(plIdx, uid, base, ctx) : base;
    };

    var suObj = (ctx && ctx.su) || (state && state.su) || {};
    var stBucket = getUnitsBucket(units);
    var coY = state.lf != null ? 1 - state.lf : null;
    var stKey = [phase, ct, ap, ai ? 1 : 0, busy ? 1 : 0, cp[0], cp[1], Object.keys(suObj).sort().join(','), state.lf != null ? state.lf : 'n'].join('|');
    var stCached = stBucket && stBucket.st[stKey];
    if (stCached) {
      return Object.assign({}, stCached, { canS: canS, costOf: costOf, coY: coY, ap: ap, dp: dp, phase: phase });
    }

    var ovL = phase === 'Movement'
      ? units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; })
      : [];
    var owOpts = phase === 'Movement' && !(ai && dp === 1)
      ? units
          .filter(function (x) {
            return x.p === dp && x.status === 'placed' && (x.models || []).length &&
              !/Titanic/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.bs &&
              canS(dp, 'ow', x.id) && cp[dp] >= costOf(dp, x.id, 1);
          })
          .reduce(function (acc, x) {
            ovL
              .filter(function (o2) { return R.edU(x, o2, ctx) <= 24 + 1e-9 && G.los(x, o2, ct, terrain); })
              .forEach(function (o2) {
                (R.WPof ? R.WPof(x, ctx) : [])
                  .filter(function (w) {
                    return w.t === 'r' && R.usable(w) && (x.shot || []).indexOf(w.n) < 0 &&
                      cachedShootTargets(x, w, state, ctx).some(function (z) { return z.t.id === o2.id && z.d <= 24 + 1e-9; });
                  })
                  .forEach(function (w) {
                    acc.push({ x: x, w: w, o2: o2, cost: costOf(dp, x.id, 1) });
                  });
              });
            return acc;
          }, [])
      : [];

    var expOpts = phase === 'Shooting' && !busy && !(ai && ap === 1)
      ? units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' && (x.models || []).length &&
              /Infantry/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx)) && !x.bs &&
              !x.selectedToShoot && !(x.shot || []).length && !x.cl &&
              !(x.mv && (x.mv.type === 'Advance' || x.mv.type === 'Fall Back')) &&
              canS(ap, 'exp', x.id) && cp[ap] >= costOf(ap, x.id, 1);
          })
          .reduce(function (acc, x) {
            units
              .filter(function (t) {
                return t.p !== ap && t.status === 'placed' && (t.models || []).length &&
                  !(R.eng && R.eng(t, ctx)) && R.edU(x, t, ctx) <= 8 + 1e-9 && G.los(x, t, ct, terrain);
              })
              .forEach(function (t) { acc.push({ x: x, t: t, cost: costOf(ap, x.id, 1) }); });
            return acc;
          }, [])
      : [];

    var ciOpts = phase === 'Charge' && !busy && !(ai && ap === 1)
      ? units
          .filter(function (x) {
            return x.p === ap && x.status === 'placed' && (x.models || []).length &&
              /Monster|Vehicle/i.test(x.kw || '') && x.chg && !x.bs &&
              canS(ap, 'ci', x.id) && cp[ap] >= costOf(ap, x.id, 1);
          })
          .reduce(function (acc, x) {
            (R.engU ? R.engU(x, ctx) : []).forEach(function (t) {
              acc.push({ x: x, t: t, cost: costOf(ap, x.id, 1) });
            });
            return acc;
          }, [])
      : [];

    var fs = getFightState(state, ctx);
    var coOpts = phase === 'Fight' && state.lf != null && !busy && !(ai && coY === 1) &&
      !units.some(function (z) { return z.cof && !z.fought; })
      ? units.filter(function (x) {
          return x.p === coY && x.status === 'placed' && !x.fought &&
            R.hasM(x, ctx) && R.engU(x, ctx).length && (!fs.ff || !fst(x, state, ctx)) &&
            canS(coY, 'co', x.id) && cp[coY] >= costOf(coY, x.id, 2);
        })
      : [];

    var ecOpts = phase === 'Fight' && !busy
      ? units.filter(function (x) {
          return x.status === 'placed' && !(ai && x.p === 1) && !x.fought && !x.ec &&
            R.hasM(x, ctx) && R.engU(x, ctx).length &&
            (x.ldr ? /Character/.test(x.ldk || '') : /Character/.test(x.kw || '')) &&
            canS(x.p, 'ec', x.id) && cp[x.p] >= costOf(x.p, x.id, 1);
        })
      : [];

    var entry = { owOpts: owOpts, expOpts: expOpts, ciOpts: ciOpts, coOpts: coOpts, ecOpts: ecOpts };
    if (stBucket) stBucket.st[stKey] = entry;
    return Object.assign({}, entry, { canS: canS, costOf: costOf, coY: coY, ap: ap, dp: dp, phase: phase });
  }

  /* ---- Top Scoreboard, CP & Open Secondary Objectives Bar ---- */

  function topScoreBar(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var cp = ctx.cp || state.cp || [0, 0];
    var pain = ctx.pain || state.pain || [0, 0];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var vp = state.vp || [[0, 0], [0, 0]];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var over = !!state.over;
    var ai = !!state.ai;
    var aiTurn = !!state.aiTurn;
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };

    var renderSideBar = function (idx) {
      var rowsP = R.secRows
        ? R.secRows(Object.assign({}, ctx, { secPlayer: idx, turnOwner: ap, vp: vp }))
        : [];
      var pDeck = dk[idx] || { deck: [], hand: [], disc: [] };
      var hand = pDeck.hand || [];
      var isDrukhari = arm[idx] && arm[idx].f === 'drukhari';

      return html`<div style=${{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
        <span className=${'tag' + idx} style=${{ fontWeight: 700 }}>
          Player ${idx ? 'B' : 'A'}${ai ? (idx ? ' (AI)' : ' (YOU)') : ''}
        </span>
        <span className="chip" style=${{ padding: '2px 8px', fontWeight: 700 }}>
          VP: ${tot(idx)} <small className="mute" style=${{ fontWeight: 400 }}>(P ${vp[idx][0]} \u00b7 S ${vp[idx][1]})</small>
        </span>
        <span className="chip y" style=${{ padding: '2px 8px', fontWeight: 700 }}>
          CP: ${cp[idx]}
        </span>
        ${isDrukhari ? html`<span className="chip" style=${{ padding: '2px 7px' }}>Pain: ${pain[idx]}</span>` : null}
        <span style=${{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
          <small className="mute">Secondaries:</small>
          ${hand.length
            ? hand.map(function (k) {
                var r = rowsP.find(function (z) { return z.k === k; });
                return html`<span key=${'sec_' + idx + '_' + k}
                  className=${'chip' + (r && r.vp ? ' y' : '')}
                  style=${{ padding: '2px 7px', fontSize: '12px', cursor: 'help' }}
                  ...${hvProps(actions, { t: 'sec', p: idx, k: k }, 1)}>
                  ${r ? r.n : k}${r && r.vp ? ' (+' + r.vp + ' VP \u2714)' : (r ? ' (' + r.v + ')' : '')}
                </span>`;
              })
            : html`<span className="mute" style=${{ fontSize: '12px', cursor: 'help' }}
                ...${hvProps(actions, { t: 'sec', p: idx, k: '' }, 1)}>
                (0 active \u00b7 Deck ${pDeck.deck.length})
              </span>`}
        </span>
      </div>`;
    };

    return html`<div className="panel sans" style=${{
      margin: '6px 10px 0',
      padding: '7px 12px',
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '10px'
    }}>
      ${renderSideBar(0)}
      <div style=${{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
        <span>
          Round ${Math.min(bt.round, 5)}/5 \u00b7 ${over ? 'Game Over' : html`${tag(ap)} \u2014 <b>${phase}</b>`}
        </span>
        <button className="go" style=${{ padding: '3px 10px' }} disabled=${over || aiTurn}
          onClick=${function () { if (actions.nextPhase) actions.nextPhase(); }}>
          Next Phase \u203a
        </button>
      </div>
      ${renderSideBar(1)}
    </div>`;
  }

  /* ---- Right-Panel Contextual Command Points & Stratagems Box ---- */

  function cpQuickPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var phase = getPhase(state, ctx);
    var ai = !!state.ai;
    if (ai && state.aiTurn) return null;

    var st = computeStratOptions(state, ctx);
    var activeHuman = ai ? 0 : ap;
    var discountUnits = units.filter(function (z) {
      return z.p === activeHuman && z.status === 'placed' && !z.freeStratUsed &&
        (hasU(z, 'Grand Master') || z.name === 'Grand Master in Nemesis Dreadknight' ||
         hasU(z, 'Commander Farsight') || hasU(z, 'Kroot War Shaper') ||
         (hasU(z, 'Ursula Creed') && z.creedRound !== getBT(state, ctx).round));
    });

    var hints = [];
    if (phase === 'Command') {
      hints.push('Command Re-Roll (1 CP): re-roll 1 die on any failed Battleshock test below.');
      hints.push('New Orders (1 CP, once per battle): discard 1 active Tactical Secondary and draw 1 replacement below.');
    } else if (phase === 'Movement') {
      hints.push('Fire Overwatch (1 CP, Defender): shoot an enemy unit within 24" on unmodified 6s.');
    } else if (phase === 'Shooting') {
      hints.push('Explosives (1 CP): unengaged Infantry within 8" rolls 6D6 (4+ = 1 MW)' + (st.expOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Command Re-Roll (1 CP): click any Hit, Wound, Save or Damage die in the Combat Modal.');
      hints.push('Go to Ground (1 CP, Defender): Infantry gains Benefit of Cover & 6+ Invuln in the Combat Modal.');
    } else if (phase === 'Charge') {
      hints.push('Command Re-Roll (1 CP): re-roll both 2D6 inside the Charge Modal.');
      hints.push('Crushing Impact (1 CP): Monster/Vehicle that charged rolls T D6 (5+ = 1 MW)' + (st.ciOpts.length ? ' \u2014 READY:' : '.'));
    } else if (phase === 'Fight') {
      hints.push('Epic Challenge (1 CP): Character melee weapons gain [PRECISION]' + (st.ecOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Counter-Offensive (2 CP): interrupt and fight next after an enemy fights' + (st.coOpts.length ? ' \u2014 READY:' : '.'));
      hints.push('Command Re-Roll (1 CP): click any Hit, Wound, Save or Damage die in the Combat Modal.');
    } else if (phase === 'End of Turn') {
      hints.push('End-of-Turn Discard (+1 CP): discard 1+ unscored Tactical Secondary cards below to gain +1 CP.');
    }

    return html`<div className="step" style=${{ borderLeft: '3px solid var(--ok)', marginBottom: '10px' }}>
      <div className="row" style=${{ alignItems: 'center' }}>
        <b>Command Points &amp; Stratagems (${phase})</b>
        <span className="chip y" style=${{ padding: '1px 8px', fontWeight: 700 }}>
          ${ai ? 'Your CP: ' + cp[0] : 'A: ' + cp[0] + ' CP \u00b7 B: ' + cp[1] + ' CP'}
        </span>
      </div>
      ${discountUnits.length ? html`<small className="ok" style=${{ display: 'block', marginTop: '2px' }}>
        -1 CP Stratagem discount ready on: ${discountUnits.map(function (z) { return z.label; }).join(', ')}
      </small>` : null}
      <div className="mute" style=${{ fontSize: '12px', marginTop: '3px' }}>
        ${hints.map(function (h, idx) { return html`<div key=${idx}>\u2022 ${h}</div>`; })}
      </div>
      ${stratHeal(params)}
      ${pounceO(params)}
      ${st.owOpts.map(function (o) {
        return html`<button key=${'qow' + o.x.id + o.w.n + o.o2.id} className="u"
          onClick=${function () {
            if (actions.setCb) actions.setCb({ kind: 'shoot', uid: o.x.id, w: o.w, tid: o.o2.id, by: o.x.p, ow: true });
          }}>Overwatch (${o.cost} CP): ${o.x.label} (${o.w.n}) \u2192 ${o.o2.label}</button>`;
      })}
      ${st.expOpts.map(function (o) {
        return html`<button key=${'qex' + o.x.id + o.t.id} className="u"
          onClick=${function () { if (actions.runExplosives) actions.runExplosives(o.x, o.t); }}>
          Explosives (${o.cost} CP): ${o.x.label} \u2192 ${o.t.label}
        </button>`;
      })}
      ${st.ciOpts.map(function (o) {
        return html`<button key=${'qci' + o.x.id + o.t.id} className="u"
          onClick=${function () { if (actions.runCrush) actions.runCrush(o.x, o.t); }}>
          Crushing Impact (${o.cost} CP): ${o.x.label} rams ${o.t.label}
        </button>`;
      })}
      ${st.coOpts.map(function (x) {
        var cost = st.costOf(st.coY, x.id, 2);
        return html`<button key=${'qco' + x.id} className="u"
          onClick=${function () { if (actions.useCounterOffensive) actions.useCounterOffensive(st.coY, x, cost); }}>
          Counter-Offensive (${cost} CP): ${x.label} fights next
        </button>`;
      })}
      ${st.ecOpts.map(function (x) {
        var cost = st.costOf(x.p, x.id, 1);
        return html`<button key=${'qec' + x.id} className="u"
          onClick=${function () { if (actions.useEpicChallenge) actions.useEpicChallenge(x, cost); }}>
          Epic Challenge (${cost} CP): ${x.label} gains [PRECISION]
        </button>`;
      })}
    </div>`;
  }

  function stratPanel0(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var st = computeStratOptions(state, ctx);
    var canS = st.canS;
    var costOf = st.costOf;
    var dp = st.dp;
    var coY = st.coY;
    var phase = st.phase;
    var owOpts = st.owOpts, expOpts = st.expOpts, ciOpts = st.ciOpts, coOpts = st.coOpts, ecOpts = st.ecOpts;

    var stratNames = {
      ow: 'Overwatch',
      rr: 'Re-Roll',
      gg: 'Go to Ground',
      co: 'Counter-Offensive',
      ec: 'Epic Challenge',
      exp: 'Explosives',
      ci: 'Crushing Impact'
    };
    var usedSummary = [0, 1].map(function (plIdx) {
      var used = ['ow', 'rr', 'gg', 'co', 'ec', 'exp', 'ci']
        .filter(function (n) { return !canS(plIdx, n); })
        .map(function (n) { return stratNames[n]; });
      return 'Player ' + (plIdx ? 'B' : 'A') + ': ' + (used.join(', ') || 'none');
    }).join('; ');

    var riledUnits = units.filter(function (x) { return x.ru; });

    return html`<div>
      <h3>Stratagems (15.01)</h3>
      ${stratHeal(params)}
      <p className="mute">Max 1 use per stratagem AND max 1 stratagem per unit per phase. Battle-shocked units ineligible. Used: ${usedSummary}.</p>
      <p className="mute">CP: A ${cp[0]}, B ${cp[1]}${riledUnits.length ? '. Riled Up: ' + riledUnits.map(function (x) { return x.label; }).join(', ') : ''}</p>
      <p className="mute">
        <b>Command Re-Roll</b> (15.02): click a die in the Math Modal (Charge re-rolls both 2D6).<br/>
        <b>Go to Ground</b> (1 CP): defender Infantry in Math Modal.
      </p>
      <p>
        <b>Fire Overwatch</b> (15.08\u201315.09, ${tag(dp)}): ${phase === 'Movement'
          ? 'End of opponent\u2019s Movement Phase \u2014 unengaged non-Titanic units within 24" (Snap Shooting: unmodified 6s only, no re-rolls).'
          : 'available only at the end of your opponent\u2019s Movement Phase.'}
      </p>
      ${owOpts.map(function (o) {
        return html`<button key=${o.x.id + o.w.n + o.o2.id} className="u"
          onClick=${function () {
            if (actions.setCb) actions.setCb({ kind: 'shoot', uid: o.x.id, w: o.w, tid: o.o2.id, by: o.x.p, ow: true });
          }}>${o.x.label}: ${o.w.n} \u2192 ${o.o2.label} (${o.cost} CP)</button>`;
      })}

      ${expOpts.length ? html`<div>
        <p><b>Explosives</b> (15.05, Shooting, 8"): roll 6D6; each 4+ inflicts 1 Mortal Wound.</p>
        ${expOpts.map(function (o) {
          return html`<button key=${'ex' + o.x.id + o.t.id} className="u"
            onClick=${function () { if (actions.runExplosives) actions.runExplosives(o.x, o.t); }}>
            ${o.x.label} \u2192 ${o.t.label} (${o.cost} CP)
          </button>`;
        })}
      </div>` : null}

      ${ciOpts.length ? html`<div>
        <p><b>Crushing Impact</b> (15.06, post-Charge Monster/Vehicle): roll T D6; 5+ = 1 MW to target, 1 = 1 MW to self (max 6).</p>
        ${ciOpts.map(function (o) {
          return html`<button key=${'ci' + o.x.id + o.t.id} className="u"
            onClick=${function () { if (actions.runCrush) actions.runCrush(o.x, o.t); }}>
            ${o.x.label} rams ${o.t.label} (${o.cost} CP)
          </button>`;
        })}
      </div>` : null}

      ${coOpts.length ? html`<div>
        <p><b>Counter-Offensive</b> (15.12, ${tag(coY)}): one eligible unit gains Fights First and fights next.</p>
        ${coOpts.map(function (x) {
          var cost = costOf(coY, x.id, 2);
          return html`<button key=${x.id} className="u"
            onClick=${function () {
              if (actions.useCounterOffensive) actions.useCounterOffensive(coY, x, cost);
            }}>${x.label} (${cost} CP)</button>`;
        })}
      </div>` : null}

      ${ecOpts.length ? html`<div>
        <p><b>Epic Challenge</b> (15.03): Character's melee weapons gain [PRECISION].</p>
        ${ecOpts.map(function (x) {
          var cost = costOf(x.p, x.id, 1);
          return html`<button key=${x.id} className="u"
            onClick=${function () {
              if (actions.useEpicChallenge) actions.useEpicChallenge(x, cost);
            }}>${pl(x.p)}: ${x.label} (${cost} CP)</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function gkGatePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var cfg = ctx.cfg || state.cfg || { points: 1000 };
    var ap = getAP(state, ctx);
    var dp = 1 - ap;
    var phase = getPhase(state, ctx);
    var curT = getTNo(state, ctx);
    var ai = !!state.ai;

    if (!arm[dp] || arm[dp].f !== 'greyknights' || (ai && dp === 1)) return null;
    if (phase !== 'Fight' && phase !== 'End of Turn') return null;

    var lim = cfg.points >= 2000 ? 3 : cfg.points >= 1000 ? 2 : 1;
    var gateState = state.gkGate || { tNo: -1, count: 0 };
    var used = gateState.tNo === curT ? gateState.count : 0;
    var left = Math.max(0, lim - used);

    var eligible = units.filter(function (x) {
      return x.p === dp && x.status === 'placed' && (x.models || []).length &&
        /Psyker/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx));
    });

    return html`<div className="step">
      <b>Gate of Infinity (${tag(dp)})</b> <small className="mute">${used}/${lim} picked up this turn</small><br/>
      <small className="mute">End of opponent\u2019s Fight / Turn: remove up to ${lim} unengaged Grey Knights Psyker unit${lim > 1 ? 's' : ''} into Strategic Reserves to Deep Strike next turn.</small>
      ${left > 0
        ? (eligible.length
            ? eligible.map(function (x) {
                return html`<button key=${'gi' + x.id} className="u"
                  onClick=${function () { if (actions.gatePickup) actions.gatePickup(x, false); }}>
                  Gate Pickup: ${x.label} \u2192 Reserves
                </button>`;
              })
            : html`<div><small className="mute">No unengaged Grey Knights Psyker unit available.</small></div>`)
        : html`<div><small className="ok">Gate of Infinity limit reached (${used}/${lim}) for this turn.</small></div>`}
    </div>`;
  }

  function stratPanel(params) {
    var p = unpack(params);
    var phase = getPhase(p.state, p.ctx);
    return html`<div>
      ${stratPanel0(params)}
      ${gkGatePanel(params)}
      ${phase !== 'Command' ? drPanel(params) : null}
      ${pounceO(params)}
    </div>`;
  }

  function trackerPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var cp = ctx.cp || state.cp || [0, 0];
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var over = !!state.over;
    var ai = !!state.ai;
    var aiTurn = !!state.aiTurn;

    return html`<div>
      <p className="sans">
        <b>Battle Round ${Math.min(bt.round, 5)} of 5</b><br/>
        ${over ? 'Game over' : html`${tag(ap)}\u2019s turn`}
      </p>
      ${PHASES.map(function (n, i) {
        return html`<div key=${n} className=${i === bt.ph && !over ? 'ok' : 'mute'}
          style=${{ fontWeight: i === bt.ph ? 700 : 400 }}>
          ${i === bt.ph && !over ? '\u25b6 ' : ''}${n}
        </div>`;
      })}
      <p className="mute">Command Points: A ${cp[0]}, B ${cp[1]}</p>
      <p className="sans">
        VP: A ${tot(0)} (primary ${vp[0][0]}, secondary ${vp[0][1]})<br/>
        VP: B ${tot(1)} (primary ${vp[1][0]}, secondary ${vp[1][1]})
      </p>
      <label>
        <input type="checkbox" checked=${ai}
          onChange=${function (e) { if (actions.setAi) actions.setAi(e.target.checked); }}/>
        <b> AI Controls Player B</b>
      </label>
      <button className="go" disabled=${over || aiTurn}
        onClick=${function () { if (actions.nextPhase) actions.nextPhase(); }}>Next Phase</button>
      ${stratPanel(params)}
    </div>`;
  }

  /* ---- 2. Command Phase Panel ---- */

  function dgTally(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);

    return units
      .filter(function (x) {
        return x.p === ap && x.status === 'placed' && (x.name === 'Tallyman' || x.ldr === 'Tallyman');
      })
      .map(function (x) {
        return html`<div key=${'tl' + x.id} className="step">
          <b>The Seven-fold Chant</b> (${x.label})<br/>
          ${x.sfc === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.tally) actions.tally(x); }}>Roll 2D6 (7+ gives +1 CP)</button>`}
        </div>`;
      });
  }

  function dgPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var A = arm[ap] || {};
    var af = units.filter(function (x) {
      return x.p !== ap && x.status === 'placed' && isAfflicted(x, state, ctx, actions);
    });

    return html`<div>
      <h3>Nurgle\u2019s Gift</h3>
      <p className="mute">
        Chosen plague: <b>${A.plague || 'Skullsquirm Blight'}</b>. Contagion Range this battle round: ${cRange(state, ctx)} Units (before detachment bonuses, max 12). An enemy unit within range of a friendly Death Guard model is Afflicted: Toughness \u22121 on its models, plus the plague\u2019s effect.
      </p>
      ${af.length
        ? af.map(function (x) { return html`<div key=${x.id}>Afflicted: ${x.label}</div>`; })
        : html`<p>No enemy unit is Afflicted right now.</p>`}
      ${dgTally(params)}
    </div>`;
  }

  function ktPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var KT = getKtTable();
    var L = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && !/Vehicle/.test(x.kw || '') && (x.models || []).length;
    });

    return html`<div>
      <h3>Martial Ka\u2019tah</h3>
      <p className="mute">Each non-Vehicle Adeptus Custodes unit may adopt one stance until your next Command Phase.</p>
      ${L.length
        ? L.map(function (x) {
            return html`<label key=${x.id}>${x.label}
              <select value=${x.kt || ''} onChange=${function (e) { if (actions.setKt) actions.setKt(x, e.target.value); }}>
                <option value="">(no stance)</option>
                ${Object.entries(KT).map(function (entry) {
                  return html`<option key=${entry[0]} value=${entry[0]}>${entry[1][0]}: ${entry[1][1]}</option>`;
                })}
              </select>
            </label>`;
          })
        : html`<p className="mute">No Custodes unit on the table.</p>`}
    </div>`;
  }

  function armyPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var facId = (arm[ap] && arm[ap].f) || '';

    if (facId === 'drukhari') return drPanel(params);
    if (facId === 'orcs') {
      var L = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && x.ldr && /Character/.test(x.ldk || '');
      });
      return html`<div>
        <h3>Waaagh! and Riled Up</h3>
        <p className="mute">Waaagh!: friendly Orc units may re-roll Advance rolls for the whole battle (a re-roll button appears after an Advance roll). Riled Up: an Orc Character grants it to its attached unit until your next Command Phase (it may charge after Advancing, its ranged weapons gain Assault, and all its models get a 5+ Invulnerable Save).</p>
        ${L.length
          ? L.map(function (x) {
              return html`<button key=${x.id} className="u" disabled=${x.ru}
                onClick=${function () { if (actions.grantRiledUp) actions.grantRiledUp(x); }}>
                ${x.ru ? 'Riled Up: ' : 'Grant Riled Up: '}${x.label}
              </button>`;
            })
          : html`<p className="mute">No Orc Character is attached to a unit.</p>`}
      </div>`;
    }
    if (facId === 'deathguard') return dgPanel(params);
    if (facId === 'custodes') return ktPanel(params);
    if (facId === 'tau') {
      return html`<div>
        <h3>For the Greater Good</h3>
        <p className="mute">Cast in the Shooting Phase: before a unit shoots, pick it as Guided, then choose an Observer (another friendly unit that has not shot) and a Spotted enemy unit.</p>
      </div>`;
    }
    if (facId === 'greyknights') {
      var cfgGk = ctx.cfg || state.cfg || { points: 1000 };
      var gateLim = cfgGk.points >= 2000 ? 3 : cfgGk.points >= 1000 ? 2 : 1;
      var chaplains = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && (x.models || []).length &&
          hasU(x, 'Brotherhood Chaplain') && !x.litanyUsed;
      });
      var shockedAllies = units.filter(function (x) {
        return x.p === ap && x.status === 'placed' && x.bs;
      });
      return html`<div>
        <h3>Gate of Infinity &amp; 11e [Psychic] Mastery</h3>
        <p className="mute">
          <b>Gate of Infinity:</b> At the end of your opponent\u2019s Fight / Turn, pick up to <b>${gateLim}</b> unengaged Grey Knights Psyker unit${gateLim > 1 ? 's' : ''} into Strategic Reserves (appears in the left Stratagems panel during your opponent\u2019s Fight / End of Turn).<br/>
          <b>11e [Psychic] Weapons:</b> Ignore negative modifiers to BS, WS and Hit rolls.
        </p>
        ${chaplains.map(function (ch) {
          var in12 = shockedAllies.filter(function (t) { return R.edU && R.edU(ch, t, ctx) <= 12 + 1e-9; });
          return html`<div key=${'lit' + ch.id} className="step">
            <b>Litanies of Sanctity</b> (${ch.label}, once per battle)<br/>
            ${in12.length
              ? in12.map(function (t) {
                  return html`<button key=${t.id} className="u"
                    onClick=${function () { if (actions.gkLitanyAct) actions.gkLitanyAct(ch, t); }}>
                    Clear Battle-shock: ${t.label}
                  </button>`;
                })
              : html`<small className="mute">No Battle-shocked friendly unit within 12 Units.</small>`}
          </div>`;
        })}
      </div>`;
    }

    // Imperial Guard Voice of Command
    var ORD = getOrdTable();
    var igHooks = R.getFactionHooks ? R.getFactionHooks('ig') : null;
    var olim = (igHooks && igHooks.orderLimitOf) || function (x) {
      var n = x.ldr || x.name;
      return n === 'Lord Solar Leontus' ? 3 : n === 'Cadian Castellan' ? 2 : 1;
    };
    var tgOf = function (o) {
      if (igHooks && igHooks.validOrderTargets) {
        return igHooks.validOrderTargets(o, units, function (a, b) { return R.edU(a, b, ctx); });
      }
      return [];
    };
    var vo = state.vo || {};
    var offs = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && ((x.kw || '').indexOf('Officer') >= 0 || x.name === 'Kasrkin');
    });
    var selectedOff = offs.find(function (x) { return x.id === vo.of; });
    var selectedRange = selectedOff && /^(Tank Commander|Rogal Dorn Commander)$/.test(selectedOff.ldr || selectedOff.name) ? 12 : 6;

    return html`<div>
      <h3>Voice of Command</h3>
      ${offs.length
        ? offs.map(function (x) {
            var selfOnly = x.name === 'Kasrkin' && !x.ldr;
            var lim = olim(x, arm[ap]);
            return html`<button key=${x.id} className=${'u' + (vo.of === x.id ? ' act' : '')}
              disabled=${(x.oi || 0) >= lim || (selfOnly && x.so)}
              onClick=${function () { if (actions.setVo) actions.setVo({ of: x.id }); }}>
              ${x.label} <small>${selfOnly ? (x.so ? '1/1' : '0/1') + ' self-order' : (x.oi || 0) + '/' + lim + ' orders'}</small>
            </button>`;
          })
        : html`<p className="mute">No Officer on the table.</p>`}
      ${offs.filter(function (x) { return x.name === 'Kasrkin' && x.ldr; }).map(function (x) {
        return html`<button key=${'se' + x.id} className="u" disabled=${x.so}
          onClick=${function () { if (actions.setVo) actions.setVo({ of: x.id, tg: x.id, self: true }); }}>
          ${x.label}: Warrior Elite free self-order${x.so ? ' (used)' : ''}
        </button>`;
      })}
      ${selectedOff ? tgOf(selectedOff).map(function (x) {
        return html`<button key=${x.id} className=${'u' + (vo.tg === x.id ? ' act' : '')}
          onClick=${function () { if (actions.setVo) actions.setVo(Object.assign({}, vo, { tg: x.id })); }}>
          Order ${x.label} (within ${selectedRange} Units)${(x.ords || []).length ? ' now: ' + x.ords.map(function (q) { return (ORD[q.k] || q.k).split(' (')[0]; }).join(' + ') : ''}
        </button>`;
      }) : null}
      ${vo.tg ? Object.entries(ORD).map(function (entry) {
        return html`<button key=${entry[0]} className="u"
          onClick=${function () { if (actions.issue) actions.issue(entry[0]); }}>${entry[1]}</button>`;
      }) : null}
    </div>`;
  }

  function healCmd(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var mine = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var isIGv = function (t) { return arm[t.p] && arm[t.p].f === 'ig' && /Vehicle/.test(t.kw || ''); };
    var out = [];

    mine.filter(function (x) { return hasU(x, 'Regimental Enginseer'); }).forEach(function (x) {
      var ts = nearOf(x, isIGv, ctx);
      out.push(evb(
        'en',
        'Omnissiah\u2019s Blessing',
        'Heal D3 wounds on a friendly Imperial Guard Vehicle within 3 Units and give it a 4+ Invulnerable Save until your next Command Phase.',
        x,
        x.eb === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.engAct) actions.engAct(x, t); }}>
                  Bless ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return x.ldr === 'Plague Surgeon'; }).forEach(function (x) {
      out.push(evb(
        'sr',
        'Tainted Narthecium',
        'Return 1 destroyed Plague Marine while the unit is below its Starting Strength.',
        x,
        x.sr === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : bgAliveOf(x) < bgStartOf(x)
            ? html`<button className="go" onClick=${function () { if (actions.surgRes) actions.surgRes(x); }}>Return 1 Plague Marine (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
            : html`<small className="mute">At Starting Strength.</small>`
      ));
    });

    mine.filter(function (x) { return x.name === 'Death Korps of Krieg' && x.medi; }).forEach(function (x) {
      out.push(evb(
        'mp',
        'Death Korps Medi-pack',
        'Return D3 destroyed models (D3+1 at 20 models) while below Starting Strength.',
        x,
        x.mp === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : bgAliveOf(x) < bgStartOf(x)
            ? html`<button className="go" onClick=${function () { if (actions.mediAct) actions.mediAct(x); }}>Use Medi-pack (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
            : html`<small className="mute">At Starting Strength.</small>`
      ));
    });

    mine
      .filter(function (x) {
        return /^(Brotherhood Terminator Squad|Paladin Squad)$/.test(x.name || '') &&
          (x.narth || (x.spec && x.spec['Apothecary Narthecium'] > 0));
      })
      .forEach(function (x) {
        out.push(evb(
          'gn',
          'Apothecary Narthecium',
          'Return 1 destroyed Terminator/Paladin model while the unit is below its Starting Strength.',
          x,
          x.gkNarth === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : bgAliveOf(x) < bgStartOf(x)
              ? html`<button className="go" onClick=${function () { if (actions.gkNarthAct) actions.gkNarthAct(x); }}>Return 1 Model (${bgAliveOf(x)}/${bgStartOf(x)})</button>`
              : html`<small className="mute">At Starting Strength.</small>`
        ));
      });

    var isGKv = function (t) { return arm[t.p] && arm[t.p].f === 'greyknights' && /Vehicle/.test(t.kw || ''); };
    mine.filter(function (x) { return hasU(x, 'Brotherhood Techmarine'); }).forEach(function (x) {
      var ts = nearOf(x, isGKv, ctx);
      out.push(evb(
        'gt',
        'Blessing of the Omnissiah',
        'Heal D3 wounds on a friendly Grey Knights Vehicle within 3 Units and grant it +1 to Hit until your next Command Phase.',
        x,
        x.gkTech === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.gkTechAct) actions.gkTechAct(x, t); }}>
                  Bless ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Grey Knights Vehicle within 3 Units.</small>`
      ));
    });

    mine
      .filter(function (x) { return arm[x.p] && arm[x.p].f === 'greyknights' && x.name === 'Rhino' && dmgOf(x) > 0; })
      .forEach(function (x) {
        out.push(evb(
          'gr',
          'Self-Repair (Rhino)',
          'Regain 1 lost wound at the start of your Command Phase.',
          x,
          x.gkSelfRep === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.gkRhinoHeal) actions.gkRhinoHeal(x); }}>Repair 1 Wound (${dmgOf(x)} lost)</button>`
        ));
      });

    return out.length ? html`<h3>Healing</h3>${out}` : null;
  }

  function cmdSecondaryPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var ap = getAP(state, ctx);
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var pDeck = dk[ap] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var oppDeck = dk[1 - ap] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var hand = pDeck.hand || [];
    var isFixed = pDeck.mode === 'fixed';
    var rows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: ap, turnOwner: ap })) : [];

    var canRedraw = !isFixed && !pDeck.newOrdersUsed && cp[ap] >= 1 && hand.length > 0 && (pDeck.deck || []).length > 0;
    var hasBeacon = hand.indexOf('beacon') >= 0;
    var hasTempting = hand.indexOf('tempting_target') >= 0;
    var oppHasTempting = (oppDeck.hand || []).indexOf('tempting_target') >= 0;

    if (!hand.length && !oppHasTempting) return null;

    var myPlaced = units.filter(function (u) {
      return u.p === ap && u.status === 'placed' && (u.models || []).length && !/Aircraft|Fortification/i.test(u.kw || '');
    });
    var terrain = normTerrain(ctx);
    var cls = R.classifyObjectives ? R.classifyObjectives(ctx, ap) : { nmlIndices: [] };
    var nmlList = cls.nmlIndices && cls.nmlIndices.length
      ? cls.nmlIndices
      : (terrain.obj || []).map(function (_, idx) { return idx; });

    return html`<div className="step">
      <b>Active Secondary Missions (${isFixed ? 'Fixed' : 'Tactical'})</b><br/>
      <small className="mute">
        ${isFixed
          ? 'Fixed Missions remain active all battle (max 20 VP per card, 15 VP/round).'
          : 'You draw 2 Tactical cards each Command Phase. Once per battle you may spend 1 CP (New Orders) to replace 1 active card.'}
      </small>
      ${hand.map(function (k) {
        var r = rows.find(function (z) { return z.k === k; });
        return html`<div key=${'cmdsec_' + k} style=${{ marginTop: '5px', paddingTop: '4px', borderTop: '1px solid rgba(128,128,128,0.2)' }}>
          <b>${r ? r.n : k}</b> <small className="mute">(${r ? r.v : ''})</small><br/>
          <small className="mute">${r ? r.d : ''}</small>
          ${canRedraw ? html`<div className="btns" style=${{ marginTop: '3px' }}>
            <button onClick=${function () { if (actions.redrawCard) actions.redrawCard(k); }}>
              New Orders: Redraw ${r ? r.n : k} (1 CP, once/battle)
            </button>
          </div>` : null}
        </div>`;
      })}

      ${hasBeacon && !pDeck.beaconLocked && myPlaced.length ? html`<div style=${{ marginTop: '6px' }}>
        <label><b>Beacon Unit</b> <small className="mute">(scores 3 VP outside DZ / 5 VP outside territory at end of opponent\u2019s turn)</small>
          <select value=${pDeck.beaconUid || ''} onChange=${function (e) {
            if (actions.setBeaconUnit) actions.setBeaconUnit(ap, e.target.value);
          }}>
            ${myPlaced.map(function (u) {
              return html`<option key=${u.id} value=${u.id}>${u.label}</option>`;
            })}
          </select>
        </label>
      </div>` : null}

      ${hasTempting ? html`<div style=${{ marginTop: '6px' }}>
        <small className="ok"><b>A Tempting Target:</b> Objective ${(pDeck.temptingObj != null ? pDeck.temptingObj : 0) + 1} was nominated by your opponent (control it at End of Turn for 5 VP).</small>
        ${!state.ai && nmlList.length > 1 ? html`<label style=${{ marginTop: '3px' }}>Opponent override (2-player hotseat):
          <select value=${pDeck.temptingObj != null ? pDeck.temptingObj : nmlList[0]} onChange=${function (e) {
            if (actions.setTemptingObj) actions.setTemptingObj(ap, +e.target.value);
          }}>
            ${nmlList.map(function (oIdx) {
              return html`<option key=${oIdx} value=${oIdx}>Objective ${oIdx + 1}</option>`;
            })}
          </select>
        </label>` : null}
      </div>` : null}

      ${oppHasTempting ? html`<div style=${{ marginTop: '6px' }}>
        <small className="mute"><b>Opponent\u2019s Tempting Target:</b> Objective ${(oppDeck.temptingObj != null ? oppDeck.temptingObj : 0) + 1} is active for ${tag(1 - ap)}.</small>
      </div>` : null}
    </div>`;
  }

  function cmdPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var cp = ctx.cp || state.cp || [0, 0];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var ai = !!state.ai;

    var needT = function (u) {
      return u.p === ap && u.status === 'placed' && !u.tested &&
        !isNaN(R.Ldn(u, ctx)) && (R.half(u) || u.bs);
    };
    var L = units.filter(function (u) { return needT(u) || (u.p === ap && u.tested && u.tr); });
    var c = ctrlOf(state, ctx, actions);

    return html`<div>
      <h2>Command Phase ${tag(ap)}</h2>
      ${cpQuickPanel(params)}
      ${badge(ap, 'Battleshock 2D6', ai)}
      <p className="mute">
        Both players generated 1 CP${lordOnBoard(ap, units) ? ' (Lord Solar Leontus or Trajann Valoris gives this player +1 extra CP)' : ''}.
        A unit at or below Half-Strength, or still Battleshocked, rolls 2D6. If the roll is less than its Leadership (Ld), it is Battleshocked (0 OC). Passing clears Battleshock.
      </p>
      ${L.length
        ? L.map(function (u) {
            var ld = R.Ldn(u, ctx);
            var rrCost = R.stratCost11e ? R.stratCost11e(u.p, u.id, 1, ctx) : 1;
            var canRr = R.canS ? R.canS(u.p, 'rr', u.id, ctx, true) : true;
            return html`<div key=${u.id} className="step">
              <b>${u.label}</b>${u.bs ? ' (Battleshocked)' : ''}<br/>
              Strength: ${R.strength(u)}. Ld ${ld}: needs a 2D6 total of ${ld} or more to pass.
              ${u.tested && u.tr
                ? html`<span>
                    <br/>Rolled ${u.tr.a} + ${u.tr.b} = ${u.tr.a + u.tr.b}: ${u.tr.pass ? 'passed.' : 'failed, Battleshocked.'}
                    ${!u.tr.pass && !u.tr.rr && cp[u.p] >= rrCost && canRr
                      ? html`<span>
                          ${' '}<button onClick=${function () { if (actions.reBs) actions.reBs(u, 1); }}>Re-roll die 1 (${rrCost} CP)</button>
                          ${' '}<button onClick=${function () { if (actions.reBs) actions.reBs(u, 2); }}>Re-roll die 2 (${rrCost} CP)</button>
                        </span>`
                      : null}
                  </span>`
                : html`<span><br/><button className="go" onClick=${function () {
                    if (actions.spin && actions.bsRoll) actions.spin(function () { actions.bsRoll(u); }, ap);
                    else if (actions.bsRoll) actions.bsRoll(u);
                  }}>Roll 2D6</button></span>`}
            </div>`;
          })
        : html`<p>No unit needs a Battleshock test.</p>`}
      ${cmdSecondaryPanel(params)}
      ${armyPanel(params)}
      ${healCmd(params)}
      <h3>Objective control right now</h3>
      ${c.map(function (o, i) {
        return html`<div key=${i}>
          Objective ${i + 1}: A ${o.oc[0]} OC vs B ${o.oc[1]} OC
          <small className="mute"> ${o.h == null ? '(nobody)' : '(Player ' + (o.h ? 'B' : 'A') + ')'}</small>
        </div>`;
      })}
      <p className="mute">Pressing Next Phase locks in control${bt.round >= 2 ? ' and awards Primary VP' : '. No Primary VP is scored in Round 1'}.</p>
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 3. Movement Phase Panel ---- */

  function disPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var dis = state.dis;
    if (!dis) return null;
    var units = ctx.units || state.units || [];
    var c = units.find(function (x) { return x.id === dis.cid; });
    var tr = units.find(function (x) { return x.id === dis.tid; });
    if (!c || !tr) return null;
    var n = (c.models || []).filter(function (m) { return m.placed; }).length;
    var isC = dis.mode === 'Combat Disembark';

    return html`<div className="step">
      <b>${dis.mode}: ${c.label}</b><br/>
      ${n < c.models.length ? 'Placing model ' + (n + 1) + ' of ' + c.models.length + '.' : 'All models placed.'}
      Click inside the dashed ${isC ? '6"' : '3"'} ring.${isC
        ? ' Combat Disembark (18.04): Hazard roll per model, Battle-shocked, cannot charge, may engage Transport\u2019s engaged enemies.'
        : ' Models cannot overlap, cross walls, or start in Engagement Range.'}
      <div className="btns">
        <button onClick=${function () { if (actions.autoDis) actions.autoDis(); }}>Auto-place</button>
        ${!isC && !(tr.mv && tr.mv.moved) ? html`<button onClick=${function () {
          if (actions.clearDis) actions.clearDis(c);
          if (actions.startDis) actions.startDis(c, tr, true);
        }}>Switch to Combat Disembark (6")</button>` : null}
        <button onClick=${function () { if (actions.cancelDis) actions.cancelDis(); }}>Cancel</button>
      </div>
    </div>`;
  }

  function jumpPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var rsU = units.find(function (x) { return x.id === state.rs && (x.status === 'reserves' || x.js); });
    if (!arm[ap] || arm[ap].f !== 'orcs' || rsU) return null;

    var ws = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && (x.name === 'Weirdboy' || x.ldr === 'Weirdboy') && !x.dj;
    });
    if (!ws.length) return null;

    return html`<div>
      <h3>Da Jump (Weirdboy)</h3>
      ${ws.map(function (w) {
        return units
          .filter(function (b) {
            if (b.p !== ap || b.status !== 'placed' || b.name !== 'Boyz Mob' || b.mv) return false;
            var wbModels = (w.models || []).filter(function (m) { return m.n === 'Weirdboy'; });
            if (!wbModels.length) return false;
            var minD = 999;
            wbModels.forEach(function (m) {
              (b.models || []).forEach(function (o) {
                var d = G.ed(m, o);
                if (d < minD) minD = d;
              });
            });
            return minD <= 6;
          })
          .map(function (b) {
            return html`<button key=${w.id + b.id} className="u"
              onClick=${function () { if (actions.startJump) actions.startJump(w, b); }}>
              ${w.label} jumps ${b.label}
            </button>`;
          });
      })}
      <p className="mute">Once per turn: relocate a friendly Boyz Mob within 6 Units of the Weirdboy (one that has not moved) to anywhere more than 8" from all enemies.</p>
    </div>`;
  }

  function resPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var bt = getBT(state, ctx);
    var ap = getAP(state, ctx);
    var rl = units.filter(function (x) { return x.p === ap && x.status === 'reserves'; });
    var rsU = units.find(function (x) { return x.id === state.rs && (x.status === 'reserves' || x.js); });
    var jp = !!(rsU && rsU.js);
    if (!rl.length && !jp) return null;

    return html`<div>
      ${rl.length && !jp ? html`<div>
        <h3>Strategic Reserves (20.04)</h3>
        ${bt.round < 2
          ? html`<p className="mute">Strategic Reserves arrive from Battle Round 2 onwards (Round ${bt.round}).</p>`
          : html`<div>
              <p className="mute">
                Ingress Move (>8" from enemies). Deep Strike arrives anywhere; standard Strategic Reserves arrive wholly within 6" of a board edge${bt.round < 3 ? ' (outside opponent\u2019s deployment zone)' : ''}.
              </p>
              ${rl.map(function (x) {
                var isDS = R.hasDeepStrike11e && R.hasDeepStrike11e(x);
                var placedCnt = (x.models || []).filter(function (m) { return m.placed; }).length;
                return html`<button key=${x.id} className=${'u' + (state.rs === x.id ? ' act' : '')}
                  onClick=${function () { if (actions.selRes) actions.selRes(x.id); }}>
                  ${x.label} <small>${isDS ? 'Deep Strike \u00b7 ' : ''}${placedCnt}/${x.models.length} placed</small>
                </button>`;
              })}
            </div>`}
      </div>` : null}
      ${rsU && (jp || bt.round >= 2) ? html`<div>
        <p>Click the board to place model ${(rsU.models || []).filter(function (m) { return m.placed; }).length + 1} of ${rsU.models.length}.</p>
        <div className="btns">
          <button onClick=${function () { if (actions.autoRes) actions.autoRes(); }}>Auto-place</button>
          <button onClick=${function () { if (actions.cancelRes) actions.cancelRes(); }}>Cancel</button>
        </div>
      </div>` : null}
    </div>`;
  }

  function transPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var CAP = (WH.data && WH.data.CAP) || {};
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var mvUnit = units.find(function (x) { return x.id === state.mu; });

    var trs = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && (x.kw || '').indexOf('Transport') >= 0 && (x.models || []).length;
    });
    if (!trs.length) return null;

    var R = WH.rules || {};
    var cargoOf = function (t) {
      return units.filter(function (c) { return c.inT === t.id && c.status === 'embarked'; });
    };
    var isShock = function (t, c) {
      return !!(t.mv && t.mv.type === 'Advance' && R.disMode11e && R.disMode11e(t, false, ctx, c) === 'Shock Disembark');
    };
    var bad = function (t, c) {
      if (!t.mv) return false;
      if (t.mv.type === 'Fall Back') return true;
      if (t.mv.type === 'Advance') return !isShock(t, c);
      return false;
    };
    var cnt = function (t) {
      return cargoOf(t).reduce(function (s, c) { return s + (c.models || []).length; }, 0);
    };

    var em = mvUnit && mvUnit.status === 'placed' && (mvUnit.kw || '').indexOf('Infantry') >= 0 &&
      (mvUnit.kw || '').indexOf('Mounted') < 0 && !mvUnit.ed && mvUnit.mv && mvUnit.mv.locked &&
      ['Normal', 'Advance', 'Fall Back'].indexOf(mvUnit.mv.type) >= 0
      ? trs.filter(function (t) {
          return (mvUnit.models || []).every(function (m) { return G.ed(m, t.models[0]) <= 3; }) &&
            canUnitEmbark(mvUnit, t, ctx);
        })
      : [];

    return html`<div>
      <h3>Transports</h3>
      ${disPanel(params)}
      ${em.map(function (t) {
        var full = cnt(t) + mvUnit.models.length > (CAP[t.name] || 0);
        return html`<button key=${'e' + t.id} className="u" disabled=${full}
          onClick=${function () { if (actions.embark) actions.embark(mvUnit, t); }}>
          Embark ${mvUnit.label} in ${t.label}${full ? ' (full)' : ''}
        </button>`;
      })}
      ${trs.map(function (t) {
        return html`<div key=${t.id}>
          <b>${t.label}</b> <small className="mute">${cnt(t)}/${CAP[t.name] || 0} models embarked</small>
          ${cargoOf(t).map(function (c) {
            var blocked = bad(t, c);
            var reason = c.ed
              ? ' (embarked this phase)'
              : blocked
                ? ' (cannot disembark after Advancing or Falling Back)'
                : isShock(t, c)
                  ? ' (Shock Disembark: can Shoot, cannot Charge)'
                  : !(t.mv && t.mv.moved)
                    ? ' (can Move, Shoot & Charge)'
                    : asl(t, state, ctx)
                      ? ' (Assault Disembark: can Shoot & Charge)'
                      : ' (Shoot only: the Transport already moved)';
            return html`<button key=${c.id} className="u" disabled=${c.ed || blocked}
              onClick=${function () { if (actions.startDis) actions.startDis(c, t); }}>
              Disembark ${c.label}${reason}
            </button>`;
          })}
        </div>`;
      })}
      <p className="mute">To embark: finish a Normal Move, Advance or Fall Back with an Infantry unit (Finished Moving Unit), reselect it from the list, and place every model of the unit within 3 Units (edge to edge) of the Transport.</p>
    </div>`;
  }

  function dgMove(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);

    return units
      .filter(function (x) { return x.p === ap && x.status === 'placed' && x.name === 'Mortarion' && (x.models || []).length; })
      .map(function (x) {
        return html`<div key=${'hp' + x.id} className="step">
          <b>Host of Plagues</b> (end of Movement Phase)<br/>
          ${x.hop === curT
            ? html`<small className="mute">Already used this turn.</small>`
            : html`<button className="go" onClick=${function () { if (actions.hostPlagues) actions.hostPlagues(x); }}>
                Roll 1D6 for each enemy within 6 Units (3+ = D3 Mortal Wounds)
              </button>`}
        </div>`;
      });
  }

  function healMove(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    var mine = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var isOkV = function (t) { return arm[t.p] && arm[t.p].f === 'orcs' && /Vehicle/.test(t.kw || ''); };
    var isDGc = function (t) {
      return arm[t.p] && arm[t.p].f === 'deathguard' &&
        /Infantry/.test(t.kw || '') && /Character/.test(t.kw || '') && dmgOf(t) > 0;
    };
    var out = [];

    mine.filter(function (x) { return hasU(x, 'Mek'); }).forEach(function (x) {
      var ts = nearOf(x, isOkV, ctx);
      out.push(evb(
        'mk',
        'Mekaniak',
        'At the end of your Movement Phase: heal D3 wounds on a friendly Orks Vehicle within 3 Units and give it +1 to Hit until your next Movement Phase.',
        x,
        x.mkn === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.mekAct) actions.mekAct(x, t); }}>
                  Repair ${t.label}${dmgOf(t) ? ' (' + dmgOf(t) + ' wounds lost)' : ''}
                </button>`;
              })
            : html`<small className="mute">No friendly Vehicle within 3 Units.</small>`
      ));
    });

    mine.filter(function (x) { return hasU(x, 'Plague Surgeon'); }).forEach(function (x) {
      var ts = nearOf(x, isDGc, ctx);
      out.push(evb(
        'sh',
        'Diseased Healing',
        'At the end of your Movement Phase: heal a friendly Death Guard Infantry Character within 3 Units by up to 3 wounds.',
        x,
        x.sh2 === curT
          ? html`<small className="mute">Already used this turn.</small>`
          : ts.length
            ? ts.map(function (t) {
                return html`<button key=${t.id} className="u" onClick=${function () { if (actions.surgHeal) actions.surgHeal(x, t); }}>
                  Heal ${t.label} (${dmgOf(t)} wounds lost)
                </button>`;
              })
            : html`<small className="mute">No wounded Character within 3 Units.</small>`
      ));
    });

    return out.length ? html`<h3>Repairs and healing</h3>${out}` : null;
  }

  function movePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var G = WH.geometry || {};
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var ai = !!state.ai;
    var u = units.find(function (x) { return x.id === state.mu; });
    var mv = u && u.mv;
    var M = u ? R.Mof(u, ctx) : null;
    var ms = Array.isArray(state.ms) ? state.ms : [];
    var isRect = G.isR || function () { return false; };
    var mvMod = u && R.getMoveMod ? R.getMoveMod(u, ctx) : {};

    var canRerollAdv = !!(mv && mv.type === 'Advance' && !mv.locked && !mv.rr &&
      (mvMod.canRerollAdvance ||
       (arm[ap] && arm[ap].f === 'orcs') ||
       (arm[ap] && arm[ap].f === 'deathguard' && hasDet(arm[ap], 'Shamblerot Vectorium') && u.name === 'Poxwalkers')));
    var rerollAdvLabel = arm[ap] && arm[ap].f === 'orcs' ? 'Waaagh!: re-roll Advance' : 'Re-roll Advance';

    return html`<div>
      <h2>Movement: ${tag(ap)}</h2>
      ${cpQuickPanel(params)}
      <p className="mute">Click a model to select it. Shift-click adds or removes models of the same unit, and dragging a box on empty ground selects the models inside it. Drag any selected model to move the whole selection. Dashed circles show each model\u2019s allowed range.</p>
      ${units
        .filter(function (x) { return x.p === ap && x.status === 'placed'; })
        .map(function (x) {
          return html`<button key=${x.id} className=${'u' + (state.mu === x.id ? ' act' : '') + ucol(x, state, ctx)}
            onClick=${function () { if (actions.pickIds) actions.pickIds(x.models.map(function (m) { return m.id; }), x.id); }}
            ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
            ${x.label}${x.bs ? ' (Battleshocked)' : ''}${R.brk(x) ? ' (Damaged: -2 M, -1 Hit)' : ''}
            <small> ${x.mv ? (x.mv.locked ? (x.mv.moved ? x.mv.type + ', locked' : 'stationary, locked') : x.mv.type + ', moving') : 'not moved'}</small>
          </button>`;
        })}

      ${u ? html`<div>
        <h3>${u.label} (${ms.length} selected)</h3>
        <p className="mute">M ${M == null ? '?' : M}. ${u.kw}${R.brk(u) ? '. DAMAGED (1/3 Wounds or fewer): -2 Move and -1 to all Hit rolls.' : ''}</p>
        ${M == null
          ? html`<p className="bad">No M stat in the project files, so this unit cannot move.</p>`
          : !mv
            ? html`<div>
                ${badge(ap, 'Advance roll 1D6', ai)}
                <div className="btns">
                  ${R.eng(u, ctx)
                    ? html`<span>
                        <button onClick=${function () { if (actions.beginMove) actions.beginMove('Fall Back'); }}>
                          ${u.bs ? 'Desperate Escape Fall Back' : 'Ordered Retreat Fall Back'} (M ${M})
                        </button>
                        ${!u.bs ? html`<button onClick=${function () { if (actions.beginMove) actions.beginMove('Fall Back', { desperate: true }); }}>
                          Desperate Escape (through enemies, Hazard rolls)
                        </button>` : null}
                      </span>`
                    : html`<span>
                        <button onClick=${function () { if (actions.beginMove) actions.beginMove('Normal'); }}>Normal Move (M ${M})</button>
                        <button onClick=${function () {
                          if (actions.spin && actions.beginMove) actions.spin(function () { actions.beginMove('Advance'); }, ap);
                          else if (actions.beginMove) actions.beginMove('Advance');
                        }}>Advance (M + 1D6)</button>
                      </span>`}
                </div>
              </div>`
            : html`<div>
                <p>
                  ${mv.type} move${mv.sky ? ' (Taking to the Skies)' : ''}: each model may end up to ${R.maxMv(u, ctx)} Units from where it started${mv.type === 'Advance'
                    ? ' (M ' + M + ' + roll ' + mv.adv + (mvMod.advanceBonus ? ' + ' + mvMod.advanceBonus + ' bonus' : '') + ')'
                    : ''}.${mv.type !== 'Normal' && !kos2(u, state, ctx) ? ' This unit cannot shoot or charge this turn.' : ''}
                </p>
                <div className="btns">
                  <button className="go" disabled=${mv.locked} onClick=${function () { if (actions.lockUnit) actions.lockUnit(); }}>Finished Moving Unit</button>
                  <button disabled=${mv.locked} onClick=${function () { if (actions.resetPos) actions.resetPos(); }}>Reset positions</button>
                  ${/Fly/i.test(u.kw || '') && !mv.locked ? html`<button className=${mv.sky ? 'go' : ''}
                    onClick=${function () { if (actions.toggleSky) actions.toggleSky(); }}>
                    Take to the Skies: ${mv.sky ? 'ON' : 'OFF'}${/Hover/i.test(u.kw || '') ? ' (Hover 0")' : ' (-2")'}
                  </button>` : null}
                  ${(u.models || []).some(isRect) && !mv.locked ? html`<span>
                    <span className="sans" style=${{ fontSize: 12 }}>Free Rotation (0" cost, 03.01): ${mv.rot || 0}\u00b0 </span>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(-90); }}>\u27f2 90\u00b0</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(-15); }}>\u27f2 15\u00b0</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(15); }}>15\u00b0 \u27f3</button>
                    <button onClick=${function () { if (actions.rotU) actions.rotU(90); }}>90\u00b0 \u27f3</button>
                  </span>` : null}
                  ${canRerollAdv ? html`<button onClick=${function () { if (actions.rerollAdv) actions.rerollAdv(); }}>
                    ${rerollAdvLabel} (${mv.adv})
                  </button>` : null}
                </div>
              </div>`}
      </div>` : null}

      ${arm[ap] && arm[ap].f === 'greyknights' && hasDet(arm[ap], 'Augurium Task Force') && getBT(state, ctx).round >= 2
        ? (function () {
            var curT0 = getTNo(state, ctx);
            var usedP = state.gkGate && state.gkGate.prescientTNo === curT0;
            var eligP = units.filter(function (x) {
              return x.p === ap && x.status === 'placed' && (x.models || []).length &&
                !x.mv && /Psyker/i.test(x.kw || '') && !(R.eng && R.eng(x, ctx));
            });
            return html`<div className="step">
              <b>Prescient Redeployment (Augurium Task Force)</b><br/>
              <small className="mute">Once per turn (Round 2+): pick up 1 unengaged Grey Knights unit that has not moved into Strategic Reserves.</small>
              ${usedP
                ? html`<div><small className="mute">Already used this turn.</small></div>`
                : eligP.map(function (x) {
                    return html`<button key=${'pr' + x.id} className="u"
                      onClick=${function () { if (actions.gatePickup) actions.gatePickup(x, true); }}>
                      Redeploy ${x.label} \u2192 Reserves
                    </button>`;
                  })}
            </div>`;
          })()
        : null}
      ${jumpPanel(params)}
      ${resPanel(params)}
      ${transPanel(params)}
      ${dgMove(params)}
      ${healMove(params)}
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 4. Combat Panels (Shooting & Fight) ---- */

  function cleanseBtn(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var M = WH.mapsAPI || {};
    var ob = state.ob;
    var terrain = normTerrain(ctx);

    if (typeof R.eligibleCleanseObjectives11e === 'function') {
      var idxs = R.eligibleCleanseObjectives11e(u, ctx);
      if (!idxs.length) return null;
      var suffix = u.kt === 'con' ? ' (Conservai: may still shoot)' : ' (gives up shooting & charging)';
      return html`<div className="btns">
        ${idxs.map(function (idx) {
          return html`<button key=${'cl_' + idx} onClick=${function () { if (actions.cleanse) actions.cleanse(u, idx); }}>
            Action: Cleanse Objective ${idx + 1}${suffix}
          </button>`;
        })}
      </div>`;
    }

    var blocked = R.cant ? R.cant(u, null, ctx) : '';
    var i = ob && !blocked && !u.selectedToShoot && !(u.shot || []).length && !u.cl
      ? terrain.obj.findIndex(function (o, k) {
          return ob[k] && ob[k].h === u.p && (u.models || []).some(function (m) {
            return M.objIn && M.objIn(m, o, terrain);
          });
        })
      : -1;
    return i >= 0
      ? html`<div className="btns"><button onClick=${function () { if (actions.cleanse) actions.cleanse(u, i); }}>Cleanse Objective ${i + 1} (gives up shooting)</button></div>`
      : null;
  }

  function plunderBtn(u, params) {
    var p = unpack(params);
    var ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    if (typeof R.eligiblePlunderFeatures11e !== 'function') return null;
    var feats = R.eligiblePlunderFeatures11e(u, ctx);
    if (!feats.length) return null;
    var suffix = u.kt === 'con' ? ' (Conservai: may still shoot)' : ' (gives up shooting & charging)';
    return html`<div className="btns">
      ${feats.map(function (f) {
        return html`<button key=${'pl_' + f.id} onClick=${function () { if (actions.plunder) actions.plunder(u, f.id, f.label); }}>
          Action: Plunder ${f.label} (+5 VP at End of Turn)${suffix}
        </button>`;
      })}
    </div>`;
  }

  function reconPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var G = WH.geometry || {};
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var terrain = normTerrain(ctx);
    var ct = getTNo(state, ctx);
    if (!arm[ap] || arm[ap].f !== 'ig') return null;

    var sn = units.filter(function (x) {
      return x.p === ap && x.status === 'placed' && x.name === 'Scout Sentinel' && !x.bs && !x.rc;
    });
    var mk = units.filter(function (x) { return x.mkd; });
    if (!sn.length && !mk.length) return null;

    return html`<div>
      <h3>Daring Recon (Scout Sentinel)</h3>
      ${mk.map(function (x) {
        return html`<p key=${x.id} className="ok">${x.label} is marked: no Benefit of Cover, and Hit rolls of 1 against it are re-rolled this phase.</p>`;
      })}
      ${sn.map(function (s) {
        return html`<div key=${s.id}>
          <small className="mute">${s.label}: mark 1 visible enemy unit (once per turn)</small>
          ${units
            .filter(function (t) {
              return t.p !== ap && t.status === 'placed' && (t.models || []).length && G.los(s, t, ct, terrain);
            })
            .map(function (t) {
              return html`<button key=${t.id} className="u" disabled=${t.mkd}
                onClick=${function () { if (actions.markRecon) actions.markRecon(s, t); }}>
                Mark ${t.label}
              </button>`;
            })}
        </div>`;
      })}
    </div>`;
  }

  function dgShoot(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var curT = getTNo(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'deathguard' || u.p !== ap) return null;

    var out = [];
    if (u.name === 'Typhus' || u.ldr === 'Typhus') {
      out.push(html`<div key="ep" className="step">
        <b>Eater Plague</b> <small className="mute">(once per turn: visible enemy within 18 Units, roll 1D6 for D3 Mortal Wounds, or D6 on a 6)</small>
        ${u.ep2 === curT
          ? html`<span><br/><small className="mute">Already used this turn.</small></span>`
          : visT(u, 18, ctx).map(function (t) {
              return html`<button key=${t.id} className="u" onClick=${function () { if (actions.eater) actions.eater(u, t); }}>
                Eater Plague: ${t.label}
              </button>`;
            })}
      </div>`);
    }
    if (u.name === 'Lord of Virulence' || u.ldr === 'Lord of Virulence') {
      out.push(html`<div key="bb" className="step">
        <b>Blight Bombardment</b> <small className="mute">(once per turn: mark 1 visible enemy unit. Death Guard re-roll Hit rolls of 1 against it, Blast weapons re-roll failed Hit rolls)</small>
        ${u.bbu === curT
          ? html`<span><br/><small className="ok">Marked this turn.</small></span>`
          : visT(u, 0, ctx).map(function (t) {
              return html`<button key=${t.id} className="u" onClick=${function () { if (actions.bombard) actions.bombard(u, t); }}>
                Mark ${t.label}
              </button>`;
            })}
      </div>`);
    }
    return out.length ? html`<div>${out}</div>` : null;
  }

  function ggPanel(u, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    if (!arm[u.p] || arm[u.p].f !== 'tau' || u.p !== ap) return null;
    if (/Kroot/.test(u.kw || '') || u.name === 'Vespid Stingwings') return null;

    var shot = !!u.selectedToShoot || (u.shot || []).length > 0;
    var obs = units.filter(function (x) {
      var cap = x.name === 'Pathfinder Team' ? 2 : 1;
      return x.p === u.p && x.id !== u.id && x.status === 'placed' && (x.models || []).length &&
        !x.selectedToShoot && !(x.shot || []).length && !/Kroot/.test(x.kw || '') && x.name !== 'Vespid Stingwings' &&
        (x.obsCount || 0) < cap;
    });
    var en = units.filter(function (x) {
      return x.p !== u.p && x.status === 'placed' && (x.models || []).length;
    });
    var gsel = state.gsel || {};

    if (u.gd) {
      var o = units.find(function (z) { return z.id === u.gd.obs; });
      var tg = units.find(function (z) { return z.id === u.gd.tgt; });
      return html`<div className="step">
        <b>For the Greater Good</b><br/>
        ${u.label} is Guided. Observer: ${o ? o.label : '?'}. Spotted: ${tg && (tg.models || []).length ? tg.label : '(destroyed)'}.<br/>
        <small className="mute">
          +1 to Hit against the Spotted unit, -1 against any other.${o && /Markerlight/.test(o.kw || '') ? ' Cover is ignored (Markerlight Observer).' : ''}${o && o.name === 'Stealth Battlesuits' ? ' Wound rolls of 1 are re-rolled (Forward Observers).' : ''}
        </small>
      </div>`;
    }
    if (shot) return html`<small className="mute">For the Greater Good must be chosen before the unit shoots.</small>`;

    return html`<div className="step">
      <b>For the Greater Good</b> <small className="mute">(optional, before ${u.label} shoots)</small>
      <label>Observer
        <select value=${gsel.o || ''} onChange=${function (e) { if (actions.setGsel) actions.setGsel(Object.assign({}, gsel, { o: e.target.value })); }}>
          <option value="">(choose a friendly unit that has not shot)</option>
          ${obs.map(function (x) {
            return html`<option key=${x.id} value=${x.id}>${x.label}${/Markerlight/.test(x.kw || '') ? ' (Markerlight)' : ''}</option>`;
          })}
        </select>
      </label>
      <label>Spotted target
        <select value=${gsel.t || ''} onChange=${function (e) { if (actions.setGsel) actions.setGsel(Object.assign({}, gsel, { t: e.target.value })); }}>
          <option value="">(choose an enemy unit)</option>
          ${en.map(function (x) { return html`<option key=${x.id} value=${x.id}>${x.label}</option>`; })}
        </select>
      </label>
      <div className="btns">
        <button className="go" disabled=${!gsel.o || !gsel.t}
          onClick=${function () { if (actions.guideUnit) actions.guideUnit(u, gsel.o, gsel.t); }}>
          Guide ${u.label}
        </button>
      </div>
    </div>`;
  }

  function epBtn(u, w, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var units = ctx.units || state.units || [];
    if (!arm[u.p] || arm[u.p].f !== 'tau' || !hasDet(arm[u.p], 'Experimental Prototype Cadre') ||
        !/Vehicle|Battlesuit/.test(u.kw || '') || u.selectedToShoot || (u.shot || []).indexOf(w.n) >= 0) {
      return null;
    }
    var used = units.find(function (x) { return x.p === u.p && x.ep; });
    if (used) {
      return used.id === u.id && used.ep === w.n
        ? html` <small className="ok">[Devastating Wounds] active this phase</small>`
        : null;
    }
    return html` <button onClick=${function () { if (actions.grantPrototypeDW) actions.grantPrototypeDW(u, w); }}>
      Prototype: give [Devastating Wounds] (once per phase)
    </button>`;
  }

  function meleeSteps(u, whyFStr, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var ws = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'm'; });
    var wfmtFn = R.wfmt || function (w) { return w.n; };

    if (whyFStr) {
      return html`<p><small>${whyFStr}${u.fw ? ' (used ' + u.fw.replace(/^(bg|ld)/, '') + ')' : ''}</small></p>`;
    }
    if (!u.pi) {
      if (state.pin && state.pin.uid === u.id) {
        return html`<div className="step">
          <b>Step 1: Pile In</b><br/>
          Each model may move up to 3 Units toward its closest enemy model; a model already in Engagement Range may instead slide up to 1 Unit sideways and stay in Engagement Range. Drag models on the board (dashed circles show the 3 Unit limit) or use Auto.
          <div className="btns">
            <button onClick=${function () { if (actions.autoPile) actions.autoPile(); }}>Auto Pile In</button>
            <button onClick=${function () {
              if (actions.putPile) actions.putPile(state.pin.start);
              if (actions.setBadB) actions.setBadB([]);
              if (actions.setMsg) actions.setMsg('');
            }}>Reset</button>
            <button className="go" onClick=${function () { if (actions.finishPile) actions.finishPile(); }}>Finish Pile In</button>
          </div>
        </div>`;
      }
      return html`<button className="u" onClick=${function () { if (actions.selFight) actions.selFight(u, ''); }}>Start Pile In</button>`;
    }

    var grp = function (o) {
      return ws.filter(function (z) { return R.usable(z) && (z.own || 'bg') === o; });
    };
    var gs = ['bg'].concat(u.ldr ? ['ld'] : []).filter(function (o) { return grp(o).length > 0; });
    var cnt = function (z) {
      return (u.models || []).filter(function (m) {
        return R.armed(u, m) && (!z.own || !!m.ld === (z.own === 'ld')) &&
          (!z.tag || !m.wpn || m.wpn.indexOf(z.tag) >= 0);
      }).length;
    };

    return html`<div>
      <div className="step">
        <b>Step 2: Melee weapons</b> <small className="mute">(each weapon profile rolls for the surviving models that carry it, one after the other)</small>
        ${gs.map(function (o) {
          return html`<div key=${o}>
            <small className="mute">${o === 'ld' ? 'Leader: ' + u.ldr : u.ldr ? 'Bodyguard' : 'Unit'}</small>
            ${grp(o).map(function (z) {
              return html`<div key=${o + z.n}><b>${z.n}</b> <small className="mute">\u00d7${cnt(z)} models, ${wfmtFn(z)}</small></div>`;
            })}
          </div>`;
        })}
      </div>
      ${gs.length ? html`<div className="step">
        <b>Step 3: Pick a target</b> <small className="mute">(or click an engaged enemy directly on the board)</small>
        ${(R.engU ? R.engU(u, ctx) : []).map(function (x) {
          return html`<button key=${x.id} className="u" onClick=${function () {
            if (actions.startMeleeCombat) {
              actions.startMeleeCombat(u, x);
              return;
            }
            if (actions.setMsg) actions.setMsg('');
            var rawW = gs.reduce(function (acc, o) { return acc.concat(grp(o)); }, []);
            var cl = rawW.map(function (w, idx) {
              var addPrec = u.ec && (u.ldr ? w.own === 'ld' && /Character/.test(u.ldk || '') : /Character/.test(u.kw || ''));
              return {
                kind: 'melee',
                uid: u.id,
                w: addPrec ? Object.assign({}, w, { kw: (w.kw || '') + ' PREC' }) : w,
                tid: x.id,
                by: u.p,
                salvoIdx: idx,
                salvoTotal: rawW.length
              };
            });
            var ok = cl.filter(function (c) {
              var atk = R.calcAtk ? R.calcAtk(c, ctx) : null;
              return atk && atk.models && atk.models.length;
            });
            var ch = R.chain(ok.length ? ok : cl);
            if (actions.setQa) actions.setQa(ch[1] || null);
            if (actions.setCb) actions.setCb(ch[0]);
          }}>Fight ${x.label}</button>`;
        })}
      </div>` : null}
    </div>`;
  }

  function combatPanel(kind, params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var ap = getAP(state, ctx);
    var fs = getFightState(state, ctx);
    var sh = kind === 'shoot';
    var plIdx = sh ? ap : fs.fp;
    var mvUnit = units.find(function (x) { return x.id === state.mu; });
    var u = mvUnit && mvUnit.p === plIdx ? mvUnit : null;
    var t = sh ? 'r' : 'm';
    var wfmtFn = R.wfmt || function (w) { return w.n; };

    var list = units.filter(function (x) {
      return x.p === plIdx && x.status === 'placed' &&
        (R.WPof ? R.WPof(x, ctx) : []).some(function (w) { return w.t === t && R.usable(w); });
    });

    var whyF = function (x) {
      if (x.fought) return 'already fought';
      if (units.some(function (z) { return z.cof && !z.fought && z.id !== x.id; })) return 'Counter-Offensive: another unit fights next';
      if (!R.engU(x, ctx).length) return 'not In Combat';
      if (fs.fbq.length && !fs.fbq.some(function (z) { return z.id === x.id; }) && !x.cof) {
        return x.p === ap ? 'The opponent fights back first' : 'Only the units engaged with the last attacker fight back now';
      }
      if (fs.ff && !fst(x, state, ctx) && !x.cof) return 'Fights First: only units with Fights First may fight now';
      return '';
    };
    var why = function (x) {
      if (!sh) return whyF(x);
      if (x.cl && x.kt !== 'con') return 'cleansed objective';
      if (x.plundered && x.kt !== 'con') return 'plundered terrain';
      if (x.selectedToShoot) return '\u2714 shot this phase';
      return R.cant ? R.cant(x, null, ctx) : '';
    };

    var shootPlan = state.shootPlan || {};
    var activeWpn = state.activeWpn || null;

    var renderShootingDeclaration = function () {
      if (!sh || !u) return null;
      if ((u.cl || u.plundered) && u.kt !== 'con') {
        return html`<p className="mute">${u.label} performed an Objective Action this phase and cannot shoot.</p>`;
      }
      if (u.selectedToShoot) {
        return html`<div className="step"><b className="ok">\u2714 ${u.label} has resolved all declared shooting this phase.</b></div>`;
      }
      var uBlk = R.cant ? R.cant(u, null, ctx) : '';
      if (uBlk) return html`<p className="mute">${u.label}: ${uBlk}.</p>`;

      var rWs = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'r'; });
      var wRows = rWs.map(function (w) {
        var blk = (R.cant ? R.cant(u, w, ctx) : '') || ((u.shot || []).indexOf(w.n) >= 0 ? '\u2714 Fired this phase' : '');
        var ts = R.usable(w) && !blk ? cachedShootTargets(u, w, state, ctx) : [];
        return { w: w, blk: blk, ts: ts, fireable: R.usable(w) && !blk && ts.length > 0 };
      });
      var fireableRows = wRows.filter(function (r) { return r.fireable; });

      var targetMap = {};
      var allTargets = [];
      fireableRows.forEach(function (row) {
        row.ts.forEach(function (x) {
          if (!targetMap[x.t.id]) {
            targetMap[x.t.id] = { t: x.t, d: x.d, wpns: [] };
            allTargets.push(targetMap[x.t.id]);
          } else if (x.d < targetMap[x.t.id].d) {
            targetMap[x.t.id].d = x.d;
          }
          targetMap[x.t.id].wpns.push(row.w.n);
        });
      });

      var declaredCount = fireableRows.filter(function (row) {
        var tid = shootPlan[row.w.n];
        return tid && row.ts.some(function (x) { return x.t.id === tid; });
      }).length;
      var unassignedCount = fireableRows.length - declaredCount;

      return html`<div className="step" style=${{ marginTop: '8px' }}>
        <b>Declare Shooting Targets (${u.label})</b><br/>
        <small className="mute">
          11e Simultaneous Declaration (04.01\u201304.02): assign targets for all ranged weapons you wish to fire before rolling any dice. You can also click an enemy unit directly on the board (amber rings).
        </small>

        ${allTargets.length ? html`<div style=${{ marginTop: '6px' }}>
          <small className="sans" style=${{ fontWeight: 700 }}>Quick-Aim All In-Range Weapons:</small>
          ${allTargets.map(function (entry) {
            var allAimedHere = entry.wpns.every(function (wn) { return shootPlan[wn] === entry.t.id; });
            return html`<button key=${'all_' + entry.t.id} className=${'u' + (allAimedHere ? ' act' : '')}
              onClick=${function () {
                if (actions.setShootPlan) {
                  actions.setShootPlan(function (prev) {
                    var next = Object.assign({}, prev || {});
                    if (allAimedHere) {
                      entry.wpns.forEach(function (wn) { delete next[wn]; });
                    } else {
                      entry.wpns.forEach(function (wn) { next[wn] = entry.t.id; });
                    }
                    return next;
                  });
                }
                if (actions.setActiveWpn) actions.setActiveWpn(null);
                if (actions.setMsg) actions.setMsg('');
              }}>
              ${allAimedHere ? '\u2714 ' : ''}All Weapons (${entry.wpns.length}/${fireableRows.length}) \u2192 ${entry.t.label} (${entry.d.toFixed(1)}")
            </button>`;
          })}
        </div>` : null}

        ${wRows.map(function (row) {
          var w = row.w;
          var chosenTid = shootPlan[w.n] || '';
          var isFocused = activeWpn === w.n;
          return html`<div key=${w.n} style=${{ margin: '8px 0', paddingTop: '6px', borderTop: '1px solid rgba(128,128,128,0.25)' }}>
            <div className="row" style=${{ alignItems: 'center' }}>
              <span><b>${w.n}</b> <small className="mute">${wfmtFn(w)}</small>${epBtn(u, w, params)}</span>
              ${fireableRows.length > 1 && row.fireable ? html`<button className=${isFocused ? 'go' : ''}
                style=${{ fontSize: '11px', padding: '1px 6px' }}
                onClick=${function () {
                  if (actions.setActiveWpn) actions.setActiveWpn(isFocused ? null : w.n);
                }}>
                ${isFocused ? 'Click enemy on board\u2026' : 'Aim on board'}
              </button>` : null}
            </div>
            ${!R.usable(w)
              ? html`<small className="bad">Profile incomplete in the project files: cannot be used.</small>`
              : row.blk
                ? html`<small>${row.blk}</small>`
                : row.ts.length
                  ? row.ts.map(function (x) {
                      var picked = chosenTid === x.t.id;
                      return html`<button key=${x.t.id} className=${'u' + (picked ? ' act' : '')}
                        onClick=${function () {
                          if (actions.setShootPlan) {
                            actions.setShootPlan(function (prev) {
                              var next = Object.assign({}, prev || {});
                              if (next[w.n] === x.t.id) delete next[w.n];
                              else next[w.n] = x.t.id;
                              return next;
                            });
                          }
                          if (actions.setActiveWpn) actions.setActiveWpn(null);
                          if (actions.setMsg) actions.setMsg('');
                        }}>
                        ${picked ? '\u2714 Target: ' : 'Target: '}${x.t.label} (${x.d.toFixed(1)} Units)
                      </button>`;
                    })
                  : html`<small className="mute">No valid target in range / Line of Sight.</small>`}
          </div>`;
        })}

        ${fireableRows.length ? html`<div style=${{ marginTop: '8px' }}>
          <div className="btns">
            <button className="go" disabled=${declaredCount === 0}
              onClick=${function () { if (actions.fireDeclaredSalvo) actions.fireDeclaredSalvo(u); }}>
              Roll Declared Attacks (${declaredCount}/${fireableRows.length} weapon${fireableRows.length > 1 ? 's' : ''})
            </button>
            ${declaredCount > 0 ? html`<button onClick=${function () {
              if (actions.setShootPlan) actions.setShootPlan({});
              if (actions.setActiveWpn) actions.setActiveWpn(null);
            }}>Clear Targets</button>` : null}
          </div>
          ${declaredCount > 0 && unassignedCount > 0 ? html`<small className="bad" style=${{ display: 'block', marginTop: '4px' }}>
            Note: ${unassignedCount} eligible weapon${unassignedCount > 1 ? 's have' : ' has'} no target assigned and will not fire if you roll now.
          </small>` : null}
        </div>` : html`<p className="mute" style=${{ marginTop: '6px' }}>No ranged weapon on ${u.label} has a valid target.</p>`}
      </div>`;
    };

    return html`<div>
      <h2>${sh ? 'Shooting' : fs.ff ? 'Fight: Fights First Step' : 'Fight: Normal Combat Step'} ${tag(plIdx)}</h2>
      ${cpQuickPanel(params)}
      <p className="mute">
        ${sh
          ? 'Click one of your units on the board (or below) to select it, declare targets for all ranged weapons you want it to fire (click enemy units on the board or below), then press Roll Declared Attacks.'
          : 'Click an eligible unit on the board (or below) to Pile In, then click an engaged enemy on the board (or below) to fight. Units with Fights First / Charge go first.'}
      </p>
      ${!sh && !fs.fe(0).length && !fs.fe(1).length ? html`<p>No unit can fight. Press Next Phase.</p>` : null}
      ${list.map(function (x) {
        var wStr = why(x);
        return html`<button key=${x.id} className=${'u' + (state.mu === x.id ? ' act' : '') + ucol(x, state, ctx)}
          onClick=${function () {
            if (sh) { if (actions.setMu) actions.setMu(x.id); }
            else { if (actions.selFight) actions.selFight(x, wStr); }
          }} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
          ${x.label} <small>${wStr || 'ready'}</small>
        </button>`;
      })}

      ${sh && u ? cleanseBtn(u, params) : null}
      ${sh && u ? plunderBtn(u, params) : null}
      ${sh && u && u.name === 'Riptide Battlesuit' && !u.novaUsed && !u.selectedToShoot ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.novaAct) actions.novaAct(u); }}>
          Nova Charge (once per battle: Devastating Wounds this turn)
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Lelith Hesperax' || u.ldr === 'Lelith Hesperax') && !u.thrillUsed ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.thrillAct) actions.thrillAct(u); }}>
          Thrilling Spectacle (once per battle: 3++ Invuln, A12 & AP -4)
        </button>
      </div>` : null}
      ${sh && u && u.name === 'Interceptor Squad' && (u.shot || []).length > 0 && !u.gkIntMoved && !(R.eng && R.eng(u, ctx)) ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.gkInterceptMove) actions.gkInterceptMove(u); }}>
          ${hasDet((ctx.arm || state.arm || [])[u.p], 'Immaterial Interdiction')
            ? 'Echojump (D6+1" move, keeps Charge!)'
            : 'Personal Teleporters (6" shoot-and-move, no Charge)'}
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Grand Master' || u.ldr === 'Grand Master') && !u.gkMightUsed ? html`<div className="btns">
        <button className="go" onClick=${function () { if (actions.gkMightAct) actions.gkMightAct(u); }}>
          Might of Titan (once per battle: +3 Attacks &amp; +3 Strength this phase)
        </button>
      </div>` : null}
      ${!sh && u && (u.name === 'Grand Master Voldus' || u.ldr === 'Grand Master Voldus') && u.gkHammerTurn !== getTNo(state, ctx) && (R.engU ? R.engU(u, ctx).length > 0 : false) ? html`<div className="step">
        <b>Hammer Aflame (Grand Master Voldus)</b> <small className="mute">(once per Fight phase: 1D6 \u2192 2\u20133: 1 MW, 4\u20135: D3 MW, 6: D3+3 MW)</small>
        ${(R.engU ? R.engU(u, ctx) : []).map(function (et) {
          return html`<button key=${'hf' + et.id} className="u"
            onClick=${function () { if (actions.gkHammerAct) actions.gkHammerAct(u, et); }}>
            Hammer Aflame \u2192 ${et.label}
          </button>`;
        })}
      </div>` : null}
      ${!sh ? aerO(params) : null}
      ${sh ? reconPanel(params) : null}
      ${sh && u && !u.selectedToShoot ? dgShoot(u, params) : null}
      ${sh && u && !u.selectedToShoot ? ggPanel(u, params) : null}
      ${!sh && u ? meleeSteps(u, whyF(u), params) : null}
      ${renderShootingDeclaration()}
      ${noteEl(state)}
    </div>`;
  }

  /* ---- 5. Charge, Consolidate, Allocation, End of Turn, AI & Deployment Sidebars ---- */

  function chargePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var units = ctx.units || state.units || [];
    var arm = ctx.arm || state.arm || [{ f: '', dets: [] }, { f: '', dets: [] }];
    var ap = getAP(state, ctx);
    var ct = Array.isArray(state.ct) ? state.ct : [];
    var list = units.filter(function (x) { return x.p === ap && x.status === 'placed' && (x.models || []).length; });
    var mvUnit = units.find(function (x) { return x.id === state.mu; });
    var u = mvUnit && mvUnit.p === ap ? mvUnit : null;
    var uTargets = u && !R.cantCh(u, ctx) ? cachedChTargets(u, state, ctx) : [];

    return html`<div>
      <h2>Charge Phase ${tag(ap)}</h2>
      ${cpQuickPanel(params)}
      <p className="mute">Click one of your units on the board (or below), then click enemy units within 12" on the board (amber rings) or check them below, and press Declare charge.</p>
      ${list.map(function (x) {
        var blk = R.cantCh(x, ctx);
        var tgts = blk ? [] : cachedChTargets(x, state, ctx);
        return html`<button key=${x.id} className=${'u' + (state.mu === x.id ? ' act' : '') + ucol(x, state, ctx)}
          onClick=${function () { if (actions.setMu) actions.setMu(x.id); }}
          ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
          ${x.label} <small>${x.chg ? 'charged' : blk || (tgts.length ? 'can charge' : 'no target within 12')}</small>
        </button>`;
      })}

      ${u && !R.cantCh(u, ctx) ? html`<div>
        <h3>Declare targets (within 12 Units; the roll must reach the furthest one)</h3>
        ${uTargets.map(function (x) {
          return html`<label key=${x.t.id}>
            <input type="checkbox" checked=${ct.indexOf(x.t.id) >= 0}
              onChange=${function () {
                if (actions.setCt) {
                  actions.setCt(function (c) {
                    return c.indexOf(x.t.id) >= 0
                      ? c.filter(function (i) { return i !== x.t.id; })
                      : c.concat([x.t.id]);
                  });
                }
              }}/> ${x.t.label} <small className="mute">${x.d.toFixed(1)} Units</small>
          </label>`;
        })}
        <button className="go" disabled=${!uTargets.some(function (x) { return ct.indexOf(x.t.id) >= 0; })}
          onClick=${function () {
            var sel = uTargets.filter(function (x) { return ct.indexOf(x.t.id) >= 0; });
            var fu = sel.reduce(function (a, b) { return (b.d - b.e) > (a.d - a.e) ? b : a; });
            if (actions.setMsg) actions.setMsg('');
            if (actions.setCg) {
              actions.setCg({
                uid: u.id,
                tids: sel.map(function (x) { return x.t.id; }),
                d: fu.d,
                e: fu.e,
                wp: fu.wp
              });
            }
            if (actions.setCt) actions.setCt([]);
          }}>Declare charge</button>
      </div>` : null}
      ${noteEl(state)}
    </div>`;
  }

  function conPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var u = units.find(function (x) { return x.id === state.cn; });
    if (!u || !(u.models || []).length) {
      return html`<div>
        <p>No models left to consolidate.</p>
        <button className="go" onClick=${function () { if (actions.setCn) actions.setCn(null); }}>Continue</button>
      </div>`;
    }
    var on = !!(state.pin && state.pin.uid === u.id && state.pin.con);

    return html`<div>
      <h2>Fight: Step 4: Consolidate ${tag(u.p)}</h2>
      <p className="mute">${u.label}: each model may move up to 3 Units and must end closer to its closest enemy model (or, if no enemy is within 3 Units, closer to the closest Objective Marker). Coherency is checked. Dashed circles show the 3 Unit limit.</p>
      <div className="btns">
        ${on
          ? html`<span>
              <button onClick=${function () {
                if (actions.putPile) actions.putPile(state.pin.start);
                if (actions.setBadB) actions.setBadB([]);
                if (actions.setMsg) actions.setMsg('');
              }}>Reset</button>
              <button className="go" onClick=${function () { if (actions.finishCon) actions.finishCon(); }}>Finish Consolidate</button>
            </span>`
          : html`<button className="go" onClick=${function () { if (actions.beginCon) actions.beginCon(u); }}>Start Consolidate</button>`}
        <button onClick=${function () { if (actions.autoCon) actions.autoCon(); }}>Auto Consolidate</button>
        <button onClick=${function () { if (actions.skipCon) actions.skipCon(); }}>Skip</button>
      </div>
      ${noteEl(state)}
    </div>`;
  }

  function allocPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var units = ctx.units || state.units || [];
    var al = state.al;
    if (!al) return null;
    var t = units.find(function (x) { return x.id === al.uid; });
    if (!t) return null;

    if (state.ai && t.p === 1) {
      return html`<div>
        <h2>${tag(1)}: allocating casualties</h2>
        <div className="badge b1">PLAYER B (AI) ALLOCATING</div>
        <p>The AI assigns damage to its lowest-wound Bodyguard models first and Characters last, under the same allocation rules you follow.</p>
        <p className="mute">${t.models.length} model${t.models.length > 1 ? 's' : ''} remaining.</p>
      </div>`;
    }

    var it0 = al.q[0];
    var d0 = typeof it0 === 'object' && it0 ? it0.dmg : +it0;
    var isMW = !!(typeof it0 === 'object' && it0 && it0.isMW);
    var cap1 = !!(typeof it0 === 'object' && it0 && it0.cap1);

    return html`<div>
      <h2>${tag(t.p)}: remove casualties</h2>
      <p>
        ${al.mk ? 'The first failed save destroys Makari: click Makari. ' : ''}
        ${!al.pr && t.models.some(function (x) { return x.ld; }) && t.models.some(function (x) { return !x.ld; })
          ? 'Bodyguard models must be removed before the attached leader. ' : ''}
        Click a model of ${t.label} to take <b>${d0} ${isMW ? (cap1 ? 'Devastating Mortal' : 'Mortal') : ''} damage</b>${cap1 ? ' (1-model cap, 24.10)' : ''} (${al.q.length} left to allocate). A model is destroyed when its wounds reach 0.
      </p>
      <p className="mute">${t.models.length} model${t.models.length > 1 ? 's' : ''} remaining.</p>
      ${t.name === 'Rogal Dorn Battle Tank' && !t.abl && al.q.length && !isMW
        ? html`<button className="go" onClick=${function () { if (actions.ablate) actions.ablate(); }}>
            Ablative Plating (once per game): reduce this attack\u2019s ${d0} damage to 0
          </button>`
        : null}
      ${noteEl(state)}
    </div>`;
  }

  function endPanel2(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var R = WH.rules || {};
    var M = WH.mapsAPI || {};
    var ap = getAP(state, ctx);
    var opp = 1 - ap;
    var ai = !!state.ai;
    var curT = getTNo(state, ctx);
    var bt = getBT(state, ctx);
    var units = ctx.units || state.units || [];
    var dk = state.dk || [{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }];
    var pDeck = dk[ap] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var oppDeck = dk[opp] || { mode: 'tactical', deck: [], hand: [], disc: [] };
    var h = pDeck.hand || [];
    var oppH = oppDeck.hand || [];
    var isFixed = pDeck.mode === 'fixed';
    var cp = ctx.cp || state.cp || [0, 0];
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var rows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: ap, turnOwner: ap, vp: vp })) : [];
    var oppRows = R.secRows ? R.secRows(Object.assign({}, ctx, { secPlayer: opp, turnOwner: ap, vp: vp })) : [];
    var canGainDiscardCp = !isFixed && pDeck.discardCpRound !== curT;
    var roundScored = (pDeck.scoredByRound && pDeck.scoredByRound[bt.round]) || 0;

    // Burden of Trust guard reassignment UI if active
    var hasBurden = h.indexOf('burden_of_trust') >= 0;
    var terrain = normTerrain(ctx);
    var cc = ctrlOf(state, ctx, actions);

    return html`<div>
      <h2>End of Turn ${tag(ap)}: Secondary Missions</h2>
      ${cpQuickPanel(params)}
      <p className="mute">
        ${isFixed
          ? 'Fixed Missions remain active all battle (max 20 VP per card, 15 VP/round, 45 VP total).'
          : 'Score any active Secondary whose condition is met, or discard 1+ unscored Tactical cards at the end of your turn to gain +1 CP (once per turn). Round Secondary VP: ' + roundScored + '/15 \u00b7 Total: ' + vp[ap][1] + '/45 \u00b7 Deck: ' + (pDeck.deck || []).length + ', Discard: ' + (pDeck.disc || []).length + '.'}
      </p>
      ${h.length
        ? h.map(function (k) {
            var r = rows.find(function (z) { return z.k === k; });
            if (!r) return null;
            return html`<div key=${k} className="step">
              <b>${r.n}</b> <small className="mute">(${r.v}${r.whenLabel ? ' \u00b7 ' + r.whenLabel : ''})</small><br/>
              <small className=${r.vp ? 'ok' : 'mute'}>${r.d}${r.vp ? ' Worth +' + r.vp + ' VP.' : ''}</small>
              <div className="btns">
                <button className="go" disabled=${!r.vp} onClick=${function () { if (actions.scoreCard) actions.scoreCard(k, r.vp, ap); }}>
                  Score${r.vp ? ' (+' + r.vp + ' VP)' : ''}
                </button>
                ${!isFixed ? html`<button onClick=${function () { if (actions.discardCard) actions.discardCard(k, ap); }}>
                  ${canGainDiscardCp ? 'Discard (+1 CP)' : 'Discard'}
                </button>` : null}
              </div>
            </div>`;
          })
        : html`<p>No active cards.</p>`}

      ${hasBurden ? (function () {
        var controlledIdxs = (terrain.obj || []).map(function (_, i) { return i; }).filter(function (i) {
          return cc[i] && cc[i].h === ap;
        });
        if (!controlledIdxs.length) return null;
        var guards = pDeck.burdenGuards || {};
        return html`<div className="step">
          <b>Burden of Trust: Guarded Objectives</b><br/>
          <small className="mute">Nominate 1 unit in range of each controlled objective to guard it until the end of your opponent\u2019s turn (2 VP each, max 5 VP).</small>
          ${controlledIdxs.map(function (oIdx) {
            var o = terrain.obj[oIdx];
            var eligGuards = units.filter(function (u) {
              return u.p === ap && u.status === 'placed' && !u.bs && (u.models || []).some(function (m) {
                return m.placed !== false && M.objIn && M.objIn(m, o, terrain);
              });
            });
            return html`<label key=${'bg_' + oIdx} style=${{ marginTop: '4px' }}>
              Objective ${oIdx + 1} guard:
              <select value=${guards[oIdx] || ''} onChange=${function (e) {
                if (actions.setBurdenGuard) actions.setBurdenGuard(ap, oIdx, e.target.value);
              }}>
                <option value="">(none)</option>
                ${eligGuards.map(function (gu) {
                  return html`<option key=${gu.id} value=${gu.id}>${gu.label}</option>`;
                })}
              </select>
            </label>`;
          })}
        </div>`;
      })() : null}

      ${!(ai && opp === 1) && oppH.length ? html`<div style=${{ marginTop: '10px' }}>
        <h3>${tag(opp)} Opponent-Turn Secondaries</h3>
        <small className="mute">Cards that score at the end of either turn or at the end of ${tag(ap)}\u2019s turn:</small>
        ${oppH.map(function (k) {
          var rOpp = oppRows.find(function (z) { return z.k === k; });
          if (!rOpp) return null;
          return html`<div key=${'opp_' + k} className="step">
            <b>${rOpp.n}</b> <small className="mute">(${rOpp.whenLabel || rOpp.v})</small><br/>
            <small className=${rOpp.vp ? 'ok' : 'mute'}>${rOpp.d}${rOpp.vp ? ' Worth +' + rOpp.vp + ' VP.' : ''}</small>
            ${rOpp.vp > 0 ? html`<div className="btns">
              <button className="go" onClick=${function () { if (actions.scoreCard) actions.scoreCard(k, rOpp.vp, opp); }}>
                Score ${pl(opp)} (+${rOpp.vp} VP)
              </button>
            </div>` : null}
          </div>`;
        })}
      </div>` : null}

      <p className="sans">Total VP: A ${tot(0)}, B ${tot(1)}. CP: A ${cp[0]}, B ${cp[1]}</p>
      ${noteEl(state)}
    </div>`;
  }

  function aiPanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx, actions = p.actions;
    var dep = state.step !== 'battle';
    var ph = dep ? 'Deployment' : getPhase(state, ctx);
    var AIDESC = (WH.ai && WH.ai.AIDESC) || DEFAULT_AIDESC;
    var profile = WH.ai && WH.ai.getActiveProfile ? WH.ai.getActiveProfile(ctx, 1) : null;

    return html`<div>
      <h2>${pn(1, true)}</h2>
      <div className="badge b1">${ph.toUpperCase()}: AI TURN</div>
      ${profile && profile.label ? html`<p className="mute sans" style=${{ fontSize: 12, margin: '4px 0' }}>Playstyle: <b>${profile.label}</b></p>` : null}
      <p className="mute">${AIDESC[ph] || ''}</p>
      <p>The AI runs each step automatically. Read each summary on this panel, then press Confirm & Continue (or roll your own saves when attacked). Run Next AI Action is only a fallback.</p>
      <div className="btns">
        <button className="go" onClick=${function () { if (actions.aiStep) actions.aiStep(); }}>Run Next AI Action</button>
      </div>
      ${!dep && (ph === 'Movement' || ph === 'Charge')
        ? html`<p className="mute">You may still use Fire Overwatch (Stratagems list) against the unit that just moved or charged before you run the next action.</p>`
        : null}
      ${noteEl(state)}
    </div>`;
  }

  function battlePanel(params) {
    var p = unpack(params);
    var state = p.state, ctx = p.ctx;
    var vp = state.vp || [[0, 0], [0, 0]];
    var tot = function (idx) { return vp[idx][0] + vp[idx][1]; };
    var wl = state.wl || [];
    var phase = getPhase(state, ctx);

    if (state.over) {
      return html`<div>
        <h2>Game over</h2>
        ${wl.length
          ? html`<p>
              ${wl.length === 2
                ? 'Both armies have no models left: the game is a draw.'
                : 'Player ' + (wl[0] ? 'B' : 'A') + ' has no models left, so Player ' + (wl[0] ? 'A' : 'B') + ' wins.'}
              (VP: A ${tot(0)}, B ${tot(1)}.)
            </p>`
          : html`<p>
              ${tot(0) > tot(1) ? 'Player A wins' : tot(1) > tot(0) ? 'Player B wins' : 'The game is a draw'}:
              ${tot(0)} VP to ${tot(1)} VP (Battle Round 5 has ended).
            </p>`}
      </div>`;
    }
    if (state.al) return allocPanel(params);
    if (state.aiTurn) return aiPanel(params);
    if (state.cn) return conPanel(params);
    if (phase === 'Shooting') return combatPanel('shoot', params);
    if (phase === 'Fight') return combatPanel('melee', params);
    if (phase === 'Command') return cmdPanel(params);
    if (phase === 'End of Turn') return endPanel2(params);
    if (phase === 'Charge') return chargePanel(params);
    if (phase === 'Movement') return movePanel(params);
    return html`<div><h2>${phase} Phase</h2><p className="mute">Press Next Phase to continue.</p>${noteEl(state)}</div>`;
  }

  /* ---- Deployment Left/Right Sidebar Helpers ---- */

  function resPts(p, units) {
    return (units || [])
      .filter(function (u) {
        return u.p === p && (u.status === 'reserves' ||
          (u.status === 'embarked' && units.some(function (t) { return t.id === u.inT && t.status === 'reserves'; })));
      })
      .reduce(function (s, u) { return s + u.cost; }, 0);
  }

  function unitList(p, params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var units = ctx.units || state.units || [];
    var cfg = ctx.cfg || state.cfg || { points: 1000 };
    var turn = state.turn;
    var active = state.active;
    var ai = !!state.ai;

    return html`<div key=${p}>
      <h3>${tag(p)} units ${turn === p ? html`<span className="ok">\u2013 placing</span>` : ''}</h3>
      ${units.filter(function (x) { return x.p === p; }).map(function (x) {
        var pc = (x.models || []).filter(function (m) { return m.placed; }).length;
        return html`<div key=${x.id} ...${hvProps(actions, { t: 'unit', id: x.id }, 1)}>
          <button className=${'u' + (active === x.id ? ' act' : '')}
            disabled=${turn !== p || x.status !== 'pending' || (ai && p === 1)}
            onClick=${function () { if (actions.pick) actions.pick(x); }}>
            ${x.status === 'placed' ? '\u2714 ' : x.status === 'reserves' ? '\u25cc ' : ''}${x.label}
            <small> ${x.status === 'pending' ? pc + '/' + x.n + ' models' : x.status}</small>
          </button>
        </div>`;
      })}
      <small className="mute">Strategic Reserves: ${resPts(p, units)} / ${cfg.points * 0.50} pts (50% max, 20.01)</small>
    </div>`;
  }

  function embarkOpts(au, params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var CAP = (WH.data && WH.data.CAP) || {};
    var units = ctx.units || state.units || [];
    if (!au || !/Infantry/.test(au.kw || '') || /Mounted/.test(au.kw || '')) return null;

    var ts = units.filter(function (t) {
      return t.p === au.p && /Transport/.test(t.kw || '') && (t.status === 'placed' || t.status === 'pending') &&
        canUnitEmbark(au, t, ctx);
    });
    if (!ts.length) return null;

    return html`<div>
      <h3>Embark</h3>
      ${ts.map(function (t) {
        var used = units
          .filter(function (c) { return c.inT === t.id && c.status === 'embarked'; })
          .reduce(function (s, c) { return s + (c.models || []).length; }, 0);
        var cap = CAP[t.name] || 0;
        var full = used + au.models.length > cap;
        return html`<button key=${t.id} className="u" disabled=${full}
          onClick=${function () { if (actions.embarkDeploy) actions.embarkDeploy(au, t); }}>
          Deploy Embarked in ${t.label}${full ? ' (full)' : ''} <small>${used}/${cap} models</small>
        </button>`;
      })}
    </div>`;
  }

  function deploySidebar(params) {
    var u = unpack(params);
    var state = u.state, ctx = u.ctx, actions = u.actions;
    var G = WH.geometry || {};
    var isRect = G.isR || function () { return false; };
    var units = ctx.units || state.units || [];
    var all = getAllModels(ctx, units);
    var turn = state.turn;
    var ai = !!state.ai;

    if (turn === 1 && ai) return aiPanel(params);
    if (turn === null) {
      return html`<div>
        <h2>Deployment complete</h2>
        <p>All units are deployed or in Reserves.</p>
        <div className="btns">
          <button className="go" onClick=${function () { if (actions.beginBattle) actions.beginBattle(); }}>Begin the battle</button>
          <button onClick=${function () { global.location.reload(); }}>Start over</button>
        </div>
      </div>`;
    }

    var au = units.find(function (x) { return x.id === state.active; }) || null;
    var placed = au ? (au.models || []).filter(function (m) { return m.placed; }) : [];
    var full = !!(au && placed.length === au.n);
    var cr = full && G.coh ? G.coh(placed) : null;

    var selM = all.find(function (m) { return m.id === state.sel; }) || null;
    var selU = selM ? units.find(function (x) { return (x.models || []).some(function (m) { return m.id === state.sel; }); }) : null;
    var canEdit = !!(selU && au && selU.id === au.id);

    return html`<div>
      <h2>${au ? au.label : 'Pick a unit'}</h2>
      ${au
        ? html`<div>
            <p className="mute">${au.kw}<br/>${au.stats}</p>
            <p>${placed.length}/${au.n} models placed.</p>
            ${cr
              ? (cr.ok
                  ? html`<p className="ok">Coherent. Ready to confirm.</p>`
                  : html`<p className="bad">${cr.msg.map(function (m, i) { return html`<span key=${i}>${m}<br/></span>`; })}Select a red model and click the map to move it.</p>`)
              : null}
            <div className="btns">
              ${isRect(au.models[0]) ? html`<button onClick=${function () { if (actions.rotDep) actions.rotDep(); }}>
                Rotate 90\u00b0 (facing ${au.models[0].a || 0}\u00b0)
              </button>` : null}
              <button className="go" onClick=${function () { if (actions.auto) actions.auto(); }}>Deploy Full Unit</button>
              <button disabled=${!(full && cr && cr.ok)}
                onClick=${function () { if (actions.finish) actions.finish(au, 'placed', 'deployed manually'); }}>
                Confirm unit
              </button>
              <button disabled=${!placed.length} onClick=${function () {
                if (actions.resetDeployUnit) actions.resetDeployUnit(au);
              }}>Reset unit</button>
              <button onClick=${function () { if (actions.reserves) actions.reserves(); }}>Hold in Reserves</button>
            </div>
            ${embarkOpts(au, params)}
          </div>`
        : html`<p>Choose one of your units in the left list, then click inside your zone to place models one at a time, or use Deploy Full Unit.</p>`}

      ${noteEl(state)}

      <h3>Selected model</h3>
      ${selM && selU
        ? html`<div>
            <p>
              <b>${selM.n}</b><br/>
              ${selU.label}, Player ${selU.p ? 'B' : 'A'}<br/>
              Center: X ${selM.x}, Y ${selM.y}<br/>
              <span className="mute">${selU.stats}</span>
            </p>
            ${canEdit ? html`<div>
              <p className="mute">Click the map to move it.</p>
              <button onClick=${function () { if (actions.pickupModel) actions.pickupModel(au.id, state.sel); }}>Pick up model</button>
            </div>` : null}
          </div>`
        : html`<p className="mute">Click any token to inspect it.</p>`}
    </div>`;
  }

  WH.ui.panels = {
    topScoreBar: topScoreBar,
    cpQuickPanel: cpQuickPanel,
    trackerPanel: trackerPanel,
    stratPanel: stratPanel,
    stratPanel0: stratPanel0,
    gkGatePanel: gkGatePanel,
    stratHeal: stratHeal,
    drPanel: drPanel,
    pounceO: pounceO,
    cmdPanel: cmdPanel,
    armyPanel: armyPanel,
    ktPanel: ktPanel,
    dgPanel: dgPanel,
    dgTally: dgTally,
    healCmd: healCmd,
    movePanel: movePanel,
    jumpPanel: jumpPanel,
    resPanel: resPanel,
    transPanel: transPanel,
    disPanel: disPanel,
    dgMove: dgMove,
    healMove: healMove,
    combatPanel: combatPanel,
    meleeSteps: meleeSteps,
    cleanseBtn: cleanseBtn,
    plunderBtn: plunderBtn,
    reconPanel: reconPanel,
    dgShoot: dgShoot,
    ggPanel: ggPanel,
    epBtn: epBtn,
    aerO: aerO,
    chargePanel: chargePanel,
    conPanel: conPanel,
    allocPanel: allocPanel,
    endPanel2: endPanel2,
    aiPanel: aiPanel,
    battlePanel: battlePanel,
    deploySidebar: deploySidebar,
    unitList: unitList,
    embarkOpts: embarkOpts
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
