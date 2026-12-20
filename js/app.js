(function () {
  'use strict';
  var C = window.EP_CONTENT, CFG = window.EP_CONFIG;
  var app = document.getElementById('app'), nav = document.querySelector('#nav ul');
  var lang = 'ar';
  try { lang = localStorage.getItem('ep_lang') || 'ar'; } catch (e) {}
  if (!C[lang]) lang = 'ar';

  var ICONS = {
    reports: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
    projects: '<rect x="8" y="8" width="8" height="8"/><path d="M12 3v5M12 16v5M3 12h5M16 12h5"/>',
    sim: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
    courses: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>'
  };
  function ic(k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICONS[k] + '</svg>'; }
  function ul(a) { return '<ul class="list">' + a.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function box(a) { return '<div class="box"><h3>' + a[0] + '</h3><p>' + a[1] + '</p></div>'; }
  function svc(t, id) { return t.services.filter(function (s) { return s.id === id; })[0]; }

  function cards(t) {
    return '<div class="grid">' + t.services.map(function (s) {
      return '<article class="card">' + ic(s.id) + '<h3>' + s.t + '</h3><p>' + s.d + '</p><div class="row"><a class="btn ghost sm" href="#/service/' + s.id + '">' + t.ui.det + '</a><a class="btn sm" href="#/request/' + s.id + '">' + t.ui.req + '</a></div></article>';
    }).join('') + '</div>';
  }

  var V = {
    home: function (t) {
      return '<section class="hero"><div class="w"><h1>' + t.hero.h + '</h1><p>' + t.hero.s + '</p><div class="row"><a class="btn" href="#/services">' + t.hero.b1 + '</a><a class="btn ghost" href="#/request">' + t.hero.b2 + '</a></div></div></section>' +
        '<section class="sec"><div class="w narrow"><h2>' + t.intro.h + '</h2><p>' + t.intro.p + '</p></div></section>' +
        '<section class="sec alt"><div class="w"><h2>' + t.nav.services + '</h2>' + cards(t) + '</div></section>' +
        '<section class="sec"><div class="w"><h2>' + t.why.h + '</h2><div class="grid">' + t.why.i.map(box).join('') + '</div></div></section>' +
        '<section class="sec alt"><div class="w"><h2>' + t.flow.h + '</h2>' + steps(t.flow.s) + '</div></section>' +
        '<section class="cta"><div class="w"><h2>' + t.cta.h + '</h2><p>' + t.cta.p + '</p><a class="btn" href="#/request">' + t.hero.b2 + '</a></div></section>';
    },
    about: function (t) {
      var a = t.about;
      return '<section class="sec"><div class="w narrow"><h1>' + a.h + '</h1><p>' + a.p + '</p><div class="grid">' + box(a.vis) + box(a.mis) +
        '<div class="box"><h3>' + a.val[0] + '</h3>' + ul(a.val[1]) + '</div>' + box(a.com) + '</div><p class="note">' + a.link + '</p></div></section>';
    },
    services: function (t) {
      return '<section class="sec"><div class="w"><h1>' + t.nav.services + '</h1>' + cards(t) + '<p class="note">' + t.ui.scope + '</p></div></section>';
    },
    service: function (t, id) {
      var s = svc(t, id);
      if (!s) { location.hash = '#/services'; return ''; }
      return '<section class="sec"><div class="w narrow"><a href="#/services">' + t.ui.all + '</a><div class="head">' + ic(s.id) + '<h1>' + s.t + '</h1></div>' +
        '<h2>' + t.ui.ov + '</h2><p>' + s.d + '</p><h2>' + t.ui.inc + '</h2>' + ul(s.inc) + '<h2>' + t.ui.need + '</h2>' + ul(s.need) + (s.n ? '<p class="note">' + s.n + '</p>' : '') +
        '<h2>' + t.ui.how + '</h2>' + steps(t.flow.s) + '<p class="note">' + t.ui.scope + '</p><a class="btn" href="#/request/' + s.id + '">' + t.ui.req + '</a></div></section>';
    },
    portfolio: function (t) {
      var p = t.port;
      var works = CFG.portfolio.filter(function (it) { return it && !it.placeholder && it.img && it.title; });
      return '<section class="sec"><div class="w"><h1>' + p.h + '</h1><p>' + p.p + '</p>' + (works.length ? '<div class="grid">' + works.map(function (it) {
        var cat = p.cats[it.cat] || '';
        var media = it.img ? '<img src="' + it.img + '" alt="' + (it.title || cat) + '" loading="lazy">' : '<div class="ph">' + ic('projects') + '</div>';
        return '<article class="card">' + media + '<h3>' + (it.title || cat) + '</h3><p>' + (it.desc || p.phd) + '</p><small>' + cat + (it.placeholder ? ' | ' + p.ph : '') + '</small></article>';
      }).join('') + '</div>' : '<p class="note">' + p.empty + '</p>') + '</div></section>';
    },
    request: function (t, pre) {
      var f = t.f, l = f.l;
      function fld(n, inner) { return '<div class="fld"><label for="' + n + '">' + l[n] + '</label>' + inner + '<small class="err" id="e-' + n + '" role="alert"></small></div>'; }
      function inp(n, type, extra) { return fld(n, '<input id="' + n + '" name="' + n + '" type="' + (type || 'text') + '" ' + (extra || '') + '>'); }
      var opts = '<option value="">' + f.pre + '</option>' + t.services.map(function (s) { return '<option value="' + s.id + '"' + (s.id === pre ? ' selected' : '') + '>' + s.t + '</option>'; }).join('');
      var now = new Date(), today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      return '<section class="sec"><div class="w narrow"><h1>' + f.h + '</h1><p>' + f.intro + '</p><form id="rf" novalidate>' +
        inp('name', 'text', 'autocomplete="name" required maxlength="100"') + inp('phone', 'tel', 'autocomplete="tel" inputmode="tel" required maxlength="20"') + inp('email', 'email', 'autocomplete="email" maxlength="120"') +
        fld('service', '<select id="service" name="service" required>' + opts + '</select>') + inp('spec', 'text', 'required maxlength="120"') + inp('title', 'text', 'required maxlength="160"') +
        fld('desc', '<textarea id="desc" name="desc" rows="5" required maxlength="3000"></textarea>') + inp('soft', 'text', 'maxlength="160"') + inp('date', 'date', 'min="' + today + '" required') +
        fld('files', '<input id="files" name="files" type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,image/*"><small>' + f.hint + '</small><div id="fl"></div>') +
        '<p class="note">' + f.note + '</p><button class="btn" type="submit">' + f.send + '</button><p id="st" role="status" aria-live="polite"></p></form></div></section>';
    },
    contact: function (t) {
      var c = t.contact;
      var tg = CFG.telegram ? '<a class="btn ghost" href="' + CFG.telegram + '" target="_blank" rel="noopener">' + c.tg + '</a>' : '<span class="btn ghost off" aria-disabled="true">' + c.tg + ' (' + c.soon + ')</span>';
      var soc = CFG.socials.filter(function (s) { return s.url; }).map(function (s) { return '<a class="btn ghost" href="' + s.url + '" target="_blank" rel="noopener">' + s.name + '</a>'; }).join('');
      return '<section class="sec"><div class="w narrow"><h1>' + c.h + '</h1><p>' + c.p + '</p><div class="row"><a class="btn" href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">' + c.wa + '</a>' + tg + '<a class="btn ghost" href="#/request">' + c.req + '</a></div>' +
        '<p dir="ltr" class="num">' + CFG.phoneDisplay + '</p>' + (soc ? '<h2>' + c.soc + '</h2><div class="row">' + soc + '</div>' : '') + '</div></section>';
    },
    faq: function (t) {
      return '<section class="sec"><div class="w narrow"><h1>' + t.faq.h + '</h1>' + t.faq.i.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
    }
  };
  function steps(a) { return '<ol class="steps">' + a.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol>'; }

  /* ---- request form: validation + WhatsApp message ---- */
  var RULES = { name: 'r', phone: 'rp', email: 'e', service: 'r', spec: 'r', title: 'r', desc: 'r', soft: '', date: 'r' };
  function buildMessage(t, el) {
    var l = t.f.l, sv = svc(t, el.service.value), names = Array.prototype.map.call(el.files.files, function (x) { return x.name; });
    var v = function (n) { return el[n].value.trim() || t.f.none; };
    return [t.f.mh, '', l.name + ': ' + v('name'), l.phone + ': ' + v('phone'), l.email.replace(/ \(.*\)/, '') + ': ' + v('email'), l.service + ': ' + sv.t,
      l.spec + ': ' + v('spec'), l.title + ': ' + v('title'), l.desc + ': ' + v('desc'), l.soft.replace(/ \(.*\)/, '') + ': ' + v('soft'), l.date + ': ' + v('date'),
      t.f.mf + ': ' + (names.length ? names.join(', ') : t.f.none)].join('\n');
  }
  function bindForm(t) {
    var form = document.getElementById('rf');
    if (!form) return;
    var fi = document.getElementById('files'), fl = document.getElementById('fl'), fileError = '';
    var allowed = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|zip|rar|jpe?g|png|gif|webp)$/i;
    fi.onchange = function () {
      var files = Array.prototype.slice.call(fi.files), total = files.reduce(function (n, x) { return n + x.size; }, 0);
      fileError = files.length > 10 ? t.f.fileCount : total > 20 * 1024 * 1024 ? t.f.fileSize : files.some(function (x) { return !allowed.test(x.name); }) ? t.f.fileType : '';
      fl.textContent = files.map(function (x) { return x.name + ' (' + (x.size / 1024 / 1024).toFixed(2) + ' MB)'; }).join('، ') + (fileError ? ' — ' + fileError : '');
      fl.setAttribute('role', 'status');
      fi.setAttribute('aria-invalid', fileError ? 'true' : 'false');
    };
    form.onsubmit = function (e) {
      e.preventDefault();
      if (fileError) { fl.textContent = fileError; fi.focus(); return; }
      var first = null;
      Object.keys(RULES).forEach(function (n) {
        var el = form.elements[n], val = el.value.trim(), r = RULES[n], msg = '';
        if (r.indexOf('r') > -1 && !val) msg = t.f.req;
        else if (r === 'rp' && !/^\+?[0-9\s-]{8,16}$/.test(val)) msg = t.f.ph;
        else if (r === 'e' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = t.f.em;
        document.getElementById('e-' + n).textContent = msg;
        el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg && !first) first = el;
      });
      if (first) { first.focus(); return; }
      document.getElementById('st').textContent = t.f.open;
      window.location.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(buildMessage(t, form.elements));
    };
  }

  /* ---- router, chrome ---- */
  function render() {
    var t = C[lang], h = location.hash.replace(/^#\/?/, '').split('/'), name = V[h[0]] ? h[0] : 'home';
    app.innerHTML = '<div class="view">' + V[name](t, h[1]) + '</div>';
    var s = name === 'service' && svc(t, h[1]);
    document.title = (s ? s.t : t.nav[name] || t.nav.home) + ' | EP Services';
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('href') === '#/' + (name === 'service' ? 'services' : name);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.remove('open');
    document.getElementById('menu').setAttribute('aria-expanded', 'false');
    bindForm(t);
    window.scrollTo(0, 0);
  }
  function chrome() {
    var t = C[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    nav.innerHTML = ['home', 'about', 'services', 'portfolio', 'request', 'contact', 'faq'].map(function (k) { return '<li><a href="#/' + k + '">' + t.nav[k] + '</a></li>'; }).join('');
    document.getElementById('lang').textContent = t.other;
    document.getElementById('menu').setAttribute('aria-label', 'Menu');
    document.getElementById('foot').innerHTML = '<div class="w"><p><b>EP Services</b><br>' + t.tag + '</p><p>' + t.foot.assoc + '</p><p><a href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a> | <a href="#/faq">' + t.nav.faq + '</a> | <a href="#/contact">' + t.nav.contact + '</a></p><p>&copy; EP Services. ' + t.foot.rights + '</p></div>';
    document.getElementById('top').setAttribute('aria-label', lang === 'ar' ? 'العودة للأعلى' : 'Back to top');
  }

  document.getElementById('lang').onclick = function () {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('ep_lang', lang); } catch (e) {}
    chrome(); render();
  };
  document.getElementById('menu').onclick = function () {
    var o = document.body.classList.toggle('open');
    this.setAttribute('aria-expanded', o ? 'true' : 'false');
  };
  var topBtn = document.getElementById('top');
  topBtn.onclick = function () { window.scrollTo({ top: 0 }); };
  window.addEventListener('scroll', function () { topBtn.classList.toggle('show', window.scrollY > 500); });
  window.addEventListener('hashchange', render);
  chrome(); render();
})();
