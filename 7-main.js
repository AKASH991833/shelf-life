/* Shelf Life - boot, resize, loop, pointer plumbing. */
(function () {
  var SL = window.SL;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d', { alpha: false });
  var view = { scale: 1, ox: 0, oy: 0, dpr: 1 };

  function resize() {
    var cw = window.innerWidth, ch = window.innerHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var designH = 1280;
    var designW = SL.clamp(Math.round(designH * cw / ch), 540, 2200);
    SL.W = designW; SL.H = designH;
    var scale = Math.min(cw / designW, ch / designH);
    var w = Math.round(designW * scale), h = Math.round(designH * scale);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    view.scale = scale; view.dpr = dpr;
    view.ox = 0; view.oy = 0;
    SL.scale = scale;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 120); });

  function toDesign(clientX, clientY) {
    var r = canvas.getBoundingClientRect();
    return {
      x: (clientX - r.left) / r.width * SL.W,
      y: (clientY - r.top) / r.height * 1280
    };
  }

  var active = { id: null };

  function down(e) {
    if (active.id !== null) return;
    var p = toDesign(e.clientX, e.clientY);
    active.id = e.pointerId == null ? 'm' : e.pointerId;
    SL.Sound.init();
    SL.UI.pointerDown(p.x, p.y);
    if (canvas.setPointerCapture && e.pointerId != null) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} }
  }
  function move(e) {
    var p = toDesign(e.clientX, e.clientY);
    SL.UI.pointerMove(p.x, p.y);
  }
  function up(e) {
    var p = toDesign(e.clientX, e.clientY);
    active.id = null;
    SL.UI.pointerUp(p.x, p.y);
  }

  if (window.PointerEvent) {
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  } else {
    canvas.addEventListener('mousedown', function (e) { down(e); });
    canvas.addEventListener('mousemove', function (e) { move(e); });
    window.addEventListener('mouseup', function (e) { up(e); });
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); var t = e.changedTouches[0]; down({ clientX: t.clientX, clientY: t.clientY }); }, { passive: false });
    canvas.addEventListener('touchmove', function (e) { e.preventDefault(); var t = e.changedTouches[0]; move({ clientX: t.clientX, clientY: t.clientY }); }, { passive: false });
    canvas.addEventListener('touchend', function (e) { e.preventDefault(); var t = e.changedTouches[0]; up({ clientX: t.clientX, clientY: t.clientY }); }, { passive: false });
  }
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('keydown', function (e) { SL.UI.key(e.key); });

  /* ---------------- loading + loop ---------------- */
  var boot = { t: 0, ready: false, p: 0 };
  var last = performance.now();
  var started = false;

  function drawLoading(p) {
    var g = ctx.createLinearGradient(0, 0, 0, 1280);
    g.addColorStop(0, '#18324a'); g.addColorStop(1, '#0d1a24');
    ctx.fillStyle = g; ctx.fillRect(0, 0, SL.W, 1280);
    SL.shadowText(ctx, 'SHELF LIFE', SL.W / 2, 580, 72, '#ffffff');
    SL.roundRect(ctx, SL.W / 2 - 200, 660, 400, 22, 11);
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    SL.roundRect(ctx, SL.W / 2 - 200, 660, Math.max(6, 400 * p), 22, 11);
    ctx.fillStyle = '#ffd27a'; ctx.fill();
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    if (!boot.ready) {
      boot.t += dt;
      boot.p = Math.min(1, boot.t / 0.7);
      drawLoading(boot.p);
      if (boot.p >= 1) {
        boot.ready = true;
        SL.Portal.loadingFinished();
        SL.UI.setScreen('menu');
        SL.Profile.load();
        SL.UI.build();
      }
      requestAnimationFrame(frame);
      return;
    }

    if (SL.UI.screen === 'play') SL.Game.update(dt);
    SL.UI.draw(ctx, dt);
    requestAnimationFrame(frame);
  }

  SL.boot = function () {
    resize();
    SL.Profile.load();
    SL.Portal.init(function () {
      started = true;
    });
    requestAnimationFrame(frame);
  };

  /* Attract/demo helper: auto-shelves every item, used for the trailer and QA. */
  SL.autoplay = function (everyMs) {
    var ms = everyMs || 240;
    if (SL._auto) clearInterval(SL._auto);
    SL._auto = setInterval(function () {
      var G = SL.Game;
      if (!G.running) return;
      for (var i = 0; i < G.items.length; i++) {
        var it = G.items[i];
        if (it.fly) continue;
        for (var r = 0; r < G.racks.length; r++) {
          var rk = G.racks[r];
          if (!rk.done && rk.item === it.key) {
            G.items.splice(i, 1);
            G.placeItem(it, rk);
            return;
          }
        }
        return;
      }
    }, ms);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', SL.boot);
  else SL.boot();
})();
