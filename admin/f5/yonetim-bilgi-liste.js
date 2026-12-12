/**
 * Bilgi modülleri — Mutfak Ansiklopedisi, Mutfak Sözlüğü ve Yemek Modu listelerinin ortak sürücüsü.
 * Tarif listesinin (`yonetim-tarifler.js`) kalıbı; öğeler kimlikle değil `data-bilgi-*`
 * öznitelikleriyle bulunur. Sil üç listede de kalıcıdır; onayı ortak sürücüde
 * (`/f5/yonetim-kalici-silme.js`).
 *
 * Sayfa bu dosyayı `<head>`e ertelenmiş olarak bağlar; yani kitten ÖNCE koşar, kitin
 * genel `DOMContentLoaded` işleri bundan sonra gelir.
 * ⚠ Herkese açık dosya: yönetim ucu yazılmaz, adresler markup'tan okunur.
 *
 * Süzgeç, arama, sıralama ve sayfa SUNUCUDA uygulanır; her denetim adresi değiştirir ve
 * sayfa yeniden yüklenir. Kitin ve `panel.js`in aynı öğelerdeki istemci davranışları
 * (satırları metinde süzme, istemci sıralaması, çip sayacı, "süzgeç temizlendi" tostu)
 * yakalama evresinde durdurulur. Açılırın açılıp kapanması kitte kalır.
 */
(function () {
  'use strict';

  var liste = document.querySelector('[data-bilgi-liste]');
  if (!liste) return;
  var cubuk = liste.querySelector('.suzgec-cubuk');
  function govde() { return liste.querySelector('[data-bilgi-govde]'); }
  function seciliKutular() { var g = govde(); return g ? g.querySelectorAll('input[name="idler[]"]:checked') : []; }

  /* ── Adres ────────────────────────────────────────────────────────────────
     Süzgeç, arama ya da sıra değişince sayfa numarası düşer: 40. sayfada
     süzgeç daraltan biri boş bir sayfaya inmesin. */
  function adres(degis, sayfayiKoru) {
    var u = new URL(window.location.href);
    Object.keys(degis).forEach(function (k) {
      var v = degis[k];
      if (v === null || v === undefined || v === '') u.searchParams.delete(k);
      else u.searchParams.set(k, v);
    });
    if (!sayfayiKoru) u.searchParams.delete('sayfa');

    return u.pathname + u.search;
  }
  function git(degis, sayfayiKoru) { window.location.assign(adres(degis, sayfayiKoru)); }

  /* Şeritteki süzgeç parametreleri (`q` ve `suz[...]`). */
  function parametreler() {
    var degis = {};
    cubuk.querySelectorAll('[data-suzgec]').forEach(function (el) {
      degis[el.getAttribute('data-suzgec')] = null;
    });

    return degis;
  }

  /* Çipin parametresi: açılırın tetiği bildirir. */
  function parametre(el) {
    var yuzey = el.closest('.acilir-yuzey');
    var tetik = yuzey && yuzey.id ? cubuk.querySelector('[aria-controls="' + yuzey.id + '"]') : null;

    return tetik ? tetik.getAttribute('data-suzgec') : null;
  }

  /* ── 1 · Süzgeç çipi ve açılırın "Temizle"si ──────────────────────────────
     Açılırdaki "Temizle" yalnız o süzgeci siler; şeridin sağındaki "Temizle" hepsini. */
  document.addEventListener('click', function (e) {
    if (!cubuk || !e.target.closest) return;
    var yuzey = e.target.closest('.acilir-yuzey');
    if (!yuzey || !cubuk.contains(yuzey)) return;
    var cip = e.target.closest('.cip.suzgec');
    var temizle = e.target.closest('[data-eylem="suzgec-temizle"]');
    if (!cip && !temizle) return;
    e.preventDefault();
    e.stopPropagation();

    var ad = parametre(cip || temizle);
    if (!ad) return;
    var degis = {};
    degis[ad] = cip ? (cip.getAttribute('data-deger') || null) : null;   /* "Tümü" `data-deger` taşımaz */
    git(degis);
  }, true);

  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-eylem="suzgec-temizle"]') : null;
    if (!d || !cubuk || !cubuk.contains(d) || d.closest('.acilir-yuzey')) return;
    e.preventDefault();
    e.stopPropagation();
    git(parametreler());
  }, true);

  /* ── 2 · Arama: Enter bütün listede arar ──────────────────────────────────
     Yazarken satır süzülmez: kitin anlık süzgeci yalnız bu sayfanın satırlarına
     bakar ve listede olan bir kaydı "yok" gösterirdi. */
  var ara = cubuk ? cubuk.querySelector('input[data-suzgec="q"]') : null;
  var aranan = new URL(window.location.href).searchParams.get('q') || '';
  function aramaGonder() {
    var v = (ara.value || '').trim();
    if (v === aranan) return;
    aranan = v;
    git({ q: v || null });
  }
  if (ara) {
    ara.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      aramaGonder();
    });
    /* Kutunun "×" düğmesi aramayı boşaltır. */
    ara.addEventListener('search', function () { if (!ara.value) aramaGonder(); });
    document.addEventListener('input', function (e) {
      if (e.target === ara) e.stopPropagation();
    }, true);
  }

  /* ── 3 · Sıralama: aynı kolona ikinci basış yönü çevirir ─────────────────── */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('th.sirali[data-sira] > button') : null;
    if (!d || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var th = d.parentElement;
    git({ sirala: th.getAttribute('data-sira'), yon: th.getAttribute('aria-sort') === 'ascending' ? 'desc' : 'asc' });
  }, true);

  /* ── 4 · Sayfalama ────────────────────────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('.sayfa-dugme[data-sayfa]') : null;
    if (!d || d.disabled || !liste.contains(d)) return;
    e.preventDefault();
    e.stopPropagation();
    var n = d.getAttribute('data-sayfa');
    git({ sayfa: n === '1' ? null : n }, true);
  }, true);

  /* ── 5 · Seçili satırları dışa aktar ─────────────────────────────────────── */
  document.addEventListener('click', function (e) {
    var d = e.target.closest ? e.target.closest('[data-bilgi-disa-aktar]') : null;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    var u = new URL(d.getAttribute('data-bilgi-disa-aktar'), window.location.origin);
    seciliKutular().forEach(function (k) { u.searchParams.append('idler[]', k.value); });
    window.location.assign(u.pathname + u.search);
  }, true);

  /* ── 6 · Satır önizlemesi: arka plan görseli ─────────────────────────────── */
  liste.querySelectorAll('.bilgi-onizleme[data-gorsel]').forEach(function (el) {
    var yol = el.getAttribute('data-gorsel');
    if (yol) el.style.backgroundImage = 'url(' + JSON.stringify(yol) + ')';
  });

  /* ── 7 · Sunucunun sonucu ─────────────────────────────────────────────────
     Kitin adres okuyucusu süzgeci şeride işler, sonra bir "…süzgeciyle açıldı" notu
     düşürür ve boş durum kutusunu kendi ölçütüyle açıp kapar. Liste sunucuda zaten
     süzüldü; not kalkar, satırlar ve boş durum sunucunun bastığı gibi kalır. */
  /* `gastro-ek-d.js`in çip süzgeci de her açılışta ve her tıklamada satırları metinde süzer:
     bir yüzeyde yalnız ilk "Tümü"yü tanır; seçili çipi (ör. Durum → "Yayında", satırda böyle bir
     metin yok) satır metninde arar, bütün satırları eler ve "Liste yüklenemedi" kutusunu açar
     (tarif listesinde tarayıcıda ölçüldü). O sürücünün kendi kancasıyla (`data-suzgec-disi`)
     yüzeyler dışarıda kalır; bu dosya kitten önce koşar. */
  liste.querySelectorAll('.acilir-yuzey.suzgec').forEach(function (y) { y.setAttribute('data-suzgec-disi', ''); });
  var bosDurumlar = liste.querySelectorAll('.bos-durum[data-durum="bos"], .bos-durum[data-durum="bos-ilk"]');
  var bosIlk = [].map.call(bosDurumlar, function (el) { return el.hidden; });
  function sunucuHali() {
    document.querySelectorAll('.suzgec-adres-notu, .suzgec-bos-satiri').forEach(function (el) { el.remove(); });
    var g = govde();
    if (g) [].forEach.call(g.rows, function (tr) { tr.hidden = false; });
    var tablo = liste.querySelector('table.tablo');
    if (tablo) tablo.hidden = false;
    [].forEach.call(bosDurumlar, function (el, i) { el.hidden = bosIlk[i]; });
  }

  /* ── 8 · Bildirim ─────────────────────────────────────────────────────────
     İşlemin sonucu ya da hatası kanonun tostunda. Kalıcı silmenin bildirimi geri alma taşımaz. Sonucun
     türü `tur`da (değişmeyen sonuç `bilgi`; yoksa `basarili`). */
  function bildir() {
    var m = document.querySelector('meta[name="bilgi-bildirim"]');
    if (!m || typeof window.DM_TOAST !== 'function') return;
    var b;
    try { b = JSON.parse(m.getAttribute('content') || '{}'); } catch (h) { return; }
    if (b.hata) window.DM_TOAST(b.hata, 'hata');
    if (b.basari) window.DM_TOAST(b.basari, b.tur || 'basarili');
  }

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(sunucuHali, 0);
    bildir();
  });
  window.addEventListener('load', sunucuHali);
})();
