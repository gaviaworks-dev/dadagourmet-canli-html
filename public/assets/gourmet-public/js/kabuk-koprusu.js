/* KABUK KÖPRÜSÜ — prototip kabuğunun (layouts/site, 12 Kas) panel davranış katmanı.
 *
 * Kaynak: dadagourmet-prototip `assets/js/prototip.js` (prototip main c961713) + panelin eski `js/site.js` gerçek akışları.
 * prototip.js BAĞLANMAZ: demo oturum (`dg-oturum`, `?auth=1`), demo rolleri, `window.fetch` sarmalı (her POST'a sahte 200), demo
 * kayıtları (`dg-kayit`, Dada Puan, güzergâh/favori örnekleri) ve "Prototip: form gönderilmedi" kesicisi gerçek Laravel akışını bozar.
 * O dosyanın gerçek arayüz davranışları (Beyar kararları, 11 Kas) burada AYNI sırayla ve aynı adlarla durur; demo parçalarının yerini
 * sunucu alır: oturum `<meta name="dada-kimlik">` (dada-kabuk.js), form gönderimi doğal POST + PRG, konum ve çerez tercihi sunucuya POST.
 *
 * Konum: prototip.js gibi <head>'de, ERTELENMEDEN koşar (vendor betiklerden önce `window.__dmKabuk` ve telefon alanı sarmalı kurulmalı).
 *
 * KANON SAPMALARI (ne yapılmamalı ile):
 *  - Görüş Bildir gönderimi: vendor `dm-gorus.js` gönderimi kesip "maket" başarısını gösterir; burada gönderim yakalama evresinde o
 *    dinleyiciden ÖNCE durdurulur ve form DOĞAL POST ile `site.geri-bildirim.store`a gider. `preventDefault` ekleme — form gönderilmez.
 *  - "Etkinlik Öner" (altbilgi): prototipte Mekân Öner penceresi etkinlik kipinde açılır; panelde etkinlik önerisi ucu YOK, düğme
 *    Görüş Bildir'i açar (eski panel davranışı). Etkinlik kipini geri koymak kaydı olmayan bir form gösterir.
 *  - Mekân Öner'deki "Dada Puan" notu basılmaz: puan sistemi panelde yok (prototip demo kaydı).
 */
(function () {
  'use strict';
  var kok = document.documentElement;
  /* Çerez tercihi sıfırlandıysa (Görev 30 B-MIS-05): sunucu `<meta name="dg-cerez-tercihi" content="yok">` basar. Vendor portal
     betiği bandı yalnız `localStorage['dm-cookie-consent']` BOŞSA açar; eski seçim orada kalırsa ziyaretçi tercihini
     değiştiremez (KVKK: rızayı geri alma yolu). Bu satır portal modülünden önce, eş zamanlı koşar. Kaldırma. */
  if (document.querySelector('meta[name="dg-cerez-tercihi"][content="yok"]')) { try { localStorage.removeItem('dm-cookie-consent'); } catch (e) { /* özel kip */ } }
  var kimlik = function () { try { return JSON.parse((document.querySelector('meta[name="dada-kimlik"]') || {}).content || '{}'); } catch (e) { return {}; } };
  var uye = !!kimlik().auth;
  var csrf = function () { var m = document.querySelector('meta[name="csrf-token"]'); return m ? m.getAttribute('content') : ''; };

  /* Bildirim (prototip.js `bildir`): `bildir(metin, 'uyari')` uyarı kipinde ikon ve rol değişir. Sayfa betiklerine açık. */
  var bildir = function (metin, tur) {
    var t = document.getElementById('keToast'), m = document.getElementById('keToastMsg');
    if (!t || !m || !metin) { return; }
    var uyari = tur === 'uyari', i = t.querySelector('i');
    t.classList.toggle('uyari', uyari); t.setAttribute('role', uyari ? 'alert' : 'status');
    if (i) { i.classList.toggle('fa-circle-exclamation', uyari); i.classList.toggle('fa-circle-check', !uyari); }
    m.textContent = metin; t.classList.add('show', 'on');
    clearTimeout(bildir.z); bildir.z = setTimeout(function () { t.classList.remove('show', 'on'); setTimeout(function () { if (!t.classList.contains('show')) { t.classList.remove('uyari'); t.setAttribute('role', 'status'); if (i) { i.classList.remove('fa-circle-exclamation'); i.classList.add('fa-circle-check'); } } }, 350); }, 2800);
  };
  window.dgBildir = bildir;
  window.prototipBildir = bildir;

  /* Sunucu flaşı (sim 15 Kas B-UYE-04): `back()->with('basari'|'hata')` iletisini `layouts/site` `#keToast[data-flash]`a basıyordu
     ama onu okuyup gösteren satır yoktu — her üye formu sessiz kalıyordu. `hata` uyarı kipinde gösterilir. Okunmuş flaş
     öznitelikten silinir (bfcache dönüşünde yeniden çıkmasın). */
  document.addEventListener('DOMContentLoaded', function () {
    var t = document.getElementById('keToast'); if (!t || !t.getAttribute('data-flash')) { return; }
    var metin = t.getAttribute('data-flash'), tur = t.getAttribute('data-flash-tur');
    t.removeAttribute('data-flash'); t.removeAttribute('data-flash-tur');
    bildir(metin, tur === 'uyari' ? 'uyari' : undefined);
  });

  /* Tercih POST'u (eski site.js `tercihGonder`): denetleyici `back()` (302) döner; `redirect:'manual'` ile opaqueredirect başarıdır.
     `keepalive`: seçimden hemen sonra gezinen ziyaretçide istek belgeyle iptal olmasın. */
  var tercihGonder = function (url, govde) {
    if (!url || !window.fetch) { return Promise.resolve(false); }
    return fetch(url, { method: 'POST', redirect: 'manual', keepalive: true, credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf(), 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: govde })
      .then(function (y) { return y.type === 'opaqueredirect' || y.ok; }).catch(function () { return false; });
  };

  /* Altbilgi perdesi (H4, Beyar 11 Kas) — prototip.js birebir. */
  var perdeAyarla = function () {
    var f = document.querySelector('.footer.orange'), m = document.getElementById('pageMain'); if (!f || !m) { return; }
    var genis = window.matchMedia('(min-width:641px)').matches;
    kok.classList.toggle('altbilgi-akista', genis && f.offsetHeight > window.innerHeight);
    var bosluk = genis && getComputedStyle(f).position === 'fixed' ? f.offsetHeight + 'px' : '';
    if (m.style.marginBottom !== bosluk) { m.style.marginBottom = bosluk; }
  };
  document.addEventListener('DOMContentLoaded', function () {
    perdeAyarla();
    var f = document.querySelector('.footer.orange'); if (!f) { return; }
    if (window.ResizeObserver) { new ResizeObserver(perdeAyarla).observe(f); }
    f.addEventListener('focusin', function () { if (getComputedStyle(f).position === 'fixed') { window.scrollTo(0, document.documentElement.scrollHeight); } });
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(perdeAyarla); }
  });
  window.addEventListener('load', perdeAyarla); window.addEventListener('resize', perdeAyarla);

  /* Altbilgi akordeonu (Beyar 11 Kas, ≤640) — prototip.js birebir. */
  var dipAkordeon = function () {
    var f = document.querySelector('.footer.orange'); if (!f || !window.matchMedia) { return; }
    var dar = window.matchMedia('(max-width:640px)');
    var gruplar = [].slice.call(f.querySelectorAll('.foot-col')).filter(function (c) { return c.querySelector(':scope > h5') && c.querySelector(':scope > .foot-col-baglar[id]'); });
    if (!gruplar.length) { return; }
    var uygula = function () {
      gruplar.forEach(function (c) {
        var h = c.querySelector(':scope > h5'), g = c.querySelector(':scope > .foot-col-baglar'), b = h.querySelector('.foot-acc');
        if (dar.matches && !b) {
          b = document.createElement('button'); b.type = 'button'; b.className = 'foot-acc';
          b.setAttribute('aria-controls', g.id); b.setAttribute('aria-expanded', c.classList.contains('acik') ? 'true' : 'false');
          var t = document.createElement('span'); t.textContent = h.textContent.trim(); b.appendChild(t);
          b.insertAdjacentHTML('beforeend', '<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>');
          h.textContent = ''; h.appendChild(b);
        } else if (!dar.matches && b) { h.textContent = b.textContent.trim(); }
      });
      f.classList.toggle('dip-akordeon', dar.matches);
    };
    f.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.foot-acc'); if (!b || !f.contains(b)) { return; }
      var c = b.closest('.foot-col'), acik = c.classList.toggle('acik');
      b.setAttribute('aria-expanded', acik ? 'true' : 'false');
    });
    uygula();
    if (dar.addEventListener) { dar.addEventListener('change', uygula); } else if (dar.addListener) { dar.addListener(uygula); }
  };
  document.addEventListener('DOMContentLoaded', dipAkordeon);

  /* Programatik odak halkası (Beyar 11 Kas) — prototip.js birebir. */
  var GEZINME_TUSU = /^(Tab|Arrow(Up|Down|Left|Right)|Enter| |Spacebar|Escape|Esc|Home|End|PageUp|PageDown)$/;
  document.addEventListener('pointerdown', function () { kok.classList.add('dg-isaretci'); }, true);
  document.addEventListener('keydown', function (e) { if (GEZINME_TUSU.test(e.key)) { kok.classList.remove('dg-isaretci'); } }, true);

  /* Başlığın saydam (tepede) kipi (K-KIRINTI, 11 Kas) — prototip.js birebir: yalnız scrollY <= 0'da saydam, eski bağlayıcılar kapalı. */
  window.__dmKabuk = true;
  var baslikTepede = function () {
    var h = document.querySelector('.header'); if (!h) { return; }
    h.dataset.atTopBound = '1';
    var b = document.body;
    var hero = h.getAttribute('data-hero') === '1' || (b && (b.getAttribute('data-fit-over') === '1' || (b.classList.contains('has-dark-hero') && !document.querySelector('[data-verify-banner]'))));
    var tepede = hero && window.scrollY <= 0 && location.search.indexOf('hdr=solid') === -1;
    h.classList.toggle('at-top', tepede);
  };
  document.addEventListener('readystatechange', function () { var h = document.readyState !== 'loading' && document.querySelector('.header'); if (h) { h.dataset.atTopBound = '1'; } });
  window.addEventListener('scroll', baslikTepede, { passive: true }); window.addEventListener('pageshow', baslikTepede);
  document.addEventListener('DOMContentLoaded', baslikTepede); window.addEventListener('load', baslikTepede);

  /* Telefon maskesi (K8, 11 Kas) — prototip.js birebir. Kural sunucunun alt kümesi (KayitIstegi/ProfilIstegi 7-15 rakam). */
  var TEL_SECICI = 'input[type="tel"], input[data-tel-mask], input[inputmode="tel"]';
  var TEL_BICIM = 'Geçerli bir telefon numarası gir (cep, sabit hat, 0850 ya da 444 numarası).';
  var TEL_EKSIK = 'Telefon numarası 10 hane olmalı (444 numarası 7 hane).';
  var TEL_KILIT = 'Şu an yalnız Türkiye (+90) numaraları kaydedilebiliyor.';
  var telHane = function (ham) {
    var d = String(ham == null ? '' : ham).replace(/\D+/g, '');
    while (d.charAt(0) === '0') { d = d.slice(1); }
    if (d.slice(0, 2) === '90' && d.length > 10) { d = d.slice(2); }
    return d.slice(0, d.slice(0, 3) === '444' ? 7 : 10);
  };
  var telBicim = function (d) {
    if (d.slice(0, 3) === '444') { return [d.slice(0, 3), d.slice(3, 4), d.slice(4, 7)].filter(Boolean).join(' '); }
    return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 8), d.slice(8, 10)].filter(Boolean).join(' ');
  };
  var telOnek = function (d) { return /^[2-5]/.test(d) || /^8(?:$|[05](?:$|0))/.test(d); };
  var telMesaj = function (d, odakGitti) {
    if (!d) { return ''; }
    if (!telOnek(d)) { return TEL_BICIM; }
    return odakGitti && d.length < (d.slice(0, 3) === '444' ? 7 : 10) ? TEL_EKSIK : '';
  };
  window.dgTelefon = { hane: telHane, bicim: telBicim, mesaj: telMesaj };
  var telYaz = function (g, metin, imlec) {
    var sonra = imlec && g.selectionStart != null ? g.value.slice(g.selectionStart).replace(/\D+/g, '').length : -1;
    if (g.value === metin) { return; }
    g.value = metin;
    if (sonra < 0 || document.activeElement !== g) { return; }
    var y = metin.length; for (var n = 0; y > 0 && n < sonra; y--) { if (/\d/.test(metin.charAt(y - 1))) { n++; } }
    try { g.setSelectionRange(y, y); } catch (e) { /* type=tel seçim taşımayabilir */ }
  };
  var TEL_HATA = { 'giris-hata': 'acik', 'alan-hata': 'goster', 'fk-hata': 'show', 'fk-error': null, 'fk-err': null };
  var telHataSinif = function (e) { return (e.className || '').split(/\s+/).filter(function (s) { return Object.prototype.hasOwnProperty.call(TEL_HATA, s); })[0] || null; };
  var telHata = function (g, metin) {
    var sarmal = g.closest('.alan-telefon'), d = null;
    (g.getAttribute('aria-describedby') || '').split(/\s+/).forEach(function (id) { var x = id && document.getElementById(id); if (!d && x && telHataSinif(x)) { d = x; } });
    if (!d && g._dgTelHata && g._dgTelHata.parentNode) { d = g._dgTelHata; }
    if (metin) {
      if (!d) {
        var ornek = (g.closest('form') || document).querySelector('.giris-hata,.alan-hata,.fk-hata,.fk-error,.fk-err');
        d = document.createElement('p'); d.className = (ornek && telHataSinif(ornek)) || (g.classList.contains('alan-girdi') ? 'alan-hata' : 'fk-error');
        d.setAttribute('role', 'alert'); d.setAttribute('data-telefon-hatasi', ''); d.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i><span></span>';
        (sarmal || g).insertAdjacentElement('afterend', d); g._dgTelHata = d;
      }
      if (d.hasAttribute('hidden') && !d.hasAttribute('data-telefon-hatasi')) { d.setAttribute('data-telefon-gizle', ''); }
      var s = d.querySelector('span'); if (s) { s.textContent = metin; } else { d.textContent = ' ' + metin; }
      if (TEL_HATA[telHataSinif(d)]) { d.classList.add(TEL_HATA[telHataSinif(d)]); }
      d.removeAttribute('hidden'); g.setAttribute('aria-invalid', 'true');
      if (sarmal) { sarmal.classList.add('has-error'); } if (g.classList.contains('alan-girdi')) { g.classList.add('hatali'); }
      return;
    }
    if (d && d.hasAttribute('data-telefon-hatasi')) { d.parentNode.removeChild(d); g._dgTelHata = null; }
    else if (d) { if (TEL_HATA[telHataSinif(d)]) { d.classList.remove(TEL_HATA[telHataSinif(d)]); } if (d.hasAttribute('data-telefon-gizle')) { d.setAttribute('hidden', ''); } }
    g.removeAttribute('aria-invalid'); if (sarmal) { sarmal.classList.remove('has-error'); } g.classList.remove('hatali');
  };
  var telBagla = function (g) {
    if (g.dataset.dgTel || g.dataset.telefonMaskesi) { return; }
    g.dataset.dgTel = '1'; g.dataset.telefonMaskesi = '1';
    var sarmal = g.closest('.alan-telefon'), sifirli = !sarmal, bicimli = g.type === 'tel' || g.hasAttribute('data-tel-mask');
    if (sarmal) {
      [].forEach.call(sarmal.querySelectorAll('.alan-ulke'), function (b) { b.disabled = true; b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-expanded', 'false'); b.title = TEL_KILIT; });
      var k = sarmal.querySelector('.alan-ulke-katman'); if (k) { k.setAttribute('hidden', ''); }
      var u = sarmal.querySelector('input[type="hidden"][name="telefon_ulke"],input[type="hidden"][name="telefonUlke"],input[type="hidden"][name="ulke"]'); if (u) { u.value = 'TR'; }
    }
    var gizli = sarmal && sarmal.querySelector('input[type="hidden"][name="telefon"]');
    if (!g.getAttribute('inputmode')) { g.setAttribute('inputmode', 'numeric'); }
    if (bicimli && !g.getAttribute('autocomplete')) { g.setAttribute('autocomplete', 'tel-national'); }
    var uygula = function (imlec) {
      var d = telHane(g.value); if (!bicimli) { return; }
      telYaz(g, d ? (sifirli && d.slice(0, 3) !== '444' ? '0' : '') + telBicim(d) : (sifirli && /^\s*0/.test(g.value) ? '0' : ''), imlec);
      if (gizli) { gizli.value = d; }
    };
    var denetle = function (odak) { telHata(g, telMesaj(telHane(g.value), odak)); };
    uygula(false); denetle(false);
    g.addEventListener('input', function () { uygula(true); denetle(false); });
    g.addEventListener('blur', function () { uygula(false); denetle(true); });
    g.addEventListener('change', function () { uygula(false); denetle(false); });
  };
  var telTara = function () { [].forEach.call(document.querySelectorAll(TEL_SECICI), function (g) { if (!g.hasAttribute('data-tel-serbest')) { telBagla(g); } }); };
  document.addEventListener('readystatechange', function () { if (document.readyState !== 'loading') { telTara(); } });
  document.addEventListener('focusin', function (e) { if (e.target && e.target.matches && e.target.matches(TEL_SECICI) && !e.target.hasAttribute('data-tel-serbest')) { telBagla(e.target); } }, true);
  var telAlaniSar = function (asil) {
    return { dgSarili: true, bagla: function (s) {
      var g = s.tel, tr = s.trMi;
      var ic = asil.bagla({ tel: g, trMi: tr, kod: s.kod, hata: function (m) { if (!tr()) { s.hata(m); } } });
      var uygula = function (imlec) { if (tr()) { telYaz(g, telBicim(telHane(g.value)), imlec); } };
      var denetle = function (odak) { if (tr()) { s.hata(telMesaj(telHane(g.value), odak)); } };
      g.addEventListener('input', function () { uygula(true); denetle(false); });
      g.addEventListener('blur', function () { uygula(false); denetle(true); });
      g.addEventListener('change', function () { uygula(false); denetle(false); });
      uygula(false);
      return { uygula: function (k) { ic.uygula(k); uygula(k); }, denetle: function (o) { ic.denetle(o); denetle(o); } };
    } };
  };
  var telAlani;
  try { Object.defineProperty(window, 'GastroTelefonAlani', { configurable: true, get: function () { return telAlani; }, set: function (v) { telAlani = v && v.bagla && !v.dgSarili ? telAlaniSar(v) : v; } }); } catch (e) { /* bileşen kendi kuralıyla kalır */ }

  /* Taşan sekme rayında etkin sekme görünür alana alınır — prototip.js birebir. */
  var rayOrtala = function (s) {
    var r = s && s.closest('.sekmeler[data-scroll-fade]'); if (!r || r.scrollWidth <= r.clientWidth) { return; }
    r.scrollLeft += s.getBoundingClientRect().left - r.getBoundingClientRect().left - (r.clientWidth - s.offsetWidth) / 2;
  };
  document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('.sekmeler[data-scroll-fade] .sekme.aktif'), rayOrtala); });
  document.addEventListener('click', function (e) { var s = e.target.closest && e.target.closest('.sekmeler[data-scroll-fade] .sekme'); if (s) { setTimeout(function () { rayOrtala(s); }, 0); } });

  /* Erişilebilirlik (Görev 30 ek, lead kararı): prototipin çekmece betikleri (portal ve üye zinciri) #hamburger'e durum yazmıyor;
     ekran okuyucu menünün açık/kapalı olduğunu bilmiyordu. Çekmece hangi betikle açılırsa açılsın `aria-expanded` sınıftan yansır
     (başlangıçta "false"). Prototip dosyalarına dokunulmaz, yalnız bu köprüde; kanondan bilinçli küçük sapma. */
  document.addEventListener('DOMContentLoaded', function () {
    var d = document.getElementById('drawer'), h = document.getElementById('hamburger');
    if (!d || !h) { return; }
    if (!h.hasAttribute('aria-controls')) { h.setAttribute('aria-controls', 'drawer'); }
    var yansit = function () { h.setAttribute('aria-expanded', d.classList.contains('open') ? 'true' : 'false'); };
    yansit();
    new MutationObserver(yansit).observe(d, { attributes: true, attributeFilter: ['class'] });
  });

  /* Mobil menü üye zincirinde (portal betiği yüklenmez) — prototip.js birebir. */
  document.addEventListener('DOMContentLoaded', function () {
    if (!kok.dataset.uyeSayfa) { return; }
    var d = document.getElementById('drawer'), o = document.getElementById('drawerOverlay'), h = document.getElementById('hamburger'), x = document.getElementById('drawerClose');
    if (!d || !o || !h || !x) { return; }
    var cekmece = function (on) { d.classList.toggle('open', on); o.classList.toggle('open', on); document.body.style.overflow = on ? 'hidden' : ''; };
    h.addEventListener('click', function () { cekmece(true); });
    [x, o].forEach(function (e) { e.addEventListener('click', function () { cekmece(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { cekmece(false); } });
    [].forEach.call(d.querySelectorAll('.d-sub a,.d-item > a.d-link,.drawer-foot a,.drawer-foot > button'), function (e) { e.addEventListener('click', function () { cekmece(false); }); });
  });

  /* Dalga 2 mobil · kabuk katmanları (11 Kas) — prototip.js birebir: kilit, odak tuzağı, yazım kipi, sayfa sonu, harita/reklam çakışması. */
  function odaklanir(k) { return [].filter.call(k.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'), function (x) { return x.offsetWidth > 0 || x.offsetHeight > 0; }); }
  var KATMAN = [
    { s: '#drawer', c: 'open', odak: true, ac: '#hamburger' },
    { s: '#lstSide', c: 'open', odak: false },
    { s: '#fbModal', c: 'show', odak: true },
    { s: '#lgGate', c: 'show', odak: true }
  ];
  var katmanAcik = function (k) { var e = document.querySelector(k.s); return !!(e && e.classList.contains(k.c)); };
  var katmanOnce = {};
  var katmanGuncelle = function () {
    var herhangi = false;
    KATMAN.forEach(function (k) {
      var e = document.querySelector(k.s); if (!e) { return; }
      var acik = e.classList.contains(k.c); herhangi = herhangi || acik;
      if (k.s === '#drawer') { if (acik) { e.removeAttribute('inert'); } else { e.setAttribute('inert', ''); } }
      if (!k.odak || !!katmanOnce[k.s] === acik) { return; }
      if (acik) {
        katmanOnce[k.s] = document.activeElement && document.activeElement !== document.body ? document.activeElement : (k.ac && document.querySelector(k.ac)) || true;
        setTimeout(function () { if (!e.contains(document.activeElement)) { var l = odaklanir(e), x = e.querySelector('#drawerClose, #fbClose, [data-lg-close]'); x = x && l.indexOf(x) >= 0 ? x : l[0]; if (x) { x.focus({ preventScroll: true }); } } }, 60);
      } else {
        var don = katmanOnce[k.s]; katmanOnce[k.s] = null;
        if (don && don.focus && document.contains(don) && (e.contains(document.activeElement) || document.activeElement === document.body)) { don.focus({ preventScroll: true }); }
      }
    });
    kok.classList.toggle('dg-kilit', herhangi);
  };
  document.addEventListener('DOMContentLoaded', function () {
    var gozcu = window.MutationObserver ? new MutationObserver(katmanGuncelle) : null;
    KATMAN.forEach(function (k) { var e = document.querySelector(k.s); if (e && gozcu) { gozcu.observe(e, { attributes: true, attributeFilter: ['class'] }); } });
    katmanGuncelle();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Tab') { return; }
    var k = KATMAN.filter(function (x) { return x.odak && katmanAcik(x); })[0]; if (!k) { return; }
    var p = document.querySelector(k.s), l = odaklanir(p), a = document.activeElement; if (!l.length) { return; }
    if (!p.contains(a)) { e.preventDefault(); l[0].focus(); } else if (e.shiftKey && a === l[0]) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && a === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
  });
  var YAZIM = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=file]):not([type=range]):not([type=color]):not([type=hidden]),textarea,select,[contenteditable="true"],[contenteditable=""]';
  var yazimKapsam = window.matchMedia('(max-width:640px), (pointer:coarse) and (max-width:1024px)');
  var ACILIR = '.alan-tarih-katman,.acilir-yuzey,[role=listbox],[role=grid]';
  var yazimMi = function (e) { return !!(e && e.matches && ((e.matches(YAZIM) && !e.readOnly && !e.disabled) || e.closest(ACILIR))); };
  var yazimOdak = false, yazimKlavye = false;
  var yazimYaz = function () { kok.classList.toggle('dg-yazim', yazimKapsam.matches && (yazimOdak || yazimKlavye)); };
  document.addEventListener('focusin', function (e) { if (yazimMi(e.target)) { yazimOdak = true; yazimYaz(); } });
  document.addEventListener('focusout', function () { setTimeout(function () { yazimOdak = yazimMi(document.activeElement); yazimYaz(); }, 120); });
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', function () { yazimKlavye = window.visualViewport.height < window.innerHeight * 0.75; yazimYaz(); }); }
  var sonda = function () { kok.classList.toggle('dg-sonda', document.documentElement.scrollHeight - window.innerHeight - window.scrollY <= 120); };
  window.addEventListener('scroll', sonda, { passive: true }); window.addEventListener('resize', sonda); window.addEventListener('load', sonda);
  /* A12 (Beyar 12 Kas; prototip 91d60f4 prototip.js birebir): Görüş Bildir 641–1024'te sağ alt yüzen yığının üstünde yuvarlak düğme (biçim
     prototip.css). Düğme görünür yığın öğelerinin (başa dön, Route) en üstünün 12px üstüne oturur, görünür öğe yoksa köşede (alt 26px).
     Başka aralıkta `--fb-alt` silinir. */
  var gorusYigin = window.matchMedia('(min-width:641px) and (max-width:1024px)'), gorusKare = 0;
  /* KANON SAPMASI (Beyar 12 Kas, "içeriğin üstüne binmesin"; prototip düzeltmesi Deploy-2'de): prototip 91d60f4'te çerez bandı açıkken
     sayfa başında Görüş ikonu (alt 26px) bandın üstüne biniyor, detay eylem çubuğu (`.evd-actbar`/`.vd-actbar`, ikisi de alt 0) bantla
     kesişiyor. Bant görünürken: ikon bandın da 12px üstüne oturur (Route/başa dön gibi yığına katılır); eylem çubuğu bandın 12px üstüne
     kalkar ve bottom-clearance.js yığını yeni konuma göre yeniden ölçer (`resize`). Bant kapanınca çubuk kendi CSS konumuna döner. */
  var cerezBandi = function () {
    var c = document.getElementById('cookieBanner'); if (!c || !c.classList.contains('show')) { return null; }
    var r = c.getBoundingClientRect(); return r.height > 0 && r.top < window.innerHeight ? r : null;
  };
  var cubukKacis = function () {
    var cb = cerezBandi(), degisti = false;
    [].forEach.call(document.querySelectorAll('.evd-actbar,.vd-actbar'), function (b) {
      var once = b.style.bottom; b.style.removeProperty('bottom');
      var yeni = '';
      if (cb) { var r = b.getBoundingClientRect(); if (r.height > 0 && r.bottom > cb.top && r.top < cb.bottom && r.left < cb.right && r.right > cb.left) { yeni = Math.round(window.innerHeight - cb.top + 12) + 'px'; } }
      if (yeni) { b.style.bottom = yeni; }
      if (yeni !== once) { degisti = true; }
    });
    if (degisti) { window.dispatchEvent(new Event('resize')); }
  };
  /* Yüzen düğme × çerez bandı (lead kararı 21 Kas 19:10, G-19 390 karesi): bant açıkken yüzen düğmeler (Mentor, Route, başa dön)
     bandın üstüne itilip hero metnini örtüyordu; onay beklenirken işlevleri yok. Bant görünürken `dg-cerez-ortusu` ile çekilir
     (visibility:hidden → odak sırasından da çıkar), bant kapanınca geri gelir. Sınıfın TEK sahibi bu işlev (harita/reklam
     sınıflarıyla ortak sahiplik 1280 titremesini doğurmuştu, e660c937). Açık (tam) Mentor paneli ve masaüstü dikey Görüş sekmesi
     `yuzenMi` dışında kalır. */
  var cerezOrtu = function () {
    // Bant `show` sınıfını alır almaz (kayarak girerken geometri henüz ekran dışındayken de) çekilir — 21 Kas Fable: ilk ~1 sn düğme görünüyordu.
    var bant = document.getElementById('cookieBanner'), acik = !!(bant && bant.classList.contains('show'));
    YUZEN.forEach(function (s) {
      var e = document.querySelector(s); if (!e) { return; }
      var gizle = acik && yuzenMi(e);   // değişmiyorsa dokunma: gözcü sınıf değişimini dinliyor, eşit yazım da kayıt üretir (döngü)
      if (e.classList.contains('dg-cerez-ortusu') !== gizle) { e.classList.toggle('dg-cerez-ortusu', gizle); }
    });
  };
  var gorusYer = function () {
    gorusKare = 0;
    cubukKacis();
    cerezOrtu();
    var fb = document.getElementById('fbTab'); if (!fb) { return; }
    if (!gorusYigin.matches) { fb.style.removeProperty('--fb-alt'); return; }
    var f = fb.getBoundingClientRect(), H = window.innerHeight, ust = H - 26 + 12;
    ['.to-top', '.yg-fab'].forEach(function (s) {
      var e = document.querySelector(s); if (!e) { return; }
      var r = e.getBoundingClientRect(), gor = r.width > 0 && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
      if (gor && r.left < f.right && r.right > f.left && r.top < H) { ust = Math.min(ust, r.top); }
    });
    var cb = cerezBandi(); if (cb && cb.left < f.right && cb.right > f.left) { ust = Math.min(ust, cb.top); }
    fb.style.setProperty('--fb-alt', Math.round(H - ust + 12) + 'px');
  };
  var gorusIste = function () { if (!gorusKare) { gorusKare = window.requestAnimationFrame(gorusYer); } };
  window.addEventListener('scroll', gorusIste, { passive: true }); window.addEventListener('resize', gorusIste); window.addEventListener('load', gorusIste);
  document.addEventListener('transitionend', gorusIste, true);
  document.addEventListener('DOMContentLoaded', function () {
    gorusIste();
    if (!window.MutationObserver) { return; }
    var g = new MutationObserver(gorusIste);
    ['.to-top', '.yg-fab', '#cookieBanner', '#dadaMentor'].forEach(function (s) { var e = document.querySelector(s); if (e) { g.observe(e, { attributes: true, attributeFilter: ['class', 'style', 'hidden'] }); } });
    g.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  });
  var YUZEN = ['.to-top', '.yg-fab', '#dadaMentor', '.feedback-tab'];
  /* Görüş Bildir yalnız 641–1024'te yüzen düğme (A12); masaüstündeki dikey sekmeye bu ölçümler dokunmaz */
  var yuzenMi = function (e) { return (e.id !== 'dadaMentor' || e.classList.contains('mini')) && (!e.classList.contains('feedback-tab') || gorusYigin.matches); };
  var cakisiyor = function (e, d) { var a = e.getBoundingClientRect(); return a.width > 0 && yuzenMi(e) && d.some(function (c) { var r = c.getBoundingClientRect(); return a.left < r.right + 4 && a.right > r.left - 4 && a.top < r.bottom + 4 && a.bottom > r.top - 4; }); };
  var HARITA_DENETIM = '.maplibregl-ctrl-group,.maplibregl-ctrl-attrib,.leaflet-control-zoom,.leaflet-control-attribution';
  var haritaKare = 0;
  var haritaBak = function () {
    haritaKare = 0;
    var d = [].filter.call(document.querySelectorAll(HARITA_DENETIM), function (c) { var r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && c.offsetParent !== null; });
    YUZEN.forEach(function (s) { var e = document.querySelector(s); if (e) { e.classList.toggle('dg-harita-ortusu', cakisiyor(e, d)); } });
  };
  var haritaIste = function () { if (!haritaKare && document.querySelector(HARITA_DENETIM)) { haritaKare = window.requestAnimationFrame(haritaBak); } };
  window.addEventListener('scroll', haritaIste, { passive: true }); window.addEventListener('resize', haritaIste);
  document.addEventListener('click', function () { setTimeout(haritaIste, 350); });
  setInterval(haritaIste, 500);
  /* Yüzen düğme × reklam çağrısı: panelde reklam sunulan sayfada (`[data-rk-birim]`) koşar; önizleme anahtarı yok, kapı reklamın varlığı. */
  var REKLAM_HEDEF = '[data-rk-birim] a[href], [data-rk-birim] button, a[data-rk-birim][href]';
  var reklamKare = 0;
  var reklamBak = function () {
    reklamKare = 0;
    var H = window.innerHeight;
    var d = [].filter.call(document.querySelectorAll(REKLAM_HEDEF), function (c) { if (c.closest('.rk-std-popup')) { return false; } var r = c.getBoundingClientRect(); return r.width > 0 && r.bottom > H - 260 && r.top < H && (!c.checkVisibility || c.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })); });
    YUZEN.forEach(function (s) { var e = document.querySelector(s); if (e) { e.classList.toggle('dg-reklam-ortusu', cakisiyor(e, d)); } });
  };
  /* Reklam katmanı yüklüyse sınıfın tek sahibi `reklam/gourmet/yuzen-ortu.js` (`window.dgReklamYuzen`; sunucu birimi `[data-rk-slot]`).
     Bu blok yalnız prototipin `[data-rk-birim]`ini tanır; ikisi aynı sınıfı 500 ms'de bir zıt yönde çevirince yüzen düğme
     titriyordu (B-401 izi, 21 Kas: 1280 /mekanlar, `.yg-fab` alt bandın kapat düğmesiyle kesişirken saniyede ~2 kez). */
  var reklamIste = function () { if (window.dgReklamYuzen) { return; } if (!reklamKare && (document.querySelector('[data-rk-birim]') || document.querySelector('.dg-reklam-ortusu'))) { reklamKare = window.requestAnimationFrame(reklamBak); } };
  window.addEventListener('scroll', reklamIste, { passive: true }); window.addEventListener('resize', reklamIste);
  document.addEventListener('click', function () { setTimeout(reklamIste, 350); });
  setInterval(reklamIste, 500);

  /* Süzgeç sayfası (≤1024, Mekânlar ve Etkinlikler) — prototip.js birebir. */
  var suzgecDon = null;
  var suzgec = function (ac) {
    var s = document.getElementById('lstSide'); if (!s || s.classList.contains('open') === !!ac) { return; }
    var o = document.getElementById('sheetOverlay'), t = document.getElementById('btnFilter'), k = document.getElementById('sheetClose');
    s.classList.toggle('open', !!ac); if (o) { o.classList.toggle('open', !!ac); }
    document.body.style.overflow = ac ? 'hidden' : '';
    if (t) { t.setAttribute('aria-expanded', ac ? 'true' : 'false'); }
    if (ac) { suzgecDon = document.activeElement; if (k) { k.focus({ preventScroll: true }); } }
    else { if (suzgecDon && suzgecDon.focus) { suzgecDon.focus({ preventScroll: true }); } suzgecDon = null; }
  };
  window.dgSuzgec = suzgec;
  document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('.vd-actbar[data-bc-bar],.evd-actbar[data-bc-bar]'), function (b) { b.removeAttribute('data-bc-clear'); }); });
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) { return; }
    if (t.closest('#btnFilter')) { suzgec(true); return; }
    /* Prototipte süzgeç formu yok, "Göster" yalnız sayfayı kapatır. Panelde düğme formun gönder düğmesi: form varsa doğal
       gönderim sürer (E1 bulgusu, 12 Kas — preventDefault /etkinlikler'de seçimi uygulamıyordu). */
    var uygula = t.closest('#sheetApply');
    if (uygula && uygula.form) { suzgec(false); return; }
    if (uygula || t.closest('#sheetClose') || t.id === 'sheetOverlay') { e.preventDefault(); suzgec(false); }
  });
  document.addEventListener('keydown', function (e) { var s = document.getElementById('lstSide'); if (e.key === 'Escape' && s && s.classList.contains('open')) { suzgec(false); } });

  /* Giriş isteyen eylem: misafiri girişe götürür, dönüşte aynı sayfa. */
  window.dgUye = function () {
    if (uye) { return true; }
    var g = document.querySelector('.btn-login[data-git]');
    var hedef = g ? g.getAttribute('data-git') : '/giris';
    location.href = hedef + (hedef.indexOf('?') < 0 ? '?' : '&') + 'donus=' + encodeURIComponent(location.pathname + location.search);
    return false;
  };

  /* Pencere denetleyicisi (K6, 11 Kas) — prototip.js `pencere` birebir (canlı site.js `createDialogController`). */
  var pencere = function (pid, oid) {
    var d = { acik: false }, once = null;
    var tus = function (e) {
      var p = document.getElementById(pid);
      if (e.key === 'Escape') { d.kapa(); return; }
      if (e.key !== 'Tab') { return; }
      var l = odaklanir(p), a = document.activeElement; if (!l.length) { return; }
      if (!p.contains(a)) { e.preventDefault(); l[0].focus(); } else if (e.shiftKey && a === l[0]) { e.preventDefault(); l[l.length - 1].focus(); } else if (!e.shiftKey && a === l[l.length - 1]) { e.preventDefault(); l[0].focus(); }
    };
    d.ac = function () {
      var p = document.getElementById(pid), o = document.getElementById(oid); if (!p || !o) { return; }
      if (!d.acik) { once = document.activeElement; document.addEventListener('keydown', tus); }
      d.acik = true; p.removeAttribute('inert'); p.classList.add('show', 'open'); o.classList.add('show', 'open'); document.documentElement.style.overflow = 'hidden';
      setTimeout(function () { var l = odaklanir(p); if (l[0] && !p.contains(document.activeElement)) { l[0].focus(); } }, 80);
    };
    d.kapa = function () {
      var p = document.getElementById(pid), o = document.getElementById(oid); if (!p || !d.acik) { return; }
      d.acik = false; p.classList.remove('show', 'open'); o.classList.remove('show', 'open'); p.setAttribute('inert', ''); document.documentElement.style.overflow = '';
      document.removeEventListener('keydown', tus); if (once && once.focus && document.contains(once)) { once.focus(); } once = null;
    };
    return d;
  };
  var moP = pencere('moModal', 'moOverlay');
  window.dgDiyalog = pencere;

  /* B-801/B-803/B-804 (21 Kas): taslak tutan form ya da taslağı silen başarı paneli varsa form taslağı yardımcısı bir kez yüklenir
     (`[data-taslak-betik]` sürümlü adresi taşır; js/shared/form-taslak.js şerhi). Kabuk varlık sırasına dosya eklenmez. */
  var taslakYukle = function () {
    var t = document.querySelector('[data-taslak-betik]'); if (!t || window.dgTaslak || document.getElementById('dgTaslakBetik')) { return; }
    var b = document.createElement('script'); b.id = 'dgTaslakBetik'; b.src = t.getAttribute('data-taslak-betik'); document.head.appendChild(b);
  };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', taslakYukle); } else { taslakYukle(); }

  /* Mekân Öner: il + ilçe aranabilir bağımlı seçim (il-ilce ajanı, 11 Kas; Beyar) — prototip.js `oneriKipi` mekân kipi. Sunucu sözleşmesi
     `location` metni (MekanOnerisiDenetleyicisi): gönderimde "ilçe, il" olarak o alana yazılır. */
  var varlikKoku = function () { var m = document.querySelector('meta[name="dg-varlik-koku"]'); return m ? m.getAttribute('content') : '/assets/gourmet-prototip/'; };
  var ilIlceYukle = function (kap) {
    var kur = function () { if (window.dgAraSecim) { window.dgAraSecim.kur(kap); } };
    if (window.dgAraSecim && window.DG_IL_ILCE) { kur(); return; }
    var v = varlikKoku();
    if (!document.querySelector('link[href$="css/il-ilce.css"]')) { var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = v + 'css/il-ilce.css'; document.head.appendChild(l); }
    var yukle = function (y, sonra) { var b = document.createElement('script'); b.src = v + y; b.onload = sonra; document.head.appendChild(b); };
    yukle('js/il-ilce-veri.js', function () { yukle('js/il-ilce.js', kur); });
  };
  var oneriKipi = function (mo) {
    var f = mo.querySelector('#moForm'); if (!f) { return; }
    var sehir = mo.querySelector('#moCity'), adres = mo.querySelector('#moIlIlce');
    if (!sehir) { return; }
    if (!adres) {
      sehir.closest('.mo-row').insertAdjacentHTML('beforebegin', '<div class="mo-row" id="moIlIlce"><div class="mo-field"><label for="moIl">İl</label><select name="il" id="moIl" required data-ara-secim data-il-secim><option value="">İl seç</option></select></div><div class="mo-field"><label for="moIlce">İlçe</label><select name="ilce" id="moIlce" required data-ara-secim data-ilce-icin="moIl"><option value="">Önce il seç</option></select><p class="alan-yardim"><i class="fa-solid fa-circle-info" aria-hidden="true"></i><span>İl seçilince açılır.</span></p></div></div>');
      adres = mo.querySelector('#moIlIlce'); ilIlceYukle(adres);
    }
    adres.hidden = false; [].forEach.call(adres.querySelectorAll('select'), function (s) { s.disabled = false; });
    sehir.closest('.mo-field').hidden = true; sehir.disabled = true; sehir.closest('.mo-row').classList.add('tek');
    f.dataset.kip = 'mekan';
  };
  /* Patron G-10: "Fotoğraf ekle" kutusu (`label#moUp`, girdisi gizli) klavyeyle açılır — Enter/Boşluk dosya seçiciyi açar. */
  document.addEventListener('keydown', function (e) {
    if (!e.target || e.target.id !== 'moUp' || (e.key !== 'Enter' && e.key !== ' ')) { return; }
    e.preventDefault();
    var g = document.getElementById('moFile'); if (g) { g.click(); }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'moFile') { return; }
    var l = document.getElementById('moUpLabel'), w = document.getElementById('moUp'), f = e.target.files && e.target.files[0];
    if (l) { l.textContent = f ? f.name : (l.getAttribute('data-default') || l.textContent); } if (w) { w.classList.toggle('has-file', !!f); }
  });

  /* Konum (E2, Beyar 11 Kas): "Neredesin?" penceresi. Seçim ve "Şimdi değil" sunucuya yazılır (`data-set-url` / `data-dismiss-url`,
     KonumTercihiDenetleyicisi çerezi); prototipin `dg-konum-tercihi` deposu yok. İlk ziyarette pencere çerez bandı kapandıktan sonra bir
     kez açılır (sunucu tercih çerezi yoksa `data-ilk-acilis` basar). "Bir kez" prototip.js'teki gibi `dg-konum-ilk` deposuyla tutulur:
     açılırken yazılır, sonraki yüklemelerde sunucu işareti olsa da açılmaz (E5b kusuru: X / örtü / Esc hiçbir şey yazmıyordu, pencere
     her sayfada yeniden açılıyordu). Kapanınca sayfadaki `data-ilk-acilis` de düşer. */
  var lk = pencere('lkModal', 'lkOverlay');
  var konumDepoOku = function (k) { try { return localStorage.getItem(k); } catch (x) { return null; } };
  var konumDepoYaz = function (k, v) { try { localStorage.setItem(k, v); } catch (x) { /* depo kapalı */ } };
  var lkKapa = lk.kapa;
  lk.kapa = function () { lkKapa(); var m = document.getElementById('lkModal'); if (m) { m.removeAttribute('data-ilk-acilis'); } };
  /* G-04 (Beyar KARAR 21 Kas 18:51): TÜM ÜLKELER. Üst satır (seçili ya da Türkiye) sunucudan gelir; tam liste pencere ilk açılınca
     `data-ulkeler-url`den (tek kaynak `katalog_ulkeler`, KonumUlkeleri) çekilir ve `#lkSatirSablonu` kopyalanarak eklenir — 249 satır her
     sayfanın HTML'ine basılmaz. Arama beş dildeki adda, aksan/Türkçe harf duyarsız (`lkNorm` = KonumUlkeleri::normalize ikizi);
     ↑↓ satır vurgular, Enter seçer; eşleşme yoksa "Sonuç yok". */
  var lkNorm = function (s) { return String(s || '').replace(/İ/g, 'i').replace(/I/g, 'i').toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); };
  var lkDurum = { yuklendi: false, yukleniyor: false, aktif: -1 };
  var lkSatirlar = function () { return Array.prototype.slice.call(document.querySelectorAll('#lkList .lk-row')); };
  var lkGorunur = function () { return lkSatirlar().filter(function (r) { return !r.hidden; }); };
  var lkVurgula = function (i) {
    var g = lkGorunur(), inp = document.getElementById('lkSearchInput');
    lkSatirlar().forEach(function (r) { r.classList.remove('is-active'); });
    if (i < 0 || !g.length) { lkDurum.aktif = -1; if (inp) { inp.removeAttribute('aria-activedescendant'); } return; }
    lkDurum.aktif = Math.min(i, g.length - 1);
    var r = g[lkDurum.aktif]; r.classList.add('is-active'); if (inp) { inp.setAttribute('aria-activedescendant', r.id); } r.scrollIntoView({ block: 'nearest' });
  };
  var lkSuz = function () {
    var inp = document.getElementById('lkSearchInput'), q = lkNorm(inp ? inp.value : ''), b = document.getElementById('lkEmpty'), l = document.getElementById('lkList'), sayi = 0;
    lkSatirlar().forEach(function (r) { var uyar = !q || (r.dataset.search || '').indexOf(q) >= 0; r.hidden = !uyar; if (uyar) { sayi++; } });
    if (b) { b.hidden = sayi > 0; } if (l) { l.hidden = sayi === 0; }
    lkVurgula(q ? 0 : -1);
  };
  var lkYukle = function () {
    var m = document.getElementById('lkModal'), l = document.getElementById('lkList'), sab = document.getElementById('lkSatirSablonu');
    if (lkDurum.yuklendi || lkDurum.yukleniyor || !m || !l || !sab || !m.dataset.ulkelerUrl || !window.fetch) { return; }
    lkDurum.yukleniyor = true; l.setAttribute('aria-busy', 'true');
    fetch(m.dataset.ulkelerUrl, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (y) { if (!y.ok) { throw new Error('ulkeler ' + y.status); } return y.json(); })
      .then(function (j) {
        var ust = l.querySelector('.lk-row[data-sabit]'), ustKod = ust ? ust.dataset.country : '', parca = document.createDocumentFragment();
        (j.data || []).forEach(function (u) {
          if (u.kod === ustKod) { return; }
          var r = sab.content.firstElementChild.cloneNode(true);
          r.id = 'lkRow-' + u.kod; r.dataset.country = u.kod; r.dataset.search = u.ara;
          r.querySelector('.lk-flag').textContent = u.bayrak; r.querySelector('.lk-name').textContent = u.ad;
          parca.appendChild(r);
        });
        l.appendChild(parca); lkDurum.yuklendi = true; lkSuz();
      })
      .catch(function () { /* liste gelmezse üst satır kalır; sonraki açılış yeniden dener */ })
      .then(function () { lkDurum.yukleniyor = false; l.removeAttribute('aria-busy'); });
  };
  var lkAc = lk.ac;
  lk.ac = function () { lkAc(); var inp = document.getElementById('lkSearchInput'); if (inp) { inp.value = ''; } lkSuz(); lkYukle(); };
  var konumAc = function (ac) { if (ac) { lk.ac(); } else { lk.kapa(); } };
  window.dgKonumAc = konumAc;
  var konumYay = function (d) { document.dispatchEvent(new CustomEvent('dg-konum', { detail: d })); };
  var satirIsaretle = function (secilen) { lkSatirlar().forEach(function (r) { var bu = r === secilen; r.classList.toggle('is-selected', bu); r.setAttribute('aria-selected', bu ? 'true' : 'false'); }); };
  var konumIste = function (sessiz) {
    var m = document.getElementById('lkModal'), metin = function (k) { return m ? m.dataset[k] : ''; };
    if (!navigator.geolocation) { if (!sessiz) { bildir(metin('msgGeoUnsupported'), 'uyari'); } return; }
    navigator.geolocation.getCurrentPosition(function (k) {
      konumAc(false); bildir(metin('msgGeoSuccess')); konumYay({ lat: k.coords.latitude, lng: k.coords.longitude });
    }, function (h) {
      if (sessiz) { return; }
      bildir(metin(h.code === 1 ? 'msgGeoDenied' : h.code === 3 ? 'msgGeoTimeout' : 'msgGeoGeneric'), 'uyari');
      var ilk = document.querySelector('#lkList .lk-row'); if (ilk) { ilk.focus(); }
    }, { enableHighAccuracy: false, timeout: 7000, maximumAge: 300000 });
  };
  var konumOlay = function (e) {
    var t = e.target; if (!t.closest) { return false; }
    var m = document.getElementById('lkModal');
    if (t.closest('[data-location-trigger]')) { e.preventDefault(); konumAc(true); return true; }
    if (t.closest('#lkSkip')) { tercihGonder(m && m.dataset.dismissUrl, ''); konumAc(false); konumYay(null); return true; }
    if (t.closest('#lkClose') || t.id === 'lkOverlay' || t.id === 'lkModal') { konumAc(false); return true; }
    var satir = t.closest('#lkList .lk-row');
    if (satir && m) {
      var onceki = (document.querySelector('#lkList .lk-row.is-selected') || {}).dataset;
      var degisti = !onceki || onceki.country !== satir.dataset.country;
      konumAc(false);
      tercihGonder(m.dataset.setUrl, 'ulke=' + encodeURIComponent(satir.dataset.country || '')).then(function (tamam) {
        if (!tamam) { bildir('Konum tercihin kaydedilemedi. Lütfen tekrar dene.', 'uyari'); return; }
        satirIsaretle(satir);
        var ad = (satir.querySelector('.lk-name') || {}).textContent || '';
        bildir((ad.trim() + ' ' + (m.dataset.msgSelectedSuffix || '')).trim()); konumYay(null);
        // Ülkeye bağlı içerik taşıyan sayfa (etkinlikler yerel sekmesi) seçilen ülkeyle yeniden kurulur.
        if (degisti && document.querySelector('[data-konum-yenile]')) { setTimeout(function () { window.location.reload(); }, 400); }
      });
      return true;
    }
    if (t.closest('#lkGeoBtn')) { konumIste(false); return true; }
    return false;
  };
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'lkSearchInput') { return; }
    lkSuz();
  });
  document.addEventListener('keydown', function (e) {
    if (e.target.id !== 'lkSearchInput') { return; }
    var g = lkGorunur();
    if (e.key === 'ArrowDown') { e.preventDefault(); if (g.length) { lkVurgula(lkDurum.aktif < 0 ? 0 : Math.min(lkDurum.aktif + 1, g.length - 1)); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (g.length) { lkVurgula(lkDurum.aktif <= 0 ? 0 : lkDurum.aktif - 1); } }
    else if (e.key === 'Enter') { e.preventDefault(); var hedef = g[lkDurum.aktif < 0 ? 0 : lkDurum.aktif]; if (hedef) { hedef.click(); } }
  });
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.getElementById('lkModal');
    if (!m || !m.hasAttribute('data-ilk-acilis') || konumDepoOku('dg-konum-ilk')) { return; }
    var bant = document.getElementById('cookieBanner'), bitti = false, goruldu = false, zaman = null, gozcu = null;
    var basla = function () {
      if (bitti) { return; } bitti = true; if (gozcu) { gozcu.disconnect(); } clearTimeout(zaman);
      konumDepoYaz('dg-konum-ilk', '1');
      var izin = navigator.permissions && navigator.permissions.query ? navigator.permissions.query({ name: 'geolocation' }) : Promise.reject(new Error('izin sorgusu yok'));
      izin.then(function (s) { if (s.state === 'granted') { konumIste(true); } else { konumAc(true); } }, function () { konumAc(true); });
    };
    if (!bant) { setTimeout(basla, 700); return; }
    var bak = function () { if (bant.classList.contains('show')) { goruldu = true; clearTimeout(zaman); } else if (goruldu) { setTimeout(basla, 300); } };
    gozcu = new MutationObserver(bak); gozcu.observe(bant, { attributes: true, attributeFilter: ['class'] }); bak();
    if (!goruldu) { var sure = function () { zaman = setTimeout(function () { if (!goruldu) { basla(); } }, 900); }; if (document.readyState === 'complete') { sure(); } else { window.addEventListener('load', sure, { once: true }); } }
  });

  /* Giriş kapısı (`#lgGate`) — prototip.js birebir; üyede eylem kendi betiğine düşer. B-A1 (prototip 91d60f4): Esc ile de kapanır; odak
     tuzağı ve açan öğeye dönüş `KATMAN` gözcüsünde. */
  document.addEventListener('keydown', function (e) { var g = document.getElementById('lgGate'); if (e.key === 'Escape' && g && g.classList.contains('show')) { kapiAc(false); } });
  var kapiAc = function (on, t) {
    var g = document.getElementById('lgGate'), o = document.getElementById('lgOverlay'); if (!g) { return; }
    [g, o].forEach(function (x) { if (x) { x.classList.toggle('show', on); x.classList.toggle('open', on); } });
    if (on) { document.getElementById('lgGateTitle').textContent = t.dataset.lgTitle || g.dataset.defTitle; document.getElementById('lgGateDesc').textContent = t.dataset.lgDesc || g.dataset.defDesc; }
  };
  var kapiOlay = function (e) {
    var t = e.target; if (!t.closest) { return false; }
    if (t.closest('[data-lg-close]') || t.id === 'lgOverlay') { kapiAc(false); return true; }
    var k = t.closest('[data-lg-gate]'); if (k && !uye) { e.preventDefault(); e.stopImmediatePropagation(); kapiAc(true, k); return true; }
    return false;
  };

  /* Görüş Bildir: gizli girdiler (konu, alan, puan) seçimle eşlenir; ekran görüntüsü tek dosya, önizleme. Gönderim doğal POST. */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) { return; }
    var konu = t.closest('#fbForm .fb-topic'); if (konu) { var gi = document.getElementById('fbTopicInput'); if (gi) { gi.value = konu.getAttribute('data-topic'); } }
    var cip = t.closest('#fbForm .fb-chiprow .chip');
    if (cip) { [].forEach.call(cip.parentNode.querySelectorAll('.chip'), function (c) { c.classList.toggle('active', c === cip); }); var ai = document.getElementById('fbAlanInput'); if (ai) { ai.value = cip.getAttribute('data-alan'); } }
    var puan = t.closest('#fbForm .fb-emoji button'); if (puan) { var pi = document.getElementById('fbRatingInput'); if (pi) { pi.value = puan.getAttribute('data-val'); } }
    if (t.closest('#fbShotBtn')) { var si = document.getElementById('fbShotInput'); if (si) { si.click(); } }
    if (t.closest('#fbForm .fb-ek-kaldir')) { var sk = document.getElementById('fbShotInput'); if (sk) { sk.value = ''; sk.dispatchEvent(new Event('change', { bubbles: true })); } }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'fbShotInput') { return; }
    var form = e.target.form, kap = form && form.querySelector('.fb-ek'), hata = form && e.target.parentNode.querySelector('.fb-ek-hata[hidden], .fb-ek-hata:not([data-sunucu])'), dosya = e.target.files && e.target.files[0];
    if (!kap) { return; }
    var img = kap.querySelector('img'), ad = kap.querySelector('.fb-ek-ad');
    if (hata) { hata.hidden = true; hata.textContent = ''; }
    if (dosya && (['image/jpeg', 'image/png', 'image/webp'].indexOf(dosya.type) < 0 || dosya.size > 5 * 1024 * 1024)) {
      e.target.value = ''; dosya = null;
      if (hata) { hata.textContent = 'Ekran görüntüsü JPEG, PNG veya WEBP olmalı ve 5 MB sınırını aşmamalı.'; hata.hidden = false; }
    }
    if (img && img.src && img.src.indexOf('blob:') === 0) { URL.revokeObjectURL(img.src); }
    kap.hidden = !dosya;
    if (dosya) { if (img) { img.src = URL.createObjectURL(dosya); } if (ad) { ad.textContent = dosya.name; } }
  });
  /* Yakalama evresi: vendor dm-gorus.js'in hedefteki "maket başarı" dinleyicisine ulaşmadan durur; `preventDefault` YOK, form gönderilir. */
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (f.id === 'fbForm') { e.stopPropagation(); return; }
    if (f.id === 'moForm') {
      var il = f.elements.il, ilce = f.elements.ilce;
      if (f.dataset.kip === 'mekan' && il && !il.disabled) {
        var yer = f.querySelector('input[type="hidden"][name="location"]');
        if (!yer) { yer = document.createElement('input'); yer.type = 'hidden'; yer.name = 'location'; f.appendChild(yer); }
        yer.value = [ilce && ilce.value, il.value].filter(Boolean).join(', ');
      }
    }
  }, true);

  /* Sunucu sonucu olan pencere (`data-acilis`, PRG dönüşü) yüklemede açılır. Görüş Bildir'i açan yol sekmenin kendisi (dm-gorus);
     o betik açılışta formu gösterip başarıyı gizlediği için sonuç hâli ardından geri yazılır. */
  window.addEventListener('load', function () {
    setTimeout(function () {
      var fb = document.getElementById('fbModal'), sekme = document.getElementById('fbTab');
      if (fb && fb.hasAttribute('data-acilis') && sekme) {
        sekme.click();
        var form = document.getElementById('fbForm'), basari = document.getElementById('fbBasari');
        if (basari && basari.hasAttribute('data-sunucu-basari')) { if (form) { form.hidden = true; } basari.hidden = false; }
      }
      var mo = document.getElementById('moModal');
      if (mo && mo.hasAttribute('data-acilis')) { oneriKipi(mo); moP.ac(); }
    }, 30);
  });

  /* Çerez bandı: aç/kapa vendor portal betiğinde; tercih ayrıca sunucuya yazılır (CerezTercihiDenetleyicisi), kabuk sonraki sayfada bandı basmaz. */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) { return; }
    var b = t.closest('#cookieAccept, #cookieReject'); if (!b) { return; }
    var bant = document.getElementById('cookieBanner');
    tercihGonder(bant && bant.dataset.kaydetUrl, 'tercih=' + (b.id === 'cookieAccept' ? 'kabul' : 'ret')).then(function (tamam) { if (!tamam) { bildir('Çerez tercihin kaydedilemedi. Lütfen tekrar dene.', 'uyari'); } });
  });

  /* Kabuk tıklamaları — prototip.js'in yakalama evresi dinleyicisinin gerçek akışlı karşılığı. */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) { return; }
    var cikis = t.closest('[data-cikis]');
    if (cikis) { e.preventDefault(); e.stopImmediatePropagation(); var cf = document.getElementById('kabukCikisFormu'); if (cf) { cf.submit(); } return; }
    if (konumOlay(e)) { return; }
    var oner = t.closest('[data-mo-open],#mekanOnerBtn');
    var gorus = t.closest('[data-feedback-open]'), fbSekme = document.getElementById('fbTab');
    if (gorus && fbSekme) { e.preventDefault(); e.stopImmediatePropagation(); fbSekme.click(); return; }
    var mo = document.getElementById('moModal'), moO = document.getElementById('moOverlay');
    if (oner && mo) { e.preventDefault(); e.stopImmediatePropagation(); oneriKipi(mo); moP.ac(); return; }
    if (mo && (t === moO || t === mo || t.closest('#moModal .fb-close,#moCancel'))) { moP.kapa(); return; }
    if (kapiOlay(e)) { return; }
    var git = t.closest('[data-git]');
    var gitIc = git && t.closest('a,button');
    if (git && (!gitIc || gitIc === git || !git.contains(gitIc))) { location.href = git.getAttribute('data-git'); }
  }, true);

  /* Kaydet (kalp) — eski site.js `data-save-toggle`: POST/DELETE /mekan/{id}/kaydet · /etkinlik/{id}/kaydet, 302 başarıdır. */
  /* Kaydetin TEK sürücüsü bu köprü (A-UY-17: tek tıkta iki POST). Sayfa betikleri de (`gourmet-etkinlikler.js:357`,
     `gourmet-mekan-liste.js:320`, vendor) aynı düğmeyi `document`te sürüyor ama yalnız POST atıyor ve JSON `{active}`
     bekliyor; uç `back()` döndüğü için kalbi hiç çevirmiyorlardı. Pencere YAKALAMA evresinde koşulur ve üyede olay
     durdurulur: sayfa betiği ikinci isteği atmaz. Misafirde (`!uye`) dokunulmaz, giriş kapısı (`data-lg-gate`) çalışır. */
  window.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-save-toggle]'); if (!b || !uye) { return; }
    var mid = b.dataset.mekanId || (b.closest('[data-mekan-id]') || { dataset: {} }).dataset.mekanId;
    var eid = b.dataset.etkinlikId || (b.closest('[data-etkinlik-id]') || { dataset: {} }).dataset.etkinlikId;
    var url = mid ? '/mekan/' + mid + '/kaydet' : eid ? '/etkinlik/' + eid + '/kaydet' : null; if (!url) { return; }
    /* A-UY-17 + "karttan Kaydet sonrası sayfa başa dönüyor" (saha 12 Kas): düğme kartta `<form class="disc-save-form">` içinde
       `type=submit`; fetch'in yanında form da doğal POST'la gönderiliyordu (tek tıkta iki istek, 302 dönüşüyle sayfa yeniden
       yüklenip başa çıkıyordu). İstek burada yapıldığı için doğal gönderim durdurulur; betik yoksa form yine çalışır. */
    e.preventDefault(); e.stopPropagation();
    var kayitli = b.classList.contains('saved');
    fetch(url, { method: kayitli ? 'DELETE' : 'POST', redirect: 'manual', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf(), Accept: 'application/json' } })
      .then(function (y) {
        if (y.type !== 'opaqueredirect') { bildir('İşlem tamamlanamadı. Lütfen tekrar dene.', 'uyari'); return; }
        b.classList.toggle('saved', !kayitli); b.setAttribute('aria-pressed', String(!kayitli));
        var k = b.querySelector('i'); if (k) { k.classList.toggle('fa-solid', !kayitli); k.classList.toggle('fa-regular', kayitli); }
        bildir(kayitli ? 'Kaydettiklerinden çıkarıldı.' : 'Kaydettiklerine eklendi.');
      }).catch(function () { bildir('İşlem tamamlanamadı. Lütfen tekrar dene.', 'uyari'); });
  }, true);

  /* Eski site.js sayfa sürücüleri (hesap ekranları kullanıyor): `data-locale-tab`, `data-cip-suzgec`, `data-cip-aralik`. */
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('[data-locale-tab]'); if (!s) { return; }
    var dil = s.dataset.localeTab;
    [].forEach.call(document.querySelectorAll('[data-locale-tab]'), function (d) { var sec = d === s; d.classList.toggle('aktif', sec); d.setAttribute('aria-selected', String(sec)); });
    [].forEach.call(document.querySelectorAll('[data-locale-panel]'), function (p) { p.hidden = p.dataset.localePanel !== dil; });
  });
  document.addEventListener('DOMContentLoaded', function () {
    [].forEach.call(document.querySelectorAll('[data-cip-suzgec]'), function (su) {
      var grup = document.querySelector('.cipler[data-alan="' + su.dataset.cipSuzgec + '"]'); if (!grup) { return; }
      var cipler = [].slice.call(grup.querySelectorAll('.cip')), toplam = cipler.length, hedef = su.getAttribute('aria-describedby');
      var sayac = hedef && document.getElementById(hedef) ? document.getElementById(hedef).querySelector('[data-suzgec-sayac]') : null;
      su.addEventListener('change', function () { var n = 0; cipler.forEach(function (c) { var uy = !su.value || c.dataset.grup === su.value; c.hidden = !uy; if (uy) { n++; } }); if (sayac) { sayac.textContent = n + ' / ' + toplam; } });
    });
    [].forEach.call(document.querySelectorAll('[data-cip-aralik]'), function (k) {
      var liste = k.list; if (!liste) { return; }
      var et = {}; [].forEach.call(liste.options, function (o) { et[o.value] = o.label; });
      var hedef = k.getAttribute('aria-describedby'), etiket = hedef && document.getElementById(hedef) ? document.getElementById(hedef).querySelector('[data-aralik-etiket]') : null;
      k.addEventListener('input', function () { var m = et[k.value] || ''; if (etiket) { etiket.textContent = m; } k.setAttribute('aria-valuetext', m); });
    });
  });

  /* Sekme şeridi kaydırılabilir: seçili sekme açılışta görünür alana gelir — prototip.js birebir. */
  window.addEventListener('load', function () {
    [].forEach.call(document.querySelectorAll('.sekmeler,.lg-menu'), function (s) {
      var a = s.querySelector('.aktif,.active'); if (!a || s.scrollWidth <= s.clientWidth) { return; }
      s.scrollLeft = a.offsetLeft - s.offsetLeft - (s.clientWidth - a.offsetWidth) / 2;
    });
  });
})();
