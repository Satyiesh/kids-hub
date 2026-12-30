/* Sketch: colour a picture. Pictures come from data/sketch.json.
   Normally: see and copy. A finished picture is the example; she picks a paint, taps a part, it fills.
   Any colour goes on; one that differs from the example gets a hint. The tick finishes it as it is.
   Four levels: the pictures as they are (up to 3 colours), then 4, 5 and 6 different colours in one picture.
   With "Drawing in Sketch" switched on in the grown-ups page, the pencil button and three levels come back:
     Level 1 - colour to match: pick a colour, tap a part. Any colour goes on; a wrong one gets a hint.
     Level 2 - trace: follow the thick faint lines, then the picture fills with colour.
     Level 3 - copy it freehand. She taps the tick when done; never marked.
   Learn to draw (the pencil button) is in learn.js and uses the helpers this file shares as window.Sketch.
   Finished paintings go to a gallery on this iPad (latest 20; cleared from the grown-ups page).
   All shapes and finger strokes use a 100 x 100 square, so they fit any screen size. */
(function () {
  'use strict';
  var FILL = 'sketchFill', COLOURS = [0, 4, 5, 6]; // tap to fill: different colours at levels 1-4 (0 = as drawn, up to 3)
  var EXTRA = ['blue', 'yellow', 'red', 'green', 'pink', 'orange', 'purple', 'brown']; // easy to tell apart
  var ID = 'sketch', MAX = 3, KEEP = 20, PER_PAGE = 10;
  var INK = '#3b2f4a';
  var REACH = 7;        // how far from a line still counts as on it (level 2)
  var NEAT = 5;         // how far the finger may stray and still be neat tracing
  var MAX_POINTS = 3000; // per saved painting, so the iPad's small storage never fills up
  var SIZES = [1.5, 3.2, 6], DOTS = [1.8, 3.4, 5.6]; // brush width; dot on the button in vmin
  var app = document.getElementById('app');
  var pictures = [], palette = [], colours = {}, paints = [];
  var round = 0; // goes up on every new screen, so late timers from an old one are ignored
  var relayout = null;
  var backTo = null; // where this screen's back button goes, if it has one
  var page = 0; // page of pictures; kept, so she comes back to where she was

  // Shared with learn.js, which adds Sketch.learn (the screen) and uses Sketch.pictures.
  var Sketch = window.Sketch = {
    INK: INK, app: app, pictures: [], shapes: [],
    screen: screen, picker: picker, pager: pager, easel: easel, svg: svg,
    follow: follow, dotsAlong: dotsAlong, toolbar: toolbar, paintbox: paintbox,
    canvasOn: canvasOn, fingers: fingers, pack: pack, keep: keep,
    fit: function () { if (relayout) relayout(); },
    round: function () { return round; }
  };

  Promise.all([K.getJSON('data/sketch.json'), K.getJSON('data/quiz/colours.json'), K.getJSON('data/learn.json')]).then(function (r) {
    r[1].items.forEach(function (c) { colours[c.id] = c; });
    palette = r[0].palette;
    paints = r[0].paints;
    pictures = r[0].pictures;
    Sketch.shapes = r[2].shapes;
    Sketch.pictures = r[2].pictures;
    picker();
  }).catch(function () {
    K.notice(app, '📶', 'Please connect to Wi-Fi once to load this game.');
  });
  window.addEventListener('resize', function () { if (relayout) relayout(); });

  /* ----- screens ----- */
  function screen(back) {
    round++;
    relayout = null;
    backTo = back;
    app.innerHTML = '';
    K.setBack(back);
  }

  function picker() {
    screen(null);
    var grid = K.el('div', 'sk-grid');
    var drawing = K.settings().sketchDrawing, need = COLOURS[fillLevel() - 1];
    // Only pictures that can have exactly this level's number of colours.
    var list = drawing ? pictures : pictures.filter(function (p) { return areas(p).length >= need && different(p.parts.map(function (q) { return q.colour; })) <= (need || 3); });
    page = Math.min(page, Math.ceil(list.length / PER_PAGE) - 1);
    list.slice(page * PER_PAGE, (page + 1) * PER_PAGE).forEach(function (p) {
      var b = K.el('button', 'btn sk-card', drawing ? painting(p) : svg(filled(p, goalFor(p, need))));
      b.setAttribute('aria-label', p.name);
      K.tap(b, function () { K.sfx.pop(); start(p); });
      grid.appendChild(b);
    });
    var g = K.el('button', 'btn sk-card sk-open', '🖼️');
    g.setAttribute('aria-label', 'My paintings');
    K.tap(g, function () { K.sfx.pop(); K.speak('Your paintings!'); gallery(); });
    grid.appendChild(g);
    if (drawing) {
      var l = K.el('button', 'btn sk-card sk-open sk-pencil', '✏️');
      l.setAttribute('aria-label', 'Learn to draw');
      K.tap(l, function () { K.sfx.pop(); K.speak('Learn to draw!'); Sketch.learn(); });
      grid.appendChild(l);
    }
    app.appendChild(grid);
    pager(grid, page, Math.ceil(list.length / PER_PAGE), 'More pictures!', function (n) { page = n; picker(); });
  }

  // Same arrows, dots and swipe as the home screen, in the top bar.
  function pager(grid, now, pages, more, go) {
    if (pages < 2) return;
    var bar = K.el('div', 'sk-pages');
    function turn(dir) {
      if (now + dir < 0 || now + dir >= pages) return;
      if (dir > 0) K.save('sketchPagerUses', K.load('sketchPagerUses', 0) + 1);
      K.sfx.pop();
      K.speak(dir > 0 ? more : 'Back!');
      go(now + dir);
    }
    function arrow(dir, icon, name) {
      var b = K.el('button', 'nav-arrow', icon);
      b.setAttribute('aria-label', name);
      // Never two back arrows: a screen with its own back button uses that one.
      b.classList.toggle('off', now + dir < 0 || now + dir >= pages || (dir < 0 && !!backTo));
      // The arrow wiggles until she has found the second page a few times.
      b.classList.toggle('hint', dir > 0 && K.load('sketchPagerUses', 0) < 5);
      K.tap(b, function () { turn(dir); });
      return b;
    }
    var dots = K.el('div', 'dots');
    for (var i = 0; i < pages; i++) dots.appendChild(K.el('span', i === now ? 'on' : ''));
    bar.appendChild(arrow(-1, '⬅️', 'Back'));
    bar.appendChild(dots);
    bar.appendChild(arrow(1, '➡️', 'More pictures'));
    app.appendChild(bar);
    K.swipe(grid, turn);
  }

  function start(p) {
    var lv = Math.min(K.level(ID), MAX);
    screen(picker);
    if (!K.settings().sketchDrawing) tapToFill(p);
    else if (lv === 1) colourIn(p);
    else if (lv === 2) trace(p);
    else copy(p);
  }

  // The painting to copy, plus a big square to work on (side by side in landscape).
  function easel(art, prompt, again, size) {
    var box = K.el('div', 'sk-easel');
    var model = K.el('button', 'btn sk-model', art);
    model.setAttribute('aria-label', 'Hear it again');
    K.tap(model, again || function () { K.speak(prompt); });
    var stage = K.el('div', 'sk-stage');
    box.appendChild(model);
    box.appendChild(stage);
    app.appendChild(box);
    var view = { box: box, model: model, stage: stage, fitted: null };
    relayout = function () {
      var w = box.clientWidth, h = box.clientHeight, small = Math.min(window.innerWidth, window.innerHeight) * (size || 0.22);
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
    keep(p, saved);
    K.celebrate(change > 0 ? 'Level up! You are a superstar!' : K.both(line, p.mr), function () {
      if (mine === round) picker(); // she may already have gone back herself
    });
  }

  function keep(p, saved) {
    var list = K.load('sketchGallery', []);
    saved.p = p.id;
    saved.t = K.today();
    list.push(saved);
    K.save('sketchGallery', list.slice(-KEEP));
  }

  /* ----- drawing a picture as SVG ----- */
  function svg(inner, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 100 100" stroke="' + INK + '" stroke-width="2"' +
      ' stroke-linejoin="round" stroke-linecap="round" fill="none">' + inner + '</svg>';
  }
  function shapes(p, fill) {
    return p.parts.map(function (part, i) {
      return '<path data-i="' + i + '" d="' + part.d + '" fill="' + fill(part, i) + '"/>';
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

  /* ----- tap to fill: copy the example picture ----- */
  // Every separate area fills by itself, so each wheel or wing can have its own colour.
  function areas(p) {
    var out = [];
    p.parts.forEach(function (part) {
      part.d.split(/(?=M)/).forEach(function (d) { out.push({ d: d, name: part.name, colour: part.colour }); });
    });
    return out;
  }
  var RAINBOW = '<defs><linearGradient id="sk-rainbow" x1="0" y1="0" x2="1" y2="1">' +
    ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#b197fc'].map(function (c, i) {
      return '<stop offset="' + i * 20 + '%" stop-color="' + c + '"/>';
    }).join('') + '</linearGradient></defs>';
  function paintOf(id) {
    var c = paints.filter(function (q) { return q.id === id; })[0];
    return !c ? '#fff' : c.color === 'rainbow' ? 'url(#sk-rainbow)' : c.color;
  }
  // chosen = a paint id for each area; areas without one stay white
  function filled(p, chosen) {
    return RAINBOW + shapes({ parts: areas(p), lines: p.lines }, function (a, i) { return paintOf(chosen[i]); });
  }

  function fillLevel() { return Math.min(K.level(FILL), COLOURS.length); }

  function different(list) { return list.filter(function (c, i) { return list.indexOf(c) === i; }).length; }

  // The example's colour for each area: as drawn, then repeats are swapped for new colours until there are enough.
  function goalFor(p, need) {
    var goal = areas(p).map(function (a) { return a.colour; });
    function times(c) { return goal.filter(function (q) { return q === c; }).length; }
    var spare = EXTRA.filter(function (c) { return !times(c); });
    for (var i = goal.length - 1; i >= 0 && different(goal) < need; i--) {
      if (times(goal[i]) < 2) continue;
      goal[i] = spare.shift();
    }
    return goal;
  }

  function tapToFill(p) {
    var list = areas(p), on = [], steps = [], misses = [], over = false, paint = paints[0];
    var need = COLOURS[fillLevel() - 1], goal = goalFor(p, need), wrong = 0;
    var hello = "Look at the picture! Can you colour " + p.say + ' just the same?';
    var example = K.el('button', 'btn sk-model sk-example', svg(filled(p, goal)));
    example.setAttribute('aria-label', 'Hear it again');
    K.tap(example, function () { K.speak(hello); });
    app.appendChild(example);
    var box = K.el('div', 'sk-fill'), stage = K.el('div', 'sk-stage', svg(filled(p, on), 'sk-colour'));
    box.appendChild(stage);
    app.appendChild(box);
    var nodes = stage.querySelectorAll('[data-i]');
    var tools = toolbar([
      ['↩️', 'Undo', function () {
        var last = !over && steps.pop();
        if (!last) return;
        set(last.i, last.was);
        K.sfx.tap();
      }],
      ['✅', 'Done', function () {
        if (over) return;
        if (!on.some(function (c) { return c; })) {
          K.wobble(stage);
          K.speak('Tap the picture to colour it!');
          return;
        }
        end('What a beautiful ' + p.name.toLowerCase() + '!'); // her own way: does not count for the level
      }]
    ]).buttons;

    var bar = K.el('div', 'sk-paints');
    var swatches = paints.map(function (c) {
      var s = K.el('button', 'swatch' + (c.color === 'rainbow' ? ' sk-rainbow' : ''));
      if (c.color !== 'rainbow') s.style.background = c.color;
      s.setAttribute('aria-label', c.name);
      K.tap(s, function () {
        paint = c;
        show();
        K.sfx.tap();
        K.speak(K.both(c.name + '!', colours[c.id] && colours[c.id].mr));
      });
      bar.appendChild(s);
      return s;
    });
    app.appendChild(bar);
    function show() { swatches.forEach(function (s, i) { s.classList.toggle('on', paints[i] === paint); }); }
    show();

    relayout = function () {
      var side = Math.floor(Math.min(box.clientWidth, box.clientHeight));
      stage.style.width = stage.style.height = side + 'px';
    };
    relayout();
    K.speak((need ? need + ' colours! ' : '') + hello);

    function end(line) {
      over = true;
      var mine = round;
      keep(p, { c: list.map(function (a, i) { return on[i] || ''; }) });
      K.celebrate(K.both(line, p.mr), function () {
        if (mine === round) picker(); // she may already have gone back herself
      });
    }
    function glow(id) { swatches.forEach(function (s, i) { s.classList.toggle('sk-glow', paints[i].id === id); }); }

    function set(i, id) {
      on[i] = id;
      nodes[i].setAttribute('fill', paintOf(id));
    }

    tapParts(stage, function (i) {
      if (over || on[i] === paint.id) return;
      steps.push({ i: i, was: on[i] });
      set(i, paint.id);
      var a = list[i], want = colours[goal[i]];
      if (paint.id !== goal[i]) {
        wrong++;
        misses[i] = (misses[i] || 0) + 1;
        if (misses[i] >= 2) glow(goal[i]); // still hunting: show her which paint
        wiggle(example.querySelector('[data-i="' + i + '"]'));
        K.sfx.soft();
        K.speak(K.both('Look at the picture! Can you find ' + want.name.toLowerCase() + '?', want.mr));
        return;
      }
      if (misses[i] >= 2) glow(null);
      misses[i] = 0;
      K.sfx.pop();
      if (goal.every(function (c, n) { return on[n] === c; })) {
        end(K.record(FILL, wrong <= 2, COLOURS.length) > 0 ? 'Level up! More colours!' : 'You did it! Just the same!');
      }
      else K.speak(paint.name + ' ' + a.name + '!');
    });
  }

  /* ----- level 1: colour to match ----- */
  function colourIn(p) {
    var view = easel(painting(p), "Let's paint " + p.say + '! Pick a colour, then tap the picture.');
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

    tapParts(view.stage, fill);
  }

  // Calls tapped(i) for the part she touched.
  // Small fingers slide and miss: use where the finger landed, or the nearest part to it.
  function tapParts(stage, tapped) {
    function partAt(x, y) {
      var near = stage.clientWidth * 0.04;
      var spots = [[0, 0], [near, 0], [-near, 0], [0, near], [0, -near], [near, near], [-near, near], [near, -near], [-near, -near]];
      for (var n = 0; n < spots.length; n++) {
        var hit = document.elementFromPoint(x + spots[n][0], y + spots[n][1]);
        var i = hit && stage.contains(hit) ? hit.getAttribute('data-i') : null;
        if (i !== null) return parseInt(i, 10);
      }
      return -1;
    }
    var landed = -1;
    fingers(stage, {
      begin: function (x, y) { landed = partAt(x, y); },
      move: function () {},
      end: function () { if (landed >= 0) tapped(landed); landed = -1; }
    });
  }

  function wiggle(node) {
    node.classList.remove('sk-wiggle');
    node.getBoundingClientRect(); // restart the animation
    node.classList.add('sk-wiggle');
  }

  /* ----- level 2: trace ----- */
  function trace(p) {
    var view = easel(painting(p), 'Trace ' + p.say + '! Follow the lines with your finger.');
    view.box.classList.add('tall');
    view.stage.innerHTML =
      svg(p.parts.map(function (q) { return '<path d="' + q.d + '" fill="' + painted(q) + '" stroke="none"/>'; }).join(''), 'sk-reveal');
    var lines = p.parts.filter(function (q) { return q.trace !== false; }).map(function (q) { return q.d; });
    follow(view, lines, function (strokes, good) {
      view.stage.classList.add('done');
      finish(p, { s: pack(strokes), f: 1 }, good, 'You traced ' + p.say + '!');
    });
  }

  // Thick faint lines to trace. done(strokes, good) runs once most of every line is covered;
  // good = mostly on the lines. Wild scribbling still finishes, but is not good.
  function follow(view, lines, done) {
    view.stage.insertAdjacentHTML('beforeend',
      svg(lines.map(function (d) { return '<path class="guide" d="' + d + '"/>'; }).join('') + '<circle class="sk-here" r="3.5"/>'));
    var pen = canvasOn(view);
    var strokes = [], current = null, over = false, drawn = 0, neat = 0;
    // Tracing means passing close to the dots along each line.
    var tracks = [].map.call(view.stage.querySelectorAll('.guide'), dotsAlong);
    var here = view.stage.querySelector('.sk-here');
    pen.source(function () { return strokes; });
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
        if (over) return;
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
        over = true;
        here.style.display = 'none';
        done(strokes, neat >= drawn * 0.75);
      }
    });
  }

  // A dot every 2 units along a drawn SVG path.
  function dotsAlong(path) {
    var len = path.getTotalLength(), dots = [];
    for (var at = 0; at < len; at += 2) {
      var pt = path.getPointAtLength(at);
      dots.push({ x: pt.x, y: pt.y, hit: false });
    }
    return dots;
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
    var view = easel(painting(p), 'Can you draw ' + p.say + '? Tap the green tick when you are done.');
    paintbox(view, { colour: 'black', size: 1 }, function (strokes) {
      if (!strokes.some(function (s) { return s.c !== '#ffffff'; })) {
        K.wobble(view.stage);
        K.speak('Draw ' + p.say + ' first!');
        return false;
      }
      finish(p, { s: pack(strokes) }, true, 'What a beautiful ' + p.name.toLowerCase() + '!');
      return true;
    });
  }

  // Row of buttons at the top: [[icon, label, what it does], ...]
  function toolbar(list) {
    var bar = K.el('div', 'sk-tools');
    var buttons = list.map(function (t) {
      var b = K.el('button', 'pill' + (t[0] === '✅' ? ' sk-ok' : ''), t[0]);
      b.setAttribute('aria-label', t[1]);
      K.tap(b, t[2]);
      bar.appendChild(b);
      return b;
    });
    app.appendChild(bar);
    return { bar: bar, buttons: buttons };
  }

  // Colours, brush size, rubber, undo and a tick. done(strokes) returns true when the painting is finished.
  // first = { colour, size, touch: what she paints on, if something lies on top of the canvas }
  function paintbox(view, first, done) {
    var pen = canvasOn(view);
    var strokes = [], current = null, over = false, size = first.size, colour = first.colour, rubber = false;
    var tools = toolbar([
      ['', 'Brush size', function () {
        size = (size + 1) % SIZES.length;
        show();
        K.speak(['Thin', 'Medium', 'Big'][size]);
      }],
      ['🧽', 'Rub out', function () { rubber = !rubber; show(); K.sfx.tap(); }],
      ['↩️', 'Undo', function () { if (!over && strokes.pop()) { pen.redraw(); K.sfx.tap(); } }],
      ['✅', 'Done', function () { if (!over) over = done(strokes); }]
    ]).buttons;
    var pal = makePalette(function (id) { colour = id; rubber = false; show(); K.sfx.tap(); });

    function show() {
      tools[0].innerHTML = '<span class="dot" style="width:' + DOTS[size] + 'vmin;height:' + DOTS[size] + 'vmin"></span>';
      tools[1].classList.toggle('on', rubber);
      pal.select(rubber ? null : colour);
    }
    show();
    pen.source(function () { return strokes; });
    relayout();

    fingers(first.touch || pen.canvas, {
      begin: function (x, y) {
        if (over) return;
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
    var before = view.fitted; // there can be more than one canvas on the easel
    view.stage.appendChild(canvas);
    view.fitted = function (side) {
      if (before) before(side);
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
      var p = pictures.concat(Sketch.pictures).filter(function (q) { return q.id === item.p; })[0];
      if (!p) return; // picture no longer in the game
      var art = item.c ? svg(filled(p, item.c)) : !item.s ? painting(p) : svg((item.f ? p.parts.map(function (q) {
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
