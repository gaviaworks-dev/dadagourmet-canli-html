/* kaynak: DadaGastro@905288b7b2:public/f5/yonetim-reklam-kreatif-form.js (`rezervasyonlariKur`) · uyarlama: Görev 32b sim C-PK-05 — yalnız
   rezervasyon süzgeci; kimlikler Gourmet kreatif formunun (`krKampanya`, `krAlan`, `krRezervasyon`, `[data-kr-rz-yardim]`). */
/**
 * Kreatif formu: rezervasyon seçicisinde yalnız seçili kampanya ve alanın satırları görünür. Sunucu bütün satırları basar
 * (`data-kampanya`, `data-alan`); kampanya ya da alan değişince eşi olmayan seçenek gizlenir ve gönderilmez, seçiliyse boşalır.
 * Eş istekte ayrıca denetlenir (`KreatifKaydetIstegi`).
 */
(function () {
  'use strict';
  function kur() {
    var kampanya = document.getElementById('krKampanya'), alan = document.getElementById('krAlan'), liste = document.getElementById('krRezervasyon');
    if (!kampanya || !alan || !liste) return;
    function suz() {
      var dolu = false;
      Array.prototype.forEach.call(liste.options, function (o) {
        if (!o.value) return;
        var esli = o.getAttribute('data-kampanya') === kampanya.value && o.getAttribute('data-alan') === alan.value;
        if (!esli && o.selected) liste.value = '';
        o.hidden = !esli;
        o.disabled = !esli;
        dolu = dolu || esli;
      });
      var yardim = document.querySelector('[data-kr-rz-yardim]');
      if (yardim) yardim.textContent = yardim.getAttribute(dolu ? 'data-dolu' : 'data-bos');
    }
    kampanya.addEventListener('change', suz);
    alan.addEventListener('change', suz);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
