/* kaynak: public/f5/yonetim-sunucu-liste.js §8 "Sunucunun sonucu" (DadaGastro@abce20980b `yonetim-puf-noktalari.js`) · uyarlama: Görev 32b K3 — yalnız notu kaldıran parça, ortak liste sürücüsü olmayan sunucu ekranları için (reklam alan haritası, yayın takvimi) */
/**
 * Kitin adres okuyucusu (`admin-kit.js` §22 `adrestenSuzgec`) adresteki her parametreyi şeride işler ve
 * "Bu liste … süzgeciyle açıldı · Süzgeci kaldır" notu düşürür. Bu ekranlarda süzgeç SUNUCUDA uygulandı ve
 * seçili değer zaten süzgeç düğmesinin etiketinde yazılı: not ikinci (ve "liste" diyen yanlış) bir sonuç söyler,
 * düğmesi de sunucunun süzgecini kaldırmaz. Not kalkar; parametrelerin denetimi
 * `parcalar.yonetim.sunucu-suzgec-isaretleri`nde (satırlar metinde süzülmez).
 * Sayfa bu dosyayı `<head>`e ertelenmiş bağlar: kitten önce koşar, temizlik kitin işinden sonradır.
 */
(function () {
  'use strict';
  function temizle() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
  }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(temizle, 0); });
  window.addEventListener('load', temizle);
})();
