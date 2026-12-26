/* Learn to draw, inside Sketch. Content comes from data/learn.json.
     Page 1 - lines and shapes: watch it drawn, trace it, then draw it alone. She cannot fail: if hers is
              far off she sees it once more and moves on. A star marks each one she has finished.
     Page 2 - step by step: the small picture gains one piece at a time and she draws the same piece on
              her own page. Never marked. Then she colours it and it goes in the gallery.
   Does not touch Sketch's three levels. */
(function () {
  'use strict';
  var S = window.Sketch;
  var PEN = 3.2;       // width of her pencil line
  var FAR_OFF = 0.13;  // how different her shape may be, as a share of its size, before she is shown it again
  var BIG_MODEL = 0.32; // the picture she follows piece by piece must be easy to see
  var page = 0;

  S.learn = learn;

  function turnTo(n) { page = n; learn(); }
  function learn() {
    S.screen(page ? function () { turnTo(0); } : S.picker);
    var stars = K.load('sketchStars', {});
    var grid = K.el('div', 'sk-grid');
    (page ? S.pictures : S.shapes).forEach(function (item) {
      var lines = page ? piecesOf(item, item.steps.length) : item.lines;
      var b = K.el('button', 'btn sk-card sk-learn', S.svg(paths(lines, page ? 3 : 6)) +
        '<span class="sk-like">' + item.emoji + '</span>' + (stars[item.id] ? '<span class="sk-star">⭐️</span>' : ''));
      b.setAttribute('aria-label', item.name);
      K.tap(b, function () { K.sfx.pop(); if (page) steps(item); else shape(item); });
      grid.appendChild(b);
    });
    S.app.appendChild(grid);
    S.pager(grid, page, 2, 'Draw pictures, step by step!', turnTo);
  }

  function paths(lines, width) {
    return lines.map(function (d) { return '<path d="' + d + '" stroke-width="' + width + '"/>'; }).join('');
  }
  function piecesOf(p, count) {
    return p.steps.slice(0, count).reduce(function (all, s) { return all.concat(s.lines); }, []);
  }
  function star(id) {
    var stars = K.load('sketchStars', {});
    stars[id] = true;
    K.save('sketchStars', stars);
  }
  // Runs fn later, unless she has left this screen by then.
  function later(ms, fn) {
    var mine = S.round();
    setTimeout(function () { if (mine === S.round()) fn(); }, ms);
  }
  // Says the words while the shape is drawn on the big page, then moves on once both have finished.
  function show(view, words, lines, next) {
    var left = 2;
    function ready() { if (--left === 0) later(500, next); }
    K.speak(words, ready);
    play(view.stage, [], lines, 5, ready);
  }
  function wipe(view) {
    view.stage.innerHTML = '';
    view.fitted = null;
  }

  // Draws the lines one after another in the box, like a pencil. old = lines already there.
  function play(box, old, lines, width, done) {
    var run = box.playing = (box.playing || 0) + 1, mine = S.round();
    box.innerHTML = S.svg(paths(old, width) + lines.map(function (d) {
      return '<path class="sk-new" d="' + d + '" stroke-width="' + (width + 1) + '"/>';
    }).join('') + '<circle class="sk-tip" r="' + (width + 1) + '"/>');
    var news = [].slice.call(box.querySelectorAll('.sk-new')), tip = box.querySelector('.sk-tip');
    var total = 0, lens = news.map(function (n) {
      var len = n.getTotalLength();
      n.style.strokeDasharray = len + ' ' + (len + 10);
      n.style.strokeDashoffset = len;
      n.style.visibility = 'hidden'; // a round line end would show as a dot
      total += len;
      return len;
    });
    var ms = Math.max(1300, Math.min(5000, 800 + total * 12)), began = Date.now();
    (function tick() {
      if (run !== box.playing || mine !== S.round()) return;
      var t = Math.min(1, (Date.now() - began) / ms), at = t * total;
      news.forEach(function (n, i) {
        var part = Math.max(0, Math.min(lens[i], at));
        if (part > 0) {
          n.style.visibility = 'visible';
          n.style.strokeDashoffset = lens[i] - part;
          if (part < lens[i] || i === news.length - 1) {
            var pt = n.getPointAtLength(part);
            tip.setAttribute('cx', pt.x);
            tip.setAttribute('cy', pt.y);
          }
        }
        at -= lens[i];
      });
      if (t < 1) { setTimeout(tick, 30); return; }
      tip.style.display = 'none';
      if (done) done();
    })();
  }

  // Her pencil on a clear canvas. enough() is asked before each new line; drew() runs after each one.
  function pencil(view, touch, enough, drew) {
    var pen = S.canvasOn(view), strokes = [], current = null;
    pen.source(function () { return strokes; });
    S.fingers(touch || pen.canvas, {
      begin: function (x, y) {
        if (enough()) return;
        current = { c: S.INK, w: PEN, pts: [pen.point(x, y)] };
        strokes.push(current);
        pen.paint(current);
      },
      move: function (x, y) {
        if (!current) return;
        var at = pen.point(x, y), last = current.pts[current.pts.length - 1];
        current.pts.push(at);
        pen.extend(current, last, at);
      },
      end: function () { if (current) { current = null; drew(); } }
    });
    return { pen: pen, strokes: strokes };
  }

  /* ----- page 1: watch, trace, draw ----- */
  function shape(s) {
    var hear = K.both('Watch! ' + upper(s.say) + ', ' + s.like + '.', s.mr);
    S.screen(learn);
    var view = S.easel(S.svg(paths(s.lines, 5)), null, function () {
      K.speak(hear);
      play(view.model, [], s.lines, 5);
    });
    view.box.classList.add('tall');
    var target = [];
    [].forEach.call(view.model.querySelectorAll('path'), function (n) { target = target.concat(S.dotsAlong(n)); });
    S.fit();
    show(view, hear, s.lines, trace);

    function trace() {
      wipe(view);
      hear = 'Now you trace it! Follow the line with your finger.';
      K.speak(hear);
      S.follow(view, s.lines, function () {
        K.sfx.yes();
        later(900, alone);
      });
    }

    function alone() {
      wipe(view);
      hear = 'Now draw ' + s.say + ' all by yourself! Then tap the green tick.';
      K.speak(hear);
      var over = false;
      var mine = pencil(view, null, function () { return over; }, function () { tick.classList.add('sk-glow'); });
      var tools = S.toolbar([
        ['↩️', 'Undo', function () { if (!over && mine.strokes.pop()) { mine.pen.redraw(); K.sfx.tap(); } }],
        ['✅', 'Done', function () {
          if (over) return;
          if (!mine.strokes.length) {
            K.wobble(view.stage);
            K.speak('Draw ' + s.say + ' first!');
            return;
          }
          over = true;
          star(s.id);
          tools.bar.style.display = 'none';
          if (alike(mine.strokes, target)) done(K.both('You drew ' + s.say + '!', s.mr));
          else again();
        }]
      ]);
      var tick = tools.buttons[1];
      S.fit();
    }

    function again() {
      wipe(view);
      hear = 'Good try! Look, it goes like this.';
      show(view, hear, s.lines, function () { done('Well done! Keep practising!'); });
    }

    function done(words) {
      var mine = S.round();
      K.celebrate(words, function () { if (mine === S.round()) learn(); });
    }
  }
  function upper(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  // Is her drawing roughly this shape? Size, place and direction do not matter; which way up does.
  function alike(strokes, target) {
    var hers = [];
    strokes.forEach(function (s) {
      s.pts.forEach(function (b, i) {
        var a = s.pts[i - 1] || b, dx = b[0] - a[0], dy = b[1] - a[1];
        var n = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dy * dy) / 2));
        for (var j = 1; j <= n; j++) hers.push({ x: a[0] + dx * j / n, y: a[1] + dy * j / n });
      });
    });
    var a = unit(hers), b = unit(target);
    if (a.size < 12) return false;                                  // a dot or a tap
    var ink = (hers.length / a.size) / (target.length / b.size);
    if (ink > 3 || ink < 0.6) return false;                         // scribbled all over, or a piece is missing
    return Math.max(apart(a.dots, b.dots), apart(b.dots, a.dots)) < FAR_OFF;
  }
  function unit(dots) { // moved to the middle and scaled to size 1
    var xs = dots.map(function (d) { return d.x; }), ys = dots.map(function (d) { return d.y; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var size = Math.max(x1 - x0, y1 - y0);
    return { size: size, dots: dots.map(function (d) {
      return { x: (d.x - (x0 + x1) / 2) / (size || 1), y: (d.y - (y0 + y1) / 2) / (size || 1) };
    }) };
  }
  function apart(from, to) { // average distance to the nearest dot of the other drawing
    return from.reduce(function (sum, a) {
      var best = Infinity;
      to.forEach(function (b) { best = Math.min(best, (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); });
      return sum + Math.sqrt(best);
    }, 0) / from.length;
  }

  /* ----- page 2: step by step ----- */
  function steps(p) {
    var now = 0, from = 0, drawing = true, hear = '';
    S.screen(learn);
    var view = S.easel('', K.both("Let's draw " + p.say + '! First, ' + p.steps[0].say + '.', p.mr), function () {
      K.speak(hear);
      if (drawing) showPiece();
    }, BIG_MODEL);
    hear = 'Draw ' + p.steps[0].say + '.';
    var mine = pencil(view, view.stage, function () { return !drawing; }, function () { tick.classList.add('sk-glow'); });
    var tools = S.toolbar([
      ['↩️', 'Undo', function () { // only the piece she is on
        if (mine.strokes.length <= from) return;
        mine.strokes.pop();
        mine.pen.redraw();
        K.sfx.tap();
        if (mine.strokes.length <= from) tick.classList.remove('sk-glow');
      }],
      ['✅', 'Done', next]
    ]);
    var tick = tools.buttons[1];
    S.fit();
    showPiece();

    function showPiece() { play(view.model, piecesOf(p, now), p.steps[now].lines, 4); }

    function next() {
      if (mine.strokes.length <= from) {
        K.wobble(view.stage);
        K.speak('Draw ' + p.steps[now].say + ' first!');
        return;
      }
      from = mine.strokes.length;
      tick.classList.remove('sk-glow');
      now++;
      K.sfx.yes();
      if (now === p.steps.length) { colour(); return; }
      hear = 'Now draw ' + p.steps[now].say + '!';
      K.speak(hear);
      showPiece();
    }

    // Colours go underneath her pencil lines, so the drawing never disappears.
    function colour() {
      drawing = false;
      S.app.removeChild(tools.bar);
      view.model.playing++; // stop the last piece if it is still being drawn
      view.model.innerHTML = S.svg(paths(piecesOf(p, now), 4));
      hear = 'You drew ' + p.say + '! Now colour it in. Tap the green tick when you are done.';
      K.speak(hear);
      S.paintbox(view, { colour: 'red', size: 2, touch: view.stage }, function (paint) {
        var here = S.round();
        star(p.id);
        S.keep(p, { s: S.pack(paint.concat(mine.strokes)) });
        K.celebrate(K.both('What a beautiful ' + p.name.toLowerCase() + '!', p.mr), function () {
          if (here === S.round()) learn();
        });
        return true;
      });
      view.stage.appendChild(mine.pen.canvas); // her lines back on top
    }
  }
})();
