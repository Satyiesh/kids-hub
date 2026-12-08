/* Memory: flip two cards, find the animal pairs.
   Level 1: 6 cards. Level 2: 8 cards. Level 3: 12 cards. */
(function () {
  'use strict';
  var GAME = 'memory', MAX = 3;
  var PAIRS = { 1: 3, 2: 4, 3: 6 };
  var ANIMALS = [
    ['🐶', 'Dog'], ['🐱', 'Cat'], ['🐰', 'Bunny'], ['🐻', 'Bear'], ['🐼', 'Panda'], ['🐸', 'Frog'],
    ['🐵', 'Monkey'], ['🦁', 'Lion'], ['🐯', 'Tiger'], ['🐮', 'Cow'], ['🐷', 'Pig'], ['🐔', 'Chicken'],
    ['🦒', 'Giraffe'], ['🐘', 'Elephant'], ['🐧', 'Penguin'], ['🦓', 'Zebra']
  ];
  var app = document.getElementById('app');
  var board, cards, pairs;
  ANIMALS = ANIMALS.map(function (a) { return [a[0], a[1], '']; });

  function layout() {
    if (!board) return;
    var n = pairs * 2;
    var landscape = window.innerWidth >= window.innerHeight;
    var cols = landscape ? (n <= 6 ? 3 : 4) : (n <= 6 ? 2 : 3);
    if (!landscape && n === 8) cols = 2;
    var rows = Math.ceil(n / cols);
    board.style.gridTemplateColumns = 'repeat(' + cols + ', 1fr)';
    board.style.gridTemplateRows = 'repeat(' + rows + ', 1fr)';
    var cellH = (board.clientHeight - 40) / rows;
    var cellW = (board.clientWidth - 40) / cols;
    var size = Math.floor(Math.min(cellH, cellW) * 0.55);
    cards.forEach(function (c) { c.style.fontSize = size + 'px'; });
  }
  window.addEventListener('resize', layout);

  function round() {
    var lv = K.level(GAME);
    pairs = PAIRS[lv] || 3;
    var chosen = K.shuffle(ANIMALS).slice(0, pairs);
    var deck = K.shuffle(chosen.concat(chosen));
    var open = [], busy = false, found = 0, misses = 0;

    app.innerHTML = '';
    board = K.el('div', 'board');
    cards = deck.map(function (animal) {
      var c = K.el('button', 'mcard', '?');
      K.tap(c, function () {
        if (busy || c.isUp) return;
        c.isUp = true;
        flip(c, animal[0]);
        K.speak(K.both(animal[1], animal[2]));
        open.push({ card: c, animal: animal });
        if (open.length < 2) return;
        busy = true;
        var a = open[0], b = open[1];
        open = [];
        if (a.animal[0] === b.animal[0]) {
          setTimeout(function () {
            a.card.classList.add('done');
            b.card.classList.add('done');
            K.sfx.yes();
            K.speak(K.both('Match! ' + a.animal[1] + '!', a.animal[2]));
            found++;
            busy = false;
            if (found === pairs) setTimeout(finish, 900);
          }, 450);
        } else {
          misses++;
          setTimeout(function () {
            flip(a.card, '?', true);
            flip(b.card, '?', true);
            a.card.isUp = b.card.isUp = false;
            busy = false;
          }, 1200);
        }
      });
      board.appendChild(c);
      return c;
    });
    app.appendChild(board);
    layout();
    K.speak('Find the pairs!');

    function finish() {
      // A "good" round = not too many wrong guesses for the board size.
      var change = K.record(GAME, misses <= pairs + 1, MAX);
      K.celebrate(change > 0 ? 'Level up! Amazing memory!' : 'You found them all!', function () {
        var again = K.el('button', 'btn again', '🔄');
        K.tap(again, function () { K.sfx.tap(); round(); });
        app.appendChild(again);
      });
    }
  }

  // Squash the card flat, swap its face, then open it back up.
  function flip(card, face, close) {
    K.sfx.tap();
    card.classList.add('flip');
    setTimeout(function () {
      card.textContent = face;
      card.classList.toggle('open', !close);
      card.classList.remove('flip');
    }, 150);
  }

  // Use the Animals list (with Marathi names); fall back to the built-in list offline.
  K.getJSON('data/quiz/animals.json').then(function (d) {
    var list = (d.items || []).filter(function (i) { return i.emoji; });
    if (list.length >= 6) ANIMALS = list.map(function (i) { return [i.emoji, i.name, i.mr]; });
  }).catch(function () {}).then(round);
})();
