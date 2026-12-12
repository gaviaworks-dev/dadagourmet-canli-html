/* B-805 (21 Kas, Fable 18:31) — sunucu hata iletisinin TEK kuralı. Laravel üretimde 5xx gövdesine ham "Server Error" yazar; çerçevenin
 * öbür varsayılanları da İngilizcedir ("CSRF token mismatch.", "Too Many Attempts.", "No query results for model …"). Kural:
 *   · 422 (doğrulama): ilk alan hatası, yoksa `message`;
 *   · öbür 4xx: uygulamanın kendi iletisi (ör. doğrulanmamış e-postanın 403'ü) gösterilir, çerçeve varsayılanıysa genel ileti;
 *   · 5xx ve ağ kopması (durum 0/yok): çağıranın genel iletisi (sitede var olan, sözlükte 5 dilde).
 * `window.dadaHataIletisi(durum, govde, yedek)` → gösterilecek metin. Üst düzey bildirim yok (IIFE, .ai/rules/js.md). */
(function () {
  'use strict';
  var CERCEVE = /^(server error|internal server error|service unavailable|bad gateway|gateway timeout|bad request|not found|forbidden|unauthorized|unauthenticated\.?|this action is unauthorized\.?|too many (attempts|requests)\.?|csrf token mismatch\.?|page expired|method not allowed|no query results for model.*|the route .* could not be found\.?|the given data was invalid\.?)$/i;
  var GENEL = 'İşlem tamamlanamadı. Sayfayı yenileyip tekrar dene.';

  window.dadaHataIletisi = function (durum, govde, yedek) {
    var g = govde && typeof govde === 'object' ? govde : {};
    var metin = typeof g.message === 'string' ? g.message.trim() : '';
    yedek = yedek || GENEL;
    if (durum === 422) {
      var hatalar = g.errors && typeof g.errors === 'object' ? g.errors : null, anahtar = hatalar ? Object.keys(hatalar)[0] : null;
      var ilk = anahtar ? (Array.isArray(hatalar[anahtar]) ? hatalar[anahtar][0] : hatalar[anahtar]) : null;
      return (typeof ilk === 'string' && ilk) || metin || yedek;
    }
    if (!durum || durum >= 500) { return yedek; }
    return metin && !CERCEVE.test(metin) ? metin : yedek;
  };
})();
