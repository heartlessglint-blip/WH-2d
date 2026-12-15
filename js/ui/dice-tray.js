// js/ui/dice-tray.js
// Warhammer 40,000 (11th Edition) — Full-Screen 2D Tabletop Physics Dice Tray
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var React = global.React;
  if (!React || !global.htm) return;
  var html = global.htm.bind(React.createElement);

  var MODE_KEY = 'wh40k_11e_dice_mode';
  var SORT_KEY = 'wh40k_11e_dice_autosort';

  var _jBuf = typeof Uint8Array === 'function' ? new Uint8Array(128) : null;
  var _jIdx = 128;

  function uiFloat() {
    if (_jBuf && global.crypto && typeof global.crypto.getRandomValues === 'function') {
      if (_jIdx + 2 > _jBuf.length) {
        global.crypto.getRandomValues(_jBuf);
        _jIdx = 0;
      }
      var u16 = (_jBuf[_jIdx++] << 8) | _jBuf[_jIdx++];
      return u16 / 65536;
    }
    return Math.random();
  }

  function uiD6() {
    return 1 + Math.min(5, Math.floor(uiFloat() * 6));
  }

  function getMode() {
    try { return global.localStorage.getItem(MODE_KEY) === 'classic' ? 'classic' : 'tray'; }
    catch (e) { return 'tray'; }
  }

  function setMode(m) {
    var v = m === 'classic' ? 'classic' : 'tray';
    try { global.localStorage.setItem(MODE_KEY, v); } catch (e) {}
    return v;
  }

  function getAutoSort() {
    try {
      var s = global.localStorage.getItem(SORT_KEY);
      return s == null ? true : s !== 'false';
    } catch (e) { return true; }
  }

  function setAutoSort(v) {
    try { global.localStorage.setItem(SORT_KEY, v ? 'true' : 'false'); } catch (e) {}
    return !!v;
  }

  var PIP_LAYOUTS = {
    1: [[0, 0]],
    2: [[-0.27, -0.27], [0.27, 0.27]],
    3: [[-0.27, -0.27], [0, 0], [0.27, 0.27]],
    4: [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]],
    5: [[-0.27, -0.27], [0.27, -0.27], [0, 0], [-0.27, 0.27], [0.27, 0.27]],
    6: [[-0.27, -0.28], [0.27, -0.28], [-0.27, 0], [0.27, 0], [-0.27, 0.28], [0.27, 0.28]]
  };

  function roundRectPath(ctx, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function DiceTrayOverlay(props) {
    var fx = props.fx;
    var canvasRef = React.useRef(null);
    var animRef = React.useRef(null);
    var doneRef = React.useRef(false);

    React.useEffect(function () {
      if (!fx) return undefined;
      doneRef.current = false;
      var cvs = canvasRef.current;
      if (!cvs) return undefined;
      var ctx = cvs.getContext('2d');
      var W = Math.max(480, Math.min(940, (global.innerWidth || 1024) - 48));
      var H = Math.max(320, Math.min(540, (global.innerHeight || 768) - 110));
      cvs.width = W;
      cvs.height = H;

      var rawFaces = Array.isArray(props.faces) && props.faces.length
        ? props.faces
        : (Array.isArray(fx.faces) && fx.faces.length ? fx.faces : [uiD6(), uiD6()]);
      var totalCount = rawFaces.length;
      var faces = rawFaces.slice(0, 60);
      var sz = faces.length > 36 ? 28 : (faces.length > 18 ? 35 : (faces.length > 8 ? 44 : 52));
      var autoSort = getAutoSort();

      var sixes = rawFaces.filter(function (v) { return v === 6; }).length;
      var ones = rawFaces.filter(function (v) { return v === 1; }).length;
      var who = fx.p === 0 ? 'PLAYER A' : (fx.p === 1 ? 'PLAYER B' : 'ROLL-OFF');
      var titleBase = who + (fx.label ? ' — ' + fx.label.toUpperCase() : (' — ' + totalCount + (totalCount === 1 ? ' DIE' : ' DICE')));

      var dice = faces.map(function (val, i) {
        return {
          idx: i,
          val: Math.max(1, Math.min(6, +val || 1)),
          disp: uiD6(),
          x: 45 + uiFloat() * 85,
          y: 54 + (H - 108) * (0.2 + uiFloat() * 0.6),
          vx: 8.5 + uiFloat() * 11.5,
          vy: (uiFloat() - 0.5) * 12,
          a: (uiFloat() - 0.5) * 2.4,
          va: (uiFloat() - 0.5) * 0.36,
          settled: false
        };
      });

      var startTs = performance.now();
      var padX = 26 + sz * 0.6;
      var topPad = 56 + sz * 0.5;
      var botPad = 42 + sz * 0.5;

      function step(now) {
        var elapsed = now - startTs;
        ctx.clearRect(0, 0, W, H);

        roundRectPath(ctx, 8, 8, W - 16, H - 16, 18);
        ctx.fillStyle = 'rgba(18, 28, 22, 0.95)';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#9b7b43';
        ctx.stroke();

        var allSettled = true;
        for (var i = 0; i < dice.length; i++) {
          var d = dice[i];
          if (!d.settled) {
            d.x += d.vx; d.y += d.vy; d.a += d.va;
            d.vx *= 0.915; d.vy *= 0.915; d.va *= 0.89;
            if (d.x < padX) { d.x = padX; d.vx = Math.abs(d.vx) * 0.65; }
            if (d.x > W - padX) { d.x = W - padX; d.vx = -Math.abs(d.vx) * 0.65; }
            if (d.y < topPad) { d.y = topPad; d.vy = Math.abs(d.vy) * 0.65; }
            if (d.y > H - botPad) { d.y = H - botPad; d.vy = -Math.abs(d.vy) * 0.65; }
            if (Math.hypot(d.vx, d.vy) > 1.25 && elapsed < 340) {
              if (uiFloat() < 0.36) d.disp = uiD6();
              allSettled = false;
            } else if (elapsed >= 340) {
              d.settled = true;
              d.disp = d.val;
            } else {
              allSettled = false;
            }
          }
        }

        for (var a = 0; a < dice.length; a++) {
          for (var b = a + 1; b < dice.length; b++) {
            var dx = dice[b].x - dice[a].x, dy = dice[b].y - dice[a].y;
            var dist = Math.hypot(dx, dy), minD = sz * 1.06;
            if (dist > 0.01 && dist < minD) {
              var push = (minD - dist) * 0.5, nx = dx / dist, ny = dy / dist;
              dice[a].x -= nx * push; dice[a].y -= ny * push;
              dice[b].x += nx * push; dice[b].y += ny * push;
            }
          }
        }

        if (autoSort && elapsed > 370) {
          var sorted = dice.slice().sort(function (u, v) { return v.val - u.val || u.idx - v.idx; });
          var cols = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(sorted.length * 2.1))));
          var gap = sz <= 30 ? 8 : 11;
          sorted.forEach(function (d, k) {
            var col = k % cols, row = Math.floor(k / cols);
            var rowCols = Math.min(cols, sorted.length - row * cols);
            var tx = W * 0.5 - ((rowCols - 1) * (sz + gap)) * 0.5 + col * (sz + gap);
            var ty = 78 + row * (sz + gap + 2);
            d.x += (tx - d.x) * 0.25;
            d.y += (ty - d.y) * 0.25;
            d.a += (0 - d.a) * 0.28;
            d.disp = d.val;
            d.settled = true;
          });
        }

        ctx.fillStyle = '#f0e6d2';
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        var summaryTail = allSettled
          ? ('  ·  6s: ' + sixes + '  ·  1s: ' + ones + (totalCount > 60 ? '  (showing 60 of ' + totalCount + ')' : ''))
          : '  ·  ROLLING…';
        ctx.fillText(titleBase + summaryTail, W / 2, 32);

        dice.forEach(function (d) {
          ctx.save();
          ctx.translate(d.x, d.y);
          ctx.rotate(d.a);
          var isCrit = d.settled && d.disp === 6;
          var isOne = d.settled && d.disp === 1;
          roundRectPath(ctx, -sz / 2, -sz / 2, sz, sz, sz * 0.18);
          ctx.fillStyle = isCrit ? '#f6e29c' : (isOne ? '#e8c0bc' : '#f4efe4');
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = isCrit ? '#b8860b' : (isOne ? '#8b2e26' : '#3a352d');
          ctx.stroke();

          var pips = PIP_LAYOUTS[d.disp] || PIP_LAYOUTS[1];
          ctx.fillStyle = isOne ? '#7d1d16' : '#1b1916';
          pips.forEach(function (pt) {
            ctx.beginPath();
            ctx.arc(pt[0] * sz, pt[1] * sz, sz * 0.085, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();
        });

        ctx.fillStyle = '#cfc3a8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WEB CRYPTO CSPRNG DICE TRAY — CLICK OR PRESS ENTER TO CONTINUE', W / 2, H - 18);

        if ((allSettled && elapsed > 860) || elapsed > 1050) {
          if (!doneRef.current) {
            doneRef.current = true;
            if (typeof props.onFinish === 'function') props.onFinish();
          }
          return;
        }
        animRef.current = global.requestAnimationFrame(step);
      }

      animRef.current = global.requestAnimationFrame(step);
      return function () {
        if (animRef.current) global.cancelAnimationFrame(animRef.current);
      };
    }, [fx]);

    if (!fx) return null;
    return html`<div className="dice-tray-backdrop" onClick=${function () {
      if (!doneRef.current) {
        doneRef.current = true;
        if (typeof props.onFinish === 'function') props.onFinish();
      }
    }}>
      <canvas ref=${canvasRef} className="dice-tray-canvas" />
    </div>`;
  }

  WH.diceTray = {
    getMode: getMode,
    setMode: setMode,
    getAutoSort: getAutoSort,
    setAutoSort: setAutoSort,
    DiceTrayOverlay: DiceTrayOverlay
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
