/* kaynak: DadaGastro@6700538df4:public/f5/yonetim-raporlar.js ("Dışa aktar" penceresi bölümü) · uyarlama: yalnız pencere sürücüsü; GA'ya bağlı Anlık, Veriyi yenile ve süzgeç şeridi parçaları Gourmet'te yok. Özel tür (bölüm seçimi, `bolum[]`, `data-ozel`, `durum()`) ve özel tarih (`bas`, `bit`) dalları çıkarıldı: Gourmet'in önizlemesi onları basmaz, veri yoksa da dosya verildiği için İndir hep açık. Kabuk bu dosyayı rota adından yükler (`yonetim.raporlar.index`). */
/**
 * RAPORLAR · "Dışa aktar" penceresi (RAPORLAR-DENETIM A2). Düğme `rpDisaPencere`yi açar; birinci adım rapor
 * türü (kitin seçim kapısının görünüşü, kitin sahte üreticisi değil). Tür seçilince önizleme ucu sorulur
 * (`data-onizleme`, şeridin süzgeçleriyle) ve sunucunun HTML'i ikinci adıma konur: bölümler ve satır
 * sayıları, süzgeç özeti, tarih aralığı, biçim. Tarih değişince önizleme yeniden sorulur. "İndir" formun gerçek GET gönderimidir: dosya iner, sayfa yerinde kalır; dosya verilemezse sunucu
 * sekmeye bildirimle döner. Esc, örtüye tık ve Vazgeç kapatır;
 * odak açan düğmeye döner.
 */
(function () {
  'use strict';
  var pencere = document.getElementById('rpDisaPencere');
  if (!pencere || !window.fetch) return;
  var kutu = pencere.querySelector('.onay-kapi');
  var adim1 = pencere.querySelector('[data-rp-disa-adim="1"]');
  var adim2 = pencere.querySelector('[data-rp-disa-adim="2"]');
  var acan = null;
  var rapor = null;

  function ac(dugme) {
    acan = dugme;
    adim2.hidden = true;
    adim2.innerHTML = '';
    adim1.hidden = false;
    kutu.setAttribute('aria-labelledby', 'rpDisaBas');
    pencere.hidden = false;
    var ilk = adim1.querySelector('.secenek:not(:disabled)');
    if (ilk) ilk.focus();
  }
  function kapat() {
    if (pencere.hidden) return;
    pencere.hidden = true;
    if (acan && document.contains(acan)) acan.focus();
  }
  function birinci() {
    adim2.hidden = true;
    adim1.hidden = false;
    kutu.setAttribute('aria-labelledby', 'rpDisaBas');
    var s = rapor && adim1.querySelector('[data-rp-rapor="' + rapor + '"]');
    if (s) s.focus();
  }
  function sorgu(ek) {
    var q = new URLSearchParams(new FormData(document.getElementById('rpDisaSuzgec')));
    Object.keys(ek).forEach(function (ad) {
      q.delete(ad);
      [].concat(ek[ad]).forEach(function (d) { if (d !== '' && d !== null) q.append(ad, d); });
    });
    return q;
  }
  function onizle(ek) {
    adim2.setAttribute('aria-busy', 'true');
    if (adim2.hidden) {
      adim2.innerHTML = '<h2 id="rpDisaBas2">Önizleme hazırlanıyor…</h2><p>Raporun bölümleri ekranın verisinden sayılıyor.</p>';
      adim1.hidden = true;
      adim2.hidden = false;
      kutu.setAttribute('aria-labelledby', 'rpDisaBas2');
    }
    var q = sorgu(Object.assign({ rapor: rapor }, ek || {}));
    return fetch(pencere.getAttribute('data-onizleme') + '?' + q.toString(), { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then(function (y) { return y.ok ? y.json() : Promise.reject(y.status); })
      .then(function (j) {
        adim2.innerHTML = j.html;
        kutu.setAttribute('aria-labelledby', 'rpDisaBas2');
        var bas = adim2.querySelector('#rpDisaBas2');
        if (bas) bas.focus();
      })
      .catch(function (kod) {
        adim2.innerHTML = '<h2 id="rpDisaBas2" tabindex="-1">Önizleme alınamadı</h2><p>Sunucu yanıt vermedi' + (typeof kod === 'number' ? ' (HTTP ' + kod + ')' : '') + '. Yeniden dene ya da Vazgeç.</p>' +
          '<div class="eylem-satiri"><button type="button" class="dugme hayalet" data-rp-disa-geri>Geri</button><button type="button" class="dugme hayalet" data-rp-disa-kapat>Vazgeç</button></div>';
      })
      .then(function () { adim2.removeAttribute('aria-busy'); });
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null;
    if (!t) return;
    var d = t.closest('[data-rp-disa-ac]');
    if (d) { e.preventDefault(); ac(d); return; }
    if (pencere.hidden) return;
    if (t === pencere || t.closest('[data-rp-disa-kapat]')) { kapat(); return; }
    if (t.closest('[data-rp-disa-geri]')) { birinci(); return; }
    var s = t.closest('[data-rp-rapor]');
    if (s && !s.disabled) { rapor = s.getAttribute('data-rp-rapor'); onizle(); }
  });
  pencere.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('[data-rp-disa-aralik]')) onizle({ aralik: t.value });
  });
  pencere.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form.matches('[data-rp-disa-form]')) return;
    // Gerçek GET gönderimi: dosya iner, sayfa yerinde kalır. Pencere kapanır; bildirim dosyanın hazırlandığını söyler.
    if (typeof window.DM_TOAST === 'function') window.DM_TOAST('Dosya hazırlanıyor; indirme birkaç saniye içinde başlar.', 'basarili');
    setTimeout(kapat, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !pencere.hidden) { e.preventDefault(); kapat(); }
  });
})();
