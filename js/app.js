(function () {
  'use strict';
  var C = window.EP_CONTENT, CFG = window.EP_CONFIG;
  var adminPreview = /[?&]ep_admin_preview=1(?:&|$)/.test(location.search), previewEditMap = [], previewScrollY = 0;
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
      function sectionHeading(title, index) {
        return '<div class="home-section-heading"><span class="home-section-index">' + index + ' / <bdi>EP SERVICES</bdi></span><h2>' + title + '</h2><span class="home-heading-rule" aria-hidden="true"></span></div>';
      }
      var blocks = {
        hero: '<section class="hero home-hero"><div class="w home-hero-inner"><div class="home-hero-copy"><span class="home-eyebrow"><span class="home-eyebrow-dot" aria-hidden="true"></span>' + t.tag + '</span><h1>' + t.hero.h + '</h1><p>' + t.hero.s + '</p><div class="row"><a class="btn home-primary-btn" href="#/services"><span>' + t.hero.b1 + '</span><span class="home-btn-arrow" aria-hidden="true">↗</span></a><a class="btn ghost home-secondary-btn" href="#/request">' + t.hero.b2 + '</a></div><div class="home-hero-caption"><span class="home-caption-line" aria-hidden="true"></span><span><bdi>EP SERVICES</bdi> · ' + (lang === 'ar' ? 'دعم أكاديمي وهندسي' : 'Academic &amp; Engineering Support') + '</span></div></div><div class="home-hero-visual" aria-hidden="true"><div class="home-circuit-ring home-circuit-ring-one"></div><div class="home-circuit-ring home-circuit-ring-two"></div><div class="home-logo-halo"><img src="assets/logo.jpg.jpg" alt="" width="640" height="640" decoding="async"></div><span class="home-orbit-point"></span><span class="home-signal-line"></span></div></div></section>',
        intro: '<section class="sec home-intro"><div class="w narrow"><span class="home-section-index">' + (lang === 'ar' ? 'نبذة عن المنصة' : 'ABOUT THE PLATFORM') + '</span><h2>' + t.intro.h + '</h2><p>' + t.intro.p + '</p></div></section>',
        services: '<section class="sec alt home-services"><div class="w">' + sectionHeading(t.nav.services, '01') + '<div class="home-services-grid">' + cards(t) + '</div></div></section>',
        why: '<section class="sec home-why"><div class="w">' + sectionHeading(t.why.h, '02') + '<div class="grid">' + t.why.i.map(box).join('') + '</div></div></section>',
        flow: '<section class="sec alt home-flow"><div class="w">' + sectionHeading(t.flow.h, '03') + steps(t.flow.s) + '</div></section>',
        preflight: '<section class="sec home-preflight"><div class="w">' + sectionHeading(t.preflight.h, '04') + '<div class="grid">' + t.preflight.i.map(box).join('') + '</div><p class="policy-links"><a href="#/privacy">' + t.privacy.nav + '</a><span aria-hidden="true"> · </span><a href="#/terms">' + t.terms.nav + '</a></p></div></section>',
        designPoll: '<section id="home-design-poll-section" class="sec home-design-poll"><div class="w"><div class="home-section-heading"><span class="home-section-index">05 / <bdi>COMMUNITY CHOICE</bdi></span><h2>' + (lang === 'ar' ? 'شاركنا باختيار شكل الرئيسية' : 'Help choose our homepage') + '</h2><span class="home-heading-rule" aria-hidden="true"></span></div><p class="home-community-intro">' + (lang === 'ar' ? 'أربع رؤى مختلفة صممناها خصيصاً لـ EP Services. تصفّحها وصوّت للتصميم الذي تحب أن تراه عند زيارتك القادمة.' : 'Four original directions created for EP Services. Explore them and vote for the look you would like to see on your next visit.') + '</p><div id="home-design-poll" class="home-design-poll-content" aria-live="polite"><p class="empty">' + (lang === 'ar' ? 'جارٍ تحميل نماذج التصميم…' : 'Loading design concepts…') + '</p></div></div></section>',
        cta: '<section class="cta home-cta"><div class="w"><div class="home-cta-copy"><span class="home-section-index">' + (lang === 'ar' ? 'خطوتك التالية' : 'YOUR NEXT STEP') + '</span><h2>' + t.cta.h + '</h2><p>' + t.cta.p + '</p></div><a class="btn home-primary-btn" href="#/request"><span>' + t.hero.b2 + '</span><span class="home-btn-arrow" aria-hidden="true">↗</span></a><span class="home-cta-glow" aria-hidden="true"></span></div></section>',
        feedback: '<section id="home-community-feedback-section" class="sec home-community-feedback"><div class="w"><div class="home-section-heading"><span class="home-section-index">06 / <bdi>YOUR VOICE</bdi></span><h2>' + (lang === 'ar' ? 'رأيك يصنع الفرق' : 'Your feedback matters') + '</h2><span class="home-heading-rule" aria-hidden="true"></span></div><p class="home-community-intro">' + (lang === 'ar' ? 'التصميم يتطور بملاحظاتكم. اكتب رأيك أو اقتراحك أو التعديل الذي تتمنى نشوفه. نراجع المشاركات قبل عرضها.' : 'The platform improves with your input. Share an opinion, suggestion, or change you would like to see. Submissions are reviewed before publication.') + '</p><div class="home-feedback-layout"><form id="home-feedback-form" class="home-feedback-form" novalidate><label>' + (lang === 'ar' ? 'الاسم (اختياري)' : 'Name (optional)') + '<input id="home-feedback-name" name="name" maxlength="80" autocomplete="name"></label><label>' + (lang === 'ar' ? 'نوع المشاركة' : 'Feedback type') + '<select id="home-feedback-type" name="type" required><option value="opinion">' + (lang === 'ar' ? 'رأي' : 'Opinion') + '</option><option value="suggestion">' + (lang === 'ar' ? 'اقتراح' : 'Suggestion') + '</option><option value="change_request">' + (lang === 'ar' ? 'تعديل مطلوب' : 'Requested change') + '</option></select></label><label>' + (lang === 'ar' ? 'تقييمك للتجربة (اختياري)' : 'Your rating (optional)') + '<select id="home-feedback-rating" name="rating"><option value="">' + (lang === 'ar' ? 'بدون تقييم' : 'No rating') + '</option><option value="5">5 / 5</option><option value="4">4 / 5</option><option value="3">3 / 5</option><option value="2">2 / 5</option><option value="1">1 / 5</option></select></label><label class="wide">' + (lang === 'ar' ? 'اكتب ملاحظتك' : 'Your message') + '<textarea id="home-feedback-message" name="message" rows="5" maxlength="1200" minlength="5" required placeholder="' + (lang === 'ar' ? 'شنو الشي اللي أعجبك؟ وشنو تحب نعدّل؟' : 'What do you like, and what would you improve?') + '"></textarea></label><label class="home-feedback-honeypot" aria-hidden="true">Website<input id="home-feedback-website" tabindex="-1" autocomplete="off"></label><button class="btn home-primary-btn" type="submit">' + (lang === 'ar' ? 'إرسال الملاحظة' : 'Send feedback') + '</button><p id="home-feedback-status" class="home-feedback-status" role="status" aria-live="polite"></p><p class="home-feedback-privacy">' + (lang === 'ar' ? 'لا نطلب رقم هاتفك أو بريدك. اسمك اختياري، ولن تظهر الملاحظة للزوار إلا بعد مراجعتها.' : 'We do not ask for your phone or email. Your name is optional; feedback is shown publicly only after review.') + '</p></form><div class="home-feedback-wall"><h3>' + (lang === 'ar' ? 'آراء تمت مراجعتها' : 'Community voices') + '</h3><div id="home-approved-feedback" class="home-approved-feedback"><p class="empty">' + (lang === 'ar' ? 'كون أول من يشاركنا رأيه.' : 'Be the first to share your thoughts.') + '</p></div></div></div></div></section>'
      };
      var layout = Array.isArray(CFG.homeLayout) && CFG.homeLayout.length ? CFG.homeLayout.slice() : [{key:'hero',visible:true},{key:'intro',visible:true},{key:'services',visible:true},{key:'why',visible:true},{key:'flow',visible:true},{key:'preflight',visible:true},{key:'designPoll',visible:true},{key:'cta',visible:true}];
      if (!layout.some(function (item) { return item.key === 'designPoll'; })) { var ctaAt = layout.findIndex(function (item) { return item.key === 'cta'; }); layout.splice(ctaAt < 0 ? layout.length : ctaAt, 0, {key:'designPoll',visible:true}); }
      layout = layout.filter(function (item) { return item.key !== 'feedback'; });
      return '<div class="home-page">' + layout.filter(function (x) { return x.visible !== false; }).map(function (x) { return blocks[x.key] || ''; }).join('') + blocks.feedback + '</div>';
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
      return '<section class="sec"><div class="w"><h1>' + t.reports.h + '</h1><p>' + t.reports.p + '</p><div class="fld"><label for="report-search">' + t.reports.search + '</label><input id="report-search" type="search" autocomplete="off"></div><div id="reports-list" class="grid"><div class="empty">' + (lang === 'ar' ? 'جارٍ تحميل المواضيع…' : 'Loading topics…') + '</div></div><p id="reports-message" class="note" role="status"></p></div></section>';
    },
    'report-order': function (t) {
      return '<section class="sec"><div class="w narrow"><div id="report-order-area"><div class="empty">' + t.reports.order.loading + '</div></div></div></section>';
    },
    contact: function (t) {
      var c = t.contact;
      var tg = CFG.telegram ? '<a class="btn ghost" href="' + CFG.telegram + '" target="_blank" rel="noopener">' + c.tg + '</a>' : '<span class="btn ghost off" aria-disabled="true">' + c.tg + ' (' + c.soon + ')</span>';
      var soc = CFG.socials.filter(function (s) { return s.url; }).map(function (s) { return '<a class="btn ghost" href="' + s.url + '" target="_blank" rel="noopener">' + s.name + '</a>'; }).join('');
      return '<section class="sec"><div class="w narrow"><h1>' + c.h + '</h1><p>' + c.p + '</p><div class="row"><a class="btn" href="https://wa.me/' + CFG.whatsapp + '" target="_blank" rel="noopener">' + c.wa + '</a>' + tg + '<a class="btn ghost" href="#/request">' + c.req + '</a></div>' +
        '<p dir="ltr" class="num">' + htmlSafe(CFG.phoneDisplay) + '</p>' + (soc ? '<h2>' + c.soc + '</h2><div class="row">' + soc + '</div>' : '') + '</div></section>';
    },

    privacy: function (t) {var a=t.privacy;return '<section class="sec"><div class="w narrow"><h1>'+htmlSafe(a.h)+'</h1><p>'+htmlSafe(a.p)+'</p>'+a.sections.map(function(x){return '<article class="legal-section"><h2>'+htmlSafe(x[0])+'</h2><p>'+htmlSafe(x[1])+'</p></article>';}).join('')+'<p class="note">'+(lang==='ar'?'استفسارات الخصوصية: ':'Privacy enquiries: ')+'<a href="https://wa.me/'+CFG.whatsapp+'" target="_blank" rel="noopener">WhatsApp</a>.</p></div></section>';},
    terms: function (t) {var a=t.terms;return '<section class="sec"><div class="w narrow"><h1>'+htmlSafe(a.h)+'</h1><p>'+htmlSafe(a.p)+'</p>'+a.sections.map(function(x){return '<article class="legal-section"><h2>'+htmlSafe(x[0])+'</h2><p>'+htmlSafe(x[1])+'</p></article>';}).join('')+'<p class="note">'+(lang==='ar'?'للاستفسارات: ':'Questions: ')+'<a href="https://wa.me/'+CFG.whatsapp+'" target="_blank" rel="noopener">WhatsApp</a>.</p></div></section>';},
    faq: function (t) {
      return '<section class="sec"><div class="w narrow"><h1>' + t.faq.h + '</h1>' + t.faq.i.map(function (x) { return '<details><summary>' + x[0] + '</summary><p>' + x[1] + '</p></details>'; }).join('') + '</div></section>';
    }
  };
  function steps(a) { return '<ol class="steps">' + a.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span></li>'; }).join('') + '</ol>'; }
  function customPageLink(url){url=String(url||'').trim();return /^https:\/\//i.test(url)||/^#\/[a-z0-9/_-]+$/i.test(url)?url:'';}
  function renderCustomPage(page){
    var title=lang==='ar'||!page.titleEn?page.titleAr:(page.titleEn||page.titleAr),slug=String(page.slug||''),blocks=Array.isArray(page.sections)?page.sections:[];
    return '<div class="custom-page">'+blocks.map(function(b,i){
      var heading=lang==='ar'||!b.titleEn?b.titleAr:(b.titleEn||b.titleAr),body=lang==='ar'||!b.bodyEn?b.bodyAr:(b.bodyEn||b.bodyAr),button=lang==='ar'||!b.buttonEn?b.buttonAr:(b.buttonEn||b.buttonAr),url=customPageLink(b.buttonUrl),image= /^https:\/\//i.test(String(b.imageUrl||''))?b.imageUrl:'',tag=' data-ep-page-slug="'+htmlSafe(slug)+'" data-ep-page-block="'+i+'"';
      var h=heading?'<h2>'+htmlSafe(heading)+'</h2>':'',p=body?'<p>'+htmlSafe(body).replace(/\r?\n/g,'<br>')+'</p>':'',img=image?'<img class="custom-page-image" src="'+htmlSafe(image)+'" alt="'+htmlSafe(heading||title)+'" loading="lazy">':'',btn=button&&url?'<a class="btn" href="'+htmlSafe(url)+'"'+(/^https:\/\//i.test(url)?' target="_blank" rel="noopener"':'')+'>'+htmlSafe(button)+'</a>':'';
      if(b.type==='hero')return '<section class="custom-page-hero"'+tag+'><div class="w narrow">'+(img?'<div class="custom-page-hero-media">'+img+'</div>':'')+'<span class="custom-page-kicker">'+htmlSafe(title)+'</span><h1>'+htmlSafe(heading||title)+'</h1>'+p+btn+'</div></section>';
      if(b.type==='image')return '<section class="sec custom-page-image-section"'+tag+'><div class="w narrow">'+h+img+p+'</div></section>';
      if(b.type==='features'){var items=String(body||'').split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);return '<section class="sec custom-page-features"'+tag+'><div class="w">'+h+'<div class="grid">'+items.map(function(x){return '<article class="box"><p>'+htmlSafe(x)+'</p></article>';}).join('')+'</div></div></section>';}
      if(b.type==='cta')return '<section class="cta custom-page-cta"'+tag+'><div class="w narrow">'+h+p+btn+'</div></section>';
      return '<section class="sec custom-page-text"'+tag+'><div class="w narrow">'+h+p+img+'</div></section>';
    }).join('')+'</div>';
  }

  function renderManagedPageBlocks(pageKey,position){
    var list=CFG.pageBlocks&&CFG.pageBlocks[pageKey];if(!Array.isArray(list)||!list.length)return '';
    return list.map(function(b,i){
      if((b.position==='before'?'before':'after')!==position)return '';
      var heading=lang==='ar'||!b.titleEn?(b.titleAr||''):(b.titleEn||b.titleAr||''),body=lang==='ar'||!b.bodyEn?(b.bodyAr||''):(b.bodyEn||b.bodyAr||''),button=lang==='ar'||!b.buttonEn?(b.buttonAr||''):(b.buttonEn||b.buttonAr||''),url=customPageLink(b.buttonUrl),image=/^https:\/\//i.test(String(b.imageUrl||''))?b.imageUrl:'',tag=' data-ep-page-element-key="'+htmlSafe(pageKey)+'" data-ep-page-element-index="'+i+'"',h=heading?'<h2>'+htmlSafe(heading)+'</h2>':'',p=body?'<p>'+htmlSafe(body).replace(/\r?\n/g,'<br>')+'</p>':'',img=image?'<img class="custom-page-image" src="'+htmlSafe(image)+'" alt="'+htmlSafe(heading||'EP Services')+'" loading="lazy" decoding="async">':'',btn=button&&url?'<a class="btn" href="'+htmlSafe(url)+'"'+(/^https:\/\//i.test(url)?' target="_blank" rel="noopener"':'')+'>'+htmlSafe(button)+'</a>':'';
      if(b.type==='hero')return '<section class="sec page-extra-hero"'+tag+'><div class="w narrow"><span class="custom-page-kicker">'+htmlSafe(lang==='ar'?'إضافة إلى الصفحة':'Page addition')+'</span>'+(heading?'<h2>'+htmlSafe(heading)+'</h2>':'')+p+img+btn+'</div></section>';
      if(b.type==='image')return '<section class="sec page-extra-image"'+tag+'><div class="w narrow">'+h+img+p+'</div></section>';
      if(b.type==='features'){var items=String(body||'').split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);return '<section class="sec page-extra-features"'+tag+'><div class="w">'+h+'<div class="grid">'+items.map(function(x){return '<article class="box"><p>'+htmlSafe(x)+'</p></article>';}).join('')+'</div>'+btn+'</div></section>';}
      if(b.type==='cta')return '<section class="cta page-extra-cta"'+tag+'><div class="w narrow">'+h+p+img+btn+'</div></section>';
      return '<section class="sec page-extra-text"'+tag+'><div class="w narrow">'+h+p+img+btn+'</div></section>';
    }).join('');
  }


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

  function htmlSafe(v) { return String(v == null ? '' : v).replace(/&(?!(?:amp|lt|gt|quot|#39);)/g,'&amp;').replace(/[<>"']/g,function(c){return {'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];}); }
  function safeContent(v){if(typeof v==='string')return htmlSafe(v);if(Array.isArray(v))return v.map(safeContent);if(v&&typeof v==='object'){var out={};Object.keys(v).forEach(function(k){out[k]=safeContent(v[k]);});return out;}return v;}
  function bindReports(t, slug, ordering) {
    var list = document.getElementById('reports-list'), area = document.getElementById('report-order-area'), ro=t.reports.order;
    if (!db) {
      var target = ordering ? area : list;
      if (target) target.innerHTML = '<div class="empty">' + ro.databaseUnavailable + '</div>';
      return;
    }
    var query = db.from('ready_reports').select('id,slug,title,university,college,department,course,lecturer,stage,description,outline,pages,language,base_price,currency,estimated_days,preview_image_url').eq('is_published', true);
    if (ordering) query = query.eq('slug', slug).maybeSingle();
    else query = query.order('sort_order', {ascending:true}).order('created_at', {ascending:false});
    query.then(function(res) {
      if (res.error) throw res.error;
      if (ordering) {
        var r = res.data;
        if (!r) { area.innerHTML = '<div class="empty">' + ro.unavailable + '</div><a class="btn ghost" href="#/reports">' + ro.back + '</a>'; return; }
        var ar = lang === 'ar', currency = r.currency === 'USD' ? 'USD' : 'د.ع';
        area.innerHTML = '<a href="#/reports">← ' + ro.back + '</a><h1>' + htmlSafe(r.title) + '</h1><div class="report-meta">' + [r.university,r.college,r.department,r.course,r.lecturer,r.stage].filter(Boolean).map(htmlSafe).join(' · ') + '</div><p>' + htmlSafe(r.description) + '</p>' + (r.outline ? '<h2>' + ro.outline + '</h2><div class="report-outline">' + htmlSafe(r.outline) + '</div>' : '') + '<p class="report-price">' + ro.basePrice+' ' + htmlSafe(r.base_price) + ' ' + currency + (r.pages ? ' · ' + ro.pages+' ' + r.pages : '') + (r.estimated_days ? ' · ' + ro.estimated+' ' + r.estimated_days + ro.daySuffix : '') + '</p><p class="note">' + t.reports.orderIntro + '</p><h2>' + ro.studentHeading + '</h2><form id="report-order-form" data-report-id="' + htmlSafe(r.id) + '" data-report-title="' + htmlSafe(r.title) + '" data-report-dept="' + htmlSafe(r.department) + '"><div class="fld"><label for="ro-name">' + ro.fullName + '</label><input id="ro-name" name="student_name" required minlength="8" maxlength="100" autocomplete="name"></div><div class="fld"><label for="ro-phone">' + ro.phone + '</label><input id="ro-phone" name="phone" required inputmode="tel" maxlength="20"></div><div class="fld"><label for="ro-email">' + ro.email + '</label><input id="ro-email" name="email" type="email" maxlength="120"></div><div class="fld"><label for="ro-uid">' + ro.universityId + '</label><input id="ro-uid" name="university_id" required maxlength="80"></div><div class="fld"><label for="ro-study">' + ro.studyType + '</label><select id="ro-study" name="study_type" required><option value="">' + ro.studyPlaceholder + '</option><option value="morning">' + ro.morning + '</option><option value="evening">' + ro.evening + '</option><option value="other">' + ro.other + '</option></select></div><div class="fld"><label for="ro-section">' + ro.section + '</label><input id="ro-section" name="student_section" required maxlength="80"></div><div class="fld"><label for="ro-extra">' + ro.extra + '</label><textarea id="ro-extra" name="custom_requirements" rows="4" maxlength="3000" placeholder="' + ro.extraPlaceholder + '"></textarea></div><div class="fld"><label for="ro-files">' + ro.file + '</label><input id="ro-files" name="files" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png"><small>' + ro.fileHint + '</small></div><p class="note">' + ro.privacyNote + '</p><button class="btn" type="submit">' + ro.submit + '</button><p id="ro-status" role="status" aria-live="polite"></p></form>';
        var form = document.getElementById('report-order-form');
        var submitting = false;
        form.onsubmit = async function(e) {
          e.preventDefault();
          if (submitting) return;
          var el=form.elements, status=document.getElementById('ro-status'), btn=form.querySelector('button'), phone=el.phone.value.trim(), name=el.student_name.value.trim(), uid=el.university_id.value.trim(), section=el.student_section.value.trim(), file=el.files.files[0];
          if(name.split(/\s+/).length < 4) { status.textContent=ro.nameError; el.student_name.focus(); return; }
          if(!/^\+?[0-9\s-]{8,16}$/.test(phone)) { status.textContent=ro.phoneError; el.phone.focus(); return; }
          if(file && (file.size>20*1024*1024 || !/\.(pdf|doc|docx|ppt|pptx|jpe?g|png)$/i.test(file.name))) { status.textContent=ro.fileError; el.files.focus(); return; }
          submitting=true; btn.disabled=true; status.textContent=ro.saving;
          var requestId=makeId(), saved;
          try {
            saved=await db.from('service_requests').insert({id:requestId,customer_name:name,phone:phone,email:el.email.value.trim()||null,service_type:'reports',academic_specialization:r.department||'غير محدد',request_title:r.title.slice(0,160),description:(ar?'طلب نسخة مخصصة من التقرير: ':'Personalized report order: ')+r.title,software:null,deadline:null,status:'new',ready_report_id:r.id,student_section:section,university_id:uid,study_type:el.study_type.value,custom_requirements:el.custom_requirements.value.trim()||null});
          } catch (err) {
            status.textContent=ro.connectionError;
            submitting=false; btn.disabled=false; return;
          }
          if(saved.error) { status.textContent=ro.saveError; submitting=false; btn.disabled=false; return; }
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
          var reference=reqNo==null?(ro.numberPending):String(reqNo);
          var message=[ro.messageTitle,'',ro.messageRequest+' '+reference,ro.messageReport+' '+r.title,ro.messageName+' '+name,ro.messagePhone+' '+phone,ro.messageId+' '+uid,ro.messageStudy+' '+el.study_type.options[el.study_type.selectedIndex].text,ro.messageSection+' '+section,ro.messageUniversity+' '+r.university,ro.messageCollege+' '+r.college,ro.messageDepartment+' '+r.department,ro.messageCourse+' '+r.course,ro.messageLecturer+' '+r.lecturer,ro.messageExtra+' '+(el.custom_requirements.value.trim()||'—'),ro.messageBasePrice+' '+r.base_price+' '+currency,uploadError?ro.uploadFailed:''].join('\n');
          status.textContent=uploadError?(ro.savedFileError):(ro.saved);
          window.location.href='https://wa.me/'+CFG.whatsapp+'?text='+encodeURIComponent(message);
        };
      } else {
        if(!res.data || !res.data.length) { list.innerHTML='<div class="empty">'+t.reports.empty+'</div>'; return; }
        var rows=res.data;
        function drawReports(term){
          var q=(term||'').toLowerCase().trim(), filtered=rows.filter(function(r){return !q||[r.title,r.university,r.college,r.department,r.course,r.lecturer,r.stage,r.description].join(' ').toLowerCase().includes(q);});
          if(!filtered.length){list.innerHTML='<div class="empty">'+t.reports.noMatch+'</div>';return;}
          list.innerHTML=filtered.map(function(r){var ar=lang==='ar',cur=r.currency==='USD'?'USD':'د.ع';return '<article class="card">'+(/^https:\/\//i.test(r.preview_image_url||'')?'<img src="'+htmlSafe(r.preview_image_url)+'" alt="'+htmlSafe(r.title)+'" loading="lazy">':'<div class="ph">'+ic('reports')+'</div>')+'<h3>'+htmlSafe(r.title)+'</h3><p class="report-meta">'+[r.university,r.department,r.course,r.lecturer,r.stage].filter(Boolean).map(htmlSafe).join(' · ')+'</p><p>'+htmlSafe(r.description)+'</p><p class="report-price">'+ro.basePrice+' '+htmlSafe(r.base_price)+' '+cur+(r.pages?' · '+ro.pages+' '+r.pages:'')+(r.estimated_days?' · '+ro.estimated+' '+r.estimated_days+ro.daySuffix:'')+'</p><a class="btn sm" href="#/report-order/'+encodeURIComponent(r.slug)+'">'+(ar?'اطلب نسختك الخاصة':'Order your copy')+'</a></article>';}).join('');
        }
        drawReports('');
        document.getElementById('report-search').addEventListener('input',function(){drawReports(this.value);});
      }
    }).catch(function(err) {
      var target=ordering?area:list;
      if(target) target.innerHTML='<div class="empty">'+(lang==='ar'?'تعذر تحميل البيانات. تحقق من إعداد مكتبة التقارير في قاعدة البيانات.':'Could not load data. Please check the report library database setup.')+'</div>';
    });
  }


  function bindPortfolio(t){var root=document.getElementById('portfolio-public-list');if(!root)return;if(!db){root.innerHTML='<p class="note">'+t.port.empty+'</p>';return;}db.from('portfolio_works').select('id,title,category,description,image_url').eq('is_published',true).order('sort_order',{ascending:true}).order('created_at',{ascending:false}).then(function(res){if(res.error)throw res.error;var rows=res.data||[];if(!rows.length){root.innerHTML='<p class="note">'+t.port.empty+'</p>';return;}root.innerHTML='<div class="grid">'+rows.map(function(w){var cat=t.port.cats[w.category]||'';var image=w.image_url&&/^https:\/\//i.test(w.image_url)?'<img src="'+htmlSafe(w.image_url)+'" alt="'+htmlSafe(w.title)+'" loading="lazy">':'<div class="ph">'+ic('projects')+'</div>';return '<article class="card" data-ep-work-id="'+htmlSafe(w.id)+'">'+image+'<h3>'+htmlSafe(w.title)+'</h3><p>'+htmlSafe(w.description||t.port.phd)+'</p><small>'+htmlSafe(cat)+'</small></article>';}).join('')+'</div>';if(adminPreview)markPreviewElements();}).catch(function(){root.innerHTML='<p class="note">'+t.port.empty+'</p>';});}

  var homepagePollRealtimeChannel=null,homepagePollRealtimeRoundId=null;
  function bindHomepagePollRealtime(roundId){
    if(!db||!roundId)return;
    var id=Number(roundId);if(!Number.isFinite(id))return;
    if(homepagePollRealtimeChannel&&homepagePollRealtimeRoundId===id)return;
    if(homepagePollRealtimeChannel){db.removeChannel(homepagePollRealtimeChannel);homepagePollRealtimeChannel=null;}
    homepagePollRealtimeRoundId=id;
    homepagePollRealtimeChannel=db.channel('homepage-design-poll:'+id,{config:{private:false}})
      .on('broadcast',{event:'poll_state_changed'},async function(message){
        var payload=message&&message.payload?message.payload:{};
        if(Number(payload.round_id)!==id)return;
        var latest=await db.rpc('ep_get_homepage_design_poll',{p_voter_key:homepageVoterKey()});
        if(latest.error)return;
        renderHomepagePoll(latest.data);
        if(latest.data&&latest.data.round_id&&Number(latest.data.round_id)!==id)bindHomepagePollRealtime(latest.data.round_id);
      })
      .subscribe();
  }
  function homepageVoterKey(){
    var key='';
    try{key=localStorage.getItem('ep-home-design-voter')||'';}catch(e){}
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)){
      key=makeId();
      try{localStorage.setItem('ep-home-design-voter',key);}catch(e){}
    }
    return key;
  }
  function renderHomepagePoll(data){
    var root=document.getElementById('home-design-poll');if(!root)return;
    if(!data||!data.round_id){root.innerHTML='<p class="empty">'+(lang==='ar'?'سيُفتح التصويت قريباً. تابعونا!':'Voting will open soon. Stay tuned!')+'</p>';return;}
    var options=Array.isArray(data.options)?data.options:[],open=!!data.is_open,selected=data.selected_option,total=options.reduce(function(sum,item){return sum+(Number(item.vote_count)||0);},0),endDate=data.ends_at?new Date(data.ends_at):null;
    var dateText=endDate&&!isNaN(endDate.getTime())?endDate.toLocaleDateString(lang==='ar'?'ar-IQ':'en-US',{year:'numeric',month:'long',day:'numeric'}):'';
    var intro=lang==='ar'?data.intro_ar:data.intro_en,title=lang==='ar'?data.title_ar:data.title_en;
    var optionsHtml=options.map(function(item){
      var chosen=selected===item.option_key,count=Number(item.vote_count)||0,percent=total?Math.round(count*100/total):0,image=/^https:\/\//i.test(String(item.image_url||''))?item.image_url:'';
      var result=!open?'<div class="home-vote-result"><div class="home-vote-result-label"><span>'+ (lang==='ar'?'النتيجة':'Result') +'</span><b>'+percent+'%</b></div><div class="home-vote-track"><i style="width:'+percent+'%"></i></div><small>'+count+' '+(lang==='ar'?'صوت':'votes')+'</small></div>':'';
      return '<article class="home-design-card'+(chosen?' is-selected':'')+'"><div class="home-design-card-image">'+(image?'<img src="'+htmlSafe(image)+'" alt="'+htmlSafe(lang==='ar'?item.title_ar:item.title_en)+'" loading="lazy">':'<div class="ph">'+ic('projects')+'</div>')+'</div><div class="home-design-card-copy"><div class="home-design-card-heading"><h3>'+htmlSafe(lang==='ar'?item.title_ar:item.title_en)+'</h3>'+(chosen?'<span class="home-design-selected">'+(lang==='ar'?'اختيارك':'Your vote')+'</span>':'')+'</div><p>'+htmlSafe(lang==='ar'?item.description_ar:item.description_en)+'</p>'+result+(open?'<button class="btn sm home-vote-button" type="button" data-home-vote="'+htmlSafe(item.option_key)+'" '+(chosen?'disabled':'')+'>'+(chosen?(lang==='ar'?'تم اختيار هذا النموذج':'Selected'):(lang==='ar'?'صوّت لهذا التصميم':'Vote for this design'))+'</button>':'')+'</div></article>';
    }).join('');
    root.innerHTML='<div class="home-design-poll-head"><div><h3>'+htmlSafe(title||(lang==='ar'?'تصويت نماذج الرئيسية':'Homepage design poll'))+'</h3><p>'+htmlSafe(intro||'')+'</p><small>'+(open?(lang==='ar'?'التصويت مفتوح':'Voting is open')+(dateText?' · '+(lang==='ar'?'ينتهي في ':'Closes ')+dateText:''):(lang==='ar'?'انتهت هذه الجولة — النتائج النهائية':'This round is closed — final results'))+'</small></div><button type="button" class="btn ghost sm" data-home-share>'+(lang==='ar'?'شارك التصويت':'Share poll')+'</button></div>'+(options.length?'<div class="home-design-options">'+optionsHtml+'</div>':'<p class="empty">'+(lang==='ar'?'سيتم إضافة النماذج قريباً.':'Design concepts will be added soon.')+'</p>')+(open&&selected?'<p class="home-vote-note" role="status">'+(lang==='ar'?'تم حفظ اختيارك. تگدر تغيّره قبل نهاية التصويت.':'Your vote is saved. You can change it before the poll closes.')+'</p>':'')+(!open?'<p class="home-vote-total">'+(lang==='ar'?'إجمالي الأصوات: ':'Total votes: ')+total+'</p>':'');
    root.onclick=async function(event){
      var share=event.target.closest('[data-home-share]');
      if(share){var shareUrl=window.location.origin+window.location.pathname+'#/home?section=home-design-poll-section',shareTitle=lang==='ar'?'شاركنا اختيار شكل EP Services':'Help choose the EP Services homepage',shareText=lang==='ar'?'شوف نماذج تصميم الرئيسية وصوّت للتصميم اللي يعجبك.':'Explore the homepage concepts and vote for your favorite.';try{if(navigator.share){await navigator.share({title:shareTitle,text:shareText,url:shareUrl});}else if(navigator.clipboard){await navigator.clipboard.writeText(shareText+' '+shareUrl);share.textContent=lang==='ar'?'تم نسخ الرابط':'Link copied';}else{window.prompt(lang==='ar'?'انسخ رابط التصويت':'Copy the poll link',shareUrl);}}catch(e){}return;}
      var vote=event.target.closest('[data-home-vote]');if(!vote||vote.disabled)return;vote.disabled=true;vote.textContent=lang==='ar'?'جارٍ تسجيل صوتك…':'Saving your vote…';
      var response=await db.rpc('ep_vote_homepage_design',{p_option_key:vote.getAttribute('data-home-vote'),p_voter_key:homepageVoterKey()});
      if(response.error){vote.disabled=false;vote.textContent=lang==='ar'?'حاول مرة أخرى':'Try again';var note=root.querySelector('.home-vote-note');if(note)note.textContent=lang==='ar'?'تعذر تسجيل الصوت. قد تكون الجولة انتهت؛ حدّث الصفحة وحاول مجدداً.':'Vote could not be saved. The poll may have closed; refresh and try again.';return;}
      renderHomepagePoll(response.data);
    };
  }
  function renderApprovedHomepageFeedback(rows){
    var root=document.getElementById('home-approved-feedback');if(!root)return;
    if(!rows||!rows.length){root.innerHTML='<p class="empty">'+(lang==='ar'?'كون أول من يشاركنا رأيه.':'Be the first to share your thoughts.')+'</p>';return;}
    var typeLabels=lang==='ar'?{opinion:'رأي',suggestion:'اقتراح',change_request:'تعديل مطلوب'}:{opinion:'Opinion',suggestion:'Suggestion',change_request:'Requested change'};
    root.innerHTML=rows.map(function(item){return '<article class="home-feedback-card"><div class="home-feedback-card-top"><b>'+htmlSafe(item.name|| (lang==='ar'?'زائر':'Visitor'))+'</b><span>'+htmlSafe(typeLabels[item.feedback_type]||'')+'</span></div><p>'+htmlSafe(item.message)+'</p>'+(item.rating?'<small>'+'★'.repeat(Math.max(1,Math.min(5,Number(item.rating))))+'</small>':'')+'</article>';}).join('');
  }
  async function bindHomepageCommunity(){
    var pollRoot=document.getElementById('home-design-poll'),form=document.getElementById('home-feedback-form');if(!pollRoot&&!form)return;
    if(adminPreview)return;
    var voter=homepageVoterKey();
    if(pollRoot){
      if(!db){pollRoot.innerHTML='<p class="empty">'+(lang==='ar'?'التصويت سيتاح بعد تجهيز قاعدة البيانات.':'Voting will be available after the database setup.')+'</p>';}
      else{var poll=await db.rpc('ep_get_homepage_design_poll',{p_voter_key:voter});if(poll.error)pollRoot.innerHTML='<p class="empty">'+(lang==='ar'?'سيتم فتح التصويت قريباً.':'Voting will open soon.')+'</p>';else{renderHomepagePoll(poll.data);if(poll.data&&poll.data.round_id)bindHomepagePollRealtime(poll.data.round_id);}}
    }
    var feedbackRoot=document.getElementById('home-approved-feedback');
    async function loadFeedback(){if(!feedbackRoot)return;if(!db){renderApprovedHomepageFeedback([]);return;}var result=await db.from('homepage_feedback').select('id,name,feedback_type,message,rating,created_at').eq('status','approved').order('created_at',{ascending:false}).limit(6);if(result.error){renderApprovedHomepageFeedback([]);return;}renderApprovedHomepageFeedback(result.data||[]);}
    await loadFeedback();
    if(form)form.addEventListener('submit',async function(event){
      event.preventDefault();var status=document.getElementById('home-feedback-status'),button=form.querySelector('[type="submit"]'),name=document.getElementById('home-feedback-name').value.trim(),type=document.getElementById('home-feedback-type').value,message=document.getElementById('home-feedback-message').value.trim(),rating=document.getElementById('home-feedback-rating').value,trap=document.getElementById('home-feedback-website').value;
      if(trap){form.reset();status.textContent=lang==='ar'?'شكراً لمشاركتك.':'Thank you for sharing.';return;}
      if(message.length<5){status.textContent=lang==='ar'?'اكتب ملاحظة من 5 أحرف على الأقل.':'Please enter at least 5 characters.';return;}
      if(!db){status.textContent=lang==='ar'?'الإرسال غير متاح حالياً. حاول لاحقاً.':'Submission is temporarily unavailable.';return;}
      button.disabled=true;status.textContent=lang==='ar'?'جارٍ إرسال ملاحظتك…':'Sending your feedback…';
      var saved=await db.from('homepage_feedback').insert({feedback_type:type,name:name||null,message:message,rating:rating?Number(rating):null});
      button.disabled=false;
      if(saved.error){status.textContent=lang==='ar'?'تعذر إرسال الملاحظة. حاول مرة أخرى.':'Could not send feedback. Please try again.';return;}
      form.reset();status.textContent=lang==='ar'?'وصلتنا ملاحظتك، شكراً لك! ستظهر بعد مراجعتها.':'Thank you! Your feedback was received and will appear after review.';
    });
  }

  async function loadManagedContent(){if(!db||adminPreview)return;try{var r=await db.from('site_content').select('locale,content');if(r.error)return;(r.data||[]).forEach(function(row){if(C[row.locale]&&row.content)C[row.locale]=mergePublicContent(C[row.locale],row.content);});var sr=await db.from('site_settings').select('settings').eq('id',1).maybeSingle();if(!sr.error&&sr.data&&sr.data.settings)applyManagedSettings(sr.data.settings);chrome();render();}catch(e){}}
  window.addEventListener('storage',function(event){if(!adminPreview&&event.key==='ep-site-settings-updated')loadManagedContent();});

  function mixWithWhite(hex,amount){var n=parseInt(String(hex).slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255,p=Math.max(0,Math.min(35,Number(amount)||0))/100;r=Math.round(r+(255-r)*p);g=Math.round(g+(255-g)*p);b=Math.round(b+(255-b)*p);return '#'+[r,g,b].map(function(v){return v.toString(16).padStart(2,'0');}).join('');}
  function hexRgba(hex,alpha){var n=parseInt(String(hex).slice(1),16);return 'rgba('+((n>>16)&255)+', '+((n>>8)&255)+', '+(n&255)+', '+alpha+')';}
  function colorLuminance(hex){var n=parseInt(String(hex).slice(1),16),c=[(n>>16)&255,(n>>8)&255,n&255].map(function(v){v=v/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];}
  function contrastRatio(a,b){var l1=colorLuminance(a),l2=colorLuminance(b);return (Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);}
  function safeForeground(preferred,surfaces){surfaces=(surfaces||[]).filter(Boolean);if(surfaces.every(function(bg){return contrastRatio(preferred,bg)>=4.5;}))return preferred;var dark='#071522',light='#f7fbff',darkScore=Math.min.apply(null,surfaces.map(function(bg){return contrastRatio(dark,bg);})),lightScore=Math.min.apply(null,surfaces.map(function(bg){return contrastRatio(light,bg);}));return lightScore>=darkScore?light:dark;}
  function applyDesign(d){
    var base={navy:'#18212b',char:'#20252b',silver:'#c5cbd2',light:'#e8ebef',steel:'#7893aa',radius:10,width:1040,font:'ibm',siteBg:'#050c16',panel:'#0b1a2a',panelRaised:'#10243a',accent:'#20bdf5',accentSoft:'#8bdfff',text:'#eef6fc',muted:'#adbdcb',brightness:0};
    var x=Object.assign({},base,d||{}),colorKeys=['navy','char','silver','light','steel','siteBg','panel','panelRaised','accent','accentSoft','text','muted'];
    colorKeys.forEach(function(k){if(!/^#[0-9a-f]{6}$/i.test(String(x[k]||'')))x[k]=base[k];});
    x.radius=Math.max(0,Math.min(24,Number(x.radius)||0));x.width=Math.max(860,Math.min(1440,Number(x.width)||1040));x.brightness=Math.max(0,Math.min(35,Number(x.brightness)||0));
    var fonts={ibm:'"IBM Plex Sans Arabic",Tahoma,system-ui,sans-serif',system:'system-ui,sans-serif',tahoma:'Tahoma,Arial,sans-serif',arial:'Arial,Tahoma,sans-serif'},root=document.documentElement;
    root.style.setProperty('--navy',x.navy);root.style.setProperty('--char',x.char);root.style.setProperty('--silver',x.silver);root.style.setProperty('--light',x.light);root.style.setProperty('--steel',x.steel);root.style.setProperty('--r',x.radius+'px');root.style.setProperty('--page-width',x.width+'px');root.style.setProperty('--site-font',fonts[x.font]||fonts.ibm);
    var bg=mixWithWhite(x.siteBg,x.brightness),panel=mixWithWhite(x.panel,x.brightness),raised=mixWithWhite(x.panelRaised,x.brightness),line=hexRgba(x.accent,.32);
    var bgText=safeForeground(x.text,[bg]),bgMuted=safeForeground(x.muted,[bg]);
    var panelText=safeForeground(x.text,[panel]),panelMuted=safeForeground(x.muted,[panel]);
    var raisedText=safeForeground(x.text,[raised]),raisedMuted=safeForeground(x.muted,[raised]);
    var accentInk=safeForeground('#071522',[x.accent,x.accentSoft]);
    var bgLink=safeForeground(x.accentSoft,[bg]),panelLink=safeForeground(x.accentSoft,[panel]),raisedLink=safeForeground(x.accentSoft,[raised]);
    var vars=[
      ['--home-bg',bg],['--home-panel',panel],['--home-panel-raised',raised],['--home-line',line],['--home-cyan',x.accent],['--home-cyan-bright',x.accentSoft],['--home-cyan-soft',x.accentSoft],
      ['--home-text',bgText],['--home-muted',bgMuted],['--home-panel-text',panelText],['--home-panel-muted',panelMuted],['--home-raised-text',raisedText],['--home-raised-muted',raisedMuted],['--home-link',bgLink],['--home-panel-link',panelLink],['--home-raised-link',raisedLink],
      ['--inner-bg',bg],['--inner-bg-soft',panel],['--inner-panel',panel],['--inner-panel-raised',raised],['--inner-line',line],['--inner-cyan',x.accent],['--inner-cyan-soft',x.accentSoft],
      ['--inner-text',bgText],['--inner-muted',bgMuted],['--inner-panel-text',panelText],['--inner-panel-muted',panelMuted],['--inner-raised-text',raisedText],['--inner-raised-muted',raisedMuted],['--inner-link',bgLink],['--inner-panel-link',panelLink],['--inner-raised-link',raisedLink],['--ep-accent-ink',accentInk]
    ];
    var targets=[root,document.body].filter(Boolean);targets.forEach(function(target){vars.forEach(function(pair){target.style.setProperty(pair[0],pair[1]);});});
    var meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute('content',bg);
  }
  function applyManagedSettings(z){var https=function(v){return typeof v==='string'&&/^https:\/\//i.test(v)?v:'';};CFG.brandName=typeof z.brandName==='string'?z.brandName:CFG.brandName;CFG.siteTitle=typeof z.siteTitle==='string'?z.siteTitle:CFG.siteTitle;CFG.siteDescription=typeof z.siteDescription==='string'?z.siteDescription:CFG.siteDescription;CFG.logoUrl=https(z.logoUrl);CFG.heroImage=https(z.heroImage);document.documentElement.style.setProperty('--hero-image',CFG.heroImage?'url('+JSON.stringify(CFG.heroImage.replace(/[\\\\\\n\\r]/g,''))+')':'none');CFG.whatsapp=String(z.whatsapp||CFG.whatsapp).replace(/[^0-9]/g,'');CFG.phoneDisplay=String(z.phoneDisplay||CFG.phoneDisplay);CFG.telegram=https(z.telegram);CFG.socials=Array.isArray(z.socials)?z.socials.map(function(x){return {name:htmlSafe(String(x.name||'')),url:https(x.url)};}):CFG.socials;CFG.homeLayout=Array.isArray(z.homeLayout)?z.homeLayout:CFG.homeLayout;CFG.navItems=Array.isArray(z.navItems)?z.navItems:CFG.navItems;CFG.customPages=Array.isArray(z.customPages)?z.customPages:[];CFG.pageBlocks=z.pageBlocks&&typeof z.pageBlocks==='object'&&!Array.isArray(z.pageBlocks)?z.pageBlocks:{};CFG.design=z.design||CFG.design;applyDesign(CFG.design);var meta=document.querySelector('meta[name="description"]');if(meta&&CFG.siteDescription)meta.setAttribute('content',CFG.siteDescription);var brand=document.querySelector('.brand span');if(brand&&CFG.brandName)brand.textContent=CFG.brandName;var logo=document.querySelector('.brand img');if(logo&&CFG.logoUrl)logo.src=CFG.logoUrl;}
  function markPreviewElements(){if(!adminPreview)return;var map={};previewEditMap.forEach(function(x){if(x.text){var key=String(x.text).trim();if(key){if(!map[key])map[key]={};map[key][x.path]=true;}}});var extraBlocks=document.querySelectorAll('[data-ep-page-element-key]');Array.prototype.forEach.call(extraBlocks,function(el){el.classList.add('ep-editable');el.title=lang==='ar'?'اضغط لتعديل هذا العنصر':'Click to edit this page element';});var hero=document.querySelector('#app .hero');if(hero){hero.setAttribute('data-ep-edit-path','setting.heroImage');hero.classList.add('ep-editable-media');hero.title=lang==='ar'?'انقر لتعديل صورة الواجهة':'Click to edit the hero image';}var nodes=document.querySelectorAll('#app h1,#app h2,#app h3,#app p,#app a,#app li,#app summary,#app small,#app span,#app b,#app label,#nav a,#foot p,#foot a,#foot b,.brand span');Array.prototype.forEach.call(nodes,function(el){if(el.children.length)return;var key=(el.textContent||'').trim(),paths=map[key]?Object.keys(map[key]):[];if(paths.length===1){el.setAttribute('data-ep-edit-path',paths[0]);el.classList.add('ep-editable');el.title=lang==='ar'?'انقر لتعديل هذا النص':'Click to edit this text';}});var logo=document.querySelector('.brand img');if(logo){logo.setAttribute('data-ep-edit-path','setting.logoUrl');logo.classList.add('ep-editable');logo.title=lang==='ar'?'انقر لتعديل الشعار':'Click to edit the logo';}}
  function updatePreviewFromParent(data){if(!adminPreview||!data||data.type!=='ep-content-preview')return;previewScrollY=window.scrollY;var route=String(data.route||'');if(route.charAt(0)==='#')route=route.slice(1);if(route.charAt(0)==='/')route=route.slice(1);if(route&&/^[a-z0-9][a-z0-9/_-]*$/i.test(route)){var target='#/'+route;if(location.hash!==target)history.replaceState(null,'',location.pathname+location.search+target);}if(data.locale&&C[data.locale]&&data.content&&typeof data.content==='object'&&!Array.isArray(data.content)){C[data.locale]=mergePublicContent(C[data.locale],data.content);lang=data.locale;}previewEditMap=Array.isArray(data.map)?data.map:[];if(data.settings)applyManagedSettings(data.settings);chrome();render();markPreviewElements();}
  if(adminPreview){window.addEventListener('message',function(e){if(e.origin===window.location.origin&&e.source===window.parent)updatePreviewFromParent(e.data);});document.addEventListener('click',function(e){var pageElement=e.target.closest('[data-ep-page-element-key][data-ep-page-element-index]');if(pageElement){e.preventDefault();e.stopPropagation();window.parent.postMessage({type:'ep-preview-page-element',key:pageElement.getAttribute('data-ep-page-element-key'),index:Number(pageElement.getAttribute('data-ep-page-element-index'))},window.location.origin);return;}var pageBlock=e.target.closest('[data-ep-page-slug][data-ep-page-block]');if(pageBlock){e.preventDefault();e.stopPropagation();window.parent.postMessage({type:'ep-preview-page-block',slug:pageBlock.getAttribute('data-ep-page-slug'),index:Number(pageBlock.getAttribute('data-ep-page-block'))},window.location.origin);return;}var work=e.target.closest('[data-ep-work-id]');if(work){e.preventDefault();e.stopPropagation();window.parent.postMessage({type:'ep-preview-work',id:work.getAttribute('data-ep-work-id')},window.location.origin);return;}var edit=e.target.closest('[data-ep-edit-path]');if(edit){e.preventDefault();e.stopPropagation();var path=edit.getAttribute('data-ep-edit-path');window.parent.postMessage({type:path.indexOf('setting.')===0?'ep-preview-setting':'ep-preview-edit',path:path,locale:lang},window.location.origin);}},true);}
  function mergePublicContent(base,over){Object.keys(over||{}).forEach(function(k){if(over[k]&&typeof over[k]==='object'&&!Array.isArray(over[k])){base[k]=mergePublicContent(base[k]&&typeof base[k]==='object'?base[k]:{},over[k]);}else base[k]=over[k];});return base;}

  /* ---- router, chrome ---- */
  function render() {
    var rawT=C[lang],t=safeContent(rawT),route=location.hash.slice(1),h,name,sectionTarget='';
    var sectionMatch=route.match(/[?&]section=([a-z0-9_-]+)/i);if(sectionMatch)sectionTarget=sectionMatch[1];
    if (route.charAt(0) === '/') route = route.slice(1);
    route = route.split('?')[0].split('&')[0];
    h = route.split('/'); var customPage=null;if(h[0]==='page'){customPage=(CFG.customPages||[]).filter(function(p){return p.slug===h[1];})[0]||null;if(customPage&&(!customPage.published&&!adminPreview))customPage=null;name=customPage?'page':'home';}else{name=V[h[0]]?h[0]:'home';}
    document.body.classList.toggle('home-view', name === 'home');
    var pageKey=name==='service'?'service/'+h[1]:name,pageMarkup=customPage?renderCustomPage(customPage):V[name](t,h[1]);app.innerHTML = '<div class="view">' + (customPage?'':renderManagedPageBlocks(pageKey,'before')) + pageMarkup + (customPage?'':renderManagedPageBlocks(pageKey,'after')) + '</div>';
    var s=name==='service'&&svc(t,h[1]),rawService=name==='service'&&svc(rawT,h[1]);
    var descriptionMeta=document.querySelector('meta[name="description"]');if(descriptionMeta)descriptionMeta.setAttribute('content',customPage&&customPage.description?customPage.description:(CFG.siteDescription||''));document.title=(customPage?(lang==='ar'||!customPage.titleEn?customPage.titleAr:customPage.titleEn):name==='reports'?rawT.reports.h:name==='report-order'?(lang==='ar'?'طلب تقرير مخصص':'Personalized Report Order'):rawService?rawService.t:name==='privacy'?rawT.privacy.h:name==='terms'?rawT.terms.h:rawT.nav[name]||rawT.nav.home)+' | '+(CFG.siteTitle||'EP Services');
    var currentHref=customPage?'#/page/'+customPage.slug:'#/'+(name==='service'?'services':name);Array.prototype.forEach.call(nav.querySelectorAll('a'),function(a){var on=a.getAttribute('href')===currentHref;if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
    document.body.classList.remove('open');
    document.getElementById('menu').setAttribute('aria-expanded', 'false');
    bindForm(rawT);
    if (name === 'reports' || name === 'report-order') bindReports(t, h[1] || '', name === 'report-order');
    if (name === 'portfolio') bindPortfolio(t);
    if (name === 'home') bindHomepageCommunity();
    if(!adminPreview){if(sectionTarget&&document.getElementById(sectionTarget))document.getElementById(sectionTarget).scrollIntoView({behavior:'smooth',block:'start'});else window.scrollTo(0,0);}else window.scrollTo(0,previewScrollY||0);
  }
  function chrome() {
    var t = safeContent(C[lang]);
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    var navDefaults=['home','about','services','reports','portfolio','request','contact','faq'],navItems=Array.isArray(CFG.navItems)&&CFG.navItems.length?CFG.navItems:navDefaults.map(function(k){return {key:k,visible:true};}),customPages=(CFG.customPages||[]).filter(function(p){return p&&p.slug&&p.published&&p.showInNav!==false;}).slice().sort(function(a,b){return (Number(a.navOrder)||100)-(Number(b.navOrder)||100);});
    function navChildPages(parentRef){return customPages.filter(function(p){return p.placement==='sub'&&p.parentPage===parentRef;});}
    function navCustomItem(p){var children=navChildPages('custom:'+p.slug),label=lang==='ar'||!p.titleEn?p.titleAr:(p.titleEn||p.titleAr);return '<li'+(children.length?' class="nav-parent"':'')+'><a href="#/page/'+htmlSafe(p.slug)+'"'+(children.length?' aria-haspopup="true"':'')+'>'+htmlSafe(label||p.slug)+(children.length?'<span class="nav-caret" aria-hidden="true">⌄</span>':'')+'</a>'+(children.length?'<ul class="nav-submenu">'+children.map(navCustomItem).join('')+'</ul>':'')+'</li>';}
    function navNativeItem(key,label,route){var children=navChildPages('site:'+key);return '<li'+(children.length?' class="nav-parent"':'')+'><a href="#/'+route+'"'+(children.length?' aria-haspopup="true"':'')+'>'+htmlSafe(label)+(children.length?'<span class="nav-caret" aria-hidden="true">⌄</span>':'')+'</a>'+(children.length?'<ul class="nav-submenu">'+children.map(navCustomItem).join('')+'</ul>':'')+'</li>';}
    var baseNav=navItems.filter(function(x){return x.visible!==false;}).map(function(x){return x.key;}).filter(function(k){return navDefaults.indexOf(k)>=0;}).map(function(k){return navNativeItem(k,t.nav[k]||k,k);}).join('');
    var rootPageNav=customPages.filter(function(p){return p.placement!=='sub'||!p.parentPage;}).map(navCustomItem).join('');
    var legalNav=navNativeItem('privacy',t.privacy.nav,'privacy')+navNativeItem('terms',t.terms.nav,'terms');
    nav.innerHTML=baseNav+rootPageNav+legalNav;
    document.getElementById('lang').textContent = t.other;
    document.getElementById('menu').setAttribute('aria-label', lang === 'ar' ? 'فتح القائمة' : 'Open menu');
    var footerDir=lang==='ar'?'rtl':'ltr';
    var footerAssoc=htmlSafe(t.foot.assoc).replace(/EP Services/g,'<bdi dir="ltr">EP Services</bdi>').replace(/The Electric Pulse/g,'<bdi dir="ltr">The Electric Pulse</bdi>');
    var footerSocials=CFG.socials.filter(function(s){return s.url;}).map(function(s){return '<a href="'+s.url+'" target="_blank" rel="noopener"><bdi dir="auto">'+htmlSafe(s.name)+'</bdi></a>';}).join(' | ');
    document.getElementById('foot').innerHTML='<div class="w" dir="'+footerDir+'"><p dir="'+footerDir+'"><bdi dir="ltr"><b>'+htmlSafe(CFG.brandName||'EP Services')+'</b></bdi><br>'+htmlSafe(t.tag)+'</p><p dir="'+footerDir+'">'+footerAssoc+'</p><p dir="'+footerDir+'"><a href="https://wa.me/'+CFG.whatsapp+'" target="_blank" rel="noopener"><bdi dir="ltr">WhatsApp</bdi></a> | <a href="#/faq">'+htmlSafe(t.nav.faq)+'</a> | <a href="#/contact">'+htmlSafe(t.nav.contact)+'</a></p><p dir="'+footerDir+'">'+footerSocials+'</p><p dir="'+footerDir+'"><a href="#/privacy">'+htmlSafe(t.privacy.nav)+'</a> | <a href="#/terms">'+htmlSafe(t.terms.nav)+'</a></p><p dir="'+footerDir+'"><bdi dir="ltr">© EP Services</bdi>. '+htmlSafe(t.foot.rights)+'</p></div>';
    document.getElementById('top').setAttribute('aria-label', lang === 'ar' ? 'العودة للأعلى' : 'Back to top');var brand=document.querySelector('.brand span');if(brand&&CFG.brandName)brand.textContent=CFG.brandName;var logo=document.querySelector('.brand img');if(logo&&CFG.logoUrl)logo.src=CFG.logoUrl;
  }

  document.getElementById('lang').onclick = function () {
    lang = lang === 'ar' ? 'en' : 'ar';
    try { localStorage.setItem('ep_lang', lang); } catch (e) {}
    chrome(); render(); if(!adminPreview)loadManagedContent();
  };
  document.getElementById('menu').onclick = function () {
    var o = document.body.classList.toggle('open');
    this.setAttribute('aria-expanded', o ? 'true' : 'false');
  };
  var topBtn = document.getElementById('top');
  topBtn.onclick = function () { window.scrollTo({ top: 0 }); };
  window.addEventListener('scroll', function () { topBtn.classList.toggle('show', window.scrollY > 500); });
  window.addEventListener('hashchange', render);
  chrome(); render(); if(!adminPreview)loadManagedContent();
})();
