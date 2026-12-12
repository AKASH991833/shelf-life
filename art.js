/* Shelf Life - vector art. Everything is drawn, nothing is downloaded. */
(function () {
  var SL = window.SL;
  var OUT = '#2a2438';

  function c(x, y, r, f) { return { k: 'c', x: x, y: y, r: r, f: f }; }
  function e(x, y, rx, ry, f, rot) { return { k: 'e', x: x, y: y, rx: rx, ry: ry, f: f, rot: rot || 0 }; }
  function r(x, y, w, h, rad, f, rot) { return { k: 'r', x: x, y: y, w: w, h: h, rad: rad, f: f, rot: rot || 0 }; }
  function p(pts, f) { return { k: 'p', pts: pts, f: f }; }
  function l(x1, y1, x2, y2, w, f) { return { k: 'l', x1: x1, y1: y1, x2: x2, y2: y2, w: w, f: f }; }
  var HI = 'rgba(255,255,255,.30)';
  var HI2 = 'rgba(255,255,255,.16)';
  var DARK = 'rgba(0,0,0,.14)';

  SL.THEMES = {
    grocery: { name: 'Fresh Market', wall: '#d9f2e3', wall2: '#bfe7d1', floor: '#7fbf9a', shelf: '#e8b878', shelfDark: '#c08f52', accent: '#2f9e63', panel: '#1f6b45', ink: '#123b28' },
    pharmacy: { name: 'Corner Chemist', wall: '#e2f0f7', wall2: '#c8e3f0', floor: '#8fb8cf', shelf: '#f2f6fa', shelfDark: '#c6d5e2', accent: '#1f8fb8', panel: '#155e7d', ink: '#0f3346' },
    hardware: { name: 'Tool Shed', wall: '#f7e6d2', wall2: '#eed3b4', floor: '#b98d63', shelf: '#c9a06b', shelfDark: '#9a744a', accent: '#d97a2b', panel: '#8a4a17', ink: '#432312' },
    bakery: { name: 'Morning Bake', wall: '#fbeedb', wall2: '#f6dfc2', floor: '#cf9c6d', shelf: '#d9a86e', shelfDark: '#ab7c48', accent: '#c96a3c', panel: '#7d3f22', ink: '#3f2012' },
    stationery: { name: 'Paper & Pen', wall: '#e9e6fb', wall2: '#d5d0f4', floor: '#9a92cf', shelf: '#c9c2ee', shelfDark: '#9d94d3', accent: '#6b5bd6', panel: '#423a94', ink: '#241f5c' }
  };

  var ITEMS = {
    /* ---- grocery ---- */
    apple: { t: 'grocery', n: 'Apple', s: [c(0, 6, 35, '#e04b42'), p([[-2, -26], [6, -42], [16, -38], [10, -24]], '#4f8a3d'), r(-3, -40, 6, 16, 3, '#6b4a2f'), e(-13, -6, 11, 7, HI)] },
    milk: { t: 'grocery', n: 'Milk', s: [p([[-30, -18], [0, -40], [30, -18], [30, 38], [-30, 38]], '#fdfdfd'), r(-30, -6, 60, 20, 2, '#4f8fd6'), e(-16, 6, 8, 10, HI2), p([[-30, -18], [0, -40], [30, -18]], '#e8eef5')] },
    bread: { t: 'grocery', n: 'Bread', s: [r(-34, -12, 68, 48, 18, '#e2a45c'), p([[-34, -12], [-26, -34], [26, -34], [34, -12]], '#f0bb74'), l(-16, -4, -16, 26, 4, '#c8863f'), l(0, -8, 0, 28, 4, '#c8863f'), l(16, -4, 16, 26, 4, '#c8863f'), e(-18, -20, 9, 5, HI2)] },
    carrot: { t: 'grocery', n: 'Carrot', s: [p([[-15, -16], [15, -16], [2, 42]], '#e8792b'), p([[-15, -16], [-4, -10], [-2, 40]], '#f59a4b'), p([[-8, -16], [-16, -42], [-2, -30]], '#4f8a3d'), p([[6, -16], [10, -44], [18, -28]], '#5f9c48'), p([[-2, -16], [-6, -40], [4, -30]], '#3f7a32'), l(-6, 6, 4, 10, 3, '#b9581c'), l(-4, 20, 4, 24, 3, '#b9581c')] },
    bottle: { t: 'grocery', n: 'Water', s: [r(-16, -12, 32, 52, 10, '#bfe6f7'), r(-10, -34, 20, 24, 6, '#8ec9e8'), r(-12, -44, 24, 12, 5, '#3f7fb0'), r(-16, 4, 32, 16, 3, '#eef7ff'), e(-8, 12, 5, 7, HI)] },
    cheese: { t: 'grocery', n: 'Cheese', s: [p([[-34, 26], [-34, 2], [10, -34], [34, -34], [34, 26]], '#f2c14e'), p([[-34, 2], [10, -34], [34, -34], [34, -12], [-10, -2]], '#ffd76e'), c(-12, 10, 7, '#e2a92f'), c(12, 14, 5, '#e2a92f'), c(20, -4, 6, '#e2a92f')] },
    /* ---- pharmacy ---- */
    pills: { t: 'pharmacy', n: 'Pills', s: [r(-22, -6, 44, 44, 9, '#f7fafc'), r(-26, -32, 52, 20, 7, '#1f8fb8'), r(-18, 4, 36, 22, 4, '#dbeaf3'), l(-10, 10, 10, 10, 3, '#8fbcd0'), l(-10, 18, 4, 18, 3, '#8fbcd0'), e(-14, -2, 7, 4, HI2)] },
    blister: { t: 'pharmacy', n: 'Tablets', s: [r(-32, -28, 64, 56, 8, '#ffffff'), c(-16, -10, 11, '#e8eef2'), c(16, -10, 11, '#e8eef2'), c(-16, 12, 11, '#e8eef2'), c(16, 12, 11, '#e8eef2'), c(-16, -10, 7, '#d3dde4'), c(16, 12, 7, '#d3dde4'), r(-32, -28, 64, 12, 6, '#1f8fb8')] },
    syrup: { t: 'pharmacy', n: 'Syrup', s: [r(-20, -16, 40, 56, 12, '#c96a86'), r(-13, -34, 26, 20, 6, '#8e4257'), r(-16, -44, 32, 12, 4, '#e0e6ea'), r(-20, 6, 40, 20, 4, '#f2e8ea'), l(-6, -6, 6, -6, 3, '#f7d6de'), l(-6, 4, 6, 4, 3, '#f7d6de')] },
    tube: { t: 'pharmacy', n: 'Ointment', s: [p([[-22, 30], [22, 30], [18, -22], [-18, -22]], '#f4f7f9'), r(-12, -40, 24, 20, 4, '#1f8fb8'), r(-24, 26, 48, 12, 5, '#dfe7ec'), l(-8, 0, 8, 0, 4, '#c3d3dc'), l(-8, 12, 8, 12, 4, '#c3d3dc')] },
    box: { t: 'pharmacy', n: 'Plasters', s: [r(-34, -24, 68, 48, 6, '#ffffff'), r(-34, -24, 68, 16, 6, '#e0574f'), r(-6, -8, 12, 26, 3, '#e0574f'), r(-16, 2, 32, 10, 3, '#e0574f'), l(-24, 12, 24, 12, 3, '#e3eaee')] },
    flask: { t: 'pharmacy', n: 'Tonic', s: [p([[-14, -30], [14, -30], [14, 0], [30, 30], [-30, 30], [-14, 0]], '#d8eef7'), r(-16, -42, 32, 14, 4, '#1f8fb8'), p([[-26, 16], [26, 16], [30, 30], [-30, 30]], '#7fc9e0'), c(0, 8, 5, '#ffffff'), e(-8, 22, 8, 4, HI2)] },
    /* ---- hardware ---- */
    hammer: { t: 'hardware', n: 'Hammer', s: [r(-6, -10, 12, 52, 5, '#c08a55'), r(-34, -34, 68, 26, 8, '#8d97a6'), r(-34, -34, 20, 26, 6, '#6f7a89'), r(-30, -30, 60, 8, 4, '#b3bcc8'), l(-2, 20, 2, 40, 3, '#8e5f38')] },
    screwdriver: { t: 'hardware', n: 'Screwdriver', s: [r(-10, -12, 20, 46, 9, '#e0574f'), r(-8, -34, 16, 26, 6, '#c9d1da'), p([[-4, -34], [4, -34], [0, -46]], '#aab4c0'), l(-4, 0, 4, 0, 3, '#f6b6b2'), l(-4, 12, 4, 12, 3, '#f6b6b2')] },
    wrench: { t: 'hardware', n: 'Wrench', s: [p([[-11, 44], [-11, -6], [-26, -20], [-26, -38], [-14, -46], [-5, -32], [5, -32], [14, -46], [26, -38], [26, -20], [11, -6], [11, 44]], '#9aa5b4'), p([[-5, 38], [5, 38], [5, 30], [-5, 30]], '#2a2438'), e(-4, -18, 8, 20, HI2)] },
    bolt: { t: 'hardware', n: 'Bolt', s: [p([[0, -38], [33, -19], [33, 19], [0, 38], [-33, 19], [-33, -19]], '#b8c0cb'), p([[0, -26], [23, -13], [23, 13], [0, 26], [-23, 13], [-23, -13]], '#8d97a6'), c(0, 0, 13, '#2a2438'), c(0, 0, 9, '#4a5464'), e(-14, -16, 8, 5, HI)] },
    paint: { t: 'hardware', n: 'Paint', s: [r(-30, -24, 60, 56, 8, '#d9782f'), r(-32, -34, 64, 16, 6, '#b8c0cb'), r(-26, -28, 52, 10, 4, '#e8955a'), l(-30, -34, -30, -20, 4, '#9aa5b4'), l(30, -34, 30, -20, 4, '#9aa5b4'), e(-14, 0, 8, 14, HI2), r(-22, 24, 44, 8, 4, '#b8611f')] },
    tape: { t: 'hardware', n: 'Tape', s: [c(0, 0, 36, '#c9d1da'), c(0, 0, 18, '#2a2438'), c(0, 0, 14, '#e9eef4'), c(0, 0, 4, '#2a2438'), e(-12, -14, 12, 6, HI2), r(18, -34, 14, 10, 3, '#f2c14e')] },
    /* ---- bakery ---- */
    croissant: { t: 'bakery', n: 'Croissant', s: [p([[-38, 12], [-30, -12], [-10, -24], [10, -24], [30, -12], [38, 12], [22, 18], [10, 6], [0, 16], [-10, 6], [-22, 18]], '#e0a353'), p([[-22, -14], [-8, -22], [8, -22], [22, -14], [16, -4], [0, 2], [-16, -4]], '#f0bd74'), l(-14, 2, -6, 12, 3, '#c2863c'), l(0, 4, 0, 14, 3, '#c2863c'), l(14, 2, 6, 12, 3, '#c2863c')] },
    donut: { t: 'bakery', n: 'Donut', s: [c(0, 0, 36, '#d98f4f'), c(0, 0, 26, '#f6b8c8'), c(0, 0, 12, '#2a2438'), c(0, 0, 9, '#132038'), c(-16, -14, 4, '#f2e14e'), c(10, -18, 4, '#8ed4e8'), c(18, 8, 4, '#f2e14e'), c(-8, 16, 4, '#8ed4e8'), e(-14, -18, 12, 6, HI2)] },
    cupcake: { t: 'bakery', n: 'Cupcake', s: [p([[-26, 0], [26, 0], [18, 36], [-18, 36]], '#e0b980'), p([[-28, 0], [-18, -18], [0, -12], [18, -18], [28, 0]], '#f6b8c8'), c(-8, -18, 8, '#f9cdd7'), c(8, -18, 8, '#f9cdd7'), c(0, -26, 8, '#f9cdd7'), c(0, -36, 6, '#e0574f'), l(-12, 10, -12, 28, 3, '#c99a5c'), l(0, 10, 0, 28, 3, '#c99a5c'), l(12, 10, 12, 28, 3, '#c99a5c')] },
    cakeslice: { t: 'bakery', n: 'Cake', s: [p([[-32, 34], [32, 34], [10, -30], [-10, -30]], '#f3d9b0'), p([[-32, 34], [32, 34], [30, 22], [-30, 22]], '#e0b980'), p([[-32, 22], [32, 22], [12, -18], [-12, -18]], '#f6b8c8'), c(0, -34, 7, '#e0574f'), l(-6, 8, 6, 8, 3, '#d9b184'), l(-4, 0, 4, 0, 3, '#d9b184')] },
    baguette: { t: 'bakery', n: 'Baguette', s: [e(0, 4, 40, 20, '#dfa963', -18), e(0, 2, 34, 14, '#f0bd74', -18), l(-18, -6, -8, 4, 4, '#c2863c'), l(-2, -2, 8, 8, 4, '#c2863c'), l(14, 2, 24, 12, 4, '#c2863c')] },
    cookie: { t: 'bakery', n: 'Cookie', s: [c(0, 0, 36, '#d9a464'), c(-12, -12, 6, '#6b4a2f'), c(12, -8, 5, '#6b4a2f'), c(4, 14, 6, '#6b4a2f'), c(-18, 10, 4, '#6b4a2f'), c(18, 16, 4, '#6b4a2f'), e(-14, -18, 12, 6, HI2)] },
    /* ---- stationery ---- */
    pencil: { t: 'stationery', n: 'Pencil', s: [r(-10, -32, 20, 52, 3, '#f2c14e'), r(-10, 20, 20, 10, 2, '#f0e0c0'), p([[-10, 30], [10, 30], [0, 44]], '#e0b980'), p([[-3, 38], [3, 38], [0, 44]], '#2a2438'), r(-10, -40, 20, 10, 3, '#e0574f'), l(-4, -24, 4, -24, 3, '#d9a63a'), l(-4, -8, 4, -8, 3, '#d9a63a')] },
    notebook: { t: 'stationery', n: 'Notebook', s: [r(-28, -34, 56, 68, 5, '#6b5bd6'), r(-20, -30, 44, 60, 3, '#ffffff'), l(-16, -16, 16, -16, 3, '#c9c2ee'), l(-16, -4, 16, -4, 3, '#c9c2ee'), l(-16, 8, 10, 8, 3, '#c9c2ee'), c(-24, -24, 3, '#f2f4f8'), c(-24, -8, 3, '#f2f4f8'), c(-24, 8, 3, '#f2f4f8'), c(-24, 24, 3, '#f2f4f8')] },
    eraser: { t: 'stationery', n: 'Eraser', s: [r(-30, -16, 60, 34, 6, '#f6b8c8'), r(-30, 4, 60, 14, 6, '#f2f4f8'), r(-24, -20, 48, 8, 4, 'rgba(255,255,255,.5)'), l(-14, 0, 14, 0, 3, '#e0a0b4')] },
    ruler: { t: 'stationery', n: 'Ruler', s: [r(-36, -18, 72, 30, 4, '#f2d98e'), l(-28, -18, -28, -6, 3, '#c9a94e'), l(-16, -18, -16, -6, 3, '#c9a94e'), l(-4, -18, -4, -6, 3, '#c9a94e'), l(8, -18, 8, -6, 3, '#c9a94e'), l(20, -18, 20, -6, 3, '#c9a94e'), l(-28, 4, -16, 4, 3, '#c9a94e'), l(-4, 4, 8, 4, 3, '#c9a94e'), r(-36, -18, 72, 6, 3, 'rgba(255,255,255,.35)')] },
    glue: { t: 'stationery', n: 'Glue', s: [r(-16, -18, 32, 52, 8, '#f2f4f8'), r(-18, -32, 36, 18, 6, '#6b5bd6'), r(-12, -22, 24, 8, 3, '#e9e6fb'), r(-16, 4, 32, 14, 3, '#6b5bd6'), e(-6, 12, 5, 8, HI)] },
    crayon: { t: 'stationery', n: 'Crayon', s: [r(-9, -30, 18, 50, 4, '#4fb8a8'), p([[-9, 20], [9, 20], [0, 40]], '#4fb8a8'), r(-9, -34, 18, 12, 3, '#2f8f80'), r(-9, -10, 18, 20, 2, '#e9e6fb'), l(-4, -4, 4, -4, 3, '#4fb8a8'), l(-4, 4, 4, 4, 3, '#4fb8a8')] }
  };
  SL.ITEMS = ITEMS;

  function path(ctx, s) {
    ctx.beginPath();
    if (s.k === 'c') ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    else if (s.k === 'e') ctx.ellipse(s.x, s.y, s.rx, s.ry, s.rot || 0, 0, Math.PI * 2);
    else if (s.k === 'r') {
      var rad = Math.min(s.rad || 0, Math.abs(s.w) / 2, Math.abs(s.h) / 2);
      ctx.roundRect ? ctx.roundRect(s.x, s.y, s.w, s.h, rad) : ctx.rect(s.x, s.y, s.w, s.h);
    } else if (s.k === 'p') {
      ctx.moveTo(s.pts[0][0], s.pts[0][1]);
      for (var i = 1; i < s.pts.length; i++) ctx.lineTo(s.pts[i][0], s.pts[i][1]);
      ctx.closePath();
    } else if (s.k === 'l') {
      ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2);
    }
  }

  function paint(ctx, shapes, scale, alpha) {
    ctx.save();
    ctx.scale(scale, scale);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (var i = 0; i < shapes.length; i++) {
      var s = shapes[i];
      ctx.globalAlpha = alpha == null ? 1 : alpha;
      if (s.k === 'l') {
        ctx.strokeStyle = s.f; ctx.lineWidth = s.w; path(ctx, s); ctx.stroke();
      } else {
        ctx.fillStyle = s.f; path(ctx, s); ctx.fill();
        if (alpha == null || alpha > 0.5) { ctx.strokeStyle = OUT; ctx.lineWidth = 3.6; ctx.stroke(); }
      }
    }
    ctx.restore();
  }
  SL.paint = paint;

  SL.drawItem = function (ctx, key, x, y, size, alpha, rot) {
    var it = ITEMS[key]; if (!it) return;
    var s = (size / 100);
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    paint(ctx, it.s, s, alpha);
    ctx.restore();
  };

  /* Soft drop shadow under an item */
  SL.itemShadow = function (ctx, x, y, size) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(x, y + size * 0.42, size * 0.34, size * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  SL.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }
  };

  SL.shadowText = function (ctx, text, x, y, size, color, align, weight) {
    ctx.save();
    ctx.font = (weight || '800') + ' ' + size + 'px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif';
    ctx.textAlign = align || 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.28)';
    ctx.fillText(text, x, y + Math.max(2, size * 0.06));
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
    ctx.restore();
  };
})();
