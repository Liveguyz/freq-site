/* eslint-env browser */
// Seite der Freundes-Links (21.12.2026, f/index.html). Die App teilt
//   https://freqconvoi.com/f/#<Code>
// (src/services/social/freundLink.ts im FREQ-Repo). Diese Datei liest den Code nach dem #,
// zeigt ihn zum Abtippen und macht daraus den Knopf „In FREQ öffnen"
// (freq://invite?code=…, auf Android als intent:// mit Google Play als Rückfall).
// Auf Android mit FREQ kommt man gar nicht hierher: der App-Link öffnet die App direkt.
// Nichts wird gespeichert oder gesendet: der Teil nach # geht nie an einen Server.
// Englisch, wenn der Browser nicht Deutsch spricht. Der Code landet nur per textContent auf der Seite.
(function () {
  'use strict';

  var PAKET = 'com.freq.convoi';
  // Store-Knöpfe: leer = kein Knopf, stattdessen „Benachrichtige mich" (wie a/).
  var PLAY = 'https://play.google.com/store/apps/details?id=com.freq.convoi';
  var APP_STORE = '';
  var MELDEN = 'mailto:support@freqconvoi.com?subject=Benachrichtige%20mich%20zum%20Start%20von%20FREQ';

  /** Wie FREUND_CODE_RE in der App: sechs Zeichen ohne I, O, 0, 1. */
  var CODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

  /** '#6eqf2k' → '6EQF2K', sonst ''. */
  function lesen(hash) {
    var roh = String(hash || '').replace(/^#/, '').replace(/\/$/, '').toUpperCase();
    return CODE_RE.test(roh) ? roh : '';
  }

  /** Was die App liest (freundCodeAusLink). */
  function appLink(code) {
    return 'freq://invite?code=' + code;
  }

  /** Android: derselbe Link als intent:// — ohne FREQ öffnet Chrome Google Play statt nichts. */
  function androidLink(code) {
    return 'intent://invite?code=' + code + '#Intent;scheme=freq;package=' + PAKET +
      (PLAY ? ';S.browser_fallback_url=' + encodeURIComponent(PLAY) : '') + ';end';
  }

  var api = { lesen: lesen, appLink: appLink, androidLink: androidLink, PLAY: PLAY, PAKET: PAKET };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  // ── Die Seite ────────────────────────────────────────────────────────────
  var sprache = /^de\b/i.test(navigator.language || 'de') ? 'de' : 'en';
  if (sprache === 'en') {
    document.documentElement.lang = 'en';
    document.title = 'Friend invitation – FREQ';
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

  var play = PLAY && !ios;
  var appStore = APP_STORE && !android;
  if (play) $('knopf-play').setAttribute('href', PLAY);
  if (appStore) $('knopf-appstore').setAttribute('href', APP_STORE);
  zeigen('knopf-play', !!play);
  zeigen('knopf-appstore', !!appStore);
  zeigen('knopf-melden', !play && !appStore);
  $('knopf-melden').setAttribute('href', MELDEN);

  var code = lesen(location.hash);
  if (!code) {
    zeigen('knopf-oeffnen', false);
    zeigen('freund-kaputt', true);
    return;
  }
  $('freund-code-wert').textContent = code;
  zeigen('freund-code', true);
  if (!android && !ios) {
    // Am Computer gibt es kein FREQ: der Link gehört aufs Handy.
    zeigen('knopf-oeffnen', false);
    zeigen('freund-handy', true);
    return;
  }
  $('knopf-oeffnen').setAttribute('href', android ? androidLink(code) : appLink(code));
})();
