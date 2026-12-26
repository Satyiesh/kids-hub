/* Sketch: recreate a finished painting. Pictures come from data/sketch.json.
     Level 1 - colour to match: pick a colour, tap a part. Any colour goes on; a wrong one gets a hint.
     Level 2 - trace: follow the thick faint lines, then the picture fills with colour.
     Level 3 - copy it freehand. She taps the tick when done; never marked.
   Finished paintings go to a gallery on this iPad (latest 20; cleared from the grown-ups page).
   All shapes and finger strokes use a 100 x 100 square, so they fit any screen size. */
(function () {
  'use strict';
  var ID = 'sketch', MAX = 3, KEEP = 20, PER_PAGE = 10;
  var INK = '#3b2f4a';
  var REACH = 7;        // how far from a line still counts as on it (level 2)
  var NEAT = 5;         // how far the finger may stray and still be neat tracing
  var MAX_POINTS = 3000; // per saved painting, so the iPad's small storage never fills up
  var SIZES = [1.5, 3.2, 6], DOTS = [1.8, 3.4, 5.6]; // brush width; dot on the button in vmin
  var app = document.getElementById('app');
  var pictures = [], palette = [], colours = {};
  var round = 0; // goes up on every new screen, so late timers from an old one are ignored
  var relayout = null;
  var page = 0; // page of pictures; kept, so she comes back to where she was

  Promise.all([K.getJSON('data/sketch.json'), K.getJSON('data/quiz/colours.json')]).then(function (r) {
    r[1].items.forEach(function (c) { colours[c.id] = c; });
    palette = r[0].palette;
    pictures = r[0].pictures;
    picker();
  }).catch(function () {
    K.notice(app, '📶', 'Please connect to Wi-Fi once to load this game.');
  });
  window.addEventListener('resize', function () { if (relayout) relayout(); });

  /* ----- screens ----- */
  function screen(back) {
    round++;
    relayout = null;
    app.innerHTML = '';
    K.setBack(back);
  }

  function picker() {
    screen(null);
    var grid = K.el('div', 'sk-grid');
    pictures.slice(page * PER_PAGE, (page + 1) * PER_PAGE).forEach(function (p) {
      var b = K.el('button', 'btn sk-card', painting(p));
      b.setAttribute('aria-label', p.name);
      K.tap(b, function () { K.sfx.pop(); start(p); });
      grid.appendChild(b);
    });
    var g = K.el('button', 'btn sk-card sk-open', '🖼️');
    g.setAttribute('aria-label', 'My paintings');
    K.tap(g, function () { K.sfx.pop(); K.speak('Your paintings!'); gallery(); });
    grid.appendChild(g);
    app.appendChild(grid);
    var pages = Math.ceil(pictures.length / PER_PAGE);
    if (pages > 1) pager(grid, pages);
  }

  // Same arrows, dots and swipe as the home screen, in the top bar.
  function pager(grid, pages) {
    var bar = K.el('div', 'sk-pages');
    function turn(dir) {
      if (page + dir < 0 || page + dir >= pages) return;
      page += dir;
      if (dir > 0) K.save('sketchPagerUses', K.load('sketchPagerUses', 0) + 1);
      K.sfx.pop();
      K.speak(dir > 0 ? 'More pictures!' : 'Back!');
      picker();
    }
    function arrow(dir, icon, name) {
      var b = K.el('button', 'nav-arrow', icon);
      b.setAttribute('aria-label', name);
      b.classList.toggle('off', page + dir < 0 || page + dir >= pages);
      // The arrow wiggles until she has found the second page a few times.
      b.classList.toggle('hint', dir > 0 && K.load('sketchPagerUses', 0) < 5);
      K.tap(b, function () { turn(dir); });
      return b;
    }
    var dots = K.el('div', 'dots');
    for (var i = 0; i < pages; i++) dots.appendChild(K.el('span', i === page ? 'on' : ''));
    bar.appendChild(arrow(-1, '⬅️', 'Back'));
    bar.appendChild(dots);
    bar.appendChild(arrow(1, '➡️', 'More pictures'));
    app.appendChild(bar);
    K.swipe(grid, turn);
  }

  function start(p) {
    var lv = Math.min(K.level(ID), MAX);
    screen(picker);
    if (lv === 1) colourIn(p);
    else if (lv === 2) trace(p);
    else copy(p);
  }

  // The painting to copy, plus a big square to work on (side by side in landscape).
  function easel(p, prompt) {
    var box = K.el('div', 'sk-easel');
    var model = K.el('button', 'btn sk-model', painting(p));
    model.setAttribute('aria-label', 'Hear it again');
    K.tap(model, function () { K.speak(prompt); });
    var stage = K.el('div', 'sk-stage');
    box.appendChild(model);
    box.appendChild(stage);
    app.appendChild(box);
    var view = { box: box, model: model, stage: stage, fitted: null };
    relayout = function () {
      var w = box.clientWidth, h = box.clientHeight, small = Math.min(window.innerWidth, window.innerHeight) * 0.22;
      var wide = w > h;
      var side = Math.floor(wide ? Math.min(h, w - small * 1.2) : Math.min(w, h - small * 1.12));
      box.classList.toggle('wide', wide);
      model.style.width = model.style.height = Math.floor(small) + 'px';
      stage.style.width = stage.style.height = side + 'px';
      if (view.fitted) view.fitted(side);
    };
    K.speak(prompt);
    return view;
  }

  function finish(p, saved, ok, line) {
    var mine = round, change = K.record(ID, ok, MAX);
    var list = K.load('sketchGallery', []);
    saved.p = p.id;
    saved.t = K.today();
    list.push(saved);
    K.save('sketchGallery', list.slice(-KEEP));
    K.celebrate(change > 0 ? 'Level up! You are a superstar!' : K.both(line, p.mr), function () {
      if (mine === round) picker(); // she may already have gone back herself
    });
  }

  /* ----- drawing a picture as SVG ----- */
  function svg(inner, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 100 100" stroke="' + INK + '" stroke-width="2"' +
      ' stroke-linejoin="round" stroke-linecap="round" fill="none">' + inner + '</svg>';
  }
  function shapes(p, fill) {
    return p.parts.map(function (part, i) {
      return '<path data-i="' + i + '" d="' + part.d + '" fill="' + fill(part) + '"/>';
    }).join('') + p.lines.map(function (d) { return '<path class="line" d="' + d + '"/>'; }).join('');
  }
  function painted(part) { return colours[part.colour].color; }
  function painting(p) { return svg(shapes(p, painted)); }

  function makePalette(onPick) {
    var bar = K.el('div', 'palette'), buttons = {};
    palette.forEach(function (id) {
      var s = K.el('button', 'swatch');
      s.style.background = colours[id].color;
      s.setAttribute('aria-label', colours[id].name);
      K.tap(s, function () { onPick(id); });
      bar.appendChild(s);
      buttons[id] = s;
    });
    app.appendChild(bar);
    return {
      bar: bar,
      select: function (id) { palette.forEach(function (c) { buttons[c].classList.toggle('on', c === id); }); },
      glow: function (id) { palette.forEach(function (c) { buttons[c].classList.toggle('sk-glow', c === id); }); }
    };
  }

  /* ----- level 1: colour to match ----- */
  function colourIn(p) {
    var view = easel(p, "Let's paint " + p.say + '! Pick a colour, then tap the picture.');
    view.stage.innerHTML = svg(shapes(p, function () { return '#fff'; }), 'sk-colour');
    var parts = view.stage.querySelectorAll('[data-i]');
    var chosen = null, on = [], misses = [], wrong = 0, done = false;
    var pal = makePalette(function (id) {
      chosen = id;
      pal.select(id);
      K.sfx.tap();
      K.speak(K.both(colours[id].name, colours[id].mr));
    });
    relayout();

    function fill(i) {
      if (done) return;
      if (!chosen) {
        K.wobble(pal.bar);
        K.speak('Pick a colour first!');
        return;
      }
      var part = p.parts[i], want = colours[part.colour], got = colours[chosen];
      parts[i].setAttribute('fill', got.color);
      on[i] = chosen;
      if (chosen !== part.colour) {
        wrong++;
        misses[i] = (misses[i] || 0) + 1;
        if (misses[i] >= 2) pal.glow(part.colour);
        wiggle(view.model.querySelector('[data-i="' + i + '"]'));
        K.sfx.soft();
        K.speak(K.both(got.name + ' ' + part.name + '! Can you make ' + (part.many ? 'them ' : 'it ') +
          want.name.toLowerCase() + '?', want.mr));
        return;
      }
      if (misses[i] >= 2) pal.glow(null);
      misses[i] = 0;
      K.sfx.pop();
      done = p.parts.every(function (q, n) { return on[n] === q.colour; });
      if (done) finish(p, {}, wrong <= 1, 'You painted ' + p.say + '!');
      else K.speak(got.name + ' ' + part.name + '!');
    }

    // Small fingers slide and miss: use where the finger landed, or the nearest part to it.
    function partAt(x, y) {
      var near = view.stage.clientWidth * 0.04;
      var spots = [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near], [near, near], [-near, near], [near, -near], [-near, -near]];
      for (var n = 0; n < spots.length; n++) {
        var hit = document.elementFromPoint(x + spots[n][0], y + spots[n][1]);
        var i = hit && view.stage.contains(hit) ? hit.getAttribute('data-i') : null;
        if (i !== null) return parseInt(i, 10);
      }
      return -1;
    }
    var landed = -1;
    fingers(view.stage, {
      begin: function (x, y) { landed = partAt(x, y); },
      move: function () {},
      end: function () { if (landed >= 0) fill(landed); landed = -1; }
    });
  }

  function wiggle(node) {
    node.classList.remove('sk-wiggle');
    node.getBoundingClientRect(); // restart the animation
    node.classList.add('sk-wiggle');
  }

  /* ----- level 2: trace ----- */
  function trace(p) {
    var view = easel(p, 'Trace ' + p.say + '! Follow the lines with your finger.');
    view.box.classList.add('tall');
    var lines = p.parts.filter(function (q) { return q.trace !== false; });
    view.stage.innerHTML =
      svg(p.parts.map(function (q) { return '<path d="' + q.d + '" fill="' + painted(q) + '" stroke="none"/>'; }).join(''), 'sk-reveal') +
      svg(lines.map(function (q) { return '<path class="guide" d="' + q.d + '"/>'; }).join('') +
        '<circle class="sk-here" r="3.5"/>');
    var pen = canvasOn(view);
    var strokes = [], current = null, done = false, drawn = 0, neat = 0;

    // Dots every 2 units along each line; tracing means passing close to them.
    var tracks = [].map.call(view.stage.querySelectorAll('.guide'), function (path) {
      var len = path.getTotalLength(), dots = [];
      for (var at = 0; at < len; at += 2) {
        var pt = path.getPointAtLength(at);
        dots.push({ x: pt.x, y: pt.y, hit: false });
      }
      return dots;
    });
    var here = view.stage.querySelector('.sk-here');
    showNext();
    relayout();

    // A pulsing dot shows where there is still line to trace.
    function showNext() {
      for (var i = 0; i < tracks.length; i++) {
        if (share(tracks[i]) >= 0.85) continue;
        for (var j = 0; j < tracks[i].length; j++) {
          if (!tracks[i][j].hit) {
            here.setAttribute('cx', tracks[i][j].x);
            here.setAttribute('cy', tracks[i][j].y);
            return true;
          }
        }
      }
      return false;
    }
    function share(dots) { return dots.filter(function (d) { return d.hit; }).length / dots.length; }

    function pass(a, b) {
      var on = false, len = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2));
      tracks.forEach(function (dots) {
        dots.forEach(function (d) {
          if (gap(d, a, b) <= REACH) d.hit = true;
          if (gap(d, b, b) <= NEAT) on = true;
        });
      });
      drawn += len;
      if (on) neat += len;
    }

    fingers(pen.canvas, {
      begin: function (x, y) {
        if (done) return;
        var at = pen.point(x, y);
        current = { c: INK, w: 3, pts: [at] };
        strokes.push(current);
        pen.paint(current);
        pass(at, at);
      },
      move: function (x, y) {
        if (!current) return;
        var at = pen.point(x, y), last = current.pts[current.pts.length - 1];
        current.pts.push(at);
        pen.extend(current, last, at);
        pass(last, at);
      },
      end: function () {
        if (!current) return;
        current = null;
        if (showNext()) { K.sfx.tap(); return; }
        done = true;
        here.style.display = 'none';
        view.stage.classList.add('done');
        // Mostly on the lines = good; wild scribbling still finishes but does not move her up.
        finish(p, { s: pack(strokes) , f: 1 }, neat >= drawn * 0.75, 'You traced ' + p.say + '!');
      }
    });
    pen.source(function () { return strokes; });
  }

  // Shortest distance from dot d to the finger's path a -> b.
  function gap(d, a, b) {
    var vx = b[0] - a[0], vy = b[1] - a[1], len = vx * vx + vy * vy;
    var t = len ? Math.max(0, Math.min(1, ((d.x - a[0]) * vx + (d.y - a[1]) * vy) / len)) : 0;
    var dx = d.x - a[0] - t * vx, dy = d.y - a[1] - t * vy;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /* ----- level 3: copy freehand ----- */
  function copy(p) {
    var view = easel(p, 'Can you draw ' + p.say + '? Tap the green tick when you are done.');
    var pen = canvasOn(view);
    var strokes = [], current = null, done = false, size = 1, colour = 'black', rubber = false;

    var bar = K.el('div', 'sk-tools');
    var sizeBtn = K.el('button', 'pill'), rubBtn = K.el('button', 'pill', '🧽');
    var undoBtn = K.el('button', 'pill', '↩️'), okBtn = K.el('button', 'pill sk-ok', '✅');
    sizeBtn.setAttribute('aria-label', 'Brush size');
    rubBtn.setAttribute('aria-label', 'Rub out');
    undoBtn.setAttribute('aria-label', 'Undo');
    okBtn.setAttribute('aria-label', 'Done');
    [sizeBtn, rubBtn, undoBtn, okBtn].forEach(function (b) { bar.appendChild(b); });
    app.appendChild(bar);
    var pal = makePalette(function (id) { colour = id; rubber = false; show(); K.sfx.tap(); });

    function show() {
      sizeBtn.innerHTML = '<span class="dot" style="width:' + DOTS[size] + 'vmin;height:' + DOTS[size] + 'vmin"></span>';
      rubBtn.classList.toggle('on', rubber);
      pal.select(rubber ? null : colour);
    }
    show();
    relayout();
    pen.source(function () { return strokes; });

    K.tap(sizeBtn, function () {
      size = (size + 1) % SIZES.length;
      show();
      K.speak(['Thin', 'Medium', 'Big'][size]);
    });
    K.tap(rubBtn, function () { rubber = !rubber; show(); K.sfx.tap(); });
    K.tap(undoBtn, function () { if (!done && strokes.pop()) { pen.redraw(); K.sfx.tap(); } });
    K.tap(okBtn, function () {
      if (done) return;
      if (!strokes.some(function (s) { return s.c !== '#ffffff'; })) {
        K.wobble(view.stage);
        K.speak('Draw ' + p.say + ' first!');
        return;
      }
      done = true;
      finish(p, { s: pack(strokes) }, true, 'What a beautiful ' + p.name.toLowerCase() + '!');
    });

    fingers(pen.canvas, {
      begin: function (x, y) {
        if (done) return;
        current = { c: rubber ? '#ffffff' : colours[colour].color, w: rubber ? 9 : SIZES[size], pts: [pen.point(x, y)] };
        strokes.push(current);
        pen.paint(current);
      },
      move: function (x, y) {
        if (!current) return;
        var at = pen.point(x, y), last = current.pts[current.pts.length - 1];
        current.pts.push(at);
        pen.extend(current, last, at);
      },
      end: function () { current = null; }
    });
  }

  /* ----- canvas and fingers ----- */
  function canvasOn(view) {
    var canvas = document.createElement('canvas'), g = canvas.getContext('2d');
    var scale = 1, strokes = function () { return []; };
    view.stage.appendChild(canvas);
    view.fitted = function (side) {
      canvas.width = canvas.height = Math.round(side * (window.devicePixelRatio || 1));
      scale = canvas.width / 100;
      redraw();
    };
    function redraw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(scale, 0, 0, scale, 0, 0);
      strokes().forEach(paint);
    }
    function style(s) {
      g.strokeStyle = g.fillStyle = s.c;
      g.lineWidth = s.w;
      g.lineCap = g.lineJoin = 'round';
    }
    function paint(s) {
      style(s);
      g.beginPath();
      if (s.pts.length === 1) {
        g.arc(s.pts[0][0], s.pts[0][1], s.w / 2, 0, Math.PI * 2);
        g.fill();
        return;
      }
      s.pts.forEach(function (pt, i) { if (i) g.lineTo(pt[0], pt[1]); else g.moveTo(pt[0], pt[1]); });
      g.stroke();
    }
    return {
      canvas: canvas,
      redraw: redraw,
      paint: paint,
      source: function (fn) { strokes = fn; },
      extend: function (s, a, b) { // just the new piece
        style(s);
        g.beginPath();
        g.moveTo(a[0], a[1]);
        g.lineTo(b[0], b[1]);
        g.stroke();
      },
      point: function (x, y) {
        var r = canvas.getBoundingClientRect();
        return [(x - r.left) * 100 / r.width, (y - r.top) * 100 / r.height];
      }
    };
  }

  // Follows the first finger only, so a resting palm does not draw. Mouse works too.
  function fingers(node, on) {
    var finger = null, mouse = false;
    function each(e, fn) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === finger) fn(e.changedTouches[i]);
      }
    }
    node.addEventListener('touchstart', function (e) {
      e.preventDefault();
      if (finger !== null) return;
      var t = e.changedTouches[0];
      finger = t.identifier;
      on.begin(t.clientX, t.clientY);
    }, { passive: false });
    node.addEventListener('touchmove', function (e) {
      e.preventDefault();
      each(e, function (t) { on.move(t.clientX, t.clientY); });
    }, { passive: false });
    node.addEventListener('touchend', function (e) { each(e, function () { finger = null; on.end(); }); });
    node.addEventListener('touchcancel', function (e) { each(e, function () { finger = null; on.end(); }); });
    node.addEventListener('mousedown', function (e) { mouse = true; on.begin(e.clientX, e.clientY); });
    node.addEventListener('mousemove', function (e) { if (mouse) on.move(e.clientX, e.clientY); });
    ['mouseup', 'mouseleave'].forEach(function (t) {
      node.addEventListener(t, function () { if (mouse) { mouse = false; on.end(); } });
    });
  }

  /* ----- saving strokes: [colour, width, x, y, x, y, ...] with x and y in tenths ----- */
  function pack(strokes) {
    var out, step = 0.6;
    do {
      out = strokes.map(function (s) { return thin(s, step); });
      step *= 1.6;
    } while (count(out) > MAX_POINTS && step < 12);
    while (count(out) > MAX_POINTS) out.shift(); // endless scribbles: the oldest are buried anyway
    return out;
  }
  function count(list) { return list.reduce(function (n, s) { return n + (s.length - 2) / 2; }, 0); }
  function thin(s, step) {
    var out = [s.c, s.w], last = null;
    s.pts.forEach(function (pt, i) {
      var far = !last || Math.abs(pt[0] - last[0]) + Math.abs(pt[1] - last[1]) >= step;
      if (!far && i < s.pts.length - 1) return;
      out.push(Math.round(pt[0] * 10), Math.round(pt[1] * 10));
      last = pt;
    });
    return out;
  }
  function unpack(list) {
    return list.map(function (s) {
      var d = '';
      for (var i = 2; i < s.length; i += 2) d += (i === 2 ? 'M' : 'L') + s[i] / 10 + ' ' + s[i + 1] / 10;
      if (s.length === 4) d += 'l0 .01'; // a single dot
      return '<path d="' + d + '" stroke="' + s[0] + '" stroke-width="' + s[1] + '"/>';
    }).join('');
  }

  /* ----- gallery ----- */
  function gallery() {
    screen(picker);
    var list = K.load('sketchGallery', []).slice().reverse(); // newest first
    var grid = K.el('div', 'sk-grid sk-gallery');
    list.forEach(function (item) {
      var p = pictures.filter(function (q) { return q.id === item.p; })[0];
      if (!p) return; // picture no longer in the game
      var art = !item.s ? painting(p) : svg((item.f ? p.parts.map(function (q) {
        return '<path d="' + q.d + '" fill="' + painted(q) + '" stroke="none"/>';
      }).join('') : '') + unpack(item.s));
      var b = K.el('button', 'btn sk-card', art);
      b.setAttribute('aria-label', p.name);
      K.tap(b, function () {
        K.sfx.pop();
        K.speak(K.both('Your ' + p.name.toLowerCase() + '!', p.mr));
        var big = K.el('div', 'card-overlay', '<div class="sk-frame">' + art + '</div>');
        K.tap(big, function () { K.sfx.tap(); big.parentNode.removeChild(big); });
        app.appendChild(big);
      });
      grid.appendChild(b);
    });
    if (!grid.children.length) {
      K.notice(app, '🖼️', 'No paintings yet.', 'No paintings yet. Go back and paint one!');
      return;
    }
    app.appendChild(grid);
  }
})();
