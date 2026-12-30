/* Picture Quiz: one engine for Colours, Shapes, Animals, Fruits & Veggies, Vehicles, Faces, My Body.
   The category comes from the address (?c=animals) and its data from data/quiz/<c>.json.
   Look: tap a picture to hear it.  Play:
     Level 1 - "Find the cow!", starter items only, 2 choices
     Level 2 - all items, 3 choices, look-alikes (same group) as wrong answers
     Level 3 - clues ("Who says moo?"), 4 choices, wrong answers from other kinds */
(function () {
  'use strict';
  var MAX = 3;
  var match = /[?&]c=([a-z]+)/.exec(location.search);
  var CAT = match ? match[1] : 'animals';
  var app = document.getElementById('app');
  var data = null, items = [], asked = 0;

  K.getJSON('data/quiz/' + CAT + '.json').then(function (d) {
    data = d;
    items = d.items || [];
    menu();
  }).catch(function () {
    K.notice(app, '📶', 'Please connect to Wi-Fi once to load this game.');
  });

  /* ----- menu ----- */
  function menu() {
    K.setBack(null);
    app.innerHTML = '';
    var wrap = K.el('div', 'menu');
    var look = K.el('button', 'btn bigchoice', '<span class="em">👀</span><span class="lbl">Look</span>');
    var play = K.el('button', 'btn bigchoice', '<span class="em">🎯</span><span class="lbl">Play</span>');
    look.style.background = '#a5d8ff';
    play.style.background = '#ffd8a8';
    K.tap(look, function () { K.sfx.tap(); K.speak('Tap a picture!'); explore(); });
    K.tap(play, function () { K.sfx.tap(); asked = 0; question(); });
    wrap.appendChild(look);
    wrap.appendChild(play);
    app.appendChild(wrap);
  }

  /* ----- Look ----- */
  function explore() {
    K.setBack(menu);
    app.innerHTML = '';
    var grid = K.el('div', 'letters');
    var colours = K.shuffle(K.SHAPE_COLORS);
    items.forEach(function (item, i) {
      var b = K.el('button', 'btn letter picbtn');
      b.style.background = (item.color || item.shape) ? '#fff' : K.COLORS[i % K.COLORS.length];
      b.appendChild(K.picture(item, colours[i % colours.length]));
      K.tap(b, function () { card(item); });
      grid.appendChild(b);
    });
    app.appendChild(grid);
  }

  function card(item) {
    var ov = K.el('div', 'card-overlay');
    var c = K.el('div', 'card');
    c.appendChild(K.picture(item));
    var word = K.el('div', 'word');
    word.textContent = item.name;
    c.appendChild(word);
    if (K.marathiOn() && item.mr) {
      var mr = K.el('div', 'mr');
      mr.textContent = item.mr;
      c.appendChild(mr);
    }
    if (item.like) c.appendChild(K.el('div', 'like', item.like));
    ov.appendChild(c);
    document.body.appendChild(ov);
    K.sfx.pop();
    var parts = K.both(item.name + '!', item.mr);
    if (item.say) parts.push(item.say);
    K.speak(parts);
    K.tap(ov, function () { ov.parentNode.removeChild(ov); });
  }

  /* ----- Play ----- */
  function starters() {
    var s = items.filter(function (i) { return i.level === 1; });
    return s.length >= 2 ? s : items;
  }

  // Some pictures could both be right (a smiling face is happy too): "never" keeps them apart.
  function clash(a, b) { return !!a.never && a.never.indexOf(b.id) >= 0; }

  // Wrong answers, best first: tiers are tried in order until we have enough.
  function wrongAnswers(target, lv, isClue, count) {
    var rest = (lv === 1 ? starters() : items).filter(function (i) { return i.id !== target.id && !clash(i, target) && !clash(target, i); });
    var tiers;
    if (isClue) {
      // A clue fits its own kind (e.g. "Who gives milk?" fits cow AND goat), so avoid that kind.
      tiers = [rest.filter(function (i) { return !target.kind || i.kind !== target.kind; })];
    } else if (lv >= 2) {
      tiers = [
        rest.filter(function (i) { return target.group && i.group === target.group; }),
        rest.filter(function (i) { return target.kind && i.kind === target.kind; }),
        rest
      ];
    } else {
      tiers = [rest];
    }
    var out = [];
    tiers.forEach(function (tier) {
      K.shuffle(tier).forEach(function (i) {
        if (out.length < count && out.indexOf(i) === -1) out.push(i);
      });
    });
    return out;
  }

  function question() {
    K.setBack(menu);
    var lv = K.level(CAT);
    var target = K.pick(lv === 1 ? starters() : items);
    var clue = null;
    if (lv === 3 && target.clues && target.clues.length && Math.random() < 0.75) {
      clue = K.pick(target.clues);
      if (typeof clue === 'string') clue = { q: clue };
    }
    var n = lv === 1 ? 2 : (lv === 2 ? 3 : 4);
    var options = K.shuffle([target].concat(wrongAnswers(target, lv, !!clue, n - 1)));
    var prompt = clue ? clue.q : (data.ask || 'Find the {name}!').replace('{name}', target.name.toLowerCase());
    var firstTry = true, finished = false;

    app.innerHTML = '';
    var quiz = K.el('div', 'quiz');
    var ask = K.el('div', 'ask');
    if (clue && clue.show) {
      var show = K.el('div', 'em-big', clue.show);
      K.tap(show, function () { K.speak(prompt); });
      ask.appendChild(show);
    }
    var spk = K.el('button', 'btn speak-btn', '🔊');
    K.tap(spk, function () { K.speak(prompt); });
    ask.appendChild(spk);
    quiz.appendChild(ask);

    var row = K.el('div', 'choices' + (options.length > 3 ? ' four' : ''));
    var colours = K.shuffle(K.SHAPE_COLORS); // each drawn shape gets a different colour
    options.forEach(function (item, i) {
      var b = K.el('button', 'btn choice picchoice');
      b.style.background = (item.color || item.shape) ? '#fff' : K.COLORS[(i * 3 + 1) % K.COLORS.length];
      b.appendChild(K.picture(item, colours[i]));
      K.tap(b, function () {
        if (finished || b.classList.contains('nope')) return;
        if (item.id === target.id) {
          finished = true;
          b.classList.add('right');
          K.sfx.yes();
          var change = K.record(CAT, firstTry, MAX);
          asked++;
          K.speak(K.both('Yes! ' + item.name + '!', item.mr), function () {
            if (change > 0) K.celebrate('Level up! You are a superstar!', question);
            else if (asked % 5 === 0) K.celebrate(null, question);
            else setTimeout(question, 300);
          });
        } else {
          firstTry = false;
          b.classList.add('nope');
          K.wobble(b);
          K.sfx.soft();
          K.speak('That is ' + item.name.toLowerCase() + '. Try again!');
        }
      });
      row.appendChild(b);
    });
    quiz.appendChild(row);
    app.appendChild(quiz);
    K.speak(prompt);
  }
})();
