/* eslint-env browser */
// Seite der Ausfahrt-Links (10.12.2026, a/index.html). Die App teilt
//   https://freqconvoi.com/a/#id=<id>&t=<Titel>&z=<Abfahrt s>&m=<Treffpunkt>&k=<Schlüssel>
// (src/services/ausfahrt/ausfahrt.ts ausfahrtWebLink im FREQ-Repo). Diese Datei liest den
// Teil nach dem #, zeigt Titel, Tag, Uhrzeit und Treffpunkt und macht daraus den Knopf
// „In FREQ öffnen" (freq://ausfahrt?id=…&k=…, auf Android als intent:// mit Play als Rückfall).
// K-B7 (13.12.2026): der Play-Knopf trägt die Einladung als Install-Referrer
// (&referrer=id%3D…%26k%3D…): FREQ liest ihn nach der Installation einmal und öffnet
// die Einladung von selbst (src/services/ausfahrt/installEinladung.ts). Das iPhone kennt
// das nicht — dafür steht der Einladungscode (c=, 10 Zeichen) zum Abtippen da.
// Nichts wird gespeichert oder gesendet: der Teil nach # geht nie an einen Server.
// Englisch, wenn der Browser nicht Deutsch spricht. Kein innerHTML: Titel und Treffpunkt
// kommen aus dem Link und landen nur als Text auf der Seite.
(function () {
  'use strict';

  var PAKET = 'com.freq.convoi';
  // Store-Knöpfe: leer = kein Knopf, stattdessen „Benachrichtige mich" (Mail wie auf der Startseite).
  var PLAY = 'https://play.google.com/store/apps/details?id=com.freq.convoi';
  var APP_STORE = '';
  var MELDEN = 'mailto:support@freqconvoi.com?subject=Benachrichtige%20mich%20zum%20Start%20von%20FREQ';

  var ID_RE = /^[-_0-9A-Za-z]{20}$/;
  var KEY_RE = /^[-_0-9A-Za-z]{24}$/;
  /** Wie CODE_RE in der App (src/services/ausfahrt/ausfahrt.ts) und in database.rules.json. */
  var CODE_RE = /^[2-9A-HJKMNP-Z]{10}$/;
  var TITEL_MAX = 60;
  var ORT_MAX = 60;
  /** Wie in der App (SICHTBAR_NACH_ABFAHRT_MS): danach ist sie vorbei. */
  var VORBEI_NACH_MS = 2 * 3600000;

  var TEXTE = {
    de: {
      heute: 'Heute', morgen: 'Morgen', titel: 'Einladung zur Ausfahrt', locale: 'de-AT',
      nachAndroid: 'Nach dem Installieren öffnet FREQ die Einladung von selbst.',
      nachIphone: 'Nach dem Installieren in FREQ „Einladung erhalten? Code eingeben“ antippen.',
    },
    en: {
      heute: 'Today', morgen: 'Tomorrow', titel: 'Ride invitation', locale: 'en-GB',
      nachAndroid: 'After installing, FREQ opens the invitation by itself.',
      nachIphone: 'After installing, tap “Got an invite? Enter code” in FREQ.',
    },
  };

  function text(roh, max) {
    if (typeof roh !== 'string') return '';
    // Steuerzeichen raus, Leerraum zusammen, gekürzt wie in der App.
    // eslint-disable-next-line no-control-regex
    var s = roh.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, max).join('').trim();
  }

  /** Werte aus „a=1&b=2" (nach # oder ?); der erste je Name gilt. */
  function werteAus(roh, werte) {
    String(roh || '').replace(/^[#?]/, '').split('&').forEach(function (teil) {
      var gleich = teil.indexOf('=');
      if (gleich <= 0) return;
      var name = teil.slice(0, gleich);
      if (Object.prototype.hasOwnProperty.call(werte, name)) return;
      var wert;
      try { wert = decodeURIComponent(teil.slice(gleich + 1).replace(/\+/g, '%20')); } catch (e) { wert = ''; }
      werte[name] = wert;
    });
    return werte;
  }

  /** Der Link → { id, key, titel, zeit (ms oder null), ort, code (oder '') } oder null, wenn er unvollständig ist. */
  function lesen(hash, search) {
    var werte = werteAus(search, werteAus(hash, {}));
    var id = werte.id || '';
    var key = werte.k || '';
    if (!ID_RE.test(id) || !KEY_RE.test(key)) return null;
    var z = /^[0-9]{9,11}$/.test(werte.z || '') ? Number(werte.z) * 1000 : null;
    var code = CODE_RE.test(werte.c || '') ? werte.c : '';
    return { id: id, key: key, titel: text(werte.t, TITEL_MAX), zeit: z, ort: text(werte.m, ORT_MAX), code: code };
  }

  /** 'K7QM2XH9PR' → 'K7QM2-XH9PR' (wie in der App). */
  function codeAnzeigen(code) {
    return code ? code.slice(0, 5) + '-' + code.slice(5) : '';
  }

  /** Google Play mit der Einladung als Install-Referrer (nur Kennung und Schlüssel), oder '' ohne Play. */
  function playLink(l) {
    if (!PLAY) return '';
    if (!l) return PLAY;
    return PLAY + '&referrer=' + encodeURIComponent('id=' + l.id + '&k=' + l.key);
  }

  /** Was die App liest (ausfahrtLinkLesen). */
  function appLink(l) {
    return 'freq://ausfahrt?id=' + l.id + '&k=' + l.key;
  }

  /** Android: derselbe Link als intent:// — ohne FREQ öffnet Chrome Google Play statt nichts. */
  function androidLink(l) {
    return 'intent://ausfahrt?id=' + l.id + '&k=' + l.key + '#Intent;scheme=freq;package=' + PAKET +
      (PLAY ? ';S.browser_fallback_url=' + encodeURIComponent(playLink(l)) : '') + ';end';
  }

  function gleicherTag(a, b) {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  /** „Heute · 15:00", „Morgen · 09:30", sonst „Samstag, 13. Dezember · 15:00" — in der Zeit des Lesers. */
  function wann(ms, sprache, jetzt) {
    var t = TEXTE[sprache] || TEXTE.de;
    var d = new Date(ms);
    var heute = new Date(jetzt);
    var morgen = new Date(jetzt);
    morgen.setDate(morgen.getDate() + 1);
    var tag = gleicherTag(d, heute) ? t.heute : gleicherTag(d, morgen) ? t.morgen
      : d.toLocaleDateString(t.locale, { weekday: 'long', day: 'numeric', month: 'long' });
    var zeit = d.toLocaleTimeString(t.locale, { hour: '2-digit', minute: '2-digit' });
    return tag + ' · ' + zeit;
  }

  var api = { lesen: lesen, appLink: appLink, androidLink: androidLink, playLink: playLink, codeAnzeigen: codeAnzeigen, wann: wann, PLAY: PLAY, PAKET: PAKET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  // ── Die Seite ────────────────────────────────────────────────────────────
  var sprache = /^de\b/i.test(navigator.language || 'de') ? 'de' : 'en';
  if (sprache === 'en') {
    document.documentElement.lang = 'en';
    var teile = document.querySelectorAll('[data-en]');
    for (var i = 0; i < teile.length; i++) teile[i].textContent = teile[i].getAttribute('data-en');
    var verweise = document.querySelectorAll('[data-href-en]');
    for (var j = 0; j < verweise.length; j++) verweise[j].setAttribute('href', verweise[j].getAttribute('data-href-en'));
  }
  var $ = function (id) { return document.getElementById(id); };
  var zeigen = function (id, an) { var el = $(id); if (el) el.hidden = !an; };

  var ua = navigator.userAgent || '';
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Store-Knöpfe: Android Google Play, iPhone App Store, am Computer beide; fehlt der passende: Mail.
  var link = lesen(location.hash, location.search);
  var play = PLAY && !ios;
  var appStore = APP_STORE && !android;
  if (play) $('knopf-play').setAttribute('href', playLink(link));
  if (appStore) $('knopf-appstore').setAttribute('href', APP_STORE);
  zeigen('knopf-play', !!play);
  zeigen('knopf-appstore', !!appStore);
  zeigen('knopf-melden', !play && !appStore);
  $('knopf-melden').setAttribute('href', MELDEN);
  // Nach dem Installieren: Android liest die Einladung aus Google Play, das iPhone braucht den Code.
  if (link && (android || ios)) $('ausfahrt-nach-install').textContent = TEXTE[sprache][android ? 'nachAndroid' : 'nachIphone'];

  if (!link) {
    zeigen('knopf-oeffnen', false);
    zeigen('ausfahrt-kaputt', true);
    return;
  }
  var titel = link.titel || TEXTE[sprache].titel;
  $('ausfahrt-titel').textContent = titel;
  // Ohne Titel (kurzer Link aus dem QR) steht „Einladung zur Ausfahrt" schon groß da.
  zeigen('ausfahrt-vorzeile', !!link.titel);
  document.title = titel + ' – FREQ';
  if (link.zeit !== null) {
    $('ausfahrt-wann').textContent = wann(link.zeit, sprache, Date.now());
    zeigen('ausfahrt-wann-zeile', true);
  }
  if (link.ort) {
    $('ausfahrt-ort-wert').textContent = link.ort;
    zeigen('ausfahrt-ort', true);
  }
  zeigen('ausfahrt-fakten', link.zeit !== null || !!link.ort);
  if (link.code) {
    $('ausfahrt-code-wert').textContent = codeAnzeigen(link.code);
    zeigen('ausfahrt-code', true);
  }
  if (link.zeit !== null && link.zeit + VORBEI_NACH_MS < Date.now()) {
    zeigen('knopf-oeffnen', false);
    zeigen('ausfahrt-vorbei', true);
    return;
  }
  if (!android && !ios) {
    // Am Computer gibt es kein FREQ: der Link gehört aufs Handy.
    zeigen('knopf-oeffnen', false);
    zeigen('ausfahrt-handy', true);
    return;
  }
  $('knopf-oeffnen').setAttribute('href', android ? androidLink(link) : appLink(link));
})();
