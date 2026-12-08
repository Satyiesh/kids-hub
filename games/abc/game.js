/* ABC: Look (tap a letter, hear it) and Play (find the letter).
   Level 1: find the letter, 2 choices. Level 2: 3 choices.
   Level 3: see a picture, pick the letter it starts with. */
(function () {
  'use strict';
  var GAME = 'abc', MAX = 3;
  var app = document.getElementById('app');
  var letters = [];
  var asked = 0;

  K.getJSON('data/abc.json').then(function (d) {
    letters = d.letters;
    menu();
  }).catch(function () {
    K.notice(app, '📶', 'Please connect to Wi-Fi once to load the letters.');
  });

  function nameOf(L) { return L.name || L.letter; }

  function menu() {
    K.setBack(null);
    app.innerHTML = '';
    var wrap = K.el('div', 'menu');
    var look = K.el('button', 'btn bigchoice', '<span class="em">👀</span><span class="lbl">Look</span>');
    var play = K.el('button', 'btn bigchoice', '<span class="em">🎯</span><span class="lbl">Play</span>');
    look.style.background = '#a5d8ff';
    play.style.background = '#ffd8a8';
    K.tap(look, function () { K.sfx.tap(); K.speak('Tap a letter!'); explore(); });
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
    letters.forEach(function (L, i) {
      var b = K.el('button', 'btn letter', L.letter);
      b.style.background = K.COLORS[i % K.COLORS.length];
      K.tap(b, function () { card(L); });
      grid.appendChild(b);
    });
    app.appendChild(grid);
  }

  function card(L) {
    var ov = K.el('div', 'card-overlay');
    var word = '<b>' + L.word.charAt(0) + '</b>' + L.word.slice(1);
    ov.appendChild(K.el('div', 'card',
      '<div class="big">' + L.letter + ' ' + L.letter.toLowerCase() + '</div>' +
      '<div class="em">' + L.emoji + '</div><div class="word">' + word + '</div>'));
    document.body.appendChild(ov);
    K.sfx.pop();
    K.speak(nameOf(L) + '. ' + nameOf(L) + ' is for ' + L.word + '!');
    K.tap(ov, function () { ov.parentNode.removeChild(ov); });
  }

  /* ----- Play ----- */
  function question() {
    K.setBack(menu);
    var lv = K.level(GAME);
    var target = K.pick(letters);
    var others = K.shuffle(letters.filter(function (l) { return l.letter !== target.letter; }));
    var options = K.shuffle([target].concat(others.slice(0, lv === 1 ? 1 : 2)));
    var firstTry = true, finished = false;
    var prompt = lv === 3
      ? 'What does ' + target.word + ' start with?'
      : 'Find the letter ' + nameOf(target) + '!';

    app.innerHTML = '';
    var quiz = K.el('div', 'quiz');
    var ask = K.el('div', 'ask');
    if (lv === 3) {
      var pic = K.el('div', 'em-big', target.emoji);
      K.tap(pic, function () { K.speak(prompt); });
      ask.appendChild(pic);
    } else {
      var spk = K.el('button', 'btn speak-btn', '🔊');
      K.tap(spk, function () { K.speak(prompt); });
      ask.appendChild(spk);
    }
    quiz.appendChild(ask);

    var row = K.el('div', 'choices');
    options.forEach(function (L, i) {
      var b = K.el('button', 'btn choice', L.letter);
      b.style.background = K.COLORS[(i * 3 + 1) % K.COLORS.length];
      K.tap(b, function () {
        if (finished || b.classList.contains('nope')) return;
        if (L.letter === target.letter) {
          finished = true;
          b.classList.add('right');
          K.sfx.yes();
          var change = K.record(GAME, firstTry, MAX);
          asked++;
          K.speak('Yes! ' + nameOf(L) + ' for ' + L.word + '!', function () { afterRight(change); });
        } else {
          firstTry = false;
          b.classList.add('nope');
          K.wobble(b);
          K.sfx.soft();
          K.speak('That is ' + nameOf(L) + '. Try again!');
        }
      });
      row.appendChild(b);
    });
    quiz.appendChild(row);
    app.appendChild(quiz);
    K.speak(prompt);
  }

  function afterRight(change) {
    if (change > 0) K.celebrate('Level up! You are a letter star!', question);
    else if (asked % 5 === 0) K.celebrate(null, question);
    else setTimeout(question, 300);
  }
})();
