/* /mekanlar panel uyarlaması (E1, 12 Kas; E5b bulguları). Kaynak: dadagourmet-prototip assets/js/sayfa/mekanlar.js @ 9f6892c.
   Prototip listeyi istemcide süzer ve sayfalar; panel sunucuda (gerçek <form method=GET>, sayfa `?sayfa=`). Burada yalnız prototipin
   GÖRÜNEN davranışı panelin sunucu akışına eşlenir; vendor `gourmet-mekan-liste.js` bayt bayt kalır. */
(function () {
  'use strict';

  /* A-UY-06 (saha 12 Kas): "Tümünü gör" / "N kategori daha" ve grup başlığı hiçbir şey açmıyordu. İki sürücü aynı düğmeye
     bağlıydı ve tek tıkta sınıfı İKİ KEZ çeviriyordu: vendor `gourmet-mekan-liste.js:19-30` (klasik, önce koşar, `data-bound`
     yazmaz) ve kabuk paketi `app-*.js` `cs()`/`ls()` (modül, sonra koşar, yalnız `data-bound` boşsa bağlar). Vendor bayt bayt
     kalır; paketin ikinci bağlaması işaretle kapatılır (bu betik modüllerden önce koşar). */
  document.querySelectorAll('#lstSide .fct-head, #lstSide .fct-more').forEach(function (d) { d.dataset.bound = '1'; });

  /* Sayfalama: prototipte sayfa değişince `$('.lst-bar').scrollIntoView({ block: 'start' })` (satır 262). Panelde sayfa düğmesi gerçek
     bağ (`?sayfa=N`, botlar ve JS kapalı kullanıcı için); 2. ve sonraki sayfa açılınca aynı kaydırma yapılır. */
  var sayfa = +(new URLSearchParams(location.search).get('sayfa') || 1);
  if (sayfa > 1 && !location.hash) {
    var kaydir = function () { var b = document.querySelector('.lst-bar'); if (b) { b.scrollIntoView({ block: 'start' }); } };
    if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', kaydir); } else { kaydir(); }
  }

  /* Süzgeç alt sayfası (≤1024): prototipte kutu değişimi sayfayı kapatmaz ve yeniden yüklemez; seçimler birikir, "N Mekânı Göster"
     (`#sheetApply`) uygular (satır 250 + prototip.js `dgSuzgec`). Panelde vendor `gourmet-mekan-liste.js:8-14` her kutu değişiminde
     formu gönderiyordu. Alt sayfa kipinde o gönderim belge yakalama aşamasında durdurulur; seçimin sonucu sunucunun AYNI süzgeciyle
     sayılır (aynı adres, `sayfa` hariç, arka planda GET) ve düğme metni, grup rozetleri ve seçenek sayaçları o yanıttan güncellenir.
     Uygulama `#sheetApply` (type=submit) ile gerçek form gönderimidir. "Yakınımdakileri göster" konum izni ister, vendor akışında kalır.
     Masaüstü sütunu (>1024) panelin anında uygulayan davranışında kalır. */
  var form = document.getElementById('filterForm'), uygula = document.getElementById('sheetApply');
  if (!form || !uygula) { return; }
  var altSayfa = window.matchMedia('(max-width:1024px)');
  var KUTU = '#lstSide .fct-row input[type="checkbox"]';
  var sira = 0, zaman = 0;
  var adres = function () {
    var q = new URLSearchParams(new FormData(form)); q.delete('sayfa');
    return (form.getAttribute('action') || location.pathname) + (q.toString() ? '?' + q.toString() : '');
  };
  var anahtar = function (i) { return i.name + '|' + i.value; };
  function yansit(belge) {
    var y = belge.getElementById('sheetApply'); if (y) { uygula.textContent = y.textContent; }
    var sayac = {};
    belge.querySelectorAll(KUTU).forEach(function (i) { var r = i.closest('.fct-row'), c = r && r.querySelector('.fcnt'); sayac[anahtar(i)] = { n: c ? c.textContent : null, soluk: !!(r && r.classList.contains('soluk')) }; });
    document.querySelectorAll(KUTU).forEach(function (i) {
      var s = sayac[anahtar(i)], r = i.closest('.fct-row'), c = r && r.querySelector('.fcnt'); if (!s) { return; }
      if (c && s.n !== null) { c.textContent = s.n; } if (r && r.classList.contains('soluk') !== s.soluk) { r.classList.toggle('soluk', s.soluk); }
    });
    var gruplar = {};
    belge.querySelectorAll('#lstSide .fct[data-group]').forEach(function (g) { var d = g.querySelector(':scope > .fct-head .fct-dot'); gruplar[g.getAttribute('data-group')] = { n: d ? d.textContent : null, aktif: g.classList.contains('has-active') }; });
    document.querySelectorAll('#lstSide .fct[data-group]').forEach(function (g) {
      var s = gruplar[g.getAttribute('data-group')], d = g.querySelector(':scope > .fct-head .fct-dot'); if (!s) { return; }
      if (d && s.n !== null) { d.textContent = s.n; } g.classList.toggle('has-active', s.aktif);
    });
  }
  function say() {
    var no = ++sira;
    uygula.setAttribute('aria-busy', 'true');
    fetch(adres(), { credentials: 'same-origin', headers: { Accept: 'text/html' } })
      .then(function (r) { if (!r.ok) { throw new Error(String(r.status)); } return r.text(); })
      .then(function (html) { if (no === sira) { yansit(new DOMParser().parseFromString(html, 'text/html')); } })
      .catch(function () { /* sayım alınamadı: düğme son bilinen metinde kalır, uygulama yine gerçek gönderimle */ })
      .then(function () { if (no === sira) { uygula.removeAttribute('aria-busy'); } });
  }
  /* Uygula: kabuk köprüsü (`kabuk-koprusu.js`, prototip.js `dgSuzgec` eşi) `#sheetApply` tıklamasında `preventDefault` ile alt sayfayı
     kapatıyor; prototipte gönderilecek form yok, panelde var. Düğmenin kendi dinleyicisi (belge dinleyicisinden önce koşar) formu gönderir */
  uygula.addEventListener('click', function () { form.submit(); });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!altSayfa.matches || !t.matches || !t.matches(KUTU) || t.id === 'mklNearMeFct') { return; }
    e.stopPropagation();
    clearTimeout(zaman); zaman = setTimeout(say, 200);
  }, true);
})();

/* Kart eylem satırı "Haritada Göster" (E9, 12 Kas). Kaynak: dadagourmet-prototip assets/js/sayfa/mekanlar.js @ 91d60f4 satır 272 —
   düğme listeyi harita görünümüne geçirir, mekânın pinine odaklanıp balonunu açar. Panelde görünüm geçişi vendor `#mklViewSeg`
   düğmesinin SPA değişimidir (`gourmet-mekan-liste.js` `swapTo`); yeni MapLibre haritası `mekanlar-harita.js` ile kurulur ve
   bırakılan slug'a (`dgMekanHaritasi.odakla`) pinler yüklenince odaklanır (K7, D2-H 13 Kas; önceki Leaflet `addInitHook` kalktı).
   Satırın kendisi karta kabarmaz (`_kart-eylem`), bu dinleyici belge yakalama aşamasında. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var dugme = e.target.closest && e.target.closest('[data-haritada]');
    if (!dugme) { return; }
    e.preventDefault(); e.stopPropagation();
    var gorunum = document.querySelector('#mklViewSeg .vs-btn[data-view="harita"]');
    if (!gorunum) { return; }
    if (window.dgMekanHaritasi) { window.dgMekanHaritasi.odakla(dugme.getAttribute('data-haritada')); }
    gorunum.click();
    var bar = document.querySelector('.lst-bar');
    if (bar) { bar.scrollIntoView({ block: 'start' }); }
  }, true);
})();

/* Kart "Kaydet" (`_kart-eylem.blade.php`, üyede gerçek form): saha 12 Kas "üye karttan Kaydet sonrası sayfa başa dönüyor" — doğal
   POST 302 ile listeyi yeniden yüklüyor, kullanıcı kaydırdığı yeri kaybediyordu. Aynı uç (`/mekan/{id}/kaydet`, POST kaydet ·
   DELETE kaldır) arka planda çağrılır; düğme ve formun `_method`u yerinde çevrilir. Betik yoksa form yine çalışır. 302 başarıdır. */
(function () {
  'use strict';
  document.addEventListener('click', function (e) {
    var dugme = e.target.closest && e.target.closest('.mkl-kart-eylem form button[data-kaydet]');
    if (!dugme || !dugme.form || dugme.disabled) { return; }
    e.preventDefault();
    var form = dugme.form, bildir = window.dgBildir || function () {};
    var yontem = form.querySelector('input[name="_method"]');
    var kayitli = !!yontem && yontem.value.toUpperCase() === 'DELETE';
    var jeton = form.querySelector('input[name="_token"]');
    dugme.disabled = true;
    fetch(form.action, { method: kayitli ? 'DELETE' : 'POST', redirect: 'manual', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': jeton ? jeton.value : '' } })
      .then(function (y) {
        if (y.type !== 'opaqueredirect') { bildir('İşlem tamamlanamadı. Lütfen tekrar dene.', 'uyari'); return; }
        var simdi = !kayitli;
        if (simdi) {
          var gizli = document.createElement('input'); gizli.type = 'hidden'; gizli.name = '_method'; gizli.value = 'DELETE'; form.appendChild(gizli);
        } else if (yontem) {
          yontem.remove();
        }
        var etiket = simdi ? 'Kaydedilenlerden çıkar' : 'Kaydet';
        dugme.setAttribute('aria-pressed', simdi ? 'true' : 'false'); dugme.setAttribute('aria-label', etiket); dugme.title = etiket;
        var ikon = dugme.querySelector('i'); if (ikon) { ikon.classList.toggle('fa-solid', simdi); ikon.classList.toggle('fa-regular', !simdi); }
        bildir(simdi ? 'Kaydettiklerine eklendi.' : 'Kaydettiklerinden çıkarıldı.');
      })
      .catch(function () { bildir('İşlem tamamlanamadı. Lütfen tekrar dene.', 'uyari'); })
      .then(function () { dugme.disabled = false; });
  }, true); /* yakalama: `.mkl-kart-eylem` satırı `onclick="event.stopPropagation()"` ile kabarmayı keser */
})();
