// js/ui/dice-tray.js
// Warhammer 40,000 (11th Edition) — Optional 2D Tabletop Dice Tray (Classic mode is default)
(function (global) {
  'use strict';

  var WH = (global.WH = global.WH || {});
  var React = global.React;
  if (!React || !global.htm) return;
  var html = global.htm.bind(React.createElement);

  // Use v2 key so Classic tumbling dice are the default out-of-the-box (even if older 'tray' was cached)
  var MODE_KEY = 'wh40k_11e_dice_style_v2';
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
    try { return global.localStorage.getItem(MODE_KEY) === 'tray' ? 'tray' : 'classic'; }
    catch (e) { return 'classic'; }
  }

  function setMode(m) {
    var v = m === 'tray' ? 'tray' : 'classic';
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
      var W = Math.max(480, Math.min(920, (global.innerWidth || 1024) - 48));
      var H = Math.max(320, Math.min(520, (global.innerHeight || 768) - 110));
      cvs.width = W;
      cvs.height = H;

      var rawFaces = Array.isArray(props.faces) && props.faces.length
        ? props.faces
        : (Array.isArray(fx.faces) && fx.faces.length ? fx.faces : [uiD6(), uiD6()]);
      var isRolloff = fx.kind === 'rolloff' && rawFaces.length >= 2;
      var totalCount = rawFaces.length;
      var faces = isRolloff ? rawFaces.slice(0, 2) : rawFaces.slice(0, 60);
      var sz = isRolloff ? 68 : (faces.length > 36 ? 28 : (faces.length > 18 ? 35 : (faces.length > 8 ? 44 : 52)));
      var autoSort = !isRolloff && getAutoSort();

      var sixes = rawFaces.filter(function (v) { return v === 6; }).length;
      var ones = rawFaces.filter(function (v) { return v === 1; }).length;
      var who = isRolloff ? 'ROLL-OFF (PLAYER A vs PLAYER B)' : (fx.p === 0 ? 'PLAYER A' : (fx.p === 1 ? 'PLAYER B' : 'ROLLING'));
      var titleBase = isRolloff
        ? (fx.label ? fx.label.toUpperCase() : who)
        : (who + (fx.label ? ' \u2014 ' + fx.label.toUpperCase() : (' \u2014 ' + totalCount + (totalCount === 1 ? ' DIE' : ' DICE'))));

      var dice = faces.map(function (val, i) {
        var fromRight = isRolloff && i === 1;
        return {
          idx: i,
          owner: isRolloff ? i : null,
          val: Math.max(1, Math.min(6, +val || 1)),
          disp: uiD6(),
          x: fromRight ? (W - 65 - uiFloat() * 55) : (55 + uiFloat() * 75),
          y: 70 + (H - 140) * (0.2 + uiFloat() * 0.6),
          vx: (fromRight ? -1 : 1) * (8 + uiFloat() * 10),
          vy: (uiFloat() - 0.5) * 11,
          z: 55 + uiFloat() * 45,
          vz: 2 + uiFloat() * 5,
          flipX: 1,
          a: (uiFloat() - 0.5) * 3.1,
          va: (uiFloat() - 0.5) * 0.52,
          bounces: 0,
          settled: false
        };
      });

      var startTs = performance.now();
      var padX = 28 + sz * 0.6;
      var topPad = 62 + sz * 0.5;
      var botPad = 48 + sz * 0.5;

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
            d.vz -= 1.35;
            d.z += d.vz;
            if (d.z <= 0) {
              d.z = 0;
              if (Math.abs(d.vz) > 2.1 && d.bounces < 4) {
                d.vz = -d.vz * 0.56;
                d.bounces += 1;
                d.disp = uiD6();
                d.va += (uiFloat() - 0.5) * 0.28;
              } else {
                d.vz = 0;
              }
            }
            d.vx *= 0.92; d.vy *= 0.92; d.va *= 0.90;
            d.flipX = d.z > 2 ? (0.62 + 0.38 * Math.abs(Math.cos(elapsed * 0.024 + d.idx))) : 1;

            if (d.x < padX) { d.x = padX; d.vx = Math.abs(d.vx) * 0.65; d.disp = uiD6(); }
            if (d.x > W - padX) { d.x = W - padX; d.vx = -Math.abs(d.vx) * 0.65; d.disp = uiD6(); }
            if (d.y < topPad) { d.y = topPad; d.vy = Math.abs(d.vy) * 0.65; d.disp = uiD6(); }
            if (d.y > H - botPad) { d.y = H - botPad; d.vy = -Math.abs(d.vy) * 0.65; d.disp = uiD6(); }

            if ((Math.hypot(d.vx, d.vy) > 1.15 || d.z > 0.5) && elapsed < 420) {
              if (uiFloat() < 0.42) d.disp = uiD6();
              allSettled = false;
            } else if (elapsed >= 380) {
              d.settled = true;
              d.z = 0;
              d.flipX = 1;
              d.disp = d.val;
            } else {
              allSettled = false;
            }
          }
        }

        for (var a = 0; a < dice.length; a++) {
          for (var b = a + 1; b < dice.length; b++) {
            var dx = dice[b].x - dice[a].x, dy = dice[b].y - dice[a].y;
            var dist = Math.hypot(dx, dy), minD = sz * 1.08;
            if (dist > 0.01 && dist < minD) {
              var push = (minD - dist) * 0.5, nx = dx / dist, ny = dy / dist;
              dice[a].x -= nx * push; dice[a].y -= ny * push;
              dice[b].x += nx * push; dice[b].y += ny * push;
            }
          }
        }

        if (isRolloff && elapsed > 400) {
          dice.forEach(function (d, idx) {
            var tx = idx === 0 ? W * 0.34 : W * 0.66;
            var ty = H * 0.50;
            d.x += (tx - d.x) * 0.22;
            d.y += (ty - d.y) * 0.22;
            d.a += (0 - d.a) * 0.26;
            d.z = 0;
            d.flipX = 1;
            d.disp = d.val;
            d.settled = true;
          });
        } else if (autoSort && elapsed > 410) {
          var sorted = dice.slice().sort(function (u, v) { return v.val - u.val || u.idx - v.idx; });
          var cols = Math.max(4, Math.min(12, Math.ceil(Math.sqrt(sorted.length * 2.1))));
          var gap = sz <= 30 ? 8 : 11;
          sorted.forEach(function (d, k) {
            var col = k % cols, row = Math.floor(k / cols);
            var rowCols = Math.min(cols, sorted.length - row * cols);
            var tx = W * 0.5 - ((rowCols - 1) * (sz + gap)) * 0.5 + col * (sz + gap);
            var ty = 82 + row * (sz + gap + 2);
            d.x += (tx - d.x) * 0.24;
            d.y += (ty - d.y) * 0.24;
            d.a += (0 - d.a) * 0.28;
            d.z = 0;
            d.flipX = 1;
            d.disp = d.val;
            d.settled = true;
          });
        }

        ctx.fillStyle = '#f0e6d2';
        ctx.font = '700 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        if (isRolloff) {
          var aVal = dice[0].val, bVal = dice[1].val;
          var verdict = !allSettled
            ? '  \u00b7  ROLLING\u2026'
            : (aVal > bVal ? ('  \u2014  PLAYER A WINS (' + aVal + ' vs ' + bVal + ')!')
              : bVal > aVal ? ('  \u2014  PLAYER B WINS (' + bVal + ' vs ' + aVal + ')!')
              : ('  \u2014  TIE (' + aVal + ' vs ' + bVal + ') \u00b7 ROLL AGAIN!'));
          ctx.fillText(titleBase + verdict, W / 2, 34);
        } else {
          var summaryTail = allSettled
            ? ('  \u00b7  6s: ' + sixes + '  \u00b7  1s: ' + ones + (totalCount > 60 ? '  (showing 60 of ' + totalCount + ')' : ''))
            : '  \u00b7  ROLLING\u2026';
          ctx.fillText(titleBase + summaryTail, W / 2, 34);
        }

        dice.forEach(function (d) {
          var liftScale = 1 + (d.z || 0) * 0.0045;
          var shadowOff = 3 + (d.z || 0) * 0.28;

          // Drop shadow on felt
          ctx.save();
          ctx.translate(d.x + shadowOff, d.y + shadowOff);
          ctx.rotate(d.a);
          ctx.scale(d.flipX || 1, 1);
          roundRectPath(ctx, -sz / 2, -sz / 2, sz, sz, sz * 0.18);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
          ctx.fill();
          ctx.restore();

          // Die body
          ctx.save();
          ctx.translate(d.x, d.y - (d.z || 0) * 0.35);
          ctx.scale(liftScale, liftScale);
          ctx.rotate(d.a);
          ctx.scale(d.flipX || 1, 1);

          var isP0 = d.owner === 0;
          var isP1 = d.owner === 1;
          var isCrit = !isRolloff && d.settled && d.disp === 6;
          var isOne = !isRolloff && d.settled && d.disp === 1;
          roundRectPath(ctx, -sz / 2, -sz / 2, sz, sz, sz * 0.18);
          ctx.fillStyle = isP0 ? '#2458bd' : isP1 ? '#b8351e' : (isCrit ? '#f6e29c' : (isOne ? '#e8c0bc' : '#f4efe4'));
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = isP0 ? '#93c5fd' : isP1 ? '#fca5a5' : (isCrit ? '#b8860b' : (isOne ? '#8b2e26' : '#3a352d'));
          ctx.stroke();

          var pips = PIP_LAYOUTS[d.disp] || PIP_LAYOUTS[1];
          ctx.fillStyle = (isP0 || isP1) ? '#ffffff' : (isOne ? '#7d1d16' : '#1b1916');
          pips.forEach(function (pt) {
            ctx.beginPath();
            ctx.arc(pt[0] * sz, pt[1] * sz, sz * 0.088, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.restore();

          if (isRolloff && d.settled) {
            ctx.fillStyle = d.owner === 0 ? '#93c5fd' : '#fca5a5';
            ctx.font = '700 14px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText((d.owner === 0 ? 'PLAYER A: ' : 'PLAYER B: ') + d.val, d.x, d.y + sz * 0.78);
          }
        });

        if (isRolloff && allSettled) {
          ctx.fillStyle = '#e7dcc4';
          ctx.font = '800 20px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('VS', W * 0.5, H * 0.51);
        }

        ctx.fillStyle = '#cfc3a8';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CLICK OR PRESS ENTER TO CONTINUE', W / 2, H - 18);

        var closeAt = isRolloff ? 1450 : 880;
        if ((allSettled && elapsed > closeAt) || elapsed > (closeAt + 250)) {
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
