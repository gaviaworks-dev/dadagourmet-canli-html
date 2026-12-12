// kaynak: DadaGastro@6700538df4:public/f5/yonetim-sayfa-form.js · uyarlama: yalnız şemalı form sürücüsü; `yonetim-sayfa-form.css`in ikizi, ortak sürücü a1-ortak buradan yüklenir
(function () {
  'use strict';
  if (window.__A1_ORTAK_KURULDU || document.querySelector('script[data-a1-ortak]')) return;
  var s = document.createElement('script');
  s.src = '/f5/a1-ortak.js';
  s.setAttribute('data-a1-ortak', '');
  document.head.appendChild(s);
}());

/**
 * REVİZE Y02 · ŞEMALI SAYFA FORMU (önce Hakkımızda) — yalnız `form[data-sayfa-icerik]`.
 *
 * 1 · TEK DİL DURUMU. Kanon kiti (K12) her sekme panosuna AYRI bir dil rayı
 *     kurar ve her rayın kendi dil durumu vardır: kullanıcı bir panoda
 *     İngilizceye geçip ötekine döndüğünde Türkçe görürdü. Bir rayda dil
 *     seçilince öteki rayların aynı sekmesi TIKLANIR — geçişi kitin kendi
 *     yolu yapar (çıkarken kaydet, girerken yükle), burada yalnız yayılır.
 * 2 · KAYDETTEN DÖNÜŞ. Açık sekme (ana ve alt) ve dil gizli alanlara yazılır;
 *     sunucu dönüşte aynı sekmeleri açar, dil burada geri seçilir.
 * 3 · GÖNDERİMDE SON DEĞER. TinyMCE textarea'yı ancak `save` ile günceller;
 *     son tuştan hemen sonra Kaydet'e basılırsa son cümle depoya geçmeden
 *     gidebilirdi. Gönderimde her görünen alanın değeri, panosunun o anki
 *     dilinin deposuna yazılır.
 * 4 · KAYIT BİLDİRİMİ. Sunucunun bildirimi kanonun toast'ıyla basılır.
 *
 * Betik kabukta kitten ÖNCE koşar (başta, `defer`); raylar kitin kurulumuyla
 * doğar, bu yüzden raya dokunan her iş `DOMContentLoaded`ta başlar.
 */
(function () {
  'use strict';
  var form = document.querySelector('form[data-sayfa-icerik]');
  if (!form) return;
  var sekmeAlani = form.querySelector('[data-sayfa-icerik-sekme]');
  var dilAlani = form.querySelector('[data-sayfa-icerik-dil]');
  var yayiliyor = false;

  function raylar() { return [].slice.call(form.querySelectorAll('.dil-sekmeler')); }

  function editor(el) {
    return window.tinymce && window.tinymce.get && el.id ? window.tinymce.get(el.id) : null;
  }

  /* 1 · bir rayda seçilen dil ötekilere yayılır */
  form.addEventListener('click', function (e) {
    var sekme = e.target.closest ? e.target.closest('[data-dil-sekme]') : null;
    if (!sekme || yayiliyor) return;
    var kod = sekme.getAttribute('data-dil-sekme');
    yayiliyor = true;
    try {
      raylar().forEach(function (ray) {
        if (ray.contains(sekme)) return;
        var es = ray.querySelector('[data-dil-sekme="' + kod + '"]');
        if (es && es.getAttribute('aria-selected') !== 'true') es.click();
      });
    } finally {
      yayiliyor = false;
    }
    if (dilAlani) dilAlani.value = kod;
  });

  /* 2 · açık sekme — tıklama da ok tuşları da `aria-selected`i değiştirir.
     Y02-b: iki düzey — üstte İçerik · SEO, İçerik'in içinde bölümler. Sunucuya
     tek değer gider: SEO açıksa `seo`, değilse açık bölümün anahtarı. */
  function sekmeyiYaz() {
    if (!sekmeAlani) return;
    var seo = document.getElementById('hk-sekme-seo');
    var bolum = form.querySelector('#hk-pano-icerik .form-sekmeler [role="tab"][aria-selected="true"]');
    if (seo && seo.getAttribute('aria-selected') === 'true') sekmeAlani.value = 'seo';
    else if (bolum) sekmeAlani.value = bolum.getAttribute('data-sekme') || '';
  }
  form.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.form-sekmeler [role="tab"]')) setTimeout(sekmeyiYaz, 0);
  });
  form.addEventListener('keyup', function (e) {
    if (e.target.closest && e.target.closest('.form-sekmeler')) setTimeout(sekmeyiYaz, 0);
  });

  /* 3 · gönderimde görünen değer panosunun dilinin deposuna */
  form.addEventListener('submit', function () {
    try { if (window.tinymce && window.tinymce.triggerSave) window.tinymce.triggerSave(); } catch (h) { /* editör yok */ }
    [].forEach.call(form.querySelectorAll('[data-dil][data-dil-ad]'), function (el) {
      var grup = el.closest('[data-dil-kuruldu="1"]');
      var kod = grup && grup.getAttribute('data-dil-aktif');
      if (!kod) return;
      var kap = el.closest('.alan') || el.parentNode;
      var depo = kap.querySelector('input[type="hidden"][data-dil-depo="' + kod + '"][data-dil-ad="' + el.getAttribute('data-dil-ad') + '"]');
      var ed = editor(el);
      if (depo) depo.value = ed ? ed.getContent() : el.value;
    });
  }, true);

  document.addEventListener('DOMContentLoaded', function () {
    /* 2 · dönüşte dil geri seçilir — ilk rayın sekmesi tıklanır, 1 ötekilere yayar */
    var dil = form.getAttribute('data-aktif-dil');
    var ilk = raylar()[0];
    var hedef = dil && ilk ? ilk.querySelector('[data-dil-sekme="' + dil + '"]') : null;
    if (hedef && hedef.getAttribute('aria-selected') !== 'true') hedef.click();
    sekmeyiYaz();

    /* 4 · kayıt bildirimi */
    var bildirim = form.getAttribute('data-bildirim');
    if (bildirim && typeof window.DM_TOAST === 'function') window.DM_TOAST(bildirim, 'basarili');
  });
}());

/* Görev 30 C-EDT-08 — YENİ SAYFADA ŞABLON. Bölüm sekmeleri sunucuda seçili şablondan kurulur; yeni sayfada şablon
   değişince form o şablonla yeniden açılır (`?sablon=`). Bir alan doldurulduysa açılmaz: yazılan kaybolmasın,
   eski davranış (önce taslak kaydet) sürer. Düzenleme ekranında `data-sablon-yeni` yok, betik dokunmaz. */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var secim = document.querySelector('#sfSablon[data-sablon-yeni]');
    if (!secim || !secim.form) return;
    var kirli = false;
    secim.form.addEventListener('input', function (e) { if (e.target !== secim) kirli = true; });
    secim.addEventListener('change', function () {
      if (kirli) return;
      window.location.assign(secim.getAttribute('data-sablon-yeni') + '?sablon=' + encodeURIComponent(secim.value));
    });
  });
}());
