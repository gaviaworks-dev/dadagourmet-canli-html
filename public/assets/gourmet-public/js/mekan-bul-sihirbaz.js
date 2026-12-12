/* Mekân Bul sihirbazı sürücüsü — kaynak: prototip `assets/js/sayfa/mekan-bul.js` (dadagourmet-prototip main 5d1cc6f).
   Prototip betiği örnek veriyle (`mekan-liste-veri.js`) istemcide eşleştirir ve sonucu çizer; panelde eşleştirme ve sonuç
   SUNUCUDA (`MekanBulEslestirmeServisi`), adımlar ayrı adreste ve gönderim gerçek POST (`#mbForm`). Buraya prototipin
   yalnız ekran davranışları taşındı, adlar ve sıra korunarak:
   - `boya()`: seçili kutuya `sel`, konum yoluna göre alt alanlar ve yarıçap çubuğu, mutfak sekme sayaçları, akordiyon
     sayacı + ad özeti (`has-active`).
   - "Fark Etmez" ortamı tek başına kalır (B6); mutfak sekmeleri + ok tuşları (B7); mutfak araması, Türkçe katlama (B8);
     tek açık akordiyon grubu (B9); Konumumu Bul (koordinat gizli `lat`/`lng`e); il → ilçe zinciri (`data-bolge-agaci`).
   - İleri basmadan önce prototipin uyarıları (`dgBildir`): il seçilmedi · konum alınmadı · ortam seçilmedi. Sunucu aynı
     kuralı ayrıca doğrular.
   - Sonuç ekranı: "N mekân daha göster" grubun gizli kartlarını açar.
   REVİZE 20 Kas (Beyar, D bölümü):
   - m.20 "Fark Etmez" konum kutusu yok; yarıçap çubuğu Konumumu Kullan VE Haritadan Seç'te görünür, Konumumu Bul düğmesi çubuğun içinde.
   - m.21 Haritadan Seç: Leaflet + OSM karo (Dada Route'un haritası), arama `DadaAutocomplete` (Dada Route durak kutusunun
     çekirdeği) → `site.mekan-bul.yerler`; seçince harita gider, sürüklenebilir pin düşer, yarıçap dairesi çizilir. Haritaya
     dokunmak pini taşır. Koordinat gizli `lat`/`lng`e.
   - m.24 mutfak araması yalnız Dünya sekmesinde (kutu o panelin içinde).
   - m.25 tek seçimli dokunuşta sonraki adım: adım 1'de bütçe kutusu (konum hazırsa), adım 2'de "Fark Etmez". Çok seçimli
     ortam/mutfak/nitelik kutularında Devam düğmesi kalır. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var bildir = function (m) { if (typeof window.dgBildir === 'function') { window.dgBildir(m, 'uyari'); } else { window.alert(m); } };
  var kutuAdi = function (i) { var l = i.closest('label'), b = $('.pk-txt b', l) || $('.ft', l); return b ? b.textContent.trim() : ''; };
  var secili = function (ad) { return $$('input[name="' + ad + '"]:checked'); };
  var form = $('#mbForm'), adim = form ? +form.dataset.adim : 0;

  var boya = function () {
    $$('.pick').forEach(function (l) { var i = $('input', l); l.classList.toggle('sel', !!(i && i.checked)); });
    var y = $('input[name="yontem"]:checked'), yontem = y ? y.value : '';
    ['bolge', 'mevcut', 'harita'].forEach(function (k) { var a = $('[data-sub="' + k + '"]'); if (a) { a.hidden = yontem !== k; } });
    /* `.dist-bar{display:flex}` hidden özniteliğini ezer; görünürlük doğrudan yazılır (prototip yorumu) */
    var db = $('#mbDistBar'); if (db) { db.hidden = yontem !== 'mevcut' && yontem !== 'harita'; }
    var gb = $('#mbGeolocate'); if (gb) { gb.hidden = yontem !== 'mevcut'; }
    if (yontem === 'harita') { haritaKur(); }
    $$('[data-tab-count]').forEach(function (d) { var n = $$('[data-panel="' + d.dataset.tabCount + '"] input:checked').length; d.textContent = n; d.hidden = !n; });
    $$('.mb-acc .fct').forEach(function (g) { var c = $$('input:checked', g), n = c.length; $('.fct-dot', g).textContent = n; g.classList.toggle('has-active', n > 0); $('[data-acc-ozet]', g).textContent = c.map(kutuAdi).join(', '); });
  };
  var sekme = function (k) {
    $$('#mbMutfakSekme .mb-tab').forEach(function (t) { var a = t.dataset.tab === k; t.classList.toggle('active', a); t.setAttribute('aria-selected', a ? 'true' : 'false'); });
    $$('.mb-tabpanel').forEach(function (p) { p.classList.toggle('active', p.dataset.panel === k); });
    if (typeof window.dgMbMutfakSayfa === 'function') { window.dgMbMutfakSayfa(1); } /* KARAR 12:10: sekme değişince sayfa 1 */
  };

  /* İl → ilçe */
  var ilSec = $('#mbSehir'), ilceSec = $('#mbIlce'), kaskad = $('#mbCascade'), agac = {};
  try { agac = JSON.parse((kaskad && kaskad.getAttribute('data-bolge-agaci')) || '{}'); } catch (e) { agac = {}; }
  var ilceDoldur = function () {
    if (!ilSec || !ilceSec) { return; }
    var il = ilSec.value;
    ilceSec.innerHTML = '<option value="">Tüm ilçeler</option>';
    (agac[il] || []).forEach(function (ad) { var o = document.createElement('option'); o.value = ad; o.textContent = ad; ilceSec.appendChild(o); });
    ilceSec.disabled = !il; /* P2: il ve ilçe yan yana; ilçe gizlenmez, il seçilene kadar pasif */
  };

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t === ilSec) { ilceDoldur(); }
    /* B6: Fark Etmez tek başına seçili kalır; başka ortam seçilince kendisi kalkar */
    if (t.name === 'ortam[]' && t.checked) { $$('input[name="ortam[]"]').forEach(function (i) { if (i !== t && (t.hasAttribute('data-fark') || i.hasAttribute('data-fark'))) { i.checked = false; } }); }
    boya();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'mbDist') { return; }
    var v = +e.target.value, max = +e.target.max || 50;
    $('#mbDistVal').textContent = v + ' km'; $('#mbDistFill').style.width = (v - 1) / (max - 1) * 100 + '%';
    if (hDaire) { hDaire.setRadius(v * 1000); }
  });
  document.addEventListener('change', function (e) { if (e.target.id === 'mbDist' && hDaire && hHarita) { hHarita.fitBounds(hDaire.getBounds(), { padding: [24, 24] }); } });
  var dolgu = $('#mbDistFill'); if (dolgu && dolgu.dataset.oran) { dolgu.style.width = dolgu.dataset.oran + '%'; }

  /* m.21 Haritadan Seç — Dada Route haritası ve durak araması kalıbı */
  var hHarita = null, hPin = null, hDaire = null;
  var latAlan = $('#mbLat'), lngAlan = $('#mbLng'), hNot = $('#mbHaritaNot'), hAra = $('#mbHaritaAra');
  var hNotYaz = function (m) { if (hNot) { hNot.lastChild.nodeValue = ' ' + m; } };
  var yaricap = function () { var d = $('#mbDist'); return (d ? +d.value : 25) * 1000; };
  var pinKoy = function (lat, lng, zum) {
    if (!hHarita) { return; }
    var konum = [lat, lng];
    if (!hPin) {
      hPin = window.L.marker(konum, { draggable: true, autoPan: true, keyboard: true, title: 'Arama noktası' }).addTo(hHarita);
      hPin.on('dragend', function () { var k = hPin.getLatLng(); pinKoy(k.lat, k.lng); hNotYaz('Pin yerinde. Yarıçapı aşağıdan ayarla.'); });
      var renk = getComputedStyle(document.documentElement).getPropertyValue('--tomato').trim() || '#7a2d8c';
      hDaire = window.L.circle(konum, { radius: yaricap(), color: renk, weight: 1.5, fillColor: renk, fillOpacity: 0.08, interactive: false }).addTo(hHarita);
    }
    hPin.setLatLng(konum); hDaire.setLatLng(konum); hDaire.setRadius(yaricap());
    latAlan.value = (+lat).toFixed(6); lngAlan.value = (+lng).toFixed(6);
    if (zum) { hHarita.fitBounds(hDaire.getBounds(), { padding: [24, 24] }); }
  };
  function haritaKur() {
    var kap = $('#mbHarita');
    if (!kap || !window.L) { return; }
    if (hHarita) { hHarita.invalidateSize(); return; }
    hHarita = window.L.map(kap, { center: [39.0, 35.2], zoom: 5, scrollWheelZoom: false, zoomControl: true, tap: true });
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(hHarita);
    hHarita.on('click', function (e) { pinKoy(e.latlng.lat, e.latlng.lng); hNotYaz('Pin yerinde. İnce ayar için sürükle; yarıçapı aşağıdan ayarla.'); });
    if (latAlan && latAlan.value && lngAlan.value) { pinKoy(+latAlan.value, +lngAlan.value, true); }
    setTimeout(function () { hHarita.invalidateSize(); }, 60);
  }
  if (hAra && window.DadaAutocomplete) {
    var hTemizle = $('#mbHaritaTemizle'), ucu = hAra.getAttribute('data-yer-ucu');
    window.DadaAutocomplete.bind(hAra, {
      panel: $('.ac-panel', hAra.parentNode), icon: 'fa-location-dot', emptyText: 'Eşleşen yer yok', minChars: 2,
      fetch: function (q) { return fetch(ucu + '?q=' + encodeURIComponent(q), { headers: { Accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : { yerler: [] }; }).then(function (j) { return (j.yerler || []).map(function (y) { return { label: y.ad, sub: y.alt || '', value: y }; }); }); },
      onSelect: function (item) {
        var y = item.value; hAra.value = y.ad + (y.alt ? ', ' + y.alt : ''); if (hTemizle) { hTemizle.hidden = false; }
        haritaKur(); pinKoy(y.lat, y.lng, true); hNotYaz('Pin yerinde. İnce ayar için sürükle; yarıçapı aşağıdan ayarla.');
      }
    });
    hAra.addEventListener('input', function () { if (hTemizle) { hTemizle.hidden = !hAra.value; } });
    hAra.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); } });
    if (hTemizle) { hTemizle.addEventListener('click', function () { hAra.value = ''; hTemizle.hidden = true; hAra.focus(); }); }
  }

  /* m.25 tek seçimli dokunuşta sonraki adım */
  var konumHazir = function () {
    var y = $('input[name="yontem"]:checked'), k = y ? y.value : '';
    if (k === 'bolge') { return ilSec && ilSec.value ? '' : 'Bir il seç.'; }
    if (k === 'mevcut') { return latAlan && latAlan.value ? '' : 'Önce Konumumu Bul\'a bas.'; }
    if (k === 'harita') { return (latAlan && latAlan.value) || (hAra && hAra.value.trim()) ? '' : 'Haritada bir yer ara ya da haritaya dokun.'; }
    return '';
  };
  var ilerle = function () { var b = $('[data-ileri]'); if (b) { setTimeout(function () { b.click(); }, 160); } };
  document.addEventListener('click', function (e) {
    var i = e.target;
    if (!i || i.tagName !== 'INPUT') { return; }
    if (adim === 1 && i.name === 'butce') {
      var eksik = konumHazir();
      if (eksik) { bildir(eksik + ' Sonra bütçeye dokununca devam ederiz.'); var q = $('[data-q="yontem"]'); if (q) { q.scrollIntoView({ block: 'center', behavior: 'smooth' }); } return; }
      ilerle();
    }
    if (adim === 2 && i.name === 'ortam[]' && i.hasAttribute('data-fark') && i.checked) { ilerle(); }
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : e.target.parentNode;
    if (t.closest('[data-ileri]')) {
      var y = $('input[name="yontem"]:checked');
      if (adim === 1 && konumHazir()) { e.preventDefault(); bildir(konumHazir()); return; }
      if (adim === 2 && !secili('ortam[]').length) { e.preventDefault(); bildir('Devam etmek için en az bir ortam seç.'); return; }
      return;
    }
    var sk = t.closest('#mbMutfakSekme .mb-tab'); if (sk) { sekme(sk.dataset.tab); return; }
    var d = t.closest('[data-daha]');
    if (d) {
      var grup = d.closest('.mb-res-group');
      $$('[data-mb-fazla]', grup).forEach(function (k) { k.hidden = false; k.removeAttribute('data-mb-fazla'); });
      d.parentNode.parentNode.removeChild(d.parentNode); return;
    }
    if (t.closest('#mbGeolocate')) {
      /* Patron G-20 (Beyar 18:30): bekleme sırasında "Konum alınıyor…", izin reddi / zaman aşımı / genel hata için ayrı ileti; metinler
         sayfanın dilinde (`#mbGeoStatus` data-msg-*), öğe `role="status"` ile okunur. Düğme beklerken `aria-busy`, ikinci basış yok sayılır. */
      var n = $('#mbGeoStatus'), dg = t.closest('#mbGeolocate');
      var yaz = function (k) { n.lastChild.nodeValue = ' ' + (n.getAttribute('data-msg-' + k) || ''); };
      if (!navigator.geolocation) { yaz('desteklenmiyor'); return; }
      if (dg.getAttribute('aria-busy') === 'true') { return; }
      dg.setAttribute('aria-busy', 'true'); yaz('bekliyor');
      navigator.geolocation.getCurrentPosition(function (p) {
        dg.removeAttribute('aria-busy'); $('#mbLat').value = p.coords.latitude; $('#mbLng').value = p.coords.longitude; yaz('alindi');
      }, function (h) {
        dg.removeAttribute('aria-busy'); yaz(h && h.code === 1 ? 'reddedildi' : (h && h.code === 3 ? 'zaman-asimi' : 'alinamadi'));
      }, { timeout: 8000 });
    }
  });

  /* B9 tek açık akordiyon grubu. PATRON REVİZESİ P3 (20 Kas) kök neden: kabuğun genel paketi (`app-*.js` `cs()`) her `.fct-head`e
     kendi tıklama dinleyicisini bağlayıp `.fct`yi ters çeviriyor; bu sürücünün belge düzeyindeki dinleyicisi ondan SONRA aynı
     grubu bir kez daha çeviriyordu → kapalı gruba basınca grup açılıp hemen kapanıyor, "Beslenme / Ulaşım / Ne zaman" BOŞ
     görünüyordu. Dinleyici yakalama evresinde çalışır ve olayı durdurur: grup durumunu yalnız bu sürücü yönetir. */
  document.addEventListener('click', function (e) {
    var ah = e.target.closest ? e.target.closest('.mb-acc .fct-head') : null;
    if (!ah) { return; }
    e.stopPropagation();
    var g = ah.parentNode, ust = ah.getBoundingClientRect().top;
    var acilacak = !g.classList.contains('open');
    $$('.mb-acc .fct').forEach(function (o) { o.classList.toggle('open', o === g && acilacak); $('.fct-head', o).setAttribute('aria-expanded', o.classList.contains('open') ? 'true' : 'false'); });
    var kay = ah.getBoundingClientRect().top - ust; if (kay) { window.scrollBy({ top: kay, behavior: 'instant' }); }
  }, true);

  var sekmeBar = $('#mbMutfakSekme');
  if (sekmeBar) {
    sekmeBar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') { return; }
      var l = $$('#mbMutfakSekme .mb-tab'), i = l.indexOf(document.activeElement); if (i < 0) { return; }
      var y = l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]; y.focus(); sekme(y.dataset.tab); e.preventDefault();
    });
  }

  /* B8 mutfak araması — Türkçe katlama prototipin `katla`sı */
  var katla = window.dgKatla || function (s) { return String(s).toLocaleLowerCase('tr').replace(/[ıİI]/g, 'i').replace(/i̇/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c').replace(/[âà]/g, 'a').replace(/[îì]/g, 'i').replace(/[ûù]/g, 'u').replace(/\s+/g, ' ').trim(); };
  var araKutu = $('#mbMutfakAra');
  if (araKutu) {
    var araPanel = araKutu.closest('.mb-tabpanel');
    /* KARAR 12:10 (22 Kas, Beyar): Dünya sekmesi 15 kart/sayfa (3 sütun × 5 satır). Arama bütün listede süzer, sonuç
       sayfalanır; aramada ve sekme değişince sayfa 1; seçimler korunur (gizli kutunun girdisi formda kalır). Düğmeler
       /mekanlar'ın `.pagi` kalıbı (önceki/sonraki ok + numaralar). */
    var SAYFA_BOYU = 15, sayfa = 1, sayfaNav = $('#mbMutfakSayfa');
    var uyanlar = function () { var q = katla(araKutu.value); return $$('.pick', araPanel).filter(function (l) { return !q || katla($('.pk-txt b', l).textContent).indexOf(q) >= 0; }); };
    var sayfala = function (p) {
      var tum = $$('.pick', araPanel), uy = uyanlar(), top = Math.max(1, Math.ceil(uy.length / SAYFA_BOYU));
      sayfa = Math.min(Math.max(1, p || 1), top);
      tum.forEach(function (l) { l.hidden = true; });
      uy.slice((sayfa - 1) * SAYFA_BOYU, sayfa * SAYFA_BOYU).forEach(function (l) { l.hidden = false; });
      if (!sayfaNav) { return uy.length; }
      sayfaNav.hidden = top < 2; sayfaNav.innerHTML = '';
      var dugme = function (ic, hedef, sinif, etiket, aktif) {
        var b = document.createElement('button'); b.type = 'button'; b.className = 'pg' + (sinif ? ' ' + sinif : '') + (aktif ? ' active' : '');
        b.innerHTML = ic; if (etiket) { b.setAttribute('aria-label', etiket); } if (aktif) { b.setAttribute('aria-current', 'page'); }
        if (hedef === null) { b.disabled = true; } else { b.dataset.sayfa = hedef; }
        sayfaNav.appendChild(b);
      };
      dugme('<i class="fa-solid fa-chevron-left" aria-hidden="true"></i>', sayfa > 1 ? sayfa - 1 : null, 'arrow', sayfaNav.dataset.onceki);
      for (var i = 1; i <= top; i++) { dugme(String(i), i, '', '', i === sayfa); }
      dugme('<i class="fa-solid fa-chevron-right" aria-hidden="true"></i>', sayfa < top ? sayfa + 1 : null, 'arrow', sayfaNav.dataset.sonraki);
      return uy.length;
    };
    window.dgMbMutfakSayfa = sayfala;
    if (sayfaNav) {
      sayfaNav.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-sayfa]') : null; if (!b) { return; }
        sayfala(+b.dataset.sayfa);
        var bas = araPanel.getBoundingClientRect().top; if (bas < 0) { araPanel.scrollIntoView({ block: 'start', behavior: 'instant' }); }
      });
    }
    var ara = function () {
      var q = katla(araKutu.value), n = sayfala(1);
      $('#mbAraYok').hidden = !q || n > 0; $('#mbAraTemizle').hidden = !araKutu.value;
      $('#mbAraDurum').textContent = q ? (n ? n + ' mutfak bulundu.' : 'Aramana uyan mutfak yok.') : '';
    };
    sayfala(1);
    var araTemizle = function () { araKutu.value = ''; ara(); };
    araKutu.addEventListener('input', ara);
    araKutu.addEventListener('keydown', function (e) { if (e.key === 'Escape' && araKutu.value) { e.preventDefault(); e.stopPropagation(); araTemizle(); } if (e.key === 'Enter') { e.preventDefault(); } });
    $('#mbAraTemizle').addEventListener('click', function () { araTemizle(); araKutu.focus(); });
  }

  /* B10 (Beyar 11 Kas): adım/sonuç geçişinde kaydırma hedef öğeye gider — prototipte aynı sayfada `odakla()`. Panelde her geçiş
     yeni sayfa: düğmeye basılınca işaret bırakılır, sonraki sayfa rayı (adım) ya da seçim özetini (sonuç) sabit başlığın altına
     getirip odaklar. Adres çubuğundan doğrudan açılışta işaret yok, kaydırma da yok (prototip kuralı). */
  var ISARET = 'dg-mb-kaydir';
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-ileri],[data-geri],#mbStepper [data-git],#mbDuzenle,#mbSecimDegis,#mbYeni')) { try { sessionStorage.setItem(ISARET, '1'); } catch (x) {} }
  }, true);
  var isaretVar = false; try { isaretVar = sessionStorage.getItem(ISARET) === '1'; sessionStorage.removeItem(ISARET); } catch (x) {}
  if (isaretVar) {
    var hedef = $('#mbSonuc .res-summary') || $('#mbStepper'), odak = $('#mbSonuc .res-summary') || $('.wstep.active .fc-head h2');
    if (hedef) {
      var basPayi = function () { var b = $('header.header') || $('header'); return (b ? Math.max(0, b.getBoundingClientRect().bottom) : 0) + 16; };
      requestAnimationFrame(function () { requestAnimationFrame(function () {
        window.scrollTo({ top: Math.max(0, Math.round(hedef.getBoundingClientRect().top + window.pageYOffset - basPayi())), behavior: 'instant' });
        if (odak) { if (!odak.hasAttribute('tabindex')) { odak.setAttribute('tabindex', '-1'); } odak.focus({ preventScroll: true }); }
      }); });
    }
  }

  boya();
})();
