/* Form taslağı (B-801…B-804, canlı sim 21 Kas): native POST'ta ağ kopması ya da 500 sonrası kullanıcının yazdığı kaybolmasın.
   Kullanım: <form data-taslak="kimlik" data-taslak-sahip="<sunucu özeti>">. Gönderimde (yakalama evresi, gönderim KESİLMEZ) alanlar
   sessionStorage'a yazılır — anahtar `dg-taslak:<kimlik>:<sahip>:<adres yolu>`, ömür 24 sa.
   SAHİP (B-981): taslak kişiye (ve işletme formlarında mekâna) bağlıdır. Özet sunucudan gelir (`FormTaslakSahibi`, HMAC; ham kimlik
   yok). `data-taslak-sahip` yoksa hiçbir şey yazılmaz/okunmaz; geri yüklemede aynı formun başka sahibe ait taslakları silinir.
   Giriş/çıkış/oturum değişiminde sekmedeki bütün `dg-taslak:*` anahtarlarını her sayfada `layouts/_taslak-sahip` siler.
   Sayfa (yeniden) açılınca taslak varsa alanlar geri yazılır, değişen bir alan olduysa sitenin kanon bilgi notu (`.bilgi-notu`)
   basılır: "Taslağın geri yüklendi. Taslağı at" — "Taslağı at" sayfanın kendi değerlerine döner ve taslağı siler. Notun yeri: formun
   başı; `[data-taslak-bant-yeri]` öğesi varsa onun önü; FORMUN kendisi `data-taslak-bant-yeri` taşıyorsa formun önü (ızgara form,
   B-982). Bağlamda not biçimi yüklü değilse form `data-taslak-bantsiz` ile sessiz geri yüklemeye geçebilir (bugün kullanan yok).
   Silinme: başarılı kayıtta, doğrulama hatasında (422) ve kilit çakışmasında (B-983: sunucunun döndürdüğü hâl esas) sunucu formu
   `data-taslak-temiz` ile basar; başarı panelini `data-taslak-sil="kimlik"` ile işaretler (form hiç basılmaz).
   Kapsam: metin, e-posta, telefon, adres, sayı, tarih alanları, textarea, select, radyo, onay kutusu. HARİÇ: şifre, dosya, gizli
   alanlar (csrf, kilit sürümü…), ad/kimliği onay/rıza/KVKK/koşul içeren onay kutuları, `.hp-field` ve `[data-taslak-haric]` içi.
   JS durumlu bileşenler: form `form.dgTaslak = {al: fn → JSON'lanabilir durum, ver: fn(durum)}` tanımlarsa o da saklanır
   (Keşif Tercihleri çipleri). Seçenekleri sonradan gelen select'ler (Mekân Öner il/ilçe, `dgAraSecim`) seçenek gelince yazılır;
   değer `sel.value =` ile verilir, bileşenin kendi ayarlayıcısı görünen girdiyi ve bağlı ilçeyi tazeler.
   Metinler Türkçe kaynak; öbür dillerde js/ceviri/<dil>.js (dil-cevirmeni). Üst düzey bildirim yok (IIFE, js.md). */
(function () {
  'use strict';
  if (window.dgTaslak) { return; }
  var ONEK = 'dg-taslak:', OMUR = 24 * 60 * 60 * 1000;
  var HARIC_TUR = /^(password|file|hidden|submit|button|reset|image|search)$/i;
  var ONAY = /onay|riza|rıza|kvkk|kosul|koşul|sozlesme|sözleşme|aydinlatma|gizlilik/i;
  var depo = (function () { try { var s = window.sessionStorage, k = ONEK + 'deneme'; s.setItem(k, '1'); s.removeItem(k); return s; } catch (e) { return null; } })();
  if (!depo) { window.dgTaslak = { kaydet: function () {}, geriYukle: function () {} }; return; }

  var anahtar = function (kimlik, sahip) { return ONEK + kimlik + ':' + sahip + ':' + location.pathname; };
  var sahibi = function (form) { return (form.getAttribute('data-taslak-sahip') || '').replace(/[^A-Za-z0-9]/g, ''); };
  /* Ön ekle eşleşen anahtarları sil; `koru` verilirse o anahtar kalır. */
  var temizleOnek = function (onek, koru) {
    try { for (var i = depo.length - 1; i >= 0; i--) { var k = depo.key(i); if (k && k.indexOf(onek) === 0 && k !== koru) { depo.removeItem(k); } } } catch (e) { /* depo kapalı */ }
  };
  var oku = function (kimlik, sahip) {
    var k = anahtar(kimlik, sahip);
    try { var t = JSON.parse(depo.getItem(k) || 'null'); if (!t || Date.now() - t.z > OMUR) { depo.removeItem(k); return null; } return t; } catch (e) { return null; }
  };
  /* Bir formun bütün taslakları (her sahip, her yol) — başarı/temiz işaretinde ve "Taslağı at"ta. */
  var sil = function (kimlik) { temizleOnek(ONEK + kimlik + ':'); };

  var alanlar = function (form) {
    return [].filter.call(form.elements, function (a) {
      if (!a.name || a.disabled || HARIC_TUR.test(a.type || '') || a.tagName === 'BUTTON' || a.tagName === 'FIELDSET') { return false; }
      if (a.closest('.hp-field,[data-taslak-haric]')) { return false; }
      if ((a.type === 'checkbox') && (ONAY.test(a.name) || ONAY.test(a.id || ''))) { return false; }
      return true;
    });
  };
  var deger = function (a) {
    if (a.type === 'checkbox' || a.type === 'radio') { return a.checked; }
    if (a.tagName === 'SELECT' && a.multiple) { return [].filter.call(a.options, function (o) { return o.selected; }).map(function (o) { return o.value; }); }
    return a.value;
  };
  var anlik = function (form) {
    var sayac = {};
    var l = alanlar(form).map(function (a) {
      var k = a.name + '|' + (a.type === 'checkbox' || a.type === 'radio' ? a.value : ''), i = sayac[k] = (sayac[k] || 0) + 1;
      return { a: a.name, d: a.type === 'checkbox' || a.type === 'radio' ? a.value : null, s: i - 1, v: deger(a) };
    });
    var ozel = form.dgTaslak && typeof form.dgTaslak.al === 'function' ? form.dgTaslak.al() : undefined;
    return { l: l, o: ozel };
  };

  function kaydet(form) {
    var kimlik = form.getAttribute('data-taslak'), sahip = sahibi(form); if (!kimlik || !sahip) { return; }
    try { var a = anlik(form); a.z = Date.now(); depo.setItem(anahtar(kimlik, sahip), JSON.stringify(a)); } catch (e) { /* kota / depo kapalı */ }
  }

  var esles = function (form, k) {
    var adaylar = alanlar(form).filter(function (a) { return a.name === k.a && (k.d === null ? !(a.type === 'checkbox' || a.type === 'radio') : a.value === k.d); });
    return adaylar[k.s] || null;
  };
  /* Bileşenli select: Gastro kanon seçicisi (`coklu-secim.js`, iletişim Konu) çiplerini kendi API'siyle, `dgAraSecim` (il/ilçe)
     görünen girdisini `value` ayarlayıcısıyla tazeler. Tarayıcı Geri'de <select> değerini kendisi geri yazar ama bileşen bundan
     habersiz kalır (500 → Geri: değer "genel", çip boş) — değer aynı olsa da bileşen eşitlenir. */
  var bilesenEsitle = function (a, v) {
    var fark = false, c = a._gastroSecici, hedef = a.multiple ? v : (v ? [v] : []);
    if (c && typeof c.read === 'function' && c.read().join('\u0001') !== hedef.join('\u0001')) { c.set(hedef); fark = true; }
    if (a._araSecim && !a.multiple) { a.value = v; }
    return fark;
  };
  var yaz = function (a, v) {
    var once = deger(a);
    if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked === !!v) { return false; } a.checked = !!v; }
    else if (a.tagName === 'SELECT') {
      if (!a.multiple && v !== '' && ![].some.call(a.options, function (o) { return o.value === v; })) { return null; }   // seçenek henüz yok
      if (JSON.stringify(once) === JSON.stringify(v)) { return bilesenEsitle(a, v); }
      if (a.multiple) { [].forEach.call(a.options, function (o) { o.selected = v.indexOf(o.value) >= 0; }); } else { a.value = v; }
      bilesenEsitle(a, v);
    } else { if (a.value === v) { return false; } a.value = v; }
    a.dispatchEvent(new Event('input', { bubbles: true }));
    a.dispatchEvent(new Event('change', { bubbles: true }));
    return JSON.stringify(once) !== JSON.stringify(deger(a));
  };

  var BANT_METIN = 'Taslağın geri yüklendi.', TEMIZLE = 'Taslağı at';
  function bant(form, temizle) {
    /* `data-taslak-bantsiz`: bağlamda kanon bilgi notu biçimi yüklü değil (Mekân Öner penceresi çoğu sayfada) → sessiz geri yükleme. */
    if (form.hasAttribute('data-taslak-bantsiz') || (form._taslakBant && form._taslakBant.isConnected)) { return; }
    var b = document.createElement('div');
    b.className = 'bilgi-notu';
    b.setAttribute('data-taslak-bant', '');
    b.setAttribute('role', 'status');
    b.innerHTML = '<i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i><p><span>' + BANT_METIN + '</span> <button type="button" data-taslak-temizle>' + TEMIZLE + '</button></p>';
    var t = b.querySelector('[data-taslak-temizle]');
    /* Notun içindeki bağ biçimi: kanon notunda düğme sınıfı yok; metin bağı gibi (altı çizili, kalın), notun rengiyle. */
    t.style.cssText = 'font:inherit;font-weight:700;color:inherit;text-decoration:underline;text-underline-offset:2px;background:none;border:0;padding:0;margin-left:4px;cursor:pointer';
    /* `data-taslak-bant-sar="wrap kap"`: formun ilk çocukları tam genişlikte (Keşif Tercihleri) → not, sayfanın kendi hata notu
       gibi içerik kolonuna sarılır (aynı sayfa `<div class="wrap kap"><p class="fk-hata">` kalıbı). */
    var kutu = b, sar = form.getAttribute('data-taslak-bant-sar');
    if (sar) { kutu = document.createElement('div'); kutu.className = sar; kutu.appendChild(b); }
    t.addEventListener('click', function () { temizle(); kutu.remove(); });
    form._taslakBant = kutu;
    var yer = form.hasAttribute('data-taslak-bant-yeri') ? form : form.querySelector('[data-taslak-bant-yeri]');
    if (yer) { yer.parentNode.insertBefore(kutu, yer); } else { form.insertBefore(kutu, form.firstElementChild); }
  }

  function geriYukle(form) {
    var kimlik = form.getAttribute('data-taslak'), sahip = sahibi(form); if (!kimlik || form._taslakYuklendi) { return; }
    if (form.hasAttribute('data-taslak-temiz') || !sahip) { sil(kimlik); return; }
    temizleOnek(ONEK + kimlik + ':', anahtar(kimlik, sahip));   // başka sahibin (kişi/mekân) bu formdaki taslağı: sil, yazma
    var t = oku(kimlik, sahip); if (!t) { return; }
    form._taslakYuklendi = true;
    var ilk = anlik(form), degisen = 0, bekleyen = [];
    (t.l || []).forEach(function (k) {
      var a = esles(form, k);
      if (!a) { bekleyen.push(k); return; }
      var r = yaz(a, k.v); if (r === null) { bekleyen.push(k); } else if (r) { degisen++; }
    });
    if (t.o !== undefined && form.dgTaslak && typeof form.dgTaslak.ver === 'function' && JSON.stringify(t.o) !== JSON.stringify(ilk.o)) { form.dgTaslak.ver(t.o); degisen++; }
    var temizle = function () {
      sil(kimlik); bekleyen = [];
      (ilk.l || []).forEach(function (k) { var a = esles(form, k); if (a) { yaz(a, k.v); } });
      if (ilk.o !== undefined && form.dgTaslak && typeof form.dgTaslak.ver === 'function') { form.dgTaslak.ver(ilk.o); }
    };
    if (degisen) { bant(form, temizle); }
    if (!bekleyen.length) { return; }
    /* Sonradan gelen alan/seçenek (Mekân Öner il/ilçe pencere açılınca kurulur, il-ilce verisi geç yüklenir): DOM sırasıyla dener. */
    var gozcu = new MutationObserver(function () {
      bekleyen = bekleyen.filter(function (k) {
        var a = esles(form, k); if (!a) { return true; }
        var r = yaz(a, k.v); if (r === null) { return true; }
        if (r) { bant(form, temizle); }
        return false;
      });
      if (!bekleyen.length) { gozcu.disconnect(); }
    });
    gozcu.observe(form, { childList: true, subtree: true });
  }

  document.addEventListener('submit', function (e) { var f = e.target; if (f && f.matches && f.matches('form[data-taslak]')) { kaydet(f); } }, true);
  var hepsi = function () {
    [].forEach.call(document.querySelectorAll('[data-taslak-sil]'), function (x) { (x.getAttribute('data-taslak-sil') || '').split(/\s+/).filter(Boolean).forEach(sil); });
    [].forEach.call(document.querySelectorAll('form[data-taslak]'), geriYukle);
  };
  /* Sayfa betiklerinden (çip sürücüsü, il-ilçe) SONRA: load + bir tur. Geri/İleri önbelleğinden dönüşte (pageshow persisted) de. */
  if (document.readyState === 'complete') { setTimeout(hepsi, 0); } else { window.addEventListener('load', function () { setTimeout(hepsi, 0); }); }
  window.addEventListener('pageshow', function (e) { if (e.persisted) { [].forEach.call(document.querySelectorAll('form[data-taslak]'), function (f) { f._taslakYuklendi = false; }); hepsi(); } });

  window.dgTaslak = { kaydet: kaydet, geriYukle: geriYukle, sil: sil };
})();
