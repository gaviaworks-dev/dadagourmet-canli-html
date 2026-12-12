/* kaynak: dadagourmet-prototip assets/js/sayfa/rota-katman.js @ 9f6892c (e1 dalı), değiştirilmeden: satır 66-86 (RK-11 şerit kartı
   düzeni), 529-590 (sapma toleransı kaydırıcısı), 591-615 (Navigasyona aktarım), 622-623 (kadran gözlemcisi), 638-639 (tek rota
   bağlantısı), 647-654 (paylaşılan rota ?rota=; TEK sapma: geçersiz koordinatlı rota yok sayılır, E5b), 655-660 (telefonda konum
   düğmesi başlıkla çakışınca).
   uyarlama: prototip dosyasının geri kalanı örnek veriye bağlı (İhtiyaçlar, il kartları, örnek koridor) ya da panelde
   `dada-route.js`in kendi koduyla karşılanıyor (yakıt kartı, Araç segmenti, Gastronomi). Tetikleyiciler prototiptekiyle aynı olaylar:
   `dg:rota` (dada-route.js rota çizince), özet görünürlüğü, durak ve plan listesi değişimi. "Rotayı telefona gönder" düğmesi
   (prototipte örnek akış, gerçek gönderim yok) basılmaz. Görünümü `assets/gourmet-prototip/css/gourmet-sapma.css` verir. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var kac = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var BOOT = {}; try { BOOT = JSON.parse($('#routeMap').getAttribute('data-boot')) || {}; } catch (e) { BOOT = {}; }
  var ozet = $('#ygSummary');
  /* RK-11 (Beyar 11 Kas 13:13, iPhone) · Şerit kartının sağ yanı: üstte ad ve konum (`.yd-ust`), açık ayraç çizgi, altında rotaya uzaklık
     derli toplu (`.yd-rota`): durum etiketi (D6 rengi), sapma mesafesi, ek süre. Veri aynı (`sapmaMetni`); tam cümle ekran okuyucuda ve
     `title`da kalır, kısa satırlar `aria-hidden`. D7 "canlı kartla parite" kararının yerine geçer; Mekânlar ve İhtiyaçlar kartı aynı kalıp */
  var rotaBlok = function (tier, durum, km, dk, tam) {
    return '<span class="yd-rota" title="' + kac(tam) + '"><span class="yd-tag ' + tier + '">' + kac(durum) + '</span>' +
      '<span class="yd-olcu" aria-hidden="true"><i class="fa-solid fa-arrows-left-right"></i>Rotadan ' + kac(km) + '</span>' +
      '<span class="yd-olcu" aria-hidden="true"><i class="fa-regular fa-clock"></i>' + (dk > 0 ? 'Yaklaşık +' + dk + ' dk' : 'Süre eklemez') + '</span>' +
      '<span class="yd-detour">' + kac(tam) + '</span></span>';
  };
  /* Mekânlar kartı canlı `renderDash`ten gelir (ad, konum, `proxLabel`, `sapmaMetni`); aynı metinden yeni düzene çevrilir, veri uydurulmaz */
  var mekanKartDuzenle = function () {
    $$('#ygDashScroll .yg-dcard:not([data-rk])').forEach(function (c) {
      c.setAttribute('data-rk', '1');
      var ad = c.querySelector('.yd-name'), yer = c.querySelector('.yd-loc'), t = c.querySelector('.yd-tag'), d = c.querySelector('.yd-detour');
      if (!ad || !t || !d) { return; }
      var tam = d.textContent, km = (/Rotadan (.+?) ·/.exec(tam) || [])[1] || '', dk = +((/yaklaşık (\d+) dakika/.exec(tam) || [])[1] || 0);
      var ust = document.createElement('span'); ust.className = 'yd-ust'; ad.parentNode.insertBefore(ust, ad); ust.appendChild(ad); if (yer) { ust.appendChild(yer); }
      ust.insertAdjacentHTML('afterend', rotaBlok(t.classList.contains('on') ? 'on' : 'near', t.textContent.split(' · ')[0], km, dk, tam));
      t.remove(); d.remove();
    });
  };
  /* Sapma toleransı kaydırıcısı (Beyar 11 Kas; 10 Kas D9 segmentinin yerine). Değer modeli canlı: `BOOT.tolerans` dakika kalemleri
     (canlı `tolId` yalnız tanımlı kalemi seçer, ara değer yok) eşit aralıklı duraklar olur; "Özel km" canlı `ozel` kalemi, canlı km
     kaydırıcısını (`#ygTolCustom`) açar. Seçim canlı çipe tıklanarak yapılır (gizli `#ygTolChips`): koridor, sayaç, pin, şerit ve
     ölçüm olayı canlı `refreshThreshold` + `spawnVenues` yolundan geçer. Canlı çipleri her değişimde yeniden yazar; kaydırıcı onları
     izler (boş durumdaki "Sapma toleransını artır", kayıtlı güzergâh). Görünüm Mekânlar "Yakınımdaki mekânlar" kaydırıcısı.
     Sürükleme kaydırıcının kendi işaretçi kodunda: dokunma alanı rayın tamamı (telefonda 44 px), `touch-action:none`, işaretçi
     yakalanır; alt sayfanın içerik çekmesi bu alanda başlamaz (`rota-sahte.js` `altSayfaKur`). Durak değişince anında uygulanır */
  (function () {
    var kutu = $('#ygCorr'), cipler = $('#ygTolChips'); if (!kutu || !cipler) { return; }
    var tanim = BOOT.tolerans || [], duraklar = tanim.filter(function (t) { return t.dk != null; }).sort(function (a, b) { return a.dk - b.dk; });
    var ozelVar = tanim.some(function (t) { return t.id === 'ozel'; }), n = duraklar.length; if (n < 2) { return; }
    var kisa = function (t) { return t.dk === 0 ? 'Tam yol üstü' : t.dk + ' dk'; };
    var sesli = function (t) { return t.dk === 0 ? 'Tam yol üstü, sapma yok' : t.dk + ' dakika sapma'; };
    var etiketi = function (t, i) { return t.dk === 0 ? 'Tam yol üstü' : i === n - 1 ? t.dk + ' dk' : String(t.dk); };
    var ust = kutu.querySelector('.yg-corr-top');
    ust.insertAdjacentHTML('beforeend', '<span class="yg-tol-deger-kap"><span class="yg-tol-ayrac" aria-hidden="true">·</span><b class="yg-tol-deger" id="ygTolDeger"></b></span>');
    cipler.insertAdjacentHTML('afterend', '<div class="yg-tol-kutu">' +
      '<div class="yg-tol-ray" id="ygTolRay"><input type="range" id="ygTolRange" min="0" max="' + (n - 1) + '" step="1" value="0" aria-label="Sapma toleransı"></div>' +
      (ozelVar ? '<button type="button" class="yg-tol-ozel" id="ygTolOzel" aria-pressed="false" aria-controls="ygTolCustom"><i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i><span>Özel km</span></button>' : '') +
      '<div class="yg-tol-duraklar" aria-hidden="true">' + duraklar.map(function (t, i) { return '<span data-i="' + i + '" style="--i:' + i + '">' + etiketi(t, i) + '</span>'; }).join('') + '</div></div>');
    kutu.classList.add('yg-tol-kaydirici'); kutu.style.setProperty('--tol-n', n - 1);
    var ray = $('#ygTolRay'), gir = $('#ygTolRange'), ozel = $('#ygTolOzel'), deger = $('#ygTolDeger'), km = $('#ygCorrSlider'), kmDeger = $('#ygCorrVal'), sonDk = 0;
    var aktifId = function () { var c = cipler.querySelector('.yg-tol-chip.is-active'); return c ? c.getAttribute('data-tol') : null; };
    /* Kaydırıcı canlı durumu okur ve gösterir; seçimi değiştirmez */
    var yansit = function () {
      var id = aktifId(), oz = id === 'ozel', i = duraklar.findIndex(function (t) { return t.id === id; });
      if (i >= 0) { sonDk = i; } gir.value = sonDk;
      kutu.style.setProperty('--tol-i', sonDk); ray.classList.toggle('is-pasif', oz);
      gir.setAttribute('aria-valuetext', oz ? 'Özel mesafe seçili, ' + (kmDeger ? kmDeger.textContent : '') : sesli(duraklar[sonDk]));
      deger.textContent = oz ? (kmDeger ? kmDeger.textContent : 'Özel km') : kisa(duraklar[sonDk]);
      $$('.yg-tol-duraklar span').forEach(function (s) { s.classList.toggle('is-on', !oz && +s.dataset.i === sonDk); });
      if (ozel) { ozel.setAttribute('aria-pressed', String(oz)); }
      if (km) { km.style.setProperty('--dolu', (km.value - km.min) / (km.max - km.min)); }
      sar();
    };
    /* Dar ekranda değer başlığın altına inince ayraç noktası gizlenir */
    var bas = ust.querySelector('.yg-corr-h'), kap = ust.querySelector('.yg-tol-deger-kap');
    var sar = function () { kap.classList.remove('is-sarili'); if (kap.offsetTop > bas.offsetTop + 4) { kap.classList.add('is-sarili'); } };
    window.addEventListener('resize', sar); new MutationObserver(sar).observe(kutu, { attributes: true, attributeFilter: ['hidden'] });
    var sec = function (id) { if (id !== aktifId()) { var c = cipler.querySelector('.yg-tol-chip[data-tol="' + id + '"]'); if (c) { c.click(); } } yansit(); };
    var durakSec = function (i) { i = Math.max(0, Math.min(n - 1, i)); sonDk = i; sec(duraklar[i].id); };
    new MutationObserver(yansit).observe(cipler, { childList: true });
    if (km) { km.addEventListener('input', yansit); }
    gir.addEventListener('input', function () { durakSec(+gir.value); });
    /* Özel km seçiliyken uçtaki durakta ok/Home/End değeri değiştirmez (`input` gelmez): tuş yine dakika durağına döndürür */
    gir.addEventListener('keydown', function (e) { if (/^(Arrow|Home$|End$|Page)/.test(e.key) && aktifId() === 'ozel') { setTimeout(function () { if (aktifId() === 'ozel') { durakSec(+gir.value); } }, 0); } });
    if (ozel) { ozel.addEventListener('click', function () { if (aktifId() === 'ozel') { durakSec(sonDk); } else { sec('ozel'); } }); }
    $$('.yg-tol-duraklar span').forEach(function (s) { s.addEventListener('click', function () { durakSec(+s.dataset.i); gir.focus({ preventScroll: true }); }); });
    /* İşaretçi: fare, kalem ve dokunma aynı yoldan. Başparmak yarıçapı 10 px (kalıptaki 20 px tutamak) */
    var surukleId = null;
    var konum = function (x) { var r = ray.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1, (x - r.left - 10) / Math.max(1, r.width - 20))) * (n - 1)); };
    ray.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) { return; }
      e.preventDefault(); e.stopPropagation(); surukleId = e.pointerId; ray.classList.add('is-surukle');
      try { ray.setPointerCapture(e.pointerId); } catch (x) { /* yakalama yok */ }
      gir.focus({ preventScroll: true }); var i = konum(e.clientX); if (i !== sonDk || aktifId() === 'ozel') { durakSec(i); }
    });
    ray.addEventListener('pointermove', function (e) { if (e.pointerId !== surukleId) { return; } var i = konum(e.clientX); if (i !== sonDk) { durakSec(i); } });
    var birak = function (e) { if (e.pointerId !== surukleId) { return; } surukleId = null; ray.classList.remove('is-surukle'); };
    ray.addEventListener('pointerup', birak); ray.addEventListener('pointercancel', birak); ray.addEventListener('lostpointercapture', birak);
    yansit();
  })();
  /* Navigasyona aktarım. Sınırlar `mobil-arastirma.md` §4.1: Google 9 ara durak, mobil tarayıcıda 3; Apple iOS 18.4 ve macOS 15.4 sonrası çok durak;
     Yandex web `rtext` çok durak taşır, uygulamada yalnız kalkış ve varış belgeli. Sınır aşılırsa rota etaplara bölünür. */
  var mobil = function () { return window.matchMedia('(max-width: 767px), (pointer: coarse)').matches; };
  var kor = function (n) { return (+n.lat).toFixed(5) + ',' + (+n.lng).toFixed(5); };
  var etaplar = function (z, sinir) { var l = [], i = 0; while (i < z.length - 1) { var son = Math.min(i + sinir + 1, z.length - 1); l.push(z.slice(i, son + 1)); i = son; } return l; };
  var googleBag = function (z) { var a = z.slice(1, -1); return 'https://www.google.com/maps/dir/?api=1&origin=' + encodeURIComponent(kor(z[0])) + '&destination=' + encodeURIComponent(kor(z[z.length - 1])) + (a.length ? '&waypoints=' + encodeURIComponent(a.map(kor).join('|')) : '') + '&travelmode=driving'; };
  var appleBag = function (z) { return 'https://maps.apple.com/directions?source=' + encodeURIComponent(kor(z[0])) + '&destination=' + encodeURIComponent(kor(z[z.length - 1])) + z.slice(1, -1).map(function (n) { return '&waypoint=' + encodeURIComponent(kor(n)); }).join('') + '&mode=driving'; };
  var yandexBag = function (z) { return 'https://yandex.com.tr/maps/?rtext=' + z.map(kor).join('~') + '&rtt=auto'; };
  var kisa = function (n) { return String(n.ad).split(',')[0]; };
  /* B-204: bağ dada-route.js `rotaParam` ile kurulur (seçili mekân kimliği ve bekleme süresi 4. öğede); yoksa eski 3 öğeli biçim */
  var paylasBag = function (z) { var api = window.dgRotaApi; return location.origin + location.pathname + '?rota=' + encodeURIComponent(api && api.rotaParam ? api.rotaParam(z) : JSON.stringify(z.map(function (n) { return [String(n.ad), +(+n.lat).toFixed(5), +(+n.lng).toFixed(5)]; }))); };
  var aktarDugme = function (ikon, ad, l, bag) {
    return l.map(function (z, i) { var etap = l.length > 1 ? ' · Etap ' + (i + 1) + '/' + l.length : ''; return '<a class="yg-aktar-bag" href="' + kac(bag(z)) + '" target="_blank" rel="noopener noreferrer"><i class="' + ikon + '" aria-hidden="true"></i><span><b>' + ad + etap + '</b>' + (l.length > 1 ? '<small>' + kac(kisa(z[0]) + ' → ' + kisa(z[z.length - 1])) + '</small>' : '') + '</span><i class="fa-solid fa-arrow-up-right-from-square yg-aktar-ok" aria-hidden="true"></i></a>'; }).join('');
  };
  var aktar = function () {
    var api = window.dgRotaApi, z = api ? api.zincir() : [], kap = $('#ygAktar'); kap.hidden = z.length < 2 || ozet.hidden; if (kap.hidden) { return; }
    var ara = z.length - 2, gSinir = mobil() ? 3 : 9, gl = etaplar(z, gSinir), not = [];
    $('#ygAktarSayi').textContent = z.length + ' nokta · ' + ara + ' ara durak';
    $('#ygAktarListe').innerHTML = aktarDugme('fa-brands fa-google', 'Google Maps', gl, googleBag) + aktarDugme('fa-brands fa-apple', 'Apple Maps', [z], appleBag) + aktarDugme('fa-brands fa-yandex', 'Yandex', [z], yandexBag);
    if (gl.length > 1) { not.push('Google ' + (mobil() ? 'mobil tarayıcıda 3' : '9') + ' ara durak alır; rota ' + gl.length + ' etaba bölündü.'); }
    if (ara) { not.push('Apple Maps çok durağı iOS 18.4 ve macOS 15.4 sonrasında açar.'); not.push('Yandex uygulaması yalnız kalkış ve varışı alabilir.'); }
    $('#ygAktarNot').textContent = not.join(' ');
    /* Tek akıllı rota bağlantısı (R3.6d): bütün duraklar tek adreste; açan kişi Google, Apple ya da Yandex'i seçer */
    var tek = paylasBag(z);
    $('#ygAktarListe').insertAdjacentHTML('beforeend', '<button type="button" class="yg-aktar-bag" data-tek-bag="' + kac(tek) + '"><i class="fa-solid fa-link" aria-hidden="true"></i><span><b>Tek rota bağlantısı</b><small>' + z.length + ' nokta, üç navigasyon uygulaması</small></span></button>');
  };
  if ($('#ygAktar') && ozet) {
    document.addEventListener('dg:rota', function () { setTimeout(aktar, 0); });
    new MutationObserver(aktar).observe(ozet, { attributes: true, attributeFilter: ['hidden'] }); aktar();
    new MutationObserver(aktar).observe($('#ygStopList'), { childList: true, subtree: true });
    var plan = $('#ygPlanList'); if (plan) { new MutationObserver(aktar).observe(plan, { childList: true, subtree: true }); }
  }
  document.addEventListener('click', function (e) {
    var tb = e.target.closest('[data-tek-bag]');
    if (tb) { var bg = tb.dataset.tekBag, ok = function () { (window.prototipBildir || function () {})('Tek rota bağlantısı kopyalandı.'); }; if (navigator.clipboard) { navigator.clipboard.writeText(bg).then(ok, function () { window.prompt('Bağlantı', bg); }); } else { window.prompt('Bağlantı', bg); } return; }
  });
  /* RK-11 · Canlı kadran her çizimde kartları yeniden basar: yeni düzene çevrilir, şerit yüksekliği değiştiği için konum düğmesi ve detay payı yeniden ölçülür */
  var dsc = $('#ygDashScroll'); if (dsc) { new MutationObserver(function () { if (dsc.querySelector('.yg-dcard:not([data-rk])')) { mekanKartDuzenle(); window.dispatchEvent(new Event('resize')); } }).observe(dsc, { childList: true }); mekanKartDuzenle(); }
  /* Paylaşılan rota (?rota=): duraklar adresten okunur, üç uygulamaya çok duraklı aktarım bağları basılır */
  (function () {
    var m = /[?&]rota=([^&]+)/.exec(location.search); if (!m) { return; }
    var z; try { z = JSON.parse(decodeURIComponent(m[1])).map(function (x) { return { ad: x[0], lat: x[1], lng: x[2] }; }); } catch (e) { return; }
    if (!z || z.length < 2) { return; }
    /* E5b (12 Kas, panel düzeltmesi; prototipte aynı açık var): bozuk koordinatlı paylaşılan rota yok sayılır, Google/Apple/Yandex
       bağlarına `NaN,NaN` yazılmaz. Geçerli: sonlu sayı, enlem ±90, boylam ±180, ad boş değil */
    if (z.some(function (n) { var la = typeof n.lat === 'number' ? n.lat : NaN, ln = typeof n.lng === 'number' ? n.lng : NaN; return !isFinite(la) || !isFinite(ln) || Math.abs(la) > 90 || Math.abs(ln) > 180 || !String(n.ad == null ? '' : n.ad).trim(); })) { return; }
    var gl = etaplar(z, mobil() ? 3 : 9);
    $('section.yg-katman').insertAdjacentHTML('beforebegin', '<section class="yg-aktar" id="ygPaylasilan" aria-label="Paylaşılan rota"><div class="yg-katman-bas"><span class="yg-eyebrow">Paylaşılan rota</span><span class="yg-aktar-sayi">' + z.length + ' nokta · ' + (z.length - 2) + ' ara durak</span></div><p class="yg-aktar-not">' + kac(z.map(kisa).join(' → ')) + '</p><div class="yg-aktar-liste">' + aktarDugme('fa-brands fa-google', 'Google Maps', gl, googleBag) + aktarDugme('fa-brands fa-apple', 'Apple Maps', [z], appleBag) + aktarDugme('fa-brands fa-yandex', 'Yandex', [z], yandexBag) + '</div></section>');
    /* Görev 30 B-ROUTE-YENİ-02 (tur 1a): kullanıcı güzergâhı değiştirince (mekân, ara durak, yön) bu blok açılıştaki zinciri göstermeye
       devam ediyor, aşağıdaki "Navigasyona Aktar"la içeriği farklı ikinci bir Google Maps düğmesi kalıyordu. Güncel zincir paylaşılan
       zincirden ayrılınca blok gizlenir; tek navigasyon bağı Navigasyona Aktar'dır (aynı `dgRotaApi.zincir()`). Zincir yeniden aynı
       olursa (değişiklik geri alınırsa) blok döner. */
    var blok = $('#ygPaylasilan');
    var ayniMi = function (a, b) { return a.length === b.length && a.every(function (n, i) { return Math.abs(+n.lat - +b[i].lat) < 1e-4 && Math.abs(+n.lng - +b[i].lng) < 1e-4; }); };
    var paylasilaniKoru = function () { var api = window.dgRotaApi, g = api ? api.zincir() : []; blok.hidden = g.length >= 2 && !ayniMi(g, z); };
    document.addEventListener('dg:rota', function () { setTimeout(paylasilaniKoru, 0); });
    ['#ygStopList', '#ygPlan'].forEach(function (s) { var el = $(s); if (el) { new MutationObserver(function () { setTimeout(paylasilaniKoru, 0); }).observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] }); } });
  })();
  /* E9 (12 Kas) · Mekânlar kartı "Dada Route'a Ekle" ve mekân detayı "Güzergâhını Planla" `?durak=<slug>` taşır. Prototip parametreyi
     yalnız yazıyor (sayfa/mekanlar.js:113), okumuyor; panel sunucusu yayındaki mekânı boot'a koyar (`RotaDenetleyicisi::index`,
     `durak: {id, ad, lat, lng}`; geçersiz slug boot'a hiç girmez) ve burada prototipin kendi "Rotaya ekle" mekanizmasıyla
     (`dgRotaApi.durakYap`, rota-katman.js:87) ara durak olur. Başlangıç/varış boşsa durak ikisinin arasında bekler, rota ikinci nokta
     girilince çizilir. Koordinatı geçersiz kayıt yok sayılır. */
  (function () {
    var harita = $('#routeMap[data-boot]'), api = window.dgRotaApi, d;
    if (!harita || !api || !api.durakYap) { return; }
    var boot;
    try { boot = JSON.parse(harita.getAttribute('data-boot') || '{}') || {}; d = boot.durak; } catch (e) { return; }
    /* B-UY-14: bağdaki mekân bulunamadı / yayında değil — sessiz kalmaz. */
    if (boot.durakBulunamadi && api.bildir) { api.bildir('Bağlantıdaki mekân bulunamadı ya da artık yayında değil.', 'fa-circle-exclamation'); return; }
    if (!d || typeof d.lat !== 'number' || typeof d.lng !== 'number' || !isFinite(d.lat) || !isFinite(d.lng) || Math.abs(d.lat) > 90 || Math.abs(d.lng) > 180 || !String(d.ad || '').trim()) { return; }
    api.durakYap({ id: d.id, ad: String(d.ad), lat: d.lat, lng: d.lng });
  })();
  /* Telefonda konum düğmesi (canlı FAB) sayfa yukarı kayınca başlığın altına girip kırpılıyordu: başlıkla çakışınca gizlenir */
  var fab = $('#ygLocate'), ust = $('.yg-top'), fabBekle = 0;
  var fabKontrol = function () { fabBekle = 0; if (!fab || !ust) { return; } fab.classList.toggle('yg-locate--ortu', fab.getBoundingClientRect().top < ust.getBoundingClientRect().bottom + 4); };
  var fabSirala = function () { if (!fabBekle) { fabBekle = requestAnimationFrame(fabKontrol); } };
  ['scroll', 'transitionend', 'touchend', 'mouseup'].forEach(function (o) { document.addEventListener(o, fabSirala, true); }); window.addEventListener('resize', fabSirala);
  new MutationObserver(fabSirala).observe($('.yg-panel'), { attributes: true, attributeFilter: ['class', 'style'] });
})();
/* İHTİYAÇLAR · İBADETHANE (e7, 12 Kas). kaynak: dadagourmet-prototip assets/js/sayfa/rota-katman.js @ c961713, değiştirilmeden kalıp:
   satır 61-71 (mesafeYaz, yakinlik, sapmaMetni), 87-91 (durakDugme), 101 (ibadetIkon), 128-134 (IHT), 158-170 (pin, pinleriCiz),
   176-188 (alt şerit sekmeleri, alt sekme klavyesi), 189-262 (ihtKart, seritYenile, ihtKartlarCiz, seritGoster, ihtSec, seritSec,
   durakBoya), 620-645 (sayaç ve başlık gözlemcileri, tıklama dağıtımı).
   uyarlama: noktalar prototipin örnek dizisi (`R.katman.ibadet`, `URET`) yerine sunucu ucundan (`uclar.ibadethane`, OpenStreetMap,
   yalnız FAAL ibadethane: `IbadethaneFaalligi`; Beyar 12 Kas). Uzaklık (`d`) ve rota başından km (`s`) sunucuda ölçülür. Prototipin
   `tarihi` alt katmanı (tarihi inanç yapıları) Beyar kararıyla gösterilmez. Dinlenme alanı ve Karavan parkı verisiz: grupta yok.
   "prototip örneği" etiketinin yerinde OpenStreetMap atfı (ODbL). Uç boot'ta yoksa (aktif kayıt yok) hiçbir düğüm eklenmez. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var kac = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var BOOT = {}; try { BOOT = JSON.parse($('#routeMap').getAttribute('data-boot')) || {}; } catch (e) { BOOT = {}; }
  var UC = (BOOT.uclar || {}).ibadethane, UCM = (BOOT.uclar || {}).mola, L = window.L, dash = $('#ygDash'), ozet = $('#ygSummary');
  if ((!UC && !UCM) || !L || !dash || !ozet || typeof fetch !== 'function') { return; }
  var HIZ = BOOT.sapmaHiziKmS || 55, TAM_KM = BOOT.tamYolUstuKm || 1;
  var harita = function () { return window.dgRotaHarita || null; };

  /* ---- Canlı kart dili (dada-route.js `proxLabel`, `sapmaMetni`): tüm kartlarda aynı ---- */
  var mesafeYaz = function (d) { return d < 1 ? (Math.round(d * 100) * 10) + ' m' : Math.round(d) + ' km'; };
  var yakinlik = function (d) { return d < 0.5 ? 'Tam yol üstü' : (d <= TAM_KM ? 'Yol üstü' : 'Yola yakın') + ' · ' + mesafeYaz(d); };
  var sapmaMetni = function (d) {
    var api = window.dgRotaApi, k1 = Math.round(d * 10) / 10;   // SORU 4a: ondalık sayfa dilinde (dada-route.js `ondalik`)
    var dk = Math.max(0, Math.round(d * 2 / HIZ * 60)), km = d < 1 ? (Math.round(d * 100) * 10) + ' m' : (api && api.ondalik ? api.ondalik(k1) : String(k1).replace('.', ',')) + ' km';
    return 'Rotadan ' + km + (dk <= 0 ? ' · yolculuğa süre eklemez' : ' · yolculuğa yaklaşık ' + dk + ' dakika ekler');
  };
  var rotaBlok = function (tier, durum, km, dk, tam) {
    return '<span class="yd-rota" title="' + kac(tam) + '"><span class="yd-tag ' + tier + '">' + kac(durum) + '</span>' +
      '<span class="yd-olcu" aria-hidden="true"><i class="fa-solid fa-arrows-left-right"></i>Rotadan ' + kac(km) + '</span>' +
      '<span class="yd-olcu" aria-hidden="true"><i class="fa-regular fa-clock"></i>' + (dk > 0 ? 'Yaklaşık +' + dk + ' dk' : 'Süre eklemez') + '</span>' +
      '<span class="yd-detour">' + kac(tam) + '</span></span>';
  };
  /* Rotaya ekle düğmesi: mevcut ara durak mekanizması (`dgRotaApi.durakYap`); etiket rotadaysa değişir */
  var durakDugme = function (ad, lat, lng, etiket, sinif) {
    return '<button type="button" class="' + (sinif || 'yg-kl-durak') + '" data-durak="' + kac(ad) + '" data-lat="' + lat + '" data-lng="' + lng + '" data-etiket="' + kac(etiket.join('|')) + '" aria-pressed="false">' +
      '<span>' + etiket[0] + '</span></button>';
  };
  var ibadetIkon = function (t) { return /Kilise/.test(t) ? 'fa-church' : /Sinagog/.test(t) ? 'fa-synagogue' : /Cemevi|Manastır|Tapınak|İbadethane/.test(t) ? 'fa-place-of-worship' : 'fa-mosque'; };

  /* Revize 20 Kas m.15: İbadethane tek grup değil — tümü + tür alt sekmeleri (cami, mescit, kilise, sinagog, cemevi). Türü sunucu verir
     (`Ibadethane::tur()`); Manastır kilise sekmesinde, Tapınak ve adı belirsiz ibadethane yalnız "İbadethane"de. Boş tür sekmesi pasif */
  /* `var` (yeniden atanır: ibadethane ucu yoksa yalnız Mola) */
  var IHT = [{ id: 'ibadet', ad: 'İbadethane', ikon: 'fa-place-of-worship' }, { id: 'cami', ad: 'Cami', ikon: 'fa-mosque' }, { id: 'mescit', ad: 'Mescit', ikon: 'fa-mosque' },
    { id: 'kilise', ad: 'Kilise', ikon: 'fa-church' }, { id: 'sinagog', ad: 'Sinagog', ikon: 'fa-synagogue' }, { id: 'cemevi', ad: 'Cemevi', ikon: 'fa-place-of-worship' }];
  var TUR_GRUP = { Cami: 'cami', Mescit: 'mescit', Kilise: 'kilise', 'Manastır': 'kilise', Sinagog: 'sinagog', Cemevi: 'cemevi' };
  /* Patron P13 (20 Kas): İhtiyaçlar'da Mola da ayrı alt sekme (uç `uclar.mola`, OpenStreetMap: dinlenme, servis alanı, karavan parkı;
     prototip `rota-katman.js` ikonK dinlenme `fa-bed`, karavan `fa-caravan`). Haritada her tür kendi ikonuyla, mola pinleri prototipin
     `yg-katman-pin--dinlenme` rengiyle (ibadethane mavi). Uç boot'ta yoksa (aktif kayıt yok) sekme basılmaz. */
  var MOLA_IKON = { dinlenme: 'fa-bed', servis: 'fa-mug-hot', karavan: 'fa-caravan' };
  if (UCM) { IHT.push({ id: 'mola', ad: 'Mola', ikon: 'fa-mug-hot', sinif: 'dinlenme' }); }
  if (!UC) { IHT = IHT.filter(function (g) { return g.id === 'mola'; }); }
  /* Görev 30 B-ROUTE-02: ibadethane ucu her rota çiziminde (katman kapalıyken de) soruluyordu; soğuk istek 3–8 sn. Uç yalnız
     kullanıcı İbadethane katmanını ya da şeritte İhtiyaçlar sekmesini açınca (`istendi`) sorulur; sonra her yeni rotada
     yenilenir. Sorulmadan önce sekme sayısı boş (bilinmiyor), 0 değil. */
  var ihtVeri = {}, ihtSayi = null, ihtToplam = 0, sonAnahtar = null, seq = 0, durumMetni = '', istendi = false, ihtHata = false, molaHata = false;
  var rotaVar = function () { var api = window.dgRotaApi; return !ozet.hidden && !!(api && api.token && api.token()); };
  var yenile;
  var veriAl = function () {
    var api = window.dgRotaApi, token = api && api.token ? api.token() : null, alt = api && api.alternatif ? api.alternatif() : 0;
    if (!rotaVar() || !istendi) { sonAnahtar = null; ihtVeri = {}; ihtToplam = 0; ihtSayi = istendi ? 0 : null; durumMetni = ''; yenile(); return; }
    var kor = api && api.koridor ? api.koridor() : '';
    var anahtar = token + ':' + alt + ':' + kor; if (anahtar === sonAnahtar) { yenile(); return; }
    /* B-206: yüklenirken ve hata olunca sayı BİLİNMİYOR (null) — "0" basılmaz, "bu güzergâhta yok" denmez */
    sonAnahtar = anahtar; var s = ++seq; ihtVeri = {}; ihtToplam = 0; ihtSayi = null; ihtHata = false; molaHata = false; durumMetni = 'Yol ihtiyaçları yükleniyor…'; yenile();
    var sorgu = '?token=' + encodeURIComponent(token) + '&alternatif=' + alt + (kor ? '&koridor=' + encodeURIComponent(kor) : '');
    var al = function (uc) {
      if (!uc) { return Promise.resolve(null); }
      return fetch(uc + sorgu, { credentials: 'same-origin', headers: { Accept: 'application/json' } }).then(function (r) {
        if (!r.ok) { var e = new Error('http'); e.status = r.status; throw e; } return r.json();
      });
    };
    /* B-206: mola ucu ayrı düşebilir — ibadethane gelirken mola sekmesi "yok" demesin, kendi hatasını ve Tekrar dene'yi bassın */
    Promise.all([al(UC), al(UCM).catch(function () { if (s === seq) { molaHata = true; } return null; })]).then(function (y) {
      if (s !== seq) { return; }
      var j = y[0] || {}, jm = y[1] || {};
      /* Görev 30 B-ROUTE-03: adsız kayıtta ad zaten tür ("Kilise"); kartta ikinci satır tekrar etmez. */
      ihtVeri.ibadet = (j.ibadethaneler || []).map(function (x) { return { tur: x.tur, n: { ad: x.ad, alt: x.adsiz ? '' : x.tur, lat: +x.lat, lng: +x.lng, ikon: ibadetIkon(x.tur + ' ' + x.ad) }, d: +x.rotadan_km, s: +x.rota_km }; });
      IHT.forEach(function (g) { if (g.id !== 'ibadet' && g.id !== 'mola') { ihtVeri[g.id] = ihtVeri.ibadet.filter(function (x) { return TUR_GRUP[x.tur] === g.id; }); } });
      ihtVeri.mola = (jm.mola_noktalari || []).map(function (x) { return { tur: x.tur, n: { ad: x.ad, alt: x.adsiz ? '' : x.tur_ad, lat: +x.lat, lng: +x.lng, ikon: MOLA_IKON[x.tur] || 'fa-mug-hot', sinif: 'dinlenme' }, d: +x.rotadan_km, s: +x.rota_km }; });
      ihtSayi = ihtVeri.ibadet.length + ihtVeri.mola.length; ihtToplam = (+j.toplam || ihtVeri.ibadet.length) + (+jm.toplam || ihtVeri.mola.length);
      durumMetni = !ihtSayi ? 'Bu güzergâhta rotaya yakın ibadethane ya da mola noktası yok.' : '';
      yenile();
    }).catch(function (e) {
      if (s !== seq) { return; }
      if (e && e.status === 409) { sonAnahtar = null; }
      ihtVeri = {}; ihtToplam = 0; ihtSayi = null; ihtHata = !(e && e.status === 409);
      durumMetni = e && e.status === 409 ? 'Rota süresi doldu. Rotayı yeniden çiz.' : 'Yol ihtiyaçları şu an alınamadı. Daha sonra tekrar dene.';
      yenile();
    });
  };

  var iste = function () { if (istendi) { return; } istendi = true; veriAl(); };

  /* ---- Haritada göster/gizle (Katmanlar): yalnız pin; liste İhtiyaçlar sekmesinde ---- */
  var telefon = function () { return window.matchMedia('(max-width:860px)').matches; };
  var grup = { ibadet: L.layerGroup() }, acik = {};
  var pin = function (k, n) {
    var i = L.divIcon({ className: 'yg-katman-pin yg-katman-pin--' + (n.sinif || k), html: '<i class="fa-solid ' + n.ikon + '" aria-hidden="true"></i>', iconSize: [30, 30], iconAnchor: [15, 15] });
    var metin = kac(n.ad + (n.alt && n.alt !== n.ad ? ' · ' + n.alt : ''));
    if (!telefon()) { return L.marker([n.lat, n.lng], { icon: i, title: n.ad }).bindPopup(metin); }
    /* RM-11 · Bulgu #13: telefonda balon dar ve güvenli dolgulu; dolgu dokunuş anında ölçülür (alt sayfa kipi değişmiş olabilir) */
    return L.marker([n.lat, n.lng], { icon: i, title: n.ad }).on('click', function () {
      var p = this.getPopup(), alt = parseFloat(getComputedStyle($('.yg-app')).getPropertyValue('--rm-alt')) || 0; if (!p) { return; }
      p.options.maxWidth = Math.min(260, window.innerWidth - 90); p.options.autoPanPaddingBottomRight = L.point(20, Math.round(alt) + 16);
    }).bindPopup(metin, { maxWidth: Math.min(260, window.innerWidth - 90), autoPanPaddingTopLeft: L.point(20, 70) });
  };
  var pinleriCiz = function () {
    Object.keys(grup).forEach(function (k) {
      grup[k].clearLayers(); if (!acik[k]) { return; }
      (ihtVeri[k === 'ibadet' ? (ihtGrup || 'ibadet') : k] || []).forEach(function (x) { grup[k].addLayer(pin(k, x.n)); });
    });
  };

  /* ---- Alt şerit: Mekânlar | İhtiyaçlar. "Mekânlar" canlı kadranın kendisi. Sekmeler canlı başlık satırının içinde (Beyar 11 Kas D7/K4);
     D16: İhtiyaçlar etkinken aynı satırda ikincil alt sekmeler; şeritte yalnız seçili grubun kartları ---- */
  var seritAktif = 'mekan', ihtGrup = null;
  $('.yg-dash-title').insertAdjacentHTML('afterend', '<div class="yg-serit-kap" data-scroll-fade><div class="yg-dash-sekmeler" id="ygSerit" role="tablist" aria-label="Yol üstü şeridi" hidden></div>' +
    '<div class="yg-ih-sekmeler" id="ygIhSekme" role="tablist" aria-label="İhtiyaç grupları" hidden></div></div><a class="yg-ih-ornek yg-ih-atif" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" hidden>© OpenStreetMap</a>');
  $('#ygDashScroll').insertAdjacentHTML('afterend', '<div class="yg-dash-scroll yg-dash-katman" id="ygDashKatman" role="tabpanel" aria-label="Yol İhtiyaçları" data-scroll-fade hidden></div>');
  if (window.ScrollAffordance) { window.ScrollAffordance.wire($('#ygDashKatman')); window.ScrollAffordance.wire($('.yg-serit-kap')); }
  var durakBoya = function () {
    var api = window.dgRotaApi, l = api ? api.duraklar() : [];
    $$('#ygDashKatman [data-durak]').forEach(function (b) {
      var la = +b.dataset.lat, ln = +b.dataset.lng;
      var on = l.some(function (d) { return d && d.ad === b.dataset.durak && (d.lat == null || Math.abs(d.lat - la) + Math.abs(d.lng - ln) < 0.002); });
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var e = (b.dataset.etiket || 'Ara durak ekle|Durakta').split('|'), s = b.querySelector('span'); if (s) { s.textContent = on ? e[1] : e[0]; }
    });
  };
  /* Kart: Mekânlar kartıyla aynı kalıp (`.yg-dcard`, RK-11): görsel yerine tür ikonu; "Rotaya ekle" görsel kutusunun altında */
  var ihtKart = function (g, x) {
    var tam = x.d <= TAM_KM;
    return '<article class="yg-dcard yg-dcard--katman" data-kart-lat="' + x.n.lat + '" data-kart-lng="' + x.n.lng + '"><span class="yd-media yg-katman-pin--' + (x.n.sinif || g.id) + '"><i class="fa-solid ' + x.n.ikon + '" aria-hidden="true"></i>' +
      durakDugme(x.n.ad, x.n.lat, x.n.lng, ['Rotaya ekle', 'Rotada'], 'yg-kl-durak yg-ih-ekle') + '</span>' +
      '<span class="yd-body"><span class="yd-ust"><span class="yd-name" title="' + kac(x.n.ad) + '">' + kac(x.n.ad) + '</span><span class="yd-loc" title="' + kac(x.n.alt || '') + '">' + kac(x.n.alt === '' ? '' : (x.n.alt || g.ad)) + '</span></span>' +
      rotaBlok(tam ? 'on' : 'near', yakinlik(x.d).split(' · ')[0], sapmaMetni(x.d).split(' · ')[0].replace('Rotadan ', ''), Math.max(0, Math.round(x.d * 2 / HIZ * 60)), sapmaMetni(x.d)) + '</span></article>';
  };
  var ihtKartlarCiz = function () {
    var g = IHT.filter(function (x) { return x.id === ihtGrup; })[0] || IHT[0], l = ihtVeri[g.id] || [], kap = $('#ygDashKatman');
    /* B-215: birleşik ad sözlükte tek anahtar değil ("Yol İhtiyaçları · İbadethane"); parçalar ayrı çevrilir. TR sayfada sözlük yok → aynen. */
    var cv = window.DADA_JS_CEVIRI || {};
    kap.setAttribute('aria-label', (cv['Yol İhtiyaçları'] || 'Yol İhtiyaçları') + ' · ' + (cv[g.ad] || g.ad));
    /* Revize 20 Kas m.14: şeridin başındaki "Koridorda N ibadethane · rota boyunca M gösteriliyor" yazısı kalktı; kartlar soldan başlar */
    /* B-206 (yeniden): veri gelmeden (ihtSayi null) "bu güzergâhta yok" denmez; hata iletisinin yanında Tekrar dene (`.yg-retry`) */
    var grupHata = ihtHata || (g.id === 'mola' && molaHata);
    var bos = (g.id === 'mola' && molaHata && !ihtHata) ? 'Yol ihtiyaçları şu an alınamadı. Daha sonra tekrar dene.'
      : durumMetni || (ihtSayi === null ? 'Yol ihtiyaçları yükleniyor…' : (g.id === 'mola' ? 'Bu güzergâhta mola noktası yok.' : 'Bu güzergâhta ibadethane yok.'));
    kap.innerHTML = l.length ? l.map(function (x) { return ihtKart(g, x); }).join('') : '<p class="yg-kl-bos">' + kac(bos) + (grupHata ? ' <button class="yg-retry" type="button" data-ih-tekrar><i class="fa-solid fa-rotate-right" aria-hidden="true"></i> Tekrar dene</button>' : '') + '</p>';
    kap.scrollLeft = 0; durakBoya();
    if (window.ScrollAffordance) { window.ScrollAffordance.sync(kap); }
  };
  /* Seçilen alt sekme dar ekranda yarım kalmasın: sekme satırı yalnız yatay kayar */
  var seritGoster = function (b) {
    var k = $('.yg-serit-kap'); if (!k) { return; } var s = k.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (r.right > s.right - 8) { k.scrollLeft += r.right - s.right + 8; } else if (r.left < s.left + 8) { k.scrollLeft -= s.left + 8 - r.left; }
  };
  var ihtSec = function (id, odak) {
    ihtGrup = id;
    $$('#ygIhSekme [data-ih-grup]').forEach(function (b) { var on = b.dataset.ihGrup === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) { seritGoster(b); if (odak) { b.focus({ preventScroll: true }); } } });
    ihtKartlarCiz(); pinleriCiz();
  };
  var seritSec = function (k) {
    seritAktif = k; $$('#ygSerit [data-serit]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.serit === k ? 'true' : 'false'); });
    var m = k === 'mekan', kap = $('#ygDashKatman'); $('#ygDashScroll').hidden = !m; kap.hidden = m; dash.classList.toggle('yg-dash--katman-sekme', !m);
    /* Revize 20 Kas m.12: Katmanlar'daki "İhtiyaç · haritada göster" düğmesi kalktı; ibadethane pinleri İhtiyaçlar sekmesi açıkken haritada */
    var hh = harita(); if (!!acik.ibadet !== !m) { acik.ibadet = !m; if (hh) { if (!m) { grup.ibadet.addTo(hh); } else { hh.removeLayer(grup.ibadet); } } pinleriCiz(); }
    $('#ygIhSekme').hidden = m; $('.yg-ih-atif').hidden = m;
    var bt = $('#ygDashTitleTxt'); if (bt) { bt.textContent = m ? 'Yol üstü mekânlar' : 'Yol İhtiyaçları'; }
    /* B-212: sekme değişince satır BAŞA döner — Mekânlar | Yol İhtiyaçları her zaman görünür. Eskiden İhtiyaçlar açılınca satır alt
       sekmelerin sonuna kadar kayıyordu: 390'da iki ana sekme ekran dışına çıkıyor (geri dönüş görünmüyordu), 1440'ta Mekânlar şerit
       başlığının altına giriyordu. Alt sekmeler aynı satırda yatay kaydırmayla (kaydırma ipucu) erişilir; seçilen alt sekme
       `seritGoster` ile görünür kalır. */
    var sk = $('.yg-serit-kap');
    if (sk) { sk.scrollLeft = 0; if (window.ScrollAffordance) { window.ScrollAffordance.sync(sk); } }
    if (!m && window.ScrollAffordance) { window.ScrollAffordance.sync(kap); }
    durakBoya();
    /* Şerit yüksekliği sekmeyle değişebilir: canlı betik konum düğmesi ve detay kartı payını `resize`da yeniden ölçer */
    window.dispatchEvent(new Event('resize'));
  };
  var seritYenile = function () {
    var gastro = !document.body.classList.contains('gastronomi-kapali'), rota = rotaVar();
    var sekme = (gastro ? [['mekan', 'fa-utensils', 'Mekânlar', ($('#ygDashCount') || {}).textContent || '']] : []).concat(rota ? [['ihtiyac', 'fa-hand-holding-heart', 'Yol İhtiyaçları', ihtSayi]] : []);
    if (!sekme.some(function (t) { return t[0] === seritAktif; })) { seritAktif = sekme.length ? sekme[0][0] : 'mekan'; }
    $('#ygSerit').innerHTML = sekme.map(function (t) { return '<button type="button" role="tab" class="yg-serit-sekme" data-serit="' + t[0] + '" aria-selected="false" aria-controls="' + (t[0] === 'mekan' ? 'ygDashScroll' : 'ygDashKatman') + '"><i class="fa-solid ' + t[1] + '" aria-hidden="true"></i>' + t[2] + (t[3] === null || t[3] === '' ? '' : ' <span class="yg-dash-cnt">' + t[3] + '</span>') + '</button>'; }).join('');
    $('#ygSerit').hidden = !rota; dash.classList.toggle('yg-dash--katmanli', rota);
    /* Varsayılan alt sekme kartı olan ilk grup; kartı olmayan grup sekmesi pasif */
    var dolu = function (g) { return (ihtVeri[g.id] || []).length > 0; };
    if (!IHT.some(function (g) { return g.id === ihtGrup && dolu(g); })) { ihtGrup = IHT[0].id; }
    $('#ygIhSekme').innerHTML = IHT.map(function (g) {
      var n = (ihtVeri[g.id] || []).length, on = g.id === ihtGrup;
      return '<button type="button" role="tab" class="yg-ih-sekme" data-ih-grup="' + g.id + '" aria-selected="' + on + '" aria-controls="ygDashKatman" tabindex="' + (on ? 0 : -1) + '" title="' + g.ad + '"' + (n || (g.id === 'mola' && molaHata) ? '' : ' disabled') + '><i class="fa-solid ' + g.ikon + '" aria-hidden="true"></i><span class="yg-ih-ad">' + g.ad + '</span> <span class="yg-ih-sayi">' + (ihtSayi === null || (g.id === 'mola' && molaHata) ? '' : n) + '</span></button>';
    }).join('');
    ihtKartlarCiz();
    seritSec(seritAktif);
  };
  /* Panel eki (prototipte yok, orada koridorda her zaman mekân var): canlı kadran koridorda mekân yoksa şeridi gizler
     (dada-route.js `renderDash`); ibadethane varken şerit İhtiyaçlar sekmesiyle açık kalır, yoksa canlının kararı geçerli */
  /* Görev 30 B-ROUTE-09: ibadethane yanıtı mekânlardan önce gelince şerit İhtiyaçlar'da açılıyor ve mekânlar gelince orada
     kalıyordu. Şerit İhtiyaçlar'a KENDİLİĞİNDEN geçtiyse (`otoIhtiyac`) mekân kartları gelince Mekânlar'a döner; kullanıcı
     sekmeyi kendisi seçtiyse dokunulmaz. */
  var otoIhtiyac = false;
  var mekanGelince = function () {
    if (!otoIhtiyac || !$('#ygDashScroll .yg-dcard')) { return; }
    otoIhtiyac = false; dash.removeAttribute('data-ihtiyac-serit'); seritSec('mekan');
  };
  var seritiKoru = function () {
    var mekanVar = !!$('#ygDashScroll .yg-dcard'), gerek = rotaVar() && ihtSayi > 0 && !mekanVar;
    if (gerek && dash.hidden) { dash.hidden = false; dash.setAttribute('data-ihtiyac-serit', '1'); seritAktif = 'ihtiyac'; otoIhtiyac = true; seritSec('ihtiyac'); }
    else if (!gerek && !mekanVar && dash.hasAttribute('data-ihtiyac-serit')) { dash.hidden = true; window.dispatchEvent(new Event('resize')); }
    if (dash.hidden || mekanVar) { dash.removeAttribute('data-ihtiyac-serit'); }
  };
  new MutationObserver(function () { if (dash.hidden) { setTimeout(seritiKoru, 0); } }).observe(dash, { attributes: true, attributeFilter: ['hidden'] });
  yenile = function () { pinleriCiz(); seritYenile(); seritiKoru(); };
  new MutationObserver(function () { setTimeout(mekanGelince, 0); }).observe($('#ygDashScroll'), { childList: true });

  /* Alt sekme klavyesi: ok tuşları, Home, End; pasif grup atlanır */
  $('#ygIhSekme').addEventListener('keydown', function (e) {
    var l = $$('#ygIhSekme [data-ih-grup]:not([disabled])'), n = l.indexOf(document.activeElement); if (n < 0) { return; }
    var y = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: l.length - 1 }[e.key]; if (y === undefined) { return; }
    e.preventDefault(); y = (y + l.length) % l.length; ihtSec(l[y].dataset.ihGrup, true);
  });
  document.addEventListener('dg:rota', function () { setTimeout(veriAl, 0); });
  /* Revize 20 Kas m.16: sapma toleransı değişince ibadethane koridoru da (`koridor`) */
  document.addEventListener('dg:tolerans', function () { setTimeout(veriAl, 0); });
  new MutationObserver(function () { setTimeout(veriAl, 0); }).observe(ozet, { attributes: true, attributeFilter: ['hidden'] });
  /* Mekân sayısı canlı kadranda değişince sekme sayısı tazelenir; canlı kadran başlığı geri yazınca İhtiyaçlar başlığı korunur */
  var dc = $('#ygDashCount'); if (dc) { new MutationObserver(function () { var s = $('#ygSerit [data-serit="mekan"] .yg-dash-cnt'); if (s && dc.textContent) { s.textContent = dc.textContent; } else if (s) { s.remove(); } else if (dc.textContent) { seritYenile(); } })   /* B-206: boş sayı rozeti (beyaz daire) basılmaz */.observe(dc, { childList: true, characterData: true, subtree: true }); }
  /* B-207: Türkçe dışı sayfada `dil-cevirmeni.js` başlığı çevirir ("Road needs"); çeviri de "korunan başlık" sayılmazsa bu gözlemci
     Türkçeyi geri yazar, çevirmen yine çevirir — iki gözlemci birbirini sonsuz besler ve sekme donar. Çevrilmiş karşılık da kabul.
     Sözlük (`ceviri/<dil>.js`) `defer` ile bu betikten SONRA yüklenir: karşılık gözlemci çalışırken okunur. */
  var IHT_BASLIK = 'Yol İhtiyaçları';
  var dtt = $('#ygDashTitleTxt'); if (dtt) { new MutationObserver(function () { var t = dtt.textContent.trim(), c = (window.DADA_JS_CEVIRI || {})[IHT_BASLIK]; if (seritAktif !== 'mekan' && t !== IHT_BASLIK && t !== c) { dtt.textContent = IHT_BASLIK; } }).observe(dtt, { childList: true, characterData: true, subtree: true }); }
  var durakListesi = $('#ygStopList'); if (durakListesi) { new MutationObserver(durakBoya).observe(durakListesi, { childList: true, subtree: true }); }
  document.addEventListener('click', function (e) {
    var ig = e.target.closest('[data-ih-grup]'); if (ig) { if (!ig.disabled) { ihtSec(ig.dataset.ihGrup); } return; }
    if (e.target.closest('[data-ih-tekrar]')) { sonAnahtar = null; veriAl(); return; }
    var sk2 = e.target.closest('[data-serit]'); if (sk2) { otoIhtiyac = false; seritSec(sk2.dataset.serit); if (sk2.dataset.serit === 'ihtiyac') { iste(); } return; }
    var d = e.target.closest('#ygDashKatman [data-durak]');
    if (d && window.dgRotaApi) { if (d.getAttribute('aria-pressed') !== 'true') { window.dgRotaApi.durakYap({ ad: d.dataset.durak, lat: +d.dataset.lat, lng: +d.dataset.lng }); } durakBoya(); return; }
    var kk = e.target.closest('#ygDashKatman [data-kart-lat]'), h = harita(); if (kk && h) { h.flyTo([+kk.dataset.kartLat, +kk.dataset.kartLng], Math.max(h.getZoom(), 10), { duration: 0.6 }); return; }
    var k = e.target.closest('[data-katman="ibadet"]');
    if (k) {
      var on = k.getAttribute('aria-pressed') !== 'true', ad = k.dataset.katman, hh = harita(); k.setAttribute('aria-pressed', on ? 'true' : 'false');
      acik[ad] = on; if (hh) { if (on) { grup[ad].addTo(hh); } else { hh.removeLayer(grup[ad]); } } pinleriCiz(); if (on) { iste(); } return;
    }
    /* Gastronomi düğmesi (dada-route.js) `gastronomi-kapali`yı değiştirir: şerit sekmeleri ardından yeniden kurulur */
    if (e.target.closest('[data-katman="gastronomi"]')) { setTimeout(seritYenile, 0); }
  });
  veriAl();
})();
/* YOL ÜSTÜ İLLER (Revize 20 Kas m.17 — Beyar: "yöresel/tescilli lezzetler bölümü prototipteki hâliyle geri"). kaynak: dadagourmet-prototip
   assets/js/sayfa/rota-katman.js @ 91d60f4, değiştirilmeden kalıp: satır 87-91 (durakDugme, `yg-il-cip`), 295-303 (durakBoya), 363-421
   (ekAl, urunSatir, bolum, ilKart, SINIR, govdeOlc, govdeIz, govdeKur, seritRO), 423-490 (il seçici, ilKartCiz, cipGoster, ilSec, ilEsle,
   seçici klavyesi, il rozeti), 491-555 (rozet yerleşimi D18 / RM-11, rozetAlan, ilBolumuGorunur, rozetSonra), 556-564 (ilOne), 677-678
   (rozet ve başlık tıklaması).
   uyarlama: il listesi prototipin örnek koridoru (`dgRotaIller`, `DG_YERLER`) yerine rota ucunun `il_meshurlari`ndan (`dgRotaApi.iller()`,
   etkin seçenek; `GecisRehberi` + `CografiIsaretServisi`, TÜRKPATENT tescilli); ürün durağı konumu sunucuda (`IlMeshurlari::konumla`, prototip
   `urunKonum` kuralı). "prototip örneği" etiketi ve örnek dip notu yok; dipte kaynak satırı. Ek (prototipte yok, Beyar 20 Kas): Ne Yenir?
   ürününü menüsünde taşıyan koridor mekânı ürün satırında "Burada yenir: <mekân>" çipiyle (`isaretler`, `YoreselLezzetEslestirici`);
   çip mekân detayını açar (`dgRotaApi.mekanAc`). Tescil verisi olmayan il çipi pasif ("Bu ilde tescilli ürün kaydı yok"). */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); }, $$ = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var kac = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var iller = $('#ygIller'), ozet = $('#ygSummary'), h = window.dgRotaHarita, L = window.L;
  if (!iller || !ozet || !h || !L || !$('#ygIlKart')) { return; }
  var telefon = function () { return window.matchMedia('(max-width:860px)').matches; };
  var durakDugme = function (ad, lat, lng, etiket, sinif) {
    return '<button type="button" class="' + (sinif || 'yg-kl-durak') + '" data-durak="' + kac(ad) + '" data-lat="' + lat + '" data-lng="' + lng + '" data-etiket="' + kac(etiket.join('|')) + '" aria-pressed="false">' +
      (sinif === 'yg-il-cip' ? '<i class="fa-solid fa-plus" aria-hidden="true"></i> ' : '') + '<span>' + etiket[0] + '</span></button>';
  };
  var durakBoya = function () {
    var api = window.dgRotaApi, l = api ? api.duraklar() : [];
    $$('#ygIlKart [data-durak]').forEach(function (b) {
      var la = +b.dataset.lat, ln = +b.dataset.lng;
      var on = l.some(function (d) { return d && d.ad === b.dataset.durak && (d.lat == null || Math.abs(d.lat - la) + Math.abs(d.lng - ln) < 0.002); });
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var e = (b.dataset.etiket || 'Ara durak ekle|Durakta').split('|'), s = b.querySelector('span'); if (s) { s.textContent = on ? e[1] : e[0]; }
    });
  };
  /* ---- Coğrafi İşaret ve Kültür Kartı (R2.1, R2.2): rotanın geçtiği her il için "{İl}'in meşhurları" ---- */
  var ekAl = function (ad) {
    var sesli = (ad.toLocaleLowerCase('tr').match(/[aeıioöuü]/g) || ['e']).pop(), son = /[aeıioöuü]$/.test(ad.toLocaleLowerCase('tr'));
    var ek = { a: 'ın', 'ı': 'ın', e: 'in', i: 'in', o: 'un', u: 'un', 'ö': 'ün', 'ü': 'ün' }[sesli];
    return ad + '’' + (son ? 'n' : '') + ek;
  };
  /* SORU 4b (lead kararı, 21 Kas): "Bursa’nın …" iyelikli cümleler sözlükle çevrilemiyordu (il adı ekli). Türkçe sayfada metin AYNEN;
     öbür dillerde il adı eksiz, yer tutuculu Türkçe kalıp yazılır (`ceviri/<dil>.js` kalıpları çevirir). Bilgi cümlesinin parçaları
     arasında boş yorum düğümü: her parça ayrı metin düğümüdür, görünen metin bitişik kalır. */
  var TR_SAYFA = (document.documentElement.getAttribute('lang') || 'tr').slice(0, 2).toLowerCase() === 'tr';
  var ilMeshurBaslik = function (il) { return TR_SAYFA ? ekAl(il) + ' meşhurları' : 'İl meşhurları: ' + il; };
  var ilMeshurListe = function (il) { return TR_SAYFA ? ekAl(il) + ' meşhurları listesi' : 'İl meşhurları listesi: ' + il; };
  var urunCipBaslik = function (il, ad, tip) { return TR_SAYFA ? ekAl(il) + ' ' + ad + (tip === 'yenir' ? ' burada yenir' : ' buradan alınır') : ad + ' (' + il + ')' + (tip === 'yenir' ? ' burada yenir' : ' buradan alınır'); };
  /* G/m44 (Beyar + patron 20 Kas): ürün satırındaki "+ Ara durak ekle / Durakta" kalktı (durak konumu yalnız il/ilçe merkeziydi). Ürüne
     dokununca "Nerede yenir? / Nereden alınır?" paneli: koridordaki o ürünü sunan mekânlar (`/dada-route/mekanlar` `urunler[].mekanlar[]`,
     `YoreselLezzetEslestirici`; sponsorlu olan işaretli, tıklanınca mekân detayı); yoksa bilgi kartı (tescil no, kaynak). Mobil aynı alan. */
  var urunVeri = function (il, u, tip) {
    var api = window.dgRotaApi, l = api && api.urunler ? api.urunler() : [];
    return l.filter(function (x) { return x.il === il.il && x.ad === u.ad && x.tur === tip; })[0] || null;
  };
  var acikUrun = null, urunNo = 0;
  var urunPanel = function (il, u, tip) {
    var v = urunVeri(il, u, tip), ml = v ? v.mekanlar || [] : [], fiil = tip === 'yenir' ? 'yendiği' : 'satıldığı';
    var bas = '<b class="yg-il-panel-bas">' + (tip === 'yenir' ? 'Nerede yenir?' : 'Nereden alınır?') + '</b>';
    if (ml.length) {
      return bas + '<div class="yg-il-cipler">' + ml.map(function (m) {
        return '<button type="button" class="yg-il-cip" data-mekan-ac="' + kac(m.id) + '"' + (m.kalem_id ? ' data-kalem="' + kac(m.kalem_id) + '"' : '') + (m.sponsor ? ' data-sponsor' : '') + ' title="' + kac(urunCipBaslik(il.il, u.ad, tip)) + '"><i class="fa-solid fa-utensils" aria-hidden="true"></i> <span>' + kac(m.ad) + '</span>' + (m.sponsor ? '<small class="yg-il-spon">Sponsorlu</small>' : '') + '</button>';
      }).join('') + '</div>';
    }
    var no = (v && v.tescil_no) || u.tescil_no, kaynak = (v && v.kaynak_url) || u.kaynak_url;
    if (!TR_SAYFA) {
      return bas + '<p class="yg-kl-bos">' + kac((tip === 'yenir' ? 'Coğrafi işaretli yemek: ' : 'Coğrafi işaretli ürün: ') + il.il) + (u.ilce ? '<!----> (' + kac(u.ilce) + ')' : '') +
        (no ? '<!----> · TÜRKPATENT tescil no ' + kac(no) : '') + '<!---->. Rotana yakın, bu ürünün ' + fiil + ' bir Dada Gourmet mekânı henüz yok.' +
        (kaynak ? ' <a href="' + kac(kaynak) + '" target="_blank" rel="noopener noreferrer">Tescil kaydı</a>' : '') + '</p>';
    }
    return bas + '<p class="yg-kl-bos">' + kac(ekAl(il.il)) + ' coğrafi işaretli ' + (tip === 'yenir' ? 'yemeği' : 'ürünü') + (u.ilce ? ' (' + kac(u.ilce) + ')' : '') + (no ? ' · TÜRKPATENT tescil no ' + kac(no) : '') + '. Rotana yakın, bu ürünün ' + fiil + ' bir Dada Gourmet mekânı henüz yok.' +
      (kaynak ? ' <a href="' + kac(kaynak) + '" target="_blank" rel="noopener noreferrer">Tescil kaydı</a>' : '') + '</p>';
  };
  var urunSatir = function (il, u, tip) {
    var anahtar = il.il + '|' + tip + '|' + u.ad, id = 'ygIlUrun' + (++urunNo), acik = acikUrun === anahtar;
    return '<li class="yg-il-urun"><button type="button" class="yg-il-urun-ac" data-urun="' + kac(anahtar) + '" aria-expanded="' + acik + '" aria-controls="' + id + '"><span class="yg-il-urun-ad">' + kac(u.ad) + '<small>' + kac((u.ilce ? u.ilce + ' · ' : '') + (u.tescil_no ? 'Tescil ' + u.tescil_no : 'Tescilli')) + '</small></span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>' +
      '<div class="yg-il-urun-panel" id="' + id + '"' + (acik ? '' : ' hidden') + '>' + urunPanel(il, u, tip) + '</div></li>';
  };
  var bolum = function (sinif, ik, ad, il, l, tip) {
    return '<section class="yg-il-bolum ' + sinif + '"><div class="yg-il-bolum-bas"><span class="yg-il-ikon"><i class="fa-solid ' + ik + '" aria-hidden="true"></i></span><b>' + ad + '</b><span class="yg-il-bolum-sayi">' + l.length + '</span></div>' + (l.length ? '<ul class="yg-il-urunler">' + l.map(function (u) { return urunSatir(il, u, tip); }).join('') + '</ul>' : '<p class="yg-kl-bos">Bu ilde ' + (tip === 'yenir' ? 'yemek' : 'paketli ürün') + ' tescili yok.</p>') + '</section>';
  };
  var ilUrun = function (i) { return (i.ye || []).length + (i.al || []).length; };
  var ilKart = function (il) {
    var var_ = ilUrun(il) > 0;
    var bas = '<header class="yg-il-kart-bas"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><h4>' + kac(ilMeshurBaslik(il.il)) + '</h4>' + (var_ ? '<span class="yg-il-rozet"><i class="fa-solid fa-certificate" aria-hidden="true"></i> Coğrafi işaretli</span>' : '') + '</header>';
    if (!var_) { return '<article class="yg-il-kart yg-il-kart--bos" data-il="' + kac(il.il) + '">' + bas + '<p class="yg-il-dip">Bu ilde tescilli ürün kaydı yok.</p></article>'; }
    return '<article class="yg-il-kart" data-il="' + kac(il.il) + '">' + bas + '<div class="yg-il-kayar"><div class="yg-il-govde" tabindex="0" aria-label="' + kac(ilMeshurListe(il.il)) + '">' + bolum('yg-il-yenir', 'fa-bowl-food', 'Meşhur lezzetleri', il, il.ye || [], 'yenir') + bolum('yg-il-alinir', 'fa-basket-shopping', 'Buradan alınır', il, il.al || [], 'alinir') + '</div></div>' + (ilUrun(il) > SINIR ? '<p class="yg-il-kaydir"><i class="fa-solid fa-arrows-up-down" aria-hidden="true"></i> ' + ilUrun(il) + ' ürünün ' + SINIR + '’i görünüyor; listeyi kaydır</p>' : '') +
      '<p class="yg-il-dip">Adlar TÜRKPATENT coğrafi işaret sicilinden. Ürüne dokun: rotana yakın nerede yenir, nereden alınır.</p></article>';
  };
  var SINIR = 5;
  var govdeOlc = function (g) {
    var r = g.querySelectorAll('.yg-il-urun'); g.style.maxHeight = '';
    if (r.length > SINIR && g.offsetParent) { g.style.maxHeight = Math.round(r[SINIR].getBoundingClientRect().top - g.getBoundingClientRect().top + g.scrollTop) + 'px'; }
    govdeIz(g);
  };
  var govdeIz = function (g) { var k = g.parentNode, alt = g.scrollHeight - g.clientHeight - g.scrollTop > 4; k.classList.toggle('has-scroll-b', alt); k.classList.toggle('has-scroll-t', g.scrollTop > 4); };
  var govdeRO = window.ResizeObserver ? new ResizeObserver(function (e) { e.forEach(function (x) { if (x.contentRect.width) { govdeOlc(x.target); } }); }) : null;
  var govdeKur = function () {
    $$('.yg-il-govde').forEach(function (g) {
      if (g.dataset.kur) { return; } g.dataset.kur = '1';
      g.addEventListener('scroll', function () { govdeIz(g); }, { passive: true });
      if (govdeRO) { govdeRO.observe(g); } govdeOlc(g);
    });
  };
  var seritRO = window.ResizeObserver && window.ScrollAffordance ? new ResizeObserver(function (e) { e.forEach(function (x) { window.ScrollAffordance.sync(x.target); }); }) : null;

  /* İl kartları yalnız güzergâhın geçtiği iller için, yolculuk sırasıyla. D15: aynı anda tek il kartı; üstte rota sırasıyla il seçici */
  var ilAnahtar = '', ilListe = [], ilSecili = null, secici = null, ilOzetEl = null;
  $('#ygIlKart').insertAdjacentHTML('beforebegin', '<div class="yg-fl-chips yg-il-secici" id="ygIlSecici" role="tablist" aria-label="Geçtiğin şehirler, rota sırasıyla" data-scroll-fade></div>');
  secici = $('#ygIlSecici'); $('#ygIlKart').setAttribute('role', 'tabpanel');
  if (window.ScrollAffordance) { window.ScrollAffordance.wire(secici); } if (seritRO) { seritRO.observe(secici); }
  var ib = $('#ygIllerBas'); if (ib) { ib.insertAdjacentHTML('beforeend', '<span class="yg-iller-ozet" id="ygIllerOzet"></span>'); ilOzetEl = $('#ygIllerOzet'); }
  var seciciCiz = function () {
    var veri = ilListe.filter(ilUrun), top = veri.reduce(function (t, i) { return t + ilUrun(i); }, 0);
    if (ilOzetEl) { ilOzetEl.textContent = ilListe.length ? ilListe.length + ' il · ' + top + ' tescilli ürün' : ''; }
    secici.innerHTML = ilListe.map(function (i) {
      var n = ilUrun(i), on = i.il === ilSecili;
      return '<button type="button" role="tab" class="yg-fl-chip yg-il-sec' + (on ? ' is-active' : '') + '" data-il-sec="' + kac(i.il) + '" aria-selected="' + on + '" aria-controls="ygIlKart" tabindex="' + (on ? 0 : -1) + '"' +
        (n ? '' : ' disabled title="Bu ilde tescilli ürün kaydı yok"') + '>' + kac(i.il) + ' <span class="yg-sv-kn">' + n + '</span></button>';
    }).join('');
    if (window.ScrollAffordance) { window.ScrollAffordance.sync(secici); }
  };
  var ilKartCiz = function () {
    var i = ilListe.filter(function (x) { return x.il === ilSecili; })[0];
    $('#ygIlKart').innerHTML = i ? ilKart(i) : '';
    govdeKur(); durakBoya();
  };
  var cipGoster = function (b) {
    if (!b) { return; } var s = secici.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (r.left < s.left + 8) { secici.scrollLeft -= s.left + 8 - r.left; } else if (r.right > s.right - 8) { secici.scrollLeft += r.right - s.right + 8; }
  };
  var ilSec = function (ad, odak) {
    var i = ilListe.filter(function (x) { return x.il === ad; })[0]; if (!i || !ilUrun(i)) { return false; }
    ilSecili = ad;
    $$('#ygIlSecici [data-il-sec]').forEach(function (b) { var on = b.dataset.ilSec === ad; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) { cipGoster(b); if (odak) { b.focus({ preventScroll: true }); } } });
    $$('.yg-il-harita-rozet').forEach(function (b) { b.classList.toggle('is-secili', b.dataset.ilOn === ad); }); rozetSonra(0);
    ilKartCiz();
    return true;
  };
  var ilEsle = function () {
    var api = window.dgRotaApi, l = ozet.hidden || !api || !api.iller ? [] : api.iller();
    var anahtar = l.map(function (i) { return i.il + ':' + ilUrun(i); }).join('|');
    if (anahtar !== ilAnahtar) {
      ilListe = l; ilAnahtar = anahtar;
      if (!l.some(function (i) { return i.il === ilSecili && ilUrun(i); })) { var ilk = l.filter(ilUrun)[0]; ilSecili = ilk ? ilk.il : null; }
      ilRozet(l); seciciCiz(); ilKartCiz();
    }
    iller.hidden = !l.length; govdeKur(); durakBoya();
    if (!iller.hidden && window.ScrollAffordance) { window.ScrollAffordance.sync(secici); }
  };
  secici.addEventListener('click', function (e) { var b = e.target.closest('[data-il-sec]'); if (b && !b.disabled) { ilSec(b.dataset.ilSec); var i = ilListe.filter(function (x) { return x.il === b.dataset.ilSec; })[0]; if (i && h.panInside && !telefon()) { h.panInside([i.lat, i.lng], { padding: [80, 80] }); } } });
  secici.addEventListener('keydown', function (e) {
    var l = $$('#ygIlSecici [data-il-sec]:not([disabled])'), n = l.indexOf(document.activeElement); if (n < 0) { return; }
    var y = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: l.length - 1 }[e.key]; if (y === undefined) { return; }
    e.preventDefault(); y = (y + l.length) % l.length; ilSec(l[y].dataset.ilSec, true);
  });
  /* Haritada il rozeti: rotanın geçtiği her ile küçük ad rozeti; tıklanınca il seçilir ve kartı öne gelir */
  var rozetler = L.layerGroup().addTo(h);
  var ilRozet = function (l) {
    rozetler.clearLayers();
    l.forEach(function (i) {
      var ik = L.divIcon({ className: 'yg-il-harita', html: '<button type="button" class="yg-il-harita-rozet' + (i.il === ilSecili ? ' is-secili' : '') + '" data-il-on="' + kac(i.il) + '"><i class="fa-solid fa-certificate" aria-hidden="true"></i>' + kac(i.il) + '</button>', iconSize: [0, 0] });
      rozetler.addLayer(L.marker([i.lat, i.lng], { icon: ik, keyboard: false, zIndexOffset: 900 }));
    });
    rozetSonra(0);
  };
  /* D18 · İl rozetleri durak pinlerinin ve birbirlerinin üstüne binmesin (üst, sağ, sol, alt denenir; yer yoksa gizlenir) */
  var ROZET_YER = ['ust', 'sag', 'sol', 'alt'];
  var rozetKes = function (a, b) { return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0; };
  var rozetPay = function (r, d) { return { left: r.left - d, top: r.top - d, right: r.right + d, bottom: r.bottom + d }; };
  var rozetDuzen = function () {
    var bs = $$('.yg-il-harita-rozet'); if (!bs.length) { return; }
    var urun = function (b) { var i = ilListe.filter(function (x) { return x.il === b.dataset.ilOn; })[0]; return i ? ilUrun(i) : 0; };
    var sira = bs.map(function (b, n) { return { b: b, n: n, o: (b.classList.contains('is-secili') ? 1000 : 0) + urun(b) }; }).sort(function (a, c) { return c.o - a.o || a.n - c.n; });
    var pinler = $$('#routeMap .yg-pin.stop').map(function (p) { return rozetPay(p.getBoundingClientRect(), 2); });
    var engel = !telefon() ? [] : $$('#routeMap .yg-katman-pin, #routeMap .yg-vpin, #routeMap .yg-vcluster, #routeMap .yg-yakit-pin, #routeMap .leaflet-control-zoom, #routeMap .rm-atif, #ygLocate').filter(function (p) { return p.offsetParent; }).map(function (p) { return rozetPay(p.getBoundingClientRect(), 2); });
    var dolu = pinler.concat(engel), alan = rozetAlan();
    var sadeIl = null;
    if (window.matchMedia('(max-width:640px)').matches && h.getZoom() < 8 && !ilBolumuGorunur()) {
      sadeIl = {}; var api = window.dgRotaApi; (api ? api.duraklar() : []).forEach(function (d) { if (d && d.il) { sadeIl[d.il] = 1; } });
    }
    var icinde = function (q) { return q.left >= alan.left && q.right <= alan.right && q.top >= alan.top && q.bottom <= alan.bottom; };
    sira.forEach(function (x) {
      var nokta = x.b.parentElement.getBoundingClientRect();
      if (pinler.some(function (d) { return rozetKes(rozetPay({ left: nokta.left, top: nokta.top, right: nokta.left, bottom: nokta.top }, 1), d); })) { x.o += 500; }
    });
    sira.sort(function (a, c) { return c.o - a.o || a.n - c.n; });
    sira.forEach(function (x) {
      var b = x.b, r = null; b.classList.remove('is-gizli');
      if (sadeIl && !sadeIl[b.dataset.ilOn] && !b.classList.contains('is-secili')) { b.classList.add('is-gizli'); return; }
      for (var k = 0; k < ROZET_YER.length && !r; k++) {
        b.dataset.yer = ROZET_YER[k]; var q = b.getBoundingClientRect();
        if (icinde(q) && !dolu.some(function (d) { return rozetKes(q, d); })) { r = q; }
      }
      if (!r) { b.dataset.yer = 'ust'; if (x.o < 1000) { b.classList.add('is-gizli'); return; } r = b.getBoundingClientRect(); }
      dolu.push(rozetPay(r, 2));
    });
  };
  var rozetAlan = function () {
    var k = h.getContainer().getBoundingClientRect(), a = { left: k.left, top: k.top, right: k.right, bottom: k.bottom };
    var ust = $('.yg-top'), pn = $('.yg-panel'), sr = $('#ygDash');
    if (ust) { a.top = Math.max(a.top, ust.getBoundingClientRect().bottom); }
    if (pn) { var r = pn.getBoundingClientRect(), yanP = r.top <= a.top + 1 && r.bottom >= k.bottom - 1 && r.right < k.right; if (telefon() && !yanP) { a.bottom = Math.min(a.bottom, r.top); } else if (r.right < k.right) { a.left = Math.max(a.left, r.right); } }
    var dt = $('#ygDetail'); if (dt && !dt.hidden && telefon()) { var q = dt.getBoundingClientRect(); if (q.left <= k.left + 1 && q.top < a.bottom) { a.bottom = Math.max(a.top, q.top); } }
    if (sr && !sr.hidden && !sr.classList.contains('collapsed') && !sr.classList.contains('full-hidden')) { var d = sr.getBoundingClientRect(); if (d.height && d.top > a.top && d.top < a.bottom) { a.bottom = d.top; } }
    return a;
  };
  var ilBolumuGorunur = function () {
    var v = $('#viewRoute'), pn = $('.yg-panel'); if (iller.hidden || !v || v.hidden || !pn || pn.classList.contains('sheet-peek')) { return false; }
    var b = iller.getBoundingClientRect(), vb = v.getBoundingClientRect(), alt = Math.min(vb.bottom, window.innerHeight);
    return b.bottom > vb.top + 8 && b.top < alt - 8;
  };
  var rozetZaman = 0;
  var rozetSonra = function (ms) { clearTimeout(rozetZaman); rozetZaman = setTimeout(function () { requestAnimationFrame(rozetDuzen); }, ms); };
  h.on('zoomend moveend', function () { rozetSonra(60); });
  window.addEventListener('resize', function () { rozetSonra(300); });
  if (window.MutationObserver && $('.yg-panel')) { new MutationObserver(function () { rozetSonra(450); }).observe($('.yg-panel'), { attributes: true, attributeFilter: ['class'] }); }
  if ($('#viewRoute')) { $('#viewRoute').addEventListener('scroll', function () { if (window.matchMedia('(max-width:640px)').matches) { rozetSonra(150); } }, { passive: true }); }
  if ($('#ygDetail')) { new MutationObserver(function () { rozetSonra(450); }).observe($('#ygDetail'), { attributes: true, attributeFilter: ['hidden', 'class'] }); }
  var ilOne = function (ad) {
    var k = ad ? $('.yg-il-kart[data-il="' + ad + '"]') : iller; if (!k || iller.hidden) { return; }
    var gor = $('#ygViewToggle [data-v="list"]'); if (gor && telefon() && !$('.yg-panel').classList.contains('sheet-full')) { gor.click(); }
    if ($('#viewRoute').hidden && $('#tabRoute')) { $('#tabRoute').click(); }
    setTimeout(function () {
      var v = $('#viewRoute'); v.scrollTo({ top: v.scrollTop + k.getBoundingClientRect().top - v.getBoundingClientRect().top - 12, behavior: 'smooth' });
      $$('.yg-il-kart.is-one').forEach(function (x) { x.classList.remove('is-one'); }); if (ad) { k.classList.add('is-one'); setTimeout(function () { k.classList.remove('is-one'); }, 2200); }
    }, 260);
  };
  var hepsi = function () { ilEsle(); rozetSonra(400); };
  document.addEventListener('dg:rota', function () { setTimeout(hepsi, 0); });
  new MutationObserver(function () { setTimeout(hepsi, 0); }).observe(ozet, { attributes: true, attributeFilter: ['hidden'] });
  /* Koridor mekânları gelince (tolerans, alternatif) "Burada yenir" çipleri yenilenir */
  document.addEventListener('dg:mekanlar', function () { if (!iller.hidden) { ilKartCiz(); } });
  var durakListesi = $('#ygStopList'); if (durakListesi) { new MutationObserver(durakBoya).observe(durakListesi, { childList: true, subtree: true }); }
  document.addEventListener('click', function (e) {
    var ir = e.target.closest('[data-il-on]'); if (ir) { ilOne(ilSec(ir.dataset.ilOn) ? ir.dataset.ilOn : null); return; }
    if (e.target.closest('#ygIllerBas')) { ilOne(null); return; }
    var ua = e.target.closest('#ygIlKart [data-urun]');
    if (ua) {
      var ac = ua.getAttribute('aria-expanded') !== 'true', p = document.getElementById(ua.getAttribute('aria-controls'));
      $$('#ygIlKart [data-urun][aria-expanded="true"]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); var q = document.getElementById(b.getAttribute('aria-controls')); if (q) { q.hidden = true; } });
      ua.setAttribute('aria-expanded', String(ac)); if (p) { p.hidden = !ac; } acikUrun = ac ? ua.dataset.urun : null;
      /* Sponsorlu mekân içeren panel açıldı: reklam eylemi `pano_acma` (web `/reklam/e`, mobil `reklam/etkilesim`) */
      if (ac && window.dgRotaApi && window.dgRotaApi.rkEtkilesim) { var k = ua.dataset.urun.split('|'), v = urunVeri({ il: k[0] }, { ad: k.slice(2).join('|') }, k[1]); ((v && v.mekanlar) || []).forEach(function (m) { if (m.sponsor && m.rk) { window.dgRotaApi.rkEtkilesim(m.rk, 'pano_acma'); } }); }
      var g = ua.closest('.yg-il-govde'); if (g) { govdeIz(g); }
      return;
    }
    var ma = e.target.closest('#ygIlKart [data-mekan-ac]'); if (ma && window.dgRotaApi && window.dgRotaApi.mekanAc) { window.dgRotaUrunBaglami = { mekan: ma.dataset.mekanAc, kalem: ma.dataset.kalem || null }; window.dgRotaApi.mekanAc(ma.dataset.mekanAc); return; }
    var d = e.target.closest('#ygIlKart [data-durak]');
    if (d && window.dgRotaApi) { if (d.getAttribute('aria-pressed') !== 'true') { window.dgRotaApi.durakYap({ ad: d.dataset.durak, lat: +d.dataset.lat, lng: +d.dataset.lng }); } durakBoya(); }
  });
  hepsi();
})();
