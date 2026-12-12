/* Harita karo etiketleri Türkçe (Görev 30 C-MIS-01, canlı sim 15 Kas): OpenFreeMap "positron" stili yer adlarını
   `name:latin` / `name:nonlatin` ile basıyor; Mekânlar haritasında "Turkey", "Syria", "Бургас" görünüyordu.
   Stil yüklenince ad basan her sembol katmanının metni `name:tr` → `name:latin` → `name` sırasıyla seçilir
   (OpenMapTiles şeması `name:tr` taşır; yoksa eskisi gibi Latin ad). Plaka/yol numarası gibi ad OLMAYAN metinlere
   (`ref`) dokunulmaz.
   Vendor `gourmet-prototip/js/harita.js` bayt bayt korunur: bu dosya ondan SONRA yüklenir ve `dgHarita.kur`u sarar;
   harita.js'in DOMContentLoaded kurulumu da (mekân detayı `.map-mock`) çağrı anında sarılmış `kur`u kullanır. */
(function () {
  'use strict';
  if (!window.dgHarita || typeof window.dgHarita.kur !== 'function') { return; }
  var TURKCE = ['coalesce', ['get', 'name:tr'], ['get', 'name:latin'], ['get', 'name']];
  var ISARET = JSON.stringify(TURKCE);

  function turkcele(harita) {
    var stil = harita.getStyle();
    if (!stil || !stil.layers) { return; }
    stil.layers.forEach(function (katman) {
      var metin = katman.type === 'symbol' && katman.layout ? katman.layout['text-field'] : null;
      if (!metin) { return; }
      var json = JSON.stringify(metin);
      if (json === ISARET || json.indexOf('"name') === -1) { return; }
      try { harita.setLayoutProperty(katman.id, 'text-field', TURKCE); } catch (e) { /* katman kalkmış olabilir */ }
    });
  }

  var asil = window.dgHarita.kur;
  window.dgHarita.kur = function (kap, secenek) {
    var harita = asil(kap, secenek);
    harita.on('styledata', function () { turkcele(harita); });
    return harita;
  };
})();
