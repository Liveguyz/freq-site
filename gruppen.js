// "Für Gruppen": a group admin picks what FREQ may show, ticks the four boxes
// and is sent to Telegram to add the FREQ bot to the group. The link carries
// the declaration number, the choice and the page language
// (t.me/<bot>?startgroup=e1-tb-de); the bot reads it as the admin's consent
// (server/events/src/gruppen/index.mjs). Nothing is sent from this page and
// nothing is stored. Texts come from the form's data attributes.
// freq-site: copy of web/assets/gruppen.js in the app repo (feat/auto-design-0112, 0a33cd7c8) – keep both alike.
(function () {
  'use strict';
  var form = document.getElementById('group-form');
  if (!form) return;
  var bot = form.getAttribute('data-bot') || '';
  var VERSION = form.getAttribute('data-version');
  var lang = form.getAttribute('data-lang') === 'en' ? 'en' : 'de';
  var status = document.getElementById('gf-status');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!/^[A-Za-z][A-Za-z0-9_]{3,30}bot$/i.test(bot) || !/^\d{1,3}$/.test(VERSION)) {
      status.textContent = form.getAttribute('data-no-bot');
      return;
    }
    var chosen = form.querySelector('input[name="wahl"]:checked');
    if (!chosen) {
      status.textContent = form.getAttribute('data-need-choice');
      return;
    }
    var boxes = form.querySelectorAll('input.gf-check');
    for (var i = 0; i < boxes.length; i++) {
      if (!boxes[i].checked) {
        status.textContent = form.getAttribute('data-need-all');
        boxes[i].focus();
        return;
      }
    }
    var wahl = chosen.value;
    if (!/^(t|b|tb)$/.test(wahl)) return;
    var payload = 'e' + VERSION + '-' + wahl + '-' + lang;
    status.textContent = form.getAttribute('data-opening');
    window.location.href = 'https://t.me/' + bot + '?startgroup=' + payload;
  });
})();
