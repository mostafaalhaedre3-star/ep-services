(function(){
'use strict';
var cfg=window.EP_ADMIN_CONFIG||{}, client=null, current=[];
var $=function(id){return document.getElementById(id)};
var labels={new:'جديد',reviewing:'قيد المراجعة',waiting_customer:'بانتظار العميل',accepted:'مقبول',in_progress:'قيد التنفيذ',completed:'مكتمل',rejected:'مرفوض'};
var services={reports:'تقارير وبحوث',projects:'مشاريع تخرج',sim:'محاكاة وتصميم',courses:'دورات وتدريب'};
function show(id){['setup','login','dashboard'].forEach(function(x){$(x).hidden=x!==id});$('logout').hidden=id!=='dashboard'}
function showAdminView(view){var requests=view==='requests',completed=view==='completed',reports=view==='reports',portfolio=view==='portfolio',content=view==='content';$('requests-view').hidden=!requests;$('completed-view').hidden=!completed;$('reports-view').hidden=!reports;$('portfolio-view').hidden=!portfolio;$('content-view').hidden=!content;[['tab-requests',requests],['tab-completed',completed],['tab-reports',reports],['tab-portfolio',portfolio],['tab-content',content]].forEach(function(x){$(x[0]).classList.toggle('active',x[1]);$(x[0]).setAttribute('aria-pressed',String(x[1]));});}
function msg(id,s){$(id).textContent=s||''}
function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function date(s){return s?new Date(s).toLocaleString('ar-IQ',{dateStyle:'medium',timeStyle:'short'}):'—'}
function phoneLink(s){var n=String(s||'').replace(/\D/g,'');if(n.indexOf('00')===0)n=n.slice(2);if(n.indexOf('0')===0)n='964'+n.slice(1);else if(n.indexOf('964')!==0&&n.indexOf('7')===0)n='964'+n;return n}
function csvCell(v){var s=String(v==null?'':v).replace(/\r?\n/g,' ');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function exportCsv(rows){var heads=['رقم الطلب','تاريخ الاستلام','الاسم','الهاتف','البريد','الخدمة','التخصص','العنوان','الوصف','الرقم الجامعي','المرحلة والشعبة','نوع الدراسة','الإضافات المطلوبة','البرنامج','الموعد','الحالة','ملاحظات الإدارة'];var data=rows.map(function(r){return [r.request_number,r.created_at,r.customer_name,r.phone,r.email,services[r.service_type]||r.service_type,r.academic_specialization,r.request_title,r.description,r.university_id,r.student_section,r.study_type,r.custom_requirements,r.software,r.deadline,labels[r.status]||r.status,r.admin_notes]});var csv='\uFEFF'+[heads].concat(data).map(function(row){return row.map(csvCell).join(',')}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep-services-requests-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}

function stats(rows){var total=rows.length, fresh=rows.filter(x=>x.status==='new').length, active=rows.filter(x=>['reviewing','accepted','in_progress','waiting_customer'].includes(x.status)).length, done=rows.filter(x=>x.status==='completed').length;$('stats').innerHTML=[['كل الطلبات',total],['جديدة',fresh],['قيد المتابعة',active],['مكتملة',done]].map(x=>'<div class="stat"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>').join('')}
function filteredRows(){var q=$('search').value.trim().toLowerCase(),st=$('status-filter').value,sv=$('service-filter').value;return current.filter(function(r){return r.status!=='completed'&&(!st||r.status===st)&&(!sv||r.service_type===sv)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization,r.description,r.software,r.admin_notes,r.university_id,r.student_section,r.custom_requirements].join(' ').toLowerCase().includes(q))})}
function render(){
var rows=filteredRows();
$('result-count').textContent='عرض '+rows.length+' من '+current.filter(function(x){return x.status!=='completed'}).length+' طلب غير مكتمل';
if(!rows.length){$('request-list').innerHTML='<div class="empty">لا توجد طلبات مطابقة حالياً.</div>';return}
$('request-list').innerHTML=rows.map(function(r){
var options=Object.keys(labels).map(function(k){return '<option value="'+k+'"'+(r.status===k?' selected':'')+'>'+labels[k]+'</option>'}).join('');
var files=(r.request_files||[]).map(function(f){return '<a href="#" data-file="'+escapeHtml(f.storage_path)+'" data-name="'+escapeHtml(f.original_name)+'">'+escapeHtml(f.original_name)+'</a>'}).join('');
var wa=phoneLink(r.phone),customerLink=wa?'<a class="customer-wa" href="https://wa.me/'+escapeHtml(wa)+'" target="_blank" rel="noopener noreferrer">فتح محادثة واتساب</a>':'';
return '<article class="request" data-id="'+r.id+'"><div class="request-top"><div><div class="meta request-number">رقم الطلب: '+escapeHtml(r.request_number==null?'—':r.request_number)+'</div><h2>'+escapeHtml(r.request_title)+'</h2><div class="meta">'+escapeHtml(r.customer_name)+' · '+escapeHtml(r.phone)+' · '+date(r.created_at)+' · '+customerLink+'</div></div><span class="pill '+r.status+'">'+labels[r.status]+'</span></div><div class="details">'+escapeHtml(services[r.service_type]||r.service_type)+' · '+escapeHtml(r.academic_specialization)+'\n'+escapeHtml(r.description)+'</div><div class="meta">البريد: '+escapeHtml(r.email||'—')+' · البرنامج: '+escapeHtml(r.software||'—')+' · الموعد: '+escapeHtml(r.deadline||'—')+'</div>'+(r.university_id||r.student_section||r.study_type||r.custom_requirements?'<div class="details">'+(r.university_id?'الرقم الجامعي: '+escapeHtml(r.university_id)+'\n':'')+(r.student_section?'المرحلة والشعبة: '+escapeHtml(r.student_section)+'\n':'')+(r.study_type?'نوع الدراسة: '+escapeHtml(r.study_type==='morning'?'صباحية':r.study_type==='evening'?'مسائية':'أخرى')+'\n':'')+(r.custom_requirements?'الإضافات المطلوبة: '+escapeHtml(r.custom_requirements):'')+'</div>':'')+(files?'<div class="files">'+files+'</div>':'')+'<div class="request-actions"><select class="new-status" aria-label="حالة الطلب">'+options+'</select><textarea class="notes" placeholder="ملاحظات داخلية للإدارة">'+escapeHtml(r.admin_notes||'')+'</textarea><button class="save">حفظ التغييرات</button></div></article>';
}).join('');
}
async function load(){
msg('dash-message','جارٍ تحميل الطلبات…');
var res=await client.from('service_requests').select('*,request_files(*)').order('created_at',{ascending:false}).limit(200);
if(res.error){msg('dash-message','تعذر تحميل الطلبات: '+res.error.message);return}
current=res.data||[];stats(current);render();await loadCompletedWorks();msg('dash-message','');
}

var completedRegistry=[];
function completedSearchRows(){
 var q=$('search').value.trim().toLowerCase(),sv=$('service-filter').value;
 return current.filter(function(r){return r.status==='completed'&&(!sv||r.service_type===sv)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization,r.description,r.admin_notes].join(' ').toLowerCase().includes(q));});
}
async function loadCompletedWorks(){
 var root=$('completed-list'),rows=current.filter(function(r){return r.status==='completed';});
 msg('completed-message','جارٍ تحميل سجل الأعمال المكتملة…');
 if(!rows.length){completedRegistry=[];root.innerHTML='<div class="empty">لا توجد أعمال مكتملة حتى الآن.</div>';$('completed-count').textContent='0 عمل مكتمل';msg('completed-message','');return;}
 var ids=rows.map(function(r){return r.id;});
 var wr=await client.from('work_registry').select('id,registry_number,title,service_request_id,created_at').in('service_request_id',ids);
 if(wr.error){completedRegistry=[];msg('completed-message','تعذر تحميل أرقام توثيق الأعمال: '+wr.error.message);}
 else{completedRegistry=wr.data||[];msg('completed-message','');}
 renderCompletedWorks();
}
function renderCompletedWorks(){
 var rows=completedSearchRows(),root=$('completed-list');
 $('completed-count').textContent='عرض '+rows.length+' من '+current.filter(function(r){return r.status==='completed';}).length+' عمل مكتمل';
 if(!rows.length){root.innerHTML='<div class="empty">لا توجد أعمال مكتملة مطابقة للبحث.</div>';return;}
 root.innerHTML=rows.map(function(r){
  var work=completedRegistry.find(function(w){return w.service_request_id===r.id;});
  var files=(r.request_files||[]).map(function(f){return '<a href="#" data-file="'+escapeHtml(f.storage_path)+'" data-name="'+escapeHtml(f.original_name)+'">'+escapeHtml(f.original_name)+'</a>';}).join('');
  var ref=work?'رقم العمل: EP-W-'+String(work.registry_number).padStart(6,'0'):'رقم التوثيق: بانتظار التسجيل';
  return '<article class="request completed-request"><div class="request-top"><div><div class="meta request-number">'+ref+'</div><h2>'+escapeHtml(r.request_title)+'</h2><div class="meta">رقم الطلب: '+escapeHtml(r.request_number==null?'—':r.request_number)+' · '+escapeHtml(r.customer_name)+' · '+escapeHtml(r.phone)+' · أُنجز في: '+date(work?work.created_at:(r.updated_at||r.created_at))+'</div></div><span class="pill completed">مكتمل</span></div><div class="details">'+escapeHtml(services[r.service_type]||r.service_type)+' · '+escapeHtml(r.academic_specialization)+'\\n'+escapeHtml(r.description)+'</div>'+(r.admin_notes?'<div class="meta">ملاحظات الإدارة: '+escapeHtml(r.admin_notes)+'</div>':'')+(files?'<div class="files">'+files+'</div>':'')+'</article>';
 }).join('');
}
var reportRows=[];
function reportVal(id){return $(id).value.trim()}
function reportPayload(){return {
 slug:reportVal('rp-slug').toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,''),
 title:reportVal('rp-title'),university:reportVal('rp-university'),college:reportVal('rp-college'),
 department:reportVal('rp-department'),course:reportVal('rp-course'),lecturer:reportVal('rp-lecturer'),
 stage:reportVal('rp-stage'),description:reportVal('rp-description'),outline:reportVal('rp-outline'),
 pages:$('rp-pages').value?Number($('rp-pages').value):null,language:$('rp-language').value,
 base_price:Number($('rp-price').value||0),currency:$('rp-currency').value,
 estimated_days:$('rp-days').value?Number($('rp-days').value):null,
 preview_image_url:reportVal('rp-image')||null,is_published:$('rp-published').checked,
 sort_order:Number($('rp-sort').value||0),updated_at:new Date().toISOString()
};}
function clearReportForm(){ $('report-form').reset();$('report-id').value='';$('rp-price').value='0';$('rp-sort').value='0';$('rp-slug').dataset.edited='';$('report-form').hidden=true;msg('report-message',''); }
function renderReports(){
 var root=$('catalog-list');
 if(!reportRows.length){root.innerHTML='<div class="empty">لا توجد مواضيع بعد. أضف أول موضوع من النموذج أعلاه.</div>';return;}
 root.innerHTML=reportRows.map(function(r){return '<article class="catalog-item"><div><b>'+escapeHtml(r.title)+'</b><div class="meta">'+escapeHtml([r.university,r.department,r.course,r.lecturer,r.stage].filter(Boolean).join(' · '))+'</div><div class="meta">السعر: '+escapeHtml(r.base_price)+' '+(r.currency==='USD'?'USD':'د.ع')+' · '+(r.is_published?'منشور':'مسودة')+'</div></div><div class="catalog-actions"><button type="button" class="secondary" data-report-edit="'+escapeHtml(r.id)+'">تعديل</button><button type="button" class="secondary" data-report-toggle="'+escapeHtml(r.id)+'">'+(r.is_published?'إلغاء النشر':'نشر')+'</button><button type="button" class="danger" data-report-delete="'+escapeHtml(r.id)+'">حذف</button></div></article>';}).join('');
}
async function loadReports(){
 msg('report-message','جارٍ تحميل مكتبة التقارير…');
 var res=await client.from('ready_reports').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:false}).limit(300);
 if(res.error){msg('report-message','تعذر تحميل المكتبة. تأكد من تنفيذ ملف supabase/ready-reports.sql.');$('catalog-list').innerHTML='<div class="empty">لم يتم تفعيل قاعدة بيانات مكتبة التقارير بعد.</div>';return;}
 reportRows=res.data||[];renderReports();msg('report-message','');
}
$('new-report').onclick=function(){clearReportForm();$('report-form').hidden=false;$('rp-title').focus();};
$('cancel-report').onclick=clearReportForm;
$('rp-title').addEventListener('input',function(){if(!$('report-id').value||!$('rp-slug').dataset.edited){$('rp-slug').value=this.value.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');}});
$('rp-slug').addEventListener('input',function(){this.dataset.edited='1';});
$('report-form').addEventListener('submit',async function(e){
 e.preventDefault();var payload=reportPayload(),id=$('report-id').value;
 if(!payload.title){msg('report-message','أدخل عنوان التقرير.');return;}if(!payload.slug){payload.slug='report-'+Date.now();$('rp-slug').value=payload.slug;}
 var btn=$('report-form').querySelector('[type=submit]');btn.disabled=true;msg('report-message','جارٍ حفظ بيانات التقرير…');
 var res=id?await client.from('ready_reports').update(payload).eq('id',id):await client.from('ready_reports').insert(payload);
 btn.disabled=false;
 if(res.error){msg('report-message','تعذر الحفظ: '+res.error.message);return;}
 clearReportForm();await loadReports();msg('report-message','تم حفظ بيانات التقرير بنجاح.');
});
$('catalog-list').addEventListener('click',async function(e){
 var edit=e.target.closest('[data-report-edit]'),toggle=e.target.closest('[data-report-toggle]'),del=e.target.closest('[data-report-delete]');
 if(edit){var r=reportRows.find(function(x){return x.id===edit.dataset.reportEdit;});if(!r)return;
 $('report-id').value=r.id;[['title','title'],['slug','slug'],['university','university'],['college','college'],['department','department'],['course','course'],['lecturer','lecturer'],['stage','stage'],['pages','pages'],['price','base_price'],['currency','currency'],['language','language'],['days','estimated_days'],['sort','sort_order'],['image','preview_image_url'],['description','description'],['outline','outline']].forEach(function(pair){$('rp-'+pair[0]).value=r[pair[1]]==null?'':r[pair[1]];});
 $('rp-published').checked=!!r.is_published;$('rp-slug').dataset.edited='1';$('report-form').hidden=false;$('rp-title').focus();return;}
 if(toggle){var row=reportRows.find(function(x){return x.id===toggle.dataset.reportToggle;});if(!row)return;var tr=await client.from('ready_reports').update({is_published:!row.is_published,updated_at:new Date().toISOString()}).eq('id',row.id);if(tr.error){msg('report-message','تعذر تغيير حالة النشر: '+tr.error.message);return;}await loadReports();return;}
 if(del){if(!window.confirm('هل أنت متأكد من حذف هذا الموضوع من المكتبة؟'))return;var dr=await client.from('ready_reports').delete().eq('id',del.dataset.reportDelete);if(dr.error){msg('report-message','تعذر الحذف: '+dr.error.message);return;}await loadReports();}
});


var portfolioRows=[],portfolioCategories=['تقارير أكاديمية','مشاريع كهربائية','مشاريع إلكترونية','محاكاة هندسية','تصاميم فنية'];
function workPayload(){var image=$('wk-image').value.trim();if(image&&!/^https:\/\//i.test(image))throw new Error('رابط الصورة يجب أن يبدأ بـ HTTPS.');return {title:$('wk-title').value.trim(),category:Number($('wk-category').value),description:$('wk-description').value.trim(),image_url:image||null,sort_order:Number($('wk-sort').value||0),is_published:$('wk-published').checked,updated_at:new Date().toISOString()};}
async function uploadPortfolioImage(file){if(!file)return null;if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WEBP.');if(file.size>8*1024*1024)throw new Error('حجم الصورة أكبر من 8MB.');var safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-100),path=Date.now()+'-'+safe;var up=await client.storage.from('ep-portfolio-images').upload(path,file,{upsert:false,contentType:file.type,cacheControl:'31536000'});if(up.error)throw up.error;var pub=client.storage.from('ep-portfolio-images').getPublicUrl(path);if(!pub.data||!pub.data.publicUrl)throw new Error('تعذر إنشاء رابط الصورة العام.');return pub.data.publicUrl;}
async function uploadSiteImage(file,prefix){if(!file)return null;return uploadPortfolioImage(new File([file],prefix+'-'+file.name,{type:file.type}));}
function clearWorkForm(){$('work-form').reset();$('wk-image-file').value='';$('work-id').value='';$('wk-sort').value='0';$('work-form').hidden=true;msg('work-message','');}
function renderPortfolioAdmin(){var root=$('portfolio-list');if(!portfolioRows.length){root.innerHTML='<div class="empty">لا توجد أعمال مضافة بعد. أضف أول عمل موثّق من هنا.</div>';return;}root.innerHTML=portfolioRows.map(function(w){return '<article class="catalog-item"><div><b>'+escapeHtml(w.title)+'</b><div class="meta">'+escapeHtml(portfolioCategories[w.category]||'عمل هندسي')+'</div><div class="meta">'+(w.is_published?'منشور في الموقع':'مسودة / مخفي')+'</div></div><div class="catalog-actions"><button type="button" class="secondary" data-work-edit="'+escapeHtml(w.id)+'">تعديل</button><button type="button" class="secondary" data-work-toggle="'+escapeHtml(w.id)+'">'+(w.is_published?'إخفاء':'نشر')+'</button><button type="button" class="danger" data-work-delete="'+escapeHtml(w.id)+'">حذف</button></div></article>';}).join('');}
async function loadPortfolioAdmin(){msg('work-message','جارٍ تحميل الأعمال…');var res=await client.from('portfolio_works').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:false}).limit(300);if(res.error){$('portfolio-list').innerHTML='<div class="empty">تعذر تحميل الأعمال. تأكد من تنفيذ supabase/portfolio-works.sql.</div>';msg('work-message','');return;}portfolioRows=res.data||[];renderPortfolioAdmin();msg('work-message','');}
$('new-work').onclick=function(){clearWorkForm();$('work-form').hidden=false;$('wk-title').focus();};$('cancel-work').onclick=clearWorkForm;
$('work-form').addEventListener('submit',async function(e){e.preventDefault();var payload,btn=$('work-form').querySelector('[type=submit]'),id=$('work-id').value;btn.disabled=true;msg('work-message','جارٍ تجهيز العمل…');try{var file=$('wk-image-file').files[0];if(file){var uploadedUrl=await uploadPortfolioImage(file);$('wk-image').value=uploadedUrl;}payload=workPayload();}catch(err){btn.disabled=false;msg('work-message','تعذر تجهيز العمل: '+(err.message||'خطأ غير معروف'));return;}if(!payload.title){btn.disabled=false;msg('work-message','أدخل عنوان العمل.');return;}msg('work-message','جارٍ حفظ العمل…');var res=id?await client.from('portfolio_works').update(payload).eq('id',id):await client.from('portfolio_works').insert(payload);btn.disabled=false;if(res.error){msg('work-message','تعذر الحفظ: '+res.error.message);return;}clearWorkForm();await loadPortfolioAdmin();msg('work-message','تم حفظ العمل.');});
$('portfolio-list').addEventListener('click',async function(e){var edit=e.target.closest('[data-work-edit]'),toggle=e.target.closest('[data-work-toggle]'),del=e.target.closest('[data-work-delete]');if(edit){var w=portfolioRows.find(function(x){return x.id===edit.dataset.workEdit;});if(!w)return;$('work-id').value=w.id;$('wk-title').value=w.title;$('wk-category').value=String(w.category);$('wk-description').value=w.description||'';$('wk-image').value=w.image_url||'';$('wk-image-file').value='';$('wk-sort').value=w.sort_order||0;$('wk-published').checked=!!w.is_published;$('work-form').hidden=false;$('wk-title').focus();return;}if(toggle){var row=portfolioRows.find(function(x){return x.id===toggle.dataset.workToggle;});if(!row)return;var tr=await client.from('portfolio_works').update({is_published:!row.is_published,updated_at:new Date().toISOString()}).eq('id',row.id);if(tr.error){msg('work-message','تعذر تغيير حالة النشر: '+tr.error.message);return;}await loadPortfolioAdmin();return;}if(del){if(!window.confirm('حذف هذا العمل نهائياً من معرض أعمالنا؟'))return;var dr=await client.from('portfolio_works').delete().eq('id',del.dataset.workDelete);if(dr.error){msg('work-message','تعذر الحذف: '+dr.error.message);return;}await loadPortfolioAdmin();}});



async function loadSiteSettingsAdmin(){var r=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(r.error){msg('settings-message','تعذر تحميل إعدادات التواصل.');return;}var v=r.data&&r.data.settings||{};$('set-brand-name').value=v.brandName||'EP Services';$('set-site-title').value=v.siteTitle||'EP Services | الخدمات الأكاديمية والهندسية';$('set-site-description').value=v.siteDescription||'منصة مستقلة للخدمات الأكاديمية والهندسية.';$('set-logo-url').value=v.logoUrl||'';$('set-logo-file').value='';$('set-whatsapp').value=v.whatsapp||'9647838455282';$('set-phone').value=v.phoneDisplay||'07838455282';$('set-telegram').value=v.telegram||'https://t.me/t_electricpulse';var social={};(v.socials||[]).forEach(function(x){social[x.name]=x.url||'';});$('set-facebook').value=social.Facebook||'';$('set-instagram').value=social.Instagram||'';$('set-youtube').value=social.YouTube||'';$('set-ep-telegram').value=social['Electric Pulse Telegram']||'https://t.me/t_electricpulse';$('set-services-telegram').value=social['EP Services Telegram']||'https://t.me/EPservicces';sendContentPreview();}
$('settings-form').addEventListener('submit',async function(e){e.preventDefault();var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('settings-message','جارٍ حفظ الإعدادات…');var v={brandName:$('set-brand-name').value.trim(),siteTitle:$('set-site-title').value.trim(),siteDescription:$('set-site-description').value.trim(),logoUrl:$('set-logo-url').value.trim(),whatsapp:$('set-whatsapp').value.replace(/\\D/g,''),phoneDisplay:$('set-phone').value.trim(),telegram:$('set-telegram').value.trim(),socials:[{name:'Facebook',url:$('set-facebook').value.trim()},{name:'Instagram',url:$('set-instagram').value.trim()},{name:'YouTube',url:$('set-youtube').value.trim()},{name:'Electric Pulse Telegram',url:$('set-ep-telegram').value.trim()},{name:'EP Services Telegram',url:$('set-services-telegram').value.trim()}]};try{var logoFile=$('set-logo-file').files[0];if(logoFile)v.logoUrl=await uploadSiteImage(logoFile,'logo');}catch(err){btn.disabled=false;msg('settings-message','تعذر رفع الشعار: '+(err.message||'خطأ غير معروف'));return;}if(v.logoUrl&&!/^https:\/\//i.test(v.logoUrl)){btn.disabled=false;msg('settings-message','رابط الشعار يجب أن يبدأ بـ HTTPS.');return;}if(v.whatsapp.length<10){btn.disabled=false;msg('settings-message','أدخل رقم واتساب دولياً بصورة صحيحة.');return;}var r=await client.from('site_settings').upsert({id:1,settings:v,updated_at:new Date().toISOString()},{onConflict:'id'});btn.disabled=false;if(r.error){msg('settings-message','تعذر الحفظ: '+r.error.message);return;}msg('settings-message','تم حفظ إعدادات الموقع.');$('set-logo-file').value='';sendContentPreview();});
var CONTENT_SECTIONS=[{"key":"home","title":"الرئيسية","fields":[["hero.h","عنوان الواجهة","text"],["hero.s","وصف الواجهة","textarea"],["hero.b1","زر استكشاف الخدمات","text"],["hero.b2","زر تقديم الطلب","text"],["intro.h","عنوان المقدمة","text"],["intro.p","نص المقدمة","textarea"],["why.h","عنوان لماذا نحن","text"],["why.i","مميزاتنا (عنوان | وصف لكل سطر)","pairs"],["cta.h","عنوان الدعوة للتواصل","text"],["cta.p","وصف الدعوة للتواصل","textarea"]]},{"key":"about","title":"من نحن","fields":[["about.h","عنوان الصفحة","text"],["about.p","المقدمة","textarea"],["about.vis.0","عنوان الرؤية","text"],["about.vis.1","وصف الرؤية","textarea"],["about.mis.0","عنوان الرسالة","text"],["about.mis.1","وصف الرسالة","textarea"],["about.val.0","عنوان القيم","text"],["about.val.1","القيم (كل قيمة بسطر)","lines"],["about.com.0","عنوان الجودة","text"],["about.com.1","نص الجودة","textarea"],["about.link","ملاحظة ارتباط العلامة","textarea"]]},{"key":"services","title":"الخدمات","fields":[["nav.services","اسم قسم الخدمات في القائمة","text"],["services.0.t","التقارير: الاسم","text"],["services.0.d","التقارير: الوصف","textarea"],["services.0.inc","التقارير: ما تتضمنه (كل بند بسطر)","lines"],["services.0.need","التقارير: المطلوب من العميل (كل بند بسطر)","lines"],["services.0.n","التقارير: ملاحظة","textarea"],["services.1.t","المشاريع: الاسم","text"],["services.1.d","المشاريع: الوصف","textarea"],["services.1.inc","المشاريع: ما تتضمنه (كل بند بسطر)","lines"],["services.1.need","المشاريع: المطلوب (كل بند بسطر)","lines"],["services.1.n","المشاريع: ملاحظة","textarea"],["services.2.t","المحاكاة: الاسم","text"],["services.2.d","المحاكاة: الوصف","textarea"],["services.2.inc","المحاكاة: ما تتضمنه (كل بند بسطر)","lines"],["services.2.need","المحاكاة: المطلوب (كل بند بسطر)","lines"],["services.2.n","المحاكاة: ملاحظة","textarea"],["services.3.t","الدورات: الاسم","text"],["services.3.d","الدورات: الوصف","textarea"],["services.3.inc","الدورات: ما تتضمنه (كل بند بسطر)","lines"],["services.3.need","الدورات: المطلوب (كل بند بسطر)","lines"],["services.3.n","الدورات: ملاحظة","textarea"],["ui.scope","ملاحظة نطاق الخدمات","textarea"]]},{"key":"process","title":"آلية العمل","fields":[["flow.h","عنوان القسم","text"],["flow.s","خطوات العمل (عنوان | وصف لكل سطر)","pairs"],["preflight.h","عنوان قبل تقديم الطلب","text"],["preflight.i","إرشادات قبل الطلب (عنوان | وصف لكل سطر)","pairs"]]},{"key":"portfolio","title":"أعمالنا","fields":[["port.h","عنوان صفحة الأعمال","text"],["port.p","مقدمة صفحة الأعمال","textarea"],["port.empty","رسالة المعرض الفارغ","textarea"],["port.ph","النص البديل لعنوان العمل","text"],["port.phd","الوصف البديل للعمل","textarea"],["port.cats","أسماء تصنيفات المعرض (كل تصنيف بسطر وبنفس الترتيب)","lines"]]},{"key":"reports","title":"مكتبة التقارير","fields":[["reports.h","عنوان المكتبة","text"],["reports.p","وصف المكتبة","textarea"],["reports.search","عنوان مربع البحث","text"],["reports.empty","رسالة عدم وجود تقارير","textarea"],["reports.noMatch","رسالة عدم وجود نتائج","textarea"],["reports.orderIntro","وصف طلب النسخة الخاصة","textarea"]]},{"key":"request","title":"نموذج الطلب","fields":[["f.h","عنوان النموذج","text"],["f.intro","مقدمة النموذج","textarea"],["f.pre","نص اختيار الخدمة","text"],["f.send","زر الإرسال","text"],["f.note","ملاحظة الخصوصية والرفع","textarea"],["f.hint","أنواع الملفات والحدود","textarea"],["f.l.name","حقل الاسم","text"],["f.l.phone","حقل الهاتف","text"],["f.l.email","حقل البريد","text"],["f.l.service","حقل الخدمة","text"],["f.l.spec","حقل التخصص","text"],["f.l.title","حقل العنوان","text"],["f.l.desc","حقل الوصف","text"],["f.l.soft","حقل البرنامج","text"],["f.l.date","حقل الموعد","text"],["f.l.files","حقل الملفات","text"]]},{"key":"faq","title":"الأسئلة الشائعة","fields":[["faq.h","عنوان الصفحة","text"],["faq.i","الأسئلة والأجوبة (السؤال | الجواب لكل سطر)","pairs"]]},{"key":"contact","title":"التواصل","fields":[["contact.h","عنوان الصفحة","text"],["contact.p","الوصف","textarea"],["contact.wa","زر واتساب","text"],["contact.tg","زر تيليغرام","text"],["contact.soc","عنوان حسابات التواصل","text"],["contact.req","زر تقديم الطلب","text"]]},{"key":"legal","title":"الخصوصية والشروط","fields":[["privacy.h","عنوان سياسة الخصوصية","text"],["privacy.p","مقدمة سياسة الخصوصية","textarea"],["privacy.sections","فقرات الخصوصية (العنوان | النص لكل سطر)","pairs"],["terms.h","عنوان الشروط","text"],["terms.p","مقدمة الشروط","textarea"],["terms.sections","فقرات الشروط (العنوان | النص لكل سطر)","pairs"]]},{"key":"footer","title":"القائمة والتذييل","fields":[["nav.home","اسم الرئيسية","text"],["nav.about","اسم من نحن","text"],["nav.services","اسم الخدمات","text"],["nav.reports","اسم مكتبة التقارير","text"],["nav.portfolio","اسم أعمالنا","text"],["nav.request","اسم تقديم الطلب","text"],["nav.contact","اسم التواصل","text"],["nav.faq","اسم الأسئلة الشائعة","text"],["foot.assoc","النص التعريفي بالتذييل","textarea"],["foot.rights","عبارة الحقوق","text"],["tag","العبارة التعريفية","text"]]}]
var contentLocale='ar',contentWorking={},contentSaved={},contentActive='home';
function contentGet(obj,path){return path.split('.').reduce(function(v,k){return v==null?undefined:v[k];},obj);}
function contentSet(obj,path,value){var p=path.split('.'),last=p.pop(),at=obj;for(var i=0;i<p.length;i++){var k=p[i];if(at[k]==null||typeof at[k]!=='object')at[k]=/^[0-9]+$/.test(p[i+1]||'')?[]:{};at=at[k];}at[last]=value;}
function contentEscape(v){return escapeHtml(v==null?'':v);}
function contentText(v,type){if(type==='pairs')return (v||[]).map(function(x){return (x[0]||'')+' | '+(x[1]||'');}).join('\n');if(type==='lines')return (v||[]).join('\\n');return v==null?'':String(v);}
function contentParse(v,type){if(type==='pairs')return v.split(/\r?\n/).map(function(x){var i=x.indexOf('|');return i<0?[x.trim(),'']:[x.slice(0,i).trim(),x.slice(i+1).trim()];}).filter(function(x){return x[0]||x[1];});if(type==='lines')return v.split(/\\r?\\n/).map(function(x){return x.trim();}).filter(Boolean);return v;}
function contentClone(v){return JSON.parse(JSON.stringify(v));}
function renderContentTabs(){var root=$('content-tabs');root.innerHTML=CONTENT_SECTIONS.map(function(s){return '<button type="button" class="admin-tab '+(s.key===contentActive?'active':'')+'" data-content-tab="'+s.key+'" aria-pressed="'+(s.key===contentActive)+'">'+s.title+'</button>';}).join('');}
function renderContentFields(){var section=CONTENT_SECTIONS.find(function(s){return s.key===contentActive;});$('content-fields').innerHTML=section.fields.map(function(f){var val=contentText(contentGet(contentWorking,f[0]),f[2]);return '<label class="content-field">'+contentEscape(f[1])+(f[2]==='textarea'||f[2]==='pairs'||f[2]==='lines'?'<textarea data-content-path="'+f[0]+'" data-content-type="'+f[2]+'" rows="'+(f[2]==='pairs'?7:4)+'">'+contentEscape(val)+'</textarea>':'<input data-content-path="'+f[0]+'" data-content-type="'+f[2]+'" value="'+contentEscape(val)+'">')+'</label>';}).join('')+(contentActive==='portfolio'?'<div class="portfolio-shortcut"><b>إدارة محتويات المعرض والصور</b><p>أضف الأعمال الفعلية، ارفع صورها، عدّلها أو انشرها من شاشة إدارة الأعمال.</p><button id="content-manage-portfolio" type="button" class="secondary">فتح إدارة الأعمال والصور</button></div>':'');}
function contentLoadDefaults(){var base=window.EP_CONTENT&&window.EP_CONTENT[contentLocale];if(!base)throw new Error('تعذر تحميل النصوص الافتراضية.');contentWorking=contentClone(base);}
async function loadSiteContentAdmin(){contentLoadDefaults();var r=await client.from('site_content').select('content').eq('locale',contentLocale).maybeSingle();if(r.error){contentSaved=contentClone(contentWorking);renderContentTabs();renderContentFields();msg('content-message','تعذر قراءة المحتوى. نفّذ ملف supabase/site-content.sql أولاً.');sendContentPreview();return;}if(r.data&&r.data.content)contentWorking=mergeContent(contentWorking,r.data.content);contentSaved=contentClone(contentWorking);renderContentTabs();renderContentFields();msg('content-message','');sendContentPreview();}
function mergeContent(base,over){if(!over||typeof over!=='object')return base;Object.keys(over).forEach(function(k){if(over[k]&&typeof over[k]==='object'&&!Array.isArray(over[k])){base[k]=mergeContent(base[k]&&typeof base[k]==='object'?base[k]:{},over[k]);}else base[k]=over[k];});return base;}
$('content-locale').onchange=async function(){contentLocale=this.value;await loadSiteContentAdmin();};
$('content-tabs').addEventListener('click',function(e){var b=e.target.closest('[data-content-tab]');if(!b)return;contentActive=b.dataset.contentTab;renderContentTabs();renderContentFields();});
$('content-fields').addEventListener('input',function(e){var el=e.target;if(!el.dataset.contentPath)return;contentSet(contentWorking,el.dataset.contentPath,contentParse(el.value,el.dataset.contentType));sendContentPreview();});
$('content-reset').onclick=loadSiteContentAdmin;$('content-fields').addEventListener('click',function(e){if(e.target.id==='content-manage-portfolio')showAdminView('portfolio');});
$('content-form').addEventListener('submit',async function(e){e.preventDefault();var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('content-message','جارٍ حفظ المحتوى…');var r=await client.from('site_content').upsert({locale:contentLocale,content:contentWorking,updated_at:new Date().toISOString()},{onConflict:'locale'});btn.disabled=false;if(r.error){msg('content-message','تعذر الحفظ: '+r.error.message);return;}contentSaved=contentClone(contentWorking);msg('content-message','تم حفظ المحتوى بنجاح.');sendContentPreview();});


var previewTimer=null;
function previewSettings(){return {brandName:$('set-brand-name').value.trim(),siteTitle:$('set-site-title').value.trim(),siteDescription:$('set-site-description').value.trim(),logoUrl:$('set-logo-url').value.trim(),whatsapp:$('set-whatsapp').value.replace(/[^0-9]/g,''),phoneDisplay:$('set-phone').value.trim(),telegram:$('set-telegram').value.trim(),socials:[{name:'Facebook',url:$('set-facebook').value.trim()},{name:'Instagram',url:$('set-instagram').value.trim()},{name:'YouTube',url:$('set-youtube').value.trim()},{name:'Electric Pulse Telegram',url:$('set-ep-telegram').value.trim()},{name:'EP Services Telegram',url:$('set-services-telegram').value.trim()}]};}
function buildContentPreviewMap(){var out=[];CONTENT_SECTIONS.forEach(function(section){section.fields.forEach(function(field){var v=contentGet(contentWorking,field[0]);if(field[2]==='pairs'&&Array.isArray(v)){v.forEach(function(pair){(pair||[]).forEach(function(t){if(t)out.push({path:field[0],text:String(t)});});});}else if(field[2]==='lines'&&Array.isArray(v)){v.forEach(function(t){if(t)out.push({path:field[0],text:String(t)});});}else if(typeof v==='string'&&v.trim())out.push({path:field[0],text:v});});});return out;}
function sendContentPreview(){var frame=$('content-preview-frame');if(!frame||!frame.contentWindow)return;clearTimeout(previewTimer);previewTimer=setTimeout(function(){var data={type:'ep-content-preview',locale:contentLocale,content:contentWorking,settings:previewSettings(),map:buildContentPreviewMap()};try{frame.contentWindow.postMessage(data,window.location.origin);}catch(e){}},80);}
function focusContentPath(path,locale){if(locale&&locale!==contentLocale){contentLocale=locale;$('content-locale').value=locale;loadSiteContentAdmin().then(function(){focusContentPath(path,locale);});return;}var section=CONTENT_SECTIONS.find(function(s){return s.fields.some(function(f){return f[0]===path;});});if(!section)return;showAdminView('content');contentActive=section.key;renderContentTabs();renderContentFields();var el=$('content-fields').querySelector('[data-content-path="'+path+'"]');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();el.classList.add('content-field-focused');setTimeout(function(){el.classList.remove('content-field-focused');},1300);}}
$('content-preview-frame').src='./index.html?ep_admin_preview=1#/home';
$('content-preview-frame').addEventListener('load',sendContentPreview);
$('content-preview-route').onchange=function(){var frame=$('content-preview-frame');if(frame.contentWindow)frame.contentWindow.location.hash='#/'+this.value;sendContentPreview();};
$('preview-desktop').onclick=function(){$('preview-frame-wrap').classList.remove('preview-mobile');this.classList.add('active');$('preview-mobile').classList.remove('active');};
$('preview-mobile').onclick=function(){$('preview-frame-wrap').classList.add('preview-mobile');this.classList.add('active');$('preview-desktop').classList.remove('active');};
$('content-fields').addEventListener('click',function(e){if(e.target.id==='content-manage-portfolio')showAdminView('portfolio');});
$('settings-form').addEventListener('input',sendContentPreview);
window.addEventListener('message',function(e){if(e.origin!==window.location.origin||e.source!==$('content-preview-frame').contentWindow||!e.data)return;if(e.data.type==='ep-preview-edit'){focusContentPath(e.data.path,e.data.locale);}else if(e.data.type==='ep-preview-setting'){showAdminView('content');$('set-logo-url').scrollIntoView({behavior:'smooth',block:'center'});$('set-logo-url').focus();}else if(e.data.type==='ep-preview-work'){var w=portfolioRows.find(function(x){return x.id===e.data.id;});if(!w)return;showAdminView('portfolio');$('work-id').value=w.id;$('wk-title').value=w.title;$('wk-category').value=String(w.category);$('wk-description').value=w.description||'';$('wk-image').value=w.image_url||'';$('wk-image-file').value='';$('wk-sort').value=w.sort_order||0;$('wk-published').checked=!!w.is_published;$('work-form').hidden=false;$('work-form').scrollIntoView({behavior:'smooth',block:'start'});}});

async function boot(){
if(!cfg.supabaseUrl||!cfg.publishableKey||!window.supabase){show('setup');return}
client=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey);
var session=await client.auth.getSession();
if(session.data.session){await verifyAdmin();return}
show('login');
}
async function verifyAdmin(){
var u=await client.auth.getUser();
if(!u.data.user){show('login');return}
var m=await client.from('admin_users').select('user_id').eq('user_id',u.data.user.id).maybeSingle();
if(m.error||!m.data){await client.auth.signOut();show('login');msg('login-message','هذا الحساب غير مخوّل للوصول إلى لوحة الإدارة.');return}
show('dashboard');await load();await loadReports();await loadPortfolioAdmin();await loadSiteContentAdmin();await loadSiteSettingsAdmin();
}
$('login-form').addEventListener('submit',async function(e){e.preventDefault();msg('login-message','جارٍ التحقق…');var r=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(r.error){msg('login-message','تعذر تسجيل الدخول. تحقق من البيانات أو إعداد الحساب.');return}await verifyAdmin()});
$('logout').onclick=async function(){await client.auth.signOut();show('login');msg('login-message','تم تسجيل الخروج.')};
$('refresh').onclick=load;$('search').oninput=function(){render();renderCompletedWorks()};$('status-filter').onchange=render;$('service-filter').onchange=function(){render();renderCompletedWorks()};$('completed-list').addEventListener('click',async function(e){
var file=e.target.closest('[data-file]');if(!file)return;e.preventDefault();
var tab=window.open('about:blank','_blank');if(!tab){msg('completed-message','اسمح بالنوافذ المنبثقة لفتح المرفق.');return;}
var r=await client.storage.from('ep-request-files').createSignedUrl(file.dataset.file,60);
if(r.error){tab.close();msg('completed-message','تعذر فتح الملف: '+r.error.message);return;}
tab.location.href=r.data.signedUrl;
});
$('completed-refresh').onclick=load;
$('tab-requests').onclick=function(){showAdminView('requests')};$('tab-completed').onclick=function(){showAdminView('completed')};$('tab-reports').onclick=function(){showAdminView('reports')};$('tab-portfolio').onclick=function(){showAdminView('portfolio')};$('tab-content').onclick=function(){showAdminView('content')};
$('export').onclick=function(){var rows=filteredRows();if(!rows.length){msg('dash-message','لا توجد طلبات لتصديرها.');return}exportCsv(rows);msg('dash-message','تم تجهيز ملف CSV للطلبات الظاهرة حسب البحث والتصفية.')};
async function ensureCompletedWork(requestId,requestRow){
var userResult=await client.auth.getUser();
if(userResult.error||!userResult.data||!userResult.data.user)throw userResult.error||new Error('انتهت جلسة الإدارة.');
var user=userResult.data.user,now=new Date().toISOString();
var types={reports:'report',projects:'graduation_project',sim:'simulation',courses:'other'};
var payload={service_request_id:requestId,title:String(requestRow.request_title||'عمل مكتمل').slice(0,240),work_type:types[requestRow.service_type]||'other',discipline:String(requestRow.academic_specialization||'').slice(0,160),language:'Other',abstract:String(requestRow.description||'').slice(0,5000),status:'registered',submitter_name:String(requestRow.customer_name||'').slice(0,200),submitter_contact:String(requestRow.phone||'').slice(0,200),created_by:user.id,registered_by:user.id,registered_at:now,updated_at:now};
var inserted=await client.from('work_registry').insert(payload).select('id,registry_number').single();
if(!inserted.error){
var event=await client.from('work_registry_events').insert({work_id:inserted.data.id,event_type:'created',details:{source:'service_request_completion',request_number:requestRow.request_number||null},actor_id:user.id});
if(event.error)throw new Error('تم إنشاء سجل العمل لكن تعذّر حفظ حدث التوثيق: '+event.error.message);
return inserted.data;
}
if(inserted.error.code==='23505'){
var existing=await client.from('work_registry').select('id,registry_number').eq('service_request_id',requestId).maybeSingle();
if(existing.error||!existing.data)throw existing.error||inserted.error;
return existing.data;
}
throw inserted.error;
}
$('request-list').addEventListener('click',async function(e){
var file=e.target.closest('[data-file]');if(file){e.preventDefault();var tab=window.open('about:blank','_blank');if(!tab){msg('dash-message','اسمح بالنوافذ المنبثقة لفتح المرفق.');return}var r=await client.storage.from('ep-request-files').createSignedUrl(file.dataset.file,60);if(r.error){tab.close();msg('dash-message','تعذر فتح الملف: '+r.error.message);return}tab.location.href=r.data.signedUrl;return}
var btn=e.target.closest('.save');if(!btn)return;
var card=btn.closest('.request'),id=card.dataset.id,row=current.find(function(x){return x.id===id}),nextStatus=card.querySelector('.new-status').value;btn.disabled=true;btn.textContent='جارٍ الحفظ…';
if(nextStatus==='rejected'&&row&&row.service_type==='reports'){if(!window.confirm('رفض هذا التقرير وحذفه نهائياً؟ سيتم حذف بيانات الطلب ومرفقاته من مساحة التخزين، ولا يمكن التراجع.')){btn.disabled=false;btn.textContent='حفظ التغييرات';return;}var paths=(row&&row.request_files||[]).map(function(file){return file.storage_path;});if(paths.length){var removed=await client.storage.from('ep-request-files').remove(paths);if(removed.error){msg('dash-message','تعذر حذف المرفقات؛ لم يُحذف الطلب: '+removed.error.message);btn.disabled=false;btn.textContent='حفظ التغييرات';return;}}var deleted=await client.from('service_requests').delete().eq('id',id);if(deleted.error){msg('dash-message','تعذر حذف الطلب: '+deleted.error.message);btn.disabled=false;btn.textContent='حفظ التغييرات';return;}msg('dash-message','تم رفض التقرير وحذفه نهائياً.');await load();return;}
var r=await client.from('service_requests').update({status:nextStatus,admin_notes:card.querySelector('.notes').value.trim()}).eq('id',id);
if(r.error){msg('dash-message','فشل حفظ التعديلات: '+r.error.message);btn.disabled=false;btn.textContent='حفظ التغييرات';return}
if(nextStatus==='completed'&&row){try{var work=await ensureCompletedWork(id,row);msg('dash-message','تم إتمام الطلب وتوثيق العمل تلقائياً بالرقم EP-W-'+String(work.registry_number).padStart(6,'0')+'.');}catch(err){msg('dash-message','تم إتمام الطلب، لكن تعذّر إنشاء سجل العمل تلقائياً: '+(err.message||'خطأ غير معروف')+'. أعد حفظ الطلب بعد معالجة المشكلة لإكمال التوثيق.');btn.disabled=false;btn.textContent='حفظ التغييرات';await load();return;}}
else{msg('dash-message','تم حفظ التعديلات.');}
await load();
});
boot().catch(function(){show('setup')});
})();