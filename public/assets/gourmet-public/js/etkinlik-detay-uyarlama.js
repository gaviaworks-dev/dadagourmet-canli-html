/* ══════════════════════════════════════════════════════════════════════
   etkinlik-detay-uyarlama.js — YEREL KATMAN (donörde yok)

   `gourmet-etkinlik-detay.js` vendor'dır (canlı ve prototip
   `etkinlik-detay.js` ile bayt bayt aynı) — DEĞİŞTİRİLMEZ. Bu dosya ondan
   SONRA (`defer`, aynı sırada) yüklenir. Üç iş yapar:

   1) "KATILACAĞIM" GERÇEK OLUR. Vendor `[data-attend-toggle]`ı bilerek
      görsel-yalnız bırakıyor (satır 31: "arkasında uç yok"). Lead kararı
      (8.8): düğme çalışacak, donör metni değişmeyecek. Vendor'ın dinleyicisi
      düğmenin KENDİSİNDE ve önce koşar (sınıfı çevirir); buradaki belge
      düzeyi dinleyici kabarcıkta SONRA koşar, `data-katilim-url`e POST atar
      ve sınıfı SUNUCUNUN yanıtına (`{active}`) oturtur. Başarısızlıkta
      vendor'ın çevirdiği hâl geri alınır — ekran sunucudan farklı durum
      göstermez. Misafirde hiçbir şey yapmaz: `data-lg-gate` giriş kapısını
      açar (site.js).
      Yanıt sözleşmesi vendor Kaydet'in aynısı (satır 147-173): `{ok, data}`
      ikilisi, `res.ok` false iken `data.message` uyarı.

   2) "DİĞER ETKİNLİKLER" KARTLARINDA ÇİFT İSTEK ÖNLENİR. Kart kalbini iki
      dinleyici birden yakalıyor: site.js'in düğme dinleyicisi (POST/DELETE
      `/etkinlik/{id}/kaydet`, aç/kapa) ve vendor'ın belge dinleyicisi
      (formun `action`ına POST — yalnız EKLER). Kaldırma sırasında ikisi
      yarışır ve kayıt geri yazılabilir. site.js düğmede, vendor belgede
      dinlediği için şeritte yayılımı kesmek yalnız vendor'ın kopyasını
      susturur; aksiyon barının Kaydet'i (şeridin DIŞINDA, kendi aç/kapa
      ucuna bağlı) etkilenmez.

   3) AKSİYON BARI MEKÂN DETAYIYLA AYNI ARALIKTA GÖRÜNÜR (B-105, canlı sim
      21 Kas). Vendor kuralı (satır 10-22) belge yüksekliğini
      `document.body.scrollHeight`ten okuyor; Gourmet kabuğunda body ile
      documentElement ayrışıyor (ölçüldü 1440: 2122 / 2681), "sona 220px
      kala çekil" erken tetikleniyor ve bar yalnız scrollY 600–1050'de
      görünüyordu. Mekân detayının kuralı (`mekan-detay.js` M6 + M8: iki
      ölçünün büyüğü, başlık bandı viewport'un üst %35'ine girince görünür)
      burada yeniden uygulanır; dinleyici vendor'dan SONRA kaydolduğu için
      her kaydırmada son sözü o söyler. Ölçüldü 1440: 600–1050 → 300–1600
      (mekân detayı 500–1650); 390: 500–4050 → 150–4050.
   ══════════════════════════════════════════════════════════════════════ */
(function () {
  function csrf() {
    var m = document.querySelector('meta[name="csrf-token"]');
    return m ? m.getAttribute('content') : '';
  }

  function durum(btn, aktif) {
    btn.classList.toggle('saved', aktif);
    btn.setAttribute('aria-pressed', aktif ? 'true' : 'false');
    var i = btn.querySelector('i');
    if (i) { i.classList.toggle('fa-solid', aktif); i.classList.toggle('fa-regular', !aktif); }
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-attend-toggle][data-katilim-url]');
    if (!btn || !document.body.classList.contains('is-auth') || btn.disabled) return;
    var beklenen = btn.classList.contains('saved');
    btn.disabled = true;
    fetch(btn.getAttribute('data-katilim-url'), {
      method: 'POST',
      headers: { 'X-CSRF-TOKEN': csrf(), Accept: 'application/json' },
    })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (data) { return { ok: res.ok, durum: res.status, data: data }; });
      })
      .then(function (sonuc) {
        if (!sonuc.ok || !sonuc.data) {
          durum(btn, !beklenen);
          window.alert((window.dadaHataIletisi || function (d, g, y) { return y; })(sonuc.durum, sonuc.data, 'İşlem tamamlanamadı. Sayfayı yenileyip tekrar dene.'));   // B-805
          return;
        }
        durum(btn, !!sonuc.data.active);
      })
      .catch(function () { durum(btn, !beklenen); })
      .finally(function () { btn.disabled = false; });
  });

  var serit = document.querySelector('.evd-others');
  if (serit) {
    serit.addEventListener('click', function (e) {
      if (e.target.closest('[data-save-toggle]')) e.stopPropagation();
    });
  }
})();

(function () {
  var bar = document.getElementById('evdActbar');
  var head = document.getElementById('evdHead');
  if (!bar || !head) return;
  function gorunurluk() {
    var gecti = head.getBoundingClientRect().bottom < window.innerHeight * 0.35;
    var belgeYuksekligi = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    var sonaYakin = (window.innerHeight + window.scrollY) >= belgeYuksekligi - 220;
    bar.classList.toggle('show', gecti && !sonaYakin);
  }
  gorunurluk();
  window.addEventListener('scroll', gorunurluk, { passive: true });
})();
