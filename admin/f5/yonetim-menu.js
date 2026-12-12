/**
 * admin-menu sırası: kitin L10 kalıbı. Kit L10'u yalnız `satir-ekle` düğmesi olan listeye bağlar; bu ekranda öğe
 * eklenmez, liste kurulum yüzeyiyle (`DM_TEKRAR_KUR`) bağlanır. Kalıcı kayıt "Menüyü kaydet" formundadır.
 * Kaynak: DadaGastro@6700538df4:public/f5/yonetim-menu.js.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.DM_TEKRAR_KUR !== 'function') return;
    document.querySelectorAll('[data-mn-liste]').forEach(function (liste) { window.DM_TEKRAR_KUR(liste); });
  });
}());
