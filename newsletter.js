/* Newsletter sign-up (every <form class="nl-form" data-source="...">) and the button on unsubscribe.html. */
(function () {
  // Web address of the script attached to the subscriber Sheet
  var SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzLcZW2SqLuVSU9IdE0fknp_yXyYNYqVnTxfcIyyvbH51Rg-agQAO6XSkTdr6s3VlrS/exec';

  // Common misspellings, and throwaway inboxes people use to dodge sign-ups
  var TYPOS = {
    'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com',
    'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.com.au': 'gmail.com', 'gmaill.com': 'gmail.com',
    'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com',
    'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com'
  };
  var THROWAWAY = ['mailinator.com', 'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 'temp-mail.org', 'tempmail.com', 'yopmail.com',
    'trashmail.com', 'throwawaymail.com', 'getnada.com', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'mailnesia.com', 'example.com', 'test.com', 'fake.com'];

  // Resolves to a message if the address can't be real, or '' if it looks fine.
  // Looks up whether the part after the @ receives email; only that part is sent, never the address.
  function checkEmail(email) {
    var domain = email.split('@').pop().toLowerCase();
    if (TYPOS.hasOwnProperty(domain)) return Promise.resolve('Did you mean @' + TYPOS[domain] + '?');
    if (THROWAWAY.indexOf(domain) > -1) return Promise.resolve('Please use your real email address.');
    var lookup = fetch('https://dns.google/resolve?type=MX&name=' + encodeURIComponent(domain))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.Status !== 0 && d.Status !== 3) return ''; // lookup trouble, not the visitor's fault
        var receives = d.Status === 0 && (d.Answer || []).some(function (a) { return a.type === 15 && !/^\d+ \.$/.test(a.data); });
        return receives ? '' : 'That email address doesn’t seem to exist. Please check it.';
      })
      .catch(function () { return ''; });
    var giveUp = new Promise(function (done) { setTimeout(function () { done(''); }, 4000); });
    return Promise.race([lookup, giveUp]);
  }

  document.querySelectorAll('.nl-form').forEach(function (form) {
    var input = form.querySelector('input[type="email"]');
    var btn = form.querySelector('button');
    var msg = form.parentNode.querySelector('.nl-msg');
    var label = btn.textContent;
    var thanks = document.querySelector('.nl-thanks'); // full thank-you screen, only on links.html

    if (thanks) thanks.querySelector('.nl-back').addEventListener('click', function () {
      form.reset();
      btn.disabled = false;
      btn.textContent = label;
      document.body.classList.remove('nl-done');
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim())) {
        msg.textContent = 'Please check your email address.';
        input.focus();
        return;
      }
      if (!SCRIPT_URL) { msg.textContent = 'Sign-up isn’t connected yet.'; return; }

      btn.disabled = true;
      btn.textContent = 'Sending…';
      msg.textContent = '';
      var body = new URLSearchParams(new FormData(form));
      body.set('source', form.getAttribute('data-source') || '');

      checkEmail(input.value.trim())
        .then(function (problem) {
          if (problem) {
            btn.disabled = false;
            btn.textContent = label;
            msg.textContent = problem;
            input.focus();
            return null;
          }
          return fetch(SCRIPT_URL, { method: 'POST', body: body }).then(function (r) { return r.json(); });
        })
        .then(function (d) {
          if (!d) return;
          if (!d.ok) throw new Error('not saved');
          if (thanks) {
            document.body.classList.add('nl-done');
            window.scrollTo(0, 0);
            thanks.querySelector('p').focus();
            return;
          }
          form.style.display = 'none';
          msg.textContent = 'Thanks for joining the journey! I’ll be in touch soon.';
        })
        .catch(function () {
          btn.disabled = false;
          btn.textContent = label;
          msg.textContent = 'That didn’t go through. Please try again.';
        });
    });
  });

  // unsubscribe.html#<personal code from the email>
  var un = document.querySelector('.nl-unsub');
  if (un) {
    var msg = document.querySelector('.nl-msg');
    var code = location.hash.slice(1);
    if (!/^[0-9a-f-]{36}$/.test(code)) {
      un.style.display = 'none';
      msg.textContent = 'This link isn’t complete. Please use the button in your newsletter, or email hello@emiliodumar.com.';
    }
    un.addEventListener('click', function () {
      if (!SCRIPT_URL) { msg.textContent = 'Unsubscribe isn’t connected yet.'; return; }
      un.disabled = true;
      msg.textContent = '';
      fetch(SCRIPT_URL, { method: 'POST', body: new URLSearchParams({ action: 'unsubscribe', code: code }) })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d.ok) throw new Error('not saved');
          un.style.display = 'none';
          msg.textContent = 'You’re now unsubscribed, thanks for being part of the journey <3';
        })
        .catch(function () {
          un.disabled = false;
          msg.textContent = 'That didn’t go through. Please try again, or email hello@emiliodumar.com.';
        });
    });
  }
})();
