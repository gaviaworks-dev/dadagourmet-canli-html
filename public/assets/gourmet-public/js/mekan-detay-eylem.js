/* Mekân detayı eylem katmanı — kaynak: prototip `assets/js/sayfa/mekan-eylem.js` (dadagourmet-prototip main 5d1cc6f).
   Prototip dosyası kaydet/ziyaret/yorum/rezervasyonu yalnız tarayıcıya (`dgKayit`) yazar; o kısımlar BAĞLANMAZ, panelde
   gerçek uçlar çalışır (`mekan-detay.js` + formlar). Buraya yalnız sunucuyla çelişmeyen iki davranış taşındı:
   1) Sekme rayı (MD-12): ARIA sekme kalıbı, `?tab=` pushState/popstate, ray görünür kalma, `data-pane-link` kaydırması —
      prototipteki satırlar AYNEN.
   2) Değerlendirme formu `#dgRev` (MD-11 · 4): kapalı açılış, yıldız/ipucu, fotoğraf önizleme (en fazla N), Dada Puan
      satırı; gönderim GERÇEK POST (`puan` gizli alanı + `metin` + `fotograflar[]`). Puan sayıları formun `data-puan-*`
      özniteliklerinden (config/puan-eylemleri.php). */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /* ---- 1. Sekme rayı (prototip mekan-eylem.js satır 7-83, değişmeden) ---- */
  var nav = $('#mdTabs'), sekmeler = $$('#mdTabs .dt'), ray = nav && nav.closest('.pf-tabbar');
  var anahtar = function (t) { return t.dataset.pane; };
  var bolme = function (k) { return document.getElementById('pane-' + k); };
  var sekme = function (k) { return sekmeler.filter(function (t) { return anahtar(t) === k; })[0]; };
  var adrestenAl = function () {
    var q = new URLSearchParams(location.search).get('tab');
    if (q && sekme(q) && bolme(q)) { return q; }
    var h = decodeURIComponent(location.hash.slice(1));
    if (h && sekme(h) && bolme(h)) { return h; }
    var e = h && document.getElementById(h), p = e && e.closest('.md-pane');
    if (p) { return p.id.replace(/^pane-/, ''); }
    /* Panel eki: sunucu açık sekmeyi kendisi seçebilir (yorum gönderimi/hatası) — o seçim korunur */
    var a = $('#mdTabs .dt.active');
    return a ? anahtar(a) : 'genel';
  };
  var adresYap = function (k) { var u = new URL(location.href); u.hash = ''; if (k === 'genel') { u.searchParams.delete('tab'); } else { u.searchParams.set('tab', k); } return u.href; };
  var ustKenar = function () { return $$('header.header, .topbar').reduce(function (m, e) { var p = getComputedStyle(e).position, b = e.getBoundingClientRect().bottom; return (p === 'fixed' || p === 'sticky') && b > m && b < innerHeight / 2 ? b : m; }, 0); };
  var hedefY = function () { return Math.max(0, Math.round(ray.getBoundingClientRect().top + scrollY - ustKenar())); };
  var rayGorunur = function () { var r = nav.getBoundingClientRect(); return r.top >= ustKenar() - 1 && r.bottom <= innerHeight; };
  var kaydiran = function () { for (var e = nav; e && e !== ray.parentElement; e = e.parentElement) { if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) { return e; } } return null; };
  var raydaGoster = function (t) { var k = kaydiran(); if (!k) { return; } var r = k.getBoundingClientRect(), b = t.getBoundingClientRect(); if (b.left < r.left || b.right > r.right) { k.scrollLeft += b.left - r.left - (r.width - b.width) / 2; } };
  var goster = function (k) {
    sekmeler.forEach(function (t) {
      var on = anahtar(t) === k, p = bolme(anahtar(t));
      t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      if (p) { p.classList.toggle('active', on); }
    });
    var s = sekme(k); if (s) { raydaGoster(s); }
  };
  if (nav && sekmeler.length && ray) {
    nav.setAttribute('role', 'tablist');
    sekmeler.forEach(function (t) {
      var k = anahtar(t), p = bolme(k);
      t.id = t.id || 'mdTab-' + k; t.setAttribute('role', 'tab'); t.removeAttribute('aria-current');
      if (p) { t.setAttribute('aria-controls', p.id); p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); p.tabIndex = 0; }
    });
    var sekmeAc = function (k, kaydir, gecmis) {
      if (!sekme(k)) { return; }
      var gorunur = rayGorunur();
      goster(k);
      if (gecmis) { var u = adresYap(k); if (u !== location.href) { history.pushState({ mdTab: k }, '', u); } }
      if (kaydir === 'her' || (kaydir && !gorunur)) { var y = hedefY(); if (Math.abs(y - scrollY) > 1) { setTimeout(function () { window.scrollTo({ top: y, behavior: kaydir === 'her' ? 'smooth' : 'instant' }); }, 0); } }
    };
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('#mdTabs .dt');
      if (t) { sekmeAc(anahtar(t), true, true); return; }
      var l = e.target.closest && e.target.closest('[data-pane-link]');
      if (l) { sekmeAc(l.getAttribute('data-pane-link'), 'her', true); }
    }, true);
    nav.addEventListener('keydown', function (e) {
      var i = sekmeler.indexOf(e.target), n = sekmeler.length, j;
      if (i < 0) { return; }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { j = (i + 1) % n; } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { j = (i - 1 + n) % n; } else if (e.key === 'Home') { j = 0; } else if (e.key === 'End') { j = n - 1; } else { return; }
      e.preventDefault(); sekmeler[j].focus(); sekmeler[j].click();
    });
    window.addEventListener('popstate', function () { goster(adrestenAl()); });
    var capa = function () {
      if (!location.hash || new URLSearchParams(location.search).get('tab')) { return; }
      var k = adrestenAl(); if (k === 'genel') { return; }
      goster(k); history.replaceState(history.state, '', adresYap(k));
      setTimeout(function () { window.scrollTo({ top: hedefY(), behavior: 'instant' }); }, 0);
    };
    window.addEventListener('hashchange', capa);
    goster(adrestenAl()); capa();
  }

  /* ---- 1b. Listeye Ekle penceresi (A8, prototip 91d60f4 mekan-eylem.js `#mdListPop`; açma/konum vendor mekan-detay.js) ----
     Seçenekler sunucuda basılı (Favorilerim ilk, mekânı içeren "· listede" kapalı, ilk boş seçili). Buradaki davranış prototipin:
     "Yeni liste" seçiliyken ad zorunlu, ad alanına odak "Yeni liste"yi seçer, Escape kapatır. Gönderim GERÇEK: Favorilerim kalbin
     ucuna (`data-favori-adresi`, aynı favori kaydı), öbürleri listeye-ekle ucuna. */
  var lPop = $('#mdListPop'), lForm = lPop && $('form', lPop), lBtn = $('#mdListBtn');
  if (lForm) {
    var adGirdi = $('input[name="liste_adi"]', lForm), yeniRadyo = function () { return $('input[name="liste_id"][value=""]', lForm); };
    lForm.addEventListener('change', function (e) { if (e.target.name === 'liste_id') { adGirdi.required = !e.target.value; } });
    adGirdi.addEventListener('focus', function () { yeniRadyo().checked = true; adGirdi.required = true; });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lPop.hidden) { lPop.hidden = true; if (lBtn) { lBtn.setAttribute('aria-expanded', 'false'); lBtn.focus(); } } });
    lForm.addEventListener('submit', function () {
      var secili = $('input[name="liste_id"]:checked', lForm);
      if (secili && secili.value === 'favorilerim') { lForm.action = lForm.getAttribute('data-favori-adresi'); }
    });
  }

  /* ---- 2. Değerlendirme formu (prototip satır 118-166; kayıt yerine gerçek gönderim) ---- */
  var rev = $('#dgRev');
  if (rev) {
    var metin = $('#dgRevMetin'), yildiz = $('#dgRevYildiz'), ipucu = $('#dgRevIpucu'), onizleme = $('#dgRevFotolar'), foto = $('#dgRevFoto'), deger = $('#dgRevPuanDegeri');
    var PUAN = +rev.dataset.puanDegerlendirme || 0, FOTO = +rev.dataset.puanFotograf || 0, AZAMI = +rev.dataset.azamiFotograf || 3;
    var puan = 0, dosyalar = [];
    var bildir = function (m) { if (typeof window.dgBildir === 'function') { window.dgBildir(m, 'uyari'); } };
    var ac = function () { rev.classList.add('open'); };
    var kazanc = function () { return PUAN + (dosyalar.length ? FOTO : 0); };
    var puanYaz = function () {
      var f = dosyalar.length > 0;
      $('#dgRevPuan').innerHTML = '<i class="fa-solid fa-award" aria-hidden="true"></i> Puanlama +' + PUAN + (f ? ', fotoğraf +' + FOTO : '') + ' = <b>+' + kazanc() + ' bekleyen puan</b>' + (f ? '' : '. Fotoğraf eklersen +' + FOTO);
    };
    /* Seçili dosyalar gerçek alana geri yazılır: form `fotograflar[]` olarak bunları gönderir */
    var alanaYaz = function () {
      if (typeof DataTransfer === 'undefined') { return; }
      var dt = new DataTransfer(); dosyalar.forEach(function (f) { dt.items.add(f); }); foto.files = dt.files;
    };
    var onizle = function () {
      [].forEach.call(onizleme.querySelectorAll('.rf-ph'), function (d) { URL.revokeObjectURL(d.dataset.url); });
      onizleme.innerHTML = '';
      dosyalar.forEach(function (f, i) {
        var d = document.createElement('div'), u = URL.createObjectURL(f); d.className = 'rf-ph'; d.dataset.url = u; d.style.backgroundImage = 'url("' + u + '")';
        d.innerHTML = '<button type="button" aria-label="Fotoğrafı kaldır"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>';
        d.querySelector('button').addEventListener('click', function () { dosyalar.splice(i, 1); alanaYaz(); onizle(); puanYaz(); });
        onizleme.appendChild(d);
      });
    };
    var puanla = function (p) {
      puan = p; deger.value = p ? String(p) : '';
      $$('[data-yildiz]', yildiz).forEach(function (y) { var n = +y.dataset.yildiz; y.classList.toggle('on', n <= puan); y.setAttribute('aria-checked', n === puan ? 'true' : 'false'); });
      if (p) { ipucu.className = 'rf-hint ok'; ipucu.textContent = 'Puanın: ' + puan + '/5'; }
    };
    metin.addEventListener('focus', ac);
    yildiz.addEventListener('click', function (e) { var b = e.target.closest('[data-yildiz]'); if (!b) { return; } ac(); puanla(+b.dataset.yildiz); });
    foto.addEventListener('change', function () {
      var fazla = false;
      [].forEach.call(foto.files, function (f) { if (dosyalar.indexOf(f) > -1) { return; } if (dosyalar.length < AZAMI) { dosyalar.push(f); } else { fazla = true; } });
      if (fazla) { bildir('En fazla ' + AZAMI + ' fotoğraf ekleyebilirsin.'); }
      alanaYaz(); ac(); onizle(); puanYaz();
    });
    rev.addEventListener('submit', function (e) {
      if (!puan) {
        e.preventDefault(); ac(); ipucu.className = 'rf-hint err'; ipucu.textContent = 'Puan vermeden yorum gönderilemez';
        yildiz.classList.add('shake'); setTimeout(function () { yildiz.classList.remove('shake'); }, 450);
      }
    });
    $$('.vd-actbar__act[data-pane-link="yorumlar"]').forEach(function (b) {
      b.addEventListener('click', function () {
        ac();
        if (/Fotoğraf/.test(b.textContent)) { setTimeout(function () { foto.click(); }, 300); }
      });
    });
    /* Doğrulama hatasından dönüşte eski puan hem görünür hem gönderilir (tek durum: gizli alan) */
    if (+deger.value) { puanla(+deger.value); }
    puanYaz();
  }
  /* ---- 3. "Bilgi Hatası Bildir" popover'ı bağa demirli (Görev 38, 19 Kas) ----
     Tetikleyici artık donörün yerinde, "Adres & Saatler" pane'inin altında bir metin bağı (`_tab-adres` m12(a)). Vendor
     `mekan-detay.js` popover'ı yüzen bar için yerleştirir (bağın üstüne, `bottom` ile) ve sayfa kayınca `fixed` popover
     bağdan kopar; pane içinde bu, saat tablosunun üstüne biner. Burada yalnız pane içindeki bağ için: popover bağın ALTINA
     açılır (üstteki saatleri örtmez); altta yer yoksa sayfa o kadar kaydırılır, sayfa sonundaysa üste açılır. Kaydırma ve
     yeniden boyutlandırmada bağa yapışık kalır; alt menü (390) görünürse onun üstünde biter. Bar tetikleyicisine dokunulmaz. */
  (function () {
    var btn = document.getElementById('mdReportBtn'), pop = document.getElementById('mdReportPop');
    if (!btn || !pop || !btn.closest('.md-pane')) { return; }
    var altSinir = function () {
      var altMenu = $('nav.bottom-nav');
      return innerHeight - 8 - (altMenu && getComputedStyle(altMenu).display !== 'none' ? altMenu.getBoundingClientRect().height : 0);
    };
    var yerlestir = function () {
      if (pop.hidden) { return; }
      var r = btn.getBoundingClientRect(), h = pop.offsetHeight, w = pop.offsetWidth;
      var kalan = document.documentElement.scrollHeight - innerHeight - scrollY;
      var altta = r.bottom + 8 + h <= altSinir() + kalan || r.top - 8 - h < 8;
      pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
      pop.style.bottom = 'auto';
      pop.style.top = (altta ? r.bottom + 8 : r.top - 8 - h) + 'px';
      return altta ? r.bottom + 8 + h - altSinir() : 0;
    };
    btn.addEventListener('click', function () {
      requestAnimationFrame(function () {
        var tasma = yerlestir();
        if (tasma > 0) { scrollBy({ top: tasma + 8, behavior: 'smooth' }); }
      });
    });
    addEventListener('scroll', yerlestir, { passive: true });
    addEventListener('resize', yerlestir);
  })();

  /* EK 17:59 m.2 — Ne Yenir tabak favorisi (prototip `mekan-eylem.js` "Tabak favorisi"nin gerçek POST/DELETE'li karşılığı).
     Uç `data-favori-uc` (`/menu-kalemleri/{kalem}/favori`); misafir de favoriye alır (sunucu oturumla tekilleştirir). */
  (function () {
    var dugmeler = document.querySelectorAll('[data-favori-tabak][data-favori-uc]');
    if (!dugmeler.length) { return; }
    var csrf = (document.querySelector('meta[name="csrf-token"]') || {}).content || '';
    var boya = function (b, on) {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var i = b.querySelector('i'), s = b.querySelector('span');
      if (i) { i.className = (on ? 'fa-solid' : 'fa-regular') + ' fa-heart'; }
      if (s) { s.textContent = on ? (b.dataset.metinAcik || 'Favorilerinde') : (b.dataset.metinKapali || 'Favoriye Ekle'); }
    };
    dugmeler.forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-busy') === 'true') { return; }
        var on = b.getAttribute('aria-pressed') === 'true';
        b.setAttribute('aria-busy', 'true');
        fetch(b.dataset.favoriUc, { method: on ? 'DELETE' : 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf, 'Accept': 'application/json' } })
          .then(function (r) { if (!r.ok) { throw new Error(String(r.status)); } return r.json(); })
          .then(function (j) { boya(b, !!j.favori); if (typeof window.dgBildir === 'function') { window.dgBildir(j.favori ? 'Favorilerine eklendi.' : 'Favorilerinden çıkarıldı.', 'basari'); } })
          .catch(function () { if (typeof window.dgBildir === 'function') { window.dgBildir('Şu an kaydedilemedi, birazdan yeniden dene.', 'uyari'); } })
          .then(function () { b.removeAttribute('aria-busy'); });
      });
    });
  })();
})();
