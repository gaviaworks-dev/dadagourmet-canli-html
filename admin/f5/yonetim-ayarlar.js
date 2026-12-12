/**
 * kaynak: DadaGastro@6700538df4:public/f5/yonetim-ayarlar.js · uyarlama: yalnız açık sekmenin kaydı; bildirim layout tostunda
 *
 * Kayıttan sonra formun açık sekmesi yeniden açılsın diye seçili pano gizli `aktif_sekme` alanına yazılır.
 */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var sekme = e.target.closest ? e.target.closest('#ayForm [role=tab][id^="ayS-"]') : null;
    var alan = document.querySelector('[data-ay-aktif-sekme]');
    if (sekme && alan) alan.value = sekme.id.replace('ayS-', '');
  });
})();
