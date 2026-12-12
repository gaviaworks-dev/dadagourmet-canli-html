/* ═══════════════════════════════════════════════════════════════════════
   YÖNETİM · ÜST ÇUBUK ARAMASI (D2-C, saha A-YN-06)
   ───────────────────────────────────────────────────────────────────────
   Açılır ne yazılırsa yazılsın iki sabit bağ gösteriyordu, Enter bir şey
   yapmıyordu. Şimdi:
   · Ekranlar: kenar menüsünün kullanıcıya açık bağları (`#panelMenu
     a.panel-menu-link[href]`) Türkçe katlanmış metinle süzülür.
   · Kayıtlar ve kişiler: sunucunun bastığı `[data-ust-ara]` kalemleri
     (Mekânlar, Üyeler…) yazılan sözcükle o listenin `?q=` aramasına gider.
   · Enter ilk sonuca gider; ↑/↓ kalemler arasında gezinir.
   Açma/kapama `panel/panel.js`in (aria-expanded + aria-controls); bu
   sürücü yalnız içeriği kurar ve yazarken yüzeyi açık tutar.
   ═══════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var AZAMI_EKRAN = 8;

  function katla(metin) {
    return (metin || '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }

  function kalem(href, ikon, ad, yan) {
    var a = document.createElement('a');
    a.className = 'acilir-kalem';
    a.setAttribute('role', 'option');
    a.href = href;
    a.setAttribute('data-ust-sonuc', '');
    var i = document.createElement('i');
    i.className = ikon;
    i.setAttribute('aria-hidden', 'true');
    var s = document.createElement('span');
    s.className = 'yan';
    s.textContent = yan;
    a.appendChild(i);
    a.appendChild(document.createTextNode(ad));
    a.appendChild(s);
    return a;
  }

  function kur() {
    var girdi = document.querySelector('.panel-ust .panel-arama-girdi[aria-controls="ustAramaAcilir"]');
    var yuzey = document.getElementById('ustAramaAcilir');
    if (!girdi || !yuzey) return;

    var ekranlar = [].map.call(document.querySelectorAll('#panelMenu a.panel-menu-link[href]'), function (a) {
      var ikon = a.querySelector('i');
      return { ad: (a.textContent || '').trim(), katli: katla(a.textContent), href: a.getAttribute('href'), ikon: ikon ? ikon.className : 'fa-solid fa-table-columns' };
    });
    var kayitlar = [].slice.call(yuzey.querySelectorAll('[data-ust-ara]'));
    var bos = document.createElement('div');
    bos.className = 'acilir-bas';
    bos.textContent = 'Eşleşen ekran yok';

    function ciz() {
      var sorgu = girdi.value.trim();
      var katli = katla(sorgu);
      [].forEach.call(yuzey.querySelectorAll('[data-ust-sonuc]'), function (x) { x.remove(); });
      if (bos.parentNode) bos.remove();

      kayitlar.forEach(function (k) {
        var ad = k.getAttribute('data-ad') || '';
        var etiket = k.childNodes[1];
        if (sorgu === '') {
          k.href = k.getAttribute('data-ust-ara');
          if (etiket) etiket.nodeValue = ad;
        } else {
          k.href = k.getAttribute('data-ust-ara') + '?q=' + encodeURIComponent(sorgu);
          if (etiket) etiket.nodeValue = '“' + sorgu + '” — ' + ad + ' içinde ara';
        }
      });

      if (katli === '') return;
      var eslesen = ekranlar.filter(function (e) { return e.katli.indexOf(katli) !== -1; }).slice(0, AZAMI_EKRAN);
      var once = kayitlar[0] || null;
      eslesen.forEach(function (e) { yuzey.insertBefore(kalem(e.href, e.ikon, e.ad, 'Ekran'), once); });
      if (eslesen.length === 0) yuzey.insertBefore(bos, once);
    }

    function kalemler() {
      return [].filter.call(yuzey.querySelectorAll('a.acilir-kalem'), function (a) { return !a.hidden; });
    }

    girdi.addEventListener('input', function () {
      ciz();
      yuzey.hidden = false;
      girdi.setAttribute('aria-expanded', 'true');
    });

    girdi.addEventListener('keydown', function (e) {
      var liste = kalemler();
      if (e.key === 'Enter') {
        if (liste.length) {
          e.preventDefault();
          window.location.href = liste[0].href;
        }
      } else if (e.key === 'ArrowDown' && liste.length) {
        e.preventDefault();
        yuzey.hidden = false;
        girdi.setAttribute('aria-expanded', 'true');
        liste[0].focus();
      }
    });

    yuzey.addEventListener('keydown', function (e) {
      var liste = kalemler();
      var sira = liste.indexOf(document.activeElement);
      if (sira === -1) return;
      if (e.key === 'ArrowDown' && sira < liste.length - 1) { e.preventDefault(); liste[sira + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (sira === 0 ? girdi : liste[sira - 1]).focus(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', kur);
  else kur();
})();
