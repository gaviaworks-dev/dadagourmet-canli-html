/**
 * A1 · SÜRÜCÜ — donörün maket kilidini gerçek uca bağlar.
 *
 * 🔴 NEDEN VAR: `public/kanon/admin-kit.js` kendi başlığında yazıyor —
 * "Betik FORM GÖNDERMEZ. Maket kilidi: hiçbir eylem sunucuya gitmez,
 * 'kaydedildi' bir görsel geri bildirimdir." Kanon DEĞİŞTİRİLMEZ, bu yüzden
 * çözüm kitin dinleyicisine SIRA GELMEDEN yayılımı kesmektir: bu dosyanın
 * dinleyicileri YAKALAMA EVRESİNDE (`capture: true`) koşar ve ele aldığı
 * tıklamayı `stopPropagation()` ile kite hiç ulaştırmaz.
 *
 * 🔴 KİT KENDİ İÇİNDE DE YUTUYOR — ölçüldü ve kalıcı: kitin `[data-islem]`
 * dinleyicisi `e.preventDefault()` çağırıyor ve `duzenle` dalı hedefsiz
 * satırda SESSİZCE dönüyor (kanon satır 596-600, kendi şerhinde "markup'ta
 * kapatılır" diyor). Yani kabarcık evresinde beklemek, tıklamanın hiç
 * gelmemesi demekti.
 *
 * Ne YAPMAZ: yüzey üretmez. Sayfada olmayan bir form, modal ya da satır
 * uydurmaz — prototipi yeniden yorumlamak yasak. Yalnız donörün BASILI
 * düğmesini, Blade'in ona verdiği adrese götürür.
 */
(function () {
  'use strict';

  /* Tek kurulum. Ekran betikleri bu dosyayı ÇAĞIRIR; iki ekran betiği aynı
     sayfada olsa (ya da kabuk bir gün ikinci bir yol açsa) dinleyiciler iki
     kez bağlanır ve her tıklama iki form gönderirdi. Bayrak DOM'a değil
     `window`a yazılıyor: kaydedilmiş bir DOM kopyası "zaten kuruldum"
     sandırmasın (kayıt: "Render DOM'unda 'bağlandı' bayrağı"). */
  if (window.__A1_ORTAK_KURULDU) return;
  window.__A1_ORTAK_KURULDU = true;

  /* Kitin toast'ı varsa o kullanılır (görsel dil kanonun); yoksa sessiz.
     Tür çağıranın işi (basarili · hata · uyari · bilgi). Verilmezse nötr
     `bilgi` basılır: kitin varsayılanı `basarili`, ve türsüz çağrı hatayı da
     başarı gibi gösteriyordu (yeşil yalnız gerçek başarıda). */
  function bildir(metin, tur) {
    if (typeof window.DM_TOAST === 'function') return window.DM_TOAST(metin, tur || 'bilgi');
    var kap = document.querySelector('[data-a1-bildirim]');
    if (kap) { kap.textContent = metin; kap.hidden = false; }
  }

  /* "Test et" sonucunun türü ucun YAPISAL alanından okunur, metinden değil:
     yönlendirme `sonuc` (saglam · zincir · dongu) basar, çeviri denetimi
     `kaynak`/`eksik`/`fazla` dizilerini. Yapıdan çıkmayan durum nötr kalır:
     değişkensiz anahtarda "çeviri yok" ile "eşleşiyor" aynı yanıtı verir. */
  function testTuru(v) {
    if (v.sonuc) return { saglam: 'basarili', zincir: 'uyari', dongu: 'hata' }[v.sonuc] || 'bilgi';
    if (Array.isArray(v.eksik) && Array.isArray(v.fazla)) {
      if (v.eksik.length || v.fazla.length) return 'uyari';
      if (Array.isArray(v.kaynak) && v.kaynak.length) return 'basarili';
    }
    return 'bilgi';
  }

  function jeton() {
    var m = document.querySelector('meta[name="csrf-token"]');
    if (m) return m.getAttribute('content');
    var k = document.querySelector('meta[name="dada-kimlik"]');
    try { return JSON.parse(k.getAttribute('content')).csrf; } catch (e) { return ''; }
  }

  /**
   * Gerçek form gönderimi. `fetch` yerine FORM: yönlendirmeyi, 422'yi ve
   * oturum tazelemesini tarayıcının kendisi yürütür — böylece "yenilemede
   * duruyor" basamağı ayrı bir kod yoluna muhtaç olmaz.
   */
  function gonder(adres, yontem, alanlar) {
    var f = document.createElement('form');
    f.method = 'POST';
    f.action = adres;
    f.style.display = 'none';
    function ekle(ad, deger) {
      var i = document.createElement('input');
      i.type = 'hidden'; i.name = ad; i.value = deger;
      f.appendChild(i);
    }
    ekle('_token', jeton());
    if (yontem && yontem !== 'POST') ekle('_method', yontem);
    Object.keys(alanlar || {}).forEach(function (k) {
      var v = alanlar[k];
      if (Array.isArray(v)) v.forEach(function (x) { ekle(k, x); });
      else ekle(k, v);
    });
    document.body.appendChild(f);
    f.submit();
  }

  /**
   * Kitin onay modalı varsa o sorar (yıkıcı eylemin görsel dili kanonun);
   * yoksa tarayıcının kendi onayı — sormadan silen bir sürücü yazmıyoruz.
   *
   * 🔴 KANONUN İMZASI DÖRT PARAMETRE — ölçüldü, üç parametreyle çağırmak
   * eylemi SESSİZCE ÖLDÜRÜYORDU. `admin-kit.js` satır 436:
   *     onaySor(baslik, metin, dugmeMetni, cb)
   * Üç argümanla çağrılınca geri çağrı `dugmeMetni`nin yerine düşüyor, `cb`
   * `undefined` kalıyor ve `onayKapat` çağıracak bir şey bulamıyor: modal
   * açılıyor, "Evet" tıklanıyor, kapanıyor ve HİÇBİR ŞEY olmuyor. Üstelik
   * onay düğmesinin metni fonksiyonun kaynak koduna dönüyordu.
   * Ölçüm: medyada "çöp kutusuna at" tıklandı → bildirim değişmedi, satır
   * durmaya devam etti.
   */
  function onayla(baslik, metin, evet, dugmeMetni) {
    /* 🔴 Kit geri çağrıyı Vazgeç'te, örtüde ve Escape'te de çağırır (`cb(false)`). Geri çağrı
       doğrudan `evet` olunca Vazgeç de siliyordu (8 Eyl'den beri; lead gerçek tıklamayla ölçtü,
       29 Eyl: taksonomide Vazgeç terimi sildi). Yalnız "evet" yürür. */
    if (typeof window.DM_ONAY === 'function') {
      return window.DM_ONAY(baslik, metin, dugmeMetni || 'Sil', function (tamam) { if (tamam) evet(); });
    }
    if (window.confirm(baslik + '\n\n' + metin)) evet();
  }

  /** `ad=deger&ad2=deger2` biçimindeki sabit alanları çözer. */
  function ekAlanlar(metin) {
    var ek = {};
    (metin || '').split('&').forEach(function (p) {
      if (!p) return;
      var i = p.indexOf('=');
      if (i > 0) ek[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1));
    });
    return ek;
  }

  function secililer() {
    return Array.prototype.slice
      .call(document.querySelectorAll('[data-a1-sec]:checked'))
      .map(function (i) { return i.value; });
  }

  function secimSeridiniTazele() {
    var serit = document.querySelector('[data-a1-toplu]');
    if (!serit) return;
    var n = secililer().length;
    serit.hidden = n === 0;
    var sayi = serit.querySelector('[data-a1-secili-sayi]');
    if (sayi) sayi.textContent = String(n);
  }

  /* Formun İKİ gönder düğmesi var ("Taslak kaydet" · "Yayınla") ve ayrımı
     gizli `eylem` alanı taşır. Kabarcık evresinde beklemek geç olurdu:
     tarayıcı gönderimi tıklamayla birlikte başlatır. */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-a1-eylem]') : null;
    if (!d) return;
    var form = d.form || d.closest('form');
    var alan = form && form.querySelector('[data-a1-eylem-alani]');
    if (alan) alan.value = d.getAttribute('data-a1-eylem');
  }, true);

  document.addEventListener('click', function (e) {
    var el = e.target.closest
      ? e.target.closest('[data-a1-adres], [data-a1-sil], [data-a1-post], [data-a1-test], [data-a1-toplu-islem], [data-a1-indir], [data-a1-gonder], [data-a1-kopyala]')
      : null;
    if (!el) return;

    /* 1 · 2 · 3 · 4 · 5 — gezinme: adres zaten sunucuda hesaplandı. */
    var adres = el.getAttribute('data-a1-adres');
    if (adres) {
      e.preventDefault(); e.stopPropagation();
      window.location.href = adres;
      return;
    }

    /* 7 · dışa aktarım — gerçek indirme, tarayıcının kendi yolu. */
    var indir = el.getAttribute('data-a1-indir');
    if (indir) {
      e.preventDefault(); e.stopPropagation();
      window.location.href = indir;
      return;
    }

    /* adres kopyala — panoya YAZAR. Donörün kiti burada yalnız toast basıyordu:
       "kopyalandı" diyen ama kopyalamayan bir düğme yalan yüzeydir. */
    var kopya = el.getAttribute('data-a1-kopyala');
    if (kopya) {
      e.preventDefault(); e.stopPropagation();
      var tam = kopya.indexOf('http') === 0 ? kopya : (location.origin + kopya);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tam)
          .then(function () { bildir('Adres kopyalandı.', 'basarili'); })
          .catch(function () { bildir('Adres kopyalanamadı: ' + tam, 'hata'); });
      } else { bildir('Adres: ' + tam, 'bilgi'); }
      return;
    }

    /* satır: yıkıcı olmayan POST — onay sormaz (kopyala · yayınla · geri al).
       Yıkıcılık eşiğinin altındaki bir eyleme onay sormak, onayı anlamsızlaştırır. */
    var post = el.getAttribute('data-a1-post');
    if (post) {
      e.preventDefault(); e.stopPropagation();
      gonder(post, el.getAttribute('data-a1-yontem') || 'POST', ekAlanlar(el.getAttribute('data-a1-post-ek')));
      return;
    }

    /* satır: yıkıcı eylem — sil ya da arşivle. Onay metni düğmenin kendi
       `data-a1-onay`ından okunur; yoksa silme varsayılır. */
    var sil = el.getAttribute('data-a1-sil');
    if (sil) {
      e.preventDefault(); e.stopPropagation();
      var metin = el.getAttribute('data-a1-onay') || 'Bu kayıt kaldırılacak. Sürdürmek istiyor musun?';
      onayla(el.getAttribute('data-a1-onay-baslik') || 'Kaydı sil', metin, function () {
        gonder(sil, el.getAttribute('data-a1-yontem') || 'DELETE', {});
      }, el.getAttribute('data-a1-onay-dugme') || el.getAttribute('data-a1-onay-baslik') || 'Sil');
      return;
    }

    /* satır: test et — okuma ucu, sonucu ekranın kendi diliyle bildirir. */
    var test = el.getAttribute('data-a1-test');
    if (test) {
      e.preventDefault(); e.stopPropagation();
      fetch(test, { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
        .then(function (r) { return r.json(); })
        .then(function (v) { bildir(v.mesaj, testTuru(v)); })
        .catch(function () { bildir('Test edilemedi — bağlantı kurulamadı.', 'hata'); });
      return;
    }

    /* 6 · toplu işlem */
    var islem = el.getAttribute('data-a1-toplu-islem');
    if (islem) {
      e.preventDefault(); e.stopPropagation();
      var serit = el.closest('[data-a1-toplu]');
      var idler = secililer();
      if (!serit || idler.length === 0) { bildir('Önce satır seç.', 'uyari'); return; }
      var uc = serit.getAttribute('data-a1-toplu');
      /* Şeridin taşıdığı sabit alanlar (`dil=en` gibi): işlemin hangi kümede
         koştuğu adresten değil şeritten okunur, çünkü form gönderimi adresin
         sorgusunu taşımaz. */
      var ek = ekAlanlar(serit.getAttribute('data-a1-toplu-ek'));
      if (islem === 'sil') {
        onayla('Seçili kayıtları sil', idler.length + ' kayıt kaldırılacak.', function () {
          gonder(uc, 'POST', Object.assign({ islem: 'sil', 'idler[]': idler }, ek));
        }, 'Sil');
        return;
      }
      if (islem === 'test') { bildir('Test yalnız tek satırda koşar.', 'uyari'); return; }
      gonder(uc, 'POST', Object.assign({ islem: islem, 'idler[]': idler }, ek));
      return;
    }

    /* sayfanın kendi formunu gönderen düğme (donörde `type="button"`) */
    var hedefForm = el.getAttribute('data-a1-gonder');
    if (hedefForm) {
      var f = document.getElementById(hedefForm);
      if (f) { e.preventDefault(); e.stopPropagation(); f.requestSubmit ? f.requestSubmit() : f.submit(); }
    }
  }, true);

  /* 1 · ARAMA — donörün arama kutusu bir `<form>` DEĞİL (bazı ekranlarda düz
     `<div class="panel-arama">`). Kabı forma çevirmek markup'ı yeniden yazmak
     olurdu; bunun yerine kutu kendi hedef adresini `data-a1-arama`da taşıyor:
     sunucuda hesaplanmış adres, `q`nun yerinde `__Q__` ile. Enter'a basınca
     sunucuya gidilir — arama SONUÇ KÜMESİNİ değiştirir, ekrandaki 12 satırı
     süzmez. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var g = e.target;
    if (!g || !g.getAttribute || !g.getAttribute('data-a1-arama')) return;
    e.preventDefault(); e.stopPropagation();
    window.location.href = g.getAttribute('data-a1-arama')
      .replace('__Q__', encodeURIComponent(g.value || ''));
  }, true);

  /* Seçim kutuları — kitin kendi "tümünü seç"i DOM'da kalıyor, sayacı burada. */
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (!t || !t.matches) return;
    if (t.matches('[data-a1-tumu]')) {
      document.querySelectorAll('[data-a1-sec]').forEach(function (i) { i.checked = t.checked; });
      secimSeridiniTazele();
      return;
    }
    if (t.matches('[data-a1-sec]')) secimSeridiniTazele();
    /* Yükleme alanı: dosya seçilir seçilmez gönderilir. Donörün alanında bir
       gönder düğmesi YOK ("sürükle ya da seçmek için tıkla") ve eklemek
       markup'ı yeniden yazmak olurdu. */
    if (t.matches('[data-a1-yukle]') && t.files && t.files.length) {
      var yf = t.form || t.closest('form');
      if (yf) { yf.requestSubmit ? yf.requestSubmit() : yf.submit(); }
      return;
    }
    /* 5 · kolon kutusu: işaret değişince adrese gider */
    if (t.matches('[data-kolon-anahtar][data-a1-adres]')) {
      window.location.href = t.getAttribute('data-a1-adres');
    }
  }, true);

  /* Bu dosya `createElement` ile eşzamansız yüklenir ve `DOMContentLoaded`dan SONRA koşar: olaya
     bağlanan tazeleme hiç koşmuyordu. Geri gezinmede tarayıcı formsuz kutuların işaretini DCL'den de
     SONRA geri getirir (ölçüldü: DCL'de 0, load'da 1); şerit `load`da seçimle eşitlenir. */
  if (document.readyState === 'complete') secimSeridiniTazele();
  else window.addEventListener('load', secimSeridiniTazele);
}());
