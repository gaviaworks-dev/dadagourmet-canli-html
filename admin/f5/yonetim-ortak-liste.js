/**
 * Ortak yönetim listesi (`parcalar/yonetim/liste/*`) — sunucu adresli denetimler.
 *
 * NEDEN AYRI DOSYA (kopya değil): liste sürücüsü `yonetim-bilgi-liste.js`in KENDİSİDİR ve değişmeden yüklenir
 * (arama Enter'ı, sıra başlığı, sayfa düğmesi, seçili satırların dışa aktarımı, satır önizlemesi, kitin metin süzgecinin
 * geri alınması, bildirim tostu). Onun bilmediği dört şey burada (4: satır önizlemesinin arka planı, aşağıda):
 *   1. Kolon seçimi (`?kolon=`, A5 kalıbı) — kutu basılınca sunucunun ürettiği adrese gidilir.
 *   2. "Daha fazla süzgeç" panelinin çipleri — `bilgi-liste` çipin parametresini açılırın tetiğinden okur, bu panelin
 *      tetiği tek ve parametresizdir (öbekler kendi parametresini taşır).
 *   3. Şeridin "Temizle"si — `bilgi-liste` şeritteki BÜTÜN `data-suzgec` parametrelerini siler, kolon seçiminin gizli
 *      işareti de onlardan biri; sunucunun temiz adresi kolon ve sırayı korur.
 * Çip ve "Tümü" de aynı sözleşmeyle gider: adresi betik HESAPLAMAZ, `data-liste-git` sunucudan gelir
 * (`App\Servisler\Yonetim\Liste\YonetimListesi`; A5 ilkesi — iki ayrı adres hesabı ayrıştığı gün ekranın gösterdiği
 * küme ile düğmenin gittiği küme farklı olur).
 *
 * SIRA: dinleyici `window`un YAKALAMA evresinde — `document`in yakalama evresindeki `bilgi-liste`den ve kitin bütün
 * dinleyicilerinden önce koşar; `stopPropagation` onlara ulaşmayı keser. Kutunun `click`i `preventDefault` ile
 * durdurulur: kutu işaretini değiştirmez, kitin istemci kolon gizlemesi koşmaz, sayfa sunucunun seçimiyle açılır.
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler markup'tan okunur.
 */
(function () {
  'use strict';

  if (window.__ortakListeKuruldu) return;
  window.__ortakListeKuruldu = true;

  window.addEventListener('click', function (e) {
    var d = e.target && e.target.closest ? e.target.closest('[data-liste-git]') : null;
    if (!d || d.disabled) return;
    var liste = d.closest('[data-bilgi-liste]');
    if (!liste) return;
    var adres = d.getAttribute('data-liste-git');
    if (!adres) return;
    e.preventDefault();
    e.stopPropagation();
    window.location.assign(adres);
  }, true);

  /* Satır önizlemesi (`/yonetim/tarifler`in `.tarif-onizleme[data-gorsel]` kalıbı): küçük görsel arka plan olarak.
     `bilgi-liste` yalnız `.bilgi-onizleme`yi kurar; Tarif'in kendi sürücüsü bu sayfalarda yüklü değil. */
  function onizlemeler() {
    document.querySelectorAll('[data-bilgi-liste] .tarif-onizleme[data-gorsel]').forEach(function (el) {
      var yol = el.getAttribute('data-gorsel');
      if (yol) el.style.backgroundImage = 'url(' + JSON.stringify(yol) + ')';
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onizlemeler);
  else onizlemeler();

  /* 5 · "Daha fazla süzgeç" rozeti (D2-C, saha B-YN-13). Kitin tetik sayacı yüzeyde TEK "Tümü" çipi bekler; bu panelde
     her öbeğin kendi "Tümü"sü var ve ikincisi açık süzgeç sayılıyordu (hiçbir süzgeç açık değilken "1"). Sayıyı sunucu
     bilir (`ListeGorunumu::ekAcik`, `data-sunucu-sayi`); kit kurulduktan sonra geri yazılır. Kit (`public/kanon/**`)
     bayt kopyasıdır, orada düzeltilmez (KanonHashKapisiTest). */
  function ekSayaci() {
    document.querySelectorAll('[data-bilgi-liste] .sayi[data-sunucu-sayi]').forEach(function (el) {
      var n = el.getAttribute('data-sunucu-sayi') || '0';
      el.textContent = n === '0' ? '' : n;
      el.setAttribute('data-sayi', n);
    });
  }
  if (document.readyState === 'complete') ekSayaci();
  else window.addEventListener('load', ekSayaci);
})();
