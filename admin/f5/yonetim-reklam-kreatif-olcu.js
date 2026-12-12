/* eklendi: Gastro/Diet'te karşılığı yok — B-402 (canlı sim 21 Kas): kreatif formunda alan seçilince Görsel sekmesi hâlâ
   sayfanın açıldığı alanın (yeni formda: hiçbiri) ölçüsünü yazıyor, kırpma "Serbest oran" açılıyordu; sunucu ise alanın
   ölçüsünü istiyordu. */
/**
 * Kreatif formu: Görsel sekmesindeki masaüstü ve mobil görsel alanlarının kırpma oranı (`data-oran`) ve ölçü yönergesi
 * seçili alanın ve biçimin şartından gelir. Şart sunucudadır (`KreatifKaydetIstegi::dosyaSartlari`); her alan seçeneği
 * kendi şartını `data-oran-<cihaz>` / `data-yonerge-<cihaz>` ile, seçicinin kendisi ölçüsüz hâli taşır. Kreatif alanın
 * kendi biçiminde değilse (`data-grup` ≠ biçim) sunucu ölçü istemez, ölçüsüz hâl yazılır. Bu betik değer uydurmaz.
 */
(function () {
  'use strict';
  var KUTULAR = { masaustu: 'krGorsel', mobil: 'krMobil' };
  function kur() {
    var alan = document.getElementById('krAlan'), bicim = document.getElementById('krBicim');
    if (!alan || !bicim) return;
    function kaynak(secenek, bicimDegeri) {
      return secenek && secenek.value && secenek.getAttribute('data-grup') === bicimDegeri ? secenek : alan;
    }
    function kabi(cihaz) {
      var etiket = document.getElementById(KUTULAR[cihaz] + '-etiket');
      return etiket && etiket.parentNode;
    }
    function sunucununSecimi(secici) {
      return Array.prototype.filter.call(secici.options, function (o) { return o.defaultSelected; })[0] || secici.options[0];
    }
    /* Yönerge alan yardımının ilk cümlesidir (ardından KB sınırı, kayıtlı ölçü, çarpı cümlesi gelir); değişimde yalnız o
       parça değişir. Başlangıç parçası sunucunun bastığı seçimdendir (tarayıcı yenilemede seçiciyi geri yükleyebilir). */
    var yazilan = {};
    var ilk = kaynak(sunucununSecimi(alan), sunucununSecimi(bicim).value);
    Object.keys(KUTULAR).forEach(function (cihaz) { yazilan[cihaz] = ilk.getAttribute('data-yonerge-' + cihaz) || ''; });
    function uygula() {
      var k = kaynak(alan.options[alan.selectedIndex], bicim.value);
      Object.keys(KUTULAR).forEach(function (cihaz) {
        var kap = kabi(cihaz), kutu = kap && kap.querySelector('[data-gorsel-alani]');
        var oran = k.getAttribute('data-oran-' + cihaz), yonerge = k.getAttribute('data-yonerge-' + cihaz);
        if (!kutu || !oran || !yonerge) return;
        kutu.setAttribute('data-oran', oran);
        var asgari = k.getAttribute('data-asgari-' + cihaz);
        if (asgari) kutu.setAttribute('data-asgari', asgari); else kutu.removeAttribute('data-asgari');
        var yazi = kap.querySelector(':scope > .alan-yardim > span');
        if (yazi && yazilan[cihaz] && yazi.textContent.indexOf(yazilan[cihaz]) === 0) {
          yazi.textContent = yonerge + yazi.textContent.slice(yazilan[cihaz].length);
          yazilan[cihaz] = yonerge;
        }
      });
    }
    alan.addEventListener('change', uygula);
    bicim.addEventListener('change', uygula);
    uygula();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur); else kur();
})();
