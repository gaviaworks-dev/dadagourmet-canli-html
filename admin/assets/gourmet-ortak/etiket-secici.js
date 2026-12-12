/* ETİKET SEÇİCİ — tek bileşen sürücüsü (Beyar KALICI KURAL EK 18:02). Markup `resources/views/parcalar/etiket-secici.blade.php`.
   Seçililer üstte çip (×) · isteğe bağlı en çok N seçim · kilitli kodlar (görünür, değişmez, gönderilmez) · isteğe bağlı tek başına
   seçilen kod (`tekil`, ör. "Fark etmez") · seçenek başına görsel (`bayrak` ISO → bayrak, `ikon` → FA; ikon kuralı: ülke mutfağı bayrak,
   bölge/genel mutfak çatal-bıçak). Üç düzen, aynı veri ve aynı kayıt:
     acilir  "Sık seçilenler" + "＋ Ekle" aramalı açılır liste (alt başlıklı)       — varsayılan
     sekme   arama + grup sekmeleri (kıta · Mekân türü · Öğün) + sekmenin çipleri  — EK 13:19 görünümü (Keşif)
     izgara  bütün gruplar başlıklı çip ızgarası (az seçenekli alanlar)
   Seçim `[data-cip-girdiler]` gizli girdilerine yazılır; alan adları değişmez.
   Olaylar (kap üzerinde): `etiket-secici:degisti` {detail: {secili}} yayınlanır; `etiket-secici:yenile` gelince gizli girdilerden
   yeniden okur (form başka bir betikçe doldurulduğunda, ör. Menü düzenleme paneli, Keşif kaydet çubuğu). Sayfa kaydırmaz. */
(function () {
  'use strict';
  if (window.EtiketSecici) { return; }
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return [].slice.call((k || document).querySelectorAll(s)); };
  var kac = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var kucuk = function (t) { return String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i'); };
  /* B-975: metinler bileşenin JSON'undaki `metin` sözlüğünden (sayfanın dili); yoksa Türkçe kaynak. */
  var M = {};
  function t(k, y) { var v = M[k] != null ? M[k] : k; Object.keys(y || {}).forEach(function (a) { v = v.split(':' + a).join(y[a]); }); return v; }
  function kirli(kok) {
    var n = $('[data-kayit-not]'); if (n) { n.textContent = t('Kaydedilmemiş değişiklik var'); }
    var f = kok.closest('form'); if (f) { f.dispatchEvent(new Event('change', { bubbles: true })); }
  }
  function tost(m, t) { if (window.DM_TOAST) { window.DM_TOAST(m, t || 'bilgi'); } }

  function kur(kok) {
    if (kok.dataset.nsKuruldu) { return; }
    var veri; try { veri = JSON.parse($('[data-ns-veri]', kok).textContent); } catch (h) { return; }
    kok.dataset.nsKuruldu = '1';
    if (veri.metin) { Object.keys(veri.metin).forEach(function (k) { M[k] = veri.metin[k]; }); }
    var ad = kok.dataset.ns, enCok = parseInt(kok.dataset.enCok, 10) || 0, duzen = kok.dataset.nsDuzen || 'acilir';
    var kap = $('[data-cip-girdiler="' + ad + '"]', kok) || $('[data-cip-girdiler="' + ad + '"]'); if (!kap) { return; }
    var alan = kap.getAttribute('data-alan') || ad, bosGirdi = kap.getAttribute('data-bos-girdi') !== '0';
    var kilitli = veri.kilitli || {}, bayrakKok = kok.dataset.bayrakKok || '';
    var sekmeler = veri.sekmeler || [], grupAdi = {}; sekmeler.forEach(function (g) { grupAdi[g.kod] = g; });
    var adlar = {}, kayit = {}; veri.secenek.forEach(function (s) { adlar[s.kod] = s.ad; kayit[s.kod] = s; });
    var kilitliSecili = $$('[data-ns-secili] .cip[data-kilitli]', kok).map(function (c) { return c.dataset.deger; });
    var secili = [];
    function oku() { secili = $$('input', kap).map(function (i) { return i.value; }).filter(function (v) { return v && adlar[v] != null && !kilitli[v]; }); }
    oku();
    var seciliEl = $('[data-ns-secili]', kok), sikEl = $('[data-ns-sik]', kok), acB = $('[data-ns-ac]', kok);
    var acilir = $('.ns-acilir', kok), ara = $('[data-ns-ara]', kok), liste = $('[data-ns-liste]', kok);
    var sekmeAra = $('[data-ns-sekme-ara]', kok), ipucu = $('[data-ns-ipucu]', kok), sekmeBar = $('[data-ns-sekmeler]', kok), izgara = $('[data-ns-izgara]', kok);
    var aktif = sekmeler.length ? sekmeler[0].kod : null, odak = -1;

    /* Seçenek görseli: yalnız biçimi doğrulanmış değer basılır (ISO-2 bayrak, `fa-…` ikon). */
    function gorsel(s) {
      if (!s) { return ''; }
      if (/^[a-z]{2}$/.test(s.bayrak || '') && bayrakKok) { return '<img class="ns-bayrak" src="' + kac(bayrakKok + '/' + s.bayrak + '.svg') + '" alt="" width="17" height="12">'; }
      if (/^fa-[a-z0-9-]+$/.test(s.ikon || '')) { return '<i class="fa-solid ' + s.ikon + ' ns-ikon" aria-hidden="true"></i>'; }
      return '';
    }
    function yaz() {
      kap.innerHTML = (bosGirdi ? '<input type="hidden" name="' + kac(alan) + '[]" value="">' : '') + secili.map(function (k) { return '<input type="hidden" name="' + kac(alan) + '[]" value="' + kac(k) + '">'; }).join('');
      kirli(kok);
      kap.dispatchEvent(new CustomEvent('etiket-secici:degisti', { bubbles: true, detail: { secili: secili.slice() } }));
    }
    function dolu() { return enCok && (secili.length + kilitliSecili.length) >= enCok; }
    function secilmis(k) { return secili.indexOf(k) > -1 || kilitliSecili.indexOf(k) > -1; }
    function ciz() {
      var cipler = kilitliSecili.map(function (k) {
        return '<span class="cip" aria-pressed="true" data-deger="' + kac(k) + '" data-kilitli title="' + kac(kilitli[k] || '') + '"><i class="fa-solid fa-lock" aria-hidden="true"></i> ' + gorsel(kayit[k]) + kac(adlar[k]) + '</span>';
      }).concat(secili.map(function (k) {
        return '<span class="cip" aria-pressed="true" data-deger="' + kac(k) + '">' + gorsel(kayit[k]) + kac(adlar[k]) + '<button type="button" class="ns-sil" data-ns-sil="' + kac(k) + '" aria-label="' + kac(t(':ad kaldır', { ad: adlar[k] })) + '"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></span>';
      }));
      seciliEl.innerHTML = cipler.length ? cipler.join('') : '<span class="ns-bos">' + kac(t('Henüz seçilmedi.')) + '</span>';
      if (duzen === 'acilir') {
        var oneri = (veri.sik || []).filter(function (k) { return !secilmis(k) && adlar[k] != null && !kilitli[k]; });
        sikEl.hidden = !oneri.length || dolu();
        sikEl.innerHTML = '<span class="ns-sik-bas">' + kac(t('Sık seçilenler:')) + '</span>' + oneri.map(function (k) {
          return '<button class="cip" type="button" aria-pressed="false" data-deger="' + kac(k) + '" data-ns-hizli="' + kac(k) + '"><i class="fa-solid fa-plus" aria-hidden="true"></i> ' + gorsel(kayit[k]) + kac(adlar[k]) + '</button>';
        }).join('');
        acB.hidden = false; acB.disabled = dolu();
        acB.innerHTML = dolu() ? '<span class="ns-sinir">' + kac(t('En çok :n seçim', { n: enCok })) + '</span>' : '<i class="fa-solid fa-plus" aria-hidden="true"></i> ' + kac(t('Ekle'));
        if (!acilir.hidden) { listeCiz(); }
      } else {
        izgaraCiz();
      }
    }
    function listeCiz() {
      var q = kucuk(ara.value.trim()), alt = null, n = 0, html = '';
      veri.secenek.forEach(function (s) {
        if (q && kucuk(s.ad).indexOf(q) < 0 && kucuk(s.kod).indexOf(q) < 0) { return; }
        if (s.alt && s.alt !== alt) { alt = s.alt; html += '<li class="ns-alt-bas" role="presentation">' + kac(alt) + '</li>'; }
        var kil = !!kilitli[s.kod], sec = secilmis(s.kod), kapali = kil || (!sec && dolu());
        html += '<li role="presentation"><button type="button" class="ns-secenek" role="option" id="' + kac((liste.id || ('ns-' + ad + '-liste')) + '-' + n) + '" data-ns-sec="' + kac(s.kod) + '" aria-selected="' + sec + '"' + (kapali ? ' aria-disabled="true"' : '') + (kil ? ' title="' + kac(kilitli[s.kod]) + '"' : '') + ' data-i="' + n + '"><i class="fa-solid ' + (kil ? 'fa-lock' : 'fa-check') + ' ns-isaret" aria-hidden="true"></i>' + gorsel(s) + kac(s.ad) + '</button></li>';
        n++;
      });
      liste.innerHTML = html || '<li class="ns-yok" role="presentation">' + kac(t('Eşleşen seçenek yok.')) + '</li>';
      odak = Math.min(odak, n - 1);
      odakIsaretle();
    }

    /* ── sekme / ızgara düzeni ── */
    function kalem(s) {
      var kil = !!kilitli[s.kod], sec = secilmis(s.kod);
      return '<button class="cip suzgec ns-kalem" type="button" aria-pressed="' + sec + '" data-deger="' + kac(s.kod) + '" data-ns-kalem="' + kac(s.kod) + '"' + (kil ? ' aria-disabled="true" title="' + kac(kilitli[s.kod]) + '"' : '') + (!sec && !kil && dolu() ? ' aria-disabled="true"' : '') + '>' + gorsel(s) + '<span>' + kac(s.ad) + '</span><i class="fa-solid fa-check ns-isaret" aria-hidden="true"></i></button>';
    }
    function grubun(kod) { return veri.secenek.filter(function (s) { return (s.grup || '') === kod && s.kod !== veri.tekil; }); }
    function grupBas(g, sayi) {
      var n = sayi.filter(function (s) { return secilmis(s.kod); }).length;
      return '<h4 class="ns-grup-bas">' + (g && /^fa-[a-z0-9-]+$/.test(g.ikon || '') ? '<i class="fa-solid ' + g.ikon + '" aria-hidden="true"></i> ' : '') + kac(g ? g.ad : '') + (n ? ' <span class="ns-grup-sayi">' + kac(t(':n seçili', { n: n })) + '</span>' : '') + '</h4>';
    }
    function izgaraCiz() {
      if (!izgara) { return; }
      var q = sekmeAra ? kucuk(sekmeAra.value.trim()) : '', html = '';
      if (q) {
        var bulunan = 0;
        (sekmeler.length ? sekmeler : [{ kod: '', ad: '' }]).forEach(function (g) {
          var gAdUyar = g.ad && kucuk(g.ad).indexOf(q) > -1;
          var es = veri.secenek.filter(function (s) { return (s.grup || '') === g.kod && (gAdUyar || kucuk(s.ad).indexOf(q) > -1 || kucuk(s.kod).indexOf(q) > -1); });
          if (!es.length) { return; }
          bulunan += es.length;
          html += '<section class="ns-grup">' + (g.ad ? grupBas(g, es) : '') + '<div class="ns-kalemler">' + es.map(kalem).join('') + '</div></section>';
        });
        if (sekmeBar) { sekmeBar.hidden = true; }
        if (ipucu) { ipucu.innerHTML = bulunan ? '<b>' + bulunan + '</b> ' + kac(t('sonuç')) : kac(t('Aramana uyan seçenek yok.')); }
      } else if (duzen === 'sekme') {
        if (sekmeBar) {
          sekmeBar.hidden = false;
          sekmeBar.innerHTML = sekmeler.map(function (g) {
            var es = grubun(g.kod), n = es.filter(function (s) { return secilmis(s.kod); }).length, on = g.kod === aktif;
            return '<button class="ns-sekme' + (on ? ' aktif' : '') + '" type="button" role="tab" aria-selected="' + on + '" data-ns-sekme="' + kac(g.kod) + '">' + (/^fa-[a-z0-9-]+$/.test(g.ikon || '') ? '<i class="fa-solid ' + g.ikon + '" aria-hidden="true"></i> ' : '') + kac(g.ad) + ' <span class="ns-sekme-sayi">' + (n ? n + '/' : '') + es.length + '</span></button>';
          }).join('');
        }
        var es = grubun(aktif), hepsi = es.length && es.every(function (s) { return secilmis(s.kod) || kilitli[s.kod]; });
        html = (es.length && es.length <= 8 && !enCok ? '<div class="ns-grup-arac"><button class="ns-tumu" type="button" data-ns-tumu><i class="fa-solid ' + (hepsi ? 'fa-xmark' : 'fa-check-double') + '" aria-hidden="true"></i> ' + kac(hepsi ? t('Seçimi kaldır') : t('Tümünü seç')) + '</button></div>' : '') + '<div class="ns-kalemler" role="tabpanel">' + es.map(kalem).join('') + '</div>';
        if (ipucu) { ipucu.innerHTML = ipucu.dataset.bos || ''; }
      } else {
        var gs = sekmeler.length ? sekmeler : [{ kod: '', ad: '' }];
        html = gs.map(function (g) { var es = grubun(g.kod); return es.length ? '<section class="ns-grup">' + (gs.length > 1 ? grupBas(g, es) : '') + '<div class="ns-kalemler">' + es.map(kalem).join('') + '</div></section>' : ''; }).join('');
      }
      if (veri.tekil && kayit[veri.tekil] && !q) {
        html += '<div class="ns-tekil"><span class="ns-tekil-veya">' + kac(t('ya da')) + '</span>' + kalem(kayit[veri.tekil]) + '<span class="ns-tekil-not">' + kac(t('Tek başına seçilir; öbür seçimleri kaldırır.')) + '</span></div>';
      }
      izgara.innerHTML = html;
    }

    function degistir(k) {
      if (kilitli[k]) { tost(kilitli[k], 'bilgi'); return; }
      var i = secili.indexOf(k);
      if (i > -1) { secili.splice(i, 1); } else {
        if (veri.tekil && k === veri.tekil) { secili = []; } else if (veri.tekil) { secili = secili.filter(function (x) { return x !== veri.tekil; }); }
        if (dolu()) { tost(t('Bu grupta en çok :n seçim yapılabilir.', { n: enCok }), 'hata'); return; }
        secili.push(k);
      }
      yaz(); ciz();
    }
    /* B-974: açılırda klavyeyle işaretlenen seçenek `aria-activedescendant` ile duyurulur (odak arama kutusunda kalır). */
    function odakIsaretle() {
      var bs = $$('.ns-secenek', liste), hedef = null;
      bs.forEach(function (b) { var on = +b.dataset.i === odak; b.classList.toggle('odak', on); if (on) { hedef = b; } });
      if (hedef && hedef.id) { ara.setAttribute('aria-activedescendant', hedef.id); } else { ara.removeAttribute('aria-activedescendant'); }
    }
    /* B-974: x ile kaldırınca yeniden çizim düğmeyi siler, odak BODY'ye düşerdi: sıradaki çipin x'i, yoksa öncekinin,
       yoksa Ekle düğmesi / arama kutusu / ilk seçenek. Izgarada tıklanan seçenek yeniden çizilince aynı seçeneğe döner. */
    function odakSil(i) {
      var x = $$('[data-ns-sil]', seciliEl), h = x[i] || x[i - 1] || x[x.length - 1];
      if (!h) { h = [acB, sekmeAra, $('[data-ns-kalem]', kok)].filter(function (e) { return e && !e.hidden && !e.disabled && e.offsetParent !== null; })[0]; }
      if (h) { h.focus({ preventScroll: true }); }
    }
    function odakKalem(k) { var h = izgara && $$('[data-ns-kalem]', izgara).filter(function (e) { return e.dataset.nsKalem === k; })[0]; if (h) { h.focus({ preventScroll: true }); } }
    function ac() { acilir.hidden = false; acB.setAttribute('aria-expanded', 'true'); ara.setAttribute('aria-expanded', 'true'); ara.value = ''; odak = -1; listeCiz(); ara.focus({ preventScroll: true }); }
    function kapat(odakGeri) { if (!acilir || acilir.hidden) { return; } acilir.hidden = true; acB.setAttribute('aria-expanded', 'false'); ara.setAttribute('aria-expanded', 'false'); ara.removeAttribute('aria-activedescendant'); if (odakGeri) { acB.focus({ preventScroll: true }); } }

    kok.addEventListener('click', function (e) {
      var b;
      if ((b = e.target.closest('[data-ns-sil]'))) { e.preventDefault(); var si = secili.indexOf(b.dataset.nsSil); degistir(b.dataset.nsSil); odakSil(si); return; }
      if ((b = e.target.closest('[data-ns-secili] .cip[data-deger]:not([data-kilitli])'))) { e.preventDefault(); var ci = secili.indexOf(b.dataset.deger); degistir(b.dataset.deger); odakSil(ci); return; }
      if ((b = e.target.closest('[data-ns-hizli]'))) { e.preventDefault(); degistir(b.dataset.nsHizli); var sk = $('[data-ns-hizli]', sikEl); (sk && !sikEl.hidden ? sk : acB).focus({ preventScroll: true }); return; }
      if ((b = e.target.closest('[data-ns-kalem]'))) { e.preventDefault(); degistir(b.dataset.nsKalem); odakKalem(b.dataset.nsKalem); return; }
      if ((b = e.target.closest('[data-ns-sekme]'))) { e.preventDefault(); aktif = b.dataset.nsSekme; izgaraCiz(); var y = $('[data-ns-sekme="' + aktif + '"]', kok); if (y) { y.focus({ preventScroll: true }); } return; }
      if (e.target.closest('[data-ns-tumu]')) {
        e.preventDefault();
        var es = grubun(aktif).map(function (s) { return s.kod; }).filter(function (k) { return !kilitli[k]; });
        var hepsi = es.every(function (k) { return secilmis(k); });
        secili = hepsi ? secili.filter(function (k) { return es.indexOf(k) < 0; }) : secili.concat(es.filter(function (k) { return secili.indexOf(k) < 0; }));
        if (veri.tekil && !hepsi) { secili = secili.filter(function (x) { return x !== veri.tekil; }); }
        yaz(); ciz(); var tm = $('[data-ns-tumu]', kok); if (tm) { tm.focus({ preventScroll: true }); } return;
      }
      if ((b = e.target.closest('[data-ns-sec]'))) { e.preventDefault(); if (b.getAttribute('aria-disabled') !== 'true') { degistir(b.dataset.nsSec); ara.focus({ preventScroll: true }); } return; }
      if (e.target.closest('[data-ns-ac]')) { e.preventDefault(); if (acilir.hidden) { ac(); } else { kapat(false); } }
    });
    if (ara) { ara.addEventListener('input', function () { odak = -1; listeCiz(); }); }
    if (sekmeAra) {
      sekmeAra.addEventListener('input', izgaraCiz);
      sekmeAra.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sekmeAra.value) { e.preventDefault(); e.stopPropagation(); sekmeAra.value = ''; izgaraCiz(); } });
    }
    if (sekmeBar) {
      sekmeBar.addEventListener('keydown', function (e) {
        if (['ArrowRight', 'ArrowLeft', 'Home', 'End'].indexOf(e.key) < 0) { return; }
        e.preventDefault();
        var i = sekmeler.findIndex(function (g) { return g.kod === aktif; }), n = sekmeler.length;
        i = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + n) % n;
        aktif = sekmeler[i].kod; izgaraCiz(); var y = $('[data-ns-sekme="' + aktif + '"]', kok); if (y) { y.focus({ preventScroll: true }); }
      });
    }
    kok.addEventListener('keydown', function (e) {
      if (!acilir || acilir.hidden) { return; }
      var bs = $$('.ns-secenek', liste);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); kapat(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); odak = Math.max(0, Math.min(bs.length - 1, odak + (e.key === 'ArrowDown' ? 1 : -1)));
        odakIsaretle();
        if (bs[odak]) { bs[odak].scrollIntoView({ block: 'nearest' }); }
        return;
      }
      if (e.key === 'Enter' && e.target === ara) { e.preventDefault(); var b = bs[odak > -1 ? odak : 0]; if (b && b.getAttribute('aria-disabled') !== 'true') { degistir(b.dataset.nsSec); } }
    });
    document.addEventListener('click', function (e) { if (!kok.contains(e.target)) { kapat(false); } });
    kap.addEventListener('etiket-secici:yenile', function () { oku(); ciz(); });
    ciz();
  }

  function hepsi(kapsam) { $$('.ns[data-ns]', kapsam).forEach(kur); }
  window.EtiketSecici = { kur: kur, hepsi: hepsi };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', function () { hepsi(); }); } else { hepsi(); }
}());
