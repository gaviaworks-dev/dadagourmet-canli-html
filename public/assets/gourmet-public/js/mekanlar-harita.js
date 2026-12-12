/* Mekânlar harita görünümü — MapLibre (K7). Kaynak: dadagourmet-prototip assets/js/sayfa/mekanlar.js @ 91d60f4 (`haritaKur`,
   `haritaYaz`, `haritadaGoster`: `dgHarita.kur`, fitBounds padding 40 maxZoom 13, flyTo zoom 13 + balon) ve assets/js/sayfa/etkinlikler.js
   @ 91d60f4 (MapLibre'de canlı `.mkl-vpin` pini + `.mkl-popup` balonu). Veri ve balon içeriği vendor `gourmet-mekan-liste.js`
   `initMklMap()` ile AYNI sözleşme: `GET data-map-url` → `{venues:[…]}`, aynı koordinattaki mekânlar tek sayılı rozette (yuvarlama yok),
   balonda ad, tür, fiyat, puan, açıklık, "Detayı incele" ve sunucudan gelen `approx` şerhi. Vendor dosya `#mklMap` aradığı için bu
   kabı (`#mklMapKolon`) kurmaz; SPA görünüm değişiminde (vendor `swapTo`, `.lst-main` yeniden yazılır) yeni kap gözcüyle yakalanır.
   Karo: prototip `harita.js` (OpenFreeMap, OpenStreetMap verisi), atıf `© OpenStreetMap`. D2-H, 13 Kas. */
(function () {
  'use strict';
  var bekleyenSlug = null;

  function kacis(s) {
    return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function satir(v) {
    return '<div class="mp-item"><h4>' + kacis(v.name) + '</h4><div class="mp-meta"><span>' + kacis(v.type) + '</span><span>' + kacis(v.price) + '</span>' +
      '<span><i class="fa-solid fa-star" aria-hidden="true"></i> ' + Number(v.rating).toFixed(1) + '</span><span>' + kacis(v.openLabel) + '</span></div>' +
      '<a class="btn btn-sm btn-primary" href="' + kacis(v.url) + '">Detayı incele</a></div>';
  }
  function yaklasik(grup) {
    for (var i = 0; i < grup.length; i++) {
      if (grup[i].approx) { return '<p class="mp-approx"><i class="fa-solid fa-circle-info" aria-hidden="true"></i> Konum yaklaşıktır — ilçe merkezi</p>'; }
    }
    return '';
  }
  function pinEl(grup) {
    var el = document.createElement('button');
    el.type = 'button';
    el.className = grup.length > 1 ? 'mkl-vpin is-cluster' : 'mkl-vpin';
    el.style.cssText = 'padding:0;border:0;background:none;cursor:pointer';
    el.setAttribute('aria-label', grup.length > 1 ? grup.length + ' mekân' : grup[0].name);
    el.innerHTML = grup.length > 1 ? '<span class="vp">' + grup.length + '</span>' : '<span class="vp"><i class="fa-solid fa-utensils" aria-hidden="true"></i></span>';
    return el;
  }
  function balon(grup) {
    if (grup.length === 1) { return '<div class="mkl-popup">' + satir(grup[0]) + yaklasik(grup) + '</div>'; }
    return '<div class="mkl-popup is-cluster" data-cluster-count="' + grup.length + '"><h4 class="mp-title">' + grup.length + ' mekân</h4>' +
      yaklasik(grup) + '<div class="mp-list">' + grup.map(satir).join('') + '</div></div>';
  }

  /* Atıf telefonda da okunur (D2 düzeltme). Prototip `harita.js` (bayt kopyası, düzenlenmez) ≤640 px haritada sıkışık atfı ilk
     açılışta kapatıyor; MapLibre de sürüklemede kapatıyor: 390'da yalnız (i) kalıyor, "© OpenStreetMap | OpenFreeMap © OpenMapTiles"
     okunmuyordu. Liste haritasında atıf açık tutulur (sıkışık kutunun açık hâli, `<details open>`); kapatma düğmesi işlevsiz
     kalacağı için gizlenir, payı kapatılır. */
  function atifAcikTut(harita) {
    var atif = harita.getContainer().querySelector('.maplibregl-ctrl-attrib');
    if (!atif) { return; }
    var dugme = atif.querySelector('.maplibregl-ctrl-attrib-button');
    if (dugme) { dugme.style.display = 'none'; }
    atif.style.paddingRight = '8px';
    var ac = function () {
      if (!atif.classList.contains('maplibregl-compact-show')) { atif.classList.add('maplibregl-compact-show'); }
      if (!atif.hasAttribute('open')) { atif.setAttribute('open', ''); }
    };
    new MutationObserver(ac).observe(atif, { attributes: true, attributeFilter: ['class', 'open'] });
    ac();
  }

  function kur(kap) {
    if (!window.maplibregl || !window.dgHarita) { return; }
    kap.setAttribute('data-harita-kuruldu', '');
    var harita = window.dgHarita.kur(kap, { center: [28.9784, 41.0082], zoom: 10 });
    atifAcikTut(harita);
    var pinler = {};
    harita.on('load', function () {
      fetch(kap.getAttribute('data-map-url'), { headers: { Accept: 'application/json' } })
        .then(function (yanit) { return yanit.json(); })
        .then(function (veri) {
          var mekanlar = (veri && veri.venues) || [];
          if (!mekanlar.length) { return; }
          var gruplar = {}, sira = [];
          mekanlar.forEach(function (v) {
            var anahtar = v.lat + ',' + v.lng;
            if (!gruplar[anahtar]) { gruplar[anahtar] = []; sira.push(anahtar); }
            gruplar[anahtar].push(v);
          });
          var sinir = new window.maplibregl.LngLatBounds();
          sira.forEach(function (anahtar) {
            var grup = gruplar[anahtar];
            var isaret = new window.maplibregl.Marker({ element: pinEl(grup) }).setLngLat([grup[0].lng, grup[0].lat])
              .setPopup(new window.maplibregl.Popup({ offset: 18, closeButton: false, maxWidth: '280px' }).setHTML(balon(grup))).addTo(harita);
            grup.forEach(function (v) { pinler[v.slug] = isaret; });
            sinir.extend([grup[0].lng, grup[0].lat]);
          });
          harita.fitBounds(sinir, { padding: 40, maxZoom: 13, duration: 0 });
          if (bekleyenSlug && pinler[bekleyenSlug]) {
            var hedef = pinler[bekleyenSlug];
            harita.flyTo({ center: hedef.getLngLat(), zoom: 13 });
            if (!hedef.getPopup().isOpen()) { hedef.togglePopup(); }
          }
          bekleyenSlug = null;
        })
        .catch(function () { /* veri alınamadı: boş harita (vendor davranışı) */ });
    });
  }

  function tara() {
    var kap = document.querySelector('#mklMapKolon[data-map-url]:not([data-harita-kuruldu])');
    if (kap) { kur(kap); }
  }

  /* Kart eylem satırı "Haritada Göster" (mekanlar-uyarlama.js) görünümü değiştirmeden önce slug'ı bırakır. */
  window.dgMekanHaritasi = { odakla: function (slug) { bekleyenSlug = slug || null; } };

  function basla() {
    tara();
    new MutationObserver(tara).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', basla); } else { basla(); }
})();
