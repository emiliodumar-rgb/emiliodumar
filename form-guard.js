// Spam guard for the forms. formGuard() returns false when a submission looks automated.
// Runs in the visitor's browser, so it stops form-filling bots, not direct posts to the form scripts.
(function () {
  var MIN_MS = 4000;      // nobody finishes a multi-step form faster than this
  var MAX_SENDS = 3;      // per page load
  var start = Date.now();
  var human = false;
  var sends = 0;

  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (type) {
    document.addEventListener(type, function (e) { if (e.isTrusted) human = true; }, true);
  });

  // Honeypot: people never see it, bots that fill every field do
  var trap = document.createElement('input');
  trap.type = 'text';
  trap.name = 'fax_extension';
  trap.tabIndex = -1;
  trap.autocomplete = 'off';
  trap.setAttribute('aria-hidden', 'true');
  trap.setAttribute('data-1p-ignore', '');
  trap.setAttribute('data-lpignore', 'true');
  trap.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none';
  document.body.appendChild(trap);

  window.formGuard = function () {
    if (trap.value || !human || Date.now() - start < MIN_MS || sends >= MAX_SENDS) return false;
    sends++;
    return true;
  };

  window.looksLikeEmail = function (s) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  };
})();
