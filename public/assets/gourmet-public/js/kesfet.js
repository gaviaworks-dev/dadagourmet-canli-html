// kesfet.js — kesfet-v1.html kaynak-transfer (Dalga 1 / B4).
// Kaynak: reference/gourmet-kesfet/kesfet-v1.html satır 2848-2881, BİREBİR.
// Kabuk JS'i (mentor/to-top/drawer/acct/lg-gate/header at-top) ZATEN
// resources/js/gourmet.js'te (Dalga 0, DONDU) — burada TEKRAR edilmedi.
// Bu iki blok yalnız bu sayfaya özel: hero video lazy-load + [data-bg] lazy
// arkaplan yükleme (below-fold hafiflik). Diğer chrome JS'i (nav dropdown,
// acct menu vb.) kabukta zaten var, page-local dosyada tekrar edilmedi.

/* ===== HERO VIDEO SLOT — SÖKÜLDÜ (Beyar kararı, 2026-08-12) =====
   Burada `.gm-hero-vid` için lazy bir yükleyici vardı. Yuva hiç kullanılmadı:
   `video/gourmet-hero.{webm,mp4}` dosyaları repoya HİÇ eklenmemişti (git
   geçmişi tüm dallarda boş) ve `data-ready="0"` yüzünden bu blok ilk satırda
   dönüyordu — yani tarayıcı o URL'leri hiç istemiyordu, görünen zaten
   poster'dı. Üç genişlikte ölçüldü: `gourmet-hero.*` isteği 0, 4xx/5xx 0.
   Hero artık `.gm-hero-img` div'iyle basılıyor (kesfet.css).
   Ölçüm: tasks/hat-a-hero/_HERO-VIDEO-OLCUMU.md */

/* ===== LAZY BG — [data-bg] görselleri viewport'a yaklaşınca yükle (below-fold; sayfa hafif) ===== */
(function () {
  var els = [].slice.call(document.querySelectorAll('[data-bg]'));
  if (!els.length) return;
  function load(el) { var u = el.getAttribute('data-bg'); if (!u) return; el.style.backgroundImage = "url('" + u + "')"; el.removeAttribute('data-bg'); }
  if (!('IntersectionObserver' in window)) { els.forEach(load); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { load(e.target); io.unobserve(e.target); } });
  }, { rootMargin: '300px 0px' });
  els.forEach(function (el) { io.observe(el); });
})();

/* ===== RAY NAVİGASYONU — RV4 A1/A2/A3/A5 (konsept şeridi / modül kartları /
   yaklaşan etkinlikler / gurme lezzetler önizlemesi) — portal.js catTrack
   prev/next bloğu (satır 102-109) BİREBİR, dört ray için genelleştirildi.
   Ray'ın kendisi native overflow-x:auto olduğu için dokunmatik kaydırma ve
   klavye/focus erişimi (Tab ile focus edilen kart tarayıcı tarafından
   otomatik view'a getirilir) ekstra kod GEREKTİRMEZ — burada yalnız ok
   butonları bağlanır. ===== */
(function () {
  function wireTrackNav(trackId, prevId, nextId, step) {
    var track = document.getElementById(trackId);
    if (!track) return;
    var prev = document.getElementById(prevId);
    var next = document.getElementById(nextId);
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step, behavior: 'smooth' }); });
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step, behavior: 'smooth' }); });
  }
  wireTrackNav('conceptTrack', 'conceptPrev', 'conceptNext', 500);
  wireTrackNav('gmModTrack', 'modPrev', 'modNext', 460);
  // C (2026-08-11) — mekânlar preview rayı; komşularıyla AYNI kanca, adım
  // etkinlik rayıyla aynı (400) çünkü kart genişliği de aynı (.disc-card
  // flex:0 0 min(380px,84vw)). `wireTrackNav` yokluk-güvenli: bölüm veri
  // olmadığında hiç basılmaz, kanca sessizce atlanır.
  wireTrackNav('vnTrack', 'vnPrev', 'vnNext', 400);
  wireTrackNav('evTrack', 'evPrev', 'evNext', 400);
  wireTrackNav('glTrack', 'glPrev', 'glNext', 380);
})();

/* ===== Önerilen rotalar döngüsü (Beyar 22 Kas) =====
   Bilet etkin pilot güzergâhlar arasında ~5 sn'de bir geçişli döner (`data-rota-dongu`, sunucu listesi; ilk rota
   sunucuda basılı). Fare/odak biletin üstündeyken durur; "hareketi azalt" açıksa dönmez, ilk rota kalır. Geçiş
   `.gt-rota-gecis` sınıfıyla (opaklık, `anasayfa-kopru-uyarlama.css`); haritadaki güzergâh ve uçlar da (`data-rota-svg`) değişir. */
(function () {
  var bilet = document.querySelector('.gm-hero-ticket[data-rota-dongu]');
  if (!bilet || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) { return; }
  var rotalar; try { rotalar = JSON.parse(bilet.getAttribute('data-rota-dongu')); } catch (e) { return; }
  if (!rotalar || rotalar.length < 2) { return; }
  var alan = function (k) { return bilet.querySelector('[data-rota-alan="' + k + '"]'); };
  var i = 0, durdu = false;
  var goster = function (r) {
    bilet.classList.add('gt-rota-gecis');
    setTimeout(function () {
      ['ad', 'kalkis', 'varis'].forEach(function (k) { var el = alan(k); if (el) { el.textContent = r[k]; } });
      var ev = bilet.querySelector('[data-rota-alan-html="ev"]'); if (ev && r.ev) { ev.innerHTML = r.ev.metin; }
      var cta = alan('bag'); if (cta && r.bag) { cta.setAttribute('href', r.bag); }
      [].forEach.call(bilet.querySelectorAll('[data-rota-svg]'), function (el) {
        var t = el.getAttribute('data-rota-svg');
        if (t === 'yol' && r.yol) { el.setAttribute('d', r.yol); }
        if (t === 'kalkis') { el.setAttribute('cx', r.x1); el.setAttribute('cy', r.y1); }
        if (t === 'varis') { el.setAttribute('cx', r.x2); el.setAttribute('cy', r.y2); }
        if (t === 'il' && r.il) { el.setAttribute('d', r.il.d); }
        if (t === 'sarj' && window.dgSarjCiz) { window.dgSarjCiz(el, r.ev ? r.ev.oranlar : []); }
        if (t === 'il-kalkis') { el.setAttribute('d', r.kalkisIl ? r.kalkisIl.d : ''); }
        if (t === 'il-ad' && r.il) { el.textContent = r.il.ad; el.setAttribute('x', r.il.etiketX); el.setAttribute('y', r.il.etiketY); el.setAttribute('text-anchor', r.il.etiketHiza || 'middle'); }
      });
      var ilG = bilet.querySelector('.gt-il'); if (ilG) { ilG.hidden = !r.il; }
      bilet.classList.remove('gt-rota-gecis');
    }, 350);
  };
  ['mouseenter', 'focusin'].forEach(function (o) { bilet.addEventListener(o, function () { durdu = true; }); });
  ['mouseleave', 'focusout'].forEach(function (o) { bilet.addEventListener(o, function () { durdu = false; }); });
  setInterval(function () {
    if (durdu || document.hidden) { return; }
    i = (i + 1) % rotalar.length; goster(rotalar[i]);
  }, 5000);
})();

/* Sponsorlu rota kartı (Beyar 22 Kas, varyant A): şarj molası işaretleri rota çizgisinin üstünde, rota boyundaki oranlarına
   (`data-oranlar`, sunucunun şarj planı) yerleşir; döngü her rotada yeniden çizer. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  window.dgSarjCiz = function (g, oranlar) {
    var yol = g.ownerSVGElement && g.ownerSVGElement.querySelector('.gt-yol');
    while (g.firstChild) { g.removeChild(g.firstChild); }
    if (!yol || !oranlar || !oranlar.length) { return; }
    var L = yol.getTotalLength();
    oranlar.forEach(function (o) {
      var p = yol.getPointAtLength(L * o);
      var c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', p.x); c.setAttribute('cy', p.y); c.setAttribute('r', '4.6');
      var s = document.createElementNS(NS, 'path'); s.setAttribute('d', 'M10 0 0 14h7l-2 11L16 9H9l1-9z');
      s.setAttribute('transform', 'translate(' + (p.x - 2.2) + ',' + (p.y - 3.4) + ') scale(.27)');
      g.appendChild(c); g.appendChild(s);
    });
  };
  var ilk = document.querySelector('.gm-hero-ticket.sp [data-rota-svg="sarj"]');
  if (ilk) { try { window.dgSarjCiz(ilk, JSON.parse(ilk.getAttribute('data-oranlar') || '[]')); } catch (e) {} }
})();

