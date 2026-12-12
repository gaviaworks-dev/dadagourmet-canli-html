/**
 * kaynak: DadaGastro@6700538df4:public/f5/yonetim-sss.js · uyarlama: yalnız SIRA bölümü; Gourmet süzgeçleri sunucuda
 *
 * SIRA — tutamaktan sürükle-bırak, kanon kitinin L10 kalıbıyla. Kit L10'u yalnız `satir-ekle` bildiren listeye
 * kendiliğinden bağlar; bu listeler kitin kurulum yüzeyiyle (`DM_TEKRAR_KUR`) bağlanır. Kit sunucuya yazmaz; kalıcı
 * kayıt "Sırayı kaydet" formundadır (DOM sırası).
 *
 * KONU GRUPLARI: "Tüm sorular"da her konu kendi `<tbody data-ss-sira data-konu-id>`unda ve kendi gizli formunda
 * (`ssSiraForm-<id>`). L10 satırı yalnız kendi kabında taşır, yani sıra konu içinde kalır. Sıra ucu bir istekte TEK
 * konu yazar; bu yüzden:
 *   · bir konunun sırası değişince öbür konuların tutamakları kilitlenir, geri alınınca açılır;
 *   · "Sırayı kaydet" sırası değişen konunun formunu gönderir; hiçbir konu değişmediyse düğmenin kendi formu gider ve
 *     sunucu "Değişiklik yoktu" der.
 */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    if (typeof window.DM_TEKRAR_KUR !== 'function') return;
    var konuSira = document.querySelector('[data-ss-konu-sira]');
    if (konuSira) window.DM_TEKRAR_KUR(konuSira);

    var gruplar = [].slice.call(document.querySelectorAll('#ssTablo tbody[data-ss-sira]'));
    if (!gruplar.length) return;
    gruplar.forEach(function (g) { window.DM_TEKRAR_KUR(g); });
    var sirasi = function (g) {
      return [].map.call(g.querySelectorAll('tr[data-id]'), function (tr) { return tr.getAttribute('data-id'); }).join(',');
    };
    var ilk = gruplar.map(sirasi);
    var degisen = function () { return gruplar.filter(function (g, i) { return sirasi(g) !== ilk[i]; }); };

    function kilitle() {
      var d = degisen();
      gruplar.forEach(function (g) {
        var kilitli = d.length > 0 && d.indexOf(g) === -1;
        g.querySelectorAll('.tekrar-tutamak').forEach(function (t) { t.disabled = kilitli; });
      });
    }
    /* Kitin işleyicilerinden SONRA ölçülür (sıfır gecikme). */
    ['dragend', 'click', 'keydown'].forEach(function (olay) {
      document.addEventListener(olay, function (e) {
        if (e.target.closest && e.target.closest('#ssTablo .tekrar-tutamak')) setTimeout(kilitle, 0);
      });
    });

    var kaydet = document.querySelector('[data-ss-sira-kaydet]');
    if (kaydet) kaydet.addEventListener('click', function (e) {
      var d = degisen();
      if (!d.length) return;                      /* düğmenin kendi formu: "Değişiklik yoktu" */
      var form = document.getElementById('ssSiraForm-' + d[0].getAttribute('data-konu-id'));
      if (!form) return;
      e.preventDefault();
      if (typeof form.requestSubmit === 'function') form.requestSubmit();
      else form.submit();
    });
  });
})();
