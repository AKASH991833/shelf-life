/* Shelf Life - screens, buttons, overlays. */
(function () {
  var SL = window.SL, W = 720, H = 1280;
  var UI = (SL.UI = {
    screen: 'boot', buttons: [], t: 0, fade: 0, toast: null, toastT: 0,
    levelIntro: 0, loading: 0, loadingTarget: 0, pressed: null
  });

  function btn(id, x, y, w, h, label, kind, cb, extra) {
    return { id: id, x: x, y: y, w: w, h: h, label: label, kind: kind || 'primary', cb: cb, extra: extra || {}, press: 0 };
  }

  UI.setScreen = function (name) {
    W = SL.W; H = 1280;
    this.screen = name;
    this.t = 0;
    this.fade = 1;
    this.buttons = [];
    this.build();
  };

  UI.build = function () {
    var s = this.screen, P = SL.Profile.data;
    var b = [];
    var W = SL.W;
    if (s === 'menu') {
      b.push(btn('play', W / 2 - 210, 636, 420, 116, P.maxLevel > 1 ? 'CONTINUE' : 'PLAY', 'primary', function () { UI.startLevel(P.maxLevel); }));
      b.push(btn('levels', W / 2 - 210, 772, 200, 88, 'LEVELS', 'ghost', function () { UI.setScreen('levels'); }));
      b.push(btn('shop', W / 2 + 10, 772, 200, 88, 'SHOP', 'ghost', function () { UI.setScreen('shop'); }));
      b.push(btn('sound', W - 130, 24, 106, 62, P.muted ? 'OFF' : 'ON', 'icon', function () {
        P.muted = !P.muted; SL.Sound.setMuted(P.muted); SL.Profile.save(); UI.build(); SL.Sound.click();
      }));
      if (UI.canClaimDaily()) {
        b.push(btn('daily', W / 2 - 160, 900, 320, 84, 'DAILY BONUS', 'reward', function () { UI.claimDaily(); }));
      }
    } else if (s === 'levels') {
      b.push(btn('back', 24, 24, 96, 62, '<', 'icon', function () { UI.setScreen('menu'); }));
      for (var i = 1; i <= 40; i++) {
        (function (n) {
          var cw2 = UI.cellW(), gap = UI.cellGap();
          var col = (n - 1) % 5, row = Math.floor((n - 1) / 5);
          b.push(btn('lv' + n, (W - (cw2 * 5 + gap * 4)) / 2 + col * (cw2 + gap), 296 + row * (cw2 * 0.82 + 14), cw2, cw2 * 0.82, String(n), 'level', function () {
            if (n <= SL.Profile.data.maxLevel) UI.startLevel(n); else { SL.Sound.wrong(); UI.say('Locked'); }
          }, { n: n }));
        })(i);
      }
    } else if (s === 'shop') {
      b.push(btn('back', 24, 24, 96, 62, '<', 'icon', function () { UI.setScreen('menu'); }));
      var ups = SL.UPGRADES;
      for (var u = 0; u < ups.length; u++) {
        (function (up, idx) {
          var y = 260 + idx * 158;
          var cw = Math.min(660, W - 40);
          b.push(btn('up' + up.key, (W - cw) / 2, y, cw, 138, '', 'upgrade', function () { UI.buy(up); }, { up: up }));
        })(ups[u], u);
      }
    } else if (s === 'pause') {
      b.push(btn('resume', W / 2 - 200, 500, 400, 104, 'RESUME', 'primary', function () { UI.resume(); }));
      b.push(btn('restart', W / 2 - 200, 626, 400, 96, 'RESTART', 'ghost', function () { UI.startLevel(SL.Game.levelNum); }));
      b.push(btn('quit', W / 2 - 200, 744, 400, 96, 'MENU', 'ghost', function () { UI.toMenu(); }));
    } else if (s === 'win') {
      b.push(btn('next', W / 2 - 200, 800, 400, 108, SL.Game.levelNum < 40 ? 'NEXT LEVEL' : 'MENU', 'primary', function () {
        if (SL.Game.levelNum < 40) UI.startLevel(SL.Game.levelNum + 1); else UI.toMenu();
      }));
      b.push(btn('replay', W / 2 - 210, 924, 190, 92, 'REPLAY', 'ghost', function () { UI.startLevel(SL.Game.levelNum); }));
      b.push(btn('menu', W / 2 + 20, 924, 190, 92, 'MENU', 'ghost', function () { UI.toMenu(); }));
    } else if (s === 'lose') {
      b.push(btn('retry', W / 2 - 200, 720, 400, 108, 'TRY AGAIN', 'primary', function () { UI.startLevel(SL.Game.levelNum); }));
      b.push(btn('menu2', W / 2 - 200, 848, 400, 92, 'MENU', 'ghost', function () { UI.toMenu(); }));
    }
    this.buttons = b;
  };

  UI.cellW = function () { return Math.min(118, (SL.W - 40 - 4 * 14) / 5); };
  UI.cellGap = function () { return 14; };

  UI.say = function (text) { this.toast = text; this.toastT = 1.6; };

  /* ---------------- flow ---------------- */
  UI.startLevel = function (n) {
    var self = this;
    SL.Game.onWin = function () { self.afterPlay(); self.setScreen('win'); };
    SL.Game.onLose = function () { self.afterPlay(); self.setScreen('lose'); };
    /* a commercial break belongs here: player has shown intent to play */
    SL.Portal.commercialBreak().then(function () {
      SL.Game.startLevel(n);
      SL.Portal.gameplayStart();
      self.setScreen('play');
      self.levelIntro = 1.1;
    });
  };

  UI.afterPlay = function () { SL.Portal.gameplayStop(); };

  UI.toMenu = function () {
    SL.Portal.gameplayStop();
    SL.Game.running = false;
    this.setScreen('menu');
  };

  UI.resume = function () {
    this.setScreen('play');
    SL.Game.running = true;
    SL.Portal.gameplayStart();
  };

  UI.pause = function () {
    if (this.screen !== 'play') return;
    SL.Game.running = false;
    SL.Portal.gameplayStop();
    this.setScreen('pause');
  };

  /* ---------------- daily ---------------- */
  UI.todayKey = function () {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  };
  UI.canClaimDaily = function () { return SL.Profile.data.daily !== this.todayKey(); };
  UI.claimDaily = function () {
    SL.Profile.data.daily = this.todayKey();
    SL.Profile.data.coins += 60;
    SL.Profile.save();
    SL.Sound.upgrade();
    this.say('+60 coins');
    this.build();
  };

  /* ---------------- shop ---------------- */
  SL.UPGRADES = [
    { key: 'oil', name: 'Belt Oil', desc: 'Slower belt on every level', max: 3, cost: [70, 140, 240], icon: 'oil' },
    { key: 'hearts', name: 'Extra Heart', desc: 'One more mistake allowed', max: 2, cost: [90, 190], icon: 'heart' },
    { key: 'space', name: 'Extra Shelves', desc: 'Every shelf fills one item sooner', max: 1, cost: [220], icon: 'shelf' },
    { key: 'staff', name: 'Shop Hand', desc: 'Staff shelves an item for you', max: 3, cost: [110, 200, 320], icon: 'staff' },
    { key: 'charm', name: 'Combo Charm', desc: 'Combo window lasts longer', max: 3, cost: [60, 130, 210], icon: 'charm' }
  ];

  UI.buy = function (up) {
    var P = SL.Profile.data;
    var lvl = P.up[up.key];
    if (lvl >= up.max) { this.say('Maxed'); return; }
    var cost = up.cost[lvl];
    if (P.coins < cost) { SL.Sound.wrong(); this.say('Need ' + (cost - P.coins) + ' more'); return; }
    P.coins -= cost;
    P.up[up.key] = lvl + 1;
    SL.Profile.save();
    SL.Sound.upgrade();
    this.say(up.name + ' upgraded');
    this.build();
  };

  /* ---------------- drawing helpers ---------------- */
  function panel(ctx, x, y, w, h, alpha) {
    SL.roundRect(ctx, x, y, w, h, 28);
    ctx.fillStyle = 'rgba(18,24,38,' + (alpha == null ? 0.92 : alpha) + ')';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.10)';
    ctx.lineWidth = 3; ctx.stroke();
  }
  UI.panel = panel;

  function star(ctx, x, y, r, filled) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var ang = -Math.PI / 2 + i * Math.PI / 5;
      var rad = i % 2 === 0 ? r : r * 0.45;
      var px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = filled ? '#ffd257' : 'rgba(255,255,255,.18)';
    ctx.fill();
    ctx.strokeStyle = filled ? '#c99a1e' : 'rgba(255,255,255,.25)';
    ctx.lineWidth = 3; ctx.stroke();
  }
  UI.star = star;

  UI.drawButton = function (ctx, b) {
    var press = b.press > 0 ? b.press : 0;
    var dy = press * 4;
    var colors = {
      primary: ['#ffcf4d', '#f0a72c', '#3a2a08'],
      ghost: ['rgba(255,255,255,.14)', 'rgba(255,255,255,.06)', '#ffffff'],
      icon: ['rgba(255,255,255,.14)', 'rgba(255,255,255,.06)', '#ffffff'],
      reward: ['#7de2a8', '#3fae76', '#0d3a24'],
      level: ['rgba(255,255,255,.16)', 'rgba(255,255,255,.07)', '#ffffff'],
      upgrade: ['rgba(255,255,255,.10)', 'rgba(255,255,255,.04)', '#ffffff']
    };
    var col = colors[b.kind] || colors.ghost;
    SL.roundRect(ctx, b.x, b.y + dy, b.w, b.h, b.kind === 'level' ? 18 : 26);
    var g = ctx.createLinearGradient(0, b.y + dy, 0, b.y + b.h + dy);
    g.addColorStop(0, col[0]); g.addColorStop(1, col[1]);
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = b.kind === 'primary' ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.16)';
    ctx.lineWidth = 3; ctx.stroke();

    if (b.kind === 'upgrade') { this.drawUpgrade(ctx, b); return; }
    if (b.kind === 'level') { this.drawLevelButton(ctx, b); return; }
    SL.shadowText(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + dy + 2, b.kind === 'primary' ? 38 : 28, col[2]);
  };

  UI.drawLevelButton = function (ctx, b) {
    var n = b.extra.n, stars = SL.Profile.stars(n);
    var unlocked = n <= SL.Profile.data.maxLevel;
    ctx.save();
    if (!unlocked) { ctx.globalAlpha = 0.45; }
    SL.shadowText(ctx, String(n), b.x + b.w / 2, b.y + b.h * 0.34, Math.round(b.h * 0.34), '#ffffff');
    var sr = Math.max(7, b.h * 0.10), sp = sr * 2.4;
    for (var s = 0; s < 3; s++) star(ctx, b.x + b.w / 2 - sp + s * sp, b.y + b.h * 0.74, sr, s < stars);
    ctx.restore();
  };

  UI.drawUpgrade = function (ctx, b) {
    var up = b.extra.up, P = SL.Profile.data;
    var lvl = P.up[up.key], maxed = lvl >= up.max;
    var cost = maxed ? 0 : up.cost[lvl];
    ctx.save();
    SL.shadowText(ctx, up.name, b.x + 104, b.y + 40, 27, '#ffffff', 'left');
    ctx.globalAlpha = 0.8;
    SL.shadowText(ctx, up.desc, b.x + 104, b.y + 76, 19, '#c9d4e6', 'left');
    ctx.globalAlpha = 1;
    for (var i = 0; i < up.max; i++) {
      SL.roundRect(ctx, b.x + 104 + i * 34, b.y + 104, 26, 12, 6);
      ctx.fillStyle = i < lvl ? '#7de2a8' : 'rgba(255,255,255,.18)';
      ctx.fill();
    }
    /* icon tile */
    SL.roundRect(ctx, b.x + 24, b.y + 26, 64, 86, 18);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fill();
    this.icon(ctx, up.icon, b.x + 56, b.y + 62);
    /* cost */
    if (maxed) {
      SL.shadowText(ctx, 'MAX', b.x + b.w - 60, b.y + 70, 24, '#7de2a8');
    } else {
      ctx.beginPath(); ctx.arc(b.x + b.w - 96, b.y + 70, 14, 0, 6.284);
      ctx.fillStyle = P.coins >= cost ? '#ffd257' : '#6a7286'; ctx.fill();
      ctx.strokeStyle = '#c99a1e'; ctx.lineWidth = 2.5; ctx.stroke();
      SL.shadowText(ctx, String(cost), b.x + b.w - 74, b.y + 71, 26, P.coins >= cost ? '#ffffff' : '#9aa4b8', 'left');
    }
    ctx.restore();
  };

  UI.icon = function (ctx, kind, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = '#ffffff'; ctx.fillStyle = '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (kind === 'heart') {
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-28, -6, -12, -24, 0, -8);
      ctx.bezierCurveTo(12, -24, 28, -6, 0, 18);
      ctx.fillStyle = '#ff5d6c'; ctx.fill();
    } else if (kind === 'oil') {
      ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(10, -20); ctx.lineTo(16, 22); ctx.lineTo(-16, 22); ctx.closePath();
      ctx.fillStyle = '#7de2a8'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(-6, -28); ctx.lineTo(6, -28); ctx.lineTo(6, -20); ctx.stroke();
    } else if (kind === 'shelf') {
      ctx.fillRect(-22, -6, 44, 6);
      ctx.fillRect(-22, 12, 44, 6);
      ctx.fillRect(-20, -20, 5, 34); ctx.fillRect(15, -20, 5, 34);
    } else if (kind === 'staff') {
      ctx.beginPath(); ctx.arc(0, -12, 11, 0, 6.284); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-18, 24); ctx.quadraticCurveTo(0, -4, 18, 24); ctx.closePath(); ctx.fill();
    } else if (kind === 'charm') {
      ctx.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 === 0 ? 22 : 10;
        var px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fillStyle = '#ffd257'; ctx.fill();
    }
    ctx.restore();
  };

  /* ---------------- screens ---------------- */
  UI.draw = function (ctx, dt) {
    W = SL.W; H = 1280;
    this.t += dt;
    if (this.toastT > 0) this.toastT -= dt;
    var s = this.screen;

    if (s === 'play') {
      SL.Game.draw(ctx);
      if (this.levelIntro > 0) {
        this.levelIntro -= dt;
        var a = SL.clamp(this.levelIntro, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        SL.shadowText(ctx, 'LEVEL ' + SL.Game.levelNum, W / 2, H / 2 - 30, 64, '#ffffff');
        SL.shadowText(ctx, SL.Game.L.name, W / 2, H / 2 + 40, 30, '#ffe27a');
        ctx.restore();
      }
      this.drawFirstHint(ctx);
      this.drawToast(ctx);
      return;
    }

    this.drawMenuBackground(ctx);
    if (s === 'menu') this.drawMenu(ctx);
    else if (s === 'levels') this.drawLevels(ctx);
    else if (s === 'shop') this.drawShop(ctx);
    else if (s === 'win') { SL.Game.draw(ctx); ctx.fillStyle = 'rgba(8,12,22,.62)'; ctx.fillRect(0, 0, W, H); this.drawWin(ctx); }
    else if (s === 'lose') { SL.Game.draw(ctx); ctx.fillStyle = 'rgba(8,12,22,.66)'; ctx.fillRect(0, 0, W, H); this.drawLose(ctx); }
    else if (s === 'pause') { SL.Game.draw(ctx); ctx.fillStyle = 'rgba(8,12,22,.66)'; ctx.fillRect(0, 0, W, H); this.drawPause(ctx); }

    for (var i = 0; i < this.buttons.length; i++) this.drawButton(ctx, this.buttons[i]);
    this.drawToast(ctx);

    if (this.fade > 0) {
      this.fade = Math.max(0, this.fade - dt * 4);
      ctx.fillStyle = 'rgba(8,12,22,' + this.fade * 0.9 + ')';
      ctx.fillRect(0, 0, W, H);
    }
  };

  UI.drawMenuBackground = function (ctx) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#18324a'); g.addColorStop(0.55, '#1d4a3c'); g.addColorStop(1, '#0d1a24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.10;
    for (var i = 0; i < 6; i++) {
      var y = 120 + i * 190;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, y, W, 6);
    }
    ctx.restore();
    /* floating items */
    var keys = ['apple', 'milk', 'bread', 'pills', 'hammer', 'donut', 'pencil', 'cheese'];
    for (var k = 0; k < 8; k++) {
      var x = 70 + ((k * 97 + 30) % (W - 140));
      var y = 130 + ((k * 213) % 980);
      SL.drawItem(ctx, keys[k], x, y, 96, 0.13, Math.sin(this.t * 0.6 + k) * 0.12);
    }
  };

  UI.drawMenu = function (ctx) {
    var P = SL.Profile.data;
    SL.shadowText(ctx, 'SHELF', W / 2, 240, 96, '#ffffff');
    SL.shadowText(ctx, 'LIFE', W / 2, 340, 96, '#ffd257');
    SL.shadowText(ctx, 'Sort the belt. Fill the shelves.', W / 2, 430, 26, 'rgba(255,255,255,.85)');
    for (var i = 0; i < 3; i++) star(ctx, W / 2 - 60 + i * 60, 500, 20, i < Math.round((P.maxLevel - 1) / 14));
    SL.shadowText(ctx, 'Level ' + P.maxLevel + ' of 40', W / 2, 566, 24, 'rgba(255,255,255,.75)');
    if (this.canClaimDaily()) {
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(this.t * 4);
      SL.roundRect(ctx, W / 2 - 164, 896, 328, 92, 26);
      ctx.strokeStyle = '#7de2a8'; ctx.lineWidth = 5; ctx.stroke();
      ctx.restore();
    }
  };

  UI.drawLevels = function (ctx) {
    SL.shadowText(ctx, 'LEVELS', W / 2, 130, 52, '#ffffff');
    SL.shadowText(ctx, SL.Profile.totalStars() + ' / 120 stars', W / 2, 190, 24, 'rgba(255,255,255,.8)');
  };

  UI.drawShop = function (ctx) {
    SL.shadowText(ctx, 'SHOP', W / 2, 130, 52, '#ffffff');
    SL.shadowText(ctx, 'Spend coins on the shop floor', W / 2, 186, 22, 'rgba(255,255,255,.75)');
    var P = SL.Profile.data;
    ctx.beginPath(); ctx.arc(W - 120, 130, 18, 0, 6.284);
    ctx.fillStyle = '#ffd257'; ctx.fill(); ctx.strokeStyle = '#c99a1e'; ctx.lineWidth = 3; ctx.stroke();
    SL.shadowText(ctx, String(P.coins), W - 94, 131, 30, '#ffffff', 'left');
  };

  UI.drawWin = function (ctx) {
    var G = SL.Game, pw = Math.min(600, W - 40);
    panel(ctx, (W - pw) / 2, 300, pw, 560, 0.95);
    SL.shadowText(ctx, 'SHELF COMPLETE', W / 2, 380, 42, '#ffffff');
    for (var i = 0; i < 3; i++) star(ctx, W / 2 - 96 + i * 96, 490, 40, i < G.stars);
    SL.shadowText(ctx, '+' + G.coinBonus + ' coins', W / 2, 600, 34, '#ffd257');
    SL.shadowText(ctx, 'Score ' + G.score, W / 2, 660, 26, 'rgba(255,255,255,.8)');
    SL.shadowText(ctx, 'Level ' + G.levelNum + ' done', W / 2, 710, 24, 'rgba(255,255,255,.6)');
  };

  UI.drawLose = function (ctx) {
    var pw2 = Math.min(600, W - 40);
    panel(ctx, (W - pw2) / 2, 340, pw2, 320, 0.95);
    SL.shadowText(ctx, 'SHOP FLOOR EMPTY', W / 2, 420, 38, '#ffffff');
    SL.shadowText(ctx, 'The belt got away from you.', W / 2, 486, 24, 'rgba(255,255,255,.8)');
    SL.shadowText(ctx, 'Reached ' + SL.Game.placedCount + ' items', W / 2, 542, 24, '#ffe27a');
  };

  UI.drawPause = function (ctx) {
    var pw3 = Math.min(600, W - 40);
    panel(ctx, (W - pw3) / 2, 360, pw3, 540, 0.95);
    SL.shadowText(ctx, 'PAUSED', W / 2, 440, 46, '#ffffff');
    SL.shadowText(ctx, 'Level ' + SL.Game.levelNum, W / 2, 480, 24, 'rgba(255,255,255,.7)');
  };

  UI.drawToast = function (ctx) {
    if (this.toastT <= 0 || !this.toast) return;
    var a = SL.clamp(this.toastT, 0, 1);
    ctx.save();
    ctx.globalAlpha = a;
    SL.roundRect(ctx, W / 2 - 200, 1010, 400, 76, 24);
    ctx.fillStyle = 'rgba(18,24,38,.92)'; ctx.fill();
    SL.shadowText(ctx, this.toast, W / 2, 1050, 26, '#ffffff');
    ctx.restore();
  };

  /* first-level teaching: pulse from the first belt item to its shelf */
  UI.drawFirstHint = function (ctx) {
    var G = SL.Game;
    if (G.levelNum !== 1 || G.placedCount > 0 || G.ended) return;
    var it = null;
    for (var i = 0; i < G.items.length; i++) { if (!G.items[i].fly) { it = G.items[i]; break; } }
    if (!it) return;
    var rk = null;
    for (var r = 0; r < G.racks.length; r++) { if (G.racks[r].item === it.key && !G.racks[r].done) { rk = G.racks[r]; break; } }
    if (!rk) return;
    var t = (this.t * 0.7) % 1;
    var x = SL.lerp(it.x, rk.x + rk.w / 2, t);
    var y = SL.lerp(it.y - 50, rk.y + rk.h * 0.5, t);
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.beginPath(); ctx.arc(x, y, 12, 0, 6.284);
    ctx.fillStyle = '#ffe27a'; ctx.fill();
    ctx.restore();
    SL.shadowText(ctx, 'drag or tap', W / 2, 1120, 24, 'rgba(255,255,255,.85)');
  };

  /* ---------------- input ---------------- */
  UI.hit = function (x, y) {
    for (var i = this.buttons.length - 1; i >= 0; i--) {
      var b = this.buttons[i];
      if (x > b.x && x < b.x + b.w && y > b.y - 6 && y < b.y + b.h + 6) return b;
    }
    return null;
  };

  UI.pointerDown = function (x, y) {
    SL.Sound.init();
    if (this.screen === 'play') {
      if (x > SL.W - 84 && x < SL.W - 22 && y > 22 && y < 84) { this.pause(); return; }
      SL.Game.pointerDown(x, y);
      return;
    }
    var b = this.hit(x, y);
    if (b) { b.press = 1; this.pressed = b; SL.Sound.click(); }
  };

  UI.pointerUp = function (x, y) {
    if (this.screen === 'play') { SL.Game.pointerUp(x, y); return; }
    var b = this.pressed;
    this.pressed = null;
    if (b) {
      b.press = 0;
      var hit = this.hit(x, y);
      if (hit && hit.id === b.id && b.cb) b.cb();
    }
  };

  UI.pointerMove = function (x, y) {
    if (this.screen === 'play') SL.Game.pointerMove(x, y);
  };

  UI.key = function (k) {
    if (k === 'Escape' || k === 'p' || k === 'P') {
      if (this.screen === 'play') this.pause();
      else if (this.screen === 'pause') this.resume();
    }
  };
})();
