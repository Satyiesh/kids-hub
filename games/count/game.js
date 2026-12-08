/* Count: how many are there? Tap each one to count along.
   Level 1: 1-5. Level 2: 3-10. Level 3: two groups, add them (up to 10). */
(function () {
  'use strict';
  var GAME = 'count', MAX = 3;
  var app = document.getElementById('app');
  var THINGS = [
    { e: '🦆', one: 'duck', many: 'ducks' },
    { e: '🍎', one: 'apple', many: 'apples' },
    { e: '⭐️', one: 'star', many: 'stars' },
    { e: '🐟', one: 'fish', many: 'fish' },
    { e: '🎈', one: 'balloon', many: 'balloons' },
    { e: '🐞', one: 'ladybug', many: 'ladybugs' },
    { e: '🌸', one: 'flower', many: 'flowers' },
    { e: '🚗', one: 'car', many: 'cars' },
    { e: '🐥', one: 'chick', many: 'chicks' },
    { e: '🍌', one: 'banana', many: 'bananas' }
  ];
  // Rising notes so counting sounds like climbing up.
  var NOTES = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88, 523.25, 587.33, 659.25];
  var asked = 0;
  var MR = []; // Marathi numbers 1-20 from data/numbers.json

  function noun(t, n) { return n === 1 ? t.one : t.many; }

  function round() {
    var lv = K.level(GAME);
    var t = K.pick(THINGS);
    var a, b = 0;
    if (lv === 1) a = K.randInt(1, 5);
    else if (lv === 2) a = K.randInt(3, 10);
    else { a = K.randInt(1, 5); b = K.randInt(1, Math.min(5, 10 - a)); }
    var answer = a + b;
    var prompt = lv === 3
      ? a + ' ' + noun(t, a) + ', and ' + b + ' more. How many altogether?'
      : 'How many ' + t.many + '?';
    var tapped = 0, firstTry = true, finished = false;

    app.innerHTML = '';
    var quiz = K.el('div', 'quiz');
    var area = K.el('div', 'objects');

    function group(n) {
      var g = K.el('div', 'group');
      for (var i = 0; i < n; i++) g.appendChild(thing());
      return g;
    }
    function thing() {
      var o = K.el('div', 'obj', t.e);
      K.tap(o, function () {
        if (o.getAttribute('data-n')) return;
        tapped++;
        o.setAttribute('data-n', tapped);
        o.appendChild(K.el('span', 'n', String(tapped)));
        o.classList.add('counted');
        K.sfx.note(NOTES[(tapped - 1) % NOTES.length], 0.4);
        K.speak(K.both(String(tapped), MR[tapped - 1]));
      });
      return o;
    }

    if (lv === 3) {
      area.appendChild(group(a));
      area.appendChild(K.el('div', 'plus', '+'));
      area.appendChild(group(b));
    } else {
      for (var i = 0; i < a; i++) area.appendChild(thing());
    }
    quiz.appendChild(area);

    var spk = K.el('button', 'btn speak-btn', '🔊');
    K.tap(spk, function () { K.speak(prompt); });
    quiz.appendChild(spk);

    var top = lv === 1 ? 5 : 10;
    var row = K.el('div', 'choices');
    choicesFor(answer, top).forEach(function (n, i) {
      var btn = K.el('button', 'btn choice', String(n));
      btn.style.background = K.COLORS[(i * 2 + 3) % K.COLORS.length];
      K.tap(btn, function () {
        if (finished || btn.classList.contains('nope')) return;
        if (n === answer) {
          finished = true;
          btn.classList.add('right');
          K.sfx.yes();
          var change = K.record(GAME, firstTry, MAX);
          asked++;
          K.speak(K.both('Yes! ' + n + ' ' + noun(t, n) + '!', MR[n - 1]), function () {
            if (change > 0) K.celebrate('Level up! Super counting!', round);
            else if (asked % 5 === 0) K.celebrate(null, round);
            else setTimeout(round, 300);
          });
        } else {
          firstTry = false;
          btn.classList.add('nope');
          K.wobble(btn);
          K.sfx.soft();
          K.speak("Let's count them together. Tap each one!");
        }
      });
      row.appendChild(btn);
    });
    quiz.appendChild(row);
    app.appendChild(quiz);
    K.speak(prompt);
  }

  // The right answer plus two close neighbours, shown smallest first.
  function choicesFor(answer, top) {
    var pool = [answer - 2, answer - 1, answer + 1, answer + 2].filter(function (n) {
      return n >= 1 && n <= top;
    });
    var picks = K.shuffle(pool).slice(0, 2).concat([answer]);
    return picks.sort(function (x, y) { return x - y; });
  }

  K.getJSON('data/numbers.json').then(function (d) { MR = d.mr || []; }).catch(function () {}).then(round);
})();
