/**
 * ORTAK GÖRSEL ALANI — SÜRÜCÜ (Y02-b, Beyar). Bileşen: `parcalar/yonetim/gorsel-alani.blade.php`.
 *
 * `[data-gorsel-alani]` taşıyan her `.form-gorsel`i sürer; hangi formda durduğuna bakmaz.
 *
 * · Görsele tıklamak (odakta Enter/Space — görsel gerçek bir `<button>`) dosya seçicisini
 *   açar; boş alanın bırakma alanı ve sürükle-bırak aynı yola girer. Girdinin kendi
 *   tıklamasına dokunulmaz: `gastro-ek-d.js` (KÖ-D2) bırakma alanındaki tıklamaları
 *   `preventDefault` ediyordu ve Y02'de girdi o alanın içindeydi — "Görseli değiştir" bu
 *   yüzden hiçbir şey yapmıyordu (Y02-b · c).
 * · Seçilen dosya kanonun kırpma penceresinden geçer (K21 · `DM_KIRPMA_PENCERESI`: public
 *   tarif/püf ile aynı Cropper.js 1.6.2 ve ayarlar) ve alanın `data-oran`ıyla kırpılır;
 *   sonuç alanın KENDİ girdisine yazılır, formun "Kaydet"iyle gider — sunucu gerçek MIME ve
 *   pikselle doğrular. JPEG · PNG · WebP dışını (HEIC, GIF…) tarayıcı kırpamaz; ders
 *   kapağındaki gibi kırpılmadan girer, sunucu doğrulayıp WebP'ye çevirir.
 * · Sağ üstteki çarpı yalnız görsel varsayılandan farklıyken (yüklenmiş ya da yeni seçilmiş)
 *   görünür: önizlemeyi varsayılana döndürür ve alanın gizli bayrağını açar; "Kaydet"le
 *   sunucu yüklenmiş görseli bırakır, public varsayılanı basar.
 * · Bilgi satırı (kırpıldı · iptal · hata) görselin hemen altındadır.
 * · Kitin, `gastro-ek.js`in ve KÖ-D2'nin kendi dinleyicileri bu alana girmez: yakalama
 *   evresinde durdurulur (kalıp ders kapağından, `mutfaga-giris-kapak.js`). KÖ-D2 "bu bir
 *   makettir, sunucuya hiçbir şey gönderilmedi" diyordu — bu bileşende yanlış.
 */
(function () {
  'use strict';
  if (window.__DM_GORSEL_ALANI) return;
  window.__DM_GORSEL_ALANI = true;

  var KIRPILIR = /^image\/(?:jpeg|png|webp)$/i;
  var kabul = new WeakMap();      /* girdi → son kabul edilen dosya */
  var nesneAdresi = new WeakMap(); /* kutu → önizlemenin blob adresi */
  var siralar = new WeakMap();    /* kutu → son seçimin sıra numarası */
  var mesgul = false;             /* kırpma penceresi açık */
  var acikOran = null;            /* açık pencerenin alanının `data-oran`ı (hedef oran yazısı) */
  var acikAsgari = null;          /* açık pencerenin alanının `data-asgari`sı (ör. "1200×240"; reklam kreatifi) */
  var sonKirpma = null;           /* açık pencerenin son seçimi (doğal piksel) ve görselin doğal ölçüsü */

  function durdur(e) { e.preventDefault(); e.stopImmediatePropagation(); }
  function kutusu(el) { return el && el.closest ? el.closest('[data-gorsel-alani]') : null; }
  function girdisi(kutu) { return kutu.querySelector('input[type="file"]'); }
  function bayrak(kutu) {
    var s = kutu.nextElementSibling;
    return s && s.matches('[data-gorsel-geri-alani]') ? s : null;
  }
  function silDugmesi(kutu) { return kutu.querySelector('[data-gorsel-sil]'); }
  function mb(bayt) { return (bayt / 1048576).toFixed(1).replace('.', ','); }

  /* Kırpılan dosya girdiye GERİ YAZILIR: form yine girdinin kendisinden gönderir. */
  function dosyayiYaz(girdi, dosya) {
    try {
      var dt = new DataTransfer();
      if (dosya) dt.items.add(dosya);
      girdi.files = dt.files;
      return true;
    } catch (h) {
      if (!dosya) girdi.value = '';
      return false;
    }
  }
  /* Vazgeçilen ya da reddedilen seçim girdide kalmaz; önceki kabul geri gelir. */
  function geriYaz(kutu) {
    var g = girdisi(kutu);
    if (g) dosyayiYaz(g, kabul.get(g) || null);
  }

  /* Görselin altındaki satır; hata da aynı satırda, kitin hata rengiyle. */
  function bilgiYaz(kutu, metin, hata) {
    var p = kutu.querySelector('[data-gorsel-durum]');
    if (!p) return;
    p.textContent = metin || '';
    p.hidden = !metin;
    p.classList.toggle('hata', !!hata);
    p.setAttribute('role', hata ? 'alert' : 'status');
  }
  /* Sunucunun önceki hatası yeni seçimle ya da varsayılana dönüşle geçersizleşir. */
  function sunucuHatasiniSil(kutu) {
    var alan = kutu.closest('.alan');
    var p = alan && alan.querySelector('.alan-hata');
    if (!p) return;
    p.hidden = true;
    p.classList.remove('goster');
    alan.classList.remove('hatali');
  }

  function onizle(kutu, adres) {
    var img = kutu.querySelector('[data-rol="gorsel-onizleme-resim"]');
    var eski = nesneAdresi.get(kutu);
    if (eski) { URL.revokeObjectURL(eski); nesneAdresi.delete(kutu); }
    if (adres && adres.indexOf('blob:') === 0) nesneAdresi.set(kutu, adres);
    if (img) { if (adres) img.src = adres; else img.removeAttribute('src'); }
    kutu.classList.toggle('dolu', !!adres);
  }

  function kabulEt(kutu, girdi, dosya, kirpildi) {
    var azami = (parseFloat(kutu.getAttribute('data-azami-mb')) || 5) * 1048576;
    if (dosya.size > azami) {
      geriYaz(kutu);
      bilgiYaz(kutu, 'Görsel ' + mb(dosya.size) + ' MB; en çok ' + mb(azami) + ' MB olabilir. ' +
        (kirpildi ? 'Kırpma alanını daraltıp yeniden dene.' : 'Kırparak ya da küçülterek yeniden dene.'), true);
      return;
    }
    if (!dosyayiYaz(girdi, dosya)) {
      geriYaz(kutu);
      bilgiYaz(kutu, 'Tarayıcı görseli forma ekleyemedi. Güncel bir tarayıcıyla yeniden dene.', true);
      return;
    }
    kabul.set(girdi, dosya);
    var b = bayrak(kutu);
    if (b) b.disabled = true;               /* yeni dosya varsayılana dönüşü geçersiz kılar */
    var sil = silDugmesi(kutu);
    if (sil) sil.hidden = false;
    sunucuHatasiniSil(kutu);
    /* Önizleme ÖNCE ekran dışında çözülür: HEIC gibi biçimleri tarayıcı gösteremez ve
       kırık görsel basılmaz — önizleme olduğu gibi kalır. Sıra numarası, ardı ardına iki
       seçimde geç çözülenin sonrakini ezmesini önler. */
    var sira = (siralar.get(kutu) || 0) + 1;
    siralar.set(kutu, sira);
    var adres = URL.createObjectURL(dosya);
    var olcer = new Image();
    olcer.onload = function () {
      if (siralar.get(kutu) !== sira) { URL.revokeObjectURL(adres); return; }
      onizle(kutu, adres);
      bilgiYaz(kutu, (kirpildi ? 'Kırpıldı' : 'Kırpılmadı') + ' · ' + olcer.naturalWidth + '×' +
        olcer.naturalHeight + ' px · ' + Math.round(dosya.size / 1024) + ' KB. Kalıcı olması için Kaydet\'e bas.');
    };
    olcer.onerror = function () {
      URL.revokeObjectURL(adres);
      if (siralar.get(kutu) !== sira) return;
      bilgiYaz(kutu, '“' + dosya.name + '” seçildi; bu biçim tarayıcıda önizlenemiyor. ' +
        'Kaydet\'e basınca sunucu doğrular ve dönüştürür.');
    };
    olcer.src = adres;
  }

  function isle(kutu, girdi, dosya) {
    bilgiYaz(kutu, '');
    if (!/^image\//i.test(dosya.type || '') && !/\.(?:heic|heif|avif)$/i.test(dosya.name || '')) {
      geriYaz(kutu);
      bilgiYaz(kutu, 'Yalnız görsel dosyası seçilebilir.', true);
      return;
    }
    if (!KIRPILIR.test(dosya.type || '')) { kabulEt(kutu, girdi, dosya, false); return; }
    if (typeof window.DM_KIRPMA_PENCERESI !== 'function') {
      geriYaz(kutu);
      bilgiYaz(kutu, 'Kırpma aracı hazır değil. Sayfayı yenileyip yeniden dene.', true);
      return;
    }
    mesgul = true;
    acikOran = kutu.getAttribute('data-oran');
    acikAsgari = kutu.getAttribute('data-asgari');
    sonKirpma = null;
    /* Oran yedeksiz: her alan `data-oran`ı sunucudan açıkça basar. */
    window.DM_KIRPMA_PENCERESI(dosya, kutu.getAttribute('data-oran'), function (yeni, kirpildi) {
      mesgul = false;
      /* B-402: seçim görselin tamamıysa kırpma bir şey kesmedi; kanonun yeniden çizimi (en çok 2000 px, yuvarlama)
         ölçüyü bozmasın diye özgün dosya girer — 2× / 3× ölçülü reklam görseli 2000 px'e inip reddediliyordu. */
      if (kirpildi && tamSecim(sonKirpma)) { yeni = dosya; kirpildi = false; }
      kabulEt(kutu, girdi, yeni, kirpildi);
    }, function () {
      mesgul = false;
      geriYaz(kutu);
      bilgiYaz(kutu, 'Kırpma iptal edildi; görsel değişmedi.');
    });
  }

  /* Çarpı: önizleme varsayılana döner; yüklenmiş görsel varsa bayrak açılır. */
  function sil(kutu) {
    var girdi = girdisi(kutu);
    if (girdi) { kabul.delete(girdi); dosyayiYaz(girdi, null); }
    siralar.set(kutu, (siralar.get(kutu) || 0) + 1);   /* çözülmekte olan önizleme gelmesin */
    var ozel = kutu.getAttribute('data-ozel') === '1';
    var varsayilan = kutu.getAttribute('data-varsayilan');
    var b = bayrak(kutu);
    if (b) b.disabled = !ozel;
    onizle(kutu, varsayilan);
    var d = silDugmesi(kutu);
    if (d) d.hidden = true;
    sunucuHatasiniSil(kutu);
    bilgiYaz(kutu, !ozel ? 'Seçim bırakıldı; görsel değişmedi.'
      : varsayilan ? 'Kaydet\'e basınca varsayılan görsel kullanılır.'
        : 'Kaydet\'e basınca görsel kaldırılır.');
    /* Çarpı gizlendi: odak görselin kendisine geçer, kaybolmaz. */
    var sec = kutu.querySelector('[data-gorsel-sec]');
    if (sec && kutu.classList.contains('dolu')) sec.focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target instanceof Element ? e.target : null;
    var kutu = kutusu(t);
    if (!kutu) return;
    var girdi = girdisi(kutu);
    /* Girdinin kendi tıklaması: seçici açılsın, KÖ-D2 onu durdurmasın. */
    if (t === girdi) { e.stopImmediatePropagation(); return; }
    if (t.closest('[data-gorsel-sil]')) { durdur(e); if (!mesgul) sil(kutu); return; }
    if (t.closest('[data-gorsel-sec], .birak-alani')) { durdur(e); if (!mesgul && girdi) girdi.click(); }
  }, true);

  /* Bırakma alanı `role="button"`: Enter ve Space (görsel zaten gerçek düğme). */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var t = e.target instanceof Element ? e.target : null;
    var kutu = t && t.matches('.birak-alani') ? kutusu(t) : null;
    if (!kutu) return;
    durdur(e);
    var girdi = girdisi(kutu);
    if (!mesgul && girdi) girdi.click();
  }, true);

  document.addEventListener('change', function (e) {
    var girdi = e.target;
    if (!(girdi instanceof HTMLInputElement) || girdi.type !== 'file') return;
    var kutu = kutusu(girdi);
    if (!kutu) return;
    e.stopImmediatePropagation();
    var dosya = girdi.files && girdi.files[0];
    /* Seçiciden vazgeçmek bazı tarayıcılarda seçimi boşaltır: önceki kabul geri gelir. */
    if (!dosya) { geriYaz(kutu); return; }
    isle(kutu, girdi, dosya);
  }, true);

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(function (tur) {
    document.addEventListener(tur, function (e) {
      var kutu = kutusu(e.target instanceof Element ? e.target : null);
      if (!kutu) return;
      durdur(e);
      var ustunde = tur === 'dragenter' || tur === 'dragover';
      kutu.classList.toggle('surukleniyor', ustunde);
      var birak = kutu.querySelector('.birak-alani');
      if (birak) birak.classList.toggle('birak-uzerinde', ustunde);
      if (tur !== 'drop' || mesgul) return;
      var dosya = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      var girdi = girdisi(kutu);
      if (dosya && girdi) isle(kutu, girdi, dosya);
    }, true);
  });

  /* Kırpma sürerken gönderim yok: yarım seçim sunucuya gitmesin. */
  document.addEventListener('submit', function (e) {
    if (mesgul && e.target instanceof Element && e.target.querySelector('[data-gorsel-alani]')) durdur(e);
  }, true);

  /* Açılış çerçevesi (K1 · Beyar: "kırpma alanı görsele göre çok küçük kalıyor"): oranın
     görsele sığan EN BÜYÜK kutusu, ortada. Yalnız sahnenin (kanonun `.kirpma-govde`si,
     `overflow:hidden`) kenarına TUTAMAC_PAYI'ndan yakın duran kenar o kadar içeri alınır:
     K21 `autoCropArea: 1` kutuyu sahnenin kenarına dayıyor, köşe tutamaçları kesiliyordu.
     Önceki %80 küçültme (28 Eyl) kutuyu yatay görselde görselin %64'üne, 16:9 alana dikey
     görselde %24'üne indiriyordu. Kanon değişmez: Cropper'ın `ready` olayı `img`den
     kabarcıklanır (1.6.2 · `bubbles: true`), `img.cropper` örneğin kendisidir. Yalnız bu
     bileşenin açtığı pencerede. */
  var TUTAMAC_PAYI = 12;
  var tamBoy = new WeakMap();     /* Cropper → açılıştaki tuval: görselin sahneye oranıyla sığdığı en büyük hâli */
  function bileseninKirpicisi(e) {
    return mesgul && e.target instanceof Element && e.target.closest('.kirpma-pencere') ? e.target.cropper : null;
  }
  document.addEventListener('ready', function (e) {
    var cr = bileseninKirpicisi(e);
    if (!cr || typeof cr.getCanvasData !== 'function') return;
    var s = cr.getContainerData(), t = cr.getCanvasData(), oran = cr.options.aspectRatio;
    tamBoy.set(cr, { left: t.left, top: t.top, width: t.width, height: t.height, naturalWidth: t.naturalWidth });
    var sol = Math.max(t.left, TUTAMAC_PAYI), ust = Math.max(t.top, TUTAMAC_PAYI);
    var en = Math.min(t.left + t.width, s.width - TUTAMAC_PAYI) - sol;
    var boy = Math.min(t.top + t.height, s.height - TUTAMAC_PAYI) - ust;
    if (!(en > 0 && boy > 0)) return;
    /* B-402: görsel hedef oranda ise (yarım pikselden az fark) çerçeve görselin TAMAMIdır; görsel tutamaç payı kadar
       içeri alınıp ortalanır. Önceki kutu pay yüzünden görselden dar açılıyordu (1200×240 reklam şeridi 1166×233
       kırpılıyor, sunucu ölçüyü reddediyordu). Önce kutu küçülür: kutu tuvalden büyük kalamaz. */
    var dg = t.naturalWidth, dy = t.naturalHeight;
    if (oran > 0 && Math.abs(dg - dy * oran) < 0.5) {
      var k = Math.min(t.width / dg, (s.width - 2 * TUTAMAC_PAYI) / dg, (s.height - 2 * TUTAMAC_PAYI) / dy);
      var tam = { left: (s.width - dg * k) / 2, top: (s.height - dy * k) / 2, width: dg * k, height: dy * k };
      cr.setCropBoxData(tam);
      cr.setCanvasData(tam);
      tamBoy.set(cr, { left: tam.left, top: tam.top, width: tam.width, height: tam.height, naturalWidth: dg });
      cr.setCropBoxData(tam);
      return;
    }
    var g = en, y = boy;
    if (oran > 0) { if (g / y > oran) g = y * oran; else y = g / oran; }
    cr.setCropBoxData({ left: sol + (en - g) / 2, top: ust + (boy - y) / 2, width: g, height: y });
  });

  /* Hedef oran ve ölçü (G9 · 16 · Beyar, 2 Eki: "hedef oran ve ölçü yazısı görünsün"): kanonun ayağındaki uyarı
     satırı (`.kirpma-not`, düğmelerin solunda) seçim değiştikçe "Hedef oran 3:2 · 1350×900 px" der. Ölçü kırpılacak
     görselin kendisidir: seçimin doğal pikseli, kanonun çıktı sınırıyla (K21 `getCroppedCanvas` en çok 2000 px;
     tuval eni tam sayıya kesilir). Kanonun boyut uyarısı (`.hata`) yazıldıysa ezilmez. `crop` olayı da `img`den
     kabarcıklanır (1.6.2); açılış kutusu yukarıdaki `ready`de kurulurken de gelir. */
  var CIKTI_SINIRI = 2000;
  function olcuYaz(e) {
    var cr = bileseninKirpicisi(e);
    var not = cr && e.target.closest('.kirpma-pencere').querySelector('.kirpma-not');
    if (!not || not.classList.contains('hata')) return;
    var d = cr.getData();
    if (!(d.width > 0 && d.height > 0)) return;
    var g = cr.getImageData();
    /* Görsel alanın asgari ölçüsünden küçükse (B-402, Beyar 19:32: çıktı büyütülmez) kanonun uyarı satırı bunu söyler;
       ölçü sunucunun şartından (`data-asgari`). */
    var asg = /^(\d+)×(\d+)$/.exec(acikAsgari || '');
    if (asg && (g.naturalWidth < +asg[1] || g.naturalHeight < +asg[2])) {
      not.textContent = 'Bu görsel bu alan için küçük — en az ' + asg[1] + '×' + asg[2] + ' px gerekir.';
      not.classList.add('hata');
      return;
    }
    /* Seçim görselin tamamıysa özgün dosya girer (B-402, aşağıda `tamSecim`): çıktı sınırı uygulanmaz. */
    var k = tamSecim({ x: d.x, y: d.y, en: d.width, boy: d.height, donus: d.rotate || 0, dogalEn: g.naturalWidth, dogalBoy: g.naturalHeight })
      ? 1 : Math.min(1, CIKTI_SINIRI / d.width, CIKTI_SINIRI / d.height);
    var px = function (v) { return Math.floor(Math.round(v * k * 1e6) / 1e6); };
    not.textContent = (acikOran && acikOran !== 'serbest' ? 'Hedef oran ' + acikOran : 'Serbest oran') +
      ' · ' + px(d.width) + '×' + px(d.height) + ' px';
  }
  document.addEventListener('ready', olcuYaz);
  document.addEventListener('crop', olcuYaz);

  /* Son seçim (B-402): pencere kapanınca Cropper yok olur; "Kırp ve Kullan"ın seçimi görselin tamamı mı, burada tutulur. */
  function seciminiTut(e) {
    var cr = bileseninKirpicisi(e);
    if (!cr || typeof cr.getImageData !== 'function') return;
    var d = cr.getData(), g = cr.getImageData();
    sonKirpma = { x: d.x, y: d.y, en: d.width, boy: d.height, donus: d.rotate || 0, dogalEn: g.naturalWidth, dogalBoy: g.naturalHeight };
  }
  document.addEventListener('ready', seciminiTut);
  document.addEventListener('crop', seciminiTut);
  function tamSecim(k) {
    return !!k && !k.donus && k.dogalEn > 0 && Math.abs(k.x) < 1 && Math.abs(k.y) < 1 &&
      Math.abs(k.en - k.dogalEn) < 1 && Math.abs(k.boy - k.dogalBoy) < 1;
  }

  /* Görsel sahneyi hep doldurur (K1 · Beyar: "gri boşluk yalnız oran farkından kalan kadar olsun"):
     tekerlek ya da iki parmakla uzaklaştırmak görseli sahneye sığdığı boydan küçültemez. Ölçüldü:
     Cropper'ın `zoomOnWheel`ı görseli kutunun boyuna kadar küçültüyordu (eski %80 kutuyla görsel iki
     boyutta sahnenin %80'i, dört yanda gri — Beyar'ın görüntüsü). Yakınlaştırma serbest; yakından
     geri gelirken sınırı aşan adım görseli tam boyuna, ortaya oturtur. `zoom` olayı iptal edilebilir
     ve `img`den kabarcıklanır (1.6.2). */
  document.addEventListener('zoom', function (e) {
    var cr = bileseninKirpicisi(e);
    var tam = cr && tamBoy.get(cr);
    if (!tam || !e.detail || !(e.detail.ratio < e.detail.oldRatio)) return;
    var sinir = tam.width / tam.naturalWidth;
    if (e.detail.ratio >= sinir - 1e-9) return;
    e.preventDefault();
    if (e.detail.oldRatio > sinir + 1e-9) {
      cr.setCanvasData({ left: tam.left, top: tam.top, width: tam.width, height: tam.height });
    }
  });
}());
