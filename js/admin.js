(function(){
'use strict';
var cfg=window.EP_ADMIN_CONFIG||{}, client=null, current=[];
var $=function(id){return document.getElementById(id)};
var labels={new:'جديد',reviewing:'قيد المراجعة',waiting_customer:'بانتظار العميل',accepted:'مقبول',in_progress:'قيد التنفيذ',completed:'مكتمل',rejected:'مرفوض'};
var services={reports:'تقارير وبحوث',projects:'مشاريع تخرج',sim:'محاكاة وتصميم',courses:'دورات وتدريب'};
function show(id){['setup','login','dashboard'].forEach(function(x){$(x).hidden=x!==id});$('logout').hidden=id!=='dashboard'}
function showAdminView(view){var requests=view==='requests',completed=view==='completed',reports=view==='reports',portfolio=view==='portfolio';$('requests-view').hidden=!requests;$('completed-view').hidden=!completed;$('reports-view').hidden=!reports;$('portfolio-view').hidden=!portfolio;[['tab-requests',requests],['tab-completed',completed],['tab-reports',reports],['tab-portfolio',portfolio]].forEach(function(x){$(x[0]).classList.toggle('active',x[1]);$(x[0]).setAttribute('aria-pressed',String(x[1]));});}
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
function clearWorkForm(){$('work-form').reset();$('wk-image-file').value='';$('work-id').value='';$('wk-sort').value='0';$('work-form').hidden=true;msg('work-message','');}
function renderPortfolioAdmin(){var root=$('portfolio-list');if(!portfolioRows.length){root.innerHTML='<div class="empty">لا توجد أعمال مضافة بعد. أضف أول عمل موثّق من هنا.</div>';return;}root.innerHTML=portfolioRows.map(function(w){return '<article class="catalog-item"><div><b>'+escapeHtml(w.title)+'</b><div class="meta">'+escapeHtml(portfolioCategories[w.category]||'عمل هندسي')+'</div><div class="meta">'+(w.is_published?'منشور في الموقع':'مسودة / مخفي')+'</div></div><div class="catalog-actions"><button type="button" class="secondary" data-work-edit="'+escapeHtml(w.id)+'">تعديل</button><button type="button" class="secondary" data-work-toggle="'+escapeHtml(w.id)+'">'+(w.is_published?'إخفاء':'نشر')+'</button><button type="button" class="danger" data-work-delete="'+escapeHtml(w.id)+'">حذف</button></div></article>';}).join('');}
async function loadPortfolioAdmin(){msg('work-message','جارٍ تحميل الأعمال…');var res=await client.from('portfolio_works').select('*').order('sort_order',{ascending:true}).order('created_at',{ascending:false}).limit(300);if(res.error){$('portfolio-list').innerHTML='<div class="empty">تعذر تحميل الأعمال. تأكد من تنفيذ supabase/portfolio-works.sql.</div>';msg('work-message','');return;}portfolioRows=res.data||[];renderPortfolioAdmin();msg('work-message','');}
$('new-work').onclick=function(){clearWorkForm();$('work-form').hidden=false;$('wk-title').focus();};$('cancel-work').onclick=clearWorkForm;
$('work-form').addEventListener('submit',async function(e){e.preventDefault();var payload,btn=$('work-form').querySelector('[type=submit]'),id=$('work-id').value;btn.disabled=true;msg('work-message','جارٍ تجهيز العمل…');try{var file=$('wk-image-file').files[0];if(file){var uploadedUrl=await uploadPortfolioImage(file);$('wk-image').value=uploadedUrl;}payload=workPayload();}catch(err){btn.disabled=false;msg('work-message','تعذر تجهيز العمل: '+(err.message||'خطأ غير معروف'));return;}if(!payload.title){btn.disabled=false;msg('work-message','أدخل عنوان العمل.');return;}msg('work-message','جارٍ حفظ العمل…');var res=id?await client.from('portfolio_works').update(payload).eq('id',id):await client.from('portfolio_works').insert(payload);btn.disabled=false;if(res.error){msg('work-message','تعذر الحفظ: '+res.error.message);return;}clearWorkForm();await loadPortfolioAdmin();msg('work-message','تم حفظ العمل.');});
$('portfolio-list').addEventListener('click',async function(e){var edit=e.target.closest('[data-work-edit]'),toggle=e.target.closest('[data-work-toggle]'),del=e.target.closest('[data-work-delete]');if(edit){var w=portfolioRows.find(function(x){return x.id===edit.dataset.workEdit;});if(!w)return;$('work-id').value=w.id;$('wk-title').value=w.title;$('wk-category').value=String(w.category);$('wk-description').value=w.description||'';$('wk-image').value=w.image_url||'';$('wk-image-file').value='';$('wk-sort').value=w.sort_order||0;$('wk-published').checked=!!w.is_published;$('work-form').hidden=false;$('wk-title').focus();return;}if(toggle){var row=portfolioRows.find(function(x){return x.id===toggle.dataset.workToggle;});if(!row)return;var tr=await client.from('portfolio_works').update({is_published:!row.is_published,updated_at:new Date().toISOString()}).eq('id',row.id);if(tr.error){msg('work-message','تعذر تغيير حالة النشر: '+tr.error.message);return;}await loadPortfolioAdmin();return;}if(del){if(!window.confirm('حذف هذا العمل نهائياً من معرض أعمالنا؟'))return;var dr=await client.from('portfolio_works').delete().eq('id',del.dataset.workDelete);if(dr.error){msg('work-message','تعذر الحذف: '+dr.error.message);return;}await loadPortfolioAdmin();}});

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
show('dashboard');await load();await loadReports();await loadPortfolioAdmin();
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
$('tab-requests').onclick=function(){showAdminView('requests')};$('tab-completed').onclick=function(){showAdminView('completed')};$('tab-reports').onclick=function(){showAdminView('reports')};$('tab-portfolio').onclick=function(){showAdminView('portfolio')};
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