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
        '<section class="sec"><div class="w"><h2>' + t.preflight.h + '</h2><div class="grid">' + t.preflight.i.map(box).join('') + '</div><p class="policy-links"><a href="#/privacy">' + (lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy') + '</a><span aria-hidden="true"> · </span><a href="#/terms">' + (lang === 'ar' ? 'الشروط والأحكام' : 'Terms of Service') + '</a></p></div></section>' +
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
      return '<section class="sec"><div class="w"><h1>' + p.h + '</h1><p>' + p.p + '</p><div id="portfolio-public-list"><p class="note">' + p.empty + '</p></div></div></section>';
    },
    request: function (t, pre) {
      var f = t.f, l = f.l;
      function fld(n, inner) { return '<div class="fld"><label for="' + n + '">' + l[n] + '</label>' + inner + '<small class="err" id="e-' + n + '" role="alert"></small></div>'; }
      function inp(n, type, extra) { return fld(n, '<input id="' + n + '" name="' + n + '" type="' + (type || 'text') + '" ' + (extra || '') + '>'); }
      var opts = '<option value="">' + f.pre + '</option>' + t.services.map(function (s) { return '<option value="' + s.id + '"' + (s.id === pre ? ' selected' : '') + '>' + s.t + '</option>'; }).join('');
      var now = new Date(), today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      return '<section class="sec"><div class="w narrow"><h1>' + f.h + '</h1><p>' + f.intro + '</p><form id="rf" novalidate>' +
        inp('name', 'text', 'autocomplete="name" required minlength="2" maxlength="100"') + inp('phone', 'tel', 'autocomplete="tel" inputmode="tel" required maxlength="20"') + inp('email', 'email', 'autocomplete="email" maxlength="120"') +
        fld('service', '<select id="service" name="service" required>' + opts + '</select>') + inp('spec', 'text', 'required minlength="2" maxlength="120"') + inp('title', 'text', 'required minlength="2" maxlength="160"') +
        fld('desc', '<textarea id="desc" name="desc" rows="5" required minlength="5" maxlength="3000"></textarea>') + inp('soft', 'text', 'maxlength="160"') + inp('date', 'date', 'min="' + today + '" required') +
        fld('files', '<input id="files" name="files" type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip,.rar,image/*"><small>' + f.hint + '</small><div id="fl"></div>') +
        '<p class="note">' + f.note + '</p><p class="policy-links"><a href="#/privacy">' + (lang === 'ar' ? 'راجع سياسة الخصوصية' : 'Review the Privacy Policy') + '</a> · <a href="#/terms">' + (lang === 'ar' ? 'راجع الشروط والأحكام' : 'Review the Terms of Service') + '</a></p><button class="btn" type="submit">' + f.send + '</button><p id="st" role="status" aria-live="polite"></p></form></div></section>';
    },
    reports: function (t) {
      return '<section class="sec"><div class="w"><h1>' + (lang === 'ar' ? 'مكتبة التقارير' : 'Ready Reports Library') + '</h1><p>' + (lang === 'ar' ? 'اختر موضوع التقرير المناسب. نُعدّ نسخة مستقلة لكل طالب وفق بياناته ومتطلباته الإضافية.' : 'Choose a report topic. A separate version is prepared for each student according to their details and additional requirements.') + '</p><div class="fld"><label for="report-search">' + (lang === 'ar' ? 'ابحث باسم التقرير أو المادة أو القسم أو التدريسي' : 'Search by report, course, department, or lecturer') + '</label><input id="report-search" type="search" autocomplete="off"></div><div id="reports-list" class="grid"><div class="empty">' + (lang === 'ar' ? 'جارٍ تحميل المواضيع…' : 'Loading topics…') + '</div></div><p id="reports-message" class="note" role="status"></p></div></section>';
    },
    'report-order': function (t) {
      return '<section class="sec"><div class="w narrow"><div id="report-order-area"><div class="empty">' + (lang === 'ar' ? 'جارٍ تحميل تفاصيل التقرير…' : 'Loading report details…') + '</div></div></div></section>';
    },
    contact: function (t) {
      var c = t.contact;
      var tg = CFG.telegram ? '<a class="btn ghost" href="' + CFG.telegram + '" target="_blank" rel="noopener">' + c.tg + '</a>' : '<span class="btn ghost off" aria-disabled="true">' + c.tg + ' (' + c.soon + ')</span>';
      var soc = CFG.socials.filter(function (s) { return s.url; }).map(function (s) { return '<a class="btn ghost" href="' + s.url + '" target="_blank" rel="noopener">' + s.name + '</a>'; }).join('');
      return '<section class="sec"><div class="w narrow"><h1>' + c.h + '</h1><p>' + c.p + '</p><div class="row"><a class="btn" href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">' + c.wa + '</a>' + tg + '<a class="btn ghost" href="#/request">' + c.req + '</a></div>' +
        '<p dir="ltr" class="num">' + CFG.phoneDisplay + '</p>' + (soc ? '<h2>' + c.soc + '</h2><div class="row">' + soc + '</div>' : '') + '</div></section>';
    },

    privacy: function (t) {
      var ar = lang === 'ar', title = ar ? 'سياسة الخصوصية' : 'Privacy Policy';
      var intro = ar ? 'نوضح البيانات التي تُجمع عند تقديم طلب خدمة وكيفية استخدامها وحمايتها.' : 'This page explains what information is collected when you submit a service request and how it is used and protected.';
      var sections = ar ? [
        ['البيانات التي تقدمها', 'قد نجمع الاسم ورقم الهاتف والبريد الإلكتروني الاختياري والتخصص ونوع الخدمة والعنوان والوصف والموعد النهائي والملفات التي تختار إرفاقها. وعند طلب تقرير من المكتبة قد نجمع الاسم الرباعي والرقم الجامعي والمرحلة والشعبة ونوع الدراسة والإضافات المطلوبة.'],
        ['استخدام البيانات', 'تُستخدم البيانات لمراجعة طلبك والتواصل معك وتحديد نطاق الخدمة والموعد والتكلفة وإدارة الطلب. كما يحفظ المتصفح تفضيل اللغة محليًا لتذكّره في الزيارة التالية.'],
        ['التخزين والحماية', 'تُحفظ الطلبات في قاعدة بيانات مخصصة، وتُرفع المرفقات إلى مساحة تخزين خاصة. الوصول الإداري مخصص للحسابات المخوّلة. لا ترفع كلمات مرور أو بيانات مصرفية أو معلومات شديدة الحساسية.'],
        ['واتساب والخدمات الخارجية', 'قد يفتح الموقع واتساب برسالة جهزها النموذج، ولا تُرسل الرسالة إلا عند إتمامك الإرسال داخل واتساب. يخضع استخدام واتساب لسياسة الخصوصية وشروط Meta. كما يستخدم الموقع خدمات استضافة وخطوط ويب ومكتبات تقنية خارجية.'],
        ['الاحتفاظ وطلبات الخصوصية', 'نحتفظ بالبيانات ما دام ذلك ضروريًا لمراجعة الطلب وإدارته. لطلب تصحيح بياناتك أو الاستفسار عن حذفها، تواصل معنا عبر واتساب مع ذكر رقم الطلب إن توفر.']
      ] : [
        ['Information you provide', 'We may collect your name, phone number, optional email, academic specialization, service type, title, description, deadline, and files you choose to attach. For a library report order, we may also collect your full name, university ID, stage and section, study type, and requested additions.'],
        ['How information is used', 'Information is used to review your request, contact you, define the service scope, timing and cost, and manage the request. Your language preference is also stored locally in your browser for your next visit.'],
        ['Storage and protection', 'Requests are stored in a dedicated database and attachments are uploaded to private storage. Administrative access is limited to authorized accounts. Do not upload passwords, banking details, or highly sensitive information.'],
        ['WhatsApp and third-party services', 'The site may open WhatsApp with a message prepared by the form. The message is not sent until you choose to send it in WhatsApp. WhatsApp is subject to Meta terms and privacy policy. The site also uses hosting, web-font, and technical library providers.'],
        ['Retention and privacy requests', 'Information is retained as needed to review and manage requests. To request a correction or ask about deletion, contact us through WhatsApp and include your request number if available.']
      ];
      return '<section class="sec"><div class="w narrow"><h1>' + title + '</h1><p>' + intro + '</p>' + sections.map(function(x){return '<article class="legal-section"><h2>' + x[0] + '</h2><p>' + x[1] + '</p></article>';}).join('') + '<p class="note">' + (ar ? 'استفسارات الخصوصية: ' : 'Privacy enquiries: ') + '<a href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a>.</p></div></section>';
    },
    terms: function (t) {
      var ar = lang === 'ar', title = ar ? 'الشروط والأحكام' : 'Terms of Service';
      var intro = ar ? 'يرجى قراءة الشروط التالية عند استخدام الموقع أو طلب إحدى خدمات EP Services.' : 'Please review these terms when using the website or requesting an EP Services offering.';
      var sections = ar ? [
        ['نطاق الخدمات', 'نستقبل التقارير والبحوث الأكاديمية من مختلف التخصصات. تقتصر مشاريع التخرج والمشاريع الهندسية على الهندسة الكهربائية والإلكترونية. وتقدم المحاكاة والتصميم والتدريب بحسب التوفر.'],
        ['مراجعة الطلب', 'إرسال النموذج لا يعني قبول الطلب أو بدء التنفيذ. نراجع المتطلبات والملفات أولًا، ثم نتفق على نطاق العمل والموعد والتكلفة قبل التأكيد.'],
        ['مسؤولية المعلومات والملفات', 'أنت مسؤول عن دقة معلومات التواصل والمتطلبات، وعن امتلاك الحق في مشاركة الملفات والمراجع. لا ترسل مواد غير قانونية أو بيانات شخصية تخص الآخرين دون موافقتهم.'],
        ['النزاهة الأكاديمية', 'تُقدّم الخدمات للدعم التعليمي والتوجيه الفني والتصميم والمحاكاة. تقع عليك مسؤولية الالتزام بتعليمات مؤسستك وقواعد النزاهة الأكاديمية. لا نضمن درجات أو قبولًا أو نتائج محددة.'],
        ['التكلفة والتسليم', 'قد تعرض مكتبة التقارير سعراً أساسياً للموضوع، لكنه لا يمثل بالضرورة السعر النهائي للنسخة المخصصة. تُراجع الإضافات والموعد والتكلفة النهائية قبل التأكيد، وقد تتطلب التغييرات الجوهرية إعادة الاتفاق.']
      ] : [
        ['Service scope', 'Academic reports and research are accepted across disciplines. Graduation and engineering projects are limited to Electrical and Electronics Engineering. Simulation, design, and training depend on availability.'],
        ['Request review', 'Submitting the form does not mean a request is accepted or work has started. Requirements and files are reviewed first; scope, deadline, and cost are agreed before confirmation.'],
        ['Your information and files', 'You are responsible for accurate contact details and requirements, and for having the right to share submitted files and references. Do not submit unlawful material or another person’s personal information without permission.'],
        ['Academic integrity', 'Services are intended for educational support, technical guidance, design, and simulation. You remain responsible for following your institution’s rules and academic-integrity requirements. No particular grade, approval, or outcome is guaranteed.'],
        ['Fees and delivery', 'The report library may show a base price for a topic; this is not necessarily the final price for a personalized copy. Additional requirements, timing, and final cost are reviewed before confirmation. Material changes may require a revised agreement.']
      ];
      return '<section class="sec"><div class="w narrow"><h1>' + title + '</h1><p>' + intro + '</p>' + sections.map(function(x){return '<article class="legal-section"><h2>' + x[0] + '</h2><p>' + x[1] + '</p></article>';}).join('') + '<p class="note">' + (ar ? 'للاستفسارات: ' : 'Questions: ') + '<a href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a>.</p></div></section>';
    },
    faq: function (t) {
      return '<section class="sec"><div class="w narrow"><h1>' + t.faq.h + '</h1>' + t.faq.i.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
    }
  };
  function steps(a) { return '<ol class="steps">' + a.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol>'; }

  /* ---- request form: validation, secure Supabase save/upload, then WhatsApp ---- */
  var RULES = { name: 'r', phone: 'rp', email: 'e', service: 'r', spec: 'r', title: 'r', desc: 'r', soft: '', date: 'r' };
  var db = null;
  try {
    if (window.supabase && window.EP_ADMIN_CONFIG && window.EP_ADMIN_CONFIG.supabaseUrl && window.EP_ADMIN_CONFIG.publishableKey) {
      db = window.supabase.createClient(window.EP_ADMIN_CONFIG.supabaseUrl, window.EP_ADMIN_CONFIG.publishableKey);
    }
  } catch (e) { db = null; }

  function buildMessage(t, el, requestNumber, uploadErrors) {
    var l = t.f.l, sv = svc(t, el.service.value), names = Array.prototype.map.call(el.files.files, function (x) { return x.name; });
    var v = function (n) { return el[n].value.trim() || t.f.none; };
    return [t.f.mh, '', l.name + ': ' + v('name'), l.phone + ': ' + v('phone'), l.email.replace(/ \(.*\)/, '') + ': ' + v('email'), l.service + ': ' + sv.t,
      l.spec + ': ' + v('spec'), l.title + ': ' + v('title'), l.desc + ': ' + v('desc'), l.soft.replace(/ \(.*\)/, '') + ': ' + v('soft'), l.date + ': ' + v('date'),
      (lang === 'ar' ? 'رقم الطلب' : 'Request reference') + ': ' + (requestNumber != null ? String(requestNumber) : (lang === 'ar' ? 'سيظهر في مركز الطلبات' : 'Available in the request center')),
      t.f.mf + ': ' + (names.length ? names.join(', ') : t.f.none),
      uploadErrors && uploadErrors.length ? (lang === 'ar' ? 'تعذر رفع بعض الملفات: ' : 'Some files could not be uploaded: ') + uploadErrors.join(', ') : ''].filter(Boolean).join('\n');
  }
  function makeId() {
    if (window.crypto && window.crypto.randomUUID) return window.crypto.randomUUID();
    var bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (var i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 15) | 64; bytes[8] = (bytes[8] & 63) | 128;
    var h = Array.prototype.map.call(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
  }
  function safeFileName(name) { return name.normalize ? name.normalize('NFKD').replace(/[^a-zA-Z0-9._-]/g, '_') : name.replace(/[^a-zA-Z0-9._-]/g, '_'); }
  function fileMime(file) {
    var ext = file.name.split('.').pop().toLowerCase(), types = {
      pdf:'application/pdf',doc:'application/msword',docx:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ppt:'application/vnd.ms-powerpoint',pptx:'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      xls:'application/vnd.ms-excel',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      zip:'application/zip',rar:'application/vnd.rar',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp'
    };
    return types[ext] || file.type || 'application/octet-stream';
  }
  function bindForm(t) {
    var form = document.getElementById('rf');
    if (!form) return;
    var fi = document.getElementById('files'), fl = document.getElementById('fl'), fileError = '', sending = false;
    var clock = new Date(), today = new Date(clock.getTime() - clock.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.addEventListener('input', function (e) {
      var el = e.target;
      if (!el || !el.name || !document.getElementById('e-' + el.name)) return;
      document.getElementById('e-' + el.name).textContent = '';
      el.removeAttribute('aria-invalid');
    });
    var allowed = /\.(pdf|doc|docx|ppt|pptx|xls|xlsx|zip|rar|jpe?g|png|gif|webp)$/i;
    fi.onchange = function () {
      var files = Array.prototype.slice.call(fi.files), total = files.reduce(function (n, x) { return n + x.size; }, 0);
      fileError = files.length > 10 ? t.f.fileCount : total > 20 * 1024 * 1024 ? t.f.fileSize : files.some(function (x) { return !allowed.test(x.name); }) ? t.f.fileType : '';
      fl.textContent = files.map(function (x) { return x.name + ' (' + (x.size / 1024 / 1024).toFixed(2) + ' MB)'; }).join('، ') + (fileError ? ' — ' + fileError : '');
      fl.setAttribute('role', 'status'); fi.setAttribute('aria-invalid', fileError ? 'true' : 'false');
    };
    form.onsubmit = async function (e) {
      e.preventDefault();
      if (sending) return;
      if (fileError) { fl.textContent = fileError; fi.focus(); return; }
      var first = null;
      Object.keys(RULES).forEach(function (n) {
        var el = form.elements[n], val = el.value.trim(), r = RULES[n], msg = '';
        if (r.indexOf('r') > -1 && !val) msg = t.f.req;
        else if ((n === 'name' || n === 'spec' || n === 'title') && val.length < 2) msg = t.f.min2;
        else if (n === 'desc' && val.length < 5) msg = t.f.min5;
        else if (n === 'date' && val && val < today) msg = t.f.past;
        else if (r === 'rp' && !/^\+?[0-9\s-]{8,16}$/.test(val)) msg = t.f.ph;
        else if (r === 'e' && val && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) msg = t.f.em;
        document.getElementById('e-' + n).textContent = msg;
        el.setAttribute('aria-invalid', msg ? 'true' : 'false');
        if (msg && !first) first = el;
      });
      if (first) { first.focus(); return; }

      var status = document.getElementById('st'), button = form.querySelector('[type="submit"]');
      var requestId = makeId(), requestNumber = null, files = Array.prototype.slice.call(fi.files), uploadErrors = [];
      var data = {
        id: requestId, customer_name: form.elements.name.value.trim(), phone: form.elements.phone.value.trim(),
        email: form.elements.email.value.trim() || null, service_type: form.elements.service.value,
        academic_specialization: form.elements.spec.value.trim(), request_title: form.elements.title.value.trim(),
        description: form.elements.desc.value.trim(), software: form.elements.soft.value.trim() || null,
        deadline: form.elements.date.value || null, status: 'new'
      };
      sending = true; button.disabled = true;
      status.textContent = lang === 'ar' ? 'جارٍ حفظ الطلب ورفع الملفات بشكل آمن…' : 'Saving your request and securely uploading files…';

      if (db) {
        try {
          var saved = await db.from('service_requests').insert(data);
          if (saved.error) throw new Error(saved.error.message);
          var numberResult = await db.rpc('ep_get_request_number', { p_request_id: requestId });
          if (!numberResult.error && numberResult.data != null) requestNumber = numberResult.data;
          for (var i = 0; i < files.length; i++) {
            var file = files[i], path = requestId + '/' + makeId() + '_' + safeFileName(file.name);
            var uploaded = await db.storage.from('ep-request-files').upload(path, file, { cacheControl: '3600', upsert: false, contentType: fileMime(file) });
            if (uploaded.error) { uploadErrors.push(file.name + ' (Storage: ' + uploaded.error.message + ')'); continue; }
            var meta = await db.from('request_files').insert({
              request_id: requestId, storage_path: path, original_name: file.name,
              mime_type: fileMime(file), size_bytes: file.size
            });
            if (meta.error) uploadErrors.push(file.name + ' (file record: ' + meta.error.message + ')');
          }
        } catch (err) {
          status.textContent = (lang === 'ar' ? 'تعذر حفظ الطلب أو الاتصال بالخادم: ' : 'Could not save the request or reach the server: ') + (err && err.message ? err.message : 'Network error') + (lang === 'ar' ? ' حاول مرة أخرى.' : ' Please try again.');
          sending = false; button.disabled = false; return;
        }
        status.textContent = uploadErrors.length
          ? (lang === 'ar' ? 'حُفظ الطلب، لكن تعذر رفع بعض الملفات. ستُفتح واتساب لتتمكن من إرسالها يدوياً.' : 'Request saved, but some files failed to upload. WhatsApp will open so you can send them manually.')
          : (lang === 'ar' ? 'تم حفظ الطلب' + (files.length ? ' ورفع الملفات' : '') + ' بنجاح. جارٍ فتح واتساب…' : 'Request' + (files.length ? ' and files' : '') + ' saved successfully. Opening WhatsApp…');
      } else {
        status.textContent = lang === 'ar' ? 'الاتصال بقاعدة البيانات غير متاح حالياً؛ سيُرسل الطلب عبر واتساب فقط.' : 'Database connection is unavailable; the request will be sent through WhatsApp only.';
      }
      var message = buildMessage(t, form.elements, requestNumber, uploadErrors);
      if (uploadErrors.length) {
        status.textContent = (lang === 'ar' ? 'حُفظ الطلب، لكن فشل رفع/تسجيل الملف. التفاصيل: ' : 'Request saved, but file upload/registration failed. Details: ') + uploadErrors.join('؛ ') + (lang === 'ar' ? ' — لم نفقد الطلب. أرسل الملف يدوياً عبر واتساب من الرابط أدناه.' : ' — Your request is safe. Send the file manually through WhatsApp using the link below.');
        var waLink = document.createElement('a');
        waLink.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(message);
        waLink.target = '_blank'; waLink.rel = 'noopener';
        waLink.textContent = lang === 'ar' ? 'متابعة الطلب وإرسال الملف عبر واتساب' : 'Continue and send the file via WhatsApp';
        status.appendChild(document.createElement('br'));
        status.appendChild(waLink);
        button.disabled = true;
        return;
      }
      window.location.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(message);
    };
  }

  function htmlSafe(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); }
  function bindReports(t, slug, ordering) {
    var list = document.getElementById('reports-list'), area = document.getElementById('report-order-area');
    if (!db) {
      var target = ordering ? area : list;
      if (target) target.innerHTML = '<div class="empty">' + (lang === 'ar' ? 'مكتبة التقارير غير متاحة حالياً. حاول لاحقاً.' : 'The report library is temporarily unavailable. Please try again later.') + '</div>';
      return;
    }
    var query = db.from('ready_reports').select('id,slug,title,university,college,department,course,lecturer,stage,description,outline,pages,language,base_price,currency,estimated_days,preview_image_url').eq('is_published', true);
    if (ordering) query = query.eq('slug', slug).maybeSingle();
    else query = query.order('sort_order', {ascending:true}).order('created_at', {ascending:false});
    query.then(function(res) {
      if (res.error) throw res.error;
      if (ordering) {
        var r = res.data;
        if (!r) { area.innerHTML = '<div class="empty">' + (lang === 'ar' ? 'هذا التقرير غير متاح أو لم يعد منشوراً.' : 'This report is unavailable or no longer published.') + '</div><a class="btn ghost" href="#/reports">' + (lang === 'ar' ? 'العودة للمكتبة' : 'Back to library') + '</a>'; return; }
        var ar = lang === 'ar', currency = r.currency === 'USD' ? 'USD' : 'د.ع';
        area.innerHTML = '<a href="#/reports">← ' + (ar ? 'مكتبة التقارير' : 'Reports library') + '</a><h1>' + htmlSafe(r.title) + '</h1><div class="report-meta">' + [r.university,r.college,r.department,r.course,r.lecturer,r.stage].filter(Boolean).map(htmlSafe).join(' · ') + '</div><p>' + htmlSafe(r.description) + '</p>' + (r.outline ? '<h2>' + (ar ? 'محتويات التقرير' : 'Report outline') + '</h2><div class="report-outline">' + htmlSafe(r.outline) + '</div>' : '') + '<p class="report-price">' + (ar ? 'السعر الأساسي: ' : 'Base price: ') + htmlSafe(r.base_price) + ' ' + currency + (r.pages ? ' · ' + (ar ? 'الصفحات: ' : 'Pages: ') + r.pages : '') + (r.estimated_days ? ' · ' + (ar ? 'مدة التجهيز: ' : 'Estimated: ') + r.estimated_days + (ar ? ' يوم' : ' days') : '') + '</p><p class="note">' + (ar ? 'هذا الموضوع هو الأساس العلمي، لكن كل طلب يُجهّز بصورة مستقلة باسم الطالب وبياناته، مع مراعاة الإضافات المطلوبة. السعر النهائي والمدة يؤكدان بعد مراجعة الطلب.' : 'This topic is the academic basis; each order is prepared separately with the student’s details and requested additions. Final price and timing are confirmed after review.') + '</p><h2>' + (ar ? 'بيانات الطالب وطلب النسخة الخاصة' : 'Student details and personalized copy') + '</h2><form id="report-order-form" data-report-id="' + htmlSafe(r.id) + '" data-report-title="' + htmlSafe(r.title) + '" data-report-dept="' + htmlSafe(r.department) + '"><div class="fld"><label for="ro-name">' + (ar ? 'الاسم الرباعي الكامل' : 'Full four-part name') + '</label><input id="ro-name" name="student_name" required minlength="8" maxlength="100" autocomplete="name"></div><div class="fld"><label for="ro-phone">' + (ar ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp') + '</label><input id="ro-phone" name="phone" required inputmode="tel" maxlength="20"></div><div class="fld"><label for="ro-email">' + (ar ? 'البريد الإلكتروني (اختياري)' : 'Email (optional)') + '</label><input id="ro-email" name="email" type="email" maxlength="120"></div><div class="fld"><label for="ro-uid">' + (ar ? 'الرقم الجامعي / رقم الطالب' : 'University student ID') + '</label><input id="ro-uid" name="university_id" required maxlength="80"></div><div class="fld"><label for="ro-study">' + (ar ? 'نوع الدراسة' : 'Study type') + '</label><select id="ro-study" name="study_type" required><option value="">' + (ar ? 'اختر نوع الدراسة' : 'Choose study type') + '</option><option value="morning">' + (ar ? 'صباحية' : 'Morning') + '</option><option value="evening">' + (ar ? 'مسائية' : 'Evening') + '</option><option value="other">' + (ar ? 'أخرى' : 'Other') + '</option></select></div><div class="fld"><label for="ro-section">' + (ar ? 'المرحلة والشعبة / المجموعة' : 'Stage and section / group') + '</label><input id="ro-section" name="student_section" required maxlength="80"></div><div class="fld"><label for="ro-extra">' + (ar ? 'إضافات أو تعليمات خاصة (اختياري)' : 'Additional instructions (optional)') + '</label><textarea id="ro-extra" name="custom_requirements" rows="4" maxlength="3000" placeholder="' + (ar ? 'مثلاً: عدد صفحات مختلف، لغة التقرير، تنسيق معين، مصادر محددة…' : 'For example: page count, language, formatting, specific sources…') + '"></textarea></div><div class="fld"><label for="ro-files">' + (ar ? 'ملف تعليمات الدكتور أو نموذج التقرير (اختياري)' : 'Lecturer instructions or report template (optional)') + '</label><input id="ro-files" name="files" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"><small>' + (ar ? 'ملف واحد، بحد أقصى 20MB.' : 'One file, up to 20MB.') + '</small></div><p class="note">' + (ar ? 'تُستخدم بياناتك لتنفيذ الطلب والتواصل بشأنه فقط، وتبقى تفاصيل الطلب ضمن لوحة الإدارة.' : 'Your details are used only to process and discuss this order; order details remain in the private admin dashboard.') + '</p><button class="btn" type="submit">' + (ar ? 'تأكيد الطلب والمتابعة عبر واتساب' : 'Submit order and continue on WhatsApp') + '</button><p id="ro-status" role="status" aria-live="polite"></p></form>';
        var form = document.getElementById('report-order-form');
        var submitting = false;
        form.onsubmit = async function(e) {
          e.preventDefault();
          if (submitting) return;
          var el=form.elements, status=document.getElementById('ro-status'), btn=form.querySelector('button'), phone=el.phone.value.trim(), name=el.student_name.value.trim(), uid=el.university_id.value.trim(), section=el.student_section.value.trim(), file=el.files.files[0];
          if(name.split(/\s+/).length < 4) { status.textContent=ar?'يرجى كتابة الاسم الرباعي كاملاً.':'Please enter your full four-part name.'; el.student_name.focus(); return; }
          if(!/^\+?[0-9\s-]{8,16}$/.test(phone)) { status.textContent=ar?'يرجى إدخال رقم هاتف صحيح.':'Please enter a valid phone number.'; el.phone.focus(); return; }
          if(file && (file.size>20*1024*1024 || !/\.(pdf|doc|docx|ppt|pptx|jpe?g|png)$/i.test(file.name))) { status.textContent=ar?'الملف غير مدعوم أو يتجاوز 20MB.':'Unsupported file or larger than 20MB.'; el.files.focus(); return; }
          submitting=true; btn.disabled=true; status.textContent=ar?'جارٍ حفظ الطلب…':'Saving your order…';
          var requestId=makeId(), saved;
          try {
            saved=await db.from('service_requests').insert({id:requestId,customer_name:name,phone:phone,email:el.email.value.trim()||null,service_type:'reports',academic_specialization:r.department||'غير محدد',request_title:r.title.slice(0,160),description:(ar?'طلب نسخة مخصصة من التقرير: ':'Personalized report order: ')+r.title,software:null,deadline:null,status:'new',ready_report_id:r.id,student_section:section,university_id:uid,study_type:el.study_type.value,custom_requirements:el.custom_requirements.value.trim()||null});
          } catch (err) {
            status.textContent=ar?'تعذر الاتصال بالخادم ولم نتأكد من حفظ الطلب. تحقق من اتصالك ثم حاول مجدداً.':'Could not reach the server; the order was not confirmed. Check your connection and try again.';
            submitting=false; btn.disabled=false; return;
          }
          if(saved.error) { status.textContent=ar?'تعذر حفظ الطلب. راجع البيانات أو حاول لاحقاً.':'Could not save the order. Check the details or try again later.'; submitting=false; btn.disabled=false; return; }
          var reqNo=null, uploadError='';
          try {
            var nr=await db.rpc('ep_get_request_number',{p_request_id:requestId});
            if(!nr.error && nr.data!=null) reqNo=nr.data;
          } catch (err) { /* The internal request ID remains available to the admin. */ }
          if(file) {
            try {
              var path=requestId+'/'+makeId()+'_'+safeFileName(file.name);
              var up=await db.storage.from('ep-request-files').upload(path,file,{cacheControl:'3600',upsert:false,contentType:fileMime(file)});
              if(up.error) uploadError='upload';
              else {
                var meta=await db.from('request_files').insert({request_id:requestId,storage_path:path,original_name:file.name,mime_type:fileMime(file),size_bytes:file.size});
                if(meta.error) uploadError='record';
              }
            } catch (err) { uploadError='network'; }
          }
          var reference=reqNo==null?(ar?'قيد إصدار الرقم':'Number pending'):String(reqNo);
          var message=[ar?'طلب تقرير جاهز مخصص - EP Services':'Personalized ready report order - EP Services','', (ar?'رقم الطلب: ':'Request number: ')+reference, (ar?'التقرير: ':'Report: ')+r.title,(ar?'الاسم الرباعي: ':'Full name: ')+name,(ar?'الهاتف: ':'Phone: ')+phone,(ar?'الرقم الجامعي: ':'Student ID: ')+uid,(ar?'نوع الدراسة: ':'Study type: ')+el.study_type.options[el.study_type.selectedIndex].text,(ar?'المرحلة والشعبة: ':'Stage/section: ')+section,(ar?'الجامعة: ':'University: ')+r.university,(ar?'الكلية: ':'College: ')+r.college,(ar?'القسم: ':'Department: ')+r.department,(ar?'المادة: ':'Course: ')+r.course,(ar?'التدريسي: ':'Lecturer: ')+r.lecturer,(ar?'الإضافات: ':'Additional requirements: ')+(el.custom_requirements.value.trim()||'—'),(ar?'السعر الأساسي: ':'Base price: ')+r.base_price+' '+currency,uploadError?(ar?'تعذر إرفاق الملف إلكترونياً؛ سأرسله يدوياً عبر واتساب.':'File attachment failed; I will send it manually via WhatsApp.'):''].join('\n');
          status.textContent=uploadError?(ar?'تم حفظ الطلب، لكن تعذر إرفاق الملف. أرسله يدوياً عبر واتساب.':'Order saved, but file attachment failed. Please send it manually via WhatsApp.'):(ar?'تم حفظ طلبك. جارٍ فتح واتساب…':'Your order was saved. Opening WhatsApp…');
          window.location.href='https://wa.me/'+CFG.whatsapp+'?text='+encodeURIComponent(message);
        };
      } else {
        if(!res.data || !res.data.length) { list.innerHTML='<div class="empty">'+(lang==='ar'?'لا توجد تقارير منشورة حالياً. ستظهر المواضيع هنا عند إضافتها من لوحة الإدارة.':'No published reports yet. Topics will appear here once added in the admin dashboard.')+'</div>'; return; }
        var rows=res.data;
        function drawReports(term){
          var q=(term||'').toLowerCase().trim(), filtered=rows.filter(function(r){return !q||[r.title,r.university,r.college,r.department,r.course,r.lecturer,r.stage,r.description].join(' ').toLowerCase().includes(q);});
          if(!filtered.length){list.innerHTML='<div class="empty">'+(lang==='ar'?'لا توجد نتائج مطابقة لبحثك.':'No matching reports found.')+'</div>';return;}
          list.innerHTML=filtered.map(function(r){var ar=lang==='ar',cur=r.currency==='USD'?'USD':'د.ع';return '<article class="card">'+(/^https:\/\//i.test(r.preview_image_url||'')?'<img src="'+htmlSafe(r.preview_image_url)+'" alt="'+htmlSafe(r.title)+'" loading="lazy">':'<div class="ph">'+ic('reports')+'</div>')+'<h3>'+htmlSafe(r.title)+'</h3><p class="report-meta">'+[r.university,r.department,r.course,r.lecturer,r.stage].filter(Boolean).map(htmlSafe).join(' · ')+'</p><p>'+htmlSafe(r.description)+'</p><p class="report-price">'+(ar?'السعر الأساسي: ':'Base price: ')+htmlSafe(r.base_price)+' '+cur+(r.pages?' · '+(ar?'الصفحات: ':'Pages: ')+r.pages:'')+(r.estimated_days?' · '+(ar?'التجهيز: ':'Est.: ')+r.estimated_days+(ar?' يوم':' days'):'')+'</p><a class="btn sm" href="#/report-order/'+encodeURIComponent(r.slug)+'">'+(ar?'اطلب نسختك الخاصة':'Order your copy')+'</a></article>';}).join('');
        }
        drawReports('');
        document.getElementById('report-search').addEventListener('input',function(){drawReports(this.value);});
      }
    }).catch(function(err) {
      var target=ordering?area:list;
      if(target) target.innerHTML='<div class="empty">'+(lang==='ar'?'تعذر تحميل البيانات. تحقق من إعداد مكتبة التقارير في قاعدة البيانات.':'Could not load data. Please check the report library database setup.')+'</div>';
    });
  }


  function bindPortfolio(t){var root=document.getElementById('portfolio-public-list');if(!root)return;if(!db){root.innerHTML='<p class="note">'+t.port.empty+'</p>';return;}db.from('portfolio_works').select('title,category,description,image_url').eq('is_published',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false}).then(function(res){if(res.error)throw res.error;var rows=res.data||[];if(!rows.length){root.innerHTML='<p class="note">'+t.port.empty+'</p>';return;}root.innerHTML='<div class="grid">'+rows.map(function(w){var cat=t.port.cats[w.category]||'';var image=w.image_url&&/^https:\/\//i.test(w.image_url)?'<img src="'+htmlSafe(w.image_url)+'" alt="'+htmlSafe(w.title)+'" loading="lazy">':'<div class="ph">'+ic('projects')+'</div>';return '<article class="card">'+image+'<h3>'+htmlSafe(w.title)+'</h3><p>'+htmlSafe(w.description||t.port.phd)+'</p><small>'+htmlSafe(cat)+'</small></article>';}).join('')+'</div>';}).catch(function(){root.innerHTML='<p class="note">'+t.port.empty+'</p>';});}

  async function loadManagedContent(){if(!db)return;try{var r=await db.from('site_content').select('locale,content');if(r.error)return;(r.data||[]).forEach(function(row){if(C[row.locale]&&row.content)C[row.locale]=mergePublicContent(C[row.locale],row.content);});chrome();render();}catch(e){}}
  function mergePublicContent(base,over){Object.keys(over||{}).forEach(function(k){if(over[k]&&typeof over[k]==='object'&&!Array.isArray(over[k])){base[k]=mergePublicContent(base[k]&&typeof base[k]==='object'?base[k]:{},over[k]);}else base[k]=over[k];});return base;}

  /* ---- router, chrome ---- */
  function render() {
    var t = C[lang], route = location.hash.slice(1), h, name;
    if (route.charAt(0) === '/') route = route.slice(1);
    route = route.split('?')[0].split('&')[0];
    h = route.split('/'); name = V[h[0]] ? h[0] : 'home';
    app.innerHTML = '<div class="view">' + V[name](t, h[1]) + '</div>';
    var s = name === 'service' && svc(t, h[1]);
    document.title = (name === 'reports' ? (lang === 'ar' ? 'مكتبة التقارير' : 'Ready Reports') : name === 'report-order' ? (lang === 'ar' ? 'طلب تقرير مخصص' : 'Personalized Report Order') : s ? s.t : name === 'privacy' ? (lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy') : name === 'terms' ? (lang === 'ar' ? 'الشروط والأحكام' : 'Terms of Service') : t.nav[name] || t.nav.home) + ' | EP Services';
    Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('href') === '#/' + (name === 'service' ? 'services' : name);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    document.body.classList.remove('open');
    document.getElementById('menu').setAttribute('aria-expanded', 'false');
    bindForm(t);
    if (name === 'reports' || name === 'report-order') bindReports(t, h[1] || '', name === 'report-order');
    if (name === 'portfolio') bindPortfolio(t);
    window.scrollTo(0, 0);
  }
  function chrome() {
    var t = C[lang];
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    nav.innerHTML = ['home', 'about', 'services', 'reports', 'portfolio', 'request', 'contact', 'faq'].map(function (k) { return '<li><a href="#/' + k + '">' + t.nav[k] + '</a></li>'; }).join('') + '<li><a href="#/privacy">' + (lang === 'ar' ? 'الخصوصية' : 'Privacy') + '</a></li><li><a href="#/terms">' + (lang === 'ar' ? 'الشروط' : 'Terms') + '</a></li>';
    document.getElementById('lang').textContent = t.other;
    document.getElementById('menu').setAttribute('aria-label', lang === 'ar' ? 'فتح القائمة' : 'Open menu');
    document.getElementById('foot').innerHTML = '<div class="w"><p><b>EP Services</b><br>' + t.tag + '</p><p>' + t.foot.assoc + '</p><p><a href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">WhatsApp</a> | <a href="#/faq">' + t.nav.faq + '</a> | <a href="#/contact">' + t.nav.contact + '</a></p><p>' + CFG.socials.filter(function (s) { return s.url; }).map(function (s) { return '<a href="' + s.url + '" target="_blank" rel="noopener">' + s.name + '</a>'; }).join(' | ') + '</p><p><a href="#/privacy">' + (lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy Policy') + '</a> | <a href="#/terms">' + (lang === 'ar' ? 'الشروط والأحكام' : 'Terms of Service') + '</a></p><p>&copy; EP Services. ' + t.foot.rights + '</p></div>';
    document.getElementById('top').setAttribute('aria-label', lang === 'ar' ? 'العودة للأعلى' : 'Back to top');
  }

  document.getElementById('lang').onclick = function () {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('ep_lang', lang); } catch (e) {}
    chrome(); render(); loadManagedContent();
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
