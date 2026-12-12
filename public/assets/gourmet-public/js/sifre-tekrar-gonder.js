/* Şifre sıfırlama · "Tekrar gönder" geri sayımı (Beyar 13.11, Diet Görev 33 kanonu).
   `button[data-geri-sayim="60"]` gönderildi adımında açılışta kilitli doğar, saniye saniye `data-sayac-etiketi`ni (":sn" yer tutucu)
   basar, süre bitince `data-etiket`e döner ve açılır. Asıl sınır sunucudadır (`throttle:6,1,kimlik-sifre-baglanti`); sayaç
   yalnız arayüz kolaylığıdır, betik yoksa düğme açık doğar ve istek sunucu sınırına takılır. */
(function () {
  'use strict';
  function kur() {
    document.querySelectorAll('button[data-geri-sayim]').forEach(function (dugme) {
      var kalan = parseInt(dugme.getAttribute('data-geri-sayim'), 10) || 0;
      var metin = dugme.querySelector('[data-geri-sayim-metin]') || dugme;
      var etiket = dugme.getAttribute('data-etiket') || metin.textContent;
      var sayac = dugme.getAttribute('data-sayac-etiketi') || etiket + ' (:sn)';
      if (kalan <= 0) { return; }
      var yaz = function () {
        if (kalan <= 0) {
          metin.textContent = etiket;
          dugme.disabled = false;
          dugme.removeAttribute('aria-disabled');
          return false;
        }
        metin.textContent = sayac.replace(':sn', String(kalan));
        return true;
      };
      dugme.disabled = true;
      dugme.setAttribute('aria-disabled', 'true');
      yaz();
      var zaman = setInterval(function () { kalan -= 1; if (!yaz()) { clearInterval(zaman); } }, 1000);
    });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', kur); } else { kur(); }
})();
