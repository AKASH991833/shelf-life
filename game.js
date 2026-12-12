/* Shelf Life - gameplay: belt, shelves, sorting, combos, upgrades. */
(function () {
  var SL = window.SL;
  var W = SL.W, H = 1280, COLS = 2;

  /* ---------------- profile ---------------- */
  var DEFAULT = { coins: 0, up: { oil: 0, hearts: 0, staff: 0, charm: 0, space: 0 }, maxLevel: 1, stars: {}, daily: '', muted: false };
  var Profile = (SL.Profile = {
    data: null,
    load: function () {
      var d = SL.store.read();
      var base = JSON.parse(JSON.stringify(DEFAULT));
      if (d) {
        base.coins = d.coins || 0;
        base.maxLevel = d.maxLevel || 1;
        base.stars = d.stars || {};
        base.daily = d.daily || '';
        base.muted = !!d.muted;
        if (d.up) for (var k in base.up) base.up[k] = d.up[k] || 0;
      }
      this.data = base;
      SL.Sound.setMuted(base.muted);
      return base;
    },
    save: function () { SL.store.write(this.data); },
    hearts: function () { return 3 + this.data.up.hearts; },
    speedMul: function () { return Math.pow(0.93, this.data.up.oil); },
    comboWindow: function () { return 2.6 + 0.45 * this.data.up.charm; },
    staffEvery: function () { return this.data.up.staff ? 16 - 3.8 * this.data.up.staff : 0; },
    needBonus: function () { return this.data.up.space; },
    stars: function (n) { return this.data.stars[n] || 0; },
    totalStars: function () { var t = 0; for (var k in this.data.stars) t += this.data.stars[k]; return t; }
  });

  /* ---------------- layout ---------------- */
  var RACK_AREA = { x: 16, y: 196, w: 688, h: 660 };
  var BELT_Y = 972;
  var BIN = { x: 540, y: 1042, w: 158, h: 164 };

  function layout() {
    W = SL.W; H = 1280;
    COLS = SL.clamp(Math.round(W / 340), 2, 4);
    var beltH = 120, beltBottom = 1112;
    BELT_Y = beltBottom - beltH / 2;
    RACK_AREA = { x: 16, y: 200, w: W - 32, h: beltBottom - beltH - 22 - 200 };
    BIN = { x: W - 160, y: beltBottom + 16, w: 140, h: 132 };
  }

  function rackRects(count) {
    var cols = count <= 1 ? 1 : Math.min(COLS, count);
    var rows = Math.ceil(count / cols);
    var gx = 16, gy = 14;
    var w = Math.min(460, (RACK_AREA.w - gx * (cols - 1)) / cols);
    var h = Math.min(252, (RACK_AREA.h - gy * (rows - 1)) / rows);
    var totalW = cols * w + (cols - 1) * gx;
    var x0 = RACK_AREA.x + (RACK_AREA.w - totalW) / 2;
    var totalH = rows * h + (rows - 1) * gy;
    var y0 = RACK_AREA.y + Math.max(0, (RACK_AREA.h - totalH) / 2);
    var out = [];
    for (var i = 0; i < count; i++) {
      var col = i % cols, row = Math.floor(i / cols);
      var inRow = Math.min(cols, count - row * cols);
      var rowW = inRow * w + (inRow - 1) * gx;
      var startX = RACK_AREA.x + (RACK_AREA.w - rowW) / 2;
      out.push({ x: startX + col * (w + gx), y: y0 + row * (h + gy), w: w, h: h });
    }
    return out;
  }

  /* ---------------- state ---------------- */
  var G = (SL.Game = {
    L: null, theme: null, racks: [], items: [], queue: [], frozenIdx: {},
    hearts: 3, coins: 0, score: 0, combo: 0, comboT: 0, mult: 1,
    drag: null, selected: null, particles: [], floats: [], shake: 0,
    time: 0, staffT: 0, idle: 0, hint: 0, running: false, ended: false,
    levelNum: 1, onWin: null, onLose: null, tick: 0,
    stars: 0, heartsLost: 0, placedCount: 0, nextItemId: 1,
    spawnCursor: 0, coinBonus: 0, beltOffset: 0,

    startLevel: function (n) {
      layout();
      this.levelNum = n;
      this.L = SL.rebuildLevel(n);
      this.theme = SL.THEMES[this.L.theme];
      this.hearts = Profile.hearts();
      this.score = 0; this.combo = 0; this.comboT = 0; this.mult = 1;
      this.items = []; this.particles = []; this.floats = [];
      this.drag = null; this.selected = null; this.shake = 0;
      this.time = 0; this.staffT = 0; this.idle = 0; this.hint = 0;
      this.ended = false; this.running = true;
      this.heartsLost = 0; this.placedCount = 0; this.coinBonus = 0;
      this.queue = this.L.queue.slice();
      this.frozenIdx = {};
      var self = this;
      Object.keys(this.L.frozenIdx).forEach(function (k) { self.frozenIdx[k] = true; });
      var rects = rackRects(this.L.racks.length);
      this.racks = this.L.racks.map(function (rk, i) {
        var need = Math.max(2, rk.need - Profile.needBonus());
        return { item: rk.item, need: need, filled: 0, done: false, pop: 0, shake: 0, glow: 0,
                 x: rects[i].x, y: rects[i].y, w: rects[i].w, h: rects[i].h };
      });
      this.spawnCursor = 0;
    },

    spawn: function () {
      if (this.spawnCursor >= this.queue.length) return;
      var key = this.queue[this.spawnCursor];
      this.items.push({
        id: this.nextItemId++, key: key, x: W + 70, y: BELT_Y,
        frozen: !!this.frozenIdx[this.spawnCursor], rot: SL.rand(-0.1, 0.1),
        wob: SL.rand(0, 6.28), fly: null
      });
      this.spawnCursor++;
    },

    slotPos: function (rack, i) {
      var pad = 20;
      var sw = (rack.w - pad * 2) / rack.need;
      return rack.x + pad + sw * i + sw / 2;
    },

    placeItem: function (item, rack) {
      if (rack.done) return false;
      rack.filled++;
      this.placedCount++;
      this.combo++;
      this.comboT = Profile.comboWindow();
      this.mult = Math.min(5, 1 + Math.floor(this.combo / 3));
      var gain = 10 * this.mult;
      this.score += gain;
      var coins = 1;
      var slotX = this.slotPos(rack, rack.filled - 1);
      this.float(slotX, rack.y + 46, '+' + gain, '#ffe27a', 28);
      this.burst(slotX, rack.y + rack.h * 0.55, this.theme.accent, 8);
      SL.Sound.place();
      this.idle = 0;
      if (rack.filled >= rack.need) {
        rack.done = true;
        rack.pop = 0.001;
        var bonus = (4 + rack.need) * this.mult;
        coins += bonus;
        this.score += 50 * this.mult;
        this.float(rack.x + rack.w / 2, rack.y + rack.h * 0.38, '+' + bonus, '#9ff2c0', 32);
        this.burst(rack.x + rack.w / 2, rack.y + rack.h * 0.5, '#ffe27a', 24);
        SL.Sound.complete(Math.min(3, this.combo - 1));
        this.shake = Math.max(this.shake, 4);
      }
      this.coins += coins;
      Profile.data.coins += coins;
      Profile.save();
      this.checkWin();
      return true;
    },

    discard: function (item) {
      SL.Sound.bin();
      this.burst(item.x, item.y, '#8b96a5', 10);
      this.combo = 0; this.mult = 1; this.comboT = 0;
    },

    burst: function (x, y, color, n) {
      for (var i = 0; i < n; i++) {
        var a = SL.rand(0, Math.PI * 2), sp = SL.rand(60, 320);
        this.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90,
          life: SL.rand(0.45, 0.95), max: 0.95, color: color, size: SL.rand(3, 9), rot: SL.rand(0, 6.28) });
      }
    },
    float: function (x, y, text, color, size) {
      this.floats.push({ x: x, y: y, text: text, color: color, size: size || 30, life: 1.0 });
    }
  });

  /* ---------------- update ---------------- */
  G.update = function (dt) {
    if (!this.running) return;
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.tick++;

    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) { this.combo = 0; this.mult = 1; }
    }

    var speed = this.L.speed * Profile.speedMul();
    this.beltOffset = (this.beltOffset + speed * dt) % 64;
    var last = this.items.length ? this.items[this.items.length - 1] : null;
    if (!last || (W + 70 - last.x) > this.L.spacing) this.spawn();

    var keep = [], landed = [];
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.fly) {
        it.fly.t += dt / 0.3;
        var t = SL.clamp(it.fly.t, 0, 1);
        var e = SL.easeOutCubic(t);
        it.x = SL.lerp(it.fly.x0, it.fly.x1, e);
        it.y = SL.lerp(it.fly.y0, it.fly.y1, e) - Math.sin(e * Math.PI) * 44;
        if (t >= 1) { landed.push(it); continue; }
        keep.push(it);
        continue;
      }
      if (this.drag && this.drag.item === it) { keep.push(it); continue; }
      it.x -= speed * dt;
      it.wob += dt * 3;
      if (it.x < -80) {
        this.hearts--;
        this.heartsLost++;
        this.combo = 0; this.mult = 1; this.comboT = 0;
        this.shake = 9;
        SL.Sound.wrong();
        this.float(70, BELT_Y - 70, '-1', '#ff8a8a', 32);
        continue;
      }
      keep.push(it);
    }
    this.items = keep;
    for (var li = 0; li < landed.length; li++) {
      this.placeItem(landed[li], landed[li].fly.rack);
    }
    if (this.hearts <= 0) { this.fail(); return; }

    for (var r = 0; r < this.racks.length; r++) {
      var rk = this.racks[r];
      if (rk.pop > 0) rk.pop = Math.min(1, rk.pop + dt * 2.2);
      if (rk.shake > 0) rk.shake = Math.max(0, rk.shake - dt * 3);
      if (rk.glow > 0) rk.glow = Math.max(0, rk.glow - dt * 2);
    }

    var every = Profile.staffEvery();
    if (every > 0 && !this.ended) {
      this.staffT += dt;
      if (this.staffT >= every) { this.staffT = 0; this.staffAct(); }
    }

    this.idle += dt;
    this.hint = this.idle > 5.5 ? 1 : 0;

    for (var p = this.particles.length - 1; p >= 0; p--) {
      var pa = this.particles[p];
      pa.life -= dt;
      if (pa.life <= 0) { this.particles.splice(p, 1); continue; }
      pa.vy += 900 * dt;
      pa.x += pa.vx * dt; pa.y += pa.vy * dt;
      pa.rot += dt * 6;
    }
    for (var f = this.floats.length - 1; f >= 0; f--) {
      var fl = this.floats[f];
      fl.life -= dt * 0.9;
      fl.y -= 46 * dt;
      if (fl.life <= 0) this.floats.splice(f, 1);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);
    this.checkWin();
  };

  G.staffAct = function () {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.fly || (this.drag && this.drag.item === it)) continue;
      for (var r = 0; r < this.racks.length; r++) {
        var rk = this.racks[r];
        if (rk.done || rk.item !== it.key) continue;
        var slot = this.slotPos(rk, rk.filled);
        it.fly = { t: 0, x0: it.x, y0: it.y, x1: slot, y1: rk.y + rk.h * 0.5, rack: rk };
        this.float(it.x, it.y - 60, 'staff', '#cfe9ff', 20);
        return;
      }
    }
  };

  G.checkWin = function () {
    if (this.ended) return;
    var allDone = this.racks.every(function (r) { return r.done; });
    var queueEmpty = this.spawnCursor >= this.queue.length;
    if (allDone && queueEmpty && this.items.length === 0) this.win();
  };

  G.win = function () {
    this.ended = true; this.running = false;
    var lost = this.heartsLost;
    this.stars = lost === 0 ? 3 : lost === 1 ? 2 : 1;
    var key = this.levelNum;
    if (this.stars > Profile.stars(key)) Profile.data.stars[key] = this.stars;
    if (this.levelNum + 1 > Profile.data.maxLevel && this.levelNum < 40) Profile.data.maxLevel = this.levelNum + 1;
    var bonusCoins = 8 * this.stars;
    Profile.data.coins += bonusCoins;
    this.coinBonus = bonusCoins;
    Profile.save();
    SL.Sound.win();
    for (var i = 0; i < 44; i++) this.burst(SL.rand(120, 600), SL.rand(280, 720), i % 2 ? '#ffe27a' : '#9ff2c0', 1);
    if (this.onWin) this.onWin(this.stars, bonusCoins);
  };

  G.fail = function () {
    this.ended = true; this.running = false;
    this.drag = null; this.selected = null;
    SL.Sound.lose();
    if (this.onLose) this.onLose();
  };

  /* ---------------- input ---------------- */
  G.itemAt = function (x, y) {
    var best = null, bestD = 1e9;
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.fly) continue;
      var d = SL.dist(x, y, it.x, it.y);
      if (d < 76 && d < bestD) { bestD = d; best = it; }
    }
    return best;
  };
  G.rackAt = function (x, y) {
    for (var i = 0; i < this.racks.length; i++) {
      var rk = this.racks[i];
      if (rk.done) continue;
      if (x > rk.x - 10 && x < rk.x + rk.w + 10 && y > rk.y - 10 && y < rk.y + rk.h + 10) return rk;
    }
    return null;
  };
  G.inBin = function (x, y) { return x > BIN.x && x < BIN.x + BIN.w && y > BIN.y && y < BIN.y + BIN.h; };

  G.pointerDown = function (x, y) {
    if (!this.running) return false;
    var it = this.itemAt(x, y);
    if (it) {
      if (it.frozen) {
        it.frozen = false;
        SL.Sound.noise(0.12, 0.14, 0, 1200);
        this.burst(it.x, it.y, '#bfe6f7', 14);
        this.float(it.x, it.y - 64, 'Cracked', '#bfe6f7', 22);
      }
      this.drag = { item: it, ox: x - it.x, oy: y - it.y, sx: x, sy: y, moved: false };
      this.selected = it;
      SL.Sound.pickup();
      this.idle = 0;
      return true;
    }
    if (this.selected) {
      var rk = this.rackAt(x, y);
      if (rk) {
        var sel = this.selected;
        if (rk.item === sel.key) {
          this.items = this.items.filter(function (v) { return v !== sel; });
          this.selected = null; this.drag = null;
          this.placeItem(sel, rk);
        } else {
          rk.shake = 1;
          this.combo = 0; this.mult = 1; this.comboT = 0;
          SL.Sound.wrong();
          this.float(rk.x + rk.w / 2, rk.y + 30, 'Wrong shelf', '#ffb3b3', 22);
          this.selected = null;
        }
        return true;
      }
      if (this.inBin(x, y)) {
        var d = this.selected;
        this.items = this.items.filter(function (v) { return v !== d; });
        this.discard(d);
        this.selected = null; this.drag = null;
        return true;
      }
      this.selected = null;
    }
    return false;
  };

  G.pointerMove = function (x, y) {
    if (!this.drag) return;
    var d = this.drag;
    if (!d.moved && SL.dist(x, y, d.sx, d.sy) > 10) d.moved = true;
    d.item.x = SL.clamp(x - d.ox, 24, W - 24);
    d.item.y = SL.clamp(y - d.oy, 110, H - 60);
  };

  G.pointerUp = function (x, y) {
    if (!this.drag) return;
    var d = this.drag, it = d.item;
    this.drag = null;
    if (!d.moved) return;
    var rk = this.rackAt(x, y);
    if (rk && rk.item === it.key) {
      this.items = this.items.filter(function (v) { return v !== it; });
      this.selected = null;
      this.placeItem(it, rk);
      return;
    }
    if (rk) {
      rk.shake = 1;
      this.combo = 0; this.mult = 1; this.comboT = 0;
      SL.Sound.wrong();
      this.float(rk.x + rk.w / 2, rk.y + 30, 'Wrong shelf', '#ffb3b3', 22);
      this.returnToBelt(it);
      return;
    }
    if (this.inBin(x, y)) {
      this.items = this.items.filter(function (v) { return v !== it; });
      this.discard(it);
      this.selected = null;
      return;
    }
    this.returnToBelt(it);
  };

  G.returnToBelt = function (it) {
    it.y = BELT_Y;
    it.x = SL.clamp(it.x, 40, W - 40);
    if (this.selected === it) this.selected = null;
  };

  /* ---------------- drawing ---------------- */
  G.draw = function (ctx) {
    if (!this.L) return;
    layout();
    var sh = this.shake;
    ctx.save();
    if (sh > 0.2) ctx.translate(SL.rand(-sh, sh), SL.rand(-sh, sh));
    this.drawBackground(ctx);
    this.drawRacks(ctx);
    this.drawBelt(ctx);
    this.drawBin(ctx);
    this.drawItems(ctx);
    this.drawTopBar(ctx);
    this.drawFloats(ctx);
    this.drawParticles(ctx);
    ctx.restore();
  };

  G.drawBackground = function (ctx) {
    var th = this.theme;
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, th.wall);
    g.addColorStop(0.6, th.wall2);
    g.addColorStop(1, th.floor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.13;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    for (var x = 0; x <= W; x += 72) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 800); ctx.stroke(); }
    for (var y = 44; y <= 800; y += 72) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.restore();

    ctx.fillStyle = 'rgba(0,0,0,.12)';
    ctx.fillRect(0, 806, W, H - 806);
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 4;
    for (var fx = -240; fx < W + 240; fx += 120) {
      ctx.beginPath(); ctx.moveTo(fx, 816); ctx.lineTo(fx + 90, H); ctx.stroke();
    }
    ctx.restore();
  };

  G.drawTopBar = function (ctx) {
    SL.roundRect(ctx, 20, 22, 150, 62, 18);
    ctx.fillStyle = 'rgba(16,24,40,.58)'; ctx.fill();
    SL.shadowText(ctx, 'LEVEL ' + this.levelNum, 95, 54, 27, '#ffffff');

    SL.roundRect(ctx, 184, 22, 148, 62, 18);
    ctx.fillStyle = 'rgba(16,24,40,.58)'; ctx.fill();
    ctx.beginPath(); ctx.arc(216, 53, 15, 0, 6.284);
    ctx.fillStyle = '#ffd257'; ctx.fill();
    ctx.strokeStyle = '#c99a1e'; ctx.lineWidth = 3; ctx.stroke();
    SL.shadowText(ctx, String(Profile.data.coins), 244, 54, 26, '#ffffff', 'left');

    var total = Profile.hearts();
    for (var i = 0; i < total; i++) this.heart(ctx, W - 118 - (total - 1 - i) * 44, 52, 16, i < this.hearts);

    SL.roundRect(ctx, W - 84, 22, 62, 62, 18);
    ctx.fillStyle = 'rgba(16,24,40,.58)'; ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(W - 66, 38, 9, 30);
    ctx.fillRect(W - 48, 38, 9, 30);

    if (this.combo > 1) {
      var p = SL.clamp(this.comboT / Profile.comboWindow(), 0, 1);
      SL.roundRect(ctx, 20, 100, 310, 56, 16);
      ctx.fillStyle = 'rgba(16,24,40,.5)'; ctx.fill();
      SL.roundRect(ctx, 26, 140, 298 * p, 9, 4);
      ctx.fillStyle = '#ffd257'; ctx.fill();
      SL.shadowText(ctx, 'COMBO x' + this.mult, 42, 124, 26, '#ffe27a', 'left');
      SL.shadowText(ctx, this.combo + ' in a row', 306, 124, 19, 'rgba(255,255,255,.85)', 'right');
    }
  };

  G.heart = function (ctx, x, y, s, full) {
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.75);
    ctx.bezierCurveTo(-s * 1.35, -s * 0.25, -s * 0.62, -s * 1.15, 0, -s * 0.42);
    ctx.bezierCurveTo(s * 0.62, -s * 1.15, s * 1.35, -s * 0.25, 0, s * 0.75);
    ctx.closePath();
    ctx.fillStyle = full ? '#ff5d6c' : 'rgba(255,255,255,.20)';
    ctx.fill();
    ctx.strokeStyle = full ? '#b52b3a' : 'rgba(255,255,255,.35)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  };

  G.drawRacks = function (ctx) {
    var th = this.theme;
    for (var i = 0; i < this.racks.length; i++) {
      var rk = this.racks[i];
      var sx = rk.shake > 0 ? Math.sin(rk.shake * 34) * rk.shake * 8 : 0;
      ctx.save();
      ctx.translate(sx, 0);

      if (rk.done) {
        var k = SL.clamp(rk.pop, 0, 1);
        ctx.globalAlpha = 1 - k * 0.9;
        ctx.translate(rk.x + rk.w / 2, rk.y + rk.h / 2);
        ctx.scale(1 + k * 0.18, 1 + k * 0.18);
        ctx.translate(-(rk.x + rk.w / 2), -(rk.y + rk.h / 2));
      }

      /* panel */
      ctx.save();
      ctx.shadowColor = 'rgba(20,30,50,.18)';
      ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
      SL.roundRect(ctx, rk.x, rk.y, rk.w, rk.h, 20);
      ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.fill();
      ctx.restore();
      SL.roundRect(ctx, rk.x, rk.y, rk.w, rk.h, 20);
      ctx.strokeStyle = 'rgba(42,36,56,.18)'; ctx.lineWidth = 3; ctx.stroke();

      /* header tag */
      SL.roundRect(ctx, rk.x + 14, rk.y + 12, rk.w - 28, 34, 12);
      ctx.fillStyle = th.panel; ctx.fill();
      SL.shadowText(ctx, SL.ITEMS[rk.item].n.toUpperCase(), rk.x + rk.w / 2, rk.y + 30, 20, '#ffffff');

      /* slots */
      var pad = 20;
      var sw = (rk.w - pad * 2) / rk.need;
      var size = Math.min(118, sw * 0.84, rk.h * 0.56);
      for (var s = 0; s < rk.need; s++) {
        var cx = this.slotPos(rk, s);
        var cy = rk.y + rk.h * 0.52;
        SL.roundRect(ctx, cx - sw / 2 + 6, cy - size * 0.62, sw - 12, size * 1.2, 14);
        ctx.fillStyle = 'rgba(42,36,56,.07)'; ctx.fill();
        ctx.setLineDash([8, 7]);
        ctx.strokeStyle = 'rgba(42,36,56,.22)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.setLineDash([]);
        if (s < rk.filled) {
          SL.drawItem(ctx, rk.item, cx, cy, size, 1);
        } else {
          SL.drawItem(ctx, rk.item, cx, cy, size, 0.26);
        }
      }

      /* shelf board */
      SL.roundRect(ctx, rk.x + 8, rk.y + rk.h - 26, rk.w - 16, 16, 6);
      ctx.fillStyle = th.shelfDark; ctx.fill();
      SL.roundRect(ctx, rk.x + 8, rk.y + rk.h - 30, rk.w - 16, 10, 5);
      ctx.fillStyle = th.shelf; ctx.fill();

      /* hint glow */
      if (this.hint && this.racks[i] === this.hintRack()) {
        SL.roundRect(ctx, rk.x - 4, rk.y - 4, rk.w + 8, rk.h + 8, 24);
        ctx.strokeStyle = 'rgba(255,226,122,' + (0.45 + 0.35 * Math.sin(this.time * 6)) + ')';
        ctx.lineWidth = 6; ctx.stroke();
      }
      ctx.restore();
    }
  };

  G.hintRack = function () {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.fly) continue;
      for (var r = 0; r < this.racks.length; r++) {
        var rk = this.racks[r];
        if (!rk.done && rk.item === it.key) return rk;
      }
      return null;
    }
    return null;
  };

  G.drawBelt = function (ctx) {
    var top = BELT_Y - 58, hgt = 116;
    SL.roundRect(ctx, -20, top, W + 40, hgt, 26);
    ctx.fillStyle = '#2f3547'; ctx.fill();
    SL.roundRect(ctx, -20, top + 8, W + 40, hgt - 16, 18);
    ctx.fillStyle = '#3d455a'; ctx.fill();

    ctx.save();
    ctx.beginPath();
    SL.roundRect(ctx, -20, top + 8, W + 40, hgt - 16, 18);
    ctx.clip();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = '#5b657e';
    ctx.lineWidth = 7;
    for (var x = -80 - this.beltOffset; x < W + 80; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, top + 18);
      ctx.lineTo(x - 26, top + hgt - 18);
      ctx.stroke();
    }
    ctx.restore();

    /* rollers */
    ctx.fillStyle = '#1d2233';
    ctx.fillRect(-10, top + hgt - 14, W + 20, 12);
    ctx.fillRect(-10, top, W + 20, 10);
  };

  G.drawBin = function (ctx) {
    var b = BIN;
    var near = this.drag && this.drag.moved && this.inBin(this.drag.item.x, this.drag.item.y);
    SL.roundRect(ctx, b.x, b.y, b.w, b.h, 22);
    ctx.fillStyle = near ? 'rgba(224,87,79,.85)' : 'rgba(26,32,48,.55)';
    ctx.fill();
    ctx.strokeStyle = near ? '#ffd0cb' : 'rgba(255,255,255,.25)';
    ctx.lineWidth = 4; ctx.stroke();

    /* bin icon */
    ctx.save();
    ctx.translate(b.x + b.w / 2, b.y + 58);
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    SL.roundRect(ctx, -26, -22, 52, 10, 4); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, -8); ctx.lineTo(18, -8); ctx.lineTo(13, 30); ctx.lineTo(-13, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(26,32,48,.5)';
    ctx.fillRect(-7, -2, 4, 26);
    ctx.fillRect(3, -2, 4, 26);
    ctx.restore();
    SL.shadowText(ctx, 'BIN', b.x + b.w / 2, b.y + 122, 22, '#ffffff');
  };

  G.drawItems = function (ctx) {
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      var isDrag = this.drag && this.drag.item === it;
      var size = isDrag ? 108 : 92;
      SL.itemShadow(ctx, it.x, it.y + 6, size);
      ctx.save();
      if (!isDrag) ctx.translate(0, Math.sin(it.wob) * 2.5);
      SL.drawItem(ctx, it.key, it.x, it.y, size, 1, it.rot);
      ctx.restore();
      if (it.frozen) {
        SL.roundRect(ctx, it.x - 44, it.y - 44, 88, 88, 20);
        ctx.fillStyle = 'rgba(191,230,247,.55)'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(it.x - 30, it.y - 10); ctx.lineTo(it.x - 6, it.y - 2);
        ctx.lineTo(it.x - 18, it.y + 18); ctx.lineTo(it.x + 6, it.y + 26);
        ctx.stroke();
      }
      if (this.selected === it && !isDrag) {
        ctx.beginPath();
        ctx.arc(it.x, it.y, 54, 0, 6.284);
        ctx.strokeStyle = 'rgba(255,226,122,' + (0.6 + 0.3 * Math.sin(this.time * 8)) + ')';
        ctx.lineWidth = 5; ctx.stroke();
      }
    }
  };

  G.drawFloats = function (ctx) {
    for (var i = 0; i < this.floats.length; i++) {
      var f = this.floats[i];
      ctx.save();
      ctx.globalAlpha = SL.clamp(f.life, 0, 1);
      SL.shadowText(ctx, f.text, f.x, f.y, f.size, f.color);
      ctx.restore();
    }
  };

  G.drawParticles = function (ctx) {
    for (var i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      ctx.save();
      ctx.globalAlpha = SL.clamp(p.life / p.max, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
  };
})();
