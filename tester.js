// tester.js — Tester-Anmeldung (test.html, en/test.html), 13.12.2026.
// Ein großer Knopf; die Seite merkt sich den Schritt und geht von selbst weiter, sobald man von Google zurückkommt.
// Nichts verlässt das Gerät: kein Tracking, keine Formulare. Gemerkt wird nur der Schritt (localStorage, nur in diesem Browser).
// Ohne JavaScript stehen alle Schritte als normale Liste mit Links da.
(() => {
  // ── DIE EINE ZEILE ZUM UMSCHALTEN ─────────────────────────────────────────────────────────────────────────
  // 'gruppe' = geschlossener Test mit Google-Gruppe (heute). 'offen' = offener Test (erst nach dem Produktionszugang
  // möglich): dann fällt die Gruppe weg, der erste Knopf führt direkt zur Play-Testseite.
  const MODUS = 'gruppe';
  // Der öffentliche TestFlight-Link fürs iPhone ('https://testflight.apple.com/join/…', aus App Store Connect › TestFlight ›
  // Freunde › Öffentlicher Link). Leer: Auf dem iPhone steht weiter „kommt bald“ (26.12.2026).
  const TESTFLIGHT = 'https://testflight.apple.com/join/GTkkYTzg';
  // ──────────────────────────────────────────────────────────────────────────────────────────────────────────

  const PAKET = 'com.freq.convoi';
  const GRUPPE = 'https://groups.google.com/g/freq-internal-testers';
  const PLAY_TEST = 'https://play.google.com/apps/testing/' + PAKET;
  const PLAY_WEB = 'https://play.google.com/store/apps/details?id=' + PAKET;
  // Android: direkt in die Play-Store-App (Chrome-Intent mit Rückfall auf die Web-Seite, falls keine Play-Store-App da ist)
  const PLAY_APP = 'intent://details?id=' + PAKET + '#Intent;scheme=market;package=com.android.vending;S.browser_fallback_url=' + encodeURIComponent(PLAY_WEB) + ';end';
  const SPEICHER = 'freq-tester-v1';
  const ALT_MS = 7 * 24 * 3600 * 1000;   // nach einer Woche beginnt die Seite wieder vorn
  const SEKUNDEN = 3;                     // Countdown vor dem automatischen Weiterleiten

  const html = document.documentElement;
  const q = new URLSearchParams(location.search);
  // Zum Ausprobieren: ?modus=offen, ?geraet=android|ios|pc, ?basis=<Adresse der Attrappen> (nur lokal, siehe unten)
  const modus = q.get('modus') === 'offen' || q.get('modus') === 'gruppe' ? q.get('modus') : MODUS;
  const schritte = modus === 'offen' ? ['play', 'install'] : ['gruppe', 'play', 'install'];

  const ua = navigator.userAgent || '';
  const istIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const istAndroid = /Android/i.test(ua);
  const geraet = ['android', 'ios', 'pc'].includes(q.get('geraet')) ? q.get('geraet') : istAndroid ? 'android' : istIos ? 'ios' : 'pc';

  // Attrappen-Basis für lokale Tests (nur von 127.0.0.1/localhost aus wirksam, auf freqconvoi.com wirkungslos)
  const lokal = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  const basis = lokal && q.get('basis') ? q.get('basis').replace(/\/$/, '') : '';
  const ziel = (url) => (basis ? basis + '/' + url.replace(/^https?:\/\//, '').replace(/[^a-z0-9]+/gi, '-') + '.html' : url);

  const lies = () => { try { const s = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); return s && Date.now() - s.t < ALT_MS && s.modus === modus ? s : null; } catch (e) { return null; } };
  // Jeder Eintrag ersetzt den vorigen; nur die Wahl „am Computer trotzdem hier weiter“ bleibt stehen
  const schreib = (s) => { try { const alt = lies(); localStorage.setItem(SPEICHER, JSON.stringify(Object.assign({ t: Date.now(), modus, geraet: alt ? alt.geraet : undefined }, s))); } catch (e) { /* privater Modus: dann eben ohne Merken */ } };
  const loesch = () => { try { localStorage.removeItem(SPEICHER); } catch (e) {} };

  const ablauf = document.getElementById('ablauf');
  if (!ablauf) return;
  html.classList.add('js'); html.classList.remove('js-frueh');
  html.dataset.modus = modus;
  // Nur ein echter TestFlight-Link schaltet den iPhone-Teil an; ?iphone=1 zeigt ihn lokal zum Ansehen.
  const testflight = /^https:\/\/testflight\.apple\.com\/join\/[A-Za-z0-9]+$/.test(TESTFLIGHT) ? TESTFLIGHT : lokal && q.get('iphone') === '1' ? 'https://testflight.apple.com/join/BEISPIEL' : '';
  html.dataset.iphone = testflight ? 'da' : 'bald';
  html.dataset.geraet = geraet;

  // Links setzen (Gruppen- und Testlink, Installieren je nach Gerät)
  for (const a of document.querySelectorAll('[data-aktion]')) {
    const art = a.dataset.aktion;
    if (art === 'gruppe') a.href = ziel(GRUPPE);
    if (art === 'play') a.href = ziel(PLAY_TEST);
    if (art === 'install') a.href = basis ? ziel(PLAY_WEB) : geraet === 'android' ? PLAY_APP : PLAY_WEB;
  }

  const stufen = Array.from(ablauf.querySelectorAll('.stufe'));
  const leiste = Array.from(ablauf.querySelectorAll('.leiste li'));
  const auto = ablauf.querySelector('.auto');
  const zahl = auto && auto.querySelector('.zahl');
  let jetzt = schritte[0];
  let uhr = null;

  const zeige = (name, fokus) => {
    if (!schritte.includes(name)) name = schritte[0];
    jetzt = name;
    const i = schritte.indexOf(name);
    for (const s of stufen) s.hidden = s.dataset.stufe !== name;
    for (const li of leiste) {
      const k = schritte.indexOf(li.dataset.fuer);
      li.hidden = k < 0;
      li.classList.toggle('fertig', k >= 0 && k < i);
      li.classList.toggle('aktiv', k === i);
    }
    ablauf.dataset.stufe = name;
    if (fokus) { const h = ablauf.querySelector('.stufe[data-stufe="' + name + '"] h2'); if (h) h.focus({ preventScroll: true }); }
  };

  const stoppe = () => { if (uhr) clearInterval(uhr); uhr = null; if (auto) auto.hidden = true; };
  // Nach der Rückkehr von der Gruppe: kurzer sichtbarer Countdown, dann im selben Tab zur Play-Testseite
  // (ein neuer Tab ginge ohne Tippen nicht – Browser blocken Fenster ohne Geste; derselbe Tab ist erlaubt).
  const weiterZuPlay = () => {
    if (!auto || jetzt !== 'play') return;
    stoppe();
    let n = SEKUNDEN;
    zahl.textContent = n; auto.hidden = false;
    uhr = setInterval(() => {
      n -= 1;
      if (n > 0) { zahl.textContent = n; return; }
      stoppe();
      schreib({ schritt: 'install' });
      location.href = ziel(PLAY_TEST);
    }, 1000);
  };

  // Klicks: Schritt merken, bevor der Browser die Seite verlässt
  let warWeg = false;
  ablauf.addEventListener('click', (e) => {
    const a = e.target.closest('[data-aktion]');
    if (a) {
      const art = a.dataset.aktion;
      if (art === 'gruppe') { stoppe(); schreib({ schritt: 'play', auto: true }); warWeg = false; setTimeout(() => zeige('play'), 400); }
      if (art === 'play') { stoppe(); schreib({ schritt: 'install' }); setTimeout(() => zeige('install'), 400); }
      if (art === 'install') { schreib({ schritt: 'install', fertig: true }); }
      return;
    }
    if (e.target.closest('.stopp')) { stoppe(); schreib({ schritt: 'play' }); return; }
    if (e.target.closest('.vonvorn')) { stoppe(); loesch(); zeige(schritte[0], true); }
  });

  // Zurückgekommen? (neuer Tab geschlossen, App gewechselt, Zurück-Taste aus dem Zwischenspeicher)
  // Der Countdown startet nur, wenn die Seite seit dem Tipp wirklich weg war (verdeckt oder ohne Fokus) und jetzt
  // wieder sichtbar ist – egal, in welcher Reihenfolge der Browser focus/visibilitychange schickt.
  const zurueck = () => {
    if (document.visibilityState !== 'visible') return;
    const s = lies();
    if (!s) return;
    if (s.schritt !== jetzt) zeige(s.schritt, true);
    if (s.auto && s.schritt === 'play' && warWeg) { warWeg = false; schreib({ schritt: 'play' }); weiterZuPlay(); }
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') warWeg = true; else zurueck(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) { warWeg = true; zurueck(); } });
  // Am Computer feuert beim Tab-Wechsel nicht immer visibilitychange (z. B. zweites Fenster): focus nach blur zählt auch
  window.addEventListener('blur', () => { warWeg = true; });
  window.addEventListener('focus', zurueck);

  // iPhone mit TestFlight-Link: zwei Schritte (TestFlight laden → FREQ installieren). Ob TestFlight schon da ist, verrät iOS
  // einer Webseite nicht; darum fragt der erste Schritt und merkt sich, dass man im App Store war. Zurück auf der Seite
  // steht der zweite Schritt da. Öffnen muss man TestFlight mit einem Tipp: ohne ihn bliebe man in Safari hängen.
  const iosAblauf = document.getElementById('ios-ablauf');
  if (iosAblauf && testflight) {
    const IOS_SPEICHER = 'freq-tester-ios-v1';
    const stand = () => { try { const s = JSON.parse(localStorage.getItem(IOS_SPEICHER) || 'null'); return s && Date.now() - s.t < ALT_MS ? s.schritt : 'tf'; } catch (e) { return 'tf'; } };
    const merke = (schritt) => { try { localStorage.setItem(IOS_SPEICHER, JSON.stringify({ t: Date.now(), schritt })); } catch (e) { /* privater Modus */ } };
    const zeigeIos = (name, fokus) => {
      iosAblauf.dataset.stufe = name;
      for (const s of iosAblauf.querySelectorAll('.stufe')) s.hidden = s.dataset.stufe !== name;
      for (const li of iosAblauf.querySelectorAll('.leiste li')) {
        li.classList.toggle('aktiv', li.dataset.fuer === name);
        li.classList.toggle('fertig', name === 'freq' && li.dataset.fuer === 'tf');
      }
      if (fokus) { const h = iosAblauf.querySelector('.stufe[data-stufe="' + name + '"] h2'); if (h) h.focus({ preventScroll: true }); }
    };
    iosAblauf.querySelector('[data-ios="freq"]').href = ziel(testflight);
    iosAblauf.addEventListener('click', (e) => {
      const a = e.target.closest('[data-ios]');
      if (a && a.dataset.ios === 'tf') { merke('freq'); setTimeout(() => zeigeIos('freq'), 600); }
      if (e.target.closest('.habe')) { merke('freq'); zeigeIos('freq', true); }
      if (e.target.closest('.vonvorn')) { merke('tf'); zeigeIos('tf', true); }
    });
    zeigeIos(stand());
  }

  // Gerät: iPhone → ehrlicher Hinweis; Computer → QR-Code, auf Wunsch trotzdem hier weiter
  const ios = document.getElementById('nur-ios');
  const pc = document.getElementById('am-computer');
  const zeigeAblauf = () => { ablauf.hidden = false; if (pc) pc.hidden = true; if (ios) ios.hidden = true; };
  const start = lies();
  if (geraet === 'ios' && !(start && start.geraet === 'trotzdem')) { ablauf.hidden = true; if (ios) ios.hidden = false; }
  else if (geraet === 'pc' && !(start && start.geraet === 'trotzdem')) { ablauf.hidden = true; if (pc) pc.hidden = false; }
  for (const b of document.querySelectorAll('.trotzdem')) {
    b.addEventListener('click', () => { schreib({ schritt: schritte[0], geraet: 'trotzdem' }); zeigeAblauf(); zeige(schritte[0], true); });
  }

  // Erster Aufbau: gemerkter Schritt; kam man per Zurück/neu geladen direkt von der Gruppe, geht es von selbst weiter
  zeige(start ? start.schritt : schritte[0]);
  if (start && start.auto && start.schritt === 'play' && !ablauf.hidden) { schreib({ schritt: 'play' }); weiterZuPlay(); }
})();
