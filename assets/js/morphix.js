// Morphix Digital: theme, menu, reveal, and the free-audit form (Web3Forms with a fallback)
(function () {
  var root = document.documentElement;
  var tbtn = document.querySelector('[data-theme-toggle]');
  if (tbtn) tbtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('md-theme', next); } catch (e) {}
  });

  var header = document.querySelector('.site-header');
  var menuBtn = document.querySelector('[data-menu-toggle]');
  if (menuBtn) menuBtn.addEventListener('click', function () {
    var open = header.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () { header.classList.remove('nav-open'); });
  });

  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else { els.forEach(function (el) { el.classList.add('in'); }); }

  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();

  // ---- Personalise landing pages from the email link: ?n=John&c=Austin&b=Acme%20Roofing ----
  (function () {
    var q = new URLSearchParams(location.search);
    var n = (q.get('n') || '').trim().slice(0, 40), c = (q.get('c') || '').trim().slice(0, 40), b = (q.get('b') || '').trim().slice(0, 60);
    function setAll(sel, v) { document.querySelectorAll(sel).forEach(function (e) { e.textContent = v; }); }
    function show(sel) { document.querySelectorAll(sel).forEach(function (e) { e.hidden = false; }); }
    if (c) { setAll('[data-city]', c); setAll('[data-city-s]', c); }
    if (n) { setAll('[data-name]', n); show('[data-for]'); show('[data-name-wrap]'); }
    if (n && b) { setAll('[data-biz]', b); show('[data-biz-wrap]'); }
  })();

  // ---- Free audit form ----
  var form = document.getElementById('audit-form');
  if (!form) return;
  var f = function (n) { return form.elements[n]; };
  var qs = new URLSearchParams(location.search);

  // Pre-fill from the link in a cold email (?biz=Roofing&c=Texas&country=United%20States&n=John) and remember the campaign
  var prefill = { n: 'name', biz: 'business_type', city: 'city', c: 'city', country: 'country', b: 'business_name' };
  Object.keys(prefill).forEach(function (k) {
    var v = qs.get(k); var field = f(prefill[k]);
    if (!v || !field) return;
    if (field.tagName === 'SELECT') {
      Array.prototype.forEach.call(field.options, function (o) { if (o.text.toLowerCase() === v.toLowerCase()) field.value = o.value || o.text; });
    } else { field.value = v; }
  });
  var camp = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map(function (k) { return qs.get(k) ? k + '=' + qs.get(k) : ''; }).filter(Boolean).join(' ');
  try { if (camp) sessionStorage.setItem('md_campaign', camp); else camp = sessionStorage.getItem('md_campaign') || ''; } catch (e) {}
  f('campaign').value = camp;
  f('source_page').value = document.referrer ? document.referrer : location.pathname;

  if (!window.fetch) return;
  var btn = form.querySelector('button[type="submit"]');
  var err = form.querySelector('.form-error');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (f('botcheck') && f('botcheck').checked) return;
    var data = new FormData(form);
    var kind = f('business_type').value || 'business';
    data.set('subject', 'Free audit request: ' + kind + ' (' + (f('country').value || '?') + ') - ' + (f('business_name').value || f('name').value));
    data.set('replyto', f('email').value);
    btn.disabled = true; var label = btn.textContent; btn.textContent = 'Sending…'; err.hidden = true;
    fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (res) {
        if (res && res.success) {
          var done = false, go = function () { if (!done) { done = true; location.href = '/thank-you/'; } };
          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({ event: 'generate_lead', form_id: 'free_audit', lead_service: kind, eventCallback: go, eventTimeout: 1500 });
          setTimeout(go, 1600);
          return;
        }
        throw new Error('send failed');
      })
      .catch(function () {
        var body = 'Name: ' + f('name').value + '\nBusiness: ' + f('business_name').value + '\nWebsite: ' + f('website').value +
                   '\nType: ' + kind + '\nCountry: ' + f('country').value + '\nCity: ' + f('city').value + '\n\n' + f('message').value;
        err.querySelector('[data-mailto]').href = 'mailto:hello@morphixdigital.com?subject=' + encodeURIComponent('Free audit request') + '&body=' + encodeURIComponent(body);
        err.hidden = false; btn.disabled = false; btn.textContent = label;
      });
  });
})();
