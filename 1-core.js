/* Shelf Life - core utilities, storage and sound */
(function () {
  var SL = (window.SL = window.SL || {});

  SL.W = 720; SL.H = 1280;
  SL.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  SL.lerp = function (a, b, t) { return a + (b - a) * t; };
  SL.rand = function (a, b) { return a + Math.random() * (b - a); };
  SL.randInt = function (a, b) { return Math.floor(a + Math.random() * (b - a + 1)); };
  SL.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
  SL.dist = function (x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); };
  SL.easeOutCubic = function (t) { return 1 - Math.pow(1 - t, 3); };
  SL.easeOutBack = function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  SL.easeInOut = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };

  /* ---------- storage: never throws (incognito, blocked cookies) ---------- */
  var KEY = 'shelflife.save.v1';
  var mem = null;
  SL.store = {
    read: function () {
      if (mem) return mem;
      var d = null;
      try { var raw = window.localStorage.getItem(KEY); if (raw) d = JSON.parse(raw); } catch (e) { d = null; }
      mem = d || null;
      return mem;
    },
    write: function (data) {
      mem = data;
      try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode: keep in memory */ }
    },
    clear: function () {
      mem = null;
      try { window.localStorage.removeItem(KEY); } catch (e) {}
    }
  };

  /* ---------- sound: tiny synth, no audio files ---------- */
  var Sound = (SL.Sound = {
    ctx: null, master: null, muted: false, ready: false,
    init: function () {
      if (this.ctx) { this.resume(); return; }
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.55;
        this.master.connect(this.ctx.destination);
        this.ready = true;
      } catch (e) { this.ready = false; }
    },
    resume: function () { if (this.ctx && this.ctx.state === 'suspended') { try { this.ctx.resume(); } catch (e) {} } },
    setMuted: function (m) { this.muted = !!m; if (this.master) this.master.gain.value = m ? 0 : 0.55; },
    tone: function (freq, dur, type, vol, delay, slideTo) {
      if (!this.ready || this.muted) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var o = this.ctx.createOscillator();
      var g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
      var v = vol == null ? 0.3 : vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.03);
    },
    noise: function (dur, vol, delay, hp) {
      if (!this.ready || this.muted) return;
      var t0 = this.ctx.currentTime + (delay || 0);
      var len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      var buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      var d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2);
      var src = this.ctx.createBufferSource(); src.buffer = buf;
      var f = this.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp || 900;
      var g = this.ctx.createGain(); g.gain.value = vol == null ? 0.12 : vol;
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t0);
    },
    click: function () { this.tone(520, 0.06, 'triangle', 0.16); },
    pickup: function () { this.tone(420, 0.07, 'sine', 0.16, 0, 620); },
    place: function () { this.tone(300, 0.09, 'triangle', 0.2, 0, 200); this.noise(0.06, 0.05, 0, 1600); },
    wrong: function () { this.tone(160, 0.16, 'sawtooth', 0.13, 0, 90); },
    bin: function () { this.noise(0.14, 0.1, 0, 700); this.tone(180, 0.1, 'sine', 0.1, 0.02, 110); },
    coin: function (n) {
      var base = 880 * Math.pow(1.06, Math.min(n || 0, 8));
      this.tone(base, 0.07, 'square', 0.09);
      this.tone(base * 1.5, 0.09, 'square', 0.07, 0.06);
    },
    complete: function (step) {
      var s = step || 0;
      var notes = [523.25, 659.25, 783.99, 1046.5];
      var n = notes[Math.min(s, notes.length - 1)];
      this.tone(n, 0.18, 'sine', 0.22);
      this.tone(n * 1.5, 0.22, 'triangle', 0.1, 0.04);
      this.tone(n * 2, 0.3, 'sine', 0.06, 0.08);
    },
    win: function () {
      var self = this;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
        self.tone(f, 0.3, 'triangle', 0.18, i * 0.09);
      });
      self.tone(1567.98, 0.5, 'sine', 0.12, 0.45);
    },
    lose: function () {
      var self = this;
      [392, 330, 262, 196].forEach(function (f, i) { self.tone(f, 0.28, 'sine', 0.2, i * 0.13); });
    },
    upgrade: function () {
      this.tone(660, 0.12, 'square', 0.1);
      this.tone(990, 0.18, 'square', 0.1, 0.09);
    }
  });
})();
