/* kaynak: DadaDiet@117fc2607:public/f5/yonetim-reklam-kampanya-form.js · uyarlama: A5 yükleyicisi ve tost yok (Gourmet kayıt dönüşü `parcalar.yonetim.kayit-donusu`), paket satışı ve "Nerede" seçenekleri yok, yanıt fiyatsız (Kapsam A) */
/* Kampanya formu · Rezervasyonlar satırlarının canlı çakışma denetimi. Satır değiştikçe (gecikmeli) `data-rz-uc`a satırın
   alanları gider; yanıt (engel, uyarı, bitiş) satırın `[data-rz=denetim]`ine yazılır. Alan değişince pay ve varsayılan
   kitle o alana göre kurulur. Uç yalnız yazabilene basılır; yoksa sürücü hiçbir şey yapmaz (kayıtta yine denetlenir). */
(function () {
  'use strict';
  document.addEventListener('DOMContentLoaded', function () {
    var form = document.getElementById('rkForm');
    if (!form) return;
    var uc = form.getAttribute('data-rz-uc');
    var pano = document.getElementById('rf-p4');
    if (!uc || !pano) return;
    var alanlar = JSON.parse(pano.getAttribute('data-rz-alanlar') || '{}');
    var jeton = (form.querySelector('input[name=_token]') || {}).value;
    var sayaclar = new WeakMap();

    function satirVerisi(oge) {
      var v = { kitle: [] };
      oge.querySelectorAll('[name]').forEach(function (g) {
        var m = /\]\[([a-z_]+)\](\[\])?$/.exec(g.name);
        if (!m || g.disabled) return;
        if (g.type === 'checkbox') {
          if (m[2]) { if (g.checked) v[m[1]].push(g.value); } else if (g.checked) v[m[1]] = '1';
        } else v[m[1]] = g.value;
      });
      return v;
    }
    function yaz(oge, html) { var d = oge.querySelector('[data-rz=denetim]'); if (d) d.innerHTML = html; }
    function kacis(s) { var e = document.createElement('span'); e.textContent = s; return e.innerHTML; }
    function tarih(iso) { return iso ? iso.split('-').reverse().join('.') : ''; }
    function denetle(oge) {
      var satir = satirVerisi(oge);
      if (!satir.alan_id) { yaz(oge, '<span></span>'); return; }
      fetch(uc, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': jeton },
        body: JSON.stringify({ kampanya_id: form.getAttribute('data-rz-kampanya'), satir: satir }) })
        .then(function (y) { return y.ok ? y.json() : Promise.reject(y.status); })
        .then(function (s) {
          var p = [];
          (s.engeller || []).forEach(function (e) { p.push('<b>Engel:</b> ' + kacis(e.ileti)); });
          (s.uyarilar || []).forEach(function (e) { p.push('<b>Uyarı:</b> ' + kacis(e.ileti)); });
          if (!(s.engeller || []).length) p.push('Çakışma yok' + (s.bitis ? ' · bitiş ' + tarih(s.bitis) : ''));
          yaz(oge, '<span>' + p.join('<br>') + '</span>');
        })
        .catch(function () { yaz(oge, '<span>Çakışma denetimi şu an yapılamadı; kayıtta yine denetlenir.</span>'); });
    }
    function gecikmeli(oge) { clearTimeout(sayaclar.get(oge)); sayaclar.set(oge, setTimeout(function () { denetle(oge); }, 300)); }
    function alanDegisti(oge) {
      var a = alanlar[(oge.querySelector('[data-rz=alan]') || {}).value] || null;
      var pay = oge.querySelector('[data-rz=pay]');
      if (pay) Array.prototype.forEach.call(pay.options, function (o) { o.disabled = !!a && a.satis !== 'payli' && o.value !== '100'; if (o.disabled && o.selected) pay.value = '100'; });
      if (a) oge.querySelectorAll('[data-rz=kitle]').forEach(function (k) { k.checked = a.kitle.indexOf(k.value) !== -1; });
    }
    pano.addEventListener('change', function (e) {
      var oge = e.target.closest('[data-tekrarli-oge]');
      if (!oge) return;
      if (e.target.matches('[data-rz=alan]')) alanDegisti(oge);
      gecikmeli(oge);
    });
    pano.querySelectorAll('[data-tekrarli-oge]').forEach(function (oge) { denetle(oge); });
  });
})();
