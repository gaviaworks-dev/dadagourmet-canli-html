/* Dada Route — kayıtlı güzergâh kartının "Yolculuk tarihi" seçicisi (B-027, Beyar 21 Kas 16:04 doğrudan istek).
   Donör: prototipte bu alan çıplak <input type="date"> (dadagourmet-prototip dada-route/index.html, gourmet-sapma.css
   `.yg-sv-trip-i{height:44px}`), takvim tasarımı YOK. Takvimin dili sitenin kendi ay ızgarasından: /etkinlikler?gorunum=takvim
   `.ev-cal` (etkinlikler.css: başlık + ‹ › 36 px kare düğme, Pazartesi başlangıçlı 7 sütun, büyük harf gün başlıkları, bugün
   domates çerçeve, seçili domates dolgu) ve rezervasyon penceresinin gün düğmesi (`rsv-day`: kapalı gün soluk, seçili dolu).
   Yeni bağımlılık yok; Intl.DateTimeFormat sayfanın diliyle (html[lang]) ay/gün adlarını ve kart metnini yazar.
   Stil: css/dada-route-tarih-uyarlama.css. Kayıt dada-route.js'te (anında PATCH, hata → eski değer).

   API: window.dgTarihSecici.ac(tetik, {deger:'YYYY-AA-GG'|null, sec:function(yeniDegerYaDaNull){}})
        window.dgTarihSecici.bicim('YYYY-AA-GG') → "5 Aralık 2026, Cuma" (dile göre)
        window.dgTarihSecici.bugun() → yerel bugün 'YYYY-AA-GG'
   Kurallar: geçmiş günler kapalı, en çok 12 ay ileri (sunucu YolculukTarihiKurali ile aynı), Pazartesi başlangıç.
   Erişilebilirlik: role=dialog + aria-labelledby (ay başlığı), ızgara role=grid/row/gridcell, tek sekme durağı (roving
   tabindex); ← → ↑ ↓ gün/hafta, Home/End hafta başı/sonu, PageUp/PageDown ay, Enter/Boşluk seç, Esc kapat; kapanınca odak
   tetik düğmesine döner. ≤640 px alttan sayfa (örtülü), üstü tetiğin altında/üstünde açılır pencere.
   Metinler Türkçe kaynak; diğer dillerde js/ceviri/<dil>.js (dil-cevirmeni) çevirir — aria-label'lar dahil. */
(function () {
  'use strict';
  if (window.dgTarihSecici) { return; }

  var AZAMI_AY = 12;
  var dil = (document.documentElement.getAttribute('lang') || 'tr').slice(0, 2);
  var yerel = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', ru: 'ru-RU', es: 'es-ES' }[dil] || 'tr-TR';

  function iki(n) { return (n < 10 ? '0' : '') + n; }
  function iso(t) { return t.getFullYear() + '-' + iki(t.getMonth() + 1) + '-' + iki(t.getDate()); }
  function cozumle(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    if (!m) { return null; }
    var t = new Date(+m[1], +m[2] - 1, +m[3]);
    return iso(t) === s ? t : null;
  }
  function gunEkle(t, n) { return new Date(t.getFullYear(), t.getMonth(), t.getDate() + n); }
  function ayEkle(t, n) {
    var hedef = new Date(t.getFullYear(), t.getMonth() + n, 1);
    var son = new Date(hedef.getFullYear(), hedef.getMonth() + 1, 0).getDate();
    return new Date(hedef.getFullYear(), hedef.getMonth(), Math.min(t.getDate(), son));
  }
  function bugunTarih() { var s = new Date(); return new Date(s.getFullYear(), s.getMonth(), s.getDate()); }
  function sinir() { var b = bugunTarih(); return { min: b, max: ayEkle(b, AZAMI_AY) }; }
  function aralikta(t) { var s = sinir(); return t >= s.min && t <= s.max; }
  function pazartesiSirasi(t) { return (t.getDay() + 6) % 7; }

  var fGun = new Intl.DateTimeFormat(yerel, { day: 'numeric', month: 'long', year: 'numeric' });
  var fHaftaGunu = new Intl.DateTimeFormat(yerel, { weekday: 'long' });
  var fAy = new Intl.DateTimeFormat(yerel, { month: 'long', year: 'numeric' });
  var fKisaGun = new Intl.DateTimeFormat(yerel, { weekday: 'short' });
  function bicim(s) { var t = cozumle(s); return t ? fGun.format(t) + ', ' + fHaftaGunu.format(t) : ''; }
  function buyukIlk(s) { return s ? s.charAt(0).toLocaleUpperCase(yerel) + s.slice(1) : s; }

  var kok = null, ortu = null, baslik, izgara, onceki, sonraki, durum = null;

  function kur() {
    ortu = document.createElement('div');
    ortu.className = 'yg-tk-ortu';
    ortu.hidden = true;
    kok = document.createElement('div');
    kok.className = 'yg-tk';
    kok.id = 'ygTarihSecici';
    kok.setAttribute('role', 'dialog');
    kok.setAttribute('aria-modal', 'false');
    kok.setAttribute('aria-labelledby', 'ygTkBaslik');
    kok.hidden = true;
    kok.innerHTML =
      '<div class="yg-tk-tutamak" aria-hidden="true"></div>' +
      '<div class="yg-tk-bas">' +
        '<span class="yg-tk-ust">Yolculuk tarihi</span>' +
        '<div class="yg-tk-satir">' +
          '<h3 class="yg-tk-ay" id="ygTkBaslik" aria-live="polite"></h3>' +
          '<div class="yg-tk-nav">' +
            '<button type="button" class="yg-tk-ok" data-yon="-1" aria-label="Önceki ay"></button>' +
            '<button type="button" class="yg-tk-ok" data-yon="1" aria-label="Sonraki ay"></button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="yg-tk-izgara" role="grid" aria-labelledby="ygTkBaslik"></div>' +
      '<div class="yg-tk-kisa">' +
        '<button type="button" class="yg-tk-kb" data-kisa="bugun">Bugün</button>' +
        '<button type="button" class="yg-tk-kb" data-kisa="hafta-sonu">Bu hafta sonu</button>' +
        '<button type="button" class="yg-tk-kb yg-tk-temizle" data-kisa="temizle">Temizle</button>' +
      '</div>';
    document.body.appendChild(ortu);
    document.body.appendChild(kok);
    baslik = kok.querySelector('.yg-tk-ay');
    izgara = kok.querySelector('.yg-tk-izgara');
    onceki = kok.querySelector('[data-yon="-1"]');
    sonraki = kok.querySelector('[data-yon="1"]');

    kok.addEventListener('click', function (e) {
      var ok = e.target.closest('.yg-tk-ok');
      if (ok) { if (!ok.disabled) { ayDegistir(+ok.getAttribute('data-yon')); } return; }
      var gun = e.target.closest('.yg-tk-gun');
      if (gun) { if (gun.getAttribute('aria-disabled') !== 'true') { sec(gun.getAttribute('data-tarih')); } return; }
      var kisa = e.target.closest('[data-kisa]');
      if (kisa) {
        var k = kisa.getAttribute('data-kisa');
        if (k === 'temizle') { sec(null); return; }
        var b = bugunTarih();
        sec(iso(k === 'bugun' ? b : (b.getDay() === 0 ? b : gunEkle(b, 6 - b.getDay()))));
      }
    });
    izgara.addEventListener('keydown', tus);
    /* Esc pencere açıkken nerede olursa olsun kapatır (ay düğmesiyle ızgara yeniden çizilince odak gövdeye düşebilir). */
    document.addEventListener('keydown', function (e) { if (durum && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(true); } }, true);
    ortu.addEventListener('click', function () { kapat(true); });
    document.addEventListener('pointerdown', function (e) {
      if (!durum || kok.contains(e.target) || durum.tetik.contains(e.target)) { return; }
      kapat(false);
    }, true);
    kok.addEventListener('focusout', function (e) {
      if (!durum || !e.relatedTarget) { return; }
      if (!kok.contains(e.relatedTarget) && e.relatedTarget !== durum.tetik) { kapat(false); }
    });
    window.addEventListener('resize', function () { if (durum) { yerlestir(); } });
    window.addEventListener('scroll', function () { if (durum) { yerlestir(); } }, true);
  }

  function ciz(odakla) {
    var s = sinir(), ay = durum.ay, odak = durum.odak;
    if (izgara.contains(document.activeElement)) { odakla = true; }
    baslik.textContent = buyukIlk(fAy.format(ay));
    onceki.disabled = ay.getFullYear() === s.min.getFullYear() && ay.getMonth() === s.min.getMonth();
    sonraki.disabled = ay.getFullYear() === s.max.getFullYear() && ay.getMonth() === s.max.getMonth();
    var ilk = new Date(ay.getFullYear(), ay.getMonth(), 1);
    var bas = gunEkle(ilk, -pazartesiSirasi(ilk));
    var bugun = iso(s.min), html = '<div class="yg-tk-row yg-tk-dows" role="row">';
    for (var g = 0; g < 7; g++) {
      var gt = gunEkle(bas, g);
      html += '<span class="yg-tk-dow" role="columnheader" aria-label="' + fHaftaGunu.format(gt) + '">' + fKisaGun.format(gt).replace('.', '') + '</span>';
    }
    html += '</div>';
    var t = bas;
    for (var h = 0; h < 6; h++) {
      if (h > 0 && t.getMonth() !== ay.getMonth() && t > ilk) { break; }
      html += '<div class="yg-tk-row" role="row">';
      for (var d = 0; d < 7; d++) {
        var k = iso(t), disari = t.getMonth() !== ay.getMonth(), kapali = !aralikta(t);
        var sinif = 'yg-tk-gun' + (disari ? ' is-out' : '') + (k === bugun ? ' is-today' : '') + (k === durum.deger ? ' is-sel' : '') + (kapali ? ' is-off' : '');
        html += '<span role="gridcell" aria-selected="' + (k === durum.deger ? 'true' : 'false') + '">' +
          '<button type="button" class="' + sinif + '" data-tarih="' + k + '" tabindex="' + (k === iso(odak) ? '0' : '-1') + '"' +
          (kapali ? ' aria-disabled="true"' : '') + (k === bugun ? ' aria-current="date"' : '') +
          ' aria-label="' + bicim(k) + '">' + t.getDate() + '</button></span>';
        t = gunEkle(t, 1);
      }
      html += '</div>';
    }
    izgara.innerHTML = html;
    if (odakla) { var b = izgara.querySelector('[tabindex="0"]'); if (b) { b.focus({ preventScroll: true }); } }
  }

  function ayDegistir(n) {
    var s = sinir(), ay = new Date(durum.ay.getFullYear(), durum.ay.getMonth() + n, 1);
    var enAz = new Date(s.min.getFullYear(), s.min.getMonth(), 1), enCok = new Date(s.max.getFullYear(), s.max.getMonth(), 1);
    if (ay < enAz || ay > enCok) { return; }
    durum.ay = ay;
    var o = ayEkle(durum.odak, n);
    durum.odak = o < s.min ? s.min : (o > s.max ? s.max : o);
    ciz(false);
  }

  function tus(e) {
    var b = e.target.closest('.yg-tk-gun'); if (!b) { return; }
    var t = cozumle(b.getAttribute('data-tarih')), yeni = null;
    switch (e.key) {
      case 'ArrowLeft': yeni = gunEkle(t, -1); break;
      case 'ArrowRight': yeni = gunEkle(t, 1); break;
      case 'ArrowUp': yeni = gunEkle(t, -7); break;
      case 'ArrowDown': yeni = gunEkle(t, 7); break;
      case 'Home': yeni = gunEkle(t, -pazartesiSirasi(t)); break;
      case 'End': yeni = gunEkle(t, 6 - pazartesiSirasi(t)); break;
      case 'PageUp': yeni = ayEkle(t, -1); break;
      case 'PageDown': yeni = ayEkle(t, 1); break;
      case 'Enter': case ' ':
        e.preventDefault();
        if (b.getAttribute('aria-disabled') !== 'true') { sec(b.getAttribute('data-tarih')); }
        return;
      default: return;
    }
    e.preventDefault();
    var s = sinir();
    if (yeni < s.min) { yeni = s.min; } else if (yeni > s.max) { yeni = s.max; }
    durum.odak = yeni;
    durum.ay = new Date(yeni.getFullYear(), yeni.getMonth(), 1);
    ciz(true);
  }

  function yerlestir() {
    var dar = window.matchMedia('(max-width: 640px)').matches;
    kok.classList.toggle('is-sayfa', dar);
    kok.setAttribute('aria-modal', dar ? 'true' : 'false');
    ortu.hidden = !dar;
    if (dar) { kok.style.left = ''; kok.style.top = ''; return; }
    var r = durum.tetik.getBoundingClientRect(), g = kok.offsetWidth, y = kok.offsetHeight, W = window.innerWidth, H = window.innerHeight;
    var sol = Math.max(8, Math.min(r.left, W - g - 8));
    var ust = r.bottom + 8;
    if (ust + y > H - 8 && r.top - y - 8 >= 8) { ust = r.top - y - 8; }
    ust = Math.max(8, Math.min(ust, H - y - 8));
    kok.style.left = Math.round(sol) + 'px';
    kok.style.top = Math.round(ust) + 'px';
  }

  function ac(tetik, secenek) {
    if (!kok) { kur(); }
    if (durum && durum.tetik === tetik) { kapat(true); return; }
    if (durum) { kapat(false); }
    var deger = cozumle(secenek && secenek.deger) ? secenek.deger : null;
    var s = sinir(), baslangic = deger ? cozumle(deger) : s.min;
    if (baslangic < s.min) { baslangic = s.min; } else if (baslangic > s.max) { baslangic = s.max; }
    durum = { tetik: tetik, deger: deger, sec: secenek && secenek.sec, odak: baslangic, ay: new Date(baslangic.getFullYear(), baslangic.getMonth(), 1) };
    tetik.setAttribute('aria-expanded', 'true');
    tetik.setAttribute('aria-controls', 'ygTarihSecici');
    kok.querySelector('.yg-tk-temizle').disabled = !deger;
    kok.hidden = false;
    ciz(false);
    yerlestir();
    var b = izgara.querySelector('[tabindex="0"]'); if (b) { b.focus({ preventScroll: true }); }
  }

  function kapat(odakGeri) {
    if (!durum) { return; }
    var tetik = durum.tetik;
    tetik.setAttribute('aria-expanded', 'false');
    kok.hidden = true;
    ortu.hidden = true;
    durum = null;
    if (odakGeri && document.contains(tetik)) { tetik.focus({ preventScroll: true }); }
  }

  function sec(deger) {
    if (!durum) { return; }
    var geri = durum.sec, tetik = durum.tetik, eskiDeger = durum.deger;
    kapat(true);
    if (deger !== eskiDeger && typeof geri === 'function') { geri(deger, tetik); }
  }

  window.dgTarihSecici = { ac: ac, kapat: kapat, bicim: bicim, bugun: function () { return iso(bugunTarih()); }, AZAMI_AY: AZAMI_AY };
})();
