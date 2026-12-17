// js/ui/app.js
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var React = global.React;
  var ReactDOM = global.ReactDOM;
  var useState = React.useState;
  var useRef = React.useRef;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var html = global.htm.bind(React.createElement);

  function firstAiProfile(fid) {
    var bucket = (WH.aiProfiles && WH.aiProfiles[fid]) || {};
    var keys = Object.keys(bucket).filter(function (k) { return k !== 'default'; });
    if (keys.length) return keys[0];
    return bucket.default ? 'default' : '';
  }

  function defaultFactionPair() {
    var F = WH.factions || {};
    var ids = Object.keys(F);
    var f0 = F.orcs ? 'orcs' : (ids[0] || '');
    var f1 = F.ig ? 'ig' : (ids[1] || f0);
    return [f0, f1];
  }

  function App() {
    var G = WH.geometry || {};
    var M = WH.mapsAPI || {};
    var R = WH.rules || {};
    var AI = WH.ai || {};
    var D = WH.data || {};
    var F = WH.factions || {};
    var WP = WH.weapons || {};
    var UI = WH.ui || {};

    var initFactions = defaultFactionPair();
    var PH = R.PHASES || ['Command', 'Movement', 'Shooting', 'Charge', 'Fight', 'End of Turn'];

    var _step = useState('setup'), step = _step[0], setStep = _step[1];
    var _cfg = useState({ points: 1000, dp: 2, map: 'dow', layout: 'A' }), cfg = _cfg[0], setCfg = _cfg[1];
    var _terrain = useState({ obj: [], ruin: [], crater: [], wall: [] }), terrain = _terrain[0], setTerrain = _terrain[1];
    var _arm = useState([
      { f: initFactions[0], squads: [], dets: [] },
      { f: initFactions[1], squads: [], dets: [], aiProfile: firstAiProfile(initFactions[1]) }
    ]), arm = _arm[0], setArm = _arm[1];
    var _aiProfile = useState(firstAiProfile(initFactions[1])), aiProfile = _aiProfile[0], setAiProfile = _aiProfile[1];
    var sqn = useRef(0);
    var _gsel = useState({}), gsel = _gsel[0], setGsel = _gsel[1];
    var _roll = useState({ r: null, win: null, defender: null, note: '' }), roll = _roll[0], setRoll = _roll[1];
    var _firstRoll = useState({ r: null, win: null, note: '' }), firstRoll = _firstRoll[0], setFirstRoll = _firstRoll[1];
    var skipDepRef = useRef(null);
    var _units = useState([]), units = _units[0], setUnits = _units[1];
    var _turn = useState(0), turn = _turn[0], setTurn = _turn[1];
    var _active = useState(null), active = _active[0], setActive = _active[1];
    var _sel = useState(null), sel = _sel[0], setSel = _sel[1];
    var _hov = useState(null), hov = _hov[0], setHov = _hov[1];
    var _log = useState([]), log = _log[0], setLog = _log[1];
    var _msg = useState(''), msg = _msg[0], setMsg = _msg[1];

    var svg = useRef(null);
    var dr = useRef(null);
    var cardRef = useRef(null);
    var cursorRef = useRef(null);
    var rafMoveRef = useRef(null);
    var hvTimerRef = useRef(null);
    var hvKeyRef = useRef(null);
    var hvCacheRef = useRef({});
    var hvCacheSigRef = useRef('');
    var cgAutoTimerRef = useRef(null);
    var unitsRef = useRef(null);
    var cgRef = useRef(null);
    var mskip = useRef(false);
    var mdr = useRef(null);

    var _bt = useState({ round: 1, idx: 0, ph: 0 }), bt = _bt[0], setBt = _bt[1];
    var _fbk = useState([]), fbk = _fbk[0], setFbk = _fbk[1];
    var _cp = useState([0, 0]), cp = _cp[0], setCp = _cp[1];
    var _pain = useState([0, 0]), pain = _pain[0], setPain = _pain[1];
    var _mu = useState(null), mu = _mu[0], setMu = _mu[1];
    var _ms = useState([]), ms = _ms[0], setMs = _ms[1];
    var _pv = useState(null), pv = _pv[0], setPv = _pv[1];
    var _badB = useState([]), badB = _badB[0], setBadB = _badB[1];
    var _cb = useState(null), cb = _cb[0], setCb = _cb[1];
    var _al = useState(null), al = _al[0], setAl = _al[1];
    var _lf = useState(null), lf = _lf[0], setLf = _lf[1];
    var _ex = useState(null), ex = _ex[0], setEx = _ex[1];
    var _rs = useState(null), rs = _rs[0], setRs = _rs[1];
    var _ob = useState(null), ob = _ob[0], setOb = _ob[1];
    var _vp = useState([[0, 0], [0, 0]]), vp = _vp[0], setVp = _vp[1];
    var _sc = useState(null), sc = _sc[0], setSc = _sc[1];
    var _ev = useState([]), ev = _ev[0], setEv = _ev[1];
    var _cg = useState(null), cg = _cg[0], setCg = _cg[1];
    var _ov = useState(null), ov = _ov[0], setOv = _ov[1];
    var _vo = useState({}), vo = _vo[0], setVo = _vo[1];
    var _dk = useState([{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }]), dk = _dk[0], setDk = _dk[1];
    var _pin = useState(null), pin = _pin[0], setPin = _pin[1];
    var _ai = useState(true), ai = _ai[0], setAi = _ai[1];
    var _lq = useState({}), lq = _lq[0], setLq = _lq[1];
    var _rq = useState({}), rq = _rq[0], setRq = _rq[1];
    var _formationsLocked = useState(false), formationsLocked = _formationsLocked[0], setFormationsLocked = _formationsLocked[1];
    var _fx = useState(null), fx = _fx[0], setFx = _fx[1];
    var _fxF = useState([1, 2, 3]), fxF = _fxF[0], setFxF = _fxF[1];
    var _ruler = useState(false), ruler = _ruler[0], setRuler = _ruler[1];
    var _rm = useState(null), rm = _rm[0], setRm = _rm[1];
    var _aiRep = useState(null), aiRep = _aiRep[0], setAiRep = _aiRep[1];
    var _aiTrails = useState([]), aiTrails = _aiTrails[0], setAiTrails = _aiTrails[1];
    var _aiGo = useState(0), aiGo = _aiGo[0], setAiGo = _aiGo[1];
    var _mb = useState({ obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], tool: 'obj' }), mb = _mb[0], setMb = _mb[1];
    var _qa = useState(null), qa = _qa[0], setQa = _qa[1];
    var _su = useState({}), su = _su[0], setSu = _su[1];
    var _cn = useState(null), cn = _cn[0], setCn = _cn[1];
    var _ct = useState([]), ct = _ct[0], setCt = _ct[1];
    var _stk = useState([]), stk = _stk[0], setStk = _stk[1];
    var _hc = useState(null), hc = _hc[0], setHc = _hc[1];
    var _dis = useState(null), dis = _dis[0], setDis = _dis[1];
    var _hoverOn = useState(function () {
      try { return global.localStorage.getItem('tmsHover') !== 'off'; } catch (_) { return true; }
    }), hoverOn = _hoverOn[0], setHoverOn = _hoverOn[1];
    var _showHelp = useState(false), showHelp = _showHelp[0], setShowHelp = _showHelp[1];
    var _showShortcuts = useState(false), showShortcuts = _showShortcuts[0], setShowShortcuts = _showShortcuts[1];
    var _showDiceStats = useState(false), showDiceStats = _showDiceStats[0], setShowDiceStats = _showDiceStats[1];
    var _showFirstRollModal = useState(false), showFirstRollModal = _showFirstRollModal[0], setShowFirstRollModal = _showFirstRollModal[1];
    var _stkPop = useState(null), stkPop = _stkPop[0], setStkPop = _stkPop[1];
    var _testRep = useState(null), testRep = _testRep[0], setTestRep = _testRep[1];
    var _useLH = useState(true), useLH = _useLH[0], setUseLH = _useLH[1];
    var _gkGate = useState({ tNo: -1, count: 0, prescientTNo: -1 }), gkGate = _gkGate[0], setGkGate = _gkGate[1];
    var _skipConfirm = useState(null), skipConfirm = _skipConfirm[0], setSkipConfirm = _skipConfirm[1];
    var _hiPrompt = useState(null), hiPrompt = _hiPrompt[0], setHiPrompt = _hiPrompt[1];
    var _shootPlan = useState({}), shootPlan = _shootPlan[0], setShootPlan = _shootPlan[1];
    var _activeWpn = useState(null), activeWpn = _activeWpn[0], setActiveWpn = _activeWpn[1];
    var _shadowUsed = useState([false, false]), shadowUsed = _shadowUsed[0], setShadowUsed = _shadowUsed[1];
    var _sporeSeed = useState(null), sporeSeed = _sporeSeed[0], setSporeSeed = _sporeSeed[1];
    var _cam = useState({ zoom: 1, vx: 0, vy: 0 }), cam = _cam[0], setCam = _cam[1];
    var _isPanning = useState(false), isPanning = _isPanning[0], setIsPanning = _isPanning[1];
    var _openPop = useState(null), openPop = _openPop[0], setOpenPop = _openPop[1];
    var _lastAiRep = useState(null), lastAiRep = _lastAiRep[0], setLastAiRep = _lastAiRep[1];
    var _secQueue = useState([]), secQueue = _secQueue[0], setSecQueue = _secQueue[1];
    var _pendingEndPhase = useState(null), pendingEndPhase = _pendingEndPhase[0], setPendingEndPhase = _pendingEndPhase[1];
    var _panMode = useState(false), panMode = _panMode[0], setPanMode = _panMode[1];
    var _spaceHeld = useState(false), spaceHeld = _spaceHeld[0], setSpaceHeld = _spaceHeld[1];
    var spaceHeldRef = useRef(false);
    var kbHandlerRef = useRef(null);
    var sporeSeq = useRef(0);
    var terrainRef = useRef(null);
    var camRef = useRef({ zoom: 1, vx: 0, vy: 0 });
    var boardRef = useRef({ W: 44, H: 44 });
    var cpRef = useRef([0, 0]);
    var suRef = useRef({});
    var dkRef = useRef([{ deck: [], hand: [], disc: [] }, { deck: [], hand: [], disc: [] }]);
    var vpRef = useRef([[0, 0], [0, 0]]);
    var burdenConfirmedTurnRef = useRef([-1, -1]);
    var oppScoreCheckedRef = useRef(-1);
    var hiPromptPassedRef = useRef('');
    var aiCbCheckedRef = useRef('');

    /* ---- Derived State (Zero Globals) ---- */

    unitsRef.current = units;
    cgRef.current = cg;
    terrainRef.current = terrain;
    camRef.current = cam;
    cpRef.current = cp;
    suRef.current = su;
    dkRef.current = dk;
    vpRef.current = vp;

    var syncSetDk = function (arg) {
      var next = typeof arg === 'function' ? arg(dkRef.current || dk) : arg;
      dkRef.current = next;
      setDk(next);
      return next;
    };
    var syncSetVp = function (arg) {
      var next = typeof arg === 'function' ? arg(vpRef.current || vp) : arg;
      vpRef.current = next;
      setVp(next);
      return next;
    };

    var board = M.boardForPoints ? M.boardForPoints(cfg.points) : { W: 44, H: 44, dp: 2 };
    boardRef.current = board;

    var clampCam = function (zVal, vxVal, vyVal, bArg) {
      var b0 = bArg || boardRef.current || { W: 44, H: 44 };
      var z = Math.max(1, Math.min(4, zVal || 1));
      if (z <= 1.01) return { zoom: 1, vx: 0, vy: 0 };
      var vw0 = b0.W / z;
      var vh0 = b0.H / z;
      return {
        zoom: z,
        vx: Math.max(0, Math.min(b0.W - vw0, vxVal || 0)),
        vy: Math.max(0, Math.min(b0.H - vh0, vyVal || 0))
      };
    };

    var resetCam = function () {
      var z0 = { zoom: 1, vx: 0, vy: 0 };
      camRef.current = z0;
      setCam(z0);
      setPanMode(false);
    };

    var panBoardByPixels = function (dxPx, dyPx) {
      var cur = camRef.current || { zoom: 1, vx: 0, vy: 0 };
      if ((cur.zoom || 1) <= 1.01 || !svg.current) return;
      var ctm = svg.current.getScreenCTM();
      var sx = ctm && ctm.a ? (1 / ctm.a) : 0.05;
      var sy = ctm && ctm.d ? (1 / ctm.d) : 0.05;
      var nextC = clampCam(cur.zoom, cur.vx + dxPx * sx, cur.vy + dyPx * sy);
      camRef.current = nextC;
      setCam(nextC);
    };

    var zoomBoardAt = function (factor, clientX, clientY) {
      var b0 = boardRef.current || { W: 44, H: 44 };
      var cur = camRef.current || { zoom: 1, vx: 0, vy: 0 };
      var curZ = Math.max(1, cur.zoom || 1);
      var newZ = Math.max(1, Math.min(4, curZ * factor));
      if (Math.abs(newZ - curZ) < 1e-4 && (newZ > 1.01 || curZ <= 1.01)) return;
      if (newZ <= 1.01) {
        resetCam();
        return;
      }
      var curVW = b0.W / curZ;
      var curVH = b0.H / curZ;
      var newVW = b0.W / newZ;
      var newVH = b0.H / newZ;
      var ax = cur.vx + curVW / 2;
      var ay = cur.vy + curVH / 2;
      if (clientX != null && clientY != null && svg.current && typeof svg.current.createSVGPoint === 'function') {
        try {
          var ctm = svg.current.getScreenCTM();
          if (ctm) {
            var q = svg.current.createSVGPoint();
            q.x = clientX;
            q.y = clientY;
            var ptSvg = q.matrixTransform(ctm.inverse());
            ax = ptSvg.x;
            ay = ptSvg.y;
          }
        } catch (_) {}
      }
      var fracX = curVW > 0 ? (ax - cur.vx) / curVW : 0.5;
      var fracY = curVH > 0 ? (ay - cur.vy) / curVH : 0.5;
      var nextCam = clampCam(newZ, ax - fracX * newVW, ay - fracY * newVH, b0);
      camRef.current = nextCam;
      setCam(nextCam);
    };

    var togglePop = function (id) {
      setOpenPop(function (prev) { return prev === id ? null : id; });
    };
    var secPrompt = secQueue.length ? secQueue[0] : null;
    var cgModalOpen = !!(cg && (!cg.stage || cg.stage === 'roll'));
    var diceBusy = !!(cb || cgModalOpen || fx || ex || sc || stkPop || skipConfirm || secPrompt || hiPrompt);
    var all = useMemo(function () {
      var acc = [];
      for (var ui = 0; ui < units.length; ui++) {
        var u0 = units[ui];
        var ms0 = u0.models || [];
        for (var mi = 0; mi < ms0.length; mi++) {
          acc.push(Object.assign({}, ms0[mi], { p: u0.p }));
        }
      }
      return acc;
    }, [units]);

    var unitByModelMap = useMemo(function () {
      var mp = new Map();
      for (var ui = 0; ui < units.length; ui++) {
        var u0 = units[ui];
        var ms0 = u0.models || [];
        for (var mi = 0; mi < ms0.length; mi++) {
          mp.set(ms0[mi].id, u0);
        }
      }
      return mp;
    }, [units]);
    var first = firstRoll.win != null ? firstRoll.win : (roll.win != null ? roll.win : 0);
    var ap = bt.idx === 0 ? first : 1 - first;
    var phase = PH[bt.ph] || 'Command';
    var tNoVal = (bt.round - 1) * 2 + bt.idx;
    var wl = step === 'battle'
      ? [0, 1].filter(function (p) {
          return units.some(function (u) { return u.p === p; }) &&
            !units.some(function (u) { return u.p === p && (u.models || []).length > 0; });
        })
      : [];
    var over = bt.round > 5;
    var au = units.find(function (u) { return u.id === active; }) || null;
    var mvUnit = units.find(function (u) { return u.id === mu; }) || null;
    var rsU = units.find(function (x) { return x.id === rs && (x.status === 'reserves' || x.js); }) || null;

    var say = function (t) { setLog(function (l) { return [t].concat(l).slice(0, 40); }); };
    var pl = function (p) { return 'Player ' + (p ? 'B' : 'A'); };
    var sanitizeShockedOrders = function (u) {
      // 11e Dec 2026 Voice of Command Errata & Kasrkin FAQ:
      // Battle-shocked units cannot receive new Voice of Command Orders, but existing Orders stay active.
      return u;
    };
    var patchU = function (id, fn) { setUnits(function (us) { return us.map(function (u) { return u.id === id ? sanitizeShockedOrders(fn(u)) : u; }); }); };
    var patchM = function (id, mid, o) {
      patchU(id, function (u) {
        return Object.assign({}, u, {
          models: u.models.map(function (m) { return m.id === mid ? Object.assign({}, m, o) : m; })
        });
      });
    };
    var unitOf = function (mid) {
      return unitByModelMap.get(mid);
    };
    var pickIds = function (ids, uid) {
      setMs(function (prev) {
        if (prev.length === ids.length && prev.every(function (v, idx) { return v === ids[idx]; })) return prev;
        return ids;
      });
      var nextSel = ids.length === 1 ? ids[0] : null;
      setSel(function (prev) { return prev === nextSel ? prev : nextSel; });
      if (uid) setMu(function (prev) { return prev === uid ? prev : uid; });
      setBadB(function (prev) { return prev.length ? [] : prev; });
    };
    var selectedSet = useMemo(function () {
      var s = new Set(ms);
      if (sel) s.add(sel);
      if (al && al.uid) {
        var au0 = units.find(function (z) { return z.id === al.uid; });
        if (au0 && au0.models) {
          for (var i = 0; i < au0.models.length; i++) s.add(au0.models[i].id);
        }
      }
      return s;
    }, [sel, ms, al, units]);
    var isSel = function (id) {
      return selectedSet.has(id);
    };

    var buildCtx = function (extra) {
      return Object.assign({
        units: units,
        all: all,
        arm: arm,
        cfg: cfg,
        bt: bt,
        board: board,
        terrain: terrain,
        stk: stk,
        su: suRef.current || su,
        cp: cpRef.current || cp,
        pain: pain,
        shadowUsed: shadowUsed,
        vp: vpRef.current || vp,
        ev: ev,
        phase: phase,
        tNo: tNoVal,
        ap: ap,
        turnOwner: ap,
        first: first,
        dk: dkRef.current || dk,
        fbk: fbk,
        lf: lf,
        aiProfile: (arm[1] && arm[1].aiProfile) || aiProfile,
        step: step,
        over: over,
        fx: fx
      }, extra || {});
    };

    var ctx = buildCtx();

    var hasDet = function (p, d) {
      return !!(arm[p] && Array.isArray(arm[p].dets) && arm[p].dets.indexOf(d) >= 0);
    };
    var eKey = function () { return bt.round + '-' + bt.idx + '-' + bt.ph; };
    var empOn = function (u) { return !!(u && u.emp === eKey()); };
    var fst = function (x) {
      if (R.fst) return R.fst(x, ctx);
      if (AI.fst) return AI.fst(x, ctx);
      return !!(x && x.chg && !x.heroicChg);
    };

    var isFightPhase = step === 'battle' && phase === 'Fight' && !over;
    var canFight11e = function (x) {
      return R.isEligibleToFight11e
        ? (R.isEligibleToFight11e(x, ctx) && (R.engU(x, ctx).length > 0 || R.canUnitFightNow11e(x, ctx)))
        : (x.status === 'placed' && !x.fought && R.hasM(x, ctx) && R.engU(x, ctx).length > 0);
    };
    var ff = isFightPhase && units.some(function (x) {
      return fst(x) && !x.fought && canFight11e(x);
    });
    var fe = function (p) {
      if (!isFightPhase) return [];
      return units.filter(function (x) {
        return x.p === p && !x.fought && canFight11e(x) && (!ff || fst(x) || x.cof);
      });
    };
    var cofU = isFightPhase ? units.find(function (z) { return z.cof && !z.fought; }) : null;
    var fbq = isFightPhase ? fe(1 - ap).filter(function (x) { return fbk.indexOf(x.id) >= 0; }) : [];
    var fp = !isFightPhase
      ? ap
      : (cofU ? cofU.p : (fbq.length ? 1 - ap : (fe(ap).length ? ap : (fe(1 - ap).length ? 1 - ap : ap))));
    var humanChargeActive = !!(cg && cg.p === 0 && ai);
    var aiTurn = ai && step === 'battle' && !over && !humanChargeActive && (
      phase === 'Fight'
        ? (cn ? ((units.find(function (x) { return x.id === cn; }) || {}).p === 1) : fp === 1)
        : ap === 1
    );

    /* ---- Effects ---- */

    // Auto-heal empty/invalid faction keys and keep Player B's AI profile valid
    useEffect(function () {
      var F0 = WH.factions || {};
      var ids = Object.keys(F0);
      if (!ids.length) return;
      var defPair = defaultFactionPair();
      var f0Bad = !arm[0] || !arm[0].f || !F0[arm[0].f];
      var f1Bad = !arm[1] || !arm[1].f || !F0[arm[1].f];
      var f1Eff = f1Bad ? defPair[1] : arm[1].f;
      var bucket = (WH.aiProfiles && WH.aiProfiles[f1Eff]) || {};
      var curProf = arm[1] && arm[1].aiProfile;
      var profBad = !curProf || !bucket[curProf];
      if (!f0Bad && !f1Bad && !profBad) return;
      var nextPid = profBad ? firstAiProfile(f1Eff) : curProf;
      if (profBad) setAiProfile(nextPid);
      setArm(function (a) {
        return a.map(function (x, i) {
          if (i === 0 && f0Bad) return Object.assign({}, x, { f: defPair[0], squads: [], dets: [], att: {} });
          if (i === 1 && (f1Bad || profBad)) {
            return f1Bad
              ? Object.assign({}, x, { f: f1Eff, squads: [], dets: [], att: {}, aiProfile: nextPid })
              : Object.assign({}, x, { aiProfile: nextPid });
          }
          return x;
        });
      });
    }, [arm[0] && arm[0].f, arm[1] && arm[1].f, arm[1] && arm[1].aiProfile]);

    useEffect(function () { if (diceBusy) setHc(null); }, [diceBusy]);

    useEffect(function () {
      resetCam();
    }, [step, board.W, board.H]);

    useEffect(function () {
      if (step !== 'deploy' && step !== 'battle') return;
      var el = svg.current;
      if (!el || typeof el.addEventListener !== 'function') return;
      var onWheel = function (e) {
        e.preventDefault();
        if (e.ctrlKey) {
          var pinchF = Math.exp(-e.deltaY * 0.012);
          zoomBoardAt(pinchF, e.clientX, e.clientY);
          return;
        }
        var curZ = (camRef.current && camRef.current.zoom) || 1;
        if (curZ > 1.01 && (e.shiftKey || Math.abs(e.deltaX) > Math.max(4, Math.abs(e.deltaY) * 0.45))) {
          panBoardByPixels(e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX, e.shiftKey && !e.deltaX ? 0 : e.deltaY);
          return;
        }
        var smoothTrackpad = e.deltaMode === 0 && Math.abs(e.deltaY) > 0 && Math.abs(e.deltaY) < 42;
        var factor = smoothTrackpad ? Math.exp(-e.deltaY * 0.0085) : (e.deltaY < 0 ? 1.18 : (1 / 1.18));
        zoomBoardAt(factor, e.clientX, e.clientY);
      };
      el.addEventListener('wheel', onWheel, { passive: false });
      return function () { el.removeEventListener('wheel', onWheel); };
    }, [step, board.W, board.H]);

    useEffect(function () {
      if (!openPop) return;
      var onDocClick = function (e) {
        if (e.target && e.target.closest && e.target.closest('.hud-pop-wrap')) return;
        setOpenPop(null);
      };
      var onKeyDown = function (e) {
        if (e.key === 'Escape') setOpenPop(null);
      };
      global.document.addEventListener('click', onDocClick);
      global.document.addEventListener('keydown', onKeyDown);
      return function () {
        global.document.removeEventListener('click', onDocClick);
        global.document.removeEventListener('keydown', onKeyDown);
      };
    }, [openPop]);
    useEffect(function () {
      try { global.localStorage.setItem('tmsHover', hoverOn ? 'on' : 'off'); } catch (_) {}
      if (!hoverOn) setHc(null);
    }, [hoverOn]);

    var completeFx = function (fxObj) {
      if (!fxObj || fxObj._done) return;
      fxObj._done = true;
      setFx(null);
      if (typeof fxObj.fn === 'function') {
        if (R.withDiceTape && Array.isArray(fxObj.tape)) R.withDiceTape(fxObj.tape, fxObj.p, fxObj.fn);
        else if (R.withRoller) R.withRoller(fxObj.p, fxObj.fn);
        else fxObj.fn();
      }
    };

    useEffect(function () {
      if (!fx) return;
      if (fx.useTray) {
        var safetyTo = setTimeout(function () { completeFx(fx); }, 2400);
        return function () { clearTimeout(safetyTo); };
      }
      var rand3 = function () { return R.generateCryptoD6s ? R.generateCryptoD6s(3) : [1, 3, 6]; };
      setFxF(rand3());
      var iv = setTimeout(function () { setFxF(rand3()); }, 105);
      var to = setTimeout(function () { completeFx(fx); }, 220);
      return function () { clearTimeout(iv); clearTimeout(to); };
    }, [fx]);

    useEffect(function () {
      if (!al || !ai) return;
      var u = units.find(function (x) { return x.id === al.uid; });
      if (!u || u.p !== 1 || !u.models.length) return;
      var t = setTimeout(function () {
        var it0 = al.q[0];
        var d0 = typeof it0 === 'object' && it0 ? it0.dmg : +it0;
        var isMW = !!(typeof it0 === 'object' && it0 && it0.isMW);
        if (u.name === 'Rogal Dorn Battle Tank' && !u.abl && !al.forced && !isMW && al.q.length && d0 >= 3) {
          ablate();
          return;
        }
        if (u.name === 'Tyrannofex' && !u.resilUsed && !al.forced && !isMW && al.q.length && d0 >= 3) {
          resilientAct();
          return;
        }
        var w = function (m) { return m.w == null ? (m.mx != null ? m.mx : R.Wof(u, m.j)) : m.w; };
        var ld = function (m) { return m.ld ? 1 : 0; };
        var pool = u.models;
        if (al.forced) {
          var b = G.coh(u.models).bad;
          pool = u.models.filter(function (m, i) { return b.has(i); });
          if (!pool.length) pool = u.models;
        } else if (al.mk) {
          pool = u.models.filter(function (m) { return m.j === 1; });
        } else if (al.sel === 'ld' && u.models.some(function (m) { return m.ld; })) {
          pool = u.models.filter(function (m) { return m.ld; });
        } else if (u.models.some(function (m) { return !m.ld; })) {
          pool = u.models.filter(function (m) { return !m.ld; });
        }
        var m = pool.slice().sort(function (a, b) { return ld(a) - ld(b) || w(a) - w(b); })[0];
        if (m) alloc(m.id);
      }, 160);
      return function () { clearTimeout(t); };
    }, [al, units, ai]);

    useEffect(function () {
      return function () {
        if (cgAutoTimerRef.current) {
          clearTimeout(cgAutoTimerRef.current);
          cgAutoTimerRef.current = null;
        }
      };
    }, []);

    useEffect(function () {
      if (cgAutoTimerRef.current) {
        clearTimeout(cgAutoTimerRef.current);
        cgAutoTimerRef.current = null;
      }
      setAiTrails([]);
    }, [bt.round, bt.idx, bt.ph]);
    useEffect(function () {
      setShootPlan({});
      setActiveWpn(null);
      setCt([]);
    }, [mu, bt.round, bt.idx, bt.ph]);

    useEffect(function () {
      if (aiTurn && !aiRep && !cb && !cg && !al && !ex && !fx && !cn && !sc && !stkPop && !secPrompt) {
        var t = setTimeout(function () { aiStep(); }, 16);
        return function () { clearTimeout(t); };
      }
    }, [aiTurn, aiRep, aiGo, bt.round, bt.idx, bt.ph, cb, cg, al, ex, fx, cn, sc, stkPop, secPrompt]);

    useEffect(function () {
      if (aiTurn && cn && !al && !cb) {
        var cu = units.find(function (x) { return x.id === cn; });
        if (cu && cu.p === 1 && typeof AI.runConsolidate === 'function') {
          AI.runConsolidate(cu, ctx, aiActions());
        }
        skipCon();
      }
    }, [aiTurn, cn, al, cb]);

    useEffect(function () {
      if (!ai || !cb || cb.ow || (cb.res && cb.res.st > 0)) return;
      if (!WH.aiStrats || typeof WH.aiStrats.onCombatModalOpen !== 'function') return;
      var chkKey = eKey() + '|' + cb.kind + '|' + cb.uid + '>' + cb.tid + ':' + (cb.salvoIdx || 0);
      if (aiCbCheckedRef.current === chkKey) return;
      aiCbCheckedRef.current = chkKey;
      WH.aiStrats.onCombatModalOpen(cb, qa, uiState, buildCtx(), uiActions);
    }, [cb, ai]);

    useEffect(function () {
      if (!pendingEndPhase || step !== 'battle' || over) return;
      if (pendingEndPhase !== eKey()) {
        setPendingEndPhase(null);
        return;
      }
      if (cb || qa || al || ex || fx || aiRep || cg || sc || stkPop || secPrompt || hiPrompt || dis || sporeSeed) return;
      var t = setTimeout(function () {
        nextPhase(true);
      }, 60);
      return function () { clearTimeout(t); };
    }, [pendingEndPhase, step, over, bt.round, bt.idx, bt.ph, cb, qa, al, ex, fx, aiRep, cg, sc, stkPop, secPrompt, dis, sporeSeed]);

    useEffect(function () {
      if (!ai || step !== 'battle' || over || phase !== 'Fight' || ap !== 0 || lf !== 0) return;
      if (cb || al || cn || ex || fx) return;
      if (!WH.aiStrats || typeof WH.aiStrats.tryAiCounterOffensiveInterrupt !== 'function') return;
      var t = setTimeout(function () {
        WH.aiStrats.tryAiCounterOffensiveInterrupt(uiState, buildCtx(), uiActions);
      }, 60);
      return function () { clearTimeout(t); };
    }, [ai, step, over, phase, ap, lf, cb, al, cn, ex, fx]);

    /* ---- Setup, Roll-off, Map Builder & Transport Load Handlers ---- */

    var setTier = function (n) {
      var tier = M.boardForPoints ? M.boardForPoints(n) : { dp: n === 500 ? 1 : n === 2000 ? 3 : 2 };
      setCfg(function (c) { return Object.assign({}, c, { points: n, dp: tier.dp }); });
      setMb({ obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], tool: 'obj' });
    };

    var upd = function (p, fn) {
      setArm(function (a) { return a.map(function (x, i) { return i === p ? fn(x) : x; }); });
    };

    var RS = WH.roster || {};
    var maxMult = function (u) { return RS.maxMult ? RS.maxMult(u) : ((D.MAXM && D.MAXM[u.name]) || 1); };
    var sqN = function (u, m) { return RS.sqN ? RS.sqN(u, m) : (D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][0] : u.n * m); };
    var sqC = function (u, m) { return RS.sqC ? RS.sqC(u, m) : (D.SZ && D.SZ[u.name] ? D.SZ[u.name][m - 1][1] : u.cost * m); };

    var clampSq = function (q, f) {
      var fac0 = F[f];
      var u = fac0 && fac0.units && fac0.units[q.uIdx];
      if (!u) return q;
      var mult = Math.min(Math.max(q.mult, 1), maxMult(u));
      if (RS.clampSquadSpec) {
        return Object.assign({}, q, { mult: mult, spec: RS.clampSquadSpec(u, mult, q.spec) });
      }
      var A = (D.ALT && D.ALT[u.name]) || {};
      var spec = Object.assign({}, q.spec || {});
      (A.md || []).forEach(function (g) {
        var isFlag = (g.o || []).every(function (o) { return o.slot === 'x'; });
        var left = isFlag ? g.cap : g.cap * mult;
        g.o.forEach(function (o) {
          var c = Math.min(spec[o.n] || 0, o.slot === 'x' ? Math.min(1, left) : left);
          spec[o.n] = c;
          left -= c;
        });
      });
      return Object.assign({}, q, { mult: mult, spec: spec });
    };

    var setSq = function (p, uid, fn) {
      upd(p, function (x) {
        return Object.assign({}, x, {
          squads: x.squads.map(function (q) { return q.uid === uid ? clampSq(fn(q), x.f) : q; })
        });
      });
    };

    var addSq = function (p, i) {
      var uid = 'q' + (++sqn.current) + '_';
      upd(p, function (x) {
        return Object.assign({}, x, {
          squads: x.squads.concat([{ uid: uid, uIdx: i, mult: 1, loadout: '', spec: {} }])
        });
      });
    };

    var delSq = function (p, uid) {
      upd(p, function (x) {
        var att = {};
        Object.entries(x.att || {}).forEach(function (pair) {
          if (pair[0] !== uid && pair[1] !== uid) att[pair[0]] = pair[1];
        });
        return Object.assign({}, x, {
          squads: x.squads.filter(function (q) { return q.uid !== uid; }),
          att: att
        });
      });
    };

    function doRoll() {
      var r = [R.r6For ? R.r6For(0) : R.r6(), R.r6For ? R.r6For(1) : R.r6()];
      if (r[0] === r[1]) {
        setRoll({ r: r, win: null, defender: null, note: 'Tie — roll again.' });
        return;
      }
      var win = r[0] > r[1] ? 0 : 1;
      setRoll({ r: r, win: win, defender: win === 1 && ai ? 1 : null, note: '' });
      say('Attacker/Defender Roll-off: A ' + r[0] + ', B ' + r[1] + '. Player ' + (win ? 'B' : 'A') + ' wins.');
    }

    function doFirstTurnRoll() {
      var r = [R.r6For ? R.r6For(0) : R.r6(), R.r6For ? R.r6For(1) : R.r6()];
      setShowFirstRollModal(true);
      if (r[0] === r[1]) {
        setFirstRoll({ r: r, win: null, note: 'Tie — roll again.' });
        say('First-Turn Roll-off: A ' + r[0] + ', B ' + r[1] + ' — Tie! Roll again.');
        return;
      }
      var win = r[0] > r[1] ? 0 : 1;
      setFirstRoll({ r: r, win: win, note: '' });
      say('First-Turn Roll-off: A ' + r[0] + ', B ' + r[1] + '. Player ' + (win ? 'B' : 'A') + ' wins and goes FIRST!');
    }

    function attach(us) {
      var gone = new Set();
      var r = us.map(function (u) { return Object.assign({}, u); });
      [0, 1].forEach(function (p) {
        Object.entries(arm[p].att || {}).forEach(function (pair) {
          var lk = pair[0], bk = pair[1];
          var L = r.find(function (u) { return u.id === p + '-' + lk; });
          var B = r.find(function (u) { return u.id === p + '-' + bk; });
          if (!L || !B || L.id === B.id || gone.has(L.id) || gone.has(B.id) || B.ldr) return;
          B.ldr = L.name;
          B.initLdr = L.name;
          B.ldrUid = L.sqUid || L.id;
          B.ldrEnh = L.enh || null;
          B.ldk = L.kw;
          B.bgk = B.kw;
          B.lst = L.stats;
          B.llab = L.label;
          B.ln = L.n;
          B.kw = Array.from(new Set((B.kw + ', ' + L.kw).split(', '))).join(', ');
          B.n += L.n;
          B.initN = B.n;
          B.cost += L.cost;
          B.label = B.label + ' + ' + L.label;
          var bw = (B.wps || WP[B.name] || []).map(function (w) { return Object.assign({}, w, { own: 'bg' }); });
          var lw = (L.wps || WP[L.name] || []).map(function (w) {
            return Object.assign({}, w, {
              own: 'ld',
              n: bw.some(function (z) { return z.n === w.n; }) ? w.n + ' (Leader)' : w.n
            });
          });
          B.wps = bw.concat(lw);
          B.models = B.models.concat(L.models.map(function (m, j) {
            return Object.assign({}, m, { id: B.id + '-L' + j, ld: true, mx: R.Wof(L, m.j) });
          }));
          gone.add(L.id);
        });
      });
      return r.filter(function (u) { return !gone.has(u.id); });
    }

    function radFor(f, kw, nm) {
      if (D.radiusFns && typeof D.radiusFns[f] === 'function') return D.radiusFns[f](kw, nm);
      return G.baseR(kw);
    }

    function vdimFor(n) {
      var v = D.V_DIM && D.V_DIM[n];
      return v ? { l: v.l, bw: v.w, a: 0, r: Math.hypot(v.l, v.w) / 2 } : {};
    }

    function lock() {
      var us = [];
      [0, 1].forEach(function (p) {
        var a = arm[p];
        var U = F[a.f].units;
        var seen = {};
        a.squads.forEach(function (q) {
          var d = U[q.uIdx];
          var ks = a.squads.filter(function (z) { return z.uIdx === q.uIdx; }).length;
          var k = (seen[q.uIdx] = (seen[q.uIdx] || 0) + 1);
          var id = p + '-' + q.uid;
          var n = sqN(d, q.mult);
          var A = (D.ALT && D.ALT[d.name]) || {};
          var so = (A.sq || []).find(function (o) { return o.n === q.loadout; });
          var tg = function (w) { return Object.assign({}, w, { tag: w.n + '|' + w.t }); };
          var base = (WP[d.name] || []).map(tg);
          var add = so ? so.w.map(WH.PW).map(tg) : [];
          var cur = base.filter(function (w) { return !(so && so.rep.indexOf(w.n) >= 0); }).concat(add);
          var exW = [];
          var nm = d.n === 2 && d.name.indexOf('Ghaz') === 0
            ? ['Ghazghkull', 'Makari']
            : Array.from({ length: n }, function (_, j) { return n > 1 ? d.name + ' ' + (j + 1) : d.name; });
          var models = nm.map(function (nn, j) {
            return Object.assign(
              { id: id + '-m' + j, n: nn, j: j, placed: false, x: 0, y: 0, r: radFor(a.f, d.kw, d.name) },
              vdimFor(d.name),
              { wpn: cur.map(function (w) { return w.tag; }) }
            );
          });
          var c0 = 0;
          var isMultiHardpointModel = d.n <= 2 && /Vehicle|Monster|Walker|Battlesuit|Titanic/i.test((d.kw || '') + ' ' + d.name);
          (A.md || []).forEach(function (g) {
            var left = g.cap * q.mult;
            var gModelCursor = 0;
            var defMatch = /\(default\s+([^)]+)\)/i.exec(g.g || '');
            var defRepLow = defMatch ? defMatch[1].trim().toLowerCase().replace(/s\s*$/, '') : '';
            g.o.forEach(function (o) {
              if (o.slot === 'x') return;
              var ws = o.w.map(WH.PW).map(tg);
              var cnt = Math.min((q.spec || {})[o.n] || 0, left);
              left -= cnt;
              if (cnt <= 0) return;
              ws.forEach(function (w) {
                if (!exW.some(function (z) { return z.tag === w.tag; })) exW.push(w);
              });
              if (isMultiHardpointModel || d.n === 1) {
                for (var kIdx = 0; kIdx < cnt; kIdx++) {
                  var mIdx = n > 0 ? (gModelCursor % n) : 0;
                  gModelCursor++;
                  var filteredWpn = models[mIdx].wpn.filter(function (t) {
                    if (o.slot === 'm' && !defRepLow) return !t.endsWith('|m');
                    if (!defRepLow) return true;
                    var wNameLow = t.split('|')[0].toLowerCase();
                    return wNameLow.indexOf(defRepLow) < 0;
                  });
                  ws.forEach(function (w) {
                    if (filteredWpn.indexOf(w.tag) < 0) filteredWpn.push(w.tag);
                  });
                  models[mIdx].wpn = filteredWpn;
                }
              } else {
                for (var i = 0; i < cnt && c0 < n; i++, c0++) {
                  models[c0].wpn = models[c0].wpn
                    .filter(function (t) { return !(o.slot === 'rm' ? /\|[rm]$/.test(t) : t.endsWith('|' + o.slot)); })
                    .concat(ws.map(function (w) { return w.tag; }));
                }
              }
            });
          });
          var ard = ((q.spec || {})["'Ard Case"] || 0) > 0;
          var vex = ((q.spec || {}).Vexilla || 0) > 0;
          var isAir = /Aircraft/i.test(d.kw || '');
          var stStr = so && so.dW
            ? d.stats.replace(/W(\d+)/, function (_, w) { return 'W' + (+w + so.dW); })
            : d.stats;
          if (ard) stStr = stStr.replace(/Sv\d\+/, 'Sv2+');
          var spawnedUnit = Object.assign({}, d, {
            id: id,
            sqUid: q.uid,
            isWarlord: a.warlordUid === q.uid,
            initKw: d.kw,
            p: p,
            cost: sqC(d, q.mult),
            n: n,
            initN: n,
            mult: q.mult,
            stats: stStr,
            ninv: !!(so && so.ninv),
            spec: Object.assign({}, q.spec || {}),
            medi: ((q.spec || {})['Death Korps Medi-pack'] || 0) > 0,
            narth: ((q.spec || {})['Apothecary Narthecium'] || 0) > 0,
            ard: ard,
            vex: vex,
            ru: d.name === 'Stompa',
            repositioned: isAir,
            wps: base.concat(add, exW),
            status: isAir ? 'reserves' : 'pending',
            label: d.name + (ks > 1 ? ' #' + k : '') + (D.SZ && D.SZ[d.name] ? ' (' + n + ' models)' : q.mult > 1 ? ' \u00d7' + q.mult : ''),
            models: models
          });
          if (q.enh && WH.enhancements && WH.enhancements.applyEnhancementToSpawnedUnit) {
            spawnedUnit = WH.enhancements.applyEnhancementToSpawnedUnit(spawnedUnit, q.enh);
            var maxWSpawn = R.Wof(spawnedUnit, 0);
            spawnedUnit.models = spawnedUnit.models.map(function (m) { return Object.assign({}, m, { mx: maxWSpawn }); });
          }
          us.push(spawnedUnit);
        });
      });
      setUnits(attach(us));
      setRoll({ r: null, win: null, defender: null, note: '' });
      setFirstRoll({ r: null, win: null, note: '' });
      skipDepRef.current = null;
      var wantLayout = String(cfg.layout || 'A').toUpperCase();
      var wantKey = cfg.map + '|' + board.W + 'x' + board.H;
      if (!mb || !(mb.obj && mb.obj.length) || mb.mapKey !== wantKey || mb.layoutId !== wantLayout) {
        var gen = M.generateDefaultTerrain
          ? M.generateDefaultTerrain(cfg.map, board, wantLayout)
          : { obj: [], ruin: [], cra: [], wallx: [], wally: [], lwall: [], gid: 0, last: null };
        setMb(Object.assign({}, gen, {
          layoutId: wantLayout,
          mapKey: wantKey,
          tool: (mb && mb.tool) || 'obj',
          L: !!(mb && mb.L),
          LT: (mb && mb.LT) || 'ruin'
        }));
      }
      setStep('map');
      setMsg('');
    }

    function firstDeployer(usList, defP) {
      var hasPend = function (q) { return usList.some(function (u) { return u.p === q && u.status === 'pending'; }); };
      if (hasPend(defP)) return defP;
      if (hasPend(1 - defP)) return 1 - defP;
      return null;
    }

    function confirmMap() {
      var nextTerrain = M.toTerrain ? M.toTerrain(mb) : {
        obj: (mb.obj || []).slice(),
        ruin: (mb.ruin || []).slice(),
        crater: (mb.cra || []).slice(),
        wall: [].concat(mb.wallx || [], mb.wally || [], mb.lwall || [])
      };
      nextTerrain = Object.assign({ tunnel: [] }, nextTerrain, { tunnel: Array.isArray(nextTerrain.tunnel) ? nextTerrain.tunnel : [] });
      setTerrain(nextTerrain);
      setRoll({ r: null, win: null, defender: null, note: '' });
      setFirstRoll({ r: null, win: null, note: '' });
      skipDepRef.current = null;
      setStep('roll');
      setMsg('');
      say('Table set! Roll off to choose who deploys first or second.');
    }

    function computeInitialFormations() {
      var fCtx = buildCtx({ terrain: terrain });
      var initLq = ai && AI.aiAssign ? (AI.aiAssign(fCtx) || {}) : {};
      var initRq = ai && AI.aiDeclareReserves ? (AI.aiDeclareReserves(fCtx, initLq) || {}) : {};
      units.forEach(function (u) {
        if (/Aircraft/i.test(u.kw || '')) initRq[u.id] = true;
      });
      return { lq: initLq, rq: initRq };
    }

    function begin() {
      var defender = roll.defender != null ? roll.defender : (roll.win || 0);
      setFirstRoll({ r: null, win: null, note: '' });
      skipDepRef.current = null;
      setFormationsLocked(false);
      var initF = computeInitialFormations();
      setLq(initF.lq);
      setRq(initF.rq);
      setTurn(firstDeployer(units, defender));
      setStep('load');
      setMsg('');
      say('Step 4: Declare Battle Formations (Strategic Reserves & Transports) before ' + pl(defender) + ' deploys first.');
    }

    function confirmLoad() {
      var defender = roll.defender != null ? roll.defender : (roll.win || 0);
      var ls = units
        .filter(function (u) { return lq[u.id]; })
        .map(function (u) {
          var tr = units.find(function (t) { return t.id === lq[u.id]; });
          return u.label + ' in ' + (tr ? tr.label : 'Transport');
        });
      var rsNames = [];
      var nextUs = units.map(function (x) {
        if (lq[x.id]) {
          return Object.assign({}, x, {
            status: 'embarked',
            inT: lq[x.id],
            models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
          });
        }
        var isAir = /Aircraft/i.test(x.kw || '') || x.status === 'reserves';
        if (isAir || rq[x.id]) {
          rsNames.push(x.label + (rq[x.id] === 'um_ds' ? ' [Master of the Fleet]' : ''));
          return Object.assign({}, x, {
            status: 'reserves',
            umDeepStrike: rq[x.id] === 'um_ds' ? true : x.umDeepStrike,
            models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
          });
        }
        return x;
      });
      setUnits(nextUs);
      setFormationsLocked(true);
      setTurn(firstDeployer(nextUs, defender));
      say('Battle Formations declared — Transports: ' + (ls.length ? ls.join('; ') : 'none') +
        ' · Strategic Reserves: ' + (rsNames.length ? rsNames.join('; ') : 'none') + '.');
      setStep('deploy');
      setMsg('');
    }

    /* ---- Deployment Handlers ---- */

    function advance(us, p) {
      var prevUs = unitsRef.current || units;
      var placedTitanic = us.some(function (u) {
        if (u.p !== p || u.status !== 'placed' || !/Titanic/i.test(u.kw || '')) return false;
        var prev = prevUs.find(function (z) { return z.id === u.id; });
        return !prev || prev.status !== 'placed';
      });
      if (placedTitanic) skipDepRef.current = p;

      var pend = function (q) { return us.some(function (u) { return u.p === q && u.status === 'pending'; }); };
      setActive(null);
      setSel(null);
      setMsg('');
      if (pend(1 - p)) {
        if (skipDepRef.current === 1 - p) {
          skipDepRef.current = null;
          say(pl(1 - p) + ' skips this deployment drop (TITANIC unit).');
          if (pend(p)) { setTurn(p); return; }
        }
        setTurn(1 - p);
      } else if (pend(p)) {
        skipDepRef.current = null;
        setTurn(p);
      } else {
        skipDepRef.current = null;
        setTurn(null);
      }
    }

    function pick(u) {
      if (au && au.id !== u.id) {
        patchU(au.id, function (x) {
          return Object.assign({}, x, { models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) });
        });
      }
      setBadB([]);
      setActive(u.id);
      setSel(null);
      setMsg('Click inside your zone to place model 1 of ' + u.n + ', or use Deploy Full Unit.');
    }

    function finish(u, status, note) {
      if (status === 'placed') {
        var depBad = [];
        var depWhy = '';
        (u.models || []).forEach(function (m) {
          if (!m.placed) return;
          var w = R.okPos11e(cfg.map, u.p, m.x, m.y, ctx, m.id, m.r, u.kw, m, u);
          if (w) { depBad.push(m.id); if (!depWhy) depWhy = w; }
        });
        if (depBad.length) {
          setBadB(depBad);
          setMsg('Cannot confirm ' + u.label + ': ' + depWhy + '.');
          return;
        }
      }
      setBadB([]);
      var us = units.map(function (x) { return x.id === u.id ? Object.assign({}, x, { status: status }) : x; });
      setUnits(us);
      say(pl(u.p) + ': ' + u.label + ' ' + note);
      advance(us, u.p);
    }

    function rotDep(stepArg) {
      if (!au) return;
      var delta = typeof stepArg === 'number' && !isNaN(stepArg) ? stepArg : 90;
      var nm = au.models.map(function (m) { return Object.assign({}, m, { a: ((((m.a || 0) + delta) % 360) + 360) % 360 }); });
      var badIds = [];
      var firstWhy = '';
      for (var i = 0; i < nm.length; i++) {
        var m = nm[i];
        if (!m.placed) continue;
        var why = R.okPos11e(cfg.map, au.p, m.x, m.y, ctx, m.id, m.r, au.kw, m, au);
        if (why) {
          badIds.push(m.id);
          if (!firstWhy) firstWhy = why;
        }
      }
      patchU(au.id, function (u) { return Object.assign({}, u, { models: nm }); });
      setBadB(badIds);
      setMsg(firstWhy ? ('Rotated (illegal position: ' + firstWhy + '). Click a valid spot or rotate again.') : '');
    }

    function auto() {
      if (!au) return;
      var others = all.filter(function (m) { return m.id.indexOf(au.id) !== 0; });
      var otherCtx = buildCtx({ all: others });
      var customX = R.hasInfiltrators11e(au)
        ? {
            rect: [0, 0, board.W, board.H],
            pm: function (q) { return !R.okPos11e(cfg.map, au.p, q.x, q.y, otherCtx, undefined, au.models[0].r, au.kw, au.models[0], au); }
          }
        : undefined;
      var t = G.autoLayout(cfg.map, au.p, au.n, others, customX, au.models[0].r, au.kw, undefined, au.models[0], board, terrain);
      if (!t) {
        setMsg('No legal formation fits in the remaining zone space. Place models one at a time or hold the unit in reserves.');
        return;
      }
      var us = units.map(function (x) {
        return x.id === au.id
          ? Object.assign({}, x, {
              status: 'placed',
              models: x.models.map(function (m, i) { return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y }); })
            })
          : x;
      });
      setUnits(us);
      say(pl(au.p) + ': ' + au.label + ' auto-deployed (' + au.n + ' models).');
      advance(us, au.p);
    }

    var resPts = function (p) {
      return units
        .filter(function (u) {
          return u.p === p && (u.status === 'reserves' ||
            (u.status === 'embarked' && units.some(function (t) { return t.id === u.inT && t.status === 'reserves'; })));
        })
        .reduce(function (s, u) { return s + u.cost; }, 0);
    };

    function reserves() {
      if (!au) return;
      var used = resPts(au.p);
      var cargo = units
        .filter(function (c) { return c.inT === au.id && c.status === 'embarked'; })
        .reduce(function (s, c) { return s + c.cost; }, 0);
      var cap = cfg.points * 0.50;
      if (used + au.cost + cargo > cap) {
        setMsg('Strategic Reserves limit (20.01): max 50% of the points limit (' + cap + ' pts). Already ' + used + ' pts; ' +
          au.label + (cargo ? ' and its embarked cargo cost ' : ' costs ') + (au.cost + cargo) + ' pts.');
        return;
      }
      var us = units.map(function (x) {
        return x.id === au.id
          ? Object.assign({}, x, {
              status: 'reserves',
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            })
          : x;
      });
      setUnits(us);
      say(pl(au.p) + ': ' + au.label + ' held in Strategic Reserves.');
      advance(us, au.p);
    }

    function embarkDeploy(u, t) {
      var us = units.map(function (x) {
        return x.id === u.id
          ? Object.assign({}, x, {
              status: 'embarked',
              inT: t.id,
              models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
            })
          : x;
      });
      setUnits(us);
      say(pl(u.p) + ': ' + u.label + ' deployed embarked in ' + t.label + '.');
      advance(us, u.p);
    }

    /* ---- SVG Coordinate & Pointer Handlers ---- */

    var toPt = function (e) {
      var s = svg.current;
      var q = s.createSVGPoint();
      q.x = e.clientX;
      q.y = e.clientY;
      var r = q.matrixTransform(s.getScreenCTM().inverse());
      var snap = step === 'map' ? 2 : 20;
      return { x: Math.round(r.x * snap) / snap, y: Math.round((board.H - r.y) * snap) / snap };
    };

    var toPtF = function (e) {
      var s = svg.current;
      var q = s.createSVGPoint();
      q.x = e.clientX;
      q.y = e.clientY;
      var r = q.matrixTransform(s.getScreenCTM().inverse());
      return { x: r.x, y: board.H - r.y };
    };

    function boardClick(e) {
      if (e && e.button != null && e.button !== 0) return;
      if (spaceHeldRef.current || panMode) return;
      if (ruler) return;
      if (step === 'battle') {
        if (sporeSeed) { placeSporeSeed(e); return; }
        if (dis) { placeDis(e); return; }
        if (rsU) placeRes(e);
        return;
      }
      if (!au || turn === null) return;
      var pt = toPt(e);
      var sm = sel && au.models.find(function (m) { return m.id === sel && m.placed; });
      var nxt = au.models.find(function (m) { return !m.placed; });
      var target = sm || nxt;
      if (!target) return;
      var why = R.okPos11e(cfg.map, au.p, pt.x, pt.y, ctx, target.id, target.r, au.kw, target, au);
      if (why) { setMsg(why + '.'); return; }
      patchM(au.id, target.id, { placed: true, x: pt.x, y: pt.y });
      setBadB(function (prev) { return prev.filter(function (id) { return id !== target.id; }); });
      setMsg('');
      if (sm) setSel(null);
    }

    function whyFightFor(x) {
      if (x.fought) return 'already fought';
      if (units.some(function (z) { return z.cof && !z.fought && z.id !== x.id; })) return 'Counter-Offensive: another unit fights next';
      var canOverrun = R.canUnitFightNow11e && R.canUnitFightNow11e(x, ctx);
      if (!R.engU(x, ctx).length && !canOverrun) return x.chg ? 'not In Combat (no enemy within 5" for Overrun Fight)' : 'not In Combat';
      if (fbq.length && !fbq.some(function (z) { return z.id === x.id; }) && !x.cof) {
        return x.p === ap ? 'The opponent fights back first' : 'Only the units engaged with the last attacker fight back now';
      }
      if (ff && !fst(x) && !x.cof) return 'Fights First: only units with Fights First may fight now';
      return '';
    }

    function tok(e, m) {
      if (spaceHeldRef.current || panMode) return;
      e.stopPropagation();
      if (e && e.button != null && e.button !== 0) return;
      if (step !== 'battle') {
        setSel(function (s) { return s === m.id ? null : m.id; });
        return;
      }
      if (ruler || al || dis || sporeSeed || rsU || cb || cgModalOpen || ex || sc || stkPop || skipConfirm || secPrompt || over || aiTurn) return;
      var clickedU = unitOf(m.id);
      if (!clickedU || clickedU.status !== 'placed') return;

      if (phase === 'Shooting') {
        if (clickedU.p === ap) {
          setMu(clickedU.id);
          if (clickedU.selectedToShoot) {
            setMsg(clickedU.label + ' has already resolved its shooting this phase.');
          } else if ((clickedU.cl || clickedU.plundered) && !(R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(clickedU, ctx) : clickedU.kt === 'con')) {
            setMsg(clickedU.label + ' performed an Objective Action this phase and cannot shoot.');
          } else if (R.cant && R.cant(clickedU, null, ctx)) {
            setMsg(clickedU.label + ': ' + R.cant(clickedU, null, ctx) + '.');
          } else {
            setMsg('Selected ' + clickedU.label + '. Click an enemy unit on the board (amber rings) to assign targets, then press Roll Declared Attacks.');
          }
          return;
        }
        var shooter = mvUnit && mvUnit.p === ap ? mvUnit : null;
        if (!shooter) {
          setMsg('Click one of your units first, then click an enemy unit to target it.');
          return;
        }
        if (shooter.selectedToShoot || ((shooter.cl || shooter.plundered) && !(R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(shooter, ctx) : shooter.kt === 'con'))) {
          setMsg(shooter.label + ' can no longer declare shooting this phase.');
          return;
        }
        var sBlk = R.cant ? R.cant(shooter, null, ctx) : '';
        if (sBlk) {
          setMsg(shooter.label + ': ' + sBlk + '.');
          return;
        }
        var rWs = (R.WPof ? R.WPof(shooter, ctx) : []).filter(function (w) {
          return w.t === 'r' && R.usable(w) && !(R.cant && R.cant(shooter, w, ctx)) && (shooter.shot || []).indexOf(w.n) < 0;
        });
        if (activeWpn) {
          var aw = rWs.find(function (w) { return w.n === activeWpn; });
          if (aw) {
            var canHitAw = (R.tgts ? R.tgts(shooter, aw, ctx) : []).some(function (z) { return z.t.id === clickedU.id; });
            if (!canHitAw) {
              setMsg(clickedU.label + ' is out of range or Line of Sight for ' + aw.n + '.');
              return;
            }
            setShootPlan(function (prev) {
              var nx = Object.assign({}, prev || {});
              nx[aw.n] = clickedU.id;
              return nx;
            });
            setActiveWpn(null);
            setMsg('Assigned ' + aw.n + ' \u2192 ' + clickedU.label + '.');
            return;
          }
        }
        var inRngWs = rWs.filter(function (w) {
          return (R.tgts ? R.tgts(shooter, w, ctx) : []).some(function (z) { return z.t.id === clickedU.id; });
        });
        if (!inRngWs.length) {
          setMsg('No ranged weapon on ' + shooter.label + ' has range and Line of Sight to ' + clickedU.label + '.');
          return;
        }
        var allAlready = inRngWs.every(function (w) { return shootPlan[w.n] === clickedU.id; });
        setShootPlan(function (prev) {
          var nx = Object.assign({}, prev || {});
          inRngWs.forEach(function (w) {
            if (allAlready) delete nx[w.n];
            else nx[w.n] = clickedU.id;
          });
          return nx;
        });
        setMsg(allAlready
          ? ('Cleared target ' + clickedU.label + '.')
          : ('Declared ' + inRngWs.length + ' of ' + rWs.length + ' weapon(s) on ' + shooter.label + ' \u2192 ' + clickedU.label + '. Press Roll Declared Attacks on the right!'));
        return;
      }

      if (phase === 'Charge' || (cg && cg.heroicMode)) {
        if (cg && cg.stage === 'move') {
          if (clickedU.id === cg.uid) {
            pickIds([m.id], clickedU.id);
            setMsg('Selected ' + m.n + '. Drag up to ' + cg.maxDist + '" into Engagement Range (within 1" if possible), or use Auto-Move.');
          } else {
            var chgActU = units.find(function (z) { return z.id === cg.uid; });
            setMsg('Drag models of ' + (chgActU ? chgActU.label : 'the charging unit') + ' into Engagement Range, then press Finish Charge Move.');
          }
          return;
        }
        if (cg && cg.stage === 'targets') {
          if (clickedU.p !== cg.p) {
            toggleChargeTarget11e(clickedU.id);
          } else {
            setMsg('Charge Roll: ' + cg.maxDist + '". Click enemy units within ' + cg.maxDist + '" to toggle Charge Targets, then press Lock Targets & Move Models.');
          }
          return;
        }
        if (clickedU.p === ap) {
          setMu(clickedU.id);
          var declChk = R.canDeclareCharge11e
            ? R.canDeclareCharge11e(clickedU, ctx)
            : { ok: !(R.cantCh && R.cantCh(clickedU, ctx)), why: (R.cantCh && R.cantCh(clickedU, ctx)) || '', minDist: 0 };
          setMsg(clickedU.chg
            ? (clickedU.label + ' already charged this phase.')
            : !declChk.ok
              ? (clickedU.label + ': ' + declChk.why + '.')
              : ('Selected ' + clickedU.label + ' (nearest enemy ' + declChk.minDist.toFixed(1) + '"). Press Declare Charge & Roll 2D6 on the right (or click an enemy within 12")!'));
          return;
        }
        var chUnit = mvUnit && mvUnit.p === ap ? mvUnit : null;
        if (!chUnit) {
          setMsg('Click one of your units first, then press Declare Charge & Roll 2D6.');
          return;
        }
        var chChk = R.canDeclareCharge11e
          ? R.canDeclareCharge11e(chUnit, ctx)
          : { ok: !(R.cantCh && R.cantCh(chUnit, ctx)), why: (R.cantCh && R.cantCh(chUnit, ctx)) || '', enemyIds: [clickedU.id] };
        if (!chChk.ok) {
          setMsg(chUnit.label + ': ' + chChk.why + '.');
          return;
        }
        if (chChk.enemyIds && chChk.enemyIds.indexOf(clickedU.id) < 0) {
          var distToClicked = R.edU ? R.edU(chUnit, clickedU, ctx) : 99;
          setMsg(clickedU.label + ' is ' + distToClicked.toFixed(1) + '" away (outside 12" Charge declaration range).');
          return;
        }
        declareCharge11e(chUnit);
        return;
      }

      if (phase === 'Fight') {
        if (pin) return;
        if (clickedU.p === fp) {
          var wf = whyFightFor(clickedU);
          selFight(clickedU, wf);
          if (wf) setMsg(clickedU.label + ': ' + wf + '.');
          return;
        }
        var fighter = mvUnit && mvUnit.p === fp ? mvUnit : null;
        if (!fighter) {
          setMsg('Click one of your engaged units first to Pile In.');
          return;
        }
        if (!fighter.pi) {
          setMsg('Finish Pile In for ' + fighter.label + ' first.');
          return;
        }
        if (fighter.fought) {
          setMsg(fighter.label + ' has already fought this phase.');
          return;
        }
        var inEng = (R.engU ? R.engU(fighter, ctx) : []).some(function (eu) { return eu.id === clickedU.id; });
        if (!inEng) {
          setMsg(clickedU.label + ' is not within 2" Engagement Range of ' + fighter.label + '.');
          return;
        }
        startMeleeCombat(fighter, clickedU);
        return;
      }

      if (phase === 'Command' && clickedU.p === ap) {
        setMu(clickedU.id);
        if (arm[ap] && arm[ap].f === 'ig') {
          var igH = R.getFactionHooks ? R.getFactionHooks('ig') : null;
          if (vo.of) {
            var offU = units.find(function (x) { return x.id === vo.of; });
            var offLim = offU && igH && igH.orderLimitOf ? igH.orderLimitOf(offU, arm[ap]) : 1;
            var offSelfOnly = !!(offU && offU.name === 'Kasrkin' && !/Officer/i.test((offU.kw || '') + ' ' + (offU.ldk || '')));
            var offHasLeft = offU && (offSelfOnly ? !offU.so : ((offU.oi || 0) < offLim));
            var vTgts = (offU && offHasLeft && igH && igH.validOrderTargets)
              ? igH.validOrderTargets(offU, units, function (a, b) { return R.edU(a, b, ctx); })
              : [];
            if (vTgts.some(function (z) { return z.id === clickedU.id; })) {
              setVo(Object.assign({}, vo, { tg: clickedU.id }));
              setMsg('Order target selected: ' + clickedU.label + '. Pick an Order on the right.');
              return;
            }
          }
          var isOffClick = /Officer/i.test((clickedU.kw || '') + ' ' + (clickedU.ldk || ''));
          var isKasrkinClick = clickedU.name === 'Kasrkin';
          if (isOffClick || isKasrkinClick) {
            var cLim = igH && igH.orderLimitOf ? igH.orderLimitOf(clickedU, arm[ap]) : (isOffClick ? 1 : 0);
            if (isOffClick && !clickedU.bs && (clickedU.oi || 0) < cLim) {
              setVo({ of: clickedU.id });
              setMsg('Officer selected: ' + clickedU.label + ' (' + (clickedU.oi || 0) + '/' + cLim + ' orders used). Click a friendly unit in range or pick an Order target on the right.');
            } else if (isKasrkinClick && !clickedU.so) {
              setVo({ of: clickedU.id, tg: clickedU.id, self: true });
              setMsg('Warrior Elite selected on ' + clickedU.label + '. Pick a free self-Order on the right.');
            } else {
              setMsg(clickedU.label + (clickedU.bs && isOffClick ? ' is Battle-shocked and cannot issue Orders.' : ' has no Orders remaining this phase.'));
            }
          }
        }
      }
    }

    var pileCheck = function (ids, dx, dy) {
      var u = unitOf(ids[0]);
      if (!pin || !u || u.id !== pin.uid) return 'Select the unit that is piling in.';
      var oth = all.filter(function (o) { return ids.indexOf(o.id) < 0; });
      for (var i = 0; i < ids.length; i++) {
        var id = ids[i];
        var m = u.models.find(function (q) { return q.id === id; });
        var e = R.pileErr(u, m, pin.start[id], { x: m.x + dx, y: m.y + dy }, oth, ctx);
        if (e) return e;
      }
      return '';
    };

    var chargeMoveCheck = function (ids, dx, dy) {
      if (!cg || cg.stage !== 'move' || !ids || !ids.length) return 'No active Charge Move.';
      var u = unitOf(ids[0]);
      if (!u || u.id !== cg.uid) return 'Only models of the charging unit may move.';
      var id = ids[0];
      var m = u.models.find(function (q) { return q.id === id; });
      if (!m) return 'Model not found.';
      var sPt = (cg.start && cg.start[id]) || { x: m.x, y: m.y };
      if (R.chargeModelErr11e) {
        return R.chargeModelErr11e(u, m, sPt, { x: m.x + dx, y: m.y + dy }, cg, ctx);
      }
      return '';
    };

    function down(e) {
      var wantPan = !!(e && (e.button === 1 || e.button === 2 || ((spaceHeldRef.current || panMode) && e.button === 0)));
      if (wantPan) {
        e.preventDefault();
        var cNow = camRef.current || { zoom: 1, vx: 0, vy: 0 };
        if (cNow.zoom > 1.01 && svg.current) {
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
          var ctm = svg.current.getScreenCTM();
          var sx = ctm && ctm.a ? (1 / ctm.a) : 0.05;
          var sy = ctm && ctm.d ? (1 / ctm.d) : 0.05;
          dr.current = {
            mode: 'pan',
            cx0: e.clientX,
            cy0: e.clientY,
            vx0: cNow.vx,
            vy0: cNow.vy,
            zoom: cNow.zoom,
            sx: sx,
            sy: sy
          };
          setIsPanning(true);
        }
        return;
      }
      if (e && e.button != null && e.button !== 0) return;
      if (dis) return;
      if (ruler) {
        e.currentTarget.setPointerCapture(e.pointerId);
        var fp0 = toPtF(e);
        dr.current = { mode: 'ruler' };
        setRm({ x0: fp0.x, y0: fp0.y, x1: fp0.x, y1: fp0.y });
        return;
      }
      if (al && step === 'battle') {
        var tEl = e.target.closest && e.target.closest('[data-m]');
        if (tEl && !(ai && (unitOf(tEl.getAttribute('data-m')) || {}).p === 1)) {
          alloc(tEl.getAttribute('data-m'));
        }
        return;
      }
      var pile = phase === 'Fight' && pin;
      var chgMove = !!(cg && cg.stage === 'move' && !cg.autoStepping && (phase === 'Charge' || cg.heroicMode));
      if (step !== 'battle' || (phase !== 'Movement' && !pile && !chgMove) || over || rsU || aiTurn) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      var pt = toPt(e);
      var t = e.target.closest && e.target.closest('[data-m]');
      var mid = t && t.getAttribute('data-m');
      if (!mid) {
        if (chgMove) {
          setBadB(function (prev) { return prev.length ? [] : prev; });
          return;
        }
        dr.current = { mode: 'box', x0: pt.x, y0: pt.y, sh: e.shiftKey };
        setPv({ mode: 'box', x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
        return;
      }
      var u = unitOf(mid);
      var allowedPlayer = pile ? pin.p : chgMove ? cg.p : ap;
      if (u.p !== allowedPlayer || (pile && u.id !== pin.uid) || (chgMove && u.id !== cg.uid)) {
        setMsg(
          pile
            ? 'Only models of the unit that is piling in can move.'
            : chgMove
              ? 'Only models of the charging unit can move right now.'
              : 'That model belongs to the other player.'
        );
        return;
      }
      if (phase === 'Movement' && !chgMove && !pile && pendingEndPhase === eKey()) {
        setMsg('Movement Phase has ended — resolving opponent reactive Stratagem.');
        return;
      }
      if (phase === 'Movement' && !chgMove && !pile && u.mv && u.mv.locked) {
        setMu(u.id);
        setMsg(u.label + ' has already finished its ' + u.mv.type + ' move this phase.');
        return;
      }
      // 11e Charge Move (03.01 & 11.04): models are checked and moved strictly 1 at a time
      if (chgMove) {
        pickIds([mid], u.id);
        dr.current = { mode: 'move', x0: pt.x, y0: pt.y, lx: pt.x, ly: pt.y, ids: [mid], started: false };
        return;
      }
      if (e.shiftKey) {
        if (mu === u.id) {
          pickIds(ms.indexOf(mid) >= 0 ? ms.filter(function (i) { return i !== mid; }) : ms.concat([mid]), u.id);
        } else {
          pickIds([mid], u.id);
        }
        return;
      }
      var ids = ms.indexOf(mid) >= 0 && mu === u.id ? ms : [mid];
      pickIds(ids, u.id);
      // Do NOT trigger drag preview pathfinding on simple click; wait until pointer moves >= 0.25"
      dr.current = { mode: 'move', x0: pt.x, y0: pt.y, lx: pt.x, ly: pt.y, ids: ids, started: false };
    }

    function pmove(e) {
      var p = toPt(e);
      // Update footer coordinates directly in DOM (0 React re-renders!)
      if (cursorRef.current) {
        cursorRef.current.textContent = 'Cursor: X ' + p.x.toFixed(1) + ', Y ' + p.y.toFixed(1) + '. ';
      }

      // Only update React `hov` state when a placement ghost actually needs it
      var needsGhost = (step !== 'battle' && !!au && turn !== null) || !!dis || !!rsU || !!sporeSeed;
      if (needsGhost) {
        setHov(function (prev) {
          return prev && prev.x === p.x && prev.y === p.y ? prev : p;
        });
      }

      if (!dr.current) return;

      if (dr.current.mode === 'pan') {
        dr.current.cx = e.clientX;
        dr.current.cy = e.clientY;
        if (!rafMoveRef.current) {
          rafMoveRef.current = global.requestAnimationFrame(function () {
            rafMoveRef.current = null;
            var curDr = dr.current;
            if (curDr && curDr.mode === 'pan') {
              var nvx = curDr.vx0 - (curDr.cx - curDr.cx0) * curDr.sx;
              var nvy = curDr.vy0 - (curDr.cy - curDr.cy0) * curDr.sy;
              var nextC = clampCam(curDr.zoom, nvx, nvy);
              camRef.current = nextC;
              setCam(nextC);
            }
          });
        }
        return;
      }

      if (dr.current.mode === 'ruler') {
        var f = toPtF(e);
        dr.current.fx = f.x;
        dr.current.fy = f.y;
        if (!rafMoveRef.current) {
          rafMoveRef.current = global.requestAnimationFrame(function () {
            rafMoveRef.current = null;
            var curDr = dr.current;
            if (curDr && curDr.mode === 'ruler') {
              setRm(function (m) { return m && Object.assign({}, m, { x1: curDr.fx, y1: curDr.fy }); });
            }
          });
        }
        return;
      }

      if (dr.current.lx === p.x && dr.current.ly === p.y) return;
      dr.current.lx = p.x;
      dr.current.ly = p.y;
      if (dr.current.mode === 'move' && !dr.current.started) {
        if (Math.hypot(p.x - dr.current.x0, p.y - dr.current.y0) < 0.08) return;
        dr.current.started = true;
      }
      if (!rafMoveRef.current) {
        rafMoveRef.current = global.requestAnimationFrame(function () {
          rafMoveRef.current = null;
          var curDr = dr.current;
          if (curDr) {
            setPv({ mode: curDr.mode, x0: curDr.x0, y0: curDr.y0, x1: curDr.lx, y1: curDr.ly, ids: curDr.ids, sh: curDr.sh });
          }
        });
      }
    }

    function up(e) {
      if (rafMoveRef.current) {
        global.cancelAnimationFrame(rafMoveRef.current);
        rafMoveRef.current = null;
      }
      var d = dr.current;
      if (!d) return;
      if (d.mode === 'pan') { dr.current = null; setIsPanning(false); return; }
      if (d.mode === 'ruler') { dr.current = null; return; }
      var pile = phase === 'Fight' && pin;
      dr.current = null;
      setPv(function (prev) { return prev ? null : prev; });
      var p = toPt(e);
      var dx = p.x - d.x0;
      var dy = p.y - d.y0;
      if (d.mode === 'box') {
        var xs = [d.x0, p.x].sort(function (a, b) { return a - b; });
        var ys = [d.y0, p.y].sort(function (a, b) { return a - b; });
        if (xs[1] - xs[0] < 0.5 && ys[1] - ys[0] < 0.5) {
          if (!d.sh) pickIds([]);
          return;
        }
        var ins = all.filter(function (m) {
          return m.placed && m.p === (pile ? pin.p : ap) &&
            (!pile || unitOf(m.id).id === pin.uid) &&
            m.x >= xs[0] && m.x <= xs[1] && m.y >= ys[0] && m.y <= ys[1];
        });
        if (!ins.length) return;
        var g = {};
        ins.forEach(function (m) {
          var u = unitOf(m.id);
          (g[u.id] = g[u.id] || []).push(m.id);
        });
        var uid = g[mu] ? mu : Object.keys(g).sort(function (a, b) { return g[b].length - g[a].length; })[0];
        pickIds(d.sh && uid === mu ? Array.from(new Set(ms.concat(g[uid]))) : g[uid], uid);
        return;
      }
      if (!d.started && Math.hypot(dx, dy) < 0.08) return;
      var isChgMove = !!(cg && cg.stage === 'move' && (phase === 'Charge' || cg.heroicMode));
      var why = phase === 'Fight'
        ? pileCheck(d.ids, dx, dy)
        : isChgMove
          ? chargeMoveCheck(d.ids, dx, dy)
          : R.moveCheck(d.ids, dx, dy, null, ctx);
      if (why) { setMsg(why); return; }
      var moveUid = unitOf(d.ids[0]).id;
      setUnits(function (us) {
        return us.map(function (u) {
          return u.id !== moveUid
            ? u
            : Object.assign({}, u, {
                models: u.models.map(function (m) {
                  return d.ids.indexOf(m.id) >= 0 ? Object.assign({}, m, { x: m.x + dx, y: m.y + dy }) : m;
                })
              });
        });
      });
      if (isChgMove) {
        var movedMid = d.ids[0];
        var nextMoved = (cg.movedIds || []).indexOf(movedMid) >= 0
          ? cg.movedIds
          : (cg.movedIds || []).concat([movedMid]);
        var chgUnitNow = units.find(function (z) { return z.id === moveUid; });
        var tgtModelsUp = [];
        (cg.tids || []).forEach(function (tid) {
          var tu0 = units.find(function (z) { return z.id === tid; });
          if (tu0 && tu0.models) {
            tu0.models.forEach(function (tm) { if (tm.placed !== false) tgtModelsUp.push(tm); });
          }
        });
        var unmovedUp = chgUnitNow
          ? (chgUnitNow.models || []).filter(function (m0) { return m0.placed !== false && nextMoved.indexOf(m0.id) < 0; })
          : [];
        if (unmovedUp.length > 1 && tgtModelsUp.length) {
          unmovedUp.sort(function (ma, mb) {
            var da = Math.min.apply(null, tgtModelsUp.map(function (tm) { return G.ed(ma, tm); }));
            var db = Math.min.apply(null, tgtModelsUp.map(function (tm) { return G.ed(mb, tm); }));
            return da - db;
          });
        }
        var nextUnmoved = unmovedUp[0] || null;
        var updatedCg = Object.assign({}, cg, { movedIds: nextMoved });
        cgRef.current = updatedCg;
        setCg(updatedCg);
        if (nextUnmoved) {
          pickIds([nextUnmoved.id], moveUid);
        }
      }
      if (phase === 'Movement' && !isChgMove && R.checkUnitPose11e) {
        var movedU = units.find(function (z) { return z.id === moveUid; });
        if (movedU) {
          var nextMsUp = movedU.models.map(function (m) {
            return d.ids.indexOf(m.id) >= 0 ? Object.assign({}, m, { x: m.x + dx, y: m.y + dy }) : m;
          });
          var pChk = R.checkUnitPose11e(movedU, nextMsUp, ctx);
          setBadB(pChk.badIds || []);
          setMsg(pChk.ok ? '' : ('Still overlapping (' + pChk.msg + ') — drag or rotate to clear red outline.'));
          return;
        }
      }
      setMsg('');
      setBadB([]);
    }

    /* ---- Utility & Faction Ability Actions ---- */

    var previewSpinFaces = function (tape, p, hint) {
      try {
        if (hint && hint.count > 0) {
          return { faces: tape.slice(0, hint.count), label: hint.label || '' };
        }
        if (cb) {
          var a = R.calcAtk(cb, ctx), w = cb.w, r = cb.res || { st: 0 };
          var ti = 0, out = [];
          if (!a || !w) return { faces: tape.slice(0, 3), label: 'Combat Roll' };
          if (r.st === 0) {
            if (/D/i.test(String(w.A)) && !(ai && cb.by === 1) && !r.atkRolled) {
              var fAtk = parseAttackFormula11e(w.A);
              var atkCnt = a.models.length * fAtk.count;
              return { faces: tape.slice(0, atkCnt), label: w.A + ' Attack Dice' };
            }
            var ats = (r.atkRolled && Array.isArray(r.ats))
              ? r.ats
              : a.models.map(function (x) { return Math.max(1, (+w.A || 1) + (x.b || 0)); });
            var total = ats.reduce(function (s, x) { return s + x; }, 0);
            if (a.tor) {
              for (var tw = 0; tw < total; tw++) {
                var vw = tape[ti++];
                if (!R.wndOk(vw, a) && (a.wra || (a.wr1 && vw === 1))) vw = tape[ti++];
                out.push(vw);
              }
              return { faces: out, label: out.length + ' Wound Dice (Torrent)' };
            }
            for (var th = 0; th < total; th++) {
              var vh = tape[ti++];
              if (((a.r1 && vh === 1) || (a.rha && !R.hitOk(vh, a, w))) && !a.ow && !a.indBlind) vh = tape[ti++];
              out.push(vh);
            }
            return { faces: out, label: out.length + ' Hit Dice' };
          }
          if (r.st === 1) {
            var critMin = a.critHit || 6, noCrit = !!(a.ow || a.noCritHit);
            var applyLH = a.lh && (!a.dw || useLH), hits = 0, crit = 0, sus = 0;
            (r.hr || []).forEach(function (x) {
              if (!x.ok) return;
              hits++;
              if (!noCrit && !x.auto && x.v >= critMin) {
                crit++;
                sus += a.shd ? Math.ceil(tape[ti++] / 2) : (a.sh || 0);
              }
            });
            var wCnt = Math.max(0, hits - (applyLH ? crit : 0) + sus);
            for (var wi = 0; wi < wCnt; wi++) {
              var vw2 = tape[ti++];
              if (!R.wndOk(vw2, a) && (a.wra || (a.wr1 && vw2 === 1))) vw2 = tape[ti++];
              out.push(vw2);
            }
            return { faces: out, label: out.length + ' Wound Dice' };
          }
          if (r.st === 2) {
            var isCritW = function (x) { return x.ok && (x.v === 6 || (a.anti && x.v >= a.anti)); };
            var dw = a.dw ? (r.wr || []).filter(isCritW).length : 0;
            var nw = (r.wr || []).filter(function (x) { return x.ok; }).length + (r.lh || 0);
            var sCnt = Math.max(0, nw - dw);
            for (var si = 0; si < sCnt; si++) {
              var sv0 = tape[ti++];
              if (a.sr1 && sv0 === 1) sv0 = tape[ti++];
              out.push(sv0);
            }
            return { faces: out, label: out.length + ' Save Dice' };
          }
          if (r.st === 3) {
            var failedCnt = (r.sr || []).filter(function (x) { return !x.ok; }).length;
            var fDmg = parseAttackFormula11e(w.D);
            var dCnt = failedCnt * fDmg.count + (r.dw || 0) * (a.usd6 ? 1 : fDmg.count) + (a.hz ? (a.hzt > 1 ? a.models.length : 1) : 0);
            return { faces: tape.slice(0, Math.max(1, dCnt)), label: 'Damage / Hazard Dice' };
          }
        }
        if (cgModalOpen && cg) {
          return { faces: [tape[0], tape[1]], label: '2D6 Charge Roll' };
        }
        if (step === 'roll' || (step === 'deploy' && turn === null)) {
          return {
            faces: [tape[0], tape[1]],
            kind: 'rolloff',
            label: step === 'roll' ? 'Deployment Roll-Off (A vs B)' : 'First-Turn Roll-Off (A vs B)'
          };
        }
        if (step === 'battle' && phase === 'Movement') {
          var drAdv = mvUnit && arm[mvUnit.p] && arm[mvUnit.p].f === 'drukhari' && empOn(mvUnit) && tape[0] <= 3;
          return { faces: [drAdv ? tape[1] : tape[0]], label: '1D6 Advance Roll' };
        }
        if (step === 'battle' && phase === 'Command') {
          var bsU = mvUnit || units.find(function (x) { return R.needsBattleshock11e && R.needsBattleshock11e(x, ctx); });
          var bsCnt = (bsU && R.battleshockDiceCount11e) ? R.battleshockDiceCount11e(bsU, ctx) : 2;
          return { faces: tape.slice(0, bsCnt), label: bsCnt + 'D6 Battle-shock Test' };
        }
      } catch (_) {}
      return { faces: tape.slice(0, 2), label: 'Rolling Dice' };
    };

    var spin = function (fn, p, hint) {
      if (fx) return;
      var tape = R.generateCryptoD6s ? R.generateCryptoD6s(160) : null;
      if (typeof global.matchMedia === 'function' && global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        if (R.withDiceTape && tape) return R.withDiceTape(tape, p, fn);
        return fn();
      }
      var useTray = !!(WH.diceTray && WH.diceTray.getMode() === 'tray' && !(ai && p === 1));
      var prev = tape ? previewSpinFaces(tape, p, hint) : { faces: [1, 6], label: '' };
      var faces = (prev.faces && prev.faces.length) ? prev.faces : (tape ? tape.slice(0, 2) : [1, 6]);
      var classic3 = R.generateCryptoD6s ? R.generateCryptoD6s(3) : [1, 3, 6];
      setFxF(useTray ? faces : classic3);
      setFx({
        fn: fn,
        p: p,
        tape: tape,
        faces: faces,
        kind: (hint && hint.kind) || prev.kind || '',
        label: prev.label || '',
        useTray: useTray,
        _done: false
      });
    };

    var queueMW = function (it) {
      var list = (it || []).filter(function (e) { return e.q && e.q.length; });
      if (list.length) setAl({ uid: list[0].uid, q: list[0].q, forced: false, pq: list.slice(1) });
    };

    var useS = function (p, n, uid) {
      var id = uid ? (typeof uid === 'string' ? uid : uid.id) : null;
      var nxSu = Object.assign({}, suRef.current || su);
      nxSu[R.stratKey(p, n, ctx)] = true;
      if (id) nxSu[R.stratUnitKey(p, id, ctx)] = true;
      suRef.current = nxSu;
      setSu(nxSu);
      if (!id) return;
      var targetU = (unitsRef.current || units).find(function (z) { return z.id === id; });
      if (!targetU || targetU.p !== p) return;

      var sideNow = (arm && arm[p]) || {};
      if (R.consumeTacticalLeader11e && R.consumeTacticalLeader11e(p, targetU, n, ctx, upd, patchU)) {
        return;
      }
      if (sideNow.f === 'imperialknights' && targetU.name === 'Canis Rex' && targetU.freebladeTurn !== tNoVal) {
        targetU.freebladeTurn = tNoVal;
        patchU(targetU.id, function (q) { return Object.assign({}, q, { freebladeTurn: tNoVal }); });
        return;
      }
      if (sideNow.f === 'votann') {
        if ((n === 'ow' || n === 'hi') && (targetU.name === 'Memnyr Strategist' || targetU.ldr === 'Memnyr Strategist') && targetU.memnyrPredRound !== bt.round) {
          targetU.memnyrPredRound = bt.round;
          patchU(targetU.id, function (q) { return Object.assign({}, q, { memnyrPredRound: bt.round }); });
          return;
        }
        var nearUthar = sideNow.utharGrimRound !== bt.round && (unitsRef.current || units).some(function (z) {
          return z && z.p === p && z.status === 'placed' && z.name === 'Ûthar the Destined' &&
            (z.id === targetU.id || (R.edU && R.edU(z, targetU, ctx) <= 12 + 1e-9));
        });
        if (nearUthar) {
          sideNow.utharGrimRound = bt.round;
          upd(p, function (x) { return Object.assign({}, x, { utharGrimRound: bt.round }); });
          return;
        }
      }
      if (sideNow.f === 'worldeaters' && !/\bBlood Legions\b/i.test(targetU.kw || '') && sideNow.dpSlaughterRound !== bt.round) {
        var nearDp = (unitsRef.current || units).some(function (z) {
          return z && z.p === p && z.status === 'placed' && z.name === 'Daemon Prince of Khorne' &&
            (z.id === targetU.id || (R.edU && R.edU(z, targetU, ctx) <= 12 + 1e-9));
        });
        if (nearDp) {
          sideNow.dpSlaughterRound = bt.round;
          upd(p, function (x) { return Object.assign({}, x, { dpSlaughterRound: bt.round }); });
          return;
        }
      }

      // Consume at most ONE discount source per stratagem activation (self-ability -> Creed -> Hive Tyrant)
      var isSmCap = !!(WH.smCombined && WH.smCombined.isChapter && WH.smCombined.isChapter(sideNow.f) &&
        (/^Captain\b/.test(targetU.name || '') || /^Captain\b/.test(targetU.ldr || '') || /\bChapter Master\b/i.test(targetU.kw || '')));
      var selfDiscount = !targetU.freeStratUsed && (
        isSmCap ||
        /^(Commander Farsight|Kroot War Shaper|Grand Master|Grand Master in Nemesis Dreadknight)$/.test(targetU.name || '') ||
        /^(Commander Farsight|Kroot War Shaper|Grand Master)$/.test(targetU.ldr || '') ||
        (n === 'hi' && (targetU.name === 'Hyperadapted Raveners' || targetU.ldr === 'Hyperadapted Raveners' || targetU.name === "Von Ryan's Leapers"))
      );
      if (selfDiscount) {
        patchU(targetU.id, function (q) { return Object.assign({}, q, { freeStratUsed: true }); });
        return;
      }
      var creed = (unitsRef.current || units).find(function (z) {
        return z.p === p && z.status === 'placed' && z.creedRound !== bt.round &&
          (z.name === 'Ursula Creed' || z.ldr === 'Ursula Creed') &&
          R.edU && R.edU(z, targetU, ctx) <= 12 + 1e-9;
      });
      if (creed) {
        patchU(creed.id, function (q) { return Object.assign({}, q, { creedRound: bt.round }); });
        return;
      }
      var tyrant = (unitsRef.current || units).find(function (z) {
        return z.p === p && z.status === 'placed' && z.willRound !== bt.round &&
          /^(Hive Tyrant|Winged Hive Tyrant)$/.test(z.name || '') &&
          R.edU && R.edU(z, targetU, ctx) <= 12 + 1e-9;
      });
      if (tyrant) {
        patchU(tyrant.id, function (q) { return Object.assign({}, q, { willRound: bt.round }); });
      }
    };

    var spendCp = function (p, amt) {
      var cur = cpRef.current || cp;
      var nx = cur.map(function (y, j) { return j === p ? Math.max(0, y - amt) : y; });
      cpRef.current = nx;
      setCp(nx);
    };

    var pgain = function (p, n, why) {
      if (arm[p] && arm[p].f === 'drukhari') {
        setPain(function (a) { return a.map(function (v, i) { return i === p ? v + n : v; }); });
        say(pl(p) + ' gains ' + n + ' Pain Token (' + why + ').');
      }
    };

    var lordOnBoard = function (p, usList) {
      var list = usList || units;
      if (R.hasBonusCommandCp11e) return R.hasBonusCommandCp11e(p, list, arm);
      return list.some(function (z) {
        return z.p === p && z.status === 'placed' && z.models.some(function (m) {
          return m.n === 'Lord Solar Leontus' || m.n === 'Trajann Valoris' || m.n === 'The Swarmlord';
        });
      });
    };

    function runGretchinCP(p, usList) {
      var list = usList || units;
      var gained = 0;
      list
        .filter(function (u) {
          return u.p === p && u.status === 'placed' && u.name === 'Gretchin' && u.models.length && !u.bs &&
            u.models.some(function (m) { return terrain.obj.some(function (o) { return M.objIn(m, o, terrain); }); });
        })
        .forEach(function (u) {
          var v = R.r6();
          var ok = v >= 4;
          if (ok) gained++;
          say(pl(p) + ': Thievin\u2019 Scavengers (' + u.label + ' on Objective): rolled ' + v + (ok ? ' (4+): +1 CP!' : ' (needs 4+): no CP.'));
        });
      if (gained) setCp(function (c) { return c.map(function (v, i) { return i === p ? v + gained : v; }); });
    }

    function ctrl() {
      return M.computeObjectiveControl({
        units: units,
        objectives: terrain.obj,
        terrain: terrain,
        sticky: stk,
        ocOfModel: function (u, m) { return R.ocU(u, m, ctx); }
      });
    }

    function isAfflicted(t) {
      if (!t || t.status !== 'placed') return false;
      var dgHooks = R.getFactionHooks ? R.getFactionHooks('deathguard') : null;
      if (dgHooks && typeof dgHooks.isAfflicted === 'function' && AI.mkFactionHookCtx) {
        return !!dgHooks.isAfflicted(t, AI.mkFactionHookCtx(ctx));
      }
      return false;
    }

    /* ---- Healing & Faction Actions ---- */

    function healModel(u, amt, pred) {
      var check = pred || function () { return true; };
      var best = null;
      u.models.forEach(function (m) {
        var mx = m.mx != null ? m.mx : R.Wof(u, m.j);
        var w = m.w != null ? m.w : mx;
        if (mx > 1 && check(m) && w < mx && (!best || mx - w > best.mx - best.w)) {
          best = { m: m, mx: mx, w: w };
        }
      });
      if (!best) return 0;
      var nw = Math.min(best.mx, best.w + amt);
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          models: x.models.map(function (m) { return m.id === best.m.id ? Object.assign({}, m, { w: nw }) : m; })
        });
      });
      return nw - best.w;
    }

    function resurrectModels(u, count, AL) {
      var list = AL || all;
      var alive = u.models.filter(function (m) { return !m.ld && m.placed; });
      var bgStart = u.n - (u.ln || 0);
      var need = Math.min(count, bgStart - u.models.filter(function (m) { return !m.ld; }).length);
      if (need <= 0 || !alive.length) return 0;

      var enemy = list.filter(function (o) { return o.placed && o.p !== u.p; });
      var own = new Set(u.models.map(function (m) { return m.id; }));
      var freq = {};
      var sig = function (m) { return (m.wpn || []).join(','); };
      alive.forEach(function (m) { freq[sig(m)] = (freq[sig(m)] || 0) + 1; });
      var tpl = alive.reduce(function (b, m) { return freq[sig(m)] > freq[sig(b)] ? m : b; }, alive[0]);
      var added = [];
      var others = list.filter(function (o) { return o.placed && !own.has(o.id); });
      var used = new Set(own);
      var nid = function () {
        for (var j = 0; j < 60; j++) {
          var id = u.id + '-m' + j;
          if (!used.has(id)) { used.add(id); return { id: id, j: j }; }
        }
        return { id: u.id + '-r' + used.size, j: used.size };
      };

      for (var k = 0; k < need; k++) {
        var q = null;
        var cur = u.models.concat(added).filter(function (m) { return m.placed; });
        var sources = cur.filter(function (m) { return !m.ld; });
        outer: for (var si = 0; si < sources.length; si++) {
          var s = sources[si];
          for (var a = 0; a < 360; a += 30) {
            var ds = [1.5, 1.75, 2];
            for (var di = 0; di < ds.length; di++) {
              var d = ds[di];
              var t = { x: s.x + Math.cos(a * Math.PI / 180) * d, y: s.y + Math.sin(a * Math.PI / 180) * d };
              var r = tpl.r;
              if (t.x < r || t.x > board.W - r || t.y < r || t.y > board.H - r ||
                  G.hitW(t, t, r, terrain) ||
                  others.concat(cur).some(function (o) { return G.ovl(o, Object.assign({}, t, { r: r })); }) ||
                  enemy.some(function (o) { return G.inER(o, Object.assign({}, t, { r: r })); })) {
                continue;
              }
              if (G.coh(cur.concat([Object.assign({}, t, { r: r })])).ok) {
                q = t;
                break outer;
              }
            }
          }
        }
        if (!q) break;
        var copy = Object.assign({}, tpl);
        delete copy.w;
        var idObj = nid();
        added.push(Object.assign(copy, {
          id: idObj.id,
          j: idObj.j,
          n: /\d+$/.test(tpl.n) ? tpl.n.replace(/\d+$/, String(idObj.j + 1)) : tpl.n,
          placed: true,
          x: q.x,
          y: q.y
        }));
      }
      if (added.length) patchU(u.id, function (x) { return Object.assign({}, x, { models: x.models.concat(added) }); });
      return added.length;
    }

    function engAct(x, t) {
      var n = R.rx('D3').t;
      var h = healModel(t, n);
      patchU(t.id, function (y) { return Object.assign({}, y, { engInv: tNoVal }); });
      patchU(x.id, function (y) { return Object.assign({}, y, { eb: tNoVal }); });
      say(pl(x.p) + ': Omnissiah\u2019s Blessing (' + x.label + ') on ' + t.label + ': D3 = ' + n + ', heals ' + h + ' wounds and grants a 4+ Invulnerable Save.');
      return h;
    }

    function mekAct(x, t) {
      var n = R.rx('D3').t;
      var h = healModel(t, n);
      patchU(t.id, function (y) { return Object.assign({}, y, { mekBuff: tNoVal }); });
      patchU(x.id, function (y) { return Object.assign({}, y, { mkn: tNoVal }); });
      say(pl(x.p) + ': Mekaniak (' + x.label + ') on ' + t.label + ': D3 = ' + n + ', heals ' + h + ' wounds and gives +1 to Hit.');
      return h;
    }

    function surgRes(x) {
      var n = resurrectModels(x, 1);
      patchU(x.id, function (y) { return Object.assign({}, y, { sr: tNoVal }); });
      say(pl(x.p) + ': Tainted Narthecium (' + x.label + '): ' + (n ? '1 destroyed Plague Marine returns.' : 'no legal spot to return a model.'));
      return n;
    }

    function surgHeal(x, t) {
      var h = healModel(t, 3, function (m) { return t.ldr ? m.ld : true; });
      patchU(x.id, function (y) { return Object.assign({}, y, { sh2: tNoVal }); });
      say(pl(x.p) + ': Diseased Healing (' + x.label + ') on ' + t.label + ': heals ' + h + ' wounds.');
      return h;
    }

    function mediAct(x) {
      var n = R.rx('D3').t + (x.mult === 2 ? 1 : 0);
      var r = resurrectModels(x, n);
      patchU(x.id, function (y) { return Object.assign({}, y, { mp: tNoVal }); });
      say(pl(x.p) + ': Death Korps Medi-pack (' + x.label + '): ' + n + ' models may return, ' + r + ' placed.');
      return r;
    }

    function rwAct(x) {
      patchU(x.id, function (y) { return Object.assign({}, y, { rw: true, rwActive: { n: tNoVal, ph: bt.ph } }); });
      say(pl(x.p) + ': ' + x.label + ' uses Resolute Will: Feel No Pain 4+ until the end of this phase.');
    }

    function dronesAct(x) {
      var n = R.rx('D3').t + 1;
      var h = healModel(x, n);
      spendCp(x.p, 1);
      say(pl(x.p) + ' spends 1 CP: Automated Repair Drones on ' + x.label + ': D3+1 = ' + n + ', heals ' + h + ' wounds.');
      return h;
    }

    function vigilAct(x) {
      var r = resurrectModels(x, 1);
      patchU(x.id, function (y) { return Object.assign({}, y, { vu: true }); });
      spendCp(x.p, 1);
      say(pl(x.p) + ' spends 1 CP: Vigil Unending on ' + x.label + ': ' + (r ? '1 destroyed model returns.' : 'no legal spot to return a model.'));
      return r;
    }

    /* ---- Grey Knights Interactive Actions ---- */

    function gkGateLimit() {
      return cfg.points >= 2000 ? 3 : cfg.points >= 1000 ? 2 : 1;
    }

    function gatePickup(u, isPrescient) {
      if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return false;
      if (R.eng && R.eng(u, ctx)) {
        setMsg(u.label + ' is within Engagement Range and cannot use ' + (isPrescient ? 'Prescient Redeployment' : 'Gate of Infinity') + '.');
        return false;
      }
      if (isPrescient) {
        if (gkGate.prescientTNo === tNoVal) {
          setMsg('Prescient Redeployment has already been used this turn.');
          return false;
        }
        setGkGate(function (g) { return Object.assign({}, g, { prescientTNo: tNoVal }); });
      } else {
        var usedNow = gkGate.tNo === tNoVal ? gkGate.count : 0;
        var lim = gkGateLimit();
        if (usedNow >= lim) {
          setMsg('Gate of Infinity limit reached (' + lim + ' unit' + (lim > 1 ? 's' : '') + ' at ' + cfg.points + ' pts).');
          return false;
        }
        setGkGate(function (g) {
          return Object.assign({}, g, { tNo: tNoVal, count: (g.tNo === tNoVal ? g.count : 0) + 1 });
        });
      }
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          status: 'reserves',
          repositioned: true,
          mv: null,
          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
        });
      });
      if (mu === u.id) { setMu(null); pickIds([]); }
      setMsg('');
      say(pl(u.p) + ': ' + (isPrescient ? 'Prescient Redeployment (Augurium Task Force)' : 'Gate of Infinity') +
        ' — ' + u.label + ' vanishes into Strategic Reserves (Deep Strike next turn).');
      return true;
    }

    function gkNarthAct(x) {
      var n = resurrectModels(x, 1);
      patchU(x.id, function (y) { return Object.assign({}, y, { gkNarth: tNoVal }); });
      say(pl(x.p) + ': Apothecary Narthecium (' + x.label + '): ' + (n ? '1 destroyed model returns.' : 'no legal spot to return a model.'));
      return n;
    }

    function gkTechAct(x, t) {
      var n = R.rx('D3').t;
      var h = healModel(t, n);
      patchU(t.id, function (y) { return Object.assign({}, y, { techBuff: tNoVal }); });
      patchU(x.id, function (y) { return Object.assign({}, y, { gkTech: tNoVal }); });
      say(pl(x.p) + ': Blessing of the Omnissiah (' + x.label + ') on ' + t.label + ': D3 = ' + n + ', heals ' + h + ' wounds and grants +1 to Hit.');
      return h;
    }

    function gkRhinoHeal(x) {
      var h = healModel(x, 1);
      patchU(x.id, function (y) { return Object.assign({}, y, { gkSelfRep: tNoVal }); });
      say(pl(x.p) + ': Self-Repair (' + x.label + '): heals ' + h + ' wound.');
      return h;
    }

    function gkLitanyAct(chaplainUnit, targetUnit) {
      if (!chaplainUnit || !targetUnit) return false;
      patchU(chaplainUnit.id, function (y) { return Object.assign({}, y, { litanyUsed: true }); });
      patchU(targetUnit.id, function (y) { return Object.assign({}, y, { bs: false }); });
      say(pl(chaplainUnit.p) + ': Litanies of Sanctity (' + chaplainUnit.label + '): clears Battle-shock from ' + targetUnit.label + '!');
      return true;
    }

    function runPostShootMove(u, opts) {
      var o = opts || {};
      var E = units.filter(function (t) { return t.p !== u.p && t.status === 'placed' && (t.models || []).length; });
      if (o.requireEnemy && !E.length) return null;
      var c = G.cen(u);
      var own = u.models.map(function (m) { return m.id; });
      var targetPt = null;
      if (o.towardEnemy && E.length) {
        var nearE = E.reduce(function (b, t) { return !b || G.dist(c, G.cen(t)) < G.dist(c, G.cen(b)) ? t : b; }, null);
        targetPt = G.cen(nearE);
      } else if (o.preferOpenObj) {
        var cc0 = ctrl();
        var openO = (terrain.obj || []).find(function (ob0, idx) { return !cc0[idx] || cc0[idx].h !== u.p; });
        if (openO && G.dist(c, openO) <= (o.maxDist || 6) + 4) targetPt = openO;
      }
      var bx = targetPt
        ? Math.atan2(targetPt.y - c.y, targetPt.x - c.x)
        : (E.length
            ? (function () {
                var nearestE = E.reduce(function (b, t) { return !b || G.dist(c, G.cen(t)) < G.dist(c, G.cen(b)) ? t : b; }, null);
                return Math.atan2(c.y - G.cen(nearestE).y, c.x - G.cen(nearestE).x);
              })()
            : 0);
      var deltas = o.deltas || [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6];
      var maxDist = o.maxDist || 6;
      var pickPos = null;
      for (var di = 0; di < deltas.length; di++) {
        for (var L = maxDist; L >= 1; L--) {
          var ms2 = u.models.map(function (m) {
            return Object.assign({}, m, { x: m.x + Math.cos(bx + deltas[di]) * L, y: m.y + Math.sin(bx + deltas[di]) * L });
          });
          if (ms2.some(function (m) {
            return m.x < m.r || m.x > board.W - m.r || m.y < m.r || m.y > board.H - m.r ||
              (o.checkWalls !== false && G.hitW && G.hitW(m, m, m.r, terrain)) ||
              all.some(function (other) { return other.placed && own.indexOf(other.id) < 0 && (G.ovl(other, m) || (other.p !== u.p && G.inER(other, m))); });
          })) continue;
          if (G.coh && !G.coh(ms2).ok) continue;
          var hid = !!o.preferHide && E.every(function (t) { return !G.los(Object.assign({}, u, { models: ms2 }), t, tNoVal, terrain); });
          if (!pickPos || (hid && !pickPos.hid)) pickPos = { ms: ms2, hid: hid, L: L };
          break;
        }
        if (pickPos && (!o.preferHide || pickPos.hid)) break;
      }
      return pickPos;
    }

    function gkInterceptMove(u) {
      if (!u || u.gkIntMoved || (R.eng && R.eng(u, ctx))) return false;
      var echojump = arm[u.p] && arm[u.p].f === 'greyknights' && hasDet(u.p, 'Immaterial Interdiction');
      var maxDist = echojump ? (R.r6() + 1) : 6;
      var pickPos = runPostShootMove(u, { maxDist: maxDist, towardEnemy: echojump, preferOpenObj: !echojump, preferHide: !echojump });
      if (!pickPos) {
        setMsg('No legal space for ' + (echojump ? 'Echojump' : 'Personal Teleporters') + ' move.');
        return false;
      }
      patchU(u.id, function (x) {
        return Object.assign({}, x, { gkIntMoved: true, cd: echojump ? x.cd : true, models: pickPos.ms });
      });
      say(pl(u.p) + ': ' + u.label + ' uses ' +
        (echojump ? 'Echojump (Immaterial Interdiction, D6+1 = ' + maxDist + '")' : 'Personal Teleporters (6")') +
        ' and relocates ' + pickPos.L + ' Units' + (echojump ? ' (may still Charge!).' : ' (cannot Charge this turn).'));
      checkTunnelsAndSpores(u, pickPos.ms);
      return true;
    }

    function gkMightAct(u) {
      if (!u || u.gkMightUsed) return false;
      patchU(u.id, function (x) { return Object.assign({}, x, { gkMightUsed: true, gkMightTurn: tNoVal }); });
      say(pl(u.p) + ': ' + u.label + ' activates Might of Titan (once per battle: +3 Attacks and +3 Strength in melee this phase!).');
      return true;
    }

    function gkHammerAct(u, t) {
      if (!u || !t || u.gkHammerTurn === tNoVal) return false;
      var v = R.r6();
      var mw = v === 6 ? (R.rx('D3').t + 3) : v >= 4 ? R.rx('D3').t : v >= 2 ? 1 : 0;
      patchU(u.id, function (x) { return Object.assign({}, x, { gkHammerTurn: tNoVal }); });
      say(pl(u.p) + ': Hammer Aflame (' + u.label + ') on ' + t.label + ': 1D6 = ' + v + ' -> ' + (mw ? mw + ' Mortal Wound(s)!' : 'no effect.'));
      if (mw) queueMW([{ uid: t.id, q: Array(mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
      return mw;
    }

    function tally(x) {
      var a = R.r6(), b = R.r6(), ok = a + b >= 7;
      patchU(x.id, function (q) { return Object.assign({}, q, { sfc: tNoVal }); });
      if (ok) setCp(function (c) { return c.map(function (y, i) { return i === x.p ? y + 1 : y; }); });
      say(pl(x.p) + ': The Seven-fold Chant (' + x.label + '): 2D6 = ' + a + ' + ' + b + ' = ' + (a + b) + (ok ? '. +1 CP.' : '. Needs 7+, no CP.'));
      return { a: a, b: b, ok: ok };
    }

    function hostPlagues(x, AL) {
      var list = AL || all;
      var out = [], it = [];
      var mm = list.filter(function (m) { return m.placed && x.models.some(function (z) { return z.id === m.id; }); });
      units
        .filter(function (t) {
          return t.p !== x.p && t.status === 'placed' && t.models.length &&
            mm.some(function (m) {
              return list.some(function (o) { return o.placed && t.models.some(function (z) { return z.id === o.id; }) && G.ed(m, o) <= 6; });
            });
        })
        .forEach(function (t) {
          var v = R.r6();
          var af = isAfflicted(t);
          var s = v + (af ? 1 : 0);
          var tx = t.label + ': rolled ' + v + (af ? ' +1 (Afflicted)' : '') + ' = ' + s;
          if (s >= 3) {
            var n = R.rx('D3').t;
            it.push({ uid: t.id, q: Array(n).fill({ dmg: 1, cap1: false, isMW: true }) });
            out.push(tx + ', ' + n + ' Mortal Wounds');
          } else {
            out.push(tx + ', no effect');
          }
        });
      patchU(x.id, function (q) { return Object.assign({}, q, { hop: tNoVal }); });
      say(pl(x.p) + ': Host of Plagues (' + x.label + '): ' + (out.join('; ') || 'no enemy unit within 6 Units') + '.');
      queueMW(it);
      out.q = it.length;
      return out;
    }

    function eater(u, t) {
      var v = R.r6();
      var n = v === 6 ? R.rx('D6').t : R.rx('D3').t;
      patchU(u.id, function (q) { return Object.assign({}, q, { ep2: tNoVal }); });
      say(pl(u.p) + ': Eater Plague (' + u.label + ') on ' + t.label + ': 1D6 = ' + v + ', ' + n + ' Mortal Wounds.');
      queueMW([{ uid: t.id, q: Array(n).fill({ dmg: 1, cap1: false, isMW: true }) }]);
    }

    function bombard(u, t) {
      patchU(t.id, function (q) { return Object.assign({}, q, { bbm: { p: u.p, n: tNoVal } }); });
      patchU(u.id, function (q) { return Object.assign({}, q, { bbu: tNoVal }); });
      say(pl(u.p) + ': Blight Bombardment (' + u.label + ') marks ' + t.label + '.');
    }

    function empower(x) {
      if (pain[ap] < 1) return;
      setPain(function (a) { return a.map(function (v, i) { return i === ap ? v - 1 : v; }); });
      patchU(x.id, function (q) { return Object.assign({}, q, { emp: eKey() }); });
      say(pl(ap) + ' spends 1 Pain Token: ' + x.label + ' is Empowered until the end of the phase.');
      if (units.some(function (z) {
        return z.p === ap && z.status === 'placed' && z.name === 'Cronos' &&
          z.models.some(function (m) { return x.models.some(function (o) { return G.ed(m, o) <= 9; }); });
      })) {
        var v = R.r6();
        say('Pain Parasite (Cronos within 9 Units): rolled ' + v + (v >= 4 ? ', refunds 1 Pain Token.' : ', no refund.'));
        if (v >= 4) setPain(function (a) { return a.map(function (q, i) { return i === ap ? q + 1 : q; }); });
      }
    }

    function pounce(u) {
      spendCp(u.p, 1);
      patchU(u.id, function (x) { return Object.assign({}, x, { mv: Object.assign({}, x.mv, { type: 'Assault Disembark' }) }); });
      say(pl(u.p) + ' spends 1 CP: Pounce on the Prey. ' + u.label + ' may declare a Charge this turn.');
    }

    function winged(u) {
      if (!u || (R.eng && R.eng(u, ctx))) return false;
      var pickPos = runPostShootMove(u, { maxDist: 6, requireEnemy: true, preferHide: true, checkWalls: false, deltas: [0, 0.8, -0.8, 1.6, -1.6] });
      if (!pickPos) return false;
      patchU(u.id, function (x) { return Object.assign({}, x, { ws: true, models: pickPos.ms }); });
      say(pl(u.p) + ': ' + u.label + ' uses ' + (/Heavy/.test(u.name) ? 'Winged Strike' : 'Airborne Evasion') + ' and moves ' + pickPos.L + ' Units away.');
      checkTunnelsAndSpores(u, pickPos.ms);
      return true;
    }

    function thrillAct(u) {
      if (!u || u.thrillUsed) return;
      patchU(u.id, function (x) { return Object.assign({}, x, { thrillUsed: true, thrillTurn: tNoVal }); });
      say(pl(u.p) + ': ' + u.label + ' activates Thrilling Spectacle (once per battle: 3+ Invuln, A12 & AP -4).');
    }

    function novaAct(u) {
      if (!u || u.novaUsed) return;
      patchU(u.id, function (x) { return Object.assign({}, x, { novaUsed: true, novaTurn: tNoVal }); });
      say(pl(u.p) + ': ' + u.label + ' activates Nova Charge (once per battle: ranged Devastating Wounds).');
    }

    function bsRoll(u, opts) {
      var o = opts || {};
      var liveC = buildCtx();
      if (ai && u && u.p === 1 && phase === 'Command' && ap === 1 && !o.skipTested &&
          WH.aiStrats && typeof WH.aiStrats.tryAiInsaneBravery === 'function') {
        var ibRes = WH.aiStrats.tryAiInsaneBravery(u, uiState, liveC, uiActions);
        if (ibRes) return ibRes;
      }
      var diceCnt = R.battleshockDiceCount11e ? R.battleshockDiceCount11e(u, liveC) : 2;
      var a = R.r6();
      var b = R.r6();
      var c = diceCnt >= 3 ? R.r6() : 0;
      var mod = R.battleshockMod11e ? R.battleshockMod11e(u, liveC, o) : (+(o.mod || 0));
      var tot = a + b + c + mod;
      var ld = R.Ldn(u, liveC);
      var pass = tot >= ld;
      var diceArr = diceCnt >= 3 ? [a, b, c] : [a, b];
      var trRec = { a: a, b: b, c: diceCnt >= 3 ? c : null, dice: diceArr, mod: mod, tot: tot, pass: pass };
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          tested: o.skipTested ? x.tested : true,
          tr: o.skipTested ? x.tr : trRec,
          bs: !pass
        });
      });
      var rollLabel = (diceCnt >= 3 ? '3D6 (Synapse)' : '2D6') + ' = ' + diceArr.join(' + ') +
        (mod ? ' ' + (mod > 0 ? '+' : '\u2212') + ' ' + Math.abs(mod) : '') + ' = ' + tot;
      say(pl(u.p) + ': ' + u.label + (o.label ? ' (' + o.label + ')' : '') +
        ' Battleshock test: ' + rollLabel + ' vs Ld ' + ld + '. ' + (pass ? 'Passed.' : 'Failed: Battleshocked (0 OC).'));
      if (!pass && ai && u && u.p === 1 && phase === 'Command' && ap === 1 && !o.skipTested &&
          WH.aiStrats && typeof WH.aiStrats.tryAiBattleshockReroll === 'function') {
        trRec = WH.aiStrats.tryAiBattleshockReroll(u, trRec, uiState, buildCtx(), uiActions) || trRec;
        pass = !!trRec.pass;
      }
      if (!pass) pgain(1 - u.p, 1, 'enemy failed Battleshock');
      return trRec;
    }

    function reBs(u, k) {
      var cost = R.stratCost11e(u.p, u.id, 1, ctx, 'rr');
      if (cp[u.p] < cost || !R.canS(u.p, 'rr', u.id, ctx, true)) return;
      var t = u.tr;
      if (!t) return;
      var d = R.r6();
      var a = k === 1 ? d : t.a;
      var b = k === 2 ? d : t.b;
      var c = t.c != null ? (k === 3 ? d : t.c) : null;
      var mod = t.mod || 0;
      var tot = a + b + (c != null ? c : 0) + mod;
      var pass = tot >= R.Ldn(u, ctx);
      var diceArr = c != null ? [a, b, c] : [a, b];
      spendCp(u.p, cost);
      useS(u.p, 'rr', u.id);
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          tr: { a: a, b: b, c: c, dice: diceArr, mod: mod, tot: tot, rr: true, pass: pass },
          bs: !pass
        });
      });
      say(pl(u.p) + ' spends ' + cost + ' CP: Command Re-Roll of Battleshock die ' + k + ' for ' + u.label + ': ' + tot + '. ' + (pass ? 'Passed.' : 'Failed.'));
    }

    /* ---- Tyranids Interactive & AI Actions ---- */

    function shadowAct(pIdx) {
      var p = pIdx != null ? pIdx : ap;
      if (!arm[p] || arm[p].f !== 'tyranids' || shadowUsed[p]) return null;
      setShadowUsed(function (s) { return s.map(function (v, i) { return i === p ? true : v; }); });
      var liveList = unitsRef.current || units;
      var enemies = liveList.filter(function (x) {
        return x.p !== p && x.status === 'placed' && (x.models || []).length && !isNaN(R.Ldn(x, ctx));
      });
      var lines = [];
      var dice = [];
      enemies.forEach(function (eu) {
        var r = bsRoll(eu, { shadowBy: p, skipTested: true, label: 'Shadow in the Warp' });
        dice.push({ l: 'Shadow in the Warp: ' + eu.label, v: r.dice, ok: r.pass });
        lines.push(
          eu.label + ': rolled ' + r.dice.join(' + ') +
          (r.mod ? ' \u2212 ' + Math.abs(r.mod) : '') + ' = ' + r.tot + ' vs Ld ' + R.Ldn(eu, ctx) +
          (r.pass ? ' (passed).' : ' (FAILED \u2014 Battle-shocked!).')
        );
      });
      if (!lines.length) lines.push('Shadow in the Warp unleashed (no eligible enemy units on board).');
      say(pl(p) + ' unleashes SHADOW IN THE WARP! ' + enemies.length + ' enemy unit(s) tested.');
      return { lines: lines, dice: dice };
    }

    function oldOneEyeHeal(u) {
      if (!u || u.ooeHeal === tNoVal) return 0;
      var n = R.rx('D3').t;
      var h = healModel(u, n);
      patchU(u.id, function (y) { return Object.assign({}, y, { ooeHeal: tNoVal }); });
      say(pl(u.p) + ': Regenerating Monstrosity (' + u.label + '): D3 = ' + n + ', heals ' + h + ' wound(s).');
      return h;
    }

    function tervigonSpawn(terv, gaunts) {
      if (!terv || !gaunts || terv.tervSpawn === tNoVal) return 0;
      var n = R.rx('D3').t + 3;
      var r = resurrectModels(gaunts, n);
      patchU(terv.id, function (y) { return Object.assign({}, y, { tervSpawn: tNoVal }); });
      say(pl(terv.p) + ': Spawn Termagants (' + terv.label + ' \u2192 ' + gaunts.label + '): D3+3 = ' + n + ', ' + r + ' model(s) returned.');
      return r;
    }

    function harvesterRegen(harv, target, mode) {
      if (!harv || !target || harv.harvUsed === tNoVal) return 0;
      var res = 0;
      if (mode === 'endless' && /Endless Multitudes/i.test(target.kw || '')) {
        var cnt = R.rx('D3').t + 1;
        res = resurrectModels(target, cnt);
        say(pl(harv.p) + ': Feed the Swarm (' + harv.label + ' \u2192 ' + target.label + '): returns ' + res + ' of ' + cnt + ' Endless Multitudes model(s).');
      } else if (mode === 'revive1' && /Infantry/i.test(target.kw || '') && R.Wof(target, 0) <= 4) {
        res = resurrectModels(target, 1);
        say(pl(harv.p) + ': Feed the Swarm (' + harv.label + ' \u2192 ' + target.label + '): ' + (res ? '1 destroyed Infantry model returns.' : 'no legal spot.'));
      } else {
        res = healModel(target, 3);
        say(pl(harv.p) + ': Feed the Swarm (' + harv.label + ' \u2192 ' + target.label + '): heals ' + res + ' wound(s).');
      }
      patchU(harv.id, function (y) { return Object.assign({}, y, { harvUsed: tNoVal }); });
      return res;
    }

    function setSynapticImperative(pIdx, impKey) {
      var side = arm[pIdx];
      if (!side || side.f !== 'tyranids' || !hasDet(pIdx, 'Synaptic Nexus')) return false;
      var used = Array.isArray(side.usedImperatives) ? side.usedImperatives : [];
      if (used.indexOf(impKey) >= 0) return false;
      upd(pIdx, function (x) {
        return Object.assign({}, x, {
          imperative: impKey,
          imperativeRound: bt.round,
          usedImperatives: (x.usedImperatives || []).concat([impKey])
        });
      });
      var hooksT = R.getFactionHooks ? R.getFactionHooks('tyranids') : null;
      var entry = hooksT && hooksT.synapticImperatives && hooksT.synapticImperatives[impKey];
      say(pl(pIdx) + ' activates Synaptic Imperative: ' + (entry ? entry[0] + ' (' + entry[1] + ')' : impKey) + '.');
      return true;
    }

    function setSynapticRelay(neuro, targetId) {
      if (!neuro || !targetId) return false;
      var used = neuro.synRelayTurn === tNoVal ? (neuro.synRelayCount || 0) : 0;
      if (used >= 2) return false;
      var tg = (unitsRef.current || units).find(function (z) { return z.id === targetId; });
      if (!tg) return false;
      patchU(tg.id, function (y) { return Object.assign({}, y, { synRelayTurn: tNoVal }); });
      patchU(neuro.id, function (y) {
        return Object.assign({}, y, { synRelayTurn: tNoVal, synRelayCount: used + 1 });
      });
      say(pl(neuro.p) + ': Synaptic Relays (' + neuro.label + ') links ' + tg.label + ' into Synapse Range.');
      return true;
    }

    function neuroDisrupt(nl, target) {
      if (!nl || !target || nl.nlUsed === tNoVal) return null;
      patchU(nl.id, function (y) { return Object.assign({}, y, { nlUsed: tNoVal }); });
      return bsRoll(target, { skipTested: true, label: 'Neural Disruption' });
    }

    function setNornPurpose(u, kind, val) {
      if (!u) return false;
      var isRepick = u.singularObj != null || u.singularTargetId != null;
      if (isRepick && (!hasDet(u.p, 'Talons of the Norn Queen') || u.proteanUsed)) return false;
      patchU(u.id, function (y) {
        return Object.assign({}, y, {
          singularObj: kind === 'obj' ? +val : null,
          singularTargetId: kind === 'prey' ? val : null,
          proteanUsed: isRepick ? true : y.proteanUsed
        });
      });
      var desc = kind === 'obj'
        ? ('Objective ' + (+val + 1) + ' (OC 15 & 5+ FNP while on it)')
        : ((((unitsRef.current || units).find(function (z) { return z.id === val; }) || {}).label || 'target') + ' (full Hit & Wound re-rolls)');
      say(pl(u.p) + ': ' + u.label + (isRepick ? ' shifts Protean Purpose' : ' locks Singular Purpose') + ' \u2192 ' + desc + '.');
      return true;
    }

    function setWarriorStance(u, stance) {
      if (!u) return;
      patchU(u.id, function (y) { return Object.assign({}, y, { warriorStance: stance }); });
      say(pl(u.p) + ': ' + u.label + ' adopts ' + (stance === 'preservation' ? 'Preservation Imperative (re-roll melee Save 1s)' : 'Aggression Imperative (re-roll melee Hit 1s)') + '.');
    }

    function paroxysmAct(wht, enemy) {
      if (!wht || !enemy || wht.whtParox === tNoVal) return false;
      patchU(wht.id, function (y) { return Object.assign({}, y, { whtParox: tNoVal }); });
      patchU(enemy.id, function (y) { return Object.assign({}, y, { paroxysmTurn: tNoVal }); });
      say(pl(wht.p) + ': Paroxysm (' + wht.label + ') afflicts ' + enemy.label + ' (-1 melee Attack, min 1, this Fight Phase).');
      return true;
    }

    function toxicreneMiasma(u) {
      if (!u || u.toxUsed === tNoVal) return [];
      var out = [];
      var it = [];
      (unitsRef.current || units)
        .filter(function (t) {
          return t.p !== u.p && t.status === 'placed' && (t.models || []).length && R.edU(u, t, ctx) <= 6 + 1e-9;
        })
        .forEach(function (t) {
          var v = R.r6();
          var mw = v === 6 ? R.rx('D6').t : v >= 4 ? R.rx('D3').t : v >= 2 ? 1 : 0;
          if (mw) it.push({ uid: t.id, q: Array(mw).fill({ dmg: 1, cap1: false, isMW: true }) });
          out.push(t.label + ': rolled ' + v + (mw ? ' \u2192 ' + mw + ' MW' : ' \u2192 no effect'));
        });
      patchU(u.id, function (y) { return Object.assign({}, y, { toxUsed: tNoVal }); });
      say(pl(u.p) + ': Hypertoxic Miasma (' + u.label + '): ' + (out.join('; ') || 'no enemy within 6"') + '.');
      if (it.length) queueMW(it);
      return out;
    }

    function gargoyleSwarmMove(u) {
      if (!u || u.wingedSwarmMoved || (R.eng && R.eng(u, ctx))) return false;
      var pickPos = runPostShootMove(u, { maxDist: 6, preferOpenObj: true, deltas: [0, 0.5, -0.5, 1.1, -1.1] });
      if (!pickPos) { setMsg('No legal space for Winged Swarm 6" move.'); return false; }
      patchU(u.id, function (x) {
        return Object.assign({}, x, { wingedSwarmMoved: true, cd: true, models: pickPos.ms });
      });
      say(pl(u.p) + ': ' + u.label + ' uses Winged Swarm and moves ' + pickPos.L + '" (cannot Charge this turn).');
      checkTunnelsAndSpores(u, pickPos.ms);
      return true;
    }

    function burrowPickup(u) {
      if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return false;
      if (R.eng && R.eng(u, ctx)) {
        setMsg(u.label + ' is in Engagement Range and cannot burrow into Reserves.');
        return false;
      }
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          status: 'reserves',
          repositioned: true,
          mv: null,
          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
        });
      });
      if (mu === u.id) { setMu(null); pickIds([]); }
      say(pl(u.p) + ': ' + u.label + ' burrows back into Strategic Reserves.');
      return true;
    }

    function checkTunnelsAndSpores(movingUnit, modelsAfter, extraUnitsSnap) {
      var curTerrain = terrainRef.current || terrain;
      if (movingUnit && R.collapseTunnels11e) {
        var col = R.collapseTunnels11e(movingUnit, modelsAfter, curTerrain);
        if (col.collapsed && col.collapsed.length) {
          var nextT = Object.assign({}, curTerrain, { tunnel: col.tunnel });
          terrainRef.current = nextT;
          setTerrain(nextT);
          say(pl(movingUnit.p) + ': ' + movingUnit.label + ' moved within 3" and collapsed ' + col.collapsed.length + ' enemy Tunnel Marker(s)!');
        }
      }

      if (!R.resolveSporeDetonations11e) return;
      var baseUnits = extraUnitsSnap || unitsRef.current || units;
      var snapUnits = movingUnit && modelsAfter
        ? baseUnits.map(function (z) { return z.id === movingUnit.id ? Object.assign({}, z, { models: modelsAfter }) : z; })
        : baseUnits;
      var snapAll = [];
      snapUnits.forEach(function (u0) {
        (u0.models || []).forEach(function (m0) { snapAll.push(Object.assign({}, m0, { p: u0.p })); });
      });
      var dets = R.resolveSporeDetonations11e(buildCtx({ units: snapUnits, all: snapAll, terrain: terrainRef.current || curTerrain }));
      if (!dets.length) return;

      var detonatedIds = new Set(dets.map(function (d) { return d.mineUnit.id; }));
      var mwQueue = [];
      dets.forEach(function (d) {
        say(pl(d.mineUnit.p) + ': Floating Death (' + d.mineUnit.label + ') detonates near ' + d.targetUnit.label +
          ': rolled [' + d.rolls.join(', ') + '] \u2192 ' + d.totalMW + ' Mortal Wound(s)!');
        if (d.totalMW > 0) {
          mwQueue.push({ uid: d.targetUnit.id, q: Array(d.totalMW).fill({ dmg: 1, cap1: false, isMW: true }) });
        }
      });
      setUnits(function (us) {
        return us.map(function (z) {
          return detonatedIds.has(z.id) ? Object.assign({}, z, { status: 'destroyed', models: [] }) : z;
        });
      });
      if (mwQueue.length) queueMW(mwQueue);
    }

    function spawnSporeUnit(spawner, pts) {
      if (!spawner || !Array.isArray(pts) || !pts.length) return null;
      var sid = 'sm-' + (++sporeSeq.current);
      var cnt = pts.length;
      var models = pts.map(function (pt, idx) {
        return {
          id: sid + '-m' + idx,
          n: 'Spore Mine ' + (idx + 1),
          j: idx,
          placed: true,
          x: pt.x,
          y: pt.y,
          r: 0.55,
          wpn: ['Bio-acid Sacs|m']
        };
      });
      var mineUnit = {
        id: sid,
        p: spawner.p,
        name: 'Spore Mines',
        label: 'Spore Mines (Seeded #' + sporeSeq.current + ')',
        cost: 0,
        n: cnt,
        initN: cnt,
        mult: 1,
        kw: 'Beast, Fly, Great Devourer',
        stats: 'M4 T1 Sv7+ W1 Ld8+ OC0',
        status: 'placed',
        arrivedThisTurn: true,
        spawned: true,
        wps: (WP['Spore Mines'] || []).map(function (w) { return Object.assign({}, w, { tag: w.n + '|' + w.t }); }),
        models: models
      };
      var rws = (R.WPof ? R.WPof(spawner, ctx) : []).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; });
      setUnits(function (us) {
        return us
          .map(function (z) {
            return z.id === spawner.id
              ? Object.assign({}, z, { seededSpores: true, selectedToShoot: true, cd: true, shot: rws })
              : z;
          })
          .concat([mineUnit]);
      });
      setSporeSeed(null);
      setMsg('');
      say(pl(spawner.p) + ': ' + spawner.label + ' uses Seed Spore Mines \u2014 ' + cnt + ' Spore Mine(s) deployed (>8" from enemies).');
      return mineUnit;
    }

    function startSporeSeed(spawner) {
      if (!spawner) return;
      var cnt = R.sporeSeedCount11e ? R.sporeSeedCount11e(spawner) : 1;
      setSporeSeed({ spawnerId: spawner.id, p: spawner.p, count: cnt, pts: [] });
      setMsg('Seed Spore Mines: click the board to place Spore Mine 1 of ' + cnt + ' (within 48" and >8" from enemies), or press Auto-place.');
    }

    function cancelSporeSeed() {
      setSporeSeed(null);
      setMsg('');
    }

    function placeSporeSeed(e) {
      if (!sporeSeed) return;
      var spawner = units.find(function (z) { return z.id === sporeSeed.spawnerId; });
      if (!spawner) { setSporeSeed(null); return; }
      var pt = toPt(e);
      var tempAll = all.concat((sporeSeed.pts || []).map(function (q, idx) {
        return { id: 'tmp_sm_' + idx, placed: true, p: spawner.p, x: q.x, y: q.y, r: 0.55 };
      }));
      var why = R.sporeSeedWhy11e ? R.sporeSeedWhy11e(pt.x, pt.y, spawner, buildCtx({ all: tempAll })) : '';
      if (why) { setMsg(why + '.'); return; }
      var nextPts = (sporeSeed.pts || []).concat([{ x: pt.x, y: pt.y, r: 0.55 }]);
      if (nextPts.length < sporeSeed.count) {
        setSporeSeed(Object.assign({}, sporeSeed, { pts: nextPts }));
        setMsg('Placed ' + nextPts.length + ' of ' + sporeSeed.count + ' Spore Mines. Click to place the next.');
        return;
      }
      if (nextPts.length > 1 && G.coh && !G.coh(nextPts).ok) {
        setSporeSeed(Object.assign({}, sporeSeed, { pts: [] }));
        setMsg('Coherency failed on seeded Spore Mines; placement cleared. Try again or press Auto-place.');
        return;
      }
      spawnSporeUnit(spawner, nextPts);
    }

    function autoSporeSeed(spawnerArg, anchorPt) {
      var spawner = spawnerArg || (sporeSeed && (unitsRef.current || units).find(function (z) { return z.id === sporeSeed.spawnerId; }));
      if (!spawner || !G.autoLayout || !R.sporeSeedWhy11e) return null;
      var liveUs = unitsRef.current || units;
      var liveAll = [];
      liveUs.forEach(function (u0) {
        (u0.models || []).forEach(function (m0) { liveAll.push(Object.assign({}, m0, { p: u0.p })); });
      });
      var liveCtx = buildCtx({ units: liveUs, all: liveAll });
      var cnt = R.sporeSeedCount11e ? R.sporeSeedCount11e(spawner) : 1;
      var anchor = anchorPt || (terrain.obj && terrain.obj[0]) || { x: board.W / 2, y: board.H / 2 };
      var layout = G.autoLayout(
        null, spawner.p, cnt, liveAll,
        {
          rect: [0, 0, board.W, board.H],
          pm: function (q) { return !R.sporeSeedWhy11e(q.x, q.y, spawner, liveCtx); }
        },
        0.55, 'Beast, Fly', anchor, { r: 0.55 }, board, terrain
      );
      if (!layout) {
        setMsg('No legal space found to Seed Spore Mines within 48" and >8" from enemies.');
        return null;
      }
      return spawnSporeUnit(spawner, layout);
    }

    function resilientAct() {
      var u = units.find(function (x) { return x.id === al.uid; });
      if (!u) return;
      var q = al.q.slice(1);
      var pq = (al.pq || []).filter(function (e) { return ((units.find(function (z) { return z.id === e.uid; }) || {}).models || []).length; });
      patchU(u.id, function (x) { return Object.assign({}, x, { resilUsed: true }); });
      say(pl(u.p) + ': ' + u.label + ' uses Resilient Organism (once per battle): attack damage reduced to 0.');
      if (q.length) { setAl(Object.assign({}, al, { q: q, mk: false })); return; }
      if (pq.length) { setAl({ uid: pq[0].uid, q: pq[0].q, forced: false, pq: pq.slice(1) }); return; }
      setAl(null);
      if (qa) { advanceChain(qa, units); }
    }

    function issue(k) {
      var o = units.find(function (x) { return x.id === vo.of; });
      var t = units.find(function (x) { return x.id === vo.tg; });
      if (!o || !t) return;
      var igH = R.getFactionHooks ? R.getFactionHooks('ig') : null;
      var isOff = /Officer/i.test((o.kw || '') + ' ' + (o.ldk || ''));
      var s = (o.name === 'Kasrkin' && t.id === o.id && (!isOff || vo.self)) ? 'self' : 'off';
      var lim = (igH && igH.orderLimitOf) ? igH.orderLimitOf(o, arm[ap]) : (isOff ? 1 : 0);
      if (s === 'self') {
        if (o.so) { setMsg(o.label + ' already used Warrior Elite this round.'); return; }
      } else {
        if (o.bs) { setMsg(o.label + ' is Battle-shocked and cannot issue Orders.'); return; }
        if ((o.oi || 0) >= lim) { setMsg(o.label + ' has already issued all ' + lim + ' Order(s).'); return; }
        if (t.bs) { setMsg(t.label + ' is Battle-shocked and cannot receive Orders.'); return; }
      }
      var allowed = (igH && igH.allowedOrdersFor) ? igH.allowedOrdersFor(o, s === 'self') : ['ta', 'mm', 'fb', 'fr', 'tc', 'dh'];
      if (allowed.indexOf(k) < 0) {
        setMsg(o.label + ' cannot issue that Order.');
        return;
      }
      var curOrds = t.ords || [];
      if (curOrds.some(function (q) { return q.k === k; })) {
        setMsg(t.label + ' is already affected by that Order.');
        return;
      }
      var maxOff = (igH && igH.maxOfficerOrdersOn) ? igH.maxOfficerOrdersOn(t) : 1;
      patchU(t.id, function (x) {
        var existing = (x.ords || []).slice();
        if (s === 'self') {
          existing = existing.filter(function (q) { return q.s !== 'self'; });
        } else {
          var offList = existing.filter(function (q) { return q.s === 'off'; });
          var selfList = existing.filter(function (q) { return q.s !== 'off'; });
          while (offList.length >= maxOff) offList.shift();
          existing = selfList.concat(offList);
        }
        return Object.assign({}, x, { ords: existing.concat([{ k: k, s: s }]) });
      });
      var nextOi = (o.oi || 0) + (s === 'off' ? 1 : 0);
      patchU(o.id, function (x) {
        return s === 'self'
          ? Object.assign({}, x, { so: true })
          : Object.assign({}, x, { oi: (x.oi || 0) + 1 });
      });
      var ORD = (igH && igH.orders) || {};
      var ordLbl = (ORD[k] || k).split(' (')[0];
      if (s === 'off' && nextOi < lim) {
        setVo({ of: o.id });
        setMsg(o.label + ' issued ' + ordLbl + ' to ' + t.label + ' (' + nextOi + '/' + lim + ' used — pick next target).');
      } else {
        setVo({});
        setMsg('');
      }
      say(pl(ap) + ': ' + o.label + (s === 'self' ? ' (Warrior Elite)' : '') + ' orders ' + t.label + ' (' + ordLbl + ').');
    }

    function setKt(x, k) {
      patchU(x.id, function (q) { return Object.assign({}, q, { kt: k || null }); });
      say(pl(ap) + ': ' + x.label + (k ? ' adopts Ka\u2019tah stance ' + k : ' drops its Ka\u2019tah stance') + '.');
    }

    /* ---- Movement, Transports, Reserves & Disembark ---- */

    function advRollVal(u) {
      var a = R.r6();
      var drF = arm[u.p] && arm[u.p].f === 'drukhari';
      if (drF && empOn(u) && a <= 3) {
        var b = R.r6();
        say(pl(u.p) + ': ' + u.label + ' is Empowered and re-rolls its Advance roll (' + a + ' to ' + b + ').');
        a = b;
      }
      // Return raw D6 die roll only; R.maxMv() applies mvMod.advanceBonus once (prevents double-counting)
      return a;
    }

    function beginMove(type, opts) {
      var u = mvUnit;
      if (!u) return;
      if (pendingEndPhase === eKey()) {
        setMsg('Movement Phase has ended — resolving opponent reactive Stratagem.');
        return;
      }
      if (u.mv && u.mv.locked) {
        setMsg(u.label + ' has already finished its ' + u.mv.type + ' move this phase.');
        return;
      }
      if (type === 'Advance' && R.canUnitAdvance11e) {
        var advChk = R.canUnitAdvance11e(u, ctx);
        if (!advChk.ok) {
          setMsg(advChk.why);
          return;
        }
      }
      if (type === 'Fall Back' && R.canUnitFallBack11e) {
        var fbChk = R.canUnitFallBack11e(u, ctx);
        if (!fbChk.ok) {
          setMsg(fbChk.why);
          return;
        }
      }
      var o = opts || {};
      var adv = type === 'Advance' ? advRollVal(u) : 0;
      var start = {};
      var sky = !!(o.sky && /Fly/i.test(u.kw || ''));
      var forcedDesp = type === 'Fall Back' && !!(R.forcesDesperateEscape11e && R.forcesDesperateEscape11e(u, ctx));
      var desp = type === 'Fall Back' && (!!u.bs || !!o.desperate || forcedDesp);
      u.models.forEach(function (m) { start[m.id] = { x: m.x, y: m.y, a: m.a || 0 }; });
      patchU(u.id, function (x) {
        return Object.assign({}, x, { mv: { type: type, adv: adv, start: start, locked: false, sky: sky, desperate: desp, wasBs: !!u.bs } });
      });
      setMsg('');
      if (desp) {
        var hz = R.resolveHazardRolls11e(u, u.models.length);
        say(pl(u.p) + ': ' + u.label + ' makes a Desperate Escape (09.07)! Hazard rolls: ' + hz.rolls.join(', ') + ' -> ' + hz.mw + ' MW.');
        if (hz.mw) queueMW([{ uid: u.id, q: Array(hz.mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
      }
      say(pl(u.p) + ': ' + u.label + ' \u2013 ' + type + (type === 'Advance' ? ' (Advance roll ' + adv + ').' : '.'));
    }

    function toggleSky() {
      var u = mvUnit;
      if (!u || !u.mv || u.mv.locked || !/Fly/i.test(u.kw || '')) return;
      var ns = !u.mv.sky;
      patchU(u.id, function (x) { return Object.assign({}, x, { mv: Object.assign({}, x.mv, { sky: ns }) }); });
      say(pl(u.p) + ': ' + u.label + (ns ? ' declares Taking to the Skies (21.03).' : ' cancels Taking to the Skies.'));
    }

    function rerollAdv() {
      var u = mvUnit;
      if (!u || !u.mv) return;
      var d = R.r6();
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          models: x.models.map(function (m) { return Object.assign({}, m, x.mv.start[m.id]); }),
          mv: Object.assign({}, x.mv, { adv: d, rr: true })
        });
      });
      setBadB([]);
      setMsg('Waaagh!: Advance roll re-rolled (' + u.mv.adv + ' to ' + d + '). Models returned to start positions.');
      say(pl(u.p) + ': ' + u.label + ' re-rolls its Advance roll: ' + u.mv.adv + ' to ' + d + '.');
    }

    function rotU(stepDeg) {
      var u = mvUnit;
      var mv = u && u.mv;
      if (!mv || mv.locked) return;
      var cur = mv.rot || 0;
      var nd = (((cur + stepDeg) % 360) + 360) % 360;
      var nm = u.models.map(function (m) {
        return G.isR(m) ? Object.assign({}, m, { a: (((m.a || 0) + stepDeg) % 360 + 360) % 360 }) : m;
      });
      patchU(u.id, function (x) {
        return Object.assign({}, x, { models: nm, mv: Object.assign({}, x.mv, { rot: nd, rotd: true }) });
      });
      var poseChk = R.checkUnitPose11e ? R.checkUnitPose11e(u, nm, ctx) : { ok: true, badIds: [], msg: '' };
      setBadB(poseChk.badIds || []);
      if (!poseChk.ok) {
        setMsg('Rotated ' + u.label + ' — ' + poseChk.msg + ' (outlined in red). Drag or rotate into clear space before locking in.');
      } else {
        setMsg('');
      }
      say(pl(u.p) + ': ' + u.label + ' rotates ' + Math.abs(stepDeg) + '\u00b0 (0" cost).');
    }

    function resetPos() {
      var u = mvUnit;
      if (!u || !u.mv) return;
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          mv: Object.assign({}, x.mv, { rot: 0, rotd: false }),
          models: x.models.map(function (m) { return Object.assign({}, m, x.mv.start[m.id]); })
        });
      });
      setBadB([]);
      setMsg('');
    }

    function lockUnit() {
      var u = mvUnit;
      if (!u || !u.mv) return;
      var poseChk = R.checkUnitPose11e ? R.checkUnitPose11e(u, u.models, ctx) : { ok: true, badIds: [], msg: '' };
      if (!poseChk.ok) {
        setBadB(poseChk.badIds || []);
        setMsg('Cannot lock in ' + u.label + ': ' + poseChk.msg + '. Offending model(s) are outlined in red.');
        return;
      }
      var r = G.coh(u.models);
      if (!r.ok) {
        setBadB(Array.from(r.bad).map(function (i) { return u.models[i].id; }));
        setMsg('Cannot lock in ' + u.label + ': ' + r.msg.join('; ') + '. Offending models are outlined in red.');
        say(u.label + ' failed the coherency check.');
        return;
      }
      var nm = u.models.map(function (m) {
        var s = u.mv.start[m.id];
        return Object.assign({}, m, { distMoved: s ? G.dist(m, s) : 0 });
      });
      var moved = nm.some(function (m) {
        var s = u.mv.start[m.id];
        return m.distMoved > 1e-9 || ((m.a || 0) !== ((s && s.a) || 0));
      }) || !!u.mv.rotd;
      patchU(u.id, function (x) {
        return Object.assign({}, x, { models: nm, mv: Object.assign({}, x.mv, { locked: true, moved: moved }) });
      });
      setBadB([]);
      setMsg('');
      pickIds([]);
      setMu(null);
      setOv(u.id);
      if (u.mv.type === 'Fall Back' && u.mv.desperate && !u.mv.wasBs && !u.bs) bsRoll(u);
      say(pl(u.p) + ': ' + u.label + (moved ? ' finished its ' + u.mv.type + ' move.' : ' remained stationary.'));
      checkTunnelsAndSpores(u, nm);
    }

    function startDis(c, tr, combat) {
      if (tr.mv && !tr.mv.locked) { setMsg('Finish the Transport\u2019s move first (Finished Moving Unit).'); return; }
      var mode = R.disMode11e(tr, !!combat, ctx, c);
      var lim = mode === 'Combat Disembark' ? 6 : 3;
      setDis({ cid: c.id, tid: tr.id, mode: mode });
      setMsg('Click the board to place each model of ' + c.label + ' within ' + lim + ' Units of ' + tr.label + ' (' + mode + ').');
    }

    function clearDis(c) {
      patchU(c.id, function (q) {
        return Object.assign({}, q, { models: q.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) });
      });
    }

    function cancelDis() {
      var c = dis && units.find(function (x) { return x.id === dis.cid; });
      if (c) clearDis(c);
      setDis(null);
      setMsg('');
    }

    function disembark(c, tr, AL, pre, mode) {
      if (tr.mv && !tr.mv.locked) {
        setMsg('Finish the Transport\u2019s move first (Finished Moving Unit).');
        return null;
      }
      var list = AL || all;
      var disCtx = buildCtx({ all: list });
      var md = mode || R.disMode11e(tr, false, disCtx, c);
      var isS = md === 'Shock Disembark';
      if (tr.mv && (tr.mv.type === 'Fall Back' || (tr.mv.type === 'Advance' && !isS))) {
        setMsg(c.label + ' cannot disembark after Advancing or Falling Back');
        return null;
      }
      var isC = md === 'Combat Disembark';
      var isA = md === 'Assault Disembark';
      var isR2 = md === 'Rapid Disembark';
      var lim = isC ? 6 : 3;
      var tm = tr.models[0];
      var t = pre || G.autoLayout(
        null, c.p, c.models.length, list,
        {
          rect: [tm.x - lim - 5, tm.y - lim - 5, tm.x + lim + 5, tm.y + lim + 5],
          pm: function (q) { return !R.disembarkWhy(q.x, q.y, c, tr, disCtx, md); }
        },
        c.models[0].r, '', undefined, undefined, board, terrain
      );
      if (!t) {
        setMsg('No legal space for ' + md + ': models must be wholly within ' + lim + ' Units of the Transport.');
        return null;
      }
      var mvRec = isC
        ? { type: 'Combat Disembark', adv: 0, start: {}, locked: true, moved: true }
        : isS
          ? { type: 'Shock Disembark', adv: 0, start: {}, locked: true, moved: true }
          : isA
            ? { type: 'Assault Disembark', adv: 0, start: {}, locked: true, moved: true }
            : isR2
              ? { type: 'Rapid Disembark', adv: 0, start: {}, locked: true, moved: true }
              : null;
      var fromStompa = !!(tr && tr.name === 'Stompa');
      patchU(c.id, function (u) {
        return Object.assign({}, u, {
          status: 'placed',
          inT: null,
          ed: true,
          dis: true,
          ru: fromStompa ? true : u.ru,
          arrivedThisTurn: true,
          bs: isC ? true : u.bs,
          mv: mvRec,
          models: u.models.map(function (m, i) {
            return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y, distMoved: mvRec ? 99 : 0 });
          })
        });
      });
      setMsg('');
      say(pl(c.p) + ': ' + c.label + ' completed ' + md + (fromStompa ? ' (Idol of Belligerence: Riled Up!).' : '.'));
      return t;
    }

    function autoDis() {
      if (!dis) return;
      var c = units.find(function (x) { return x.id === dis.cid; });
      var tr = units.find(function (x) { return x.id === dis.tid; });
      var mode = dis.mode;
      var own = new Set(c.models.map(function (m) { return m.id; }));
      var AL = all.filter(function (o) { return !own.has(o.id); });
      clearDis(c);
      setDis(null);
      if (mode === 'Combat Disembark') {
        var hz = R.resolveHazardRolls11e(c, c.models.length);
        say(pl(c.p) + ': Combat Disembark Hazard rolls (' + c.label + '): ' + hz.rolls.join(', ') + ' -> ' + hz.mw + ' MW.');
        if (hz.mw) queueMW([{ uid: c.id, q: Array(hz.mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
      }
      disembark(c, tr, AL, undefined, mode);
    }

    function placeDis(e) {
      var pt = toPt(e);
      var c = units.find(function (u) { return u.id === dis.cid; });
      var tr = units.find(function (u) { return u.id === dis.tid; });
      if (!c || !tr) return;
      var mode = dis.mode;
      var why = R.disembarkWhy(pt.x, pt.y, c, tr, ctx, mode);
      if (why) { setMsg(why + '.'); return; }
      var i = c.models.findIndex(function (m) { return !m.placed; });
      if (i < 0) return;
      var nm = c.models.map(function (m, j) { return j === i ? Object.assign({}, m, { placed: true, x: pt.x, y: pt.y }) : m; });
      patchU(c.id, function (q) { return Object.assign({}, q, { models: nm }); });
      setMsg('');
      if (nm.every(function (m) { return m.placed; })) {
        var r = G.coh(nm);
        clearDis(c);
        if (!r.ok) {
          setMsg('Coherency failed: ' + r.msg.join('; ') + '. Models were cleared; place them again or use Auto-place.');
          return;
        }
        setDis(null);
        if (mode === 'Combat Disembark') {
          var hz = R.resolveHazardRolls11e(c, c.models.length);
          say(pl(c.p) + ': Combat Disembark Hazard rolls (' + c.label + '): ' + hz.rolls.join(', ') + ' -> ' + hz.mw + ' MW.');
          if (hz.mw) queueMW([{ uid: c.id, q: Array(hz.mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
        }
        disembark(c, tr, all, nm.map(function (m) { return { x: m.x, y: m.y }; }), mode);
      }
    }

    function embark(u, t) {
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          status: 'embarked',
          inT: t.id,
          ed: true,
          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
        });
      });
      pickIds([]);
      setMu(null);
      setMsg('');
      say(pl(u.p) + ': ' + u.label + ' embarked in ' + t.label + '.');
    }

    function unplace(u) {
      patchU(u.id, function (q) {
        return Object.assign({}, q, { models: q.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) });
      });
    }

    function selRes(id) {
      var o = units.find(function (u) { return u.p === ap && u.mv && !u.mv.locked; });
      if (o) { setMsg('Lock in or reset ' + o.label + ' before arriving Reserves.'); return; }
      if (rsU && rsU.id !== id) unplace(rsU);
      setRs(id);
      setMsg('');
    }

    function cancelRes() {
      if (rsU && rsU.js) {
        patchU(rsU.id, function (q) {
          return Object.assign({}, q, {
            js: null,
            models: q.models.map(function (m) {
              return Object.assign({}, m, q.js.models.find(function (z) { return z.id === m.id; }), { placed: true });
            })
          });
        });
      } else if (rsU) {
        unplace(rsU);
      }
      setRs(null);
      setMsg('');
    }

    function arrive(u, nm) {
      var dj = u.js;
      var ds = R.hasDeepStrike11e(u, ctx);
      patchU(u.id, function (q) {
        return Object.assign({}, q, {
          status: 'placed',
          arrivedThisTurn: true,
          js: null,
          models: nm.map(function (m) { return Object.assign({}, m, { distMoved: 99 }); }),
          mv: { type: dj ? 'Da Jump' : ds ? 'Deep Strike' : 'Ingress', adv: 0, start: {}, locked: true, moved: true }
        });
      });
      if (dj) patchU(dj.by, function (q) { return Object.assign({}, q, { dj: true }); });
      setRs(null);
      setMsg('');
      say(pl(u.p) + ': ' + u.label + (dj ? ' relocated by Da Jump.' : ds ? ' arrives via Deep Strike (>8" from enemies).' : ' arrives via Strategic Reserves Ingress.'));

      var curTNow = terrainRef.current || terrain;
      var arrCtxNow = buildCtx({ terrain: curTNow });
      if (!dj && R.placeTunnelMarker11e) {
        var newTun = R.placeTunnelMarker11e(u, nm, arrCtxNow);
        if (newTun) {
          var nextT = Object.assign({}, curTNow, { tunnel: (curTNow.tunnel || []).concat([newTun]) });
          terrainRef.current = nextT;
          setTerrain(nextT);
          say(pl(u.p) + ': Subterranean Assault \u2014 ' + u.label + ' opens a 40mm Tunnel Marker at (' + newTun.x + ', ' + newTun.y + ')!');
        }
      }
      if (!dj && u.name === 'Mawloc') {
        var mawQueue = [];
        var mawNotes = [];
        var arrivedU = Object.assign({}, u, { status: 'placed', models: nm });
        (unitsRef.current || units)
          .filter(function (eu) {
            return eu.p !== u.p && eu.status === 'placed' && (eu.models || []).length && R.edU(arrivedU, eu, arrCtxNow) <= 12 + 1e-9;
          })
          .forEach(function (eu) {
            var v = R.r6();
            if (v >= 5) {
              mawQueue.push({ uid: eu.id, q: Array(3).fill({ dmg: 1, cap1: false, isMW: true }) });
              bsRoll(eu, { skipTested: true, label: 'Terror from the Deep' });
              mawNotes.push(eu.label + ': ' + v + ' (3 MW + Battle-shock)');
            } else if (v >= 2) {
              var mw = R.rx('D3').t;
              mawQueue.push({ uid: eu.id, q: Array(mw).fill({ dmg: 1, cap1: false, isMW: true }) });
              mawNotes.push(eu.label + ': ' + v + ' (' + mw + ' MW)');
            } else {
              mawNotes.push(eu.label + ': 1 (no effect)');
            }
          });
        if (mawNotes.length) {
          say(pl(u.p) + ': Terror from the Deep (' + u.label + '): ' + mawNotes.join('; ') + '.');
        }
        if (mawQueue.length) queueMW(mawQueue);
      }
      checkTunnelsAndSpores(u, nm);
    }

    function placeRes(e) {
      var pt = toPt(e);
      var u = rsU;
      var why = R.resOk(pt.x, pt.y, u, ctx);
      if (why) { setMsg(why); return; }
      var i = u.models.findIndex(function (m) { return !m.placed; });
      if (i < 0) return;
      var nm = u.models.map(function (m, j) { return j === i ? Object.assign({}, m, { placed: true, x: pt.x, y: pt.y }) : m; });
      if (nm.some(function (m) { return !m.placed; })) {
        patchU(u.id, function (q) { return Object.assign({}, q, { models: nm }); });
        setMsg('');
        return;
      }
      var r = G.coh(nm);
      if (!r.ok) {
        unplace(u);
        setMsg('Coherency failed: ' + r.msg.join('; ') + '. Models cleared.');
        return;
      }
      arrive(u, nm);
    }

    function autoRes() {
      var u = rsU;
      if (!u) return;
      var t = G.autoLayout(
        null, u.p, u.models.length, all,
        {
          rect: [0, 0, board.W, board.H],
          pm: function (q) { return !R.resOk(q.x, q.y, u, ctx); },
          ok: function (pts) { return !R.formationResOk11e || R.formationResOk11e(pts, u, ctx); }
        },
        u.models[0].r, u.kw, undefined, u.models[0], board, terrain
      );
      if (!t) { setMsg('No legal Ingress / Deep Strike formation fits right now.'); return; }
      arrive(u, u.models.map(function (m, i) { return Object.assign({}, m, { placed: true, x: t[i].x, y: t[i].y }); }));
    }

    function startJump(w, b) {
      patchU(b.id, function (x) {
        return Object.assign({}, x, {
          js: { by: w.id, models: x.models.map(function (m) { return { id: m.id, x: m.x, y: m.y }; }) },
          models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
        });
      });
      setRs(b.id);
      pickIds([]);
      setMu(null);
      setMsg('Da Jump: place each model of ' + b.label + ' (>8" from enemies).');
    }

    /* ---- Combat Resolution, Allocation & Transport Explosion ---- */

    function goToGround(t) {
      var cost = R.stratCost11e(t.p, t.id, 1, ctx, 'gg');
      if (cp[t.p] < cost || !R.canS(t.p, 'gg', t.id, ctx)) return;
      spendCp(t.p, cost);
      useS(t.p, 'gg', t.id);
      patchU(t.id, function (x) { return Object.assign({}, x, { gg: true }); });
      say(pl(t.p) + ' spends ' + cost + ' CP: Go to Ground for ' + t.label + '.');
    }

    function rerollDie(st, i) {
      var c = cb;
      var r = c && c.res;
      if (!r || r.st !== st) return;
      var a = R.calcAtk(c, ctx);
      var w = c.w;
      var p = st === 3 ? 1 - c.by : c.by;
      var uid = st === 3 ? c.tid : c.uid;
      var k = ['', 'hr', 'wr', 'sr'][st];
      if (st === 1 && (a.ow || a.indBlind)) {
        setMsg(a.ow ? 'Snap Shooting (15.09): cannot re-roll Hit rolls.' : 'Indirect Fire (10.07): cannot re-roll Hit rolls.');
        return;
      }
      var cost = R.stratCost11e(p, uid, 1, ctx, 'rr');
      if (r[k][i].rr || (ai && p === 1)) return;
      if (cp[p] < cost) { setMsg('Need ' + cost + ' CP to Command Re-Roll.'); return; }
      if (!R.canS(p, 'rr', uid, ctx)) { setMsg('Command Re-Roll unavailable for this unit/phase.'); return; }
      var v = R.r6();
      var ok = st === 1 ? R.hitOk(v, a, w) : st === 2 ? R.wndOk(v, a) : v >= a.sn;
      spendCp(p, cost);
      useS(p, 'rr', uid);
      var updated = r[k].map(function (x, j) { return j === i ? Object.assign({}, x, { v: v, ok: ok, rr: true }) : x; });
      var nextRes = Object.assign({}, r);
      nextRes[k] = st === 3 ? R.seq(updated, a) : updated;
      setCb(Object.assign({}, c, { res: nextRes }));
      say(pl(p) + ' spends ' + cost + ' CP: Command Re-Roll (' + r[k][i].v + ' to ' + v + ').');
    }

    function rerollDmg(i) {
      var c = cb;
      var r = c && c.res;
      var w = c && c.w;
      if (!r || !w) return;
      var a = R.calcAtk(c, ctx);
      var cost = R.stratCost11e(c.by, c.uid, 1, ctx, 'rr');
      if (!/D/.test(String(w.D)) || (r.dr || []).indexOf(i) >= 0 || (ai && c.by === 1) ||
          cp[c.by] < cost || !R.canS(c.by, 'rr', c.uid, ctx)) return;
      var rawFailedSr = r.sr.filter(function (x) { return !x.ok; });
      var failedSaves = rawFailedSr.filter(function (x) { return !x.spilledToBg; }).concat(rawFailedSr.filter(function (x) { return !!x.spilledToBg; }));
      var v = Math.max(1, R.rx(w.D).t + (a.dm ? 1 : 0) + (a.dmgMod || 0) + ((failedSaves[i] && failedSaves[i].mt) || 0));
      spendCp(c.by, cost);
      useS(c.by, 'rr', c.uid);
      setCb(Object.assign({}, c, {
        res: Object.assign({}, r, {
          dmg: r.dmg.map(function (x, j) { return j === i ? v : x; }),
          dr: (r.dr || []).concat([i])
        })
      }));
      say(pl(c.by) + ' spends ' + cost + ' CP: Command Re-Roll of a damage die (' + r.dmg[i] + ' to ' + v + ').');
    }

    function parseAttackFormula11e(formulaStr) {
      var m = /^(\d*)D(\d+)(?:\+(\d+))?$/i.exec(String(formulaStr || '').trim());
      if (!m) return { count: 0, sides: 6, add: +(formulaStr || 1) || 1 };
      return { count: m[1] ? +m[1] : 1, sides: +m[2] || 6, add: m[3] ? +m[3] : 0 };
    }

    function computeAtsFromAtkDice(aModels, formulaObj, atkDice) {
      return aModels.map(function (mEntry, mIdx) {
        var sum = formulaObj.add + (mEntry.b || 0);
        atkDice.forEach(function (d) { if (d.mIdx === mIdx) sum += d.val; });
        return Math.max(1, sum);
      });
    }

    function rerollAttackDie(dieIdx) {
      var c = cb, r = c && c.res;
      if (!c || !r || r.st !== 0 || !r.atkRolled || !Array.isArray(r.atkDice) || !r.atkDice[dieIdx]) return;
      var dObj = r.atkDice[dieIdx];
      if (dObj.rr || (ai && c.by === 1)) return;
      var cost = R.stratCost11e(c.by, c.uid, 1, ctx, 'rr');
      if (cp[c.by] < cost) { setMsg('Need ' + cost + ' CP to Command Re-Roll.'); return; }
      if (!R.canS(c.by, 'rr', c.uid, ctx)) { setMsg('Command Re-Roll unavailable for this unit/phase.'); return; }
      var a = R.calcAtk(c, ctx), fObj = parseAttackFormula11e(c.w.A);
      var raw6 = R.r6();
      var newVal = dObj.sides === 3 ? Math.ceil(raw6 / 2) : raw6;
      var nextDice = r.atkDice.map(function (d, idx) {
        return idx === dieIdx ? Object.assign({}, d, { raw: raw6, val: newVal, rr: true }) : d;
      });
      var nextAts = computeAtsFromAtkDice(a.models, fObj, nextDice);
      var nextTotal = nextAts.reduce(function (s, v) { return s + v; }, 0);
      spendCp(c.by, cost);
      useS(c.by, 'rr', c.uid);
      setCb(Object.assign({}, c, {
        res: Object.assign({}, r, {
          atkDice: nextDice,
          ats: nextAts,
          total: nextTotal,
          atkRr: true,
          log: ['Random Attacks (' + c.w.A + '): ' + nextAts.join(' + ') + ' = ' + nextTotal + ' (Command Re-Roll die #' + (dieIdx + 1) + ': ' + dObj.val + ' → ' + newVal + ')']
        })
      }));
      say(pl(c.by) + ' spends ' + cost + ' CP: Command Re-Roll on Attack die (' + dObj.val + ' → ' + newVal + ', total ' + nextTotal + ' Attacks).');
    }

    function rollStep() {
      var c = cb;
      if (!c) return;
      var a = R.calcAtk(c, ctx);
      var w = c.w;
      var r = c.res || { st: 0, log: [] };
      if ((r.st === 0 || r.st === 2) && a && a.lp && c.ld == null && ai && c.by === 1 && R.aiShouldSnipeLeader11e) {
        var attAiU = units.find(function (x) { return x.id === c.uid; });
        var tgtAiU = units.find(function (x) { return x.id === c.tid; });
        var aiPickLd = R.aiShouldSnipeLeader11e(attAiU, tgtAiU, w, a, ctx);
        c = Object.assign({}, c, { ld: aiPickLd });
        a = R.calcAtk(c, ctx);
      }
      var dx = a.dm ? 1 : 0;
      var L = r.log.slice();
      var n;

      var mkHz = function () {
        if (!a.hz) return null;
        var u0 = units.find(function (x) { return x.id === c.uid; });
        if (a.hzt > 1) {
          var hr11 = R.resolveHazardRolls11e(u0, a.models.length);
          return { v: hr11.rolls[0] || 6, rolls: hr11.rolls, fails: hr11.fails, mw: hr11.mw, t: 2 };
        }
        var v = R.r6();
        return { v: v, rolls: [v], fails: v <= 1 ? 1 : 0, mw: v <= 1 ? a.hz : 0, t: 1 };
      };

      var RR = function (p0, uid0, st0) {
        return !(st0 === 1 && (a.ow || a.indBlind)) &&
          cp[p0] >= R.stratCost11e(p0, uid0, 1, ctx, 'rr') &&
          R.canS(p0, 'rr', uid0, ctx) &&
          !(ai && p0 === 1);
      };

      var fin = function (q, m) {
        var hz = mkHz();
        var u0 = units.find(function (x) { return x.id === c.uid; });
        var t0 = units.find(function (x) { return x.id === c.tid; });
        say(pl(u0.p) + ': ' + u0.label + (c.kind === 'shoot' ? ' shot ' : ' fought ') + t0.label + ' and rolled: ' + m);
        return Object.assign({}, q, {
          st: 4,
          dmg: q.dmg || [],
          mw: q.mw || 0,
          dwPkts: q.dwPkts || [],
          hits: q.hits || 0,
          nw: q.nw || 0,
          wr: q.wr || [],
          sr: q.sr || [],
          hz: hz,
          fail: m
        });
      };

      var stop = function (q, force) {
        var s = q.st;
        var p0 = s === 3 ? 1 - c.by : c.by;
        var u0 = s === 3 ? c.tid : c.uid;
        if (!force && RR(p0, u0, s)) return q;
        if (s === 1 && !q.hr.some(function (x) { return x.ok; })) return fin(q, 'Combat failed: 0 hits rolled.');
        if (s === 2 && !q.wr.some(function (x) { return x.ok; }) && !q.lh) return fin(q, 'Combat failed: 0 wounds inflicted.');
        if (s === 3 && !q.dw && !q.sr.some(function (x) { return !x.ok; })) return fin(q, 'Combat failed: all saves passed (0 damage).');
        return q;
      };

      var applyOnHitEffects = function (anyHitFlag) {
        if (!anyHitFlag) return;
        if (w.n === 'Plague Wind') {
          patchU(c.tid, function (x) { return Object.assign({}, x, { gc: tNoVal }); });
        }
        if (c.kind === 'shoot' && /^Exterminator Autocannon$/i.test(w.n || '')) {
          patchU(c.tid, function (x) { return Object.assign({}, x, { withered: tNoVal }); });
          say('Withering Hail: friendly Astra Militarum attacks gain +1 AP against this target this phase.');
        }
        if (c.kind === 'shoot' && w.n === 'Squig Launchas') {
          patchU(c.tid, function (x) { return Object.assign({}, x, { squigged: tNoVal }); });
          say('Squig Barrage: non-Monster/Vehicle target suffers -1 to Hit until the Orks player\u2019s next turn.');
        }
        if (c.kind === 'shoot' && w.n === 'Bio-plasmic Cannon') {
          patchU(c.tid, function (x) { return Object.assign({}, x, { symbiotic: tNoVal }); });
          say('Symbiotic Targeting (Exocrine): friendly Tyranids re-roll Hit rolls of 1 in Shooting against this target this phase.');
        }
        if (c.kind === 'shoot' && w.n === 'Flamespurt') {
          patchU(c.tid, function (x) { return Object.assign({}, x, { pyroStrip: tNoVal }); });
          say('Burning Spray (Pyrovores): target loses Benefit of Cover until end of turn.');
        }
        if (c.kind === 'shoot' && w.n === 'Toxinjector Harpoon') {
          patchU(c.uid, function (x) { return Object.assign({}, x, { harpoonHitTurn: tNoVal }); });
          say('Harpoon Barbs (Norn Assimilator): +2 to Charge rolls this turn.');
        }
      };

      if (r.st > 0 && r.st < 4) {
        var f = stop(r, true);
        if (f !== r) { setCb(Object.assign({}, c, { res: Object.assign({}, f, { log: L }) })); return; }
      }

      if (r.st === 0) {
        var attU = units.find(function (x) { return x.id === c.uid; });
        var isRandAtk = /D/i.test(String(w.A));
        var isHumanAtk = !(ai && c.by === 1);

        if (!r.committed) {
          if (attU && ((c.kind === 'shoot' && attU.name === 'Plague Marines') || attU.name === 'Helbrute')) {
            patchU(c.tid, function (x) { return Object.assign({}, x, { inf: tNoVal }); });
          }
          var tt = units.find(function (x) { return x.id === c.tid; });
          if (ai && tt && tt.p === 1 && tt.name === 'Custodian Wardens' && !tt.rw &&
              (c.kind === 'melee' || +w.S >= 8 || /D/.test(String(w.D)) || +w.D >= 3)) {
            patchU(tt.id, function (x) { return Object.assign({}, x, { rw: true, rwActive: { n: tNoVal, ph: bt.ph } }); });
            say(pl(1) + ': ' + tt.label + ' uses Resolute Will: Feel No Pain 4+ this phase.');
          }
          var isOneShotWpn = c.kind === 'shoot' && (R.isOneShotWeapon ? R.isOneShotWeapon(w) : /\bOne[- ]?Shot\b/i.test(w.kw || ''));
          patchU(c.uid, function (x) {
            if (c.kind !== 'shoot') return Object.assign({}, x, { fought: true });
            var nextOneShot = x.oneShotUsed;
            if (isOneShotWpn) {
              nextOneShot = Object.assign({}, x.oneShotUsed || {});
              nextOneShot[w.n] = true;
              if (w.tag) nextOneShot[w.tag] = true;
            }
            return Object.assign({}, x, {
              lastShotTurn: (R.keepsHiddenOnShoot11e && R.keepsHiddenOnShoot11e(x, ctx)) ? x.lastShotTurn : tNoVal,
              selectedToShoot: (!c.ow && c.salvoTotal != null) ? true : x.selectedToShoot,
              shot: c.ow ? (x.shot || []) : (x.shot || []).concat([w.n]),
              oneShotUsed: nextOneShot
            });
          });
          if (isOneShotWpn) L.push('[One Shot] weapon expended for the battle (24.26).');
          if (c.kind === 'shoot' && c.salvoTotal != null) {
            setShootPlan({});
            setActiveWpn(null);
          }
          if (c.kind === 'melee') {
            setLf(c.by);
            if (c.by === ap) {
              setFbk(function (fb) {
                return Array.from(new Set(fb.concat(R.engU(attU, ctx).map(function (x) { return x.id; }))));
              });
            }
          }
          if (c.ow && !c.owSub) {
            var owCost = R.stratCost11e(c.by, c.uid, 1, ctx, 'ow');
            spendCp(c.by, owCost);
            useS(c.by, 'ow', c.uid);
            patchU(c.tid, function (tu0) {
              return (tu0 && tu0.mv && !tu0.mv.locked)
                ? Object.assign({}, tu0, { mv: Object.assign({}, tu0.mv, { locked: true, moved: true }) })
                : tu0;
            });
          }
        }

        if (isRandAtk && isHumanAtk && !r.atkRolled) {
          var fObj0 = parseAttackFormula11e(w.A);
          var atkDice0 = [];
          a.models.forEach(function (_, mIdx) {
            for (var di = 0; di < fObj0.count; di++) {
              var raw6 = R.r6();
              var dVal = fObj0.sides === 3 ? Math.ceil(raw6 / 2) : raw6;
              atkDice0.push({ mIdx: mIdx, dIdx: di, sides: fObj0.sides, raw: raw6, val: dVal, rr: false });
            }
          });
          var ats0 = computeAtsFromAtkDice(a.models, fObj0, atkDice0);
          var tot0 = ats0.reduce(function (s, x) { return s + x; }, 0);
          var diceFaces = atkDice0.map(function (d) { return d.raw; });
          if (diceFaces.length) setFxF(diceFaces);
          var logLine = 'Rolled ' + w.A + ' Attacks (' + a.models.length + ' model' + (a.models.length > 1 ? 's' : '') + '): [' +
            atkDice0.map(function (d) { return d.val; }).join(', ') + ']' +
            (fObj0.add || a.models.some(function (m) { return m.b; }) ? ' + bonuses' : '') + ' = ' + tot0 + ' Attacks!';
          L.push(logLine);
          setCb(Object.assign({}, c, {
            res: { st: 0, committed: true, atkRolled: true, atkDice: atkDice0, ats: ats0, total: tot0, log: L }
          }));
          return;
        }

        var ats = r.atkRolled && Array.isArray(r.ats)
          ? r.ats
          : a.models.map(function (x) { return Math.max(1, R.rx(w.A).t + x.b); });
        var total = ats.reduce(function (s, x) { return s + x; }, 0);
        if (!r.atkRolled) L.push('Attacks' + (isRandAtk ? ' (' + w.A + ')' : '') + ': ' + ats.join(' + ') + ' = ' + total);
        var sm = ats.reduce(function (acc, cnt, idx) {
          for (var j = 0; j < cnt; j++) acc.push(a.models[idx].mt || 0);
          return acc;
        }, []);
        var hr = Array.from({ length: total }, function (_, j) {
          if (a.tor) return { v: 0, ok: true, rr: true, auto: true, mt: sm[j] || 0 };
          var v = R.r6();
          var rrFlag = false;
          if (((a.r1 && v === 1) || (a.rha && !R.hitOk(v, a, w))) && !a.ow && !a.indBlind) {
            v = R.r6();
            rrFlag = true;
          }
          return { v: v, ok: R.hitOk(v, a, w), rr: rrFlag, mt: sm[j] || 0 };
        });
        if (a.tor) {
          applyOnHitEffects(total > 0);
          L.push('Torrent: ' + total + ' automatic hit' + (total === 1 ? '' : 's') + ' (Hit roll skipped).');
          var wrTor = Array.from({ length: total }, function (_, j) {
            var vW = R.r6();
            var rrW = false;
            if (!R.wndOk(vW, a) && (a.wra || (a.wr1 && vW === 1))) {
              vW = R.r6();
              rrW = true;
            }
            return { v: vW, ok: R.wndOk(vW, a), rr: rrW, mt: (hr[j] && hr[j].mt) || 0 };
          });
          n = { st: 2, ats: ats, total: total, hr: hr, hits: total, lh: 0, sus: 0, wr: wrTor, lmt: [], atkRolled: true, atkRr: !!r.atkRr };
          if (WH.aiStrats && WH.aiStrats.maybeAiRerollStep) {
            n = WH.aiStrats.maybeAiRerollStep(2, n, c, a, w, L, uiState, buildCtx(), uiActions);
          }
        } else {
          n = { st: 1, ats: ats, total: total, hr: hr, atkRolled: true, atkRr: !!r.atkRr };
          if (WH.aiStrats && WH.aiStrats.maybeAiRerollStep) {
            n = WH.aiStrats.maybeAiRerollStep(1, n, c, a, w, L, uiState, buildCtx(), uiActions);
          }
        }
      } else if (r.st === 1) {
        var anyHit = r.hr.some(function (x) { return x.ok; });
        applyOnHitEffects(anyHit);
        var critMin = a.critHit || 6;
        var noCritHit = !!(a.ow || a.noCritHit);
        var isCritH = function (x) { return !noCritHit && x.ok && !x.auto && x.v >= critMin; };
        var applyLH = a.lh && (!a.dw || useLH);
        var hits = r.hr.filter(function (x) { return x.ok; }).length;
        var crit = 0;
        var sus = 0;
        var wmt = [], lmt = [];
        r.hr.forEach(function (x) {
          if (!x.ok) return;
          var cr = isCritH(x);
          if (cr) crit++;
          if (cr && applyLH) lmt.push(x.mt || 0);
          else wmt.push(x.mt || 0);
          if (cr) {
            var extraHits = a.shd ? R.rx('D3').t : (a.sh || 0);
            sus += extraHits;
            for (var k = 0; k < extraHits; k++) wmt.push(x.mt || 0);
          }
        });
        var lh = applyLH ? crit : 0;
        var wr = Array.from({ length: hits - lh + sus }, function (_, j) {
          var v = R.r6();
          var rrFlag = false;
          if (!R.wndOk(v, a) && (a.wra || (a.wr1 && v === 1))) {
            v = R.r6();
            rrFlag = true;
          }
          return { v: v, ok: R.wndOk(v, a), rr: rrFlag, mt: wmt[j] || 0 };
        });
        if (a.critPrec && crit > 0 && !c.dynPrec) {
          c = Object.assign({}, c, { dynPrec: true });
          L.push('Grand Master of the Deathwing (Belial): ' + crit + ' Critical Hit' + (crit > 1 ? 's' : '') + ' unlock [PRECISION] (24.28)!');
        }
        L.push('Hits: ' + hits + (lh ? ' (' + lh + ' Lethal)' : '') + (a.lh && !applyLH ? ' (Lethal declined)' : '') + (sus ? ' (+' + sus + ' Sustained)' : ''));
        n = Object.assign({}, r, { st: 2, hits: hits, lh: lh, sus: sus, wr: wr, lmt: lmt });
        if (WH.aiStrats && WH.aiStrats.maybeAiRerollStep) {
          n = WH.aiStrats.maybeAiRerollStep(2, n, c, a, w, L, uiState, buildCtx(), uiActions);
        }
      } else if (r.st === 2) {
        var isCritW = function (x) { return x.ok && (x.v === 6 || (a.anti && x.v >= a.anti)); };
        var dw = a.dw ? r.wr.filter(isCritW).length : 0;
        var nw = r.wr.filter(function (x) { return x.ok; }).length + r.lh;
        var sm2 = r.wr
          .filter(function (x) { return x.ok && !(a.dw && isCritW(x)); })
          .map(function (x) { return x.mt || 0; })
          .concat(r.lmt || []);
        var dmw = a.dw ? r.wr.filter(isCritW).map(function (x) { return x.mt || 0; }) : [];
        var sr = R.seq(Array.from({ length: nw - dw }, function (_, j) {
          var sv0 = R.r6();
          var srRr = false;
          if (a.sr1 && sv0 === 1) { sv0 = R.r6(); srRr = true; }
          return { v: sv0, rr: srRr, mt: sm2[j] || 0 };
        }), a);
        if (a.lo && a.ldrName) {
          var spilledCnt = sr.filter(function (x) { return x.spilledToBg; }).length;
          L.push('[PRECISION] (24.28): allocated to ' + a.ldrName + (spilledCnt ? (' (' + spilledCnt + ' excess save' + (spilledCnt > 1 ? 's' : '') + ' spilled to Bodyguard)') : '') + '.');
        }
        L.push('Wounds: ' + nw + (dw ? ' (' + dw + ' Devastating, 1-model cap)' : ''));
        n = Object.assign({}, r, { st: 3, dw: dw, nw: nw, sr: sr, dmw: dmw });
        if (WH.aiStrats && WH.aiStrats.maybeAiRerollStep) {
          n = WH.aiStrats.maybeAiRerollStep(3, n, c, a, w, L, uiState, buildCtx(), uiActions);
        }
      } else {
        var u1 = units.find(function (x) { return x.id === c.uid; });
        var t1 = units.find(function (x) { return x.id === c.tid; });
        var dMod = a.dmgMod || 0;
        var failedSr = r.sr.filter(function (x) { return !x.ok; });
        var orderedFailedSr = failedSr.filter(function (x) { return !x.spilledToBg; }).concat(failedSr.filter(function (x) { return !!x.spilledToBg; }));
        var dmg = orderedFailedSr.map(function (x) { return Math.max(1, R.rx(w.D).t + dx + dMod + (x.mt || 0)); });
        var dwSrc = r.dmw && r.dmw.length === r.dw ? r.dmw : Array(r.dw).fill(0);
        var dwPkts = dwSrc.map(function (m) {
          return { dmg: Math.max(1, R.rx(a.usd6 ? 'D6' : w.D).t + dx + dMod + m), cap1: true, isMW: true };
        });
        var mw = dwPkts.reduce(function (s, p0) { return s + p0.dmg; }, 0);
        var hz = mkHz();
        var shakenNote = '';
        var sporeMW = 0;
        var sporeNote = '';
        if (c.kind === 'shoot' && w.n === 'Earthshaker Cannon' && r.hits > 0) {
          patchU(c.tid, function (x) { return Object.assign({}, x, { shaken: tNoVal, shakenUntil: tNoVal + 1 }); });
          shakenNote = 'Earthshaker Rounds: ' + t1.label + ' is Shaken (-2" Move and -2 to Charge rolls).';
          say(shakenNote);
        }
        if (c.kind === 'shoot' && w.n === 'Barblauncher' && r.hits > 0 && t1 && /Infantry/i.test(t1.kw || '') && !/Monster|Vehicle/i.test(t1.kw || '')) {
          patchU(c.tid, function (x) { return Object.assign({}, x, { shaken: tNoVal, shakenUntil: tNoVal + 1 }); });
          shakenNote = 'Disruption Bombardment (Barbgaunts): ' + t1.label + ' is Shaken (-2" Move and -2 to Charge rolls).';
          say(shakenNote);
        }
        if (c.kind === 'shoot' && w.n === 'Bio-plasmic Scream' && r.hits > 0 && t1) {
          var skRes = bsRoll(t1, { mod: -1, skipTested: true, label: 'Death Scream' });
          shakenNote = 'Death Scream (Screamer-Killer): ' + t1.label + ' Battle-shock (-1) = ' + skRes.tot + (skRes.pass ? ' (passed).' : ' (FAILED \u2014 Battle-shocked!).');
        }
        if (c.kind === 'shoot' && u1 && u1.name === 'Venerable Dreadnought' && r.hits > 0 && t1 && t1.gkGuided !== tNoVal) {
          patchU(c.tid, function (x) { return Object.assign({}, x, { gkGuided: tNoVal }); });
          say('Guidance of the Ancients (' + u1.label + '): friendly Grey Knights add +1 to Hit against ' + t1.label + ' this Shooting Phase.');
        }
        if (c.kind === 'shoot' && u1 && u1.name === 'Purgation Squad' && r.hits > 0 && t1 && !/Monster|Vehicle/i.test(t1.kw || '')) {
          patchU(c.tid, function (x) { return Object.assign({}, x, { shaken: tNoVal, shakenUntil: tNoVal + 1 }); });
          shakenNote = 'Righteous Persecution (' + u1.label + '): ' + t1.label + ' is Pinned (-2" Move and -2 to Charge rolls).';
          if (arm[u1.p] && arm[u1.p].f === 'greyknights' && hasDet(u1.p, 'Fires of Purgation')) {
            var fpA = R.r6(), fpB = R.r6();
            var fpPass = (fpA + fpB - 1) >= R.Ldn(t1, ctx);
            if (!fpPass) patchU(c.tid, function (x) { return Object.assign({}, x, { bs: true }); });
            shakenNote += ' Fires of Purgation Battle-shock (-1): ' + (fpA + fpB - 1) + ' vs Ld ' + R.Ldn(t1, ctx) + (fpPass ? ' (passed).' : ' (FAILED — Battle-shocked!).');
          }
          say(shakenNote);
        }
        if (c.kind === 'shoot' && /^Plagueburst Mortar$/i.test(w.n || '') && r.hits > 0) {
          var af = isAfflicted(t1);
          var needS = af ? 5 : 6;
          var sv = R.r6();
          if (sv >= needS) sporeMW = R.rx('D3').t;
          sporeNote = 'Spore-laced Shock Waves: rolled ' + sv + ' (needs ' + needS + '+) -> ' + (sporeMW ? sporeMW + ' MW!' : 'no effect.');
          say(sporeNote);
        }
        n = Object.assign({}, r, {
          st: 4, dmg: dmg, mw: mw, dwPkts: dwPkts, sporeMW: sporeMW, sporeNote: sporeNote,
          shakenNote: shakenNote, hz: hz, mk: r.sr.some(function (x) { return x.mk; })
        });
        if (WH.aiStrats && WH.aiStrats.maybeAiRerollStep) {
          n = WH.aiStrats.maybeAiRerollStep(4, n, c, a, w, L, uiState, buildCtx(), uiActions);
          dmg = n.dmg;
          hz = n.hz;
        }
        say(pl(u1.p) + ': ' + u1.label + (c.kind === 'shoot' ? ' shot ' : ' fought ') + t1.label + ' (' + w.n + '): ' +
          r.total + ' attacks, ' + r.hits + ' hits, ' + r.nw + ' wounds, ' + dmg.length + ' failed saves' + (mw ? ', ' + mw + ' DW MW' : '') + '.');
      }

      setCb(Object.assign({}, c, { res: Object.assign({}, stop(n), { log: L }) }));
    }

    function fireDeclaredSalvo(u) {
      if (!u || u.p !== ap || u.status !== 'placed' || u.selectedToShoot || ((u.cl || u.plundered) && !(R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : u.kt === 'con'))) return false;
      if (R.cant && R.cant(u, null, ctx)) {
        setMsg(u.label + ' cannot shoot: ' + R.cant(u, null, ctx));
        return false;
      }
      var rWs = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) {
        return w.t === 'r' && R.usable(w) && !(R.cant && R.cant(u, w, ctx)) && (u.shot || []).indexOf(w.n) < 0;
      });
      var attacks = [];
      rWs.forEach(function (w) {
        var tid = shootPlan[w.n];
        if (!tid) return;
        var valid = (R.tgts ? R.tgts(u, w, ctx) : []).some(function (z) { return z.t.id === tid; });
        if (valid) attacks.push({ w: w, tid: tid });
      });
      if (!attacks.length) {
        setMsg('Assign at least one weapon target before rolling.');
        return false;
      }
      var cl = attacks.map(function (item, idx) {
        return {
          kind: 'shoot',
          uid: u.id,
          w: item.w,
          tid: item.tid,
          by: u.p,
          salvoIdx: idx,
          salvoTotal: attacks.length
        };
      });
      var summary = attacks.map(function (item) {
        var tu0 = units.find(function (z) { return z.id === item.tid; });
        return item.w.n + ' \u2192 ' + (tu0 ? tu0.label : 'target');
      }).join('; ');
      say(pl(u.p) + ' declares shooting for ' + u.label + ': ' + summary + '.');
      setMsg('');
      var ch = R.chain(cl);
      setQa(ch[1] || null);
      setCb(ch[0]);
      return true;
    }

    function startMeleeCombat(u, targetEnemy) {
      if (!u || !targetEnemy || !u.pi || u.fought) return false;
      var ws = (R.WPof ? R.WPof(u, ctx) : []).filter(function (w) { return w.t === 'm' && R.usable(w); });
      var grp = function (o) { return ws.filter(function (z) { return (z.own || 'bg') === o; }); };
      var gs = ['bg'].concat(u.ldr ? ['ld'] : []).filter(function (o) { return grp(o).length > 0; });
      if (!gs.length) return false;
      setMsg('');
      var rawW = gs.reduce(function (acc, o) { return acc.concat(grp(o)); }, []);
      var cl = rawW.map(function (w, idx) {
        var addPrec = u.ec && (u.ldr ? w.own === 'ld' && /Character/.test(u.ldk || '') : /Character/.test(u.kw || ''));
        return {
          kind: 'melee',
          uid: u.id,
          w: addPrec ? Object.assign({}, w, { kw: (w.kw || '') + ' PREC' }) : w,
          tid: targetEnemy.id,
          by: u.p,
          salvoIdx: idx,
          salvoTotal: rawW.length
        };
      });
      var ok = cl.filter(function (c0) {
        var atk = R.calcAtk ? R.calcAtk(c0, ctx) : null;
        return atk && atk.models && atk.models.length;
      }).map(function (c0, idx, arr) {
        return Object.assign({}, c0, { salvoIdx: idx, salvoTotal: arr.length });
      });
      var finalList = ok.length ? ok : cl;
      var ch = R.chain(finalList);
      setQa(ch[1] || null);
      setCb(ch[0]);
      return true;
    }

    function advanceChain(qNode, usList) {
      var list = usList || units;
      var allSnap = [];
      list.forEach(function (u0) {
        (u0.models || []).forEach(function (m0) { allSnap.push(Object.assign({}, m0, { p: u0.p })); });
      });
      var snapCtx = buildCtx({ units: list, all: allSnap });
      var cur = qNode;
      while (cur) {
        var att = list.find(function (z) { return z.id === cur.uid; });
        var tgt = list.find(function (z) { return z.id === cur.tid; });
        if (!att || att.status !== 'placed' || !(att.models && att.models.length)) {
          cur = cur.nx || null;
          continue;
        }
        if (!tgt || tgt.status !== 'placed' || !(tgt.models && tgt.models.length)) {
          if (cur.kind === 'shoot' && !cur.ow) {
            var lostWpn = cur.w.n;
            patchU(att.id, function (x) {
              var nextShot = (x.shot || []).indexOf(lostWpn) >= 0 ? x.shot : (x.shot || []).concat([lostWpn]);
              return Object.assign({}, x, { shot: nextShot, selectedToShoot: true });
            });
          }
          say(pl(cur.by) + ': ' + att.label + '\u2019s declared ' + cur.w.n + ' attacks into ' + (tgt ? tgt.label : 'target') + ' are lost (target already destroyed).');
          cur = cur.nx || null;
          continue;
        }
        var atkCheck = R.calcAtk ? R.calcAtk(cur, snapCtx) : null;
        if (!atkCheck || !atkCheck.models || !atkCheck.models.length) {
          say(pl(cur.by) + ': ' + att.label + ' has no models able to attack ' + tgt.label + ' with ' + cur.w.n + '.');
          cur = cur.nx || null;
          continue;
        }
        setCb(cur);
        setQa(cur.nx || null);
        return;
      }
      setCb(null);
      setQa(null);
      if (qNode && qNode.kind === 'melee') {
        var attEnd = list.find(function (z) { return z.id === qNode.uid; });
        if (attEnd && attEnd.status === 'placed' && (attEnd.models || []).length) {
          setCn(qNode.uid);
        }
      }
    }

    function afterRes() {
      var c = cb;
      var r = c && c.res;
      if (!c || !r) return;
      var it = [];
      var aAfter = R.calcAtk ? R.calcAtk(c, ctx) : null;
      var dwList = r.dwPkts || (r.mw ? [{ dmg: r.mw, cap1: true, isMW: true }] : []);
      var spList = r.sporeMW ? Array(r.sporeMW).fill({ dmg: 1, cap1: false, isMW: true }) : [];
      var wpnQ = (r.dmg || []).concat(dwList);
      setCb(null);
      if (c.w.n === 'Dread of the Deep Void' && r.hits > 0) {
        patchU(c.tid, function (x) { return Object.assign({}, x, { rv: tNoVal }); });
      }
      if (c.kind === 'melee' && !qa) setCn(c.uid);
      var tu = units.find(function (x) { return x.id === c.tid; });
      var lp = aAfter ? !!aAfter.lp : (/PREC/.test(c.w.kw || '') && tu && tu.ldr && tu.models.some(function (m) { return m.ld; }));
      var lo = aAfter ? !!aAfter.lo : (lp && c.ld !== false);
      var isPsyAtk = /\b(?:PSY|Psychic)\b/i.test((aAfter && aAfter.kx) || (c.w && c.w.kw) || '');
      if (wpnQ.length) {
        it.push({
          uid: c.tid,
          q: wpnQ,
          mk: !!r.mk,
          pr: !!(aAfter ? aAfter.hasPrec : /PREC/.test(c.w.kw || '')),
          isPsy: isPsyAtk,
          sel: lp ? (lo ? 'ld' : 'bg') : undefined,
          src: { uid: c.uid, kind: c.kind }
        });
      }
      if (spList.length) {
        it.push({
          uid: c.tid,
          q: spList,
          mk: false,
          pr: false,
          isPsy: false,
          sel: undefined,
          src: { uid: c.uid, kind: c.kind }
        });
      }
      if (c.kind === 'melee' && tu && tu.name === 'Chaos Spawn' && r.nw > 0) {
        var dd = Array.from({ length: Math.min(6, r.nw) }, function () { return R.r6(); });
        var k = dd.filter(function (v) { return v >= 4; }).length;
        say(pl(tu.p) + ': Lethal Ichor (' + tu.label + '): ' + dd.join(', ') + ' -> ' + k + ' MW.');
        if (k) it.push({ uid: c.uid, q: Array(k).fill({ dmg: 1, cap1: false, isMW: true }) });
      }
      if (r.hz && ((r.hz.fails != null && r.hz.fails > 0) || (r.hz.fails == null && r.hz.v <= (r.hz.t || 1))) && r.hz.mw > 0) {
        it.push({ uid: c.uid, q: Array(r.hz.mw).fill({ dmg: 1, cap1: false, isMW: true }) });
      }
      if (it.length) {
        setAl({ uid: it[0].uid, q: it[0].q, forced: false, mk: it[0].mk, pr: it[0].pr, isPsy: !!it[0].isPsy, sel: it[0].sel, src: it[0].src, pq: it.slice(1) });
      } else if (qa) {
        advanceChain(qa, units);
      }
    }

    function explode(tu, tm, pq, ddSpecArg, isTrArg) {
      var rep = [], items = [];
      var isTr = isTrArg != null ? !!isTrArg : /Transport/i.test(tu.kw || '');
      var ddSpec = ddSpecArg || (R.deadlyDemiseOf11e && R.deadlyDemiseOf11e(tu)) || (isTr ? 'D3' : null);
      var cur = all.filter(function (o) { return o.id.indexOf(tu.id) !== 0; });
      var ups = {};
      if (isTr) {
        var cargo = units.filter(function (c) { return c.inT === tu.id && c.status === 'embarked'; });
        if (!cargo.length) rep.push({ h: 'Step 1: Emergency Disembark (18.05)', t: 'No embarked units.' });
        cargo.forEach(function (c) {
          var n = c.models.length;
          var r0 = c.models[0].r;
          var mkX = function (pm) {
            return {
              rect: [tm.x - 10, tm.y - 10, tm.x + 10, tm.y + 10],
              pm: pm,
              ok: function (t) { return t.every(function (q) { return G.ed(tm, Object.assign({}, q, { r: r0 })) <= 6 + 1e-9; }); }
            };
          };
          var t = G.autoLayout(null, c.p, n, cur, mkX(function (q) { return G.free(q, cur, r0, board, terrain) && G.ed(tm, Object.assign({}, q, { r: r0 })) <= 6 + 1e-9; }), r0, '', undefined, undefined, board, terrain) ||
            G.autoLayout(null, c.p, n, [], mkX(function (q) { return G.free(q, [], r0, board, terrain) && G.ed(tm, Object.assign({}, q, { r: r0 })) <= 6 + 1e-9; }), r0, '', undefined, undefined, board, terrain) ||
            Array.from({ length: n }, function () { return { x: tm.x, y: tm.y }; });
          ups[c.id] = t;
          cur = cur.concat(t.map(function (q) { return { placed: true, x: q.x, y: q.y, r: r0 }; }));
          var hz = R.resolveHazardRolls11e(c, n, null, { disembark: true, fid: arm[c.p] && arm[c.p].f });
          rep.push({
            h: 'Step 1: Emergency Disembark (6", 18.05)',
            t: c.label + ' disembarks wholly within 6" of ' + tu.label + ', is Battle-shocked, and makes ' + n + ' Hazard roll' + (n > 1 ? 's' : '') + ' (1\u20132 fails -> ' + hz.mw + ' MW):',
            d: hz.rolls
          });
          if (hz.mw) items.push({ uid: c.id, q: Array(hz.mw).fill({ dmg: 1, cap1: false, isMW: true }) });
        });
      }
      if (ddSpec) {
        var a = R.r6();
        rep.push({
          h: (isTr ? 'Step 2: ' : 'Step 1: ') + 'Deadly Demise ' + ddSpec + ' (24.08' + (isTr ? ' \u2014 resolved AFTER Emergency Disembark' : '') + ')',
          t: 'Rolled ' + a + '. ' + (a === 6 ? ('A 6 means ' + tu.label + ' explodes! Every unit within 6" suffers ' + ddSpec + ' MW.') : 'Needs a 6 to explode \u2014 no explosion.')
        });
        if (a === 6) {
          units
            .filter(function (x) {
              return x.id !== tu.id && (
                (x.status === 'placed' && x.models.some(function (m) { return G.ed(m, tm) <= 6 + 1e-9; })) ||
                (ups[x.id] && ups[x.id].some(function (q) { return G.ed(Object.assign({}, q, { r: x.models[0].r }), tm) <= 6 + 1e-9; }))
              );
            })
            .forEach(function (x) {
              var n = R.rx(ddSpec).t;
              items.push({ uid: x.id, q: Array(n).fill({ dmg: 1, cap1: false, isMW: true }) });
              rep.push({ t: x.label + ' (' + pl(x.p) + ')' + (ups[x.id] ? ' [disembarked passenger]' : '') + ' suffers ' + n + ' MW from Deadly Demise ' + ddSpec + '.' });
            });
        }
      }
      rep.push({ h: (isTr ? 'Step 3: ' : 'Step 2: ') + 'Removal', t: tu.label + ' is removed from the battlefield.' });
      if (Object.keys(ups).length) {
        setUnits(function (us) {
          return us.map(function (x) {
            return ups[x.id]
              ? Object.assign({}, x, {
                  status: 'placed',
                  inT: null,
                  bs: true,
                  ed: true,
                  arrivedThisTurn: true,
                  mv: { type: 'Emergency Disembark', adv: 0, start: {}, locked: true, moved: true },
                  models: x.models.map(function (m, i) {
                    return Object.assign({}, m, { placed: true, x: ups[x.id][i].x, y: ups[x.id][i].y, distMoved: 99 });
                  })
                })
              : x;
          });
        });
      }
      setEx({ name: tu.label, p: tu.p, isTransport: isTr, ddSpec: ddSpec || '1', rep: rep, items: items.concat(pq || []) });
      say(tu.label + ' destroyed: ' + (isTr ? 'Emergency Disembark (6") then ' : '') + 'Deadly Demise ' + (ddSpec || '') + ' (6+).');
    }

    function exGo() {
      var it = ex ? ex.items : [];
      setEx(null);
      if (it.length) setAl({ uid: it[0].uid, q: it[0].q, forced: false, pq: it.slice(1) });
      else if (qa) advanceChain(qa, units);
    }

    function alloc(mid) {
      var u = unitOf(mid);
      if (!al || !u || u.id !== al.uid) return;
      var q = al.q.slice();
      var m = u.models.find(function (x) { return x.id === mid; });
      if (!m) return;
      if (al.mk && m.j !== 1) { setMsg('The first failed save must destroy Makari: click Makari.'); return; }
      if (!al.pr && m.ld && u.models.some(function (x) { return !x.ld; })) {
        setMsg('Non-Precision attacks must be allocated to the Bodyguard models first.');
        return;
      }
      if (al.sel === 'ld' && !m.ld && u.models.some(function (x) { return x.ld; })) {
        setMsg('Precision: allocate to the Leader.');
        return;
      }
      if (al.sel === 'bg' && m.ld && u.models.some(function (x) { return !x.ld; })) {
        setMsg('Precision: allocate to the Bodyguard.');
        return;
      }

      var item = q.shift();
      var d0 = typeof item === 'object' && item ? item.dmg : +item;
      var isMW = !!(typeof item === 'object' && item && item.isMW);
      var cap1 = !!(typeof item === 'object' && item && item.cap1);
      var isPsy = !!(al.isPsy || (typeof item === 'object' && item && item.isPsy));
      var curW = m.w == null ? (m.mx != null ? m.mx : R.Wof(u, m.j)) : m.w;
      var fn = R.fnpOf(u, isMW, ctx, { model: m, isPsychic: isPsy });
      var lastFnp = null;
      var d = d0;
      if (fn) {
        var dd = [];
        var ignored = 0;
        var taken = 0;
        for (var fi = 0; fi < d0; fi++) {
          if (taken >= curW) break;
          var fv = R.r6For ? R.r6For(u.p) : R.r6();
          dd.push(fv);
          if (fv >= fn) ignored++;
          else taken++;
        }
        d = taken;
        lastFnp = { model: m.n, need: fn, dice: dd, ignored: ignored, raw: d0, taken: taken, isMW: isMW, isPsy: isPsy };
        say(pl(u.p) + ': Feel No Pain (' + fn + '+) on ' + m.n + ': [' + dd.join(', ') + '] ignores ' + ignored + ' of ' + dd.length + (dd.length < d0 ? ' (model destroyed before remaining ' + (d0 - dd.length) + ' excess)' : '') + '.');
      }

      var w = curW - d;
      var lost = w < 0 ? -w : (fn && d0 - d - (lastFnp ? lastFnp.ignored : 0) > 0 ? (d0 - d - (lastFnp ? lastFnp.ignored : 0)) : 0);
      var ml = w > 0
        ? u.models.map(function (x) { return x.id === mid ? Object.assign({}, x, { w: w }) : x; })
        : u.models.filter(function (x) { return x.id !== mid; });
      say(pl(u.p) + ': ' + m.n + (w > 0
        ? (d > 0 ? (' took ' + d + ' damage (' + w + ' W left).') : (' ignored all damage via Feel No Pain (' + w + ' W left).'))
        : ' destroyed' + (cap1 && lost ? ' (' + lost + ' excess DW lost)' : '') + '.'));

      var r = G.coh(ml);
      var na = null;
      var pq = (al.pq || []).filter(function (e) { return ((units.find(function (z) { return z.id === e.uid; }) || {}).models || []).length; });
      var isTrDead = !ml.length && /Transport/i.test(u.kw || '');
      var ddSpecDead = !ml.length && R.deadlyDemiseOf11e ? R.deadlyDemiseOf11e(u) : null;
      var bt2 = !ml.length && (isTrDead || !!ddSpecDead);
      if (q.length && ml.length) {
        var ldrStillAlive = ml.some(function (x) { return x.ld; });
        var nextSel = (al.sel === 'ld' && !ldrStillAlive) ? 'bg' : al.sel;
        na = Object.assign({}, al, { q: q, mk: false, sel: nextSel, pr: (al.sel === 'ld' && !ldrStillAlive) ? false : al.pr, lastFnp: lastFnp });
      }
      else if (pq.length && !bt2) na = { uid: pq[0].uid, q: pq[0].q, forced: false, mk: !!pq[0].mk, pr: !!pq[0].pr, isPsy: !!pq[0].isPsy, sel: pq[0].sel, src: pq[0].src, lastFnp: lastFnp, pq: pq.slice(1) };

      var died = !ml.find(function (x) { return x.id === mid; });
      if (died) {
        setEv(function (e) {
          return e.concat([{
            o: u.p,
            kw: u.ldk ? (m.ld ? u.ldk : u.bgk) : u.kw,
            w: m.mx != null ? m.mx : R.Wof(u, m.j),
            j: m.j,
            dead: !ml.length,
            startN: u.initN || u.n,
            startOnObj: !!u.startOnObj
          }]);
        });
        if (al.src && al.src.kind === 'melee') {
          var deadKw = u.ldk ? (m.ld ? u.ldk : u.bgk) : (u.kw || '');
          var at = units.find(function (z) { return z.id === al.src.uid; });
          if (!/Monster|Vehicle/.test(deadKw) && at && at.name === 'Poxwalkers' && at.status === 'placed' && resurrectModels(at, 1)) {
            say(pl(at.p) + ': Curse of the Walking Pox: a destroyed Poxwalker rises.');
          }
          if (/Character/i.test(deadKw) && at && (at.name === 'Brotherhood Champion' || at.ldr === 'Brotherhood Champion')) {
            setCp(function (c0) { return c0.map(function (v0, i0) { return i0 === at.p ? v0 + 1 : v0; }); });
            say(pl(at.p) + ': Inspiring Exemplar (' + at.label + ') slew an enemy Character in melee: +1 CP!');
          }
          if (/Character/i.test(deadKw) && at && at.name === 'Lictor') {
            setCp(function (c0) { return c0.map(function (v0, i0) { return i0 === at.p ? v0 + 1 : v0; }); });
            say(pl(at.p) + ': Feeder Tendrils (' + at.label + ') slew an enemy Character in melee: +1 CP!');
          }
          if (at && at.name === 'The Red Terror' && /Infantry|Mounted|Beast/i.test(deadKw)) {
            var rtHeal = healModel(at, R.rx('D3').t + 2);
            if (rtHeal > 0) say(pl(at.p) + ': Swallow Whole (' + at.label + '): regains ' + rtHeal + ' wound(s)!');
          }
          if (!ml.length && at && at.name === 'Haruspex') {
            units
              .filter(function (eu) {
                return eu.p !== at.p && eu.id !== u.id && eu.status === 'placed' && (eu.models || []).length && R.edU(at, eu, ctx) <= 6 + 1e-9;
              })
              .forEach(function (eu) { bsRoll(eu, { skipTested: true, label: 'Grisly Spectacle' }); });
          }
        }
      }
      if (ml.length > 1 && !r.ok && !na) {
        say(u.label + ' is out of Coherency; models will be removed at End of Turn if not restored (03.03).');
      }
      var nextUnitsSnap = units.map(function (x) {
        return x.id === u.id ? Object.assign({}, R.rv(x, ml), { status: ml.length ? x.status : 'destroyed' }) : x;
      });
      setUnits(nextUnitsSnap);
      setAl(na);
      if (!na && !bt2 && qa) {
        advanceChain(qa, nextUnitsSnap);
      }
      setBadB(ml.length > 1 && !r.ok ? Array.from(r.bad).map(function (i) { return ml[i].id; }) : []);
      setMsg(!na && lastFnp
        ? ('Feel No Pain (' + lastFnp.need + '+) on ' + lastFnp.model + ': rolled [' + lastFnp.dice.join(', ') + '] — ignored ' + lastFnp.ignored + ', took ' + lastFnp.taken + ' damage.')
        : '');
      if (!ml.length) {
        say(u.label + ' was destroyed.');
        pgain(1 - u.p, 1, 'enemy unit destroyed');
        if (u.name === 'Wracks') pgain(u.p, 1, 'Wracks destroyed');
        if (bt2) explode(u, m, pq, ddSpecDead, isTrDead);
      }
    }

    function ablate() {
      var u = units.find(function (x) { return x.id === al.uid; });
      var q = al.q.slice(1);
      var pq = (al.pq || []).filter(function (e) { return ((units.find(function (z) { return z.id === e.uid; }) || {}).models || []).length; });
      patchU(u.id, function (x) { return Object.assign({}, x, { abl: true }); });
      say(pl(u.p) + ': ' + u.label + ' uses Ablative Plating: damage reduced to 0.');
      if (q.length) { setAl(Object.assign({}, al, { q: q, mk: false })); return; }
      if (pq.length) { setAl({ uid: pq[0].uid, q: pq[0].q, forced: false, pq: pq.slice(1) }); return; }
      setAl(null);
      if (qa) { advanceChain(qa, units); }
    }

    /* ---- 11e 3-Stage Charge State Machine (Roll 2D6 -> Select Targets -> Model-by-Model Move) ---- */

    function stopAutoMoveCharge11e(keepCg) {
      if (cgAutoTimerRef.current) {
        clearTimeout(cgAutoTimerRef.current);
        cgAutoTimerRef.current = null;
      }
      if (keepCg && cgRef.current && cgRef.current.autoStepping) {
        var pausedCg = Object.assign({}, cgRef.current, { autoStepping: false });
        cgRef.current = pausedCg;
        setCg(pausedCg);
      }
    }

    function rollChargeImpactMW(u, t) {
      if (!u || !t) return null;
      if (u.name === 'Warboss in Mega Armour' || u.ldr === 'Warboss in Mega Armour') {
        var kv = R.r6();
        var kmw = kv >= 3 ? R.rx('D3').t : 0;
        say(pl(u.p) + ': Krushin\u2019 Impetus: rolled ' + kv + (kmw ? ' -> ' + kmw + ' MW!' : ' -> no effect.'));
        return { name: 'Krushin\u2019 Impetus (Warboss in Mega Armour)', v: kv, need: 3, mw: kmw, tid: t.id, tlabel: t.label };
      }
      if (u.name === 'Contemptor-Achillus Dreadnought') {
        var dv = R.r6();
        var dmw = dv >= 2 ? R.rx('D3').t : 0;
        say(pl(u.p) + ': Dread Foe: rolled ' + dv + (dmw ? ' -> ' + dmw + ' MW!' : ' -> no effect.'));
        return { name: 'Dread Foe (Contemptor-Achillus)', v: dv, need: 2, mw: dmw, tid: t.id, tlabel: t.label };
      }
      if (u.name === 'Brutalis Dreadnought') {
        var bv = R.r6();
        var bmw = bv === 6 ? (R.rx('D3').t + 3) : bv >= 4 ? 3 : bv >= 2 ? R.rx('D3').t : 0;
        say(pl(u.p) + ': Brutalis Charge: rolled ' + bv + (bmw ? ' -> ' + bmw + ' MW!' : ' -> no effect.'));
        return { name: 'Brutalis Charge (Brutalis Dreadnought)', v: bv, need: 2, mw: bmw, tid: t.id, tlabel: t.label };
      }
      if (u.name === 'Assault Intercessors with Jump Packs') {
        var jRolls = (u.models || []).filter(function (m) { return !m.ld && m.placed !== false; }).map(function () { return R.r6(); });
        var jMw = jRolls.filter(function (v0) { return v0 >= 4; }).length;
        say(pl(u.p) + ': Hammer of Wrath: rolled [' + jRolls.join(', ') + '] -> ' + (jMw ? jMw + ' MW!' : 'no effect.'));
        return { name: 'Hammer of Wrath (Jump Pack Intercessors)', v: jRolls.join(', '), need: 4, mw: jMw, tid: t.id, tlabel: t.label };
      }
      if (u.name === 'Krootox Rampagers') {
        var rRolls = (u.models || []).map(function () { return R.r6(); });
        var rMw = rRolls.reduce(function (s, v0) { return s + (v0 >= 4 ? R.rx('D3').t : 0); }, 0);
        say(pl(u.p) + ': Linebreakers: rolled [' + rRolls.join(', ') + '] -> ' + (rMw ? rMw + ' MW!' : 'no effect.'));
        return { name: 'Linebreakers (Krootox Rampagers)', v: rRolls.join(', '), need: 4, mw: rMw, tid: t.id, tlabel: t.label };
      }
      return null;
    }

    function declareCharge11e(uArg, opts) {
      stopAutoMoveCharge11e(false);
      var o = opts || {};
      var u = (uArg && typeof uArg === 'object' && uArg.id)
        ? units.find(function (x) { return x.id === uArg.id; })
        : (typeof uArg === 'string'
            ? units.find(function (x) { return x.id === uArg; })
            : mvUnit);
      if (!u || u.status !== 'placed' || !(u.models && u.models.length)) return false;
      if (cg && (cg.stage === 'targets' || cg.stage === 'move') && cg.uid !== u.id) {
        var activeU = units.find(function (x) { return x.id === cg.uid; });
        setMsg('Finish or cancel the active Charge for ' + (activeU ? activeU.label : 'the current unit') + ' first.');
        return false;
      }

      var heroicMode = o.heroicMode || null;
      var hiBaseCost = heroicMode === 'fray' ? 2 : 1;
      if (heroicMode) {
        var hiCost = R.stratCost11e ? R.stratCost11e(u.p, u.id, hiBaseCost, ctx, 'hi') : hiBaseCost;
        if (cp[u.p] < hiCost || (R.canS && !R.canS(u.p, 'hi', u.id, ctx))) {
          setMsg('Heroic Intervention unavailable (needs ' + hiCost + ' CP and unused this phase).');
          return false;
        }
      }

      var chk = R.canDeclareCharge11e
        ? R.canDeclareCharge11e(u, ctx, { heroicMode: heroicMode })
        : { ok: !(R.cantCh && R.cantCh(u, ctx)), why: (R.cantCh && R.cantCh(u, ctx)) || '', minDist: 8, enemyIds: [] };
      if (!chk.ok) {
        setMsg(u.label + ' cannot declare a charge: ' + chk.why + '.');
        return false;
      }

      if (heroicMode) {
        var hiCost2 = R.stratCost11e ? R.stratCost11e(u.p, u.id, hiBaseCost, ctx, 'hi') : hiBaseCost;
        spendCp(u.p, hiCost2);
        useS(u.p, 'hi', u.id);
        say(pl(u.p) + ' spends ' + hiCost2 + ' CP: Heroic Intervention (' +
          (heroicMode === 'fray' ? 'Into the Fray, max 6"' : 'Leap to Defend') + ') with ' + u.label + '!');
      } else {
        say(pl(u.p) + ': ' + u.label + ' declares a Charge (nearest enemy at ' + chk.minDist.toFixed(1) + '").');
      }

      var nextCg = {
        uid: u.id,
        p: u.p,
        stage: 'roll',
        sky: !!(o.sky && /Fly/i.test(u.kw || '')),
        heroicMode: heroicMode,
        d: chk.minDist,
        e: 0,
        enemyIds12: chk.enemyIds || [],
        maxDist: 0,
        eligibleTids: [],
        tids: [],
        start: null,
        movedIds: [],
        autoStepping: false,
        res: null
      };
      setMu(u.id);
      setCt([]);
      setBadB([]);
      setMsg('');
      cgRef.current = nextCg;
      setCg(nextCg);
      return true;
    }

    function toggleChargeSky() {
      if (!cg || cg.stage !== 'roll' || cg.res) return;
      var u = units.find(function (x) { return x.id === cg.uid; });
      if (!u || !/Fly/i.test(u.kw || '')) return;
      var ns = !cg.sky;
      var nextCg = Object.assign({}, cg, { sky: ns });
      cgRef.current = nextCg;
      setCg(nextCg);
      say(pl(u.p) + ': ' + u.label + (ns ? ' declares Taking to the Skies for its Charge (21.03).' : ' cancels Taking to the Skies.'));
    }

    function rollCharge(rr) {
      if (!cg) return;
      var u = units.find(function (x) { return x.id === cg.uid; });
      if (!u) return;
      var cost = R.stratCost11e(u.p, u.id, 1, ctx, 'rr');
      if (rr === 6 && (!R.canS(u.p, 'rr', u.id, ctx) || cp[u.p] < cost)) return;

      var pr = cg.res;
      var a = (rr === 6 || rr === 3 || rr === 5 || !pr) ? R.r6() : pr.a;
      var b = (rr === 6 || rr === 4 || rr === 5 || !pr) ? R.r6() : pr.b;
      var fr = [];
      var shPen = R.isShaken(u, ctx) ? 2 : 0;
      var mvMod = R.getMoveMod ? R.getMoveMod(u, ctx) : {};
      var mbBonus = mvMod.chargeBonus || 0;

      var uFid = arm[u.p] && arm[u.p].f;
      var uHooks = R.getFactionHooks ? R.getFactionHooks(uFid) : null;
      var hasFreeChargeReroll = !!(
        u.ldr === 'Blade Champion' ||
        (uFid === 'drukhari' && empOn(u)) ||
        (uHooks && typeof uHooks.canChargeReroll === 'function' && uHooks.canChargeReroll(u, ctx))
      );

      if (rr === 6) {
        spendCp(u.p, cost);
        useS(u.p, 'rr', u.id);
        say(pl(u.p) + ' spends ' + cost + ' CP: Command Re-Roll (full 2D6 Charge re-roll, 15.02).');
      }

      /* ---- New 11e Streamlined Stage 1: Roll 2D6 BEFORE Selecting Targets (11.02 & 11.04) ---- */
      if (cg.stage === 'roll') {
        var minNeed = cg.d || 0;
        var calc0 = R.computeChargeMaxDist11e
          ? R.computeChargeMaxDist11e(u, a, b, { sky: cg.sky, heroicMode: cg.heroicMode }, ctx)
          : { maxDist: Math.max(0, a + b + mbBonus - shPen - (cg.sky && !/Hover/i.test(u.kw || '') ? 2 : 0)), bonus: mbBonus, shakenPen: shPen, sky: !!cg.sky, skyPen: (cg.sky && !/Hover/i.test(u.kw || '') ? 2 : 0) };

        var bcf11 = false;
        if (!pr && hasFreeChargeReroll && calc0.maxDist < minNeed && (uFid === 'drukhari' || (ai && u.p === 1))) {
          var ba0 = R.r6(), bb0 = R.r6();
          fr.push([1, a, ba0], [2, b, bb0]);
          a = ba0; b = bb0; bcf11 = true;
          calc0 = R.computeChargeMaxDist11e
            ? R.computeChargeMaxDist11e(u, a, b, { sky: cg.sky, heroicMode: cg.heroicMode }, ctx)
            : { maxDist: Math.max(0, a + b + mbBonus - shPen - calc0.skyPen), bonus: mbBonus, shakenPen: shPen, sky: !!cg.sky, skyPen: calc0.skyPen };
        }
        var aiCpRr11 = false;
        if (!pr && ai && u.p === 1 && calc0.maxDist < minNeed &&
            WH.aiStrats && WH.aiStrats.shouldAiRerollCharge &&
            WH.aiStrats.shouldAiRerollCharge(u, minNeed, shPen + (calc0.skyPen || 0), mbBonus, uiState, buildCtx())) {
          var crrCost11 = R.stratCost11e(1, u.id, 1, buildCtx(), 'rr');
          spendCp(1, crrCost11);
          useS(1, 'rr', u.id);
          var ca0 = R.r6(), cb0 = R.r6();
          fr.push([1, a, ca0], [2, b, cb0]);
          say('Player B (AI) spends ' + crrCost11 + ' CP: Command Re-Roll on ' + u.label + ' 2D6 Charge (' + a + '+' + b + ' → ' + ca0 + '+' + cb0 + ')!');
          a = ca0; b = cb0; aiCpRr11 = true;
          calc0 = R.computeChargeMaxDist11e
            ? R.computeChargeMaxDist11e(u, a, b, { sky: cg.sky, heroicMode: cg.heroicMode }, ctx)
            : { maxDist: Math.max(0, a + b + mbBonus - shPen - calc0.skyPen), bonus: mbBonus, shakenPen: shPen, sky: !!cg.sky, skyPen: calc0.skyPen };
        }

        var elig = R.eligibleChargeTargets11e
          ? R.eligibleChargeTargets11e(u, calc0.maxDist, ctx, { heroicMode: cg.heroicMode })
          : [];
        if (a === 1 && b === 1 && calc0.bonus <= 0) {
          elig = [];
        }

        var ok11 = elig.length > 0;
        var canTryHigher = elig.length < (cg.enemyIds12 ? cg.enemyIds12.length : 1);
        var resMsg11 = ok11
          ? ('Maximum Distance: ' + calc0.maxDist + '". ' + elig.length + ' enemy unit' + (elig.length > 1 ? 's' : '') + ' in range \u2014 press Confirm to select Charge Target(s).')
          : ('Maximum Distance: ' + calc0.maxDist + '" \u2014 no enemy unit is within ' + calc0.maxDist + '" (nearest is ' + minNeed.toFixed(1) + '"). Charge fails.');

        if (!pr) {
          patchU(u.id, function (x) { return Object.assign({}, x, { cd: true }); });
        }

        var nextCg11 = Object.assign({}, cg, {
          maxDist: calc0.maxDist,
          eligibleTids: elig.map(function (z) { return z.t.id; }),
          res: {
            a: a,
            b: b,
            maxDist: calc0.maxDist,
            msg: resMsg11,
            ok: ok11,
            canTryHigher: canTryHigher,
            need: minNeed,
            pen: calc0.shakenPen,
            cb: calc0.bonus,
            sky: calc0.sky,
            skyPen: calc0.skyPen,
            bc: bcf11 || rr === 5 || !!(pr && pr.bc),
            rr: rr === 6 || aiCpRr11 || !!(pr && pr.rr),
            fr: (pr && pr.fr ? pr.fr : []).concat(
              fr,
              rr === 5 ? [[1, pr.a, a], [2, pr.b, b]] : [],
              rr === 3 ? [[1, pr.a, a]] : [],
              rr === 4 ? [[2, pr.b, b]] : []
            )
          }
        });
        cgRef.current = nextCg11;
        setCg(nextCg11);
        say(pl(u.p) + ': ' + u.label + ' Charge Roll: ' + a + ' + ' + b +
          (calc0.bonus ? ' + ' + calc0.bonus : '') +
          (calc0.shakenPen ? ' \u2212 ' + calc0.shakenPen + ' (Shaken)' : '') +
          (calc0.skyPen ? ' \u2212 ' + calc0.skyPen + ' (Skies)' : '') +
          ' = ' + calc0.maxDist + '" Max Distance (' + elig.length + ' target' + (elig.length === 1 ? '' : 's') + ' in range).');
        return;
      }

      /* ---- Legacy / AI Modal Path (!cg.stage) ---- */
      var ts = (cg.tids || [cg.tid])
        .map(function (id) { return units.find(function (x) { return x.id === id; }); })
        .filter(Boolean);
      var t = ts[0];
      if (!t) return;
      var need = cg.d - cg.e;

      if (!pr && ai && u.p === 1 && uFid === 'orcs' && hasDet(1, 'Green Tide') && a + b + mbBonus - shPen < need) {
        if (a === 1) { var v1 = R.r6(); fr.push([1, 1, v1]); a = v1; }
        if (b === 1) { var v2 = R.r6(); fr.push([2, 1, v2]); b = v2; }
      }
      var bcf = false;
      if (!pr && hasFreeChargeReroll && a + b + mbBonus - shPen < need && (uFid === 'drukhari' || (ai && u.p === 1))) {
        var ba = R.r6(), bb = R.r6();
        fr.push([1, a, ba], [2, b, bb]);
        a = ba; b = bb; bcf = true;
      }
      var aiCpRrLeg = false;
      if (!pr && ai && u.p === 1 && a + b + mbBonus - shPen < need &&
          !(cg.heroicMode === 'fray' && need > 6) &&
          WH.aiStrats && WH.aiStrats.shouldAiRerollCharge &&
          WH.aiStrats.shouldAiRerollCharge(u, need, shPen, mbBonus, uiState, buildCtx())) {
        var crrCostL = R.stratCost11e(1, u.id, 1, buildCtx(), 'rr');
        spendCp(1, crrCostL);
        useS(1, 'rr', u.id);
        var caL = R.r6(), cbL = R.r6();
        fr.push([1, a, caL], [2, b, cbL]);
        say('Player B (AI) spends ' + crrCostL + ' CP: Command Re-Roll on ' + u.label + ' 2D6 Charge (' + a + '+' + b + ' → ' + caL + '+' + cbL + ')!');
        a = caL; b = cbL; aiCpRrLeg = true;
      }

      var effRoll = Math.max(0, a + b + mbBonus - shPen);
      if (cg.heroicMode === 'fray' && effRoll > 6) effRoll = 6;
      var ok = effRoll >= need && !(a === 1 && b === 1 && mbBonus <= 0);
      var resMsg = ok ? (cg.heroicMode ? 'Heroic Intervention succeeds!' : 'The charge succeeds.') : 'The charge fails (needed ' + Math.ceil(need + shPen - mbBonus) + ' or more).';
      var pos = null;
      var krush = null;
      if (ok) {
        pos = R.chargeMove(u, ts, effRoll, ctx);
        if (!pos) {
          ok = false;
          resMsg = ai && u.p === 1 ? 'The charge fails.' : 'No legal per-model path reaches Engagement Range while keeping Coherency.';
        }
      }
      if (ok && t) {
        krush = rollChargeImpactMW(u, t);
      }
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          cd: true,
          chg: ok ? true : x.chg,
          heroicChg: cg.heroicMode ? ok : x.heroicChg,
          models: ok
            ? x.models.map(function (m) {
                var p0 = pos.find(function (q) { return q.id === m.id; });
                return p0 ? Object.assign({}, m, { x: p0.x, y: p0.y }) : m;
              })
            : x.models
        });
      });
      var legNext = Object.assign({}, cg, {
        res: {
          a: a, b: b, msg: resMsg, ok: ok, need: need, pen: shPen, cb: mbBonus, krush: krush,
          bc: bcf || rr === 5 || !!(pr && pr.bc),
          rr: rr === 6 || aiCpRrLeg || !!(pr && pr.rr),
          fr: (pr && pr.fr ? pr.fr : []).concat(
            fr,
            rr === 5 ? [[1, pr.a, a], [2, pr.b, b]] : [],
            rr === 3 ? [[1, pr.a, a]] : [],
            rr === 4 ? [[2, pr.b, b]] : []
          )
        }
      });
      cgRef.current = legNext;
      setCg(legNext);
      if (!cg.heroicMode) setOv(ok ? u.id : null);
      say(pl(u.p) + ': ' + u.label + ' charges ' + ts.map(function (x) { return x.label; }).join(' + ') + ': ' + effRoll + ' vs ' + need.toFixed(1) + '. ' + (ok ? 'Success.' : 'Failed.'));
    }

    function closeCg() {
      if (!cg) return;
      if (cg.stage === 'roll') {
        if (!cg.res) {
          cgRef.current = null;
          setCg(null);
          return;
        }
        var u = units.find(function (x) { return x.id === cg.uid; });
        if (!cg.eligibleTids || !cg.eligibleTids.length) {
          cgRef.current = null;
          setCg(null);
          setMsg((u ? u.label : 'Unit') + ': Charge failed (Maximum Distance ' + cg.maxDist + '" did not reach any enemy).');
          return;
        }
        var prePicked = cg.eligibleTids.length === 1 ? [cg.eligibleTids[0]] : [];
        var tgtStageCg = Object.assign({}, cg, {
          stage: 'targets',
          tids: prePicked
        });
        cgRef.current = tgtStageCg;
        setCg(tgtStageCg);
        setMu(cg.uid);
        setMsg(
          prePicked.length === 1
            ? ('Maximum Distance: ' + cg.maxDist + '". Target pre-selected \u2014 press Lock Targets & Move Models on the right!')
            : ('Maximum Distance: ' + cg.maxDist + '". Click enemy units within ' + cg.maxDist + '" to select Charge Targets, then press Lock Targets & Move Models.')
        );
        return;
      }
      var k = cg && cg.res && cg.res.krush;
      var okLeg = !!(cg && cg.res && cg.res.ok && !cg.heroicMode);
      var chgUidLeg = cg && cg.uid;
      cgRef.current = null;
      setCg(null);
      if (k && k.mw > 0) {
        queueMW([{ uid: k.tid, q: Array(k.mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
      } else if (okLeg && ai && chgUidLeg && WH.aiStrats && WH.aiStrats.tryAiCrushingImpact) {
        var uLeg = (unitsRef.current || units).find(function (z) { return z.id === chgUidLeg; });
        if (uLeg && uLeg.p === 1) WH.aiStrats.tryAiCrushingImpact(uLeg, uiState, buildCtx(), uiActions);
      }
    }

    function toggleChargeTarget11e(tid) {
      if (!cg || cg.stage !== 'targets') return false;
      var t = units.find(function (x) { return x.id === tid; });
      if (!t) return false;
      if ((cg.eligibleTids || []).indexOf(tid) < 0) {
        var u = units.find(function (x) { return x.id === cg.uid; });
        var dToT = u && R.edU ? R.edU(u, t, ctx) : 99;
        setMsg(t.label + ' is ' + dToT.toFixed(1) + '" away (outside your ' + cg.maxDist + '" Charge Roll).');
        return false;
      }
      var curTids = Array.isArray(cg.tids) ? cg.tids : [];
      var exists = curTids.indexOf(tid) >= 0;
      var nextTids = exists
        ? curTids.filter(function (id) { return id !== tid; })
        : curTids.concat([tid]);
      var nextCg = Object.assign({}, cg, { tids: nextTids });
      cgRef.current = nextCg;
      setCg(nextCg);
      setMsg(exists ? ('Removed Charge Target: ' + t.label + '.') : ('Selected Charge Target: ' + t.label + '.'));
      return true;
    }

    function confirmChargeTargets11e(explicitTids) {
      if (!cg || cg.stage !== 'targets') return false;
      var u = units.find(function (x) { return x.id === cg.uid; });
      if (!u) return false;
      var rawChosen = Array.isArray(explicitTids) ? explicitTids : (cg.tids || []);
      var chosen = rawChosen.filter(function (id) { return (cg.eligibleTids || []).indexOf(id) >= 0; });
      if (!chosen.length) {
        setMsg('Select at least one Charge Target within ' + cg.maxDist + '", or press Do Not Charge.');
        return false;
      }

      var start = {};
      (u.models || []).forEach(function (m) {
        start[m.id] = { x: m.x, y: m.y, a: m.a || 0 };
      });

      var targetUnits = chosen
        .map(function (id) { return units.find(function (x) { return x.id === id; }); })
        .filter(Boolean);
      var allTgtModels = [];
      targetUnits.forEach(function (tu) {
        (tu.models || []).forEach(function (tm) { if (tm.placed !== false) allTgtModels.push(tm); });
      });

      var sortedOwn = (u.models || [])
        .filter(function (m) { return m.placed !== false; })
        .slice()
        .sort(function (ma, mb) {
          var da = allTgtModels.length ? Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(ma, tm); })) : 0;
          var db = allTgtModels.length ? Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(mb, tm); })) : 0;
          return da - db;
        });

      var moveStageCg = Object.assign({}, cg, {
        stage: 'move',
        tids: chosen,
        start: start,
        movedIds: [],
        autoStepping: false
      });
      cgRef.current = moveStageCg;
      setCg(moveStageCg);
      if (sortedOwn.length) {
        pickIds([sortedOwn[0].id], u.id);
      }
      setBadB([]);
      setMsg('Drag each model of ' + u.label + ' up to ' + cg.maxDist + '" (within 1" of target if possible, else 2" ER), or use Auto-Move!');
      say(pl(u.p) + ': ' + u.label + ' locks Charge Target(s): ' + targetUnits.map(function (x) { return x.label; }).join(' + ') + '.');
      return true;
    }

    function declineCharge11e() {
      stopAutoMoveCharge11e(false);
      var curCg = cgRef.current || cg;
      if (!curCg) return;
      var u = units.find(function (x) { return x.id === curCg.uid; });
      if (u) {
        var snapStart = curCg.start;
        patchU(u.id, function (x) {
          return Object.assign({}, x, {
            cd: true,
            chg: false,
            heroicChg: false,
            models: snapStart
              ? x.models.map(function (m) {
                  return snapStart[m.id] ? Object.assign({}, m, { x: snapStart[m.id].x, y: snapStart[m.id].y, a: snapStart[m.id].a }) : m;
                })
              : x.models
          });
        });
        say(pl(u.p) + ': ' + u.label + (snapStart ? ' could not complete its Charge Move and snaps back to start positions.' : ' declines to make a Charge Move (11.02).'));
      }
      cgRef.current = null;
      setCg(null);
      pickIds([]);
      setBadB([]);
      setMsg('');
    }

    function resetChargeMove11e() {
      stopAutoMoveCharge11e(false);
      var curCg = cgRef.current || cg;
      if (!curCg || curCg.stage !== 'move' || !curCg.start) return;
      var u = units.find(function (x) { return x.id === curCg.uid; });
      if (u) {
        patchU(u.id, function (x) {
          return Object.assign({}, x, {
            models: x.models.map(function (m) {
              return curCg.start[m.id] ? Object.assign({}, m, { x: curCg.start[m.id].x, y: curCg.start[m.id].y, a: curCg.start[m.id].a }) : m;
            })
          });
        });
      }
      var resetCg = Object.assign({}, curCg, { movedIds: [], autoStepping: false });
      cgRef.current = resetCg;
      setCg(resetCg);
      setBadB([]);
      setMsg('Models reset to starting positions.');
    }

    function stepOneChargeModel11e(fromAutoLoop) {
      var curCg = cgRef.current;
      var curUnits = unitsRef.current || units;
      if (!curCg || curCg.stage !== 'move') return 'done';
      var u = curUnits.find(function (x) { return x.id === curCg.uid; });
      if (!u || !(u.models && u.models.length)) return 'done';

      var placedModels = u.models.filter(function (m) { return m.placed !== false; });
      var movedSet = new Set(curCg.movedIds || []);
      var unmoved = placedModels.filter(function (m) { return !movedSet.has(m.id); });
      if (!unmoved.length) {
        if (!fromAutoLoop) setMsg('All models of ' + u.label + ' have been placed. Press Finish Charge Move!');
        return 'done';
      }

      var allTgtModels = [];
      (curCg.tids || []).forEach(function (tid) {
        var tu = curUnits.find(function (z) { return z.id === tid; });
        if (tu && tu.models) {
          tu.models.forEach(function (tm) { if (tm.placed !== false) allTgtModels.push(tm); });
        }
      });

      unmoved.sort(function (ma, mb) {
        var da = allTgtModels.length ? Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(ma, tm); })) : 0;
        var db = allTgtModels.length ? Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(mb, tm); })) : 0;
        return da - db;
      });

      var mNext = unmoved[0];
      var allSnap = [];
      for (var ui = 0; ui < curUnits.length; ui++) {
        var u0 = curUnits[ui];
        var ms0 = u0.models || [];
        for (var mi = 0; mi < ms0.length; mi++) {
          allSnap.push(Object.assign({}, ms0[mi], { p: u0.p }));
        }
      }
      var liveCtx = buildCtx({ units: curUnits, all: allSnap });
      var hit = R.placeOneChargeModel11e
        ? R.placeOneChargeModel11e(u, mNext, curCg, liveCtx)
        : { x: mNext.x, y: mNext.y };
      var pt = hit || { x: mNext.x, y: mNext.y };

      var nextModels = u.models.map(function (m) {
        return m.id === mNext.id ? Object.assign({}, m, { x: pt.x, y: pt.y }) : m;
      });

      // On the final model, run a multi-anchor coherency repair pass (2" link, <=9" spread & 2" non-target keep-out)
      if (unmoved.length === 1 && G.coh && !G.coh(nextModels).ok) {
        var anchorM = nextModels.find(function (wm) {
          return allTgtModels.some(function (tm) { return G.inER(wm, tm); });
        }) || nextModels[0];
        var ownIds = new Set(nextModels.map(function (z) { return z.id; }));
        var tidSetRep = new Set(curCg.tids || []);
        var nonTgtEnModels = [];
        for (var nui = 0; nui < curUnits.length; nui++) {
          var nu0 = curUnits[nui];
          if (!nu0 || nu0.p === u.p || nu0.status !== 'placed' || tidSetRep.has(nu0.id)) continue;
          if (/Aircraft/i.test(nu0.kw || '') && !/Fly/i.test(u.kw || '')) continue;
          (nu0.models || []).forEach(function (nm0) { if (nm0.placed !== false) nonTgtEnModels.push(nm0); });
        }
        var staticOth = allSnap.filter(function (z) { return z.placed !== false && !ownIds.has(z.id); });
        var bl = R.chargeBlockers11e ? R.chargeBlockers11e(u, !!curCg.sky, liveCtx) : R.blockers(u, liveCtx);
        var kwEff = curCg.sky ? ((u.kw || '') + ' Fly') : (u.kw || '').replace(/\bFly\b/gi, '');

        for (var ri = 0; ri < nextModels.length; ri++) {
          if (G.coh(nextModels).ok) break;
          var badSet = G.coh(nextModels).bad;
          if (!badSet.has(ri) || nextModels[ri].id === anchorM.id) continue;
          var badM = nextModels[ri];
          var s0 = (curCg.start && curCg.start[badM.id]) || { x: badM.x, y: badM.y };
          var startBadM = Object.assign({}, badM, { x: s0.x, y: s0.y });
          var dStartBad = allTgtModels.length
            ? Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(startBadM, tm); }))
            : 0;
          var mr = G.rOf ? G.rOf(badM) : (badM.r || 0.7);
          var placedGood = nextModels.filter(function (z, zIdx) { return zIdx !== ri && !badSet.has(zIdx); });
          var anchors = (placedGood.length ? placedGood : [anchorM]).slice().sort(function (a, b) {
            return G.dist(a, anchorM) - G.dist(b, anchorM);
          });
          var fixedM = null;
          for (var ai0 = 0; ai0 < anchors.length && !fixedM; ai0++) {
            var anM = anchors[ai0];
            var ar = G.rOf ? G.rOf(anM) : (anM.r || 0.7);
            var ringD = mr + ar + 0.15;
            for (var ang = 0; ang < 360; ang += 30) {
              var radA = ang * Math.PI / 180;
              var candPt = { x: anM.x + Math.cos(radA) * ringD, y: anM.y + Math.sin(radA) * ringD };
              if (candPt.x < mr || candPt.x > board.W - mr || candPt.y < mr || candPt.y > board.H - mr) continue;
              var candM = Object.assign({}, badM, candPt);
              if (G.hitW(candM, candM, G.isR(badM) ? candM : mr, terrain)) continue;
              var othNow = staticOth.concat(nextModels.filter(function (z) { return z.id !== badM.id; }));
              if (othNow.some(function (z) { return G.ovl(z, candM); })) continue;
              if (nonTgtEnModels.some(function (ne) { return G.inER(candM, ne); })) continue;
              if (placedGood.some(function (pg) { return G.ed(candM, pg) > 9.0 - 1e-4; })) continue;
              if (allTgtModels.length) {
                var dEndBad = Math.min.apply(null, allTgtModels.map(function (tm) { return G.ed(candM, tm); }));
                if (dEndBad >= dStartBad - 1e-4 && dEndBad > 1e-4) continue;
              }
              if (G.findPath(s0, candPt, curCg.maxDist + 1e-5, badM, bl, kwEff, board, terrain)) {
                fixedM = candM;
                break;
              }
            }
          }
          if (fixedM) nextModels[ri] = fixedM;
        }
      }

      var nextUnits = curUnits.map(function (x) {
        return x.id === u.id ? Object.assign({}, x, { models: nextModels }) : x;
      });
      var nextMovedIds = (curCg.movedIds || []).concat([mNext.id]);
      var isLast = unmoved.length === 1;
      var nextCg = Object.assign({}, curCg, {
        movedIds: nextMovedIds,
        autoStepping: isLast ? false : !!curCg.autoStepping
      });

      unitsRef.current = nextUnits;
      cgRef.current = nextCg;
      setUnits(nextUnits);
      setCg(nextCg);
      pickIds([isLast ? mNext.id : unmoved[1].id], u.id);
      setBadB([]);

      if (isLast) {
        setMsg('Placed ' + nextMovedIds.length + '/' + placedModels.length + ' models of ' + u.label + '. Press Finish Charge Move (or drag any model to adjust)!');
        return 'done';
      }
      if (!fromAutoLoop) {
        setMsg('Placed ' + mNext.n + ' (' + nextMovedIds.length + '/' + placedModels.length + '). Press Auto-Move Next Model, Auto-Move All, or drag manually.');
      }
      return 'more';
    }

    function autoMoveCharge11e() {
      var curCg = cgRef.current || cg;
      if (!curCg || curCg.stage !== 'move') return;
      stopAutoMoveCharge11e(false);
      var steppingCg = Object.assign({}, curCg, { autoStepping: true });
      cgRef.current = steppingCg;
      setCg(steppingCg);

      var tick = function () {
        cgAutoTimerRef.current = null;
        if (!cgRef.current || cgRef.current.stage !== 'move' || !cgRef.current.autoStepping) return;
        var res = stepOneChargeModel11e(true);
        if (res === 'more' && cgRef.current && cgRef.current.stage === 'move' && cgRef.current.autoStepping) {
          cgAutoTimerRef.current = setTimeout(tick, 55);
        }
      };
      tick();
    }

    function finishChargeMove11e() {
      stopAutoMoveCharge11e(false);
      var curCg = cgRef.current || cg;
      if (!curCg || curCg.stage !== 'move') return false;
      var curUnits = unitsRef.current || units;
      var u = curUnits.find(function (x) { return x.id === curCg.uid; });
      if (!u) return false;

      var allSnap = [];
      for (var ui = 0; ui < curUnits.length; ui++) {
        var u0 = curUnits[ui];
        var ms0 = u0.models || [];
        for (var mi = 0; mi < ms0.length; mi++) {
          allSnap.push(Object.assign({}, ms0[mi], { p: u0.p }));
        }
      }
      var liveCtx = buildCtx({ units: curUnits, all: allSnap });

      var chk = R.validateChargeEnd11e
        ? R.validateChargeEnd11e(u, curCg, liveCtx)
        : { ok: true, reason: '', badIds: [] };
      if (!chk.ok) {
        setBadB(chk.badIds || []);
        setMsg('Cannot finish Charge Move: ' + chk.reason + ' Drag offending model(s), Reset, or press Charge Failed (Snap Back).');
        return false;
      }

      var targetUnits = (curCg.tids || [])
        .map(function (id) { return curUnits.find(function (z) { return z.id === id; }); })
        .filter(Boolean);
      var primaryTgt = targetUnits[0] || null;
      var krush = primaryTgt ? rollChargeImpactMW(u, primaryTgt) : null;

      // 15.11 Heroic Intervention counts as having made a Charge move (chg: true for [LANCE]/abilities),
      // while heroicChg: true withholds the Charge bonus (Fights First) in R.fst().
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          cd: true,
          chg: true,
          heroicChg: curCg.heroicMode ? true : x.heroicChg
        });
      });

      cgRef.current = null;
      setCg(null);
      pickIds([]);
      setBadB([]);
      setMsg('');
      if (!curCg.heroicMode) setOv(u.id);
      say(pl(u.p) + ': ' + u.label + ' completed its ' +
        (curCg.heroicMode ? 'Heroic Intervention' : 'Charge Move') + ' into ' +
        targetUnits.map(function (z) { return z.label; }).join(' + ') + '!');
      checkTunnelsAndSpores(u, u.models, curUnits);

      if (krush && krush.mw > 0) {
        queueMW([{ uid: krush.tid, q: Array(krush.mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
      } else if (ai && u.p === 1 && !curCg.heroicMode && WH.aiStrats && WH.aiStrats.tryAiCrushingImpact) {
        var updatedU = Object.assign({}, u, { chg: true });
        var liveUsNow = curUnits.map(function (z) { return z.id === u.id ? updatedU : z; });
        WH.aiStrats.tryAiCrushingImpact(updatedU, uiState, buildCtx({ units: liveUsNow }), uiActions);
      }
      return true;
    }

    function beginPile(x) {
      var start = {};
      x.models.forEach(function (m) {
        var b = null;
        all.forEach(function (o) {
          if (o.p !== x.p && o.placed) {
            var d = G.ed(m, o);
            if (!b || d < b.d) b = { o: o, d: d };
          }
        });
        start[m.id] = b
          ? { x: m.x, y: m.y, tid: b.o.id, d0: b.d }
          : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'target', d0: 0 };
      });
      setPin({ uid: x.id, p: x.p, start: start });
      pickIds(x.models.map(function (m) { return m.id; }), x.id);
      setMsg('');
    }

    function putPile(pos) {
      if (!pin) return;
      patchU(pin.uid, function (u) {
        return Object.assign({}, u, {
          models: u.models.map(function (m) { return pos[m.id] ? Object.assign({}, m, { x: pos[m.id].x, y: pos[m.id].y }) : m; })
        });
      });
    }

    function cancelPile() {
      if (!pin) return;
      putPile(pin.start);
      setPin(null);
      setBadB([]);
    }

    function autoPile() {
      var u = units.find(function (x) { return x.id === pin.uid; });
      if (!u || !AI.aiPile) return;
      var pos = AI.aiPile(u, ctx);
      putPile(pos);
      setBadB([]);
      setMsg('Auto Pile In completed. Check coherency, then Finish Pile In.');
    }

    function finishPile() {
      var u = units.find(function (x) { return x.id === pin.uid; });
      var r = G.coh(u.models);
      if (!r.ok) {
        setBadB(Array.from(r.bad).map(function (i) { return u.models[i].id; }));
        setMsg('Cannot finish Pile In: ' + r.msg.join('; ') + '.');
        return;
      }
      var mv = u.models.some(function (m) { return G.dist(m, pin.start[m.id]) > 0; });
      var nowEng = R.engU ? R.engU(u, ctx).length > 0 : true;
      patchU(u.id, function (x) { return Object.assign({}, x, { pi: true, fought: nowEng ? x.fought : true }); });
      setPin(null);
      setBadB([]);
      pickIds([]);
      setMsg(nowEng ? '' : (u.label + ' completed Overrun Pile In (12.06) without reaching Engagement Range; activation complete.'));
      say(pl(u.p) + ': ' + u.label + (mv ? ' piled in' : ' did not move during Pile In') + (nowEng ? '.' : ' (Overrun complete, no enemy in Engagement Range).'));
      if (mv) checkTunnelsAndSpores(u, u.models);
    }

    function selFight(x, b) {
      if (pin && pin.uid !== x.id) cancelPile();
      setMu(x.id);
      setMsg('');
      if (!b && !x.pi && !x.fought && !(pin && pin.uid === x.id)) beginPile(x);
    }

    function conLimitOf(x) {
      return UI.shared && typeof UI.shared.conLimitOf === 'function' ? UI.shared.conLimitOf(x, ctx) : 3;
    }

    function conStart(x) {
      var ens = all.filter(function (o) { return o.placed && o.p !== x.p; });
      var start = {};
      var cLim = conLimitOf(x);
      var near = x.models.some(function (m) { return ens.some(function (o) { return G.ed(m, o) <= cLim; }); });
      x.models.forEach(function (m) {
        var b = null;
        ens.forEach(function (o) {
          var d = G.ed(m, o);
          if (!b || d < b.d) b = { o: o, d: d };
        });
        if (b && near) {
          start[m.id] = { x: m.x, y: m.y, tid: b.o.id, d0: b.d };
        } else {
          var q = null;
          terrain.obj.forEach(function (o, i) {
            var d = G.dist(m, o);
            if (!q || d < q.d) q = { o: o, d: d, i: i };
          });
          start[m.id] = q
            ? { x: m.x, y: m.y, tid: null, tx: q.o.x, ty: q.o.y, tn: 'Objective ' + (q.i + 1), d0: q.d }
            : { x: m.x, y: m.y, tid: null, tx: m.x, ty: m.y, tn: 'position', d0: 0 };
        }
      });
      return start;
    }

    function beginCon(x) {
      setPin({ uid: x.id, p: x.p, start: conStart(x), con: true });
      pickIds(x.models.map(function (m) { return m.id; }), x.id);
      setMsg('');
    }

    function autoCon() {
      var u = units.find(function (x) { return x.id === cn; });
      var cLim = conLimitOf(u);
      var start = pin && pin.uid === u.id && pin.con ? pin.start : conStart(u);
      var build = function (f) {
        var cur = all.filter(function (o) { return o.placed; }).map(function (o) {
          return start[o.id] ? Object.assign({}, o, { x: start[o.id].x, y: start[o.id].y }) : o;
        });
        var pos = {};
        u.models.forEach(function (m) {
          var s = start[m.id];
          var T = s.tid ? all.find(function (z) { return z.id === s.tid; }) : { x: s.tx, y: s.ty };
          var d = s.d0;
          var stop = s.tid ? 0.05 : 0;
          pos[m.id] = { x: s.x, y: s.y };
          var cDist = T ? G.dist(s, T) : 0;
          if (T && d > 0 && cDist > 1e-6) {
            for (var t = Math.min(cLim, d - stop) * f; t > 0.04; t -= 0.1) {
              var n = { x: s.x + (T.x - s.x) / cDist * t, y: s.y + (T.y - s.y) / cDist * t };
              if (!R.pileErr(u, m, s, n, cur.filter(function (z) { return z.id !== m.id; }), ctx)) {
                pos[m.id] = n;
                break;
              }
            }
          }
          cur = cur.map(function (z) { return z.id === m.id ? Object.assign({}, z, pos[m.id]) : z; });
        });
        return pos;
      };
      var pos = null;
      var fracs = [1, 0.75, 0.5, 0.25];
      for (var fi = 0; fi < fracs.length; fi++) {
        var p0 = build(fracs[fi]);
        if (G.coh(u.models.map(function (m) { return Object.assign({}, m, p0[m.id]); })).ok) {
          pos = p0;
          break;
        }
      }
      if (!pos) { setMsg('No automatic move keeps ' + u.label + ' in Coherency. Drag manually or Skip.'); return; }
      setPin({ uid: u.id, p: u.p, start: start, con: true });
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          models: x.models.map(function (m) { return Object.assign({}, m, { x: pos[m.id].x, y: pos[m.id].y }); })
        });
      });
      pickIds(u.models.map(function (m) { return m.id; }), u.id);
      setBadB([]);
      setMsg('Auto Consolidate moved models up to ' + cLim + ' Units. Finish Consolidate or Reset.');
    }

    function finishCon() {
      var u = units.find(function (x) { return x.id === cn; });
      var r = G.coh(u.models);
      if (!r.ok) {
        setBadB(Array.from(r.bad).map(function (i) { return u.models[i].id; }));
        setMsg('Cannot finish Consolidate: ' + r.msg.join('; ') + '.');
        return;
      }
      var mv = u.models.some(function (m) { return G.dist(m, pin.start[m.id]) > 0; });
      say(pl(u.p) + ': ' + u.label + (mv ? ' consolidated.' : ' did not move while consolidating.'));
      if (mv) checkTunnelsAndSpores(u, u.models);
      setPin(null);
      setCn(null);
      setBadB([]);
      pickIds([]);
      setMsg('');
    }

    function skipCon() {
      if (pin) putPile(pin.start);
      setPin(null);
      setCn(null);
      setBadB([]);
      pickIds([]);
      setMsg('');
    }

    /* ---- Stratagems, Scoring, Phases & AI Step ---- */

    function runExplosives(u, t) {
      var cost = R.stratCost11e(u.p, u.id, 1, ctx, 'exp');
      if (!R.canS(u.p, 'exp', u.id, ctx) || cp[u.p] < cost) return;
      spendCp(u.p, cost);
      useS(u.p, 'exp', u.id);
      var dd = Array.from({ length: 6 }, function () { return R.r6(); });
      var mw = dd.filter(function (v) { return v >= 4; }).length;
      say(pl(u.p) + ' spends ' + cost + ' CP: Explosives (15.05) -> [' + dd.join(', ') + '] = ' + mw + ' MW.');
      if (mw) queueMW([{ uid: t.id, q: Array(mw).fill({ dmg: 1, cap1: false, isMW: true }) }]);
    }

    function runCrush(u, t) {
      var cost = R.stratCost11e(u.p, u.id, 1, ctx, 'ci');
      if (!R.canS(u.p, 'ci', u.id, ctx) || cp[u.p] < cost) return;
      spendCp(u.p, cost);
      useS(u.p, 'ci', u.id);
      var n = Math.max(1, R.Tn(u, ctx));
      var dd = Array.from({ length: n }, function () { return R.r6(); });
      var sMW = Math.min(6, dd.filter(function (v) { return v === 1; }).length);
      var tMW = Math.min(6, dd.filter(function (v) { return v >= 5; }).length);
      say(pl(u.p) + ' spends ' + cost + ' CP: Crushing Impact (15.06) -> ' + tMW + ' MW to target, ' + sMW + ' MW to self.');
      var it = [];
      if (tMW) it.push({ uid: t.id, q: Array(tMW).fill({ dmg: 1, cap1: false, isMW: true }) });
      if (sMW) it.push({ uid: u.id, q: Array(sMW).fill({ dmg: 1, cap1: false, isMW: true }) });
      if (it.length) queueMW(it);
    }

    function stampStartOnObj(usList) {
      var objs = (terrain && terrain.obj) || [];
      return (usList || []).map(function (u) {
        var onObj = u.status === 'placed' && (u.models || []).some(function (m) {
          return m.placed !== false && objs.some(function (o) { return M.objIn && M.objIn(m, o, terrain); });
        });
        return Object.assign({}, u, { startOnObj: onObj });
      });
    }

    function cardNameOf(k) {
      return (R.CARD_BY_ID && R.CARD_BY_ID[k] && R.CARD_BY_ID[k].n) || k;
    }

    function enqueueSecPromptsFromNominations(nominations, deckPair) {
      if (!Array.isArray(nominations) || !nominations.length) return;
      var prompts = [];
      nominations.forEach(function (nom) {
        if (!nom) return;
        if (nom.type === 'tempting_target') {
          var ownerP = nom.cardOwner != null ? nom.cardOwner : 0;
          var chooserP = nom.chooser != null ? nom.chooser : (1 - ownerP);
          var defObj = nom.defaultObj != null ? nom.defaultObj : 0;
          if (ai && chooserP === 1) {
            if (deckPair && deckPair[ownerP]) deckPair[ownerP].temptingPending = false;
            prompts.push({ kind: 'tempting_ai_picked', cardOwner: ownerP, chooser: 1, objIdx: defObj });
            say('A Tempting Target (' + pl(ownerP) + '): Opponent ' + pl(1) + ' (AI) nominated Objective ' + (defObj + 1) + '.');
          } else {
            prompts.push({ kind: 'tempting_pick', cardOwner: ownerP, chooser: chooserP, selectedObj: defObj });
          }
        } else if (nom.type === 'beacon') {
          var bOwner = nom.cardOwner != null ? nom.cardOwner : 0;
          if (ai && bOwner === 1) {
            if (deckPair && deckPair[1]) deckPair[1].beaconPending = false;
            var aiBu = (unitsRef.current || units).find(function (z) { return z.id === nom.defaultUid; });
            if (aiBu) say('Beacon (Player B AI): ' + aiBu.label + ' nominated as Beacon unit.');
          } else {
            prompts.push({ kind: 'beacon_pick', cardOwner: bOwner, chooser: bOwner, selectedUid: nom.defaultUid || '' });
          }
        }
      });
      if (prompts.length) {
        setSecQueue(function (prev) { return (prev || []).concat(prompts); });
      }
    }

    function openSecPrompt(promptObj) {
      if (!promptObj) return;
      setSecQueue(function (prev) { return [promptObj].concat(prev || []); });
    }

    function updateSecPrompt(patchObj) {
      if (!patchObj) return;
      setSecQueue(function (prev) {
        if (!prev || !prev.length) return prev;
        return [Object.assign({}, prev[0], patchObj)].concat(prev.slice(1));
      });
    }

    function confirmSecPrompt(opts) {
      var curP = secQueue && secQueue.length ? secQueue[0] : null;
      if (!curP) return;
      var o = opts || {};
      setSecQueue(function (prev) { return (prev || []).slice(1); });

      if (curP.kind === 'tempting_pick') {
        var tOwner = curP.cardOwner != null ? curP.cardOwner : 0;
        var chosenObj = o.selectedObj != null ? o.selectedObj : (curP.selectedObj != null ? curP.selectedObj : 0);
        setTemptingObj(tOwner, +chosenObj, false);
        return;
      }
      if (curP.kind === 'tempting_ai_picked') {
        var aOwner = curP.cardOwner != null ? curP.cardOwner : 0;
        syncSetDk(function (d) {
          return d.map(function (x, i) { return i === aOwner ? Object.assign({}, x, { temptingPending: false }) : x; });
        });
        return;
      }
      if (curP.kind === 'beacon_pick') {
        var bOwner = curP.cardOwner != null ? curP.cardOwner : 0;
        var chosenUid = o.selectedUid !== undefined ? o.selectedUid : curP.selectedUid;
        if (chosenUid) setBeaconUnit(bOwner, chosenUid, false);
        else {
          syncSetDk(function (d) {
            return d.map(function (x, i) { return i === bOwner ? Object.assign({}, x, { beaconPending: false }) : x; });
          });
        }
        return;
      }
      if (curP.kind === 'burden_pick') {
        var gOwner = curP.cardOwner != null ? curP.cardOwner : ap;
        var tStamp = curP.turnNo != null ? curP.turnNo : tNoVal;
        burdenConfirmedTurnRef.current[gOwner] = tStamp;
        var liveDkG = dkRef.current || dk;
        var gMap = (liveDkG[gOwner] && liveDkG[gOwner].burdenGuards) || {};
        var gSummary = Object.keys(gMap).filter(function (gk) { return !!gMap[gk]; }).map(function (gk) {
          var gu = (unitsRef.current || units).find(function (z) { return z.id === gMap[gk]; });
          return 'Obj ' + (+gk + 1) + ' (' + (gu ? gu.label : 'unit') + ')';
        });
        syncSetDk(function (d) {
          return d.map(function (x, i) { return i === gOwner ? Object.assign({}, x, { burdenConfirmedTurn: tStamp }) : x; });
        });
        if (gSummary.length) {
          say('Burden of Trust (' + pl(gOwner) + '): Guarding ' + gSummary.join(', ') + '.');
        }
        if (curP.resumeNextPhase) nextPhase(true);
        return;
      }
      if (curP.kind === 'opp_turn_score') {
        var sPlayer = curP.playerIdx != null ? curP.playerIdx : 0;
        var turnOwn = curP.turnOwner != null ? curP.turnOwner : (1 - sPlayer);
        var oStamp = curP.turnNo != null ? curP.turnNo : tNoVal;
        if (o.scoreAllReady && R.secRows) {
          var handSnap = (((dkRef.current || dk)[sPlayer] || {}).hand || []).slice();
          handSnap.forEach(function (cid) {
            var liveRows = R.secRows(buildCtx({ secPlayer: sPlayer, turnOwner: turnOwn, onlyHand: true }));
            var rowHit = liveRows.find(function (z) { return z.k === cid; });
            if (rowHit && rowHit.vp > 0) {
              scoreCard(cid, rowHit.vp, sPlayer);
            }
          });
        }
        oppScoreCheckedRef.current = oStamp;
        if (curP.resumeNextPhase) nextPhase(true);
      }
    }

    function scoreCard(k, v, playerIdx) {
      var pIdx = playerIdx != null ? playerIdx : ap;
      var curDk = dkRef.current || dk;
      var curVp = vpRef.current || vp;
      var pDeck = curDk[pIdx] || { mode: 'tactical', hand: [], disc: [] };
      var curSec = (curVp[pIdx] && curVp[pIdx][1]) || 0;
      if ((v || 0) <= 0) return;
      var awarded = R.capSecondaryVp
        ? R.capSecondaryVp(pDeck, curSec, bt.round, k, v)
        : Math.max(0, v || 0);

      if (awarded > 0) {
        syncSetVp(function (x) {
          return x.map(function (y, i) { return i === pIdx ? [y[0], y[1] + awarded] : y; });
        });
      }
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          if (i !== pIdx) return x;
          var byR = Object.assign({}, x.scoredByRound || {});
          byR[bt.round] = (byR[bt.round] || 0) + awarded;
          var byC = Object.assign({}, x.scoredByCard || {});
          byC[k] = (byC[k] || 0) + awarded;
          var byT = Object.assign({}, x.scoredTurnKey || {});
          byT[k + ':' + tNoVal] = true;
          var isFixed = x.mode === 'fixed';
          return Object.assign({}, x, {
            hand: isFixed ? x.hand : (x.hand || []).filter(function (z) { return z !== k; }),
            disc: isFixed ? (x.disc || []) : (x.disc || []).concat([k]),
            scoredByRound: byR,
            scoredByCard: byC,
            scoredTurnKey: byT
          });
        });
      });
      say(pl(pIdx) + ' scores ' + cardNameOf(k) + ' for +' + awarded + ' Secondary VP.');
    }

    // 11th Edition End-of-Turn Discard: discarding 1+ active Tactical Secondaries grants +1 CP (once per turn)
    function discardCard(k, playerIdx) {
      var pIdx = playerIdx != null ? playerIdx : ap;
      var curDk = dkRef.current || dk;
      var pDeck = curDk[pIdx] || {};
      if (pDeck.mode === 'fixed') return;
      if ((pDeck.hand || []).indexOf(k) < 0) return;
      var grantCp = pDeck.discardCpRound !== tNoVal;
      if (grantCp) {
        setCp(function (c) {
          var nx = c.map(function (v0, i0) { return i0 === pIdx ? v0 + 1 : v0; });
          cpRef.current = nx;
          return nx;
        });
      }
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          if (i !== pIdx) return x;
          return Object.assign({}, x, {
            hand: (x.hand || []).filter(function (z) { return z !== k; }),
            disc: (x.disc || []).concat([k]),
            discardCpRound: grantCp ? tNoVal : x.discardCpRound
          });
        });
      });
      say(pl(pIdx) + ' discards ' + cardNameOf(k) + (grantCp ? ' (+1 CP gained, 11e End-of-Turn discard).' : '.'));
    }

    // 11th Edition Once-Per-Battle Command Phase Redraw ("New Orders"): spend 1 CP -> discard 1 & draw 1 replacement
    function redrawCard(k) {
      var curDk = dkRef.current || dk;
      var pDeck = curDk[ap] || {};
      if (phase !== 'Command' || pDeck.mode === 'fixed' || pDeck.newOrdersUsed || cp[ap] < 1) return false;
      if (!R.commandRedraw11e) return false;
      var res = R.commandRedraw11e(pDeck, k, ap, ctx);
      if (!res || !res.deckObj) return false;
      spendCp(ap, 1);
      var nextPair = curDk.map(function (x, i) { return i === ap ? res.deckObj : x; });
      say(pl(ap) + ' spends 1 CP (New Orders): discards ' + cardNameOf(k) + ' and draws a replacement Secondary.');
      (res.notes || []).forEach(function (n0) { say(pl(ap) + ': ' + n0); });
      enqueueSecPromptsFromNominations(res.nominations || [], nextPair);
      syncSetDk(nextPair);
      return true;
    }

    function setTemptingObj(pIdx, objIdx, silent) {
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          return i === pIdx ? Object.assign({}, x, { temptingObj: +objIdx, temptingPending: false }) : x;
        });
      });
      if (!silent) say('A Tempting Target (' + pl(pIdx) + '): Objective ' + (+objIdx + 1) + ' nominated.');
    }

    function setBeaconUnit(pIdx, uid, silent) {
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          return i === pIdx ? Object.assign({}, x, { beaconUid: uid, beaconPending: false }) : x;
        });
      });
      if (!silent) {
        var bu = (unitsRef.current || units).find(function (z) { return z.id === uid; });
        say('Beacon (' + pl(pIdx) + '): ' + (bu ? bu.label : 'unit') + ' nominated as Beacon unit.');
      }
    }

    function setBurdenGuard(pIdx, objIdx, uid) {
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          if (i !== pIdx) return x;
          var ng = Object.assign({}, x.burdenGuards || {});
          ng[objIdx] = uid || '';
          return Object.assign({}, x, { burdenGuards: ng });
        });
      });
    }

    function cleanseAct(u, i) {
      var keepShoot = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : (u.kt === 'con');
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          cl: true,
          clObj: i,
          cd: true,
          shot: keepShoot ? (x.shot || []) : R.WPof(x, ctx).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; })
        });
      });
      say(pl(u.p) + ': ' + u.label + ' performs Cleanse on Objective ' + (i + 1) + (keepShoot ? ' (may still shoot!).' : ' (gives up shooting & charging).'));
    }

    function plunderAct(u, featId, featLabel) {
      var keepShoot = R.canShootWhileDoingAction11e ? R.canShootWhileDoingAction11e(u, ctx) : (u.kt === 'con');
      patchU(u.id, function (x) {
        return Object.assign({}, x, {
          plundered: true,
          plunderFeat: featId || 'terrain',
          cd: true,
          shot: keepShoot ? (x.shot || []) : R.WPof(x, ctx).filter(function (w) { return w.t === 'r'; }).map(function (w) { return w.n; })
        });
      });
      syncSetDk(function (d) {
        return d.map(function (x, i) { return i === u.p ? Object.assign({}, x, { plunderedTurn: tNoVal }) : x; });
      });
      say(pl(u.p) + ': ' + u.label + ' performs Plunder in ' + (featLabel || 'enemy-territory terrain') + ' (+5 VP at End of Turn' + (keepShoot ? ', may still shoot!' : '') + ').');
    }

    function endCommand() {
      var c = ctrl();
      var h = [0, 1].map(function (p) { return c.filter(function (o) { return o.h === p; }).length; });
      var a = h[ap], b = h[1 - ap];
      var pts = 0;
      var why = 'Battle Round 1: no Primary VP is scored.';
      if ((bt.round >= 2 || (arm[ap] && arm[ap].f === 'gsc'))) {
        pts = a > b ? 15 : a >= 2 ? 10 : a >= 1 ? 5 : 0;
        why = 'Controls ' + a + ' vs ' + b + ': ' + (a > b ? '15 VP' : a >= 2 ? '10 VP' : a === 1 ? '5 VP' : '0 VP') + '.';
      }
      setOb(c);
      var stickyReasonFor = function (u) {
        if (!u || u.status !== 'placed' || u.bs) return '';
        var fid = arm[u.p] && arm[u.p].f;
        var fh = R.getFactionHooks ? R.getFactionHooks(fid) : null;
        if (fh && typeof fh.onStickyObjective === 'function') {
          var reason = fh.onStickyObjective(u, ctx);
          if (reason) return reason;
        }
        if (u.name === 'Cadian Shock Troops') return 'Cadian Shock Troops (Shock Troops)';
        if (u.name === 'Boyz Mob') return 'Boyz Mob (Get Da Good Bitz)';
        if (u.name === 'Kabalite Warriors') return 'Kabalite Warriors (Sadistic Raiders)';
        if (u.name === 'Kroot Carnivores') return 'Kroot Carnivores (Fieldcraft)';
        if (u.name === 'Strike Squad') return 'Strike Squad (Sanctifying Ritual)';
        if (fid === 'deathguard' && hasDet(u.p, 'Virulent Vectorium')) return 'Virulent Vectorium (Worldblight)';
        return '';
      };
      var whyStk = function (o, p) {
        for (var ui = 0; ui < units.length; ui++) {
          var u = units[ui];
          if (u.p !== p || u.status !== 'placed' || u.bs) continue;
          if (!(u.models || []).some(function (m) { return m.placed && M.objIn(m, o, terrain); })) continue;
          var r = stickyReasonFor(u);
          if (r) return r;
        }
        return '';
      };
      var defOn = function (o, p) {
        return !!whyStk(o, p);
      };
      var newStk = c.map(function (x, i) { return x.h != null && (x.sticky || defOn(terrain.obj[i], x.h)) ? x.h : null; });
      var newly = newStk
        .map(function (v, i) { return v === ap && stk[i] !== ap ? i : -1; })
        .filter(function (i) { return i >= 0; })
        .map(function (i) { return { i: i, why: whyStk(terrain.obj[i], ap) }; });
      setStk(newStk);
      if (newly.length) {
        setStkPop({ p: ap, items: newly });
        say(pl(ap) + ': Sticky Objective(s): ' + newly.map(function (z) { return 'Objective ' + (z.i + 1); }).join(', ') + '.');
      }
      if (pts) syncSetVp(function (v) { return v.map(function (x, i) { return i === ap ? [x[0] + pts, x[1]] : x; }); });
      syncSetDk(function (d) {
        return d.map(function (x, i) {
          if (i !== ap) return x;
          var nx = Object.assign({}, x, { beaconLocked: true, temptingLocked: true, beaconPending: false, temptingPending: false });
          if ((nx.hand || []).indexOf('burden_of_trust') >= 0 && R.assignBurdenGuards11e) {
            nx = R.assignBurdenGuards11e(nx, ap, ctx);
          }
          return nx;
        });
      });
      setSc({ c: c, h: h, pts: pts, why: why, ap: ap });
      say(pl(ap) + ' Command Phase ends: Objectives A ' + h[0] + ', B ' + h[1] + '. Primary VP: ' + pts + '.');
    }

    function beginBattle() {
      setShowFirstRollModal(false);
      if (R.resetRollStats) R.resetRollStats();
      var stampedUs = stampStartOnObj(units);
      setUnits(stampedUs);
      setStep('battle');
      setBt({ round: 1, idx: 0, ph: 0 });
      setPain([0, 1].map(function (p) { return arm[p].f === 'drukhari' ? 2 : 0; }));
      setShadowUsed([false, false]);
      setSporeSeed(null);
      setLastAiRep(null);
      setOpenPop(null);
      setSecQueue([]);
      setPendingEndPhase(null);
      setHiPrompt(null);
      hiPromptPassedRef.current = '';
      burdenConfirmedTurnRef.current = [-1, -1];
      oppScoreCheckedRef.current = -1;
      syncSetVp([[0, 0], [0, 0]]);
      resetCam();
      setCp([0, 1].map(function (i) { return 1 + (lordOnBoard(i, stampedUs) ? 1 : 0); }));

      var initCtx = buildCtx({ units: stampedUs, bt: { round: 1, idx: 0, ph: 0 }, ap: first, turnOwner: first });
      var drawNotes = [];
      var initNoms = [];
      var initDecks = [0, 1].map(function (p) {
        var d = R.initSecondaryDeck
          ? R.initSecondaryDeck(arm[p])
          : { mode: 'tactical', deck: R.shuf(['a', 'b', 'c', 'd']), hand: [], disc: [] };
        if (p === first) {
          if (R.drawSecondaries11e) {
            var dr0 = R.drawSecondaries11e(d, p, initCtx, 2);
            (dr0.notes || []).forEach(function (n0) { drawNotes.push(pl(p) + ': ' + n0); });
            initNoms = initNoms.concat(dr0.nominations || []);
            return dr0.deckObj;
          }
          return R.drawUp(d);
        }
        return d;
      });
      setLog([]);
      say('Battle Round 1: ' + pl(first) + ' \u2013 Command Phase. Both players generate 1 CP.');
      drawNotes.forEach(say);
      enqueueSecPromptsFromNominations(initNoms, initDecks);
      syncSetDk(initDecks);
    }

    function nextPhase(force) {
      if (hiPrompt) { setMsg('Choose a Heroic Intervention unit or Pass first.'); return; }
      if (secQueue && secQueue.length) { setMsg('Complete the open Secondary Mission prompt first.'); return; }
      if (dis) { setMsg('Finish placing or cancel the Disembark first.'); return; }
      if (sporeSeed) { setMsg('Finish placing or cancel Seed Spore Mines first.'); return; }
      if (over) return;
      if (cb || al || ex) { setMsg('Finish the current attack first.'); return; }
      if (cg) { setMsg('Finish or cancel the current Charge first.'); return; }
      if (pin || cn) { setMsg('Finish the Pile In or Consolidate step first.'); return; }
      if (rsU && (rsU.js || rsU.models.some(function (m) { return m.placed; }))) {
        setMsg('Finish placing or cancel ' + rsU.label + ' first.');
        return;
      }
      if (phase === 'Command') {
        var pn = units.filter(function (u) {
          return R.needsBattleshock11e
            ? R.needsBattleshock11e(u, ctx)
            : (u.p === ap && u.status === 'placed' && !u.tested && !isNaN(R.Ldn(u, ctx)) && (R.half(u) || u.bs));
        });
        if (pn.length) { setMsg('Battleshock tests required: ' + pn.map(function (x) { return x.label; }).join(', ') + '.'); return; }
      }
      if (phase === 'Movement') {
        var o = units.find(function (u) { return u.p === ap && u.mv && !u.mv.locked; });
        if (o) { setMsg('Press Finished Moving Unit (or reset) for ' + o.label + ' first.'); return; }
      }

      if (force !== true && !aiTurn) {
        var skipText = '';
        if (phase === 'Movement') {
          var anyMoved = units.some(function (u) {
            return u.p === ap && (
              (u.mv && u.mv.moved) || u.dis || u.ed || u.arrivedThisTurn || u.dj
            );
          });
          var canAnyMove = units.some(function (u) {
            return u.p === ap && (
              (u.status === 'placed' && (u.models || []).length && R.Mof(u, ctx) > 0) ||
              ((bt.round >= 2 || (arm[ap] && arm[ap].f === 'gsc')) && u.status === 'reserves') ||
              (u.status === 'embarked' && units.some(function (t) { return t.id === u.inT && t.status === 'placed'; }))
            );
          });
          if (!anyMoved && canAnyMove) {
            skipText = 'Nothing moved, are you sure you want to continue?';
          }
        } else if (phase === 'Shooting') {
          var anyShot = units.some(function (u) {
            return u.p === ap && (
              u.selectedToShoot || ((u.shot || []).length > 0) || u.cl || u.plundered || u.seededSpores || u.rc || u.gd || u.ep2 === tNoVal || u.bbu === tNoVal
            );
          });
          var canAnyShoot = units.some(function (u) {
            if (u.p !== ap || u.status !== 'placed' || !(u.models || []).length) return false;
            if (R.cant && R.cant(u, null, ctx)) return false;
            return (R.WPof ? R.WPof(u, ctx) : []).some(function (w) {
              return w.t === 'r' && R.usable(w) && !(R.cant && R.cant(u, w, ctx)) &&
                (R.tgts ? R.tgts(u, w, ctx).length > 0 : false);
            });
          });
          if (!anyShot && canAnyShoot) {
            skipText = 'Nothing shot, are you sure you want to continue?';
          }
        } else if (phase === 'Charge') {
          var anyCharged = units.some(function (u) {
            return u.p === ap && (u.cd || u.chg);
          });
          var canAnyCharge = units.some(function (u) {
            if (u.p !== ap || u.status !== 'placed' || !(u.models || []).length) return false;
            return R.canDeclareCharge11e
              ? R.canDeclareCharge11e(u, ctx).ok
              : (!(R.cantCh && R.cantCh(u, ctx)) && (R.chTargets ? R.chTargets(u, ctx).length > 0 : false));
          });
          if (!anyCharged && canAnyCharge) {
            skipText = 'Nothing charged, are you sure you want to continue?';
          }
        } else if (phase === 'Fight') {
          var humanCanFight = fe(0).length > 0 || (!ai && fe(1).length > 0);
          if (humanCanFight) {
            var anyFought = units.some(function (u) {
              return !(ai && u.p === 1) && u.fought;
            });
            skipText = anyFought
              ? 'Units can still fight, are you sure you want to continue?'
              : 'Nothing fought, are you sure you want to continue?';
          }
        }
        if (skipText) {
          setSkipConfirm({ phase: phase, p: ap, text: skipText });
          return;
        }
      }
      setSkipConfirm(null);

      // 11e End-of-Opponent's-Phase AI Reactive Stratagem Windows (15.07 Rapid Ingress, 15.08 Fire Overwatch, 15.11 Heroic Intervention)
      if (ai && ap === 0 && WH.aiStrats) {
        if (phase === 'Movement' && typeof WH.aiStrats.tryEndOfOpponentMovement === 'function') {
          if (WH.aiStrats.tryEndOfOpponentMovement(uiState, buildCtx(), uiActions)) {
            setPendingEndPhase(eKey());
            return;
          }
        }
        if (phase === 'Charge' && typeof WH.aiStrats.tryEndOfOpponentCharge === 'function') {
          if (WH.aiStrats.tryEndOfOpponentCharge(uiState, buildCtx(), uiActions)) {
            setPendingEndPhase(eKey());
            return;
          }
        }
      }
      if (ai && ap === 1 && phase === 'Charge' && hiPromptPassedRef.current !== eKey()) {
        var hiCands = R.eligibleHeroicUnits11e ? R.eligibleHeroicUnits11e(0, buildCtx()) : [];
        if (hiCands.length > 0) {
          setHiPrompt({ p: 0, turnKey: eKey() });
          return;
        }
      }
      setPendingEndPhase(null);

      // 11e End of Turn Secondary Mission Prompts:
      // (A) Human active player with Burden of Trust confirms Objective Guards before passing turn
      // (B) Human opponent (Player A) scores ready End-of-Opponent's-Turn / Either-Turn Secondaries at the end of AI's turn
      var liveDkPre = (dkRef.current || dk).slice();
      if (phase === 'End of Turn') {
        if (!(ai && ap === 1) && liveDkPre[ap] && (liveDkPre[ap].hand || []).indexOf('burden_of_trust') >= 0 &&
            burdenConfirmedTurnRef.current[ap] !== tNoVal) {
          if (R.assignBurdenGuards11e) {
            liveDkPre[ap] = R.assignBurdenGuards11e(liveDkPre[ap], ap, buildCtx({ dk: liveDkPre }));
            syncSetDk(liveDkPre);
          }
          var bgList = R.eligibleBurdenGuardsByObj11e
            ? R.eligibleBurdenGuardsByObj11e(ap, buildCtx({ dk: liveDkPre }), liveDkPre[ap])
            : [];
          if (bgList.some(function (e) { return e.candidates && e.candidates.length > 0; })) {
            openSecPrompt({ kind: 'burden_pick', cardOwner: ap, chooser: ap, turnNo: tNoVal, resumeNextPhase: true });
            return;
          }
          burdenConfirmedTurnRef.current[ap] = tNoVal;
        }
        if (ai && ap === 1 && oppScoreCheckedRef.current !== tNoVal && R.secRows) {
          var oppChkRows = R.secRows(buildCtx({ secPlayer: 0, turnOwner: 1, dk: liveDkPre, onlyHand: true }));
          if (oppChkRows.some(function (r0) { return r0 && r0.vp > 0; })) {
            openSecPrompt({ kind: 'opp_turn_score', playerIdx: 0, turnOwner: 1, turnNo: tNoVal, resumeNextPhase: true });
            return;
          }
          oppScoreCheckedRef.current = tNoVal;
        }
      }

      var round = bt.round, idx = bt.idx, ph = bt.ph;
      var wasEndOfTurn = phase === 'End of Turn';
      var wasEndOfR3 = wasEndOfTurn && round === 3 && idx === 1;
      ph++;
      if (ph > 5) { ph = 0; idx = 1 - idx; if (idx === 0) round++; }

      setBt({ round: round, idx: idx, ph: ph });
      setMsg('');
      pickIds([]);
      setMu(null);
      setShootPlan({});
      setActiveWpn(null);
      setCt([]);
      setRs(null);
      setOv(null);

      if (phase === 'Command') {
        endCommand();
      } else {
        var cc = ctrl();
        var movStickyWhy = function (o, p) {
          for (var ui0 = 0; ui0 < units.length; ui0++) {
            var uS = units[ui0];
            if (uS.p !== p || uS.status !== 'placed' || uS.bs) continue;
            if (!(uS.models || []).some(function (m) { return m.placed && M.objIn(m, o, terrain); })) continue;
            var fidS = arm[uS.p] && arm[uS.p].f;
            var fhS = R.getFactionHooks ? R.getFactionHooks(fidS) : null;
            if (fhS && typeof fhS.onEndOfMovementStickyObjective === 'function') {
              var rs = fhS.onEndOfMovementStickyObjective(uS, ctx);
              if (rs) return rs;
            }
            if (fidS === 'orcs' && uS.name === 'Gretchin') return 'Gretchin (Thievin\u2019 Scavengers)';
          }
          return '';
        };
        if (phase === 'Movement') {
          var nextStkMov = stk.map(function (prev, i) {
            var hNow = cc[i] ? cc[i].h : null;
            if (hNow != null && prev != null && hNow !== prev) prev = null;
            if (hNow === ap && (prev === ap || !!movStickyWhy(terrain.obj[i], ap))) return ap;
            return prev;
          });
          var newlyMov = nextStkMov
            .map(function (v, i) { return v === ap && stk[i] !== ap ? i : -1; })
            .filter(function (i) { return i >= 0; })
            .map(function (i) { return { i: i, why: movStickyWhy(terrain.obj[i], ap) }; });
          setStk(nextStkMov);
          setOb(cc.map(function (o, i) { return nextStkMov[i] != null ? Object.assign({}, o, { h: nextStkMov[i], sticky: true }) : o; }));
          if (newlyMov.length) {
            setStkPop({ p: ap, items: newlyMov });
            say(pl(ap) + ': Thievin\u2019 Scavengers secures Objective(s): ' + newlyMov.map(function (z) { return 'Objective ' + (z.i + 1); }).join(', ') + '.');
          }
        } else {
          setOb(cc);
          setStk(function (s) {
            return s.map(function (v, i) { return v != null && cc[i] && cc[i].h != null && cc[i].h !== v ? null : v; });
          });
        }
      }

      var eotNotes = [];
      setUnits(function (us) {
        var enteringFight = PH[ph] === 'Fight';
        var next = us.map(function (u0) {
          var u = sanitizeShockedOrders(u0);
          var cleared = u.ed || u.gg || u.mkd || u.ep || u.gd || u.gp || u.obsCount || u.withered != null || u.gkGuided != null || u.symbiotic != null
            ? Object.assign({}, u, { ed: false, gg: false, mkd: false, ep: null, gd: null, gp: false, obsCount: 0, withered: null, gkGuided: null, symbiotic: null })
            : u;
          if (enteringFight && cleared.status === 'placed') {
            var isEngStart = R.engU ? R.engU(cleared, buildCtx({ units: us })).length > 0 : false;
            cleared = Object.assign({}, cleared, { wasEngagedAtFightStart: isEngStart, becameEngagedInFight: false });
          }
          return cleared;
        });
        if (wasEndOfTurn) {
          next = next.map(function (u) {
            if (u.status !== 'placed' || u.models.length <= 1) return u;
            var ml = u.models.slice();
            var rem = 0;
            while (ml.length > 1 && !G.coh(ml).ok) {
              var b = Array.from(G.coh(ml).bad);
              var idxR = b.length ? b[b.length - 1] : ml.length - 1;
              ml.splice(idxR, 1);
              rem++;
            }
            if (rem) {
              eotNotes.push(u.label + ' lost ' + rem + ' model(s) to End-of-Turn Coherency (03.03).');
              return Object.assign({}, R.rv(u, ml), { status: ml.length ? u.status : 'destroyed' });
            }
            return u;
          });
          next = next.map(function (u) {
            if (u.p === 1 - ap && u.status === 'placed' && /Aircraft/i.test(u.kw || '')) {
              eotNotes.push(u.label + ' (Aircraft) returns to Strategic Reserves (23.02).');
              return Object.assign({}, u, {
                status: 'reserves',
                repositioned: true,
                models: u.models.map(function (m) { return Object.assign({}, m, { placed: false }); })
              });
            }
            return u;
          });
          if (wasEndOfR3) {
            next = next.map(function (u) {
              var inArrivedT = u.status === 'embarked' && next.some(function (t) { return t.id === u.inT && t.status === 'placed'; });
              if (u.status === 'reserves' && !u.repositioned && !inArrivedT) {
                eotNotes.push(u.label + ' failed to arrive by end of Round 3 and is destroyed (20.04).');
                return Object.assign({}, u, { status: 'destroyed', models: [] });
              }
              return u;
            });
          }
        }
        if (ph === 0 && round <= 5) {
          var np0 = idx === 0 ? first : 1 - first;
          var newRound = idx === 0;
          next = stampStartOnObj(next.map(function (u) {
            return Object.assign({}, u, {
              mv: null, shot: [], selectedToShoot: false, fought: false, cl: false, clObj: null,
              plundered: false, plunderFeat: null, tested: false, chg: false, heroicChg: false, cd: false,
              dis: false, arrivedThisTurn: false, oi: 0, gg: false, pi: false, fw: null, fw2: null,
              cof: false, ec: false, ws: false, obsCount: 0, withered: null,
              gkGuided: null, gkIntMoved: false, gkMightTurn: null,
              seededSpores: false, wingedSwarmMoved: false, symbiotic: null, pyroStrip: null,
              paroxysmTurn: null, harpoonHitTurn: null, subChargeAuraTurn: null,
              enfiladingTurn: null, parasiticPayloadTurn: null, lesserPreyTurn: null,
              alienPhysTurn: null, unseenTurn: null,
              freeStratUsed: newRound ? false : u.freeStratUsed,
              ords: u.p === np0 ? [] : u.ords, kt: u.p === np0 ? null : u.kt,
              so: false, ru: u.name === 'Stompa' ? true : (u.p === np0 ? false : u.ru), dj: false, rc: false,
              models: u.models.map(function (m) { return Object.assign({}, m, { distMoved: 0 }); })
            });
          }));
        }
        return next;
      });
      eotNotes.forEach(say);

      // Sync Burden of Trust default guards on entering End of Turn & at End of Turn (preserving manual picks), plus auto-score AI's opponent-turn Secondaries
      var workingDk = (dkRef.current || dk).slice();
      var curVpNow = vpRef.current || vp;
      if (PH[ph] === 'End of Turn' && R.assignBurdenGuards11e && workingDk[ap] && (workingDk[ap].hand || []).indexOf('burden_of_trust') >= 0) {
        workingDk[ap] = R.assignBurdenGuards11e(workingDk[ap], ap, buildCtx({ dk: workingDk }));
        syncSetDk(workingDk);
      }
      if (wasEndOfTurn) {
        if (R.assignBurdenGuards11e && workingDk[ap] && (workingDk[ap].hand || []).indexOf('burden_of_trust') >= 0) {
          workingDk[ap] = R.assignBurdenGuards11e(workingDk[ap], ap, buildCtx({ dk: workingDk }));
        }
        if (ai && ap === 0 && R.secRows) {
          var aiDeck = workingDk[1] || { mode: 'tactical', hand: [], disc: [] };
          var aiSecCtx = buildCtx({ secPlayer: 1, turnOwner: 0, dk: workingDk, vp: curVpNow });
          var aiRows = R.secRows(aiSecCtx);
          var aiBonusVp = 0;
          var curAiSec = (curVpNow[1] && curVpNow[1][1]) || 0;
          (aiDeck.hand || []).slice().forEach(function (cardId) {
            var r0 = aiRows.find(function (z) { return z.k === cardId; });
            if (!r0 || !(r0.vp > 0)) return;
            var award = R.capSecondaryVp ? R.capSecondaryVp(aiDeck, curAiSec + aiBonusVp, bt.round, cardId, r0.vp) : r0.vp;
            if (award <= 0) return;
            aiBonusVp += award;
            var byR = Object.assign({}, aiDeck.scoredByRound || {});
            byR[bt.round] = (byR[bt.round] || 0) + award;
            var byC = Object.assign({}, aiDeck.scoredByCard || {});
            byC[cardId] = (byC[cardId] || 0) + award;
            var byT = Object.assign({}, aiDeck.scoredTurnKey || {});
            byT[cardId + ':' + tNoVal] = true;
            var isF = aiDeck.mode === 'fixed';
            aiDeck = Object.assign({}, aiDeck, {
              hand: isF ? aiDeck.hand : aiDeck.hand.filter(function (z) { return z !== cardId; }),
              disc: isF ? (aiDeck.disc || []) : (aiDeck.disc || []).concat([cardId]),
              scoredByRound: byR,
              scoredByCard: byC,
              scoredTurnKey: byT
            });
            say('Player B (AI) scores ' + r0.n + ' (end of Player A\u2019s turn) for +' + award + ' Secondary VP!');
          });
          workingDk[1] = aiDeck;
          if (aiBonusVp > 0) {
            syncSetVp(function (x) { return x.map(function (y, i) { return i === 1 ? [y[0], y[1] + aiBonusVp] : y; }); });
          }
        }
      }

      if (round > 5) {
        if (wasEndOfTurn) syncSetDk(workingDk);
        say('Battle Round 5 has ended. The game is over.');
        return;
      }
      var np = idx === 0 ? first : 1 - first;
      say('Round ' + round + ', ' + pl(np) + ' \u2013 ' + PH[ph] + ' Phase.');
      if (ph === 0) {
        var isRoundStart = idx === 0;
        setCp(function (c) {
          var nx = c.map(function (v, i) { return v + 1 + (isRoundStart && lordOnBoard(i) ? 1 : 0); });
          cpRef.current = nx;
          return nx;
        });
        setLf(null);
        setFbk([]);
        setEv([]);
        var nextTurnCtx = buildCtx({ bt: { round: round, idx: idx, ph: 0 }, ap: np, turnOwner: np, dk: workingDk });
        var turnDrawNotes = [];
        var turnDrawNoms = [];
        if (R.drawSecondaries11e) {
          var drNext = R.drawSecondaries11e(workingDk[np], np, nextTurnCtx, 2);
          workingDk[np] = drNext.deckObj;
          turnDrawNotes = drNext.notes || [];
          turnDrawNoms = drNext.nominations || [];
        } else {
          workingDk[np] = R.drawUp(workingDk[np]);
        }
        turnDrawNotes.forEach(function (n0) { say(pl(np) + ': ' + n0); });
        enqueueSecPromptsFromNominations(turnDrawNoms, workingDk);
        syncSetDk(workingDk);
        pgain(np, 1, 'start of Command Phase');
        say('Both players generate 1 CP.');
        if (ai && np === 0 && AI.getHooks) {
          var oppCmdHooks = AI.getHooks(nextTurnCtx, 1);
          if (oppCmdHooks && typeof oppCmdHooks.onOpponentCommand === 'function') {
            oppCmdHooks.onOpponentCommand(nextTurnCtx, aiActions());
          }
        }
      } else if (wasEndOfTurn) {
        syncSetDk(workingDk);
      }
    }

    function aiR(title, lines, dice, then) {
      var r = { title: title, lines: [].concat(lines), dice: dice || [], then: then };
      setLastAiRep(r);
      if (r.dice.length) spin(function () { setAiRep(r); }, 1);
      else setAiRep(r);
      return true;
    }

    function getAdvanceMeta() {
      if (cg && cg.stage === 'targets' && !(ai && cg.p === 1)) {
        var hasT = !!(cg.tids && cg.tids.length);
        return { label: hasT ? 'Lock Charge Targets & Move \u203a' : 'Select Charge Target(s) on Board', disabled: !hasT, aiWait: false, kind: 'cg_targets' };
      }
      if (cg && cg.stage === 'move' && !(ai && cg.p === 1)) {
        return { label: 'Finish ' + (cg.heroicMode ? 'Heroic Intervention' : 'Charge Move') + ' \u203a', disabled: false, aiWait: false, kind: 'cg_move' };
      }
      if (aiRep) return { label: 'Confirm & Continue \u203a', disabled: false, aiWait: true, kind: 'confirm' };
      if (step === 'deploy') {
        if (turn === null) {
          if (firstRoll.win === null) {
            var tieTxt = firstRoll.r ? ('Tie (' + firstRoll.r[0] + ' vs ' + firstRoll.r[1] + ') \u2014 Re-Roll First Turn \u203a') : 'Roll Off for First Turn \u203a';
            return { label: tieTxt, disabled: false, aiWait: false, kind: 'firstroll' };
          }
          var winWho = 'Player ' + (firstRoll.win ? 'B' : 'A') + (ai ? (firstRoll.win ? ' (AI)' : ' (YOU)') : '');
          var scoreTxt = firstRoll.r ? (' (' + firstRoll.r[0] + ' vs ' + firstRoll.r[1] + ')') : '';
          return { label: winWho + ' Won' + scoreTxt + ' \u2014 Begin Battle \u203a', disabled: false, aiWait: false, kind: 'begin' };
        }
        if (turn === 1 && ai) return { label: 'Run Next AI Deployment \u203a', disabled: false, aiWait: true, kind: 'ai' };
        return { label: 'Deploy Units to Continue', disabled: true, aiWait: false, kind: 'wait' };
      }
      if (over) return { label: 'Battle Complete', disabled: true, aiWait: false, kind: 'over' };
      if (aiTurn) return { label: 'Run Next AI Action \u203a', disabled: false, aiWait: true, kind: 'ai' };
      return { label: 'End ' + phase + ' \u2192 Next Phase \u203a', disabled: false, aiWait: false, kind: 'next' };
    }

    function advancePrimary() {
      if (cg && cg.stage === 'targets' && !(ai && cg.p === 1)) { confirmChargeTargets11e(); return; }
      if (cg && cg.stage === 'move' && !(ai && cg.p === 1)) { finishChargeMove11e(); return; }
      if (aiRep) { repOk(); return; }
      if (step === 'deploy') {
        if (turn === null) {
          if (firstRoll.win === null) {
            if (spin) spin(doFirstTurnRoll);
            else doFirstTurnRoll();
            return;
          }
          beginBattle();
          return;
        }
        if (turn === 1 && ai) { aiStep(); return; }
        return;
      }
      if (over) return;
      if (aiTurn) { aiStep(); return; }
      nextPhase();
    }

    function repOk() {
      var t = aiRep && aiRep.then;
      setAiRep(null);
      if (t === 'next') nextPhase(true);
      else if (aiTurn) setAiGo(function (g) { return g + 1; });
    }

    function aiActions() {
      return {
        setUnits: setUnits, say: say, advance: advance, aiR: aiR, patchU: patchU,
        bsRoll: bsRoll, tally: tally, engAct: engAct, surgRes: surgRes, mediAct: mediAct,
        dronesAct: dronesAct, vigilAct: vigilAct, mekAct: mekAct, surgHeal: surgHeal,
        disembark: disembark, setMsg: setMsg, arrive: arrive, hostPlagues: hostPlagues,
        setAiTrails: setAiTrails, setOv: setOv, empower: empower, winged: winged,
        eater: eater, bombard: bombard, novaAct: novaAct, thrillAct: thrillAct,
        gatePickup: gatePickup, gkNarthAct: gkNarthAct, gkTechAct: gkTechAct, gkRhinoHeal: gkRhinoHeal,
        gkLitanyAct: gkLitanyAct, gkInterceptMove: gkInterceptMove, gkMightAct: gkMightAct, gkHammerAct: gkHammerAct,
        shadowAct: shadowAct, oldOneEyeHeal: oldOneEyeHeal, tervigonSpawn: tervigonSpawn,
        harvesterRegen: harvesterRegen, setSynapticImperative: setSynapticImperative,
        setSynapticRelay: setSynapticRelay, neuroDisrupt: neuroDisrupt, setNornPurpose: setNornPurpose,
        setWarriorStance: setWarriorStance, paroxysmAct: paroxysmAct, toxicreneMiasma: toxicreneMiasma,
        gargoyleSwarmMove: gargoyleSwarmMove, burrowPickup: burrowPickup,
        startSporeSeed: startSporeSeed, cancelSporeSeed: cancelSporeSeed, autoSporeSeed: autoSporeSeed,
        resilientAct: resilientAct, checkTunnelsAndSpores: checkTunnelsAndSpores,
        setCb: setCb, setQa: setQa, setCg: setCg, declareCharge11e: declareCharge11e,
        rollCharge: rollCharge, confirmChargeTargets11e: confirmChargeTargets11e,
        stepOneChargeModel11e: stepOneChargeModel11e, finishChargeMove11e: finishChargeMove11e,
        declineCharge11e: declineCharge11e, spendCp: spendCp, useS: useS, upd: upd,
        runExplosives: runExplosives, runCrush: runCrush,
        scoreCard: scoreCard, discardCard: discardCard, cleanse: cleanseAct, plunder: plunderAct,
        nextPhase: function () { nextPhase(true); }
      };
    }

    function aiStep() {
      if (AI.aiStep) {
        if (R.withRoller) R.withRoller(1, function () { AI.aiStep(buildCtx({ ff: ff }), aiActions()); });
        else AI.aiStep(buildCtx({ ff: ff }), aiActions());
      }
    }

    /* ---- Hover & Shared UI Bundle ---- */

    var hvKeyFor = function (d) {
      if (!d) return '';
      if (d.t === 'unit') return 'u:' + d.id + (d.trId ? ':' + d.trId : '');
      if (d.t === 'def') return 'df:' + d.f + ':' + d.i + ':' + d.p;
      if (d.t === 'det') return 'dt:' + d.f + ':' + d.d;
      if (d.t === 'sec') return 'sec:' + d.p + ':' + d.k;
      return '';
    };

    var clearHvTimer = function () {
      if (hvTimerRef.current) {
        clearTimeout(hvTimerRef.current);
        hvTimerRef.current = null;
      }
    };

    var hv = function (d, k) {
      if ((!hoverOn && !(d && d.t === 'sec')) || diceBusy) return {};
      var hKey = hvKeyFor(d);
      var sig = (hoverOn ? '1' : '0') + '|' + (diceBusy ? '1' : '0');
      if (hvCacheSigRef.current !== sig) {
        hvCacheSigRef.current = sig;
        hvCacheRef.current = {};
      }
      var cacheSlot = hKey + '|' + (k || 0);
      if (hvCacheRef.current[cacheSlot]) return hvCacheRef.current[cacheSlot];
      var base = {
        onMouseEnter: function (e) {
          if (dr.current) return;
          var cx = e.clientX, cy = e.clientY;
          clearHvTimer();
          if (hvKeyRef.current === hKey) return;
          hvTimerRef.current = setTimeout(function () {
            hvTimerRef.current = null;
            if (dr.current) return;
            hvKeyRef.current = hKey;
            setHc({ d: d, x: cx, y: cy });
          }, 60);
        },
        onMouseMove: function (e) {
          var c = cardRef.current;
          if (!c) return;
          if (UI.positionHoverCard) {
            UI.positionHoverCard(c, e.clientX, e.clientY);
          } else {
            var iw = global.innerWidth || 1280;
            var ih = global.innerHeight || 800;
            var w = c.offsetWidth || 340;
            var h = c.offsetHeight || 360;
            c.style.left = ((e.clientX + 18 + w > iw - 8) ? Math.max(8, e.clientX - w - 18) : Math.max(8, e.clientX + 18)) + 'px';
            c.style.top = ((e.clientY + 18 + h > ih - 8) ? Math.max(8, e.clientY - Math.min(h, e.clientY - 8) - 12) : Math.max(8, e.clientY + 18)) + 'px';
          }
        },
        onMouseLeave: function () {
          clearHvTimer();
          if (hvKeyRef.current !== null) {
            hvKeyRef.current = null;
            setHc(function (prev) { return prev ? null : prev; });
          }
        },
        onMouseDown: clearHvTimer
      };
      if (!k) base.tabIndex = 0;
      if (k !== 2) {
        base.onFocus = function (e) {
          var r = e.currentTarget.getBoundingClientRect();
          hvKeyRef.current = hKey;
          setHc({ d: d, x: r.right, y: r.top });
        };
        base.onBlur = function () {
          clearHvTimer();
          hvKeyRef.current = null;
          setHc(function (prev) { return prev ? null : prev; });
        };
      }
      hvCacheRef.current[cacheSlot] = base;
      return base;
    };


    /* ---- Job 4: Keyboard Shortcuts & Trackpad Space+Drag Pan Tracker ---- */

    kbHandlerRef.current = function (e) {
      var tgt = e.target;
      var tagNm = tgt && tgt.tagName ? tgt.tagName.toUpperCase() : '';
      var inField = tagNm === 'INPUT' || tagNm === 'TEXTAREA' || tagNm === 'SELECT' || !!(tgt && tgt.isContentEditable);

      if (e.code === 'Space' || e.key === ' ') {
        if (inField || tagNm === 'BUTTON') return;
        if (step === 'deploy' || step === 'battle') {
          e.preventDefault();
          if (!spaceHeldRef.current) {
            spaceHeldRef.current = true;
            setSpaceHeld(true);
          }
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === 'Escape') {
        if (openPop) { setOpenPop(null); return; }
        if (showFirstRollModal) { setShowFirstRollModal(false); return; }
        if (showDiceStats) { setShowDiceStats(false); return; }
        if (showShortcuts) { setShowShortcuts(false); return; }
        if (showHelp) { setShowHelp(false); return; }
        if (testRep) { setTestRep(null); return; }
        if (hiPrompt) { passHeroicPrompt(); return; }
        if (skipConfirm) { setSkipConfirm(null); return; }
        if (cb && (!cb.res || cb.res.st === 0) && !(cb.salvoIdx > 0) && !(ai && cb.by === 1)) {
          setCb(null); setQa(null); return;
        }
        if (cgModalOpen && cg && !cg.res && !cg.heroicMode && !(ai && cg.p === 1)) {
          closeCg(); return;
        }
        if (sporeSeed) { cancelSporeSeed(); return; }
        if (dis) { cancelDis(); return; }
        if (rsU) { cancelRes(); return; }
        if (ruler) { setRuler(false); setRm(null); return; }
        if (panMode) { setPanMode(false); return; }
        if (activeWpn) { setActiveWpn(null); return; }
        if (Object.keys(shootPlan || {}).length) { setShootPlan({}); return; }
        if (mu) { setMu(null); pickIds([]); return; }
        return;
      }

      if (inField) return;

      if (e.key === 'Enter') {
        if (tagNm === 'A' || tagNm === 'SUMMARY') return;
        e.preventDefault();
        if (fx) { if (fx.useTray) completeFx(fx); return; }
        if (showFirstRollModal) {
          if (firstRoll.win === null) {
            if (spin) spin(doFirstTurnRoll);
            else doFirstTurnRoll();
          } else {
            beginBattle();
          }
          return;
        }
        if (showDiceStats) { setShowDiceStats(false); return; }
        if (showShortcuts) { setShowShortcuts(false); return; }
        if (showHelp) { setShowHelp(false); return; }
        if (testRep) { setTestRep(null); return; }
        if (ex) { exGo(); return; }
        if (sc) { setSc(null); return; }
        if (stkPop) { setStkPop(null); return; }
        if (secPrompt) {
          confirmSecPrompt(secPrompt.kind === 'opp_turn_score' ? { scoreAllReady: true } : {});
          return;
        }
        if (cgModalOpen && cg) {
          if (!cg.res) {
            if (spin) spin(function () { rollCharge(); }, cg.p);
            else rollCharge();
          } else {
            closeCg();
          }
          return;
        }
        if (cb) {
          if (cb.res && cb.res.st >= 4) {
            afterRes();
          } else {
            var stNow = cb.res ? cb.res.st : 0;
            var rollOwner = stNow === 2 ? (1 - cb.by) : cb.by;
            if (spin) spin(rollStep, rollOwner);
            else rollStep();
          }
          return;
        }
        if (hiPrompt) { passHeroicPrompt(); return; }
        if (skipConfirm) { setSkipConfirm(null); nextPhase(true); return; }
        if ((phase === 'Charge' || (cg && cg.heroicMode)) && cg && !(ai && cg.p === 1)) {
          if (cg.stage === 'targets' && (cg.tids || []).length > 0) { confirmChargeTargets11e(); return; }
          if (cg.stage === 'move') { finishChargeMove11e(); return; }
        }
        if (aiRep) { repOk(); return; }
        if (al) return;

        if (step === 'deploy') {
          if (au && (au.models || []).every(function (m) { return m.placed; }) && !(badB && badB.length)) {
            var crD = G.coh ? G.coh(au.models) : { ok: true };
            if (crD.ok) { finish(au, 'placed', 'deployed'); return; }
          }
          if (turn === null) { advancePrimary(); return; }
          return;
        }
        if (step === 'battle' && !over) {
          if (aiTurn) { advancePrimary(); return; }
          if (phase === 'Movement' && mvUnit && mvUnit.p === ap && mvUnit.mv && !mvUnit.mv.locked) {
            lockUnit();
            return;
          }
          if (phase === 'Shooting' && mvUnit && mvUnit.p === ap && !mvUnit.selectedToShoot &&
              Object.keys(shootPlan || {}).some(function (k) { return !!shootPlan[k]; })) {
            fireDeclaredSalvo(mvUnit);
            return;
          }
          if ((phase === 'Charge' || (cg && cg.heroicMode)) && cg) {
            if (cg.stage === 'targets' && (cg.tids || []).length > 0) { confirmChargeTargets11e(); return; }
            if (cg.stage === 'move') { finishChargeMove11e(); return; }
          }
          if (phase === 'Fight' && pin) {
            if (pin.con) finishCon();
            else finishPile();
            return;
          }
          advancePrimary();
        }
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts(function (v) { return !v; });
        return;
      }

      var kLow = String(e.key || '').toLowerCase();
      if (kLow === 'h') {
        setHoverOn(function (v) { return !v; });
        return;
      }

      if (step !== 'deploy' && step !== 'battle') return;

      if (kLow === 'r') {
        e.preventDefault();
        setRuler(function (v) { return !v; });
        setRm(null);
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        zoomBoardAt(1.25);
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        zoomBoardAt(1 / 1.25);
        return;
      }
      if (e.key === '0') {
        e.preventDefault();
        resetCam();
        return;
      }

      if (diceBusy || over || aiTurn) return;

      if (kLow === 'q' || kLow === 'e') {
        var stepDeg = (e.shiftKey ? 90 : 15) * (kLow === 'q' ? -1 : 1);
        if (step === 'deploy' && au && au.models && au.models[0] && G.isR && G.isR(au.models[0])) {
          e.preventDefault();
          rotDep(stepDeg);
          return;
        }
        if (step === 'battle' && phase === 'Movement' && mvUnit && mvUnit.mv && !mvUnit.mv.locked &&
            (mvUnit.models || []).some(function (m) { return G.isR && G.isR(m); })) {
          e.preventDefault();
          rotU(stepDeg);
          return;
        }
      }

      if (step !== 'battle') return;

      if (kLow === 'm' && phase === 'Movement' && mvUnit && mvUnit.p === ap && mvUnit.status === 'placed' && !mvUnit.mv) {
        if (!(R.eng && R.eng(mvUnit, ctx))) {
          e.preventDefault();
          beginMove('Normal');
        }
        return;
      }
      if (kLow === 'a' && phase === 'Movement' && mvUnit && mvUnit.p === ap && mvUnit.status === 'placed' && !mvUnit.mv) {
        if (!(R.eng && R.eng(mvUnit, ctx))) {
          e.preventDefault();
          if (spin) spin(function () { beginMove('Advance'); }, ap);
          else beginMove('Advance');
        }
        return;
      }
      if (kLow === 'f' && phase === 'Fight') {
        if (cn) {
          e.preventDefault();
          if (!pin) autoCon();
          else finishCon();
          return;
        }
        if (pin && mvUnit && pin.uid === mvUnit.id) {
          e.preventDefault();
          var movedPile = (mvUnit.models || []).some(function (m) {
            return pin.start && pin.start[m.id] && G.dist(m, pin.start[m.id]) > 1e-4;
          });
          if (!movedPile) autoPile();
          else finishPile();
          return;
        }
      }

      if (e.key === 'Tab') {
        var myP = ai ? 0 : (phase === 'Fight' ? fp : ap);
        var placedMine = units.filter(function (u0) { return u0.p === myP && u0.status === 'placed' && (u0.models || []).length > 0; });
        if (!placedMine.length) return;
        e.preventDefault();
        var readyMine = placedMine.filter(function (u0) {
          if (phase === 'Movement') return !u0.mv || !u0.mv.locked;
          if (phase === 'Shooting') {
            if (u0.selectedToShoot) return false;
            if (R.cant && R.cant(u0, null, ctx)) return false;
            return (R.WPof ? R.WPof(u0, ctx) : []).some(function (w) { return w.t === 'r' && R.usable(w) && !(R.cant && R.cant(u0, w, ctx)); });
          }
          if (phase === 'Charge') return R.canDeclareCharge11e ? R.canDeclareCharge11e(u0, ctx).ok : (!u0.cd && !u0.chg);
          if (phase === 'Fight') return !whyFightFor(u0);
          return true;
        });
        var pool = readyMine.length ? readyMine : placedMine;
        var curIdx = pool.findIndex(function (u0) { return u0.id === mu; });
        var dir = e.shiftKey ? -1 : 1;
        var nextIdx = curIdx < 0 ? (dir > 0 ? 0 : pool.length - 1) : ((curIdx + dir + pool.length) % pool.length);
        var nextU = pool[nextIdx];
        if (!nextU) return;
        if (phase === 'Movement') pickIds(nextU.models.map(function (m) { return m.id; }), nextU.id);
        else if (phase === 'Fight') selFight(nextU, whyFightFor(nextU));
        else setMu(nextU.id);
      }
    };

    useEffect(function () {
      var onKd = function (e) { if (kbHandlerRef.current) kbHandlerRef.current(e); };
      var onKu = function (e) {
        if (e.code === 'Space' || e.key === ' ') {
          if (spaceHeldRef.current) {
            spaceHeldRef.current = false;
            setSpaceHeld(false);
          }
        }
      };
      var onBlur = function () {
        if (spaceHeldRef.current) {
          spaceHeldRef.current = false;
          setSpaceHeld(false);
        }
      };
      global.window.addEventListener('keydown', onKd);
      global.window.addEventListener('keyup', onKu);
      global.window.addEventListener('blur', onBlur);
      return function () {
        global.window.removeEventListener('keydown', onKd);
        global.window.removeEventListener('keyup', onKu);
        global.window.removeEventListener('blur', onBlur);
      };
    }, []);

    var triggerHeroicFromPrompt = function (uid, mode) {
      setHiPrompt(null);
      setPendingEndPhase(eKey());
      declareCharge11e(uid, { heroicMode: mode });
    };

    var passHeroicPrompt = function () {
      hiPromptPassedRef.current = eKey();
      setHiPrompt(null);
      setPendingEndPhase(null);
      nextPhase(true);
    };

        var uiState = {
      step: step, cfg: cfg, board: board, terrain: terrain, arm: arm, aiProfile: aiProfile,
      gsel: gsel, roll: roll, firstRoll: firstRoll, units: units, turn: turn, active: active, sel: sel, hov: hov,
      log: log, msg: msg, svg: svg, cardRef: cardRef, cursorRef: cursorRef, mskip: mskip, mdr: mdr,
      bt: bt, fbk: fbk, cp: cp, pain: pain, mu: mu, ms: ms, pv: pv, badB: badB,
      cb: cb, al: al, lf: lf, ex: ex, rs: rs, ob: ob, vp: vp, sc: sc, ev: ev,
      cg: cgModalOpen ? cg : null, cgFlow: cg,
      ov: ov, vo: vo, dk: dk, pin: pin, ai: ai, lq: lq, rq: rq, formationsLocked: formationsLocked, fx: fx, fxF: fxF, ruler: ruler,
      rm: rm, aiRep: aiRep, aiTrails: aiTrails, mb: mb, qa: qa, su: su, cn: cn, ct: ct,
      stk: stk, hc: hc, dis: dis, hoverOn: hoverOn, showHelp: showHelp, showShortcuts: showShortcuts, showDiceStats: showDiceStats, showFirstRollModal: showFirstRollModal, stkPop: stkPop,
      testRep: testRep, useLH: useLH, gkGate: gkGate, skipConfirm: skipConfirm, hiPrompt: hiPrompt, secPrompt: secPrompt,
      shadowUsed: shadowUsed, sporeSeed: sporeSeed,
      cam: cam, isPanning: isPanning, panMode: panMode, spaceHeld: spaceHeld, openPop: openPop, lastAiRep: lastAiRep, advanceMeta: getAdvanceMeta(),
      shootPlan: shootPlan, activeWpn: activeWpn, ap: ap, phase: phase, wl: wl, over: over, aiTurn: aiTurn
    };

    var uiActions = {
      setTier: setTier, setCfg: setCfg, setAi: setAi, setAiProfile: setAiProfile,
      upd: upd, spendCp: spendCp, useS: useS, patchU: patchU, say: say, arrive: arrive,
      addSq: addSq, delSq: delSq, setSq: setSq, lock: lock,
      doRoll: doRoll, setRoll: setRoll, doFirstTurnRoll: doFirstTurnRoll, begin: begin, setMb: setMb, setMsg: setMsg,
      toPt: toPt, confirmMap: confirmMap, setLq: setLq, setRq: setRq, confirmLoad: confirmLoad,
      getCfgPoints: function () { return (cfg && +cfg.points) || 1000; },
      rerollAttackDie: rerollAttackDie,
      aiDeclareFormations: function () {
        var f = computeInitialFormations();
        setLq(function (prev) {
          var keep0 = {};
          Object.entries(prev || {}).forEach(function (pair) {
            var u0 = units.find(function (z) { return z.id === pair[0]; });
            if (u0 && u0.p === 0) keep0[pair[0]] = pair[1];
          });
          return Object.assign(keep0, f.lq);
        });
        setRq(function (prev) {
          var keep0 = {};
          Object.entries(prev || {}).forEach(function (pair) {
            var u0 = units.find(function (z) { return z.id === pair[0]; });
            if (u0 && u0.p === 0) keep0[pair[0]] = pair[1];
          });
          return Object.assign(keep0, f.rq);
        });
      },
      aiAssign: AI.aiAssign, setHoverOn: setHoverOn, setShowHelp: setShowHelp, setShowShortcuts: setShowShortcuts, setShowDiceStats: setShowDiceStats, setShowFirstRollModal: setShowFirstRollModal,
      finishFxNow: function () {
        if (!fx) return;
        completeFx(fx);
      },
      passOverrunFight: function (u0) {
        if (!u0) return;
        patchU(u0.id, function (q) { return Object.assign({}, q, { pi: true, fought: true }); });
        setMu(null);
        say(pl(u0.p) + ': ' + u0.label + ' passes Overrun Fight (12.06).');
      },
      useAspectShrineToken: function (uid, stage, dieIdx) {
        if (!cb || !cb.res) return;
        var key = stage === 1 ? 'hr' : 'wr';
        var arr = (cb.res[key] || []).slice();
        if (!arr[dieIdx]) return;
        arr[dieIdx] = Object.assign({}, arr[dieIdx], { v: 6, ok: true, shrine6: true });
        var nextRes = Object.assign({}, cb.res);
        nextRes[key] = arr;
        nextRes.log = (cb.res.log || []).concat(['Aspect Shrine Token: changed die #' + (dieIdx + 1) + ' to unmodified 6!']);
        setCb(Object.assign({}, cb, { res: nextRes }));
        patchU(uid, function (q) { return Object.assign({}, q, { shrineTokensUsed: ((q.shrineTokensUsed || 0) + 1) }); });
        say('Aspect Shrine Token spent: ' + (stage === 1 ? 'Hit' : 'Wound') + ' roll becomes an unmodified 6!');
      },
      setTestRep: setTestRep, setHiPrompt: setHiPrompt, triggerHeroicFromPrompt: triggerHeroicFromPrompt, passHeroicPrompt: passHeroicPrompt, hv: hv, spin: spin, unitOf: unitOf, isSel: isSel,
      board: boardClick, down: down, pmove: pmove, up: up, tok: tok,
      setHov: setHov, setRuler: setRuler, setRm: setRm,
      setCam: setCam, zoomBoardAt: zoomBoardAt, resetCam: resetCam, setPanMode: setPanMode,
      setOpenPop: setOpenPop, togglePop: togglePop, advancePrimary: advancePrimary,
      okPos11e: function (map, p, x, y, AL, ign, r, kw, S, u) { return R.okPos11e(map, p, x, y, buildCtx({ all: AL }), ign, r, kw, S, u); },
      resOk: function (x, y, u) { return R.resOk(x, y, u, ctx); },
      disembarkOk: function (x, y, c, tr, AL, mode) { return !R.disembarkWhy(x, y, c, tr, buildCtx({ all: AL }), mode); },
      moveCheck: function (ids, dx, dy) {
        return (cg && cg.stage === 'move') ? chargeMoveCheck(ids, dx, dy) : R.moveCheck(ids, dx, dy, null, ctx);
      },
      chargeMoveCheck: chargeMoveCheck,
      pileCheck: pileCheck,
      ctrl: ctrl, isAfflicted: isAfflicted, nextPhase: nextPhase,
      confirmNextPhase: function () { setSkipConfirm(null); nextPhase(true); },
      cancelNextPhase: function () { setSkipConfirm(null); },
      setCb: setCb, setQa: setQa, setCg: setCg, setCn: setCn,
      setMu: function (nextUid) {
        if (cg && (cg.stage === 'targets' || cg.stage === 'move') && nextUid && nextUid !== cg.uid) {
          var cu0 = units.find(function (z) { return z.id === cg.uid; });
          setMsg('Finish or cancel the active Charge for ' + (cu0 ? cu0.label : 'this unit') + ' first.');
          return;
        }
        setMu(nextUid);
      },
      setBadB: setBadB,
      setShootPlan: setShootPlan, setActiveWpn: setActiveWpn,
      fireDeclaredSalvo: fireDeclaredSalvo, startMeleeCombat: startMeleeCombat,
      setVo: setVo, setGsel: setGsel, setCt: setCt, setSc: setSc, setStkPop: setStkPop, setUseLH: setUseLH,
      pickIds: pickIds, bsRoll: bsRoll, reBs: reBs, setKt: setKt, issue: issue, tally: tally,
      grantRiledUp: function (x) {
        patchU(x.id, function (q) { return Object.assign({}, q, { ru: true }); });
        say(pl(ap) + ': ' + x.ldr + ' makes ' + x.label + ' Riled Up.');
      },
      engAct: engAct, surgRes: surgRes, mediAct: mediAct, mekAct: mekAct, surgHeal: surgHeal,
      rwAct: rwAct, dronesAct: dronesAct, vigilAct: vigilAct, empower: empower, pounce: pounce,
      winged: winged, embark: embark, beginMove: beginMove, lockUnit: lockUnit, resetPos: resetPos,
      toggleSky: toggleSky, rotU: rotU, rerollAdv: rerollAdv, startJump: startJump,
      selRes: selRes, autoRes: autoRes, cancelRes: cancelRes, startDis: startDis,
      clearDis: clearDis, cancelDis: cancelDis, autoDis: autoDis, hostPlagues: hostPlagues,
      cleanse: cleanseAct, plunder: plunderAct,
      markRecon: function (s, t) {
        patchU(t.id, function (q) { return Object.assign({}, q, { mkd: true }); });
        patchU(s.id, function (q) { return Object.assign({}, q, { rc: true }); });
        say(pl(ap) + ': ' + s.label + ' marks ' + t.label + ' (Daring Recon).');
      },
      eater: eater, bombard: bombard,
      guideUnit: function (u, obsId, tgtId) {
        var o = units.find(function (z) { return z.id === obsId; });
        var tg = units.find(function (z) { return z.id === tgtId; });
        patchU(u.id, function (q) { return Object.assign({}, q, { gd: { obs: obsId, tgt: tgtId } }); });
        if (o) patchU(o.id, function (q) { return Object.assign({}, q, { obsCount: (q.obsCount || 0) + 1 }); });
        say(pl(u.p) + ': ' + u.label + ' is Guided (Observer ' + (o ? o.label : '?') + ', Spotted ' + (tg ? tg.label : '?') + ').');
        setGsel({});
      },
      grantPrototypeDW: function (u, w) {
        patchU(u.id, function (q) { return Object.assign({}, q, { ep: w.n }); });
        say(pl(u.p) + ': Experimental Prototype Cadre gives ' + u.label + '\u2019s ' + w.n + ' [Devastating Wounds].');
      },
      novaAct: novaAct, thrillAct: thrillAct,
      gatePickup: gatePickup, gkNarthAct: gkNarthAct, gkTechAct: gkTechAct, gkRhinoHeal: gkRhinoHeal,
      gkLitanyAct: gkLitanyAct, gkInterceptMove: gkInterceptMove, gkMightAct: gkMightAct, gkHammerAct: gkHammerAct,
      shadowAct: shadowAct, oldOneEyeHeal: oldOneEyeHeal, tervigonSpawn: tervigonSpawn,
      harvesterRegen: harvesterRegen, setSynapticImperative: setSynapticImperative,
      setSynapticRelay: setSynapticRelay, neuroDisrupt: neuroDisrupt, setNornPurpose: setNornPurpose,
      setWarriorStance: setWarriorStance, paroxysmAct: paroxysmAct, toxicreneMiasma: toxicreneMiasma,
      gargoyleSwarmMove: gargoyleSwarmMove, burrowPickup: burrowPickup,
      startSporeSeed: startSporeSeed, cancelSporeSeed: cancelSporeSeed, autoSporeSeed: autoSporeSeed,
      resilientAct: resilientAct, checkTunnelsAndSpores: checkTunnelsAndSpores,
      selFight: selFight, autoPile: autoPile,
      putPile: putPile, finishPile: finishPile, beginCon: beginCon, autoCon: autoCon,
      finishCon: finishCon, skipCon: skipCon, ablate: ablate, scoreCard: scoreCard,
      discardCard: discardCard, redrawCard: redrawCard,
      setTemptingObj: setTemptingObj, setBeaconUnit: setBeaconUnit, setBurdenGuard: setBurdenGuard,
      openSecPrompt: openSecPrompt, updateSecPrompt: updateSecPrompt, confirmSecPrompt: confirmSecPrompt,
      aiStep: aiStep, rollStep: rollStep, rerollDie: rerollDie,
      rerollDmg: rerollDmg, goToGround: goToGround, afterRes: afterRes,
      declareCharge11e: declareCharge11e, toggleChargeSky: toggleChargeSky,
      rollCharge: rollCharge, closeCg: closeCg,
      toggleChargeTarget11e: toggleChargeTarget11e, confirmChargeTargets11e: confirmChargeTargets11e,
      declineCharge11e: declineCharge11e, resetChargeMove11e: resetChargeMove11e,
      stepOneChargeModel11e: stepOneChargeModel11e, autoMoveCharge11e: autoMoveCharge11e,
      stopAutoMoveCharge11e: stopAutoMoveCharge11e, finishChargeMove11e: finishChargeMove11e,
      exGo: exGo, repOk: repOk,
      runExplosives: runExplosives, runCrush: runCrush,
      useCounterOffensive: function (Y, x, cost) {
        spendCp(Y, cost);
        useS(Y, 'co', x.id);
        patchU(x.id, function (u) { return Object.assign({}, u, { cof: true }); });
        say(pl(Y) + ' spends ' + cost + ' CP: Counter-Offensive. ' + x.label + ' fights next.');
      },
      useEpicChallenge: function (x, cost) {
        spendCp(x.p, cost);
        useS(x.p, 'ec', x.id);
        patchU(x.id, function (u) { return Object.assign({}, u, { ec: true }); });
        say(pl(x.p) + ' spends ' + cost + ' CP: Epic Challenge on ' + x.label + '.');
      },
      pick: pick, rotDep: rotDep, auto: auto, finish: finish, reserves: reserves,
      embarkDeploy: embarkDeploy, beginBattle: beginBattle,
      resetDeployUnit: function (u) {
        patchU(u.id, function (x) {
          return Object.assign({}, x, { models: x.models.map(function (m) { return Object.assign({}, m, { placed: false }); }) });
        });
        setSel(null);
      },
      pickupModel: function (uid, mid) {
        patchM(uid, mid, { placed: false });
        setSel(null);
      }
    };

    var bundle = { state: uiState, ctx: ctx, actions: uiActions };
    var Modals = UI.modals || {};
    var Pre = UI.prebattle || {};
    var Panels = UI.panels || {};

    /* ---- Screen Routing ---- */

    if (step === 'setup' && Pre.renderSetup) return Pre.renderSetup(bundle);
    if (step === 'roll' && Pre.renderRoll) return Pre.renderRoll(bundle);
    if (step === 'map' && UI.renderMapBuilder) return UI.renderMapBuilder(bundle);
    if (step === 'load' && Pre.renderLoad) return Pre.renderLoad(bundle);

    var lcls = function (l) {
      var m = /Player ([AB])/i.exec(l);
      return m ? ' lg' + (m[1].toUpperCase() === 'B' ? 1 : 0) : '';
    };
    var mapTitle = (M.mapLabel ? M.mapLabel(cfg.map, board) : cfg.map) + (cfg.layout ? ' \u00b7 Layout ' + String(cfg.layout).toUpperCase() : '');
    var tag = Modals.tag || function (p) { return html`<span className=${'tag' + p}>Player ${p ? 'B' : 'A'}</span>`; };

    var advMeta = uiState.advanceMeta;
    var totVp = function (pIdx) { return ((vp[pIdx] && vp[pIdx][0]) || 0) + ((vp[pIdx] && vp[pIdx][1]) || 0); };

    var renderObjDrop = function (pIdx) {
      var popId = 'obj' + pIdx;
      var isOpen = openPop === popId;
      var pDeck = dk[pIdx] || { mode: 'tactical', deck: [], hand: [], disc: [] };
      var hand = pDeck.hand || [];
      var rowsP = step === 'battle' && R.secRows
        ? R.secRows(Object.assign({}, ctx, { secPlayer: pIdx, turnOwner: ap, vp: vp, onlyHand: true }))
        : [];
      var names = hand.map(function (k) {
        var r0 = rowsP.find(function (z) { return z.k === k; });
        return r0 ? (r0.n + (r0.vp > 0 ? ' (+' + r0.vp + ')' : '')) : k;
      });
      var anyReady = rowsP.some(function (r0) { return r0.vp > 0; });
      var labelTxt = names.length ? names.join(', ') : (step === 'battle' ? 'No active cards' : 'Drawn in Round 1');
      var canRedrawP = step === 'battle' && phase === 'Command' && ap === pIdx && !(ai && pIdx === 1) &&
        pDeck.mode !== 'fixed' && !pDeck.newOrdersUsed && cp[pIdx] >= 1 && (pDeck.deck || []).length > 0;
      var canActEndP = step === 'battle' && phase === 'End of Turn' && !(ai && pIdx === 1);
      var canDiscardP = canActEndP && ap === pIdx && pDeck.mode !== 'fixed';

      return html`<div key=${popId} className="hud-pop-wrap">
        <button className=${'hud-drop-btn' + (isOpen ? ' open' : '')}
          aria-expanded=${isOpen} onClick=${function (e) { e.stopPropagation(); togglePop(popId); }}>
          <span className="hud-drop-label">
            <b className=${isOpen ? '' : ('tag' + pIdx)}>P${pIdx ? 'B' : 'A'}:</b> ${labelTxt}
          </span>
          <span>${anyReady ? html`<span className="chip y" style=${{ padding: '0 4px', marginRight: '3px' }}>+VP</span>` : null}\u25be</span>
        </button>
        ${isOpen ? html`<div className="hud-popover wide" onClick=${function (e) { e.stopPropagation(); }}>
          <h4>${tag(pIdx)} Objectives (${pDeck.mode === 'fixed' ? 'Fixed' : 'Tactical · Deck ' + (pDeck.deck || []).length})</h4>
          ${hand.length
            ? hand.map(function (k) {
                var r0 = rowsP.find(function (z) { return z.k === k; });
                return html`<div key=${k} className="step" style=${{ margin: '5px 0' }}>
                  <b>${r0 ? r0.n : k}</b> <small className="mute">(${r0 ? r0.v : ''})</small><br/>
                  <small className=${r0 && r0.vp > 0 ? 'ok' : 'mute'}>${r0 ? r0.d : ''}</small>
                  ${(canRedrawP || (canActEndP && r0 && r0.vp > 0) || canDiscardP) ? html`<div className="btns" style=${{ margin: '4px 0 0' }}>
                    ${canActEndP && r0 && r0.vp > 0 ? html`<button className="go" onClick=${function () { scoreCard(k, r0.vp, pIdx); }}>Score (+${r0.vp} VP)</button>` : null}
                    ${canDiscardP ? html`<button onClick=${function () { discardCard(k, pIdx); }}>Discard${pDeck.discardCpRound !== tNoVal ? ' (+1 CP)' : ''}</button>` : null}
                    ${canRedrawP ? html`<button onClick=${function () { redrawCard(k); }}>Redraw (1 CP)</button>` : null}
                  </div>` : null}
                </div>`;
              })
            : html`<p className="mute" style=${{ margin: '4px 0' }}>${step === 'battle' ? 'No active Secondary cards.' : 'Secondary cards are drawn at the start of Battle Round 1.'}</p>`}
        </div>` : null}
      </div>`;
    };

    var renderFallbackTopHud = function () {
      var activeP = step === 'battle' ? ap : (turn != null ? turn : first);
      var turnLabel = step === 'battle'
        ? (over ? 'Game Over' : ('Player ' + (ap ? 'B' : 'A') + (ai ? (ap ? ' (AI)' : ' (YOU)') : '') + '\u2019s Turn'))
        : (turn === null ? 'Ready for Battle' : ('Player ' + (turn ? 'B' : 'A') + ' Deploying'));
      return html`<div className="hud-bar">
        <div className="hud-zone">
          <div className="hud-round">${step === 'battle' ? ('Battle Round ' + Math.min(bt.round, 5) + ' of 5') : 'Deployment'}</div>
          <span className=${'hud-turn-pill p' + activeP}>${turnLabel}</span>
        </div>

        <div className="hud-zone">
          <div className="hud-phases">
            ${step === 'battle'
              ? PH.map(function (pName, i) {
                  return html`<span key=${pName} style=${{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                    <span className=${'hud-phase' + (i === bt.ph && !over ? ' active' : '')}>${pName}</span>
                    ${i < PH.length - 1 ? html`<span className="hud-phase-sep">\u25b8</span>` : null}
                  </span>`;
                })
              : html`<span className="hud-sub">Map: <b>${mapTitle}</b> \u00b7 Defender: Player ${(roll.defender != null ? roll.defender : (roll.win || 0)) ? 'B' : 'A'} (deploys 1st)</span>`}
          </div>
          ${step === 'battle' ? html`<div className="hud-sub">1st: Player ${first ? 'B' : 'A'} \u00b7 2nd: Player ${first ? 'A' : 'B'} \u00b7 ${mapTitle}</div>` : null}
        </div>

        <div className="hud-zone">
          <div className="hud-score-stack">
            <div className="hud-score-line">
              <b className="tag0">A${ai ? ' (YOU)' : ''}</b>
              <span>VP <b>${totVp(0)}</b> <small className="mute">(${vp[0][0]}/${vp[0][1]})</small></span>
              <span className="chip y" style=${{ padding: '0 5px' }}>CP ${cp[0]}</span>
            </div>
            <div className="hud-score-line">
              <b className="tag1">B${ai ? ' (AI)' : ''}</b>
              <span>VP <b>${totVp(1)}</b> <small className="mute">(${vp[1][0]}/${vp[1][1]})</small></span>
              <span className="chip y" style=${{ padding: '0 5px' }}>CP ${cp[1]}</span>
            </div>
          </div>
        </div>

        <div className="hud-zone">
          <div className="hud-obj-stack">
            ${renderObjDrop(0)}
            ${renderObjDrop(1)}
          </div>
        </div>

        <div className="hud-zone" style=${{ alignItems: 'flex-end' }}>
          ${UI.shared && UI.shared.renderOptionsMenu ? UI.shared.renderOptionsMenu(uiState, uiActions) : null}
        </div>
      </div>`;
    };

    var renderFallbackUnits = function () {
      if (step !== 'battle') {
        return html`<div>
          ${Panels.unitList ? Panels.unitList(0, bundle) : null}
          ${Panels.unitList ? Panels.unitList(1, bundle) : null}
        </div>`;
      }
      var myP = ai ? 0 : ap;
      var myUnits = units.filter(function (u) { return u.p === myP && u.status !== 'destroyed'; });
      var enUnits = units.filter(function (u) { return u.p !== myP && u.status !== 'destroyed'; });
      var pickUnitRow = function (x) {
        if (x.status !== 'placed') return;
        if (phase === 'Movement') pickIds(x.models.map(function (m) { return m.id; }), x.id);
        else if (phase === 'Fight') selFight(x, whyFightFor(x));
        else setMu(x.id);
      };
      return html`<div>
        <div className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, marginBottom: '3px' }}>
          ${tag(myP)} (${myUnits.length})
        </div>
        ${myUnits.map(function (x) {
          var liveM = (x.models || []).length;
          return html`<button key=${x.id} className=${'u' + (mu === x.id ? ' act' : '')}
            disabled=${x.status !== 'placed'}
            onClick=${function () { pickUnitRow(x); }}
            ...${hv({ t: 'unit', id: x.id }, 1)}>
            ${x.label} <small className="mute">${x.status === 'placed' ? (liveM + '/' + x.n + 'm') : x.status}${x.bs ? ' · BS' : ''}</small>
          </button>`;
        })}
        <div className="sans mute" style=${{ fontSize: '11px', fontWeight: 700, margin: '8px 0 3px' }}>
          ${tag(1 - myP)} (${enUnits.length})
        </div>
        ${enUnits.map(function (x) {
          var liveM = (x.models || []).length;
          return html`<div key=${x.id} className="row" style=${{ fontSize: '12px' }} ...${hv({ t: 'unit', id: x.id }, 1)}>
            <span>${x.label}</span>
            <small>${x.status === 'placed' ? (liveM + '/' + x.n + 'm') : x.status}${x.bs ? ' · BS' : ''}</small>
          </div>`;
        })}
      </div>`;
    };

    var renderFallbackAiSummary = function () {
      if (aiRep && Modals.repModal) {
        return Modals.repModal(bundle, { inline: true });
      }
      if (lastAiRep && Modals.repModal) {
        return Modals.repModal(bundle, { inline: true, rep: lastAiRep, isPast: true });
      }
      var prof = AI.getActiveProfile ? AI.getActiveProfile(ctx, 1) : null;
      return html`<p className="mute" style=${{ margin: 0, fontSize: '12px' }}>
        ${ai ? ('Player B (AI) standby' + (prof && prof.label ? ' — ' + prof.label : '') + '. AI turn summaries appear here.') : 'AI control is OFF (2-player hotseat).'}
      </p>`;
    };

    return html`<div className="cockpit">
      ${Panels.topHudBar ? Panels.topHudBar(bundle) : renderFallbackTopHud()}
      ${UI.shared && UI.shared.renderGlobalModals ? UI.shared.renderGlobalModals(bundle, false) : null}
      ${Modals.cardEl ? Modals.cardEl(bundle) : null}
      ${Modals.activeModal ? Modals.activeModal(bundle) : null}
      ${Modals.fxEl ? Modals.fxEl(bundle) : null}

      <div className="cockpit-body">
        <div className="col-stack">
          <div className="cbox cbox-log">
            <div className="cbox-hd">
              <span>Log</span>
              <small className="sans" style=${{ textTransform: 'none', fontWeight: 400 }}>
                <span className="tag0">A</span> \u00b7 <span className="tag1">B</span>
              </small>
            </div>
            <div className="cbox-body">
              <div className="log">
                ${log.map(function (l, i) { return html`<div key=${i} className=${'lg' + lcls(l)}>${l}</div>`; })}
              </div>
            </div>
          </div>

          <div className="cbox cbox-units">
            <div className="cbox-hd">
              <span>Units</span>
              <small className="mute" style=${{ textTransform: 'none', fontWeight: 400 }}>${step === 'battle' ? phase : 'Deploy'}</small>
            </div>
            <div className="cbox-body">
              ${Panels.leftUnitsPanel ? Panels.leftUnitsPanel(bundle) : renderFallbackUnits()}
            </div>
          </div>

          <div className="cbox cbox-cp">
            <div className="cbox-hd">
              <span>Command Point Options</span>
              <span className="chip y" style=${{ padding: '0 5px' }}>CP ${cp[ai ? 0 : ap]}</span>
            </div>
            <div className="cbox-body">
              ${step === 'battle'
                ? (Panels.leftCpPanel ? Panels.leftCpPanel(bundle) : (Panels.stratPanel ? Panels.stratPanel(bundle) : null))
                : html`<p className="mute" style=${{ margin: 0, fontSize: '12px' }}>Stratagems and Command Point options unlock once Battle Round 1 begins.</p>`}
            </div>
          </div>
        </div>

        ${UI.renderBoard ? UI.renderBoard(bundle) : null}

        <div className="col-stack">
          <div className="cbox cbox-adv">
            ${Panels.rightAdvanceBar
              ? Panels.rightAdvanceBar(bundle)
              : html`<button className=${'go btn-advance' + (advMeta.aiWait ? ' ai-wait' : '')}
                  disabled=${advMeta.disabled} onClick=${advancePrimary}>
                  ${advMeta.label}
                </button>`}
          </div>

          <div className="cbox cbox-aisum">
            <div className="cbox-hd">
              <span>AI Summary</span>
              <small className="mute" style=${{ textTransform: 'none', fontWeight: 400 }}>${aiRep ? 'Needs Confirm' : (lastAiRep ? 'Last Action' : 'Standby')}</small>
            </div>
            <div className="cbox-body">
              ${Panels.rightAiSummary ? Panels.rightAiSummary(bundle) : renderFallbackAiSummary()}
            </div>
          </div>

          <div className="cbox cbox-act">
            <div className="cbox-hd">
              <span>Things You Can Do</span>
              <small className="mute" style=${{ textTransform: 'none', fontWeight: 400 }}>${step === 'battle' ? phase : 'Deployment'}</small>
            </div>
            <div className="cbox-body">
              ${step === 'battle'
                ? (Panels.rightActionsPanel ? Panels.rightActionsPanel(bundle) : (Panels.battlePanel ? Panels.battlePanel(bundle) : null))
                : (Panels.deploySidebar ? Panels.deploySidebar(bundle) : null)}
            </div>
          </div>
        </div>
      </div>
    </div>`;
  }

  WH.ui = WH.ui || {};
  WH.ui.App = App;

  class ErrorBoundary extends React.Component {
    constructor(props) { super(props); this.state = { err: null }; }
    static getDerivedStateFromError(err) { return { err: err }; }
    render() {
      if (this.state.err) {
        return html`<div className="panel" style=${{ margin: '24px', borderColor: 'var(--bad)' }}>
          <h2 className="bad">Runtime Error Caught</h2>
          <pre style=${{ whiteSpace: 'pre-wrap', fontSize: '12px' }}>${String(this.state.err.stack || this.state.err)}</pre>
          <button className="go" onClick=${function () { global.location.reload(); }}>Reload Simulator</button>
        </div>`;
      }
      return this.props.children;
    }
  }

  if (global.document && global.document.getElementById('root') && ReactDOM && typeof ReactDOM.createRoot === 'function') {
    ReactDOM.createRoot(global.document.getElementById('root')).render(
      html`<${ErrorBoundary}><${App} /><//>`
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
