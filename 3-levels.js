/* Shelf Life - level generation. 40 levels, 5 shop themes, hand-tuned curve. */
(function () {
  var SL = window.SL;
  var THEME_ORDER = ['grocery', 'pharmacy', 'hardware', 'bakery', 'stationery'];
  var THEME_ITEMS = {
    grocery: ['apple', 'milk', 'bread', 'carrot', 'bottle', 'cheese'],
    pharmacy: ['pills', 'blister', 'syrup', 'tube', 'box', 'flask'],
    hardware: ['hammer', 'screwdriver', 'wrench', 'bolt', 'paint', 'tape'],
    bakery: ['croissant', 'donut', 'cupcake', 'cakeslice', 'baguette', 'cookie'],
    stationery: ['pencil', 'notebook', 'eraser', 'ruler', 'glue', 'crayon']
  };
  SL.THEME_ORDER = THEME_ORDER;
  SL.THEME_ITEMS = THEME_ITEMS;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* One level definition. Deterministic shape from the level number, with a
     light shuffle so a retry is not a memory test. */
  function build(n) {
    var themeIdx = Math.min(4, Math.floor((n - 1) / 8));
    var theme = THEME_ORDER[themeIdx];
    var pool = THEME_ITEMS[theme].slice();
    var tier = (n - 1) % 8;           /* 0..7 inside the theme */

    var rackCount = SL.clamp(3 + Math.floor(n / 9), 3, 5);
    var need = 2;
    if (n >= 5) need = 3;
    if (n >= 17) need = 4;
    if (n >= 31) need = 4;
    var speed = 46 + n * 2.4;
    var spacing = Math.max(104, 168 - n * 1.5);
    var decoys = n >= 9 ? Math.min(6, 1 + Math.floor((n - 9) / 6)) : 0;
    var frozen = n >= 14 ? Math.min(4, 1 + Math.floor((n - 14) / 8)) : 0;

    /* pick distinct rack items */
    var picks = shuffle(pool.slice()).slice(0, rackCount);
    var racks = picks.map(function (k) { return { item: k, need: need }; });

    /* queue = exact fills + decoys, shuffled, but open with a matching item */
    var queue = [];
    racks.forEach(function (rk) { for (var i = 0; i < rk.need; i++) queue.push(rk.item); });
    var spare = pool.filter(function (k) { return picks.indexOf(k) < 0; });
    for (var d = 0; d < decoys && spare.length; d++) queue.push(spare[d % spare.length]);
    queue = shuffle(queue);
    /* guarantee a gentle start: first item is on the board */
    var firstKey = racks[0].item;
    var fi = queue.indexOf(firstKey);
    if (fi > 0) { queue.splice(fi, 1); queue.unshift(firstKey); }

    /* freeze a few later items */
    var frozenIdx = {};
    if (frozen > 0) {
      for (var f = 0; f < frozen; f++) {
        var idx = Math.floor(queue.length * (0.35 + 0.15 * f));
        if (idx < queue.length) frozenIdx[idx] = true;
      }
    }

    return {
      n: n, theme: theme, themeIdx: themeIdx, tier: tier,
      racks: racks, queue: queue, frozenIdx: frozenIdx,
      speed: speed, spacing: spacing, hearts: 3,
      name: themeName(theme) + ' ' + (tier + 1)
    };
  }

  function themeName(t) {
    return { grocery: 'Market', pharmacy: 'Chemist', hardware: 'Tool Shed', bakery: 'Bake', stationery: 'Stationery' }[t];
  }

  var LEVELS = [];
  for (var i = 1; i <= 40; i++) LEVELS.push(build(i));
  SL.LEVELS = LEVELS;
  SL.levelFor = function (n) { return LEVELS[SL.clamp(n, 1, 40) - 1]; };
  SL.rebuildLevel = function (n) { LEVELS[n - 1] = build(n); return LEVELS[n - 1]; };
})();
