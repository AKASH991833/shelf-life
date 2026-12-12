/* Shelf Life - portal adapter.
   One thin interface; Poki is wired, CrazyGames sits behind the same calls.
   Every call is a no-op when the SDK is absent (local, GitHub Pages, ad blockers). */
(function () {
  var SL = window.SL;
  var playing = false;
  var enabled = false;

  var Portal = (SL.Portal = {
    name: 'web',
    adsAvailable: false,

    init: function (done) {
      var self = this;
      var finish = function () { enabled = true; done && done(); };
      if (window.PokiSDK && typeof window.PokiSDK.init === 'function') {
        this.name = 'poki';
        this.adsAvailable = true;
        try {
          window.PokiSDK.init().then(function () {
            try { window.PokiSDK.setDebug && window.PokiSDK.setDebug(false); } catch (e) {}
            finish();
          }).catch(function () { finish(); });
        } catch (e) { finish(); }
        return;
      }
      if (window.CrazyGames && window.CrazyGames.SDK) {
        this.name = 'crazygames';
        this.adsAvailable = true;
        try {
          window.CrazyGames.SDK.init().then(finish).catch(finish);
        } catch (e) { finish(); }
        return;
      }
      this.name = 'web';
      finish();
    },

    loadingFinished: function () {
      if (this.name === 'poki' && window.PokiSDK && window.PokiSDK.gameLoadingFinished) {
        try { window.PokiSDK.gameLoadingFinished(); } catch (e) {}
      }
      if (this.name === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
        try { window.CrazyGames.SDK.game.loadingStart(); window.CrazyGames.SDK.game.loadingStop(); } catch (e) {}
      }
    },

    gameplayStart: function () {
      if (playing) return;
      playing = true;
      if (this.name === 'poki' && window.PokiSDK && window.PokiSDK.gameplayStart) {
        try { window.PokiSDK.gameplayStart(); } catch (e) {}
      }
      if (this.name === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
        try { window.CrazyGames.SDK.game.gameplayStart(); } catch (e) {}
      }
    },

    gameplayStop: function () {
      if (!playing) return;
      playing = false;
      if (this.name === 'poki' && window.PokiSDK && window.PokiSDK.gameplayStop) {
        try { window.PokiSDK.gameplayStop(); } catch (e) {}
      }
      if (this.name === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
        try { window.CrazyGames.SDK.game.gameplayStop(); } catch (e) {}
      }
    },

    /* Natural break between gameplay sessions. Resolves when the player should
       be back in gameplay (immediately when no ad is shown). */
    commercialBreak: function () {
      var self = this;
      this.gameplayStop();
      SL.Sound.mutedBeforeAd = SL.Sound.muted;
      if (self.name === 'poki' && window.PokiSDK && window.PokiSDK.commercialBreak) {
        return window.PokiSDK.commercialBreak(function () {
          try { SL.Sound.setMuted(true); } catch (e) {}
        }).then(function () {
          try { SL.Sound.setMuted(SL.Sound.mutedBeforeAd); } catch (e) {}
        }).catch(function () {
          try { SL.Sound.setMuted(SL.Sound.mutedBeforeAd); } catch (e) {}
        });
      }
      if (self.name === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
        try {
          return window.CrazyGames.SDK.ad.requestAd('midgame').catch(function () {});
        } catch (e) { return Promise.resolve(); }
      }
      return Promise.resolve();
    },

    /* Optional: never required to progress. Resolves true only if an ad played. */
    rewardedBreak: function () {
      var self = this;
      this.gameplayStop();
      if (self.name === 'poki' && window.PokiSDK && window.PokiSDK.rewardedBreak) {
        return window.PokiSDK.rewardedBreak(function () {
          try { SL.Sound.setMuted(true); } catch (e) {}
        }).then(function (ok) {
          try { SL.Sound.setMuted(SL.Sound.mutedBeforeAd); } catch (e) {}
          return !!ok;
        }).catch(function () {
          try { SL.Sound.setMuted(SL.Sound.mutedBeforeAd); } catch (e) {}
          return false;
        });
      }
      if (self.name === 'crazygames' && window.CrazyGames && window.CrazyGames.SDK) {
        try {
          return window.CrazyGames.SDK.ad.requestAd('rewarded').then(function () { return true; }).catch(function () { return false; });
        } catch (e) { return Promise.resolve(false); }
      }
      return Promise.resolve(false);
    }
  });

  /* Poki asks games to stop the page from scrolling on space/arrows. */
  window.addEventListener('keydown', function (ev) {
    if (['ArrowDown', 'ArrowUp', ' ', 'ArrowLeft', 'ArrowRight'].indexOf(ev.key) >= 0) ev.preventDefault();
  }, { passive: false });
  window.addEventListener('wheel', function (ev) { ev.preventDefault(); }, { passive: false });
})();
