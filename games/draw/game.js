/* Draw: finger painting with colours, brush sizes, stamps and undo.
   Everything drawn is kept as a list of steps, so undo just redraws. */
(function () {
  'use strict';
  var COLORS = ['#e03131', '#f76707', '#fcc419', '#37b24d', '#1c7ed6', '#7048e8', '#e64980', '#212529'];
  var SIZES = [8, 18, 34];
  var DOTS = [1.8, 3.4, 5.6]; // vmin, the dot shown on the size button
  function sizeIcon(i) { return '<span class="dot" style="width:' + DOTS[i] + 'vmin;height:' + DOTS[i] + 'vmin"></span>'; }
  var STAMPS = ['⭐️', '❤️', '🌸', '🐱', '🦋', '🌈', '🐶', '☀️'];

  var app = document.getElementById('app');
  var wrap = K.el('div', 'canvas-wrap');
  var canvas = document.createElement('canvas');
  wrap.appendChild(canvas);
  app.appendChild(wrap);
  var g = canvas.getContext('2d');

  var color = COLORS[4], sizeIdx = 1, stampIdx = 0, mode = 'brush';
  var steps = [], current = null;

  /* ----- toolbar (top) ----- */
  var bar = K.el('div', 'topbar');
  var sizeBtn = K.el('button', 'pill', sizeIcon(sizeIdx));
  var stampBtn = K.el('button', 'pill', STAMPS[stampIdx]);
  var undoBtn = K.el('button', 'pill', '↩️');
  var clearBtn = K.el('button', 'pill', '🗑️');
  [sizeBtn, stampBtn, undoBtn, clearBtn].forEach(function (b) { bar.appendChild(b); });
  document.body.appendChild(bar);

  K.tap(sizeBtn, function () {
    sizeIdx = (sizeIdx + 1) % SIZES.length;
    sizeBtn.innerHTML = sizeIcon(sizeIdx);
    if (mode === 'stamp') setMode('brush');
    K.speak(['Thin', 'Medium', 'Big'][sizeIdx]);
  });
  // First tap picks stamps; more taps change the picture.
  K.tap(stampBtn, function () {
    if (mode === 'stamp') stampIdx = (stampIdx + 1) % STAMPS.length;
    stampBtn.textContent = STAMPS[stampIdx];
    setMode('stamp');
    K.sfx.pop();
  });
  K.tap(undoBtn, function () {
    if (steps.length) { steps.pop(); redraw(); K.sfx.tap(); }
  });
  K.tap(clearBtn, function () {
    if (!steps.length || steps[steps.length - 1].type === 'clear') return;
    steps.push({ type: 'clear' }); // undo can bring the picture back
    redraw();
    K.speak('All clean!');
  });

  /* ----- palette (bottom) ----- */
  var pal = K.el('div', 'palette');
  var swatches = COLORS.map(function (c) {
    var s = K.el('button', 'swatch');
    s.style.background = c;
    K.tap(s, function () { color = c; setMode('brush'); K.sfx.tap(); });
    pal.appendChild(s);
    return { el: s, color: c };
  });
  var eraser = K.el('button', 'swatch', '🧽');
  eraser.style.background = '#fff';
  K.tap(eraser, function () { setMode('eraser'); K.sfx.tap(); });
  pal.appendChild(eraser);
  app.appendChild(pal);

  function setMode(m) {
    mode = m;
    swatches.forEach(function (s) { s.el.classList.toggle('on', m === 'brush' && s.color === color); });
    eraser.classList.toggle('on', m === 'eraser');
    stampBtn.classList.toggle('on', m === 'stamp');
  }
  setMode('brush');

  /* ----- canvas sizing (sharp on Retina, survives rotation) ----- */
  var ratio = 1;
  function fit() {
    ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(wrap.clientWidth * ratio);
    canvas.height = Math.round(wrap.clientHeight * ratio);
    redraw();
  }
  window.addEventListener('resize', fit);

  function redraw() {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    var start = 0;
    for (var i = steps.length - 1; i >= 0; i--) if (steps[i].type === 'clear') { start = i + 1; break; }
    for (var j = start; j < steps.length; j++) paint(steps[j]);
  }

  function paint(st) {
    if (st.type === 'stamp') {
      g.font = st.size + 'px "Apple Color Emoji", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(st.emoji, st.x, st.y);
      return;
    }
    var p = st.points;
    g.strokeStyle = st.color;
    g.fillStyle = st.color;
    g.lineWidth = st.size;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (p.length === 1) {
      g.beginPath();
      g.arc(p[0][0], p[0][1], st.size / 2, 0, Math.PI * 2);
      g.fill();
      return;
    }
    g.beginPath();
    g.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
    g.stroke();
  }

  /* ----- touch drawing ----- */
  function pos(x, y) {
    var r = canvas.getBoundingClientRect();
    return [x - r.left, y - r.top];
  }
  function begin(x, y) {
    var p = pos(x, y);
    if (mode === 'stamp') {
      var st = { type: 'stamp', emoji: STAMPS[stampIdx], x: p[0], y: p[1], size: 70 };
      steps.push(st);
      paint(st);
      K.sfx.pop();
      return;
    }
    current = {
      type: 'stroke',
      color: mode === 'eraser' ? '#ffffff' : color,
      size: mode === 'eraser' ? 40 : SIZES[sizeIdx],
      points: [p]
    };
    steps.push(current);
    paint(current);
  }
  function move(x, y) {
    if (!current) return;
    var p = pos(x, y), pts = current.points, last = pts[pts.length - 1];
    pts.push(p);
    // Draw just the new piece; the full list is only redrawn on undo.
    g.strokeStyle = current.color;
    g.lineWidth = current.size;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(last[0], last[1]);
    g.lineTo(p[0], p[1]);
    g.stroke();
  }
  function end() { current = null; }

  // Follow only the first finger, so a resting palm or second finger doesn't scribble.
  var finger = null;
  canvas.addEventListener('touchstart', function (e) {
    e.preventDefault();
    if (finger !== null) return;
    var t = e.changedTouches[0];
    finger = t.identifier;
    begin(t.clientX, t.clientY);
  }, { passive: false });
  canvas.addEventListener('touchmove', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === finger) move(t.clientX, t.clientY);
    }
  }, { passive: false });
  function lift(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === finger) { finger = null; end(); }
    }
  }
  canvas.addEventListener('touchend', lift);
  canvas.addEventListener('touchcancel', lift);
  var mouseDown = false;
  canvas.addEventListener('mousedown', function (e) { mouseDown = true; begin(e.clientX, e.clientY); });
  window.addEventListener('mousemove', function (e) { if (mouseDown) move(e.clientX, e.clientY); });
  window.addEventListener('mouseup', function () { mouseDown = false; end(); });

  fit();
})();
