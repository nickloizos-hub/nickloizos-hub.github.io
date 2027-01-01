/* Google Analytics 4 with consent. Nothing is requested from Google and no cookie is set before Accept. */
(function () {
  'use strict';
  var HOST = 'nickloizos-hub.github.io';
  if (location.hostname !== HOST) return;            // copies and previews never send data

  var ID = 'G-BF62TQCTPV', KEY = 'analytics_choice', YEAR = 31536000;
  var SITE = 'https://' + HOST + '/';
  var d = document, w = window, started = false, lastUrl = '', memory = null;
  var $ = function (s) { return d.querySelector(s); };

  /* ---------- the visitor's choice ---------- */
  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      if (v && (v.choice === 'yes' || v.choice === 'no') && Date.now() - v.at < YEAR * 1000) return v.choice;
    } catch (_) {}
    return memory;
  }
  function save(choice) {
    memory = choice;
    try { localStorage.setItem(KEY, JSON.stringify({ choice: choice, at: Date.now() })); } catch (_) {}
  }
  function clearCookies() {
    d.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (n === '_ga' || n.indexOf('_ga_') === 0) d.cookie = n + '=; Max-Age=0; Path=/; SameSite=Lax; Secure';
    });
  }

  /* ---------- sending ---------- */
  function gtag() { w.dataLayer.push(arguments); }
  function send(name, params) { if (started) gtag('event', name, params || {}); }

  function section() {
    var p = $('.page.on'), a = $('.dn a.on');
    return { id: p ? p.id : 'home', name: a ? a.textContent : 'Home' };
  }
  // Only the three campaign labels of a tagged link are kept. Every other query string is dropped.
  function campaign() {
    var q = new URLSearchParams(location.search), out = [];
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) {
      var v = q.get(k);
      if (v && /^[A-Za-z0-9 _.\-]{1,60}$/.test(v)) out.push(k + '=' + encodeURIComponent(v));
    });
    return out.length ? '?' + out.join('&') : '';
  }
  function referrer() {
    try { var u = new URL(d.referrer); return u.protocol + '//' + u.host + '/'; } catch (_) { return ''; }
  }
  function view() {
    if (!started) return;
    var s = section(), url = SITE + (s.id === 'home' ? '' : '#' + s.id);
    if (url === lastUrl) return;                     // same section again is not a new view
    var page = { page_title: s.name, page_location: lastUrl ? url : url.replace(SITE, SITE + campaign()), page_referrer: lastUrl || referrer() };
    lastUrl = url;
    gtag('set', page);
    send('page_view', page);
  }
  function start() {
    if (started) return;
    started = true;
    w['ga-disable-' + ID] = false;
    w.dataLayer = w.dataLayer || [];
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('set', { allow_google_signals: false, allow_ad_personalization_signals: false, ads_data_redaction: true });
    gtag('js', new Date());
    var s = section(), url = SITE + (s.id === 'home' ? '' : '#' + s.id);
    gtag('config', ID, {
      send_page_view: false, page_title: s.name, page_location: url.replace(SITE, SITE + campaign()), page_referrer: referrer(),
      allow_google_signals: false, allow_ad_personalization_signals: false, allow_enhanced_conversions: false,
      cookie_domain: 'none', cookie_expires: YEAR, cookie_flags: 'SameSite=Lax;Secure'
    });
    view();
    var g = d.createElement('script');
    g.async = true;
    g.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
    d.head.appendChild(g);
  }

  /* ---------- what is measured ---------- */
  var category = '', lastSearch = '', timer;
  ['hashchange', 'popstate'].forEach(function (e) { w.addEventListener(e, view); });

  function onClick(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    var t = e.target.closest && e.target.closest('a,button,summary');
    if (!t) return;
    var href = t.getAttribute('href') || '', place = t.closest('footer') ? 'footer' : section().id;
    if (t.matches('a.lc')) {
      var id = (t.querySelector('img').getAttribute('src').match(/(\d+)\.\w+$/) || [])[1];
      send('select_content', { content_type: 'publication', content_id: id, content_group: t.closest('.sec').dataset.c, publication_title: t.querySelector('h4').textContent.slice(0, 100) });
    } else if (t.hasAttribute('data-g')) {
      if (t.dataset.g && t.dataset.g !== category) send('select_content', { content_type: 'category', content_id: t.dataset.g, content_group: t.dataset.g });
      category = t.dataset.g;
    } else if (/^mailto:.*subject=CV/i.test(href)) send('cv_request_click', { link_place: place });
    else if (/^mailto:/i.test(href)) send('email_click', { link_place: place });
    else if (/linkedin\.com\/in\//i.test(href)) send('linkedin_profile_click', { link_place: place });
    else if (t.matches('details.more > summary') && !t.parentNode.open) send('select_content', { content_type: 'role_details', content_id: t.closest('.role').querySelector('h3').textContent.slice(0, 100) });
    if (/^#/.test(href)) view();                     // the site has already changed section
  }
  d.addEventListener('click', onClick);
  d.addEventListener('auxclick', onClick);

  var box = $('#q');
  if (box) box.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      var v = box.value.trim().toLowerCase();
      // Anything that looks like an email address or a phone number is never sent.
      if (v.length < 3 || v.length > 60 || v === lastSearch || /@|\d[\d\s().+\-]{5,}/.test(v)) return;
      lastSearch = v;
      send('view_search_results', { search_term: v });
    }, 1500);
  });

  /* ---------- banner and privacy notice ---------- */
  var banner = d.createElement('div');
  banner.className = 'cb'; banner.hidden = true;
  banner.setAttribute('role', 'region'); banner.setAttribute('aria-label', 'Visitor statistics');
  banner.innerHTML = '<div class="w"><p><strong>Visitor statistics.</strong> With your permission, this website uses Google Analytics to understand how it is used. No advertising. Nothing is recorded unless you accept. <button type="button" class="cl" data-c="open">Privacy notice</button></p><div class="ca"><button type="button" class="b" data-c="yes">Accept</button><button type="button" class="b" data-c="no">Reject</button></div></div>';
  $('.skip').after(banner);

  var notice = d.createElement('dialog');
  notice.className = 'cn'; notice.setAttribute('aria-labelledby', 'cnh');
  notice.innerHTML = '<h2 id="cnh" tabindex="-1" autofocus>Privacy and cookies</h2>' +
    '<p><strong>Owner.</strong> Nikolaos (Nick) Loizos, Athens, Greece. nickloizos@outlook.com</p>' +
    '<p><strong>Purpose.</strong> To understand how this website is used. The legal basis is consent. Refusing changes nothing on the website.</p>' +
    '<p><strong>Recorded after Accept.</strong> Visits and their source, country and city, device and browser details, sections and articles opened, time spent, scrolling, Library searches, and clicks on the CV, email and LinkedIn links. A link sent with a CV or email may carry a company label, which shows that it was opened.</p>' +
    '<p><strong>Not recorded.</strong> The website does not ask for names or email addresses. No advertising tracking.</p>' +
    '<p><strong>Cookies.</strong> _ga and _ga_BF62TQCTPV hold a random number for up to 12 months. The choice made here is also saved for 12 months.</p>' +
    '<p><strong>Recipient.</strong> Google Analytics. Data may be processed in the United States under <a class="u" href="https://business.safety.google/adsprocessorterms" target="_blank" rel="noopener">Google\'s data protection terms</a>. Detailed records are kept for up to 14 months after the last visit.</p>' +
    '<p><strong>Rights.</strong> Withdraw consent here at any time. Earlier use stays lawful. Ask by email for access, correction, deletion, restriction or a copy of the data. Complaints go to the Hellenic Data Protection Authority, <a class="u" href="https://www.dpa.gr" target="_blank" rel="noopener">dpa.gr</a>.</p>' +
    '<p class="st2" aria-live="polite"></p><div class="ca"><button type="button" class="b" data-c="yes">Accept</button><button type="button" class="b" data-c="no">Reject</button><button type="button" class="b" data-c="close">Close</button></div>';
  d.body.appendChild(notice);

  var foot = d.createElement('button');
  foot.type = 'button'; foot.className = 'cl'; foot.dataset.c = 'open'; foot.textContent = 'Privacy and cookies';
  $('.fl').prepend(foot);

  function space() { d.body.style.paddingBottom = banner.hidden ? '' : banner.offsetHeight + 'px'; }
  function paint() {
    var c = read();
    banner.hidden = !!c;
    notice.querySelector('.st2').textContent = 'Current choice: ' + (c === 'yes' ? 'accepted.' : c === 'no' ? 'rejected.' : 'none yet. Nothing is recorded.');
    notice.querySelector('[data-c=yes]').hidden = c === 'yes';
    notice.querySelector('[data-c=no]').textContent = c === 'yes' ? 'Withdraw consent' : 'Reject';
    notice.querySelector('[data-c=no]').hidden = c === 'no';
    space();
  }
  function stop() {
    w['ga-disable-' + ID] = true;                    // Google's own off switch
    started = false;
    clearCookies();
    location.reload();                               // removes the Google script from the page
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-c]');
    if (!b || b.tagName !== 'BUTTON') return;
    var a = b.dataset.c;
    if (a === 'open') { paint(); notice.showModal(); return; }
    if (notice.open) notice.close();
    if (a === 'close') return;
    save(a); paint();
    if (a === 'yes') start(); else if (started) stop();
  });
  // A change made in another tab applies here too.
  w.addEventListener('storage', function (e) {
    if (e.key !== KEY && e.key !== null) return;
    memory = null; paint();
    var c = read();
    if (c === 'yes') start(); else if (started) stop();
  });
  w.addEventListener('resize', space);

  paint();
  if (read() === 'yes') start(); else clearCookies();
})();
