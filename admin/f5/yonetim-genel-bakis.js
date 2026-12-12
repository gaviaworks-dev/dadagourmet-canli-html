/* kaynak: DadaGastro@abce20980b:public/f5/a4-liste.js · uyarlama: yalnız `data-a4-adres` gezinmesi (`data-gb-git`); liste H0 sunucu listesinin sürücüsünde (`/f5/yonetim-sunucu-liste.js`: arama, süzgeç, sıra, sayfa); ekran sürücüsü rota adından (`yonetim.genel-bakis`) */
/**
 * Genel Bakış — tarih aralığı çipleri ve Temizle adresle açılır (`data-gb-git`); tıklama PENCEREDE yakalanır (panel.js sekmeyi yerinde çevirmesin).
 */
(function () {
  'use strict';

  window.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    var git = t.closest('[data-gb-git]');
    if (git && !git.disabled) {
      e.preventDefault();
      e.stopPropagation();
      window.location.assign(git.getAttribute('data-gb-git'));
      return;
    }
  }, true);

  /* Görev 30 B-YON-07 — `?aralik=` bir PANO ayarıdır, liste süzgeci değil. Kit adres parametresini süzgeç sanıp
     "Bu liste aralik: hafta süzgeciyle açıldı — eşleşen kayıt yok" notu düşürüyor ve şeridin sayacına ("Son 7 gün")
     sayfadaki Log tablosunun satır sayısını yazıyordu (0). Sunucunun bastığı hâl okunur, kitin işinden sonra geri
     konur (yonetim-log.js / yonetim-sunucu-liste.js kalıbı). */
  var cubuk = document.querySelector('.suzgec-cubuk[aria-label="Pano süzgeçleri"]');
  if (!cubuk) return;
  var yazili = [].map.call(cubuk.querySelectorAll('.suzgec-sayac b, [data-rol="suzgec-sayisi"], .suzgec-temizle'), function (el) {
    return { el: el, metin: el.textContent, hidden: el.hidden };
  });
  var govde = document.querySelector('[data-log-karti] tbody');
  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    if (govde) [].forEach.call(govde.rows, function (tr) { tr.hidden = false; });
    yazili.forEach(function (k) { k.el.textContent = k.metin; k.el.hidden = k.hidden; });
  }
  document.addEventListener('DOMContentLoaded', function () { setTimeout(sunucuHali, 0); });
  window.addEventListener('load', sunucuHali);
}());
