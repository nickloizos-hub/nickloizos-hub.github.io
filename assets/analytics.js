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
  // Only a general source from this fixed list is kept. No company label and no other query string is ever sent.
  function campaign() {
    var q = new URLSearchParams(location.search), out = [];
    var allowed = { utm_source: ['cv', 'email', 'linkedin'], utm_medium: ['email', 'social', 'document'] };
    Object.keys(allowed).forEach(function (k) {
      var v = (q.get(k) || '').toLowerCase();
      if (allowed[k].indexOf(v) > -1) out.push(k + '=' + v);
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

  /* ---------- banner and cookie settings. The privacy notice itself is in index.html ---------- */
  var banner = d.createElement('div');
  banner.className = 'cb'; banner.hidden = true;
  banner.setAttribute('role', 'region'); banner.setAttribute('aria-label', 'Cookies');
  banner.innerHTML = '<div class="w"><p><strong>Statistics cookies.</strong> With your permission, this website uses Google Analytics cookies to understand how it is used. No advertising. No statistics are recorded unless you accept. <button type="button" class="cl" data-c="notice">Privacy notice</button></p><div class="ca"><button type="button" class="b" data-c="yes">Accept</button><button type="button" class="b" data-c="no">Reject</button></div></div>';
  $('.skip').after(banner);

  var panel = d.createElement('dialog');
  panel.className = 'cn'; panel.setAttribute('aria-labelledby', 'csh');
  panel.innerHTML = '<h2 id="csh" tabindex="-1" autofocus>Cookie settings</h2>' +
    '<p><strong>Necessary.</strong> Saves the choice made here for 12 months. Always on.</p>' +
    '<p><strong>Statistics.</strong> Google Analytics, to understand how this website is used. Off unless accepted. <button type="button" class="cl" data-c="notice">Privacy notice</button></p>' +
    '<p class="st2" aria-live="polite"></p><div class="ca"><button type="button" class="b" data-c="yes">Accept</button><button type="button" class="b" data-c="no">Reject</button><button type="button" class="b" data-c="close">Close</button></div>';
  d.body.appendChild(panel);

  var foot = d.createElement('button');
  foot.type = 'button'; foot.className = 'cl'; foot.dataset.c = 'open'; foot.textContent = 'Cookie settings';
  $('#pvb').after(foot);

  function space() { d.body.style.paddingBottom = banner.hidden ? '' : banner.offsetHeight + 'px'; }
  function paint() {
    var c = read();
    banner.hidden = !!c;
    panel.querySelector('.st2').textContent = 'Current choice: ' + (c === 'yes' ? 'accepted.' : c === 'no' ? 'rejected.' : 'none yet. No statistics are recorded.');
    panel.querySelector('[data-c=yes]').hidden = c === 'yes';
    panel.querySelector('[data-c=no]').textContent = c === 'yes' ? 'Withdraw consent' : 'Reject';
    panel.querySelector('[data-c=no]').hidden = c === 'no';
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
    if (a === 'open') { paint(); panel.showModal(); return; }
    if (a === 'notice') { if (panel.open) panel.close(); $('#pvd').showModal(); return; }
    if (panel.open) panel.close();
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
