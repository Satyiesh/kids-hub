/* Home screen: builds the game tiles from data/tiles.json. */
(function () {
  'use strict';
  var s = K.settings();
  var hello = document.getElementById('hello');
  hello.textContent = s.nickname ? 'Hi, ' + s.nickname + '!' : 'Hi!';
  K.tap(hello, function () { K.speak(hello.textContent + ' What shall we play?'); });

  K.hold(document.getElementById('grownup'), 3000, function () {
    location.href = 'grownups/index.html';
  });

  var box = document.getElementById('tiles');
  K.getJSON('data/tiles.json').then(function (data) {
    render(data.tiles || []);
  }).catch(function () {
    K.notice(box, '📶', 'Please connect to Wi-Fi once to load the games.');
  });

  // "New!" shows on tiles added after this iPad first opened Kids Hub, until tapped once.
  function isNew(tile) {
    var seen = K.load('seen', {});
    return tile.added && tile.added > K.load('firstRun', K.today()) && !seen[tile.id];
  }

  function render(tiles) {
    var hidden = s.hidden || {};
    box.innerHTML = '';
    tiles.forEach(function (t) {
      if (t.enabled === false || hidden[t.id]) return;
      var a = K.el('a', 'tile btn', '<span class="em">' + t.emoji + '</span><span class="label">' + t.label + '</span>');
      a.href = t.path;
      a.style.background = t.color;
      if (isNew(t)) a.appendChild(K.el('span', 'badge-new', 'New!'));
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var seen = K.load('seen', {});
        seen[t.id] = true;
        K.save('seen', seen);
        a.classList.add('go');
        K.sfx.pop();
        K.speak(t.say || t.label);
        setTimeout(function () { location.href = t.path; }, 650);
      });
      box.appendChild(a);
    });
  }
})();
