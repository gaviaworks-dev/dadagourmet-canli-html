/* ═══════════════════════════════════════════════════════════════════════
   YÖNETİM · ONAYLI FORM (D2-C, saha B-YN-18)
   ───────────────────────────────────────────────────────────────────────
   `form[data-onay-baslik]` gönderilmeden önce kitin onay penceresini
   (`window.DM_ONAY`, admin-kit.js §3) açar: başlık `data-onay-baslik`,
   metin `data-onay-metin`, düğme `data-onay-dugme` (varsayılan "Sil").
   Menü bölümü ve kalemi tek tıkla, sorulmadan siliniyordu; bölüm silmek
   içindeki bütün kalemleri de götürüyordu.
   Aynı öznitelikler GÖNDERME DÜĞMESİNDE de olabilir (D2 düzeltme: iade
   kararı formunda "Reddet" sorulmaz, yalnız "İadeyi onayla" sorulur).
   Onaydan sonra form `requestSubmit(düğme)` ile gider; düğmenin
   `name=value`'su (ör. `karar=onaylandi`) gövdede kalır. Kitin
   `data-eylem="yikici"`i onaydan sonra formu GÖNDERMEZ, yalnız bildirim
   basar — gerçek karar düğmesinde kullanılmaz.
   Kit yoksa (DM_ONAY tanımsız) form olduğu gibi gönderilir.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.matches || form.__onaylandi) return;
    var dugme = e.submitter && e.submitter.matches && e.submitter.matches('[data-onay-baslik]') ? e.submitter : null;
    var kaynak = dugme || (form.matches('form[data-onay-baslik]') ? form : null);
    if (!kaynak) return;
    if (typeof window.DM_ONAY !== 'function') return;
    e.preventDefault();
    window.DM_ONAY(
      kaynak.getAttribute('data-onay-baslik'),
      kaynak.getAttribute('data-onay-metin') || '',
      kaynak.getAttribute('data-onay-dugme') || 'Sil',
      function (evet) {
        if (!evet) return;
        form.__onaylandi = true;
        if (dugme && typeof form.requestSubmit === 'function') {
          form.requestSubmit(dugme);
        } else {
          form.submit();
        }
      }
    );
  }, true);
})();
