/* Dada Route süzgeç seçicileri (Görev 36, Beyar 16 Kas) — Yakıt "Marka" (#ygYakitMarka) ve Şarj "En az" (#ygSarjKw).
   Kaynak: sitenin kanon açılır listesi, /marka-is-birlikleri künyesindeki "Müsaitlik" seçicisi — `public/reklam/satis-vitrini.js`
   `seciciKur` (Gastro/Diet satış vitrini; o da tarif listesindeki "Sıralama" `.sort-menu` dilinden türedi). O betik sayfanın
   bütün vitrinini kurar, buraya bağlanamaz; aynı DOM, sınıflar, klavye ve ARIA burada.
   DOM: `.vt-dd` > `button.fk-select.vt-dd-btn[aria-haspopup=listbox]` + `.vt-dd-menu[role=listbox]` > `.vt-dd-opt[role=option]`.
   Asıl <select> yerinde kalır ve gizlenir: değer, `change` olayı ve `marka`/`min_kw` sorgusu bugünküyle aynı
   (dada-route.js select'i dinler). Klavye: Enter / Boşluk / ↓ açar, ↑ ↓ Home End gezer, Enter seçer, Esc kapatır;
   dışarı tıklama ve Tab kapatır.
   SAPMALAR (ne · neden · kapatmaya kalkarsan ne bozulur):
   1. Seçenekler her açılışta <select>'ten yeniden kurulur ve seçenek listesi değişince eşitlenir (MutationObserver):
      yakıt markaları rotayla gelir (`yakitMarkalariYaz` seçenekleri değiştirip değeri olaysız yazar). Vitrindeki gibi bir kez
      kurmak, ilk rotanın markalarını sonsuza dek gösterir.
   2. Düğmenin adı `<select>`in aria-label'ı + seçili değer ("Yakıt markası: Opet (12)"): <select> görünür bir <label>
      içinde, `for` yok; vitrin `label[for]` yoksa adı yalnız "Konum: " bırakıyor, seçili değer okunmuyordu.
   3. Liste <label>in içinde: seçenek tıklamasının varsayılanı kesilir. Kesilmezse etiket tıklamayı ilk etiketlenebilir
      torununa (düğme) yollar, seçimden hemen sonra liste yeniden açılır.
   4. "Devamı var" okunun chevron'u `<i class="fa-…">` değil CSS `::before` (.ai/rules/js.md: enjekte edilen düğmeye fa düğümü
      konmaz, içerik denetimi onu "İKON FAZLA" sayar). Görünüm aynı.
   5. Liste düğmenin kaydırma kabının (`#viewRoute`, masaüstü kenar paneli) içinde kalır: alt/üst sınır o kabın kenarları; alt
      çubuk ararken düğmeyi KAPSAYAN sabit kap sayılmaz. Vitrin sayfanın kendisini kaydırıyor, sınırı görünüm alanı; burada
      liste kabın dışına taşıp kırpılıyor, kenar paneli (`position:fixed`) de "alt çubuk" sanılıyordu (ölçüldü 1440: aşağıda
      550 px yer varken yukarı açıldı).
   6. Etkin seçenek yalnız listenin içinde kaydırılır (vitrin `scrollIntoView({block:'nearest'})`): o çağrı panel kabını da
      kaydırıyor, 390'da açılışta düğme 129 px aşağı kayıyordu (ölçüldü: düğme üstü 643 → 772). */
(function () {
    'use strict';
    var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };
    var seciciNo = 0;

    function seciciEsitle(sel) {
        var k = sel && sel._vtSecici; if (!k) return;
        var o = sel.selectedOptions[0], metin = o ? o.textContent.trim() : '';
        k.metin.textContent = metin;
        k.btn.setAttribute('aria-label', (sel.getAttribute('aria-label') || '') + ': ' + metin);
        $$('[role="option"]', k.liste).forEach(function (x) { x.setAttribute('aria-selected', x._vtDeger === sel.value ? 'true' : 'false'); });
    }

    function seciciKur(sel) {
        if (sel._vtSecici) return;
        var no = ++seciciNo, kap = document.createElement('div'), btn = document.createElement('button'), liste = document.createElement('div'), metin = document.createElement('span');
        kap.className = 'vt-dd'; btn.type = 'button'; btn.className = 'fk-select vt-dd-btn'; btn.id = 'ygDd' + no;
        btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'ygDdL' + no);
        metin.className = 'vt-dd-metin'; btn.appendChild(metin);
        liste.className = 'vt-dd-menu'; liste.id = 'ygDdL' + no; liste.setAttribute('role', 'listbox'); liste.tabIndex = -1; liste.hidden = true;
        liste.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
        var devam = document.createElement('div'), ok = document.createElement('span');
        devam.className = 'vt-dd-devam'; devam.setAttribute('aria-hidden', 'true'); ok.className = 'vt-dd-ok'; ok.title = 'Aşağıda devamı var';
        devam.appendChild(ok);
        var kur = function () {
            $$('[role="option"]', liste).forEach(function (x) { x.remove(); });
            Array.prototype.forEach.call(sel.options, function (o) {
                var x = document.createElement('div');
                x._vtDeger = o.value; x.id = 'ygDdO' + no + '-' + o.index; x.setAttribute('role', 'option'); x.className = 'vt-dd-opt';
                x.textContent = o.textContent.trim(); liste.insertBefore(x, devam);
            });
            seciciEsitle(sel);
        };
        liste.appendChild(devam);
        var devamGuncelle = function () { kap.classList.toggle('devam', !liste.hidden && liste.scrollHeight - liste.scrollTop - liste.clientHeight > 4); };
        liste.addEventListener('scroll', devamGuncelle, { passive: true });
        ok.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); liste.scrollBy({ top: Math.max(80, liste.clientHeight - 60), behavior: 'smooth' }); });
        sel.parentNode.insertBefore(kap, sel); kap.appendChild(btn); kap.appendChild(liste); kap.appendChild(sel); sel.hidden = true; sel.tabIndex = -1;
        sel._vtSecici = { kap: kap, btn: btn, liste: liste, metin: metin };
        var secenekler = function () { return $$('[role="option"]', liste); };
        var etkin = -1;
        var etkinle = function (i) {
            var s = secenekler(); if (!s.length) return; etkin = Math.max(0, Math.min(s.length - 1, i));
            s.forEach(function (x, j) { x.classList.toggle('etkin', j === etkin); });
            liste.setAttribute('aria-activedescendant', s[etkin].id);
            var x = s[etkin], xu = x.offsetTop, xa = xu + x.offsetHeight;
            if (xu < liste.scrollTop) { liste.scrollTop = xu; } else if (xa > liste.scrollTop + liste.clientHeight) { liste.scrollTop = xa - liste.clientHeight; }
        };
        var kapat = function (odak) { if (liste.hidden) return; liste.hidden = true; kap.classList.remove('acik', 'yukari', 'devam'); btn.setAttribute('aria-expanded', 'false'); if (odak) btn.focus(); };
        var ac = function () {
            kur(); $$('.vt-dd.acik').forEach(function (d) { if (d !== kap) kapatDis(d); });
            liste.hidden = false; kap.classList.add('acik'); btn.setAttribute('aria-expanded', 'true');
            /* Aşağıda yer yoksa ve yukarıda daha çok varsa yukarı açılır; yükseklik görünüm alanına sığar. Alt sınır görünümün
               altı ya da oradaki sabit çubuk: liste onun arkasında kalmaz (sapma 5: düğmeyi kapsayan sabit kap sayılmaz). */
            var taban = innerHeight, ustSinir = 0;
            for (var k0 = kap.parentElement; k0 && k0 !== document.body; k0 = k0.parentElement) {
                if (/(auto|scroll)/.test(getComputedStyle(k0).overflowY) && k0.scrollHeight > k0.clientHeight) { var kr = k0.getBoundingClientRect(); taban = Math.min(taban, kr.bottom); ustSinir = Math.max(0, kr.top); break; }
            }
            for (var e0 = document.elementFromPoint(Math.min(innerWidth - 2, btn.getBoundingClientRect().left + 8), innerHeight - 2); e0 && e0 !== document.body; e0 = e0.parentElement) {
                if (getComputedStyle(e0).position === 'fixed' && !e0.contains(btn)) { taban = Math.min(taban, e0.getBoundingClientRect().top); break; }
            }
            var r = btn.getBoundingClientRect(), alt = taban - r.bottom - 12, ust = r.top - ustSinir - 12, hedef = Math.min(liste.scrollHeight, 320);
            var yukari = alt < hedef && ust > alt; kap.classList.toggle('yukari', yukari);
            liste.style.setProperty('--vt-dd-azami', Math.max(140, Math.min(320, yukari ? ust : alt)) + 'px');
            etkinle(Math.max(0, secenekler().findIndex(function (x) { return x._vtDeger === sel.value; })));
            devamGuncelle(); liste.focus({ preventScroll: true });
        };
        var sec = function (x) { if (!x) return; if (sel.value !== x._vtDeger) { sel.value = x._vtDeger; sel.dispatchEvent(new Event('change', { bubbles: true })); } seciciEsitle(sel); kapat(true); };
        sel._vtKapat = kapat;
        btn.addEventListener('click', function () { liste.hidden ? ac() : kapat(true); });
        btn.addEventListener('keydown', function (e) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) >= 0) { e.preventDefault(); ac(); } });
        liste.addEventListener('keydown', function (e) {
            var s = secenekler();
            if (e.key === 'ArrowDown') { e.preventDefault(); etkinle(etkin + 1); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); etkinle(etkin - 1); }
            else if (e.key === 'Home') { e.preventDefault(); etkinle(0); }
            else if (e.key === 'End') { e.preventDefault(); etkinle(s.length - 1); }
            else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); sec(s[etkin]); }
            else if (e.key === 'Escape') { e.preventDefault(); kapat(true); }
            else if (e.key === 'Tab') kapat(false);
        });
        liste.addEventListener('click', function (e) { e.preventDefault(); var x = e.target.closest('[role="option"]'); if (x) sec(x); });
        liste.addEventListener('mousemove', function (e) { var x = e.target.closest('[role="option"]'); if (x) etkinle(secenekler().indexOf(x)); });
        new MutationObserver(kur).observe(sel, { childList: true });
        sel.addEventListener('change', function () { seciciEsitle(sel); });
        kur();
    }

    function kapatDis(d) { var s = d.querySelector('select'); if (s && s._vtKapat) s._vtKapat(false); }
    document.addEventListener('pointerdown', function (e) { $$('.vt-dd.acik').forEach(function (d) { if (!d.contains(e.target)) kapatDis(d); }); });
    $$('.yg-sarj-filters select').forEach(seciciKur);
})();
