// seite.js — Unterseiten (Rechtstexte, Support): Inhaltsverzeichnis aus den Überschriften (mit Marke am aktuellen Abschnitt),
// „Das Wichtigste in Kürze“ als Fläche, Knopf zurück zum Inhalt. Ändert kein Wort der Seite; ohne JavaScript bleibt sie, wie sie ist. Kein Tracking, kein Speicher.
(() => {
  const main = document.querySelector('main'); if (!main) return;
  const html = document.documentElement, en = html.lang === 'en';
  const h2 = Array.from(main.querySelectorAll('h2')).filter((h) => h.parentElement === main);   // nur die Abschnitte der Seite selbst (nicht Überschriften in Karten)
  // Anker für jede Überschrift (vorhandene id bleibt: die App und andere Seiten verlinken darauf)
  const belegt = new Set(Array.from(document.querySelectorAll('[id]')).map((e) => e.id));
  for (const h of h2) {
    if (h.id) continue;
    let id = h.textContent.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'abschnitt';
    while (belegt.has(id)) id += '-2';
    belegt.add(id); h.id = id;
  }
  // „Das Wichtigste in Kürze“ / „In short“: die Liste direkt nach der Überschrift wird zur Karte
  for (const h of h2) {
    if (!/Wichtigste in Kürze|short version|^In short|at a glance|Summary$/i.test(h.textContent.trim())) continue;
    const l = h.nextElementSibling;
    if (l && l.tagName === 'UL') { h.classList.add('kurz'); l.classList.add('kurz'); }
  }
  // Inhaltsverzeichnis ab fünf Abschnitten
  let inhalt = null;
  if (h2.length >= 5) {
    inhalt = document.createElement('details'); inhalt.className = 'inhalt'; inhalt.id = 'inhalt';
    inhalt.open = window.matchMedia('(min-width: 900px)').matches;
    const s = document.createElement('summary');
    s.append(en ? 'Contents' : 'Inhalt');
    const n = document.createElement('span'); n.textContent = h2.length + (en ? ' sections' : ' Abschnitte'); s.append(n);
    const ol = document.createElement('ol');
    for (const h of h2) { const li = document.createElement('li'), a = document.createElement('a'); a.href = '#' + h.id; a.textContent = h.textContent.trim(); li.append(a); ol.append(li); }
    inhalt.append(s, ol);
    const nach = main.querySelector('.stand') || main.querySelector('h1');
    if (nach) nach.after(inhalt); else main.prepend(inhalt);
    // Ein Sprung aus dem Verzeichnis klappt es am Handy wieder zu (sonst steht es beim Zurück offen über dem Text)
    ol.addEventListener('click', (e) => { if (e.target.closest('a') && !window.matchMedia('(min-width: 900px)').matches) setTimeout(() => { inhalt.open = false; }, 0); });
  }
  // Knopf „Inhalt“ / „Nach oben“ auf langen Seiten
  const knopf = document.createElement('button'); knopf.type = 'button'; knopf.className = 'nach-oben';
  knopf.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5"/></svg>';
  knopf.append(inhalt ? (en ? 'Contents' : 'Inhalt') : (en ? 'Top' : 'Nach oben'));
  knopf.addEventListener('click', () => { if (inhalt) { inhalt.open = true; inhalt.scrollIntoView({ block: 'start' }); } else window.scrollTo(0, 0); });
  document.body.append(knopf);
  // Zustand aus zwei unsichtbaren Streifen am Seitenanfang (IntersectionObserver statt Scroll-Ereignissen: nichts rechnet beim
  // Scrollen mit). Ein Streifen reicht von oben bis zur Schwelle; ist er aus dem Bild, gilt der Zustand. Bis zum 13.12.2026
  // war es ein 1-px-Punkt AN der Schwelle: ein Sprung aus dem Inhaltsverzeichnis weit nach unten übersprang ihn, ohne dass er
  // je im Bild war – der Knopf „Inhalt“ fehlte dann genau dort, wo man ihn braucht.
  const streifen = (hoehe, klasse) => {
    const m = document.createElement('div'); m.setAttribute('aria-hidden', 'true');
    m.style.cssText = 'position:absolute;left:0;top:0;width:1px;pointer-events:none;height:' + hoehe;
    document.body.append(m);
    new IntersectionObserver(([e]) => html.classList.toggle(klasse, !e.isIntersecting)).observe(m);
  };
  if (window.IntersectionObserver) {
    document.body.style.position = 'relative'; streifen('24px', 'gerollt');
    // Der zweite Streifen nur auf langen Seiten: auf kurzen (Tester, Impressum) zöge er die Seite auf zwei Bildschirme in die
    // Länge – unter dem Fuß ließe sich ins Leere scrollen.
    if (document.documentElement.scrollHeight > window.innerHeight * 2.5) streifen('200vh', 'weit');
  }
  // Inhaltsverzeichnis: der Abschnitt, in dem man gerade liest, ist markiert (am großen Schirm steht es links neben dem Text)
  if (inhalt && window.IntersectionObserver) {
    const links = new Map(Array.from(inhalt.querySelectorAll('a')).map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    let aktuell = null;
    const setze = () => {
      const grenze = window.innerHeight * 0.3;
      let da = h2[0];
      for (const h of h2) { if (h.getBoundingClientRect().top <= grenze) da = h; else break; }
      const a = da && window.scrollY > 40 ? links.get(da.id) : null;
      if (a === aktuell) return;
      if (aktuell) aktuell.removeAttribute('aria-current');
      aktuell = a || null;
      if (aktuell) { aktuell.setAttribute('aria-current', 'true'); if (inhalt.scrollHeight > inhalt.clientHeight && getComputedStyle(inhalt).position === 'sticky') aktuell.scrollIntoView({ block: 'nearest' }); }
    };
    // Kein Scroll-Ereignis: der Beobachter meldet sich nur, wenn eine Überschrift die Lesezone betritt oder verlässt
    const b = new IntersectionObserver(setze, { rootMargin: '0px 0px -70% 0px', threshold: [0, 1] });
    for (const h of h2) b.observe(h);
  }
})();
