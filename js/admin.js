(function(){
'use strict';
var cfg=window.EP_ADMIN_CONFIG||{}, client=null, current=[];
var $=function(id){return document.getElementById(id)};
var labels={new:'جديد',reviewing:'قيد المراجعة',waiting_customer:'بانتظار العميل',accepted:'مقبول',in_progress:'قيد التنفيذ',completed:'مكتمل',rejected:'مرفوض'};
var services={reports:'تقارير وبحوث',projects:'مشاريع تخرج',sim:'محاكاة وتصميم',courses:'دورات وتدريب'};
function show(id){['setup','login','dashboard'].forEach(function(x){$(x).hidden=x!==id});$('logout').hidden=id!=='dashboard'}
function msg(id,s){$(id).textContent=s||''}
function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function date(s){return s?new Date(s).toLocaleString('ar-IQ',{dateStyle:'medium',timeStyle:'short'}):'—'}
function phoneLink(s){var n=String(s||'').replace(/\D/g,'');if(n.indexOf('00')===0)n=n.slice(2);if(n.indexOf('0')===0)n='964'+n.slice(1);else if(n.indexOf('964')!==0&&n.indexOf('7')===0)n='964'+n;return n}
function csvCell(v){var s=String(v==null?'':v).replace(/\r?\n/g,' ');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function exportCsv(rows){var heads=['رقم الطلب','تاريخ الاستلام','الاسم','الهاتف','البريد','الخدمة','التخصص','العنوان','الوصف','الرقم الجامعي','المرحلة والشعبة','نوع الدراسة','الإضافات المطلوبة','البرنامج','الموعد','الحالة','ملاحظات الإدارة'];var data=rows.map(function(r){return [r.request_number,r.created_at,r.customer_name,r.phone,r.email,services[r.service_type]||r.service_type,r.academic_specialization,r.request_title,r.description,r.university_id,r.student_section,r.study_type,r.custom_requirements,r.software,r.deadline,labels[r.status]||r.status,r.admin_notes]});var csv='\uFEFF'+[heads].concat(data).map(function(row){return row.map(csvCell).join(',')}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep-services-requests-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}

function stats(rows){var total=rows.length, fresh=rows.filter(x=>x.status==='new').length, active=rows.filter(x=>['reviewing','accepted','in_progress','waiting_customer'].includes(x.status)).length, done=rows.filter(x=>x.status==='completed').length;$('stats').innerHTML=[['كل الطلبات',total],['جديدة',fresh],['قيد المتابعة',active],['مكتملة',done]].map(x=>'<div class="stat"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>').join('')}
function filteredRows(){var q=$('search').value.trim().toLowerCase(),st=$('status-filter').value,sv=$('service-filter').value;return current.filter(function(r){return(!st||r.status===st)&&(!sv||r.service_type===sv)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization,r.description,r.software,r.admin_notes,r.university_id,r.student_section,r.custom_requirements].join(' ').toLowerCase().includes(q))})}
function render(){
var rows=filteredRows();
$('result-count').textContent='عرض '+rows.length+' من '+current.length+' طلب';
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
current=res.data||[];stats(current);render();msg('dash-message','');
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

var workRows=[];
var workTypes={report:'تقرير',research:'بحث',graduation_project:'مشروع تخرج',engineering_design:'تصميم هندسي',simulation:'محاكاة',other:'أخرى'};
var workStates={draft:'مسودة',under_review:'قيد المراجعة',registered:'مسجل',disputed:'متنازع عليه',withdrawn:'مسحوب'};
function registryError(err){return err&&err.code==='42P01'?'قاعدة بيانات سجل الأعمال غير مفعّلة بعد. نفّذ supabase/work-registry.sql أولاً.':(err&&err.message)||'حدث خطأ غير متوقع.'}
async function registryActor(){var r=await client.auth.getUser();if(r.error||!r.data||!r.data.user)throw r.error||new Error('انتهت جلسة الإدارة. سجّل الدخول مجدداً.');return r.data.user;}
async function appendRegistryEvent(workId,eventType,details,actorId){var r=await client.from('work_registry_events').insert({work_id:workId,event_type:eventType,details:details||{},actor_id:actorId});if(r.error)throw new Error('تم حفظ التغيير الأساسي لكن تعذّر حفظ سجل التدقيق: '+registryError(r.error));}
function fillWorkSelects(){['version-work','consent-work'].forEach(function(id){var el=$(id),old=el.value;el.innerHTML='<option value="">اختر العمل</option>'+workRows.map(function(w){return '<option value="'+escapeHtml(w.id)+'">EP-W-'+String(w.registry_number).padStart(6,'0')+' · '+escapeHtml(w.title)+'</option>'}).join('');if(workRows.some(function(w){return w.id===old}))el.value=old;});}
function renderWorks(){var root=$('work-list');fillWorkSelects();if(!workRows.length){root.innerHTML='<div class="empty">لا توجد أعمال مسجلة حتى الآن.</div>';return;}root.innerHTML=workRows.map(function(w){var ref='EP-W-'+String(w.registry_number).padStart(6,'0');var canRegister=w.status==='draft'||w.status==='under_review';return '<article class="registry-item"><div><b>'+escapeHtml(ref)+' · '+escapeHtml(w.title)+'</b><div class="meta">'+escapeHtml(workTypes[w.work_type]||w.work_type)+' · '+escapeHtml(w.discipline||'دون تخصص محدد')+' · '+escapeHtml(workStates[w.status]||w.status)+'</div><div class="meta">تاريخ الإنشاء: '+date(w.created_at)+' · الموافقة: '+escapeHtml(w.consent_status==='granted'?'مسجلة':w.consent_status==='revoked'?'مسحوبة':'غير مسجلة')+'</div></div><div class="catalog-actions">'+(canRegister?'<button class="secondary" type="button" data-work-register="'+escapeHtml(w.id)+'">اعتماد التسجيل</button>':'')+(w.status==='registered'?'<button class="secondary" type="button" data-work-dispute="'+escapeHtml(w.id)+'">وضع قيد المراجعة</button>':'')+'<button class="secondary" type="button" data-work-versions="'+escapeHtml(w.id)+'">الإصدارات</button>'+(w.consent_status==='granted'?'<button class="danger" type="button" data-work-revoke="'+escapeHtml(w.id)+'">سحب الموافقة</button>':'')+'</div><div class="version-history" id="versions-'+escapeHtml(w.id)+'" hidden></div></article>';}).join('');}
async function loadWorks(){msg('work-message','جارٍ تحميل سجل الأعمال…');var r=await client.from('work_registry').select('id,registry_number,title,work_type,discipline,status,consent_status,created_at').order('created_at',{ascending:false}).limit(300);if(r.error){$('work-list').innerHTML='<div class="empty">'+escapeHtml(registryError(r.error))+'</div>';msg('work-message',registryError(r.error));return;}workRows=r.data||[];renderWorks();msg('work-message','');}
$('work-form').addEventListener('submit',async function(e){e.preventDefault();var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('work-message','جارٍ إنشاء السجل…');try{var user=await registryActor();var payload={title:$('wr-title').value.trim(),work_type:$('wr-type').value,discipline:$('wr-discipline').value.trim(),language:$('wr-language').value,submitter_name:$('wr-submitter').value.trim(),submitter_contact:$('wr-contact').value.trim(),author_attribution_private:$('wr-authors').value.trim(),rights_holder_private:$('wr-owner').value.trim(),abstract:$('wr-abstract').value.trim(),created_by:user.id};var r=await client.from('work_registry').insert(payload).select('id,registry_number').single();if(r.error)throw r.error;await appendRegistryEvent(r.data.id,'created',{title:payload.title},user.id);this.reset();await loadWorks();msg('work-message','تم إنشاء السجل EP-W-'+String(r.data.registry_number).padStart(6,'0')+'. لا يعني ذلك نشر العمل أو إثبات ملكية قانونية نهائية.');}catch(err){msg('work-message',registryError(err));}finally{btn.disabled=false;}});
$('work-list').addEventListener('click',async function(e){
var versions=e.target.closest('[data-work-versions]'),revoke=e.target.closest('[data-work-revoke]'),reg=e.target.closest('[data-work-register]'),dis=e.target.closest('[data-work-dispute]');
if(versions){var wid=versions.dataset.workVersions,box=$('versions-'+wid);if(box.hidden){box.hidden=false;box.innerHTML='<p class="meta">جارٍ تحميل الإصدارات…</p>';var vr=await client.from('work_registry_versions').select('id,version_number,version_label,change_summary,storage_path,original_file_name,size_bytes,sha256_hex,recorded_at').eq('work_id',wid).order('version_number',{ascending:false});if(vr.error){box.textContent=registryError(vr.error);return;}box.innerHTML=vr.data.length?vr.data.map(function(v){return '<div class="version-row"><b>v'+v.version_number+' · '+escapeHtml(v.version_label)+'</b><div class="meta">'+escapeHtml(v.original_file_name)+' · '+(v.size_bytes/1048576).toFixed(2)+' MB · '+date(v.recorded_at)+'</div><div class="meta">'+escapeHtml(v.change_summary||'لا توجد ملاحظات')+'</div><button type="button" class="secondary" data-version-open="'+escapeHtml(v.storage_path)+'">فتح الملف</button></div>';}).join(''):'<p class="meta">لا توجد إصدارات مسجلة.</p>'; }else{box.hidden=true;}return;}
if(revoke){var wid2=revoke.dataset.workRevoke,row2=workRows.find(function(x){return x.id===wid2});if(!row2||!window.confirm('تأكيد سحب الموافقة؟ سيُسجل السحب ويُوقف إتاحة العمل للعامة.'))return;try{var user2=await registryActor();var cr=await client.from('work_registry_consents').insert({work_id:wid2,consenting_party:'سحب موافقة مسجلة',relationship_to_work:'سجل إداري',scope:'تم تسجيل سحب الموافقة السابقة وإيقاف أي نشر عام.',approved_public_fields:[],recorded_by:user2.id,revoked_at:new Date().toISOString(),revocation_reason:'سحب الموافقة بناءً على طلب صاحب الحقوق.'});if(cr.error)throw cr.error;var ur=await client.from('work_registry').update({consent_status:'revoked',is_public:false,updated_at:new Date().toISOString()}).eq('id',wid2);if(ur.error)throw ur.error;await appendRegistryEvent(wid2,'consent_revoked',{reason:'rights_holder_request'},user2.id);await loadWorks();msg('work-message','تم تسجيل سحب الموافقة وإيقاف النشر العام.');}catch(err){msg('work-message',registryError(err));}return;}
if(!reg&&!dis)return;var id=(reg||dis).dataset.workRegister||(dis&&dis.dataset.workDispute);try{var user=await registryActor();var row=workRows.find(function(x){return x.id===id});if(!row)return;var next=reg?'registered':'disputed';var patch={status:next,updated_at:new Date().toISOString()};if(reg){patch.registered_at=new Date().toISOString();patch.registered_by=user.id;}var r=await client.from('work_registry').update(patch).eq('id',id);if(r.error)throw r.error;await appendRegistryEvent(id,reg?'registered':'disputed',{previous_status:row.status},user.id);await loadWorks();msg('work-message',reg?'تم اعتماد التسجيل الداخلي.':'تم وضع السجل قيد المراجعة.');}catch(err){msg('work-message',registryError(err));}
});
$('work-list').addEventListener('click',async function(e){var file=e.target.closest('[data-version-open]');if(!file)return;var tab=window.open('about:blank','_blank');if(!tab){msg('work-message','اسمح بالنوافذ المنبثقة لفتح الملف.');return;}var signed=await client.storage.from('ep-registry-files').createSignedUrl(file.dataset.versionOpen,60);if(signed.error){tab.close();msg('work-message','تعذر فتح الإصدار: '+registryError(signed.error));return;}tab.location.href=signed.data.signedUrl;});
$('registry-refresh').onclick=loadWorks;
$('version-form').addEventListener('submit',async function(e){e.preventDefault();var id=$('version-work').value,file=$('version-file').files[0];if(!id||!file)return;if(file.size>104857600){msg('version-message','حجم الملف يتجاوز الحد المسموح (100 MB).');return;}var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('version-message','جارٍ تجهيز الإصدار ورفعه…');try{var user=await registryActor();var existing=await client.from('work_registry_versions').select('version_number').eq('work_id',id).order('version_number',{ascending:false}).limit(1);if(existing.error)throw existing.error;var n=(existing.data&&existing.data[0]?existing.data[0].version_number:0)+1;var safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_').slice(-180)||'file';var path=id+'/'+String(n).padStart(4,'0')+'-'+Date.now()+'-'+safe;var up=await client.storage.from('ep-registry-files').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});if(up.error)throw up.error;var digest=null;if(window.crypto&&crypto.subtle){var bytes=await file.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);digest=Array.from(new Uint8Array(hash)).map(function(x){return x.toString(16).padStart(2,'0')}).join('');}var ins=await client.from('work_registry_versions').insert({work_id:id,version_number:n,version_label:$('version-label').value.trim()||('الإصدار '+n),change_summary:$('version-summary').value.trim(),storage_path:path,original_file_name:file.name,mime_type:file.type||'application/octet-stream',size_bytes:file.size,sha256_hex:digest,recorded_by:user.id});if(ins.error)throw ins.error;await appendRegistryEvent(id,'version_added',{version_number:n,file_name:file.name,sha256_available:!!digest,hash_method:'browser'},user.id);this.reset();msg('version-message','تم حفظ الإصدار رقم '+n+' في التخزين الخاص.'+(digest?' وتم حساب بصمة SHA-256 داخل المتصفح.':' لم تتوفر واجهة حساب البصمة.'));}catch(err){msg('version-message','تعذر حفظ الإصدار: '+registryError(err));}finally{btn.disabled=false;}});
$('consent-form').addEventListener('submit',async function(e){e.preventDefault();if(!$('consent-confirm').checked){msg('consent-message','يجب تأكيد وجود موافقة صريحة موثقة.');return;}var id=$('consent-work').value,party=$('consent-party').value.trim(),scope=$('consent-scope').value.trim();if(!id||!party||!scope)return;var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('consent-message','جارٍ تسجيل الموافقة…');var user;try{user=await registryActor();}catch(err){btn.disabled=false;msg('consent-message',registryError(err));return;}var fields=$('consent-fields').value.split(/[،,]/).map(function(x){return x.trim()}).filter(Boolean);var r=await client.from('work_registry_consents').insert({work_id:id,consenting_party:party,relationship_to_work:$('consent-role').value.trim(),scope:scope,approved_public_fields:fields,recorded_by:user.id});btn.disabled=false;if(r.error){msg('consent-message','تعذر تسجيل الموافقة: '+registryError(r.error));return;}var upd=await client.from('work_registry').update({consent_status:'granted',consent_scope:scope,consent_recorded_at:new Date().toISOString(),updated_at:new Date().toISOString()}).eq('id',id);if(upd.error){msg('consent-message','تم حفظ سجل الموافقة لكن تعذر تحديث حالة العمل: '+registryError(upd.error));return;}try{await appendRegistryEvent(id,'consent_granted',{consenting_party:party,approved_public_fields:fields},user.id);}catch(err){msg('consent-message',registryError(err));return;}this.reset();await loadWorks();msg('consent-message','تم حفظ الموافقة. النشر العام لا يزال متوقفاً ويتطلب خطوة نشر مستقلة.');});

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
show('dashboard');await load();await loadReports();await loadWorks();
}
$('login-form').addEventListener('submit',async function(e){e.preventDefault();msg('login-message','جارٍ التحقق…');var r=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(r.error){msg('login-message','تعذر تسجيل الدخول. تحقق من البيانات أو إعداد الحساب.');return}await verifyAdmin()});
$('logout').onclick=async function(){await client.auth.signOut();show('login');msg('login-message','تم تسجيل الخروج.')};
$('refresh').onclick=load;$('search').oninput=render;$('status-filter').onchange=render;$('service-filter').onchange=render;
$('export').onclick=function(){var rows=filteredRows();if(!rows.length){msg('dash-message','لا توجد طلبات لتصديرها.');return}exportCsv(rows);msg('dash-message','تم تجهيز ملف CSV للطلبات الظاهرة حسب البحث والتصفية.')};
$('request-list').addEventListener('click',async function(e){
var file=e.target.closest('[data-file]');if(file){e.preventDefault();var tab=window.open('about:blank','_blank');if(!tab){msg('dash-message','اسمح بالنوافذ المنبثقة لفتح المرفق.');return}var r=await client.storage.from('ep-request-files').createSignedUrl(file.dataset.file,60);if(r.error){tab.close();msg('dash-message','تعذر فتح الملف: '+r.error.message);return}tab.location.href=r.data.signedUrl;return}
var btn=e.target.closest('.save');if(!btn)return;
var card=btn.closest('.request'),id=card.dataset.id;btn.disabled=true;btn.textContent='جارٍ الحفظ…';
var r=await client.from('service_requests').update({status:card.querySelector('.new-status').value,admin_notes:card.querySelector('.notes').value.trim()}).eq('id',id);
if(r.error){msg('dash-message','فشل حفظ التعديلات: '+r.error.message);btn.disabled=false;btn.textContent='حفظ التغييرات';return}
msg('dash-message','تم حفظ التعديلات.');await load();
});
boot().catch(function(){show('setup')});
})();