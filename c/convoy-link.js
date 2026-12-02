// Landeseite des Convoy-Links (F11, 01.12.2026, c/index.html (freq-site)): liest Raum
// und Schlüssel aus der Adresse und macht daraus den App-Link
// freq://convoy?r=…&k=… (src/services/convoyLink.ts). Nichts wird gespeichert
// oder gesendet. Englisch, wenn der Browser nicht Deutsch spricht.
(function () {
  'use strict';
  var en = !/^de\b/i.test(navigator.language || 'de');
  if (en) {
    document.documentElement.lang = 'en';
    var teile = document.querySelectorAll('[data-en]');
    for (var i = 0; i < teile.length; i++) teile[i].textContent = teile[i].getAttribute('data-en');
    document.title = 'Convoy invitation – FREQ';
  }
  var q = new URLSearchParams(location.search);
  var r = q.get('r') || '';
  var k = q.get('k') || '';
  var knopf = document.getElementById('convoy-oeffnen');
  if (!/^(?:[A-Z2-9]{6}|[A-Z2-9]{16})$/.test(r) || !/^[-_0-9A-Za-z]{24}$/.test(k)) {
    if (knopf) knopf.hidden = true;
    var kaputt = document.getElementById('convoy-kaputt');
    if (kaputt) kaputt.hidden = false;
    return;
  }
  var app = 'freq://convoy?r=' + r + '&k=' + k;
  if (knopf) knopf.setAttribute('href', app);
  // Einmal von selbst versuchen; geht es nicht (keine App), bleibt die Seite.
  setTimeout(function () { location.href = app; }, 300);
})();
