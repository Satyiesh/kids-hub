/* Marathi review page: every Marathi word with a button that speaks it through the iPad's voice. */
(function () {
  'use strict';
  var CATEGORIES = [
    ['colours', '🌈 Colours'], ['shapes', '🔷 Shapes'], ['animals', '🦁 Animals'],
    ['foods', '🍎 Fruits & Veggies'], ['vehicles', '🚗 Vehicles'],
    ['faces', '😄 Faces'], ['body', '👃 My Body']
  ];
  var lists = document.getElementById('lists');
  var all = [];

  function showVoice() {
    var v = K.marathiVoice();
    document.getElementById('voiceInfo').textContent = v
      ? v.name + ' (' + v.lang + ')' + (/^mr/i.test(v.lang) ? '' : ' - Hindi voice reading Marathi')
      : 'No Marathi or Hindi voice found on this iPad, so Marathi will stay silent.';
  }
  showVoice();
  setTimeout(showVoice, 800);

  function say(word) { K.speak({ mr: word }); }

  function section(title, rows) {
    lists.appendChild(K.el('h2', '', title));
    rows.forEach(function (r) {
      var row = K.el('div', 'row');
      var left = K.el('div');
      if (r.item) left.appendChild(K.picture(r.item));
      left.appendChild(document.createTextNode('  ' + r.en + '  →  '));
      var mr = K.el('b');
      mr.textContent = r.mr || '(missing)';
      left.appendChild(mr);
      var b = K.el('button', 'gbtn', '🔊');
      K.tap(b, function () { say(r.mr); });
      row.appendChild(left);
      row.appendChild(b);
      lists.appendChild(row);
      all.push(r.mr);
    });
  }

  var jobs = CATEGORIES.map(function (c) {
    return K.getJSON('data/quiz/' + c[0] + '.json').then(function (d) {
      return [c[1], (d.items || []).map(function (i) { return { item: i, en: i.name, mr: i.mr }; })];
    });
  });
  jobs.push(K.getJSON('data/numbers.json').then(function (d) {
    return ['🔢 Numbers (Count)', (d.mr || []).map(function (w, i) { return { en: String(i + 1), mr: w }; })];
  }));
  jobs.push(K.getJSON('data/sketch.json').then(function (d) {
    return ['🖌️ Sketch', (d.pictures || []).map(function (p) { return { item: { emoji: p.emoji }, en: p.name, mr: p.mr }; })];
  }));
  jobs.push(K.getJSON('data/learn.json').then(function (d) {
    return ['✏️ Learn to draw', d.shapes.concat(d.pictures).map(function (p) { return { item: { emoji: p.emoji }, en: p.name, mr: p.mr }; })];
  }));
  Promise.all(jobs).then(function (sections) {
    sections.forEach(function (s) { section(s[0], s[1]); });
  }).catch(function () {
    lists.textContent = 'Connect to the internet to load the word list.';
  });

  // Play every word in a row, with a short gap.
  K.tap(document.getElementById('playAll'), function () {
    var i = 0;
    (function nextWord() {
      if (i >= all.length) return;
      K.speak({ mr: all[i++] }, function () { setTimeout(nextWord, 400); });
    })();
  });
})();
