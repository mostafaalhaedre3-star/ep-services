(function(){
'use strict';
var cfg=window.EP_ADMIN_CONFIG||{}, client=null, current=[], isOwner=false, currentPermissions={}, currentRoleLabel='عضو عادي', memberRows=[], customPagesWorking=[], customPageDraft=null, pagesDirty=false, pageBlocksWorking={}, pageElementsDraft=null, pageElementsDirty=false, activePageElementsKey='';
var $=function(id){return document.getElementById(id)};
var labels={new:'جديد',reviewing:'قيد المراجعة',waiting_customer:'بانتظار العميل',accepted:'مقبول',in_progress:'قيد التنفيذ',completed:'مكتمل',rejected:'مرفوض'};
var services={reports:'تقارير وبحوث',projects:'مشاريع تخرج',sim:'محاكاة وتصميم',courses:'دورات وتدريب'};
function show(id){['setup','login','dashboard'].forEach(function(x){$(x).hidden=x!==id});$('logout').hidden=id!=='dashboard'}
var MEMBER_ROLES=['مساعد مالك','مسؤول','مساعد مدير','مساعد','عضو مميز','عضو عادي'];
var MEMBER_PERMISSION_ITEMS=[
 {key:'requests_view',label:'الطلبات الحالية',description:'عرض الطلبات وبياناتها ومرفقاتها.'},
 {key:'requests_manage',label:'إدارة الطلبات',description:'تغيير حالة الطلبات وملاحظات الإدارة.'},
 {key:'completed_view',label:'سجل الأعمال المكتملة',description:'عرض الأعمال المكتملة وسجل توثيقها.'},
 {key:'completed_delete',label:'حذف طلب مكتمل',description:'حذف طلب العميل ومرفقاته بعد إنجازه، مع إبقاء سجل توثيق العمل محفوظاً.'},
 {key:'reports_manage',label:'التقارير الجاهزة',description:'إضافة التقارير وتعديلها ونشرها وحذفها.'},
 {key:'portfolio_manage',label:'أعمالنا',description:'إدارة الأعمال والصور المنشورة.'},
 {key:'pages_manage',label:'صفحات الموقع',description:'إدارة الصفحات والإعدادات والصور المرتبطة بها.'},
 {key:'content_manage',label:'محتوى الموقع',description:'تعديل النصوص والمحتوى باللغتين.'}
];
function hasPermission(key){return isOwner||currentPermissions[key]===true;}
function canOpenAdminView(view){
 if(view==='members'||view==='community')return isOwner;
 var map={requests:'requests_view',completed:'completed_view',reports:'reports_manage',portfolio:'portfolio_manage',pages:'pages_manage',content:'content_manage'};
 return !!map[view]&&hasPermission(map[view]);
}
function firstAvailableAdminView(){
 var views=['requests','completed','reports','portfolio','pages','content'];
 for(var i=0;i<views.length;i++)if(canOpenAdminView(views[i]))return views[i];
 return 'no-access';
}
function applyAdminAccess(){
 var map={
  'tab-requests':hasPermission('requests_view'),
  'tab-completed':hasPermission('completed_view'),
  'tab-reports':hasPermission('reports_manage'),
  'tab-portfolio':hasPermission('portfolio_manage'),
  'tab-pages':hasPermission('pages_manage'),
  'tab-content':hasPermission('content_manage'),
  'tab-members':isOwner,
  'tab-community':isOwner
 };
 Object.keys(map).forEach(function(id){$(id).hidden=!map[id];});
 $('refresh').hidden=!hasPermission('requests_view');
}
function showAdminView(view){
 if(!canOpenAdminView(view))view=firstAvailableAdminView();
 var previewAllowed=view==='pages'||view==='content',workspace=$('dashboard-workspace'),previewPanel=$('site-preview-panel');
 if(workspace)workspace.classList.toggle('preview-enabled',previewAllowed);
 if(previewPanel)previewPanel.hidden=!previewAllowed;
 var requests=view==='requests',completed=view==='completed',reports=view==='reports',portfolio=view==='portfolio',pages=view==='pages',content=view==='content',members=view==='members',community=view==='community',noAccess=view==='no-access';
 $('requests-view').hidden=!requests;$('completed-view').hidden=!completed;$('reports-view').hidden=!reports;$('portfolio-view').hidden=!portfolio;$('pages-view').hidden=!pages;$('content-view').hidden=!content;$('members-view').hidden=!members;$('community-view').hidden=!community;
 var noAccessPanel=$('no-access-view');if(noAccessPanel)noAccessPanel.hidden=!noAccess;
 var meta={
  requests:['الطلبات الحالية','تابع الطلبات الواردة وحدّث مراحل تنفيذها.'],
  completed:['سجل الأعمال المكتملة','راجع الأعمال المنجزة وأرقام توثيقها.'],
  reports:['مكتبة التقارير الجاهزة','أضف التقارير الحقيقية وعدّل بياناتها وأسعارها وحالة نشرها.'],
  portfolio:['إدارة أعمالنا','أضف نماذج الأعمال وصورها وعدّلها قبل نشرها للزوار.'],
  pages:['صفحات الموقع','اختر أي صفحة لتحرير محتواها ومعاينتها أو أنشئ صفحة جديدة.'],
  content:['محرر الموقع المرئي','ابحث عن أي نص، عدّله وشاهد أثر التغيير مباشرة في المعاينة.'],
  members:['إدارة أعضاء الإدارة','إضافة أعضاء الإدارة وتحديد رتبهم وصلاحياتهم.'],
  community:['آراء الزوار والتصويت','إدارة جولات اختيار تصميم الرئيسية ومراجعة تعليقات الزوار.'],
  'no-access':['لا توجد صلاحيات مفعّلة','لم يمنحك مالك المنصة صلاحية لأي قسم بعد. تواصل معه لتحديد الأقسام المسموح بها.']
 };
 $('dashboard-view-title').textContent=meta[view][0];$('dashboard-view-subtitle').textContent=meta[view][1];
 $('refresh').hidden=!requests;
 [['tab-requests',requests],['tab-completed',completed],['tab-reports',reports],['tab-portfolio',portfolio],['tab-pages',pages],['tab-content',content],['tab-members',members],['tab-community',community]].forEach(function(x){$(x[0]).classList.toggle('active',x[1]);$(x[0]).setAttribute('aria-pressed',String(x[1]));});
}
function msg(id,s){$(id).textContent=s||''}
function escapeHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function date(s){return s?new Date(s).toLocaleString('ar-IQ',{dateStyle:'medium',timeStyle:'short'}):'—'}
function phoneLink(s){var n=String(s||'').replace(/\D/g,'');if(n.indexOf('00')===0)n=n.slice(2);if(n.indexOf('0')===0)n='964'+n.slice(1);else if(n.indexOf('964')!==0&&n.indexOf('7')===0)n='964'+n;return n}
function csvCell(v){var s=String(v==null?'':v).replace(/\r?\n/g,' ');if(/^[=+@-]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'}
function exportCsv(rows){var heads=['رقم الطلب','تاريخ الاستلام','الاسم','الهاتف','البريد','الخدمة','التخصص','العنوان','الوصف','الرقم الجامعي','المرحلة والشعبة','نوع الدراسة','الإضافات المطلوبة','البرنامج','الموعد','الحالة','ملاحظات الإدارة'];var data=rows.map(function(r){return [r.request_number,r.created_at,r.customer_name,r.phone,r.email,services[r.service_type]||r.service_type,r.academic_specialization,r.request_title,r.description,r.university_id,r.student_section,r.study_type,r.custom_requirements,r.software,r.deadline,labels[r.status]||r.status,r.admin_notes]});var csv='\uFEFF'+[heads].concat(data).map(function(row){return row.map(csvCell).join(',')}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep-services-requests-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}

function stats(rows){var total=rows.length, fresh=rows.filter(x=>x.status==='new').length, active=rows.filter(x=>['reviewing','accepted','in_progress','waiting_customer'].includes(x.status)).length, done=rows.filter(x=>x.status==='completed').length;$('stats').innerHTML=[['كل الطلبات',total],['جديدة',fresh],['قيد المتابعة',active],['مكتملة',done]].map(x=>'<div class="stat"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>').join('')}
function filteredRows(){var q=$('search').value.trim().toLowerCase(),st=$('status-filter').value,sv=$('service-filter').value;return current.filter(function(r){return r.status!=='completed'&&(!st||r.status===st)&&(!sv||r.service_type===sv)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization,r.description,r.software,r.admin_notes,r.university_id,r.student_section,r.custom_requirements].join(' ').toLowerCase().includes(q))})}
function render(){
var rows=filteredRows(),canManage=hasPermission('requests_manage');
$('result-count').textContent='عرض '+rows.length+' من '+current.filter(function(x){return x.status!=='completed';}).length+' طلب غير مكتمل';
if(!rows.length){$('request-list').innerHTML='<div class="empty">لا توجد طلبات مطابقة حالياً.</div>';return;}
$('request-list').innerHTML=rows.map(function(r){
 var options=Object.keys(labels).map(function(k){return '<option value="'+k+'"'+(r.status===k?' selected':'')+'>'+labels[k]+'</option>';}).join('');
 var files=(r.request_files||[]).map(function(f){return '<a href="#" data-file="'+escapeHtml(f.storage_path)+'" data-name="'+escapeHtml(f.original_name)+'">'+escapeHtml(f.original_name)+'</a>';}).join('');
 var wa=phoneLink(r.phone),customerLink=wa?'<a class="customer-wa" href="https://wa.me/'+escapeHtml(wa)+'" target="_blank" rel="noopener noreferrer">فتح محادثة واتساب</a>':'';
 var actions=canManage?'<div class="request-actions"><select class="new-status" aria-label="حالة الطلب">'+options+'</select><textarea class="notes" placeholder="ملاحظات داخلية للإدارة">'+escapeHtml(r.admin_notes||'')+'</textarea><button class="save">حفظ التغييرات</button></div>':'';
 return '<article class="request" data-id="'+r.id+'"><div class="request-top"><div><div class="meta request-number">رقم الطلب: '+escapeHtml(r.request_number==null?'—':r.request_number)+'</div><h2>'+escapeHtml(r.request_title)+'</h2><div class="meta">'+escapeHtml(r.customer_name)+' · '+escapeHtml(r.phone)+' · '+date(r.created_at)+' · '+customerLink+'</div></div><span class="pill '+r.status+'">'+labels[r.status]+'</span></div><div class="details">'+escapeHtml(services[r.service_type]||r.service_type)+' · '+escapeHtml(r.academic_specialization)+'\n'+escapeHtml(r.description)+'</div><div class="meta">البريد: '+escapeHtml(r.email||'—')+' · البرنامج: '+escapeHtml(r.software||'—')+' · الموعد: '+escapeHtml(r.deadline||'—')+'</div>'+(r.university_id||r.student_section||r.study_type||r.custom_requirements?'<div class="details">'+(r.university_id?'الرقم الجامعي: '+escapeHtml(r.university_id)+'\n':'')+(r.student_section?'المرحلة والشعبة: '+escapeHtml(r.student_section)+'\n':'')+(r.study_type?'نوع الدراسة: '+escapeHtml(r.study_type==='morning'?'صباحية':r.study_type==='evening'?'مسائية':'أخرى')+'\n':'')+(r.custom_requirements?'الإضافات المطلوبة: '+escapeHtml(r.custom_requirements):'')+'</div>':'')+(files?'<div class="files">'+files+'</div>':'')+actions+'</article>';
}).join('');
}
async function load(){
var canRequests=hasPermission('requests_view'),canCompleted=hasPermission('completed_view');
if(!canRequests&&!canCompleted){current=[];return;}
msg('dash-message','جارٍ تحميل البيانات المسموح بها…');
var query=client.from('service_requests').select('*,request_files(*)').order('created_at',{ascending:false}).limit(200);
if(canRequests&&!canCompleted)query=query.neq('status','completed');
if(!canRequests&&canCompleted)query=query.eq('status','completed');
var res=await query;
if(res.error){msg('dash-message','تعذر تحميل البيانات: '+res.error.message);return;}
current=res.data||[];
if(canRequests){stats(current.filter(function(r){return r.status!=='completed';}));render();}
if(canCompleted)await loadCompletedWorks();
msg('dash-message','');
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
  var deleteAction=hasPermission('completed_delete')?'<div class="request-actions completed-request-actions"><button type="button" class="danger" data-completed-delete="'+escapeHtml(r.id)+'">حذف الطلب المكتمل</button></div>':'';
  return '<article class="request completed-request"><div class="request-top"><div><div class="meta request-number">'+ref+'</div><h2>'+escapeHtml(r.request_title)+'</h2><div class="meta">رقم الطلب: '+escapeHtml(r.request_number==null?'—':r.request_number)+' · '+escapeHtml(r.customer_name)+' · '+escapeHtml(r.phone)+' · أُنجز في: '+date(work?work.created_at:(r.updated_at||r.created_at))+'</div></div><span class="pill completed">مكتمل</span></div><div class="details">'+escapeHtml(services[r.service_type]||r.service_type)+' · '+escapeHtml(r.academic_specialization)+'\\n'+escapeHtml(r.description)+'</div>'+(r.admin_notes?'<div class="meta">ملاحظات الإدارة: '+escapeHtml(r.admin_notes)+'</div>':'')+(files?'<div class="files">'+files+'</div>':'')+deleteAction+'</article>';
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


/* ---- owner-only community voting and feedback moderation ---- */
var communityRound=null,communityOptions=[],communityFeedback=[],communityVoteChannel=null,communityVoteChannelRound=null,communityVoteRefreshBusy=false,communityVoteRefreshQueued=false;
function renderCommunityVoteResults(data){
 var root=$('community-vote-results'),status=$('community-live-status');if(!root)return;
 if(!data||!communityRound||Number(data.round_id)!==Number(communityRound.id)){
  root.innerHTML='<div class="community-admin-empty">لا توجد نتائج متاحة لهذه الجولة.</div>';
  if(status)status.textContent='بانتظار البيانات';
  return;
 }
 var options=Array.isArray(data.options)?data.options:[],total=Number(data.total_votes)||0;
 if(status)status.textContent='متصل — تحديث مباشر';
 root.innerHTML='<div class="community-live-results-total"><span>إجمالي الأصوات المسجّلة</span><strong>'+total.toLocaleString('ar-IQ')+'</strong></div>'+
 (options.length?options.map(function(option){
  var count=Number(option.vote_count)||0,percent=total?Math.round(count*100/total):0;
  return '<article class="community-live-row"><div class="community-live-row-head"><b>'+escapeHtml(option.title_ar||option.option_key)+'</b><strong>'+count.toLocaleString('ar-IQ')+' صوت · '+percent+'%</strong></div><div class="community-live-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"><i style="width:'+percent+'%"></i></div><small>'+(option.is_active?'مفعّل في التصويت':'موقوف عن التصويت')+'</small></article>';
 }).join(''):'<div class="community-admin-empty">لا توجد نماذج في هذه الجولة.</div>')+
 '<p class="community-live-note">تُحدّث هذه الأرقام تلقائياً عند وصول صوت جديد أو تغيير اختيار. لا تظهر النتائج للزوار إلا بعد إغلاق الجولة.</p>';
}
async function refreshCommunityVoteResults(){
 if(!isOwner||!communityRound||!client)return;
 if(communityVoteRefreshBusy){communityVoteRefreshQueued=true;return;}
 communityVoteRefreshBusy=true;
 do{
  communityVoteRefreshQueued=false;
  var result=await client.rpc('ep_get_homepage_design_vote_results',{p_round_id:communityRound.id});
  if(result.error){
   var root=$('community-vote-results'),status=$('community-live-status');
   if(root)root.innerHTML='<div class="community-admin-empty">تعذر تحميل النتائج المباشرة. تأكد من تنفيذ ملف supabase/homepage-voting-realtime.sql في Supabase.</div>';
   if(status)status.textContent='يتطلب تفعيل قاعدة البيانات';
   break;
  }
  renderCommunityVoteResults(result.data);
 }while(communityVoteRefreshQueued);
 communityVoteRefreshBusy=false;
}
function stopCommunityVoteRealtime(){
 if(communityVoteChannel&&client){client.removeChannel(communityVoteChannel);}
 communityVoteChannel=null;communityVoteChannelRound=null;
}
function subscribeCommunityVoteRealtime(){
 if(!isOwner||!communityRound||!client){stopCommunityVoteRealtime();return;}
 var roundId=Number(communityRound.id);
 if(communityVoteChannel&&communityVoteChannelRound===roundId)return;
 stopCommunityVoteRealtime();
 communityVoteChannelRound=roundId;
 communityVoteChannel=client.channel('homepage-design-poll:'+roundId,{config:{private:false}})
  .on('broadcast',{event:'vote_changed'},function(message){
   var payload=message&&message.payload?message.payload:{};
   if(Number(payload.round_id)!==roundId)return;
   refreshCommunityVoteResults();
  })
  .on('broadcast',{event:'poll_state_changed'},function(message){
   var payload=message&&message.payload?message.payload:{};
   if(Number(payload.round_id)!==roundId)return;
   if(communityRound){communityRound.is_open=!!payload.is_open;if(payload.ends_at)communityRound.ends_at=payload.ends_at;renderCommunityAdmin();}
   refreshCommunityVoteResults();
  })
  .subscribe(function(state){
   var status=$('community-live-status');
   if(!status)return;
   if(state==='SUBSCRIBED')status.textContent='متصل — تحديث مباشر';
   else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT')status.textContent='انقطع الاتصال المباشر';
   else if(state==='CLOSED')status.textContent='غير متصل';
  });
}
function renderCommunityAdmin(){
 var status=$('community-round-status'),close=$('community-close-poll'),list=$('community-options-list');
 if(!communityRound){
  status.innerHTML='<strong>لا توجد جولة تصويت حالية.</strong><span class="pill">غير مفعّلة</span>';
  close.hidden=true;
  list.innerHTML='<div class="community-admin-empty">أنشئ جولة تصويت جديدة، ثم أضف النماذج التي تريد عرضها.</div>';
 }else{
  var ended=new Date(communityRound.ends_at),active=!!communityRound.is_open&&ended.getTime()>Date.now(),remaining=ended&&!isNaN(ended.getTime())?ended.toLocaleString('ar-IQ'):'—';
  status.innerHTML='<strong>'+escapeHtml(communityRound.title_ar||'جولة التصويت')+'</strong><span class="pill '+(active?'completed':'')+'">'+(active?'التصويت مفتوح':'التصويت مغلق')+'</span><small class="meta">رقم الجولة: '+escapeHtml(communityRound.id)+' · موعد الإغلاق: '+escapeHtml(remaining)+'</small>';
  close.hidden=!communityRound.is_open;
  list.innerHTML=communityOptions.length?communityOptions.map(function(option){
   return '<article class="community-admin-option"><img src="'+escapeHtml(option.image_url)+'" alt="'+escapeHtml(option.title_ar)+'" loading="lazy"><div><b>'+escapeHtml(option.title_ar)+'</b><small>'+escapeHtml(option.title_en)+' · '+(option.is_active?'ظاهر في التصويت':'موقوف عن التصويت')+'</small><small>'+escapeHtml(option.description_ar||'')+'</small></div><div class="catalog-actions"><button type="button" class="secondary" data-community-option-toggle="'+escapeHtml(option.option_key)+'">'+(option.is_active?'إيقاف':'إعادة تفعيل')+'</button></div></article>';
  }).join(''):'<div class="community-admin-empty">لا توجد نماذج في هذه الجولة. أضف أول نموذج من النموذج أدناه.</div>';
 }
 renderCommunityFeedback();
}
async function loadCommunityAdmin(){
 if(!isOwner)return;
 msg('community-round-message','جارٍ تحميل جولة التصويت…');
 var roundResult=await client.from('homepage_design_poll_rounds').select('*').order('id',{ascending:false}).limit(1).maybeSingle();
 if(roundResult.error){
  communityRound=null;communityOptions=[];communityFeedback=[];
  $('community-round-status').innerHTML='<strong>قاعدة بيانات التصويت غير مفعّلة.</strong><small>نفّذ مرة واحدة ملف supabase/homepage-community-preview.sql في SQL Editor داخل Supabase.</small>';
  $('community-options-list').innerHTML='<div class="community-admin-empty">بانتظار تفعيل قاعدة البيانات.</div>';
  $('community-feedback-list').innerHTML='<div class="community-admin-empty">بانتظار تفعيل قاعدة البيانات.</div>';
  $('community-close-poll').hidden=true;
  msg('community-round-message','');
  return;
 }
 communityRound=roundResult.data||null;
 if(communityRound){
  var optionsResult=await client.from('homepage_design_options').select('*').eq('round_id',communityRound.id).order('sort_order',{ascending:true}).order('created_at',{ascending:true});
  if(optionsResult.error){msg('community-round-message','تعذر تحميل النماذج: '+optionsResult.error.message);return;}
  communityOptions=optionsResult.data||[];
 }else communityOptions=[];
 var feedbackResult=await client.from('homepage_feedback').select('*').order('created_at',{ascending:false}).limit(250);
 if(feedbackResult.error){msg('community-round-message','تعذر تحميل الآراء: '+feedbackResult.error.message);return;}
 communityFeedback=feedbackResult.data||[];
 renderCommunityAdmin();
 if(communityRound){await refreshCommunityVoteResults();subscribeCommunityVoteRealtime();}
 else{stopCommunityVoteRealtime();renderCommunityVoteResults(null);}
 msg('community-round-message','');
}
function renderCommunityFeedback(){
 var root=$('community-feedback-list');if(!root)return;
 if(!communityFeedback.length){root.innerHTML='<div class="community-admin-empty">لا توجد مشاركات حتى الآن.</div>';return;}
 var labels={opinion:'رأي',suggestion:'اقتراح',change_request:'تعديل مطلوب'},statusLabels={pending:'بانتظار المراجعة',approved:'معتمد ومنشور',rejected:'مرفوض'};
 root.innerHTML=communityFeedback.map(function(item){
  var actions=item.status==='pending'
   ?'<button type="button" class="primary" data-community-feedback-action="approved" data-feedback-id="'+escapeHtml(item.id)+'">اعتماد ونشر</button><button type="button" class="secondary" data-community-feedback-action="rejected" data-feedback-id="'+escapeHtml(item.id)+'">رفض</button>'
   :item.status==='approved'
    ?'<button type="button" class="secondary" data-community-feedback-action="rejected" data-feedback-id="'+escapeHtml(item.id)+'">إخفاء من الموقع</button>'
    :'<button type="button" class="secondary" data-community-feedback-action="pending" data-feedback-id="'+escapeHtml(item.id)+'">إرجاع للمراجعة</button>';
  actions+='<button type="button" class="danger" data-community-feedback-delete="'+escapeHtml(item.id)+'">حذف</button>';
  return '<article class="community-admin-feedback"><div class="catalog-heading"><div><b>'+escapeHtml(item.name||'زائر')+'</b><div class="meta">'+escapeHtml(labels[item.feedback_type]||'مشاركة')+' · '+escapeHtml(statusLabels[item.status]||item.status)+' · '+date(item.created_at)+'</div></div>'+(item.rating?'<span class="pill">'+item.rating+'/5</span>':'')+'</div><p>'+escapeHtml(item.message)+'</p><div class="community-feedback-actions">'+actions+'</div></article>';
 }).join('');
}
$('community-refresh').onclick=loadCommunityAdmin;
$('community-close-poll').onclick=async function(){
 if(!isOwner||!communityRound)return;
 if(!window.confirm('إنهاء التصويت لهذه الجولة؟ ستظهر النتائج النهائية للزوار، ولن يمكن إضافة أصوات جديدة إليها.'))return;
 var result=await client.from('homepage_design_poll_rounds').update({is_open:false}).eq('id',communityRound.id);
 if(result.error){msg('community-round-message','تعذر إغلاق الجولة: '+result.error.message);return;}
 await loadCommunityAdmin();msg('community-round-message','تم إغلاق التصويت وحفظ نتائجه.');
};
$('community-round-form').addEventListener('submit',async function(event){
 event.preventDefault();if(!isOwner)return;
 var button=this.querySelector('[type=submit]'),days=Number($('community-round-days').value),now=new Date();
 if(!Number.isInteger(days)||days<1||days>30){msg('community-round-message','مدة التصويت يجب أن تكون من يوم إلى 30 يوماً.');return;}
 button.disabled=true;msg('community-round-message','جارٍ إنشاء الجولة ونسخ النماذج الحالية…');
 var oldOptions=communityOptions.filter(function(option){return option.is_active;});
 var closed=await client.from('homepage_design_poll_rounds').update({is_open:false}).eq('is_open',true);
 if(closed.error){button.disabled=false;msg('community-round-message','تعذر إغلاق الجولة السابقة: '+closed.error.message);return;}
 var created=await client.from('homepage_design_poll_rounds').insert({
  title_ar:$('community-round-title-ar').value.trim(),title_en:$('community-round-title-en').value.trim(),
  intro_ar:$('community-round-intro-ar').value.trim(),intro_en:$('community-round-intro-en').value.trim(),
  starts_at:now.toISOString(),ends_at:new Date(now.getTime()+days*86400000).toISOString(),is_open:true
 }).select('*').single();
 if(created.error){button.disabled=false;msg('community-round-message','تعذر إنشاء الجولة: '+created.error.message);return;}
 if(oldOptions.length){
  var copies=oldOptions.map(function(option){return {round_id:created.data.id,option_key:option.option_key,title_ar:option.title_ar,title_en:option.title_en,description_ar:option.description_ar,description_en:option.description_en,image_url:option.image_url,sort_order:option.sort_order,is_active:true};});
  var copied=await client.from('homepage_design_options').insert(copies);
  if(copied.error){button.disabled=false;msg('community-round-message','تم إنشاء الجولة، لكن تعذر نسخ كل النماذج: '+copied.error.message+'. أعد إضافة النماذج يدوياً.');await loadCommunityAdmin();return;}
 }
 button.disabled=false;await loadCommunityAdmin();msg('community-round-message','تم إنشاء جولة جديدة وحفظ الجولة السابقة.');
});
$('community-option-form').addEventListener('submit',async function(event){
 event.preventDefault();if(!isOwner)return;
 if(!communityRound||!communityRound.is_open||new Date(communityRound.ends_at).getTime()<=Date.now()){msg('community-option-message','أنشئ جولة تصويت مفتوحة أولاً.');return;}
 var button=this.querySelector('[type=submit]'),file=$('community-option-image').files[0];
 if(!file){msg('community-option-message','اختر صورة معاينة للتصميم.');return;}
 button.disabled=true;msg('community-option-message','جارٍ رفع الصورة وإضافة النموذج…');
 try{
  var imageUrl=await uploadPortfolioImage(file),key='design-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6);
  var payload={round_id:communityRound.id,option_key:key,title_ar:$('community-option-title-ar').value.trim(),title_en:$('community-option-title-en').value.trim(),description_ar:$('community-option-desc-ar').value.trim(),description_en:$('community-option-desc-en').value.trim(),image_url:imageUrl,sort_order:communityOptions.length+1,is_active:true};
  var saved=await client.from('homepage_design_options').insert(payload);
  if(saved.error)throw saved.error;
  this.reset();await loadCommunityAdmin();msg('community-option-message','تمت إضافة النموذج إلى الجولة الحالية.');
 }catch(error){msg('community-option-message','تعذرت إضافة النموذج: '+(error.message||'خطأ غير معروف'));}
 button.disabled=false;
});
$('community-options-list').addEventListener('click',async function(event){
 var button=event.target.closest('[data-community-option-toggle]');if(!button||!isOwner||!communityRound)return;
 var key=button.getAttribute('data-community-option-toggle'),option=communityOptions.find(function(item){return item.option_key===key;});if(!option)return;
 button.disabled=true;
 var result=await client.from('homepage_design_options').update({is_active:!option.is_active}).eq('round_id',communityRound.id).eq('option_key',key);
 if(result.error){button.disabled=false;msg('community-option-message','تعذر تحديث النموذج: '+result.error.message);return;}
 await loadCommunityAdmin();msg('community-option-message','تم تحديث ظهور النموذج في التصويت.');
});
$('community-feedback-list').addEventListener('click',async function(event){
 if(!isOwner)return;
 var action=event.target.closest('[data-community-feedback-action]'),remove=event.target.closest('[data-community-feedback-delete]');
 if(action){
  var id=action.getAttribute('data-feedback-id'),status=action.getAttribute('data-community-feedback-action');
  action.disabled=true;
  var result=await client.from('homepage_feedback').update({status:status,moderated_at:new Date().toISOString()}).eq('id',id);
  if(result.error){action.disabled=false;msg('community-feedback-message','تعذر تحديث المشاركة: '+result.error.message);return;}
  await loadCommunityAdmin();msg('community-feedback-message',status==='approved'?'تم اعتماد الملاحظة ونشرها.':'تم تحديث حالة الملاحظة.');
  return;
 }
 if(remove){
  var removeId=remove.getAttribute('data-community-feedback-delete');
  if(!window.confirm('حذف هذه المشاركة نهائياً؟'))return;
  remove.disabled=true;
  var deleted=await client.from('homepage_feedback').delete().eq('id',removeId);
  if(deleted.error){remove.disabled=false;msg('community-feedback-message','تعذر حذف المشاركة: '+deleted.error.message);return;}
  await loadCommunityAdmin();msg('community-feedback-message','تم حذف المشاركة.');
 }
});





var HOME_LAYOUT_DEFAULTS=[{key:'hero',label:'واجهة البداية'},{key:'intro',label:'المقدمة'},{key:'services',label:'الخدمات'},{key:'why',label:'لماذا EP Services'},{key:'flow',label:'آلية العمل'},{key:'preflight',label:'قبل تقديم الطلب'},{key:'designPoll',label:'تصويت تصميم الرئيسية (مؤقت)'},{key:'cta',label:'الدعوة لتقديم الطلب'}];
var NAV_ITEMS_DEFAULTS=[{key:'home',label:'الرئيسية'},{key:'about',label:'من نحن'},{key:'services',label:'خدماتنا'},{key:'reports',label:'مكتبة التقارير'},{key:'portfolio',label:'أعمالنا'},{key:'request',label:'قدّم طلبك'},{key:'contact',label:'تواصل معنا'},{key:'faq',label:'الأسئلة الشائعة'}];
var homeLayoutWorking=HOME_LAYOUT_DEFAULTS.map(function(x){return {key:x.key,visible:true};}),navItemsWorking=NAV_ITEMS_DEFAULTS.map(function(x){return {key:x.key,visible:true};});
function normalizeOrderedItems(saved,defaults){var source=Array.isArray(saved)?saved:[],out=[];source.forEach(function(x){if(defaults.some(function(d){return d.key===x.key;})&&!out.some(function(y){return y.key===x.key;}))out.push({key:x.key,visible:x.visible!==false});});defaults.forEach(function(d,index){if(!out.some(function(x){return x.key===d.key;})){var next=defaults.slice(index+1).find(function(candidate){return out.some(function(x){return x.key===candidate.key;});});var insertAt=next?out.findIndex(function(x){return x.key===next.key;}):out.length;out.splice(insertAt,0,{key:d.key,visible:true});}});return out;}
function renderOrderedEditor(id,items,defaults,prefix){var root=$(id);root.innerHTML=items.map(function(x,i){var label=(defaults.find(function(d){return d.key===x.key;})||{}).label||x.key;return '<div class="ordered-row"><label><input type="checkbox" data-'+prefix+'-visible="'+i+'" '+(x.visible?'checked':'')+'> '+escapeHtml(label)+'</label><span class="ordered-position">'+(i+1)+'</span><div><button type="button" class="secondary" data-'+prefix+'-move="up" data-index="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="secondary" data-'+prefix+'-move="down" data-index="'+i+'" '+(i===items.length-1?'disabled':'')+'>↓</button></div></div>';}).join('');}
function bindOrderedEditor(id,items,defaults,prefix){var root=$(id);root.addEventListener('change',function(e){var el=e.target;if(!el.matches('[data-'+prefix+'-visible]'))return;var i=Number(el.getAttribute('data-'+prefix+'-visible'));if(items[i])items[i].visible=el.checked;setSettingsDirty(true);sendContentPreview();});root.addEventListener('click',function(e){var b=e.target.closest('[data-'+prefix+'-move]');if(!b)return;var i=Number(b.getAttribute('data-index')),to=b.getAttribute('data-'+prefix+'-move')==='up'?i-1:i+1;if(to<0||to>=items.length)return;var v=items.splice(i,1)[0];items.splice(to,0,v);renderOrderedEditor(id,items,defaults,prefix);setSettingsDirty(true);sendContentPreview();});}
bindOrderedEditor('home-layout-editor',homeLayoutWorking,HOME_LAYOUT_DEFAULTS,'home');
bindOrderedEditor('nav-layout-editor',navItemsWorking,NAV_ITEMS_DEFAULTS,'nav');


var DESIGN_DEFAULTS={
 navy:'#18212b',char:'#20252b',silver:'#c5cbd2',light:'#e8ebef',steel:'#7893aa',radius:10,width:1040,font:'ibm',
 siteBg:'#050c16',panel:'#0b1a2a',panelRaised:'#10243a',accent:'#20bdf5',accentSoft:'#8bdfff',text:'#eef6fc',muted:'#adbdcb',brightness:0
};
var DESIGN_THEME_COLORS=['siteBg','panel','panelRaised','accent','accentSoft','text','muted'];
var DESIGN_PRESETS={
 classic:Object.assign({},DESIGN_DEFAULTS),
 steel:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#071522',panel:'#10283a',panelRaised:'#17384f',accent:'#35bdf0',accentSoft:'#a2e5ff',text:'#eff9ff',muted:'#b7cbd9',brightness:0}),
 midnight:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#070711',panel:'#111426',panelRaised:'#1a2038',accent:'#9a8cff',accentSoft:'#c9c1ff',text:'#f4f2ff',muted:'#b9b5ca',brightness:0}),
 arctic:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#eaf1f7',panel:'#ffffff',panelRaised:'#dce8f2',accent:'#126f9c',accentSoft:'#285b7a',text:'#f7fbff',muted:'#a6b5c2',brightness:0}),
 emerald:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#071a15',panel:'#0e2b22',panelRaised:'#174133',accent:'#35d69b',accentSoft:'#a0f1ce',text:'#f0fff8',muted:'#b6d2c5',brightness:0}),
 violet:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#100c22',panel:'#1b1636',panelRaised:'#2a2250',accent:'#9b83ff',accentSoft:'#d0c4ff',text:'#f8f5ff',muted:'#c5bddc',brightness:0}),
 ember:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#1a100d',panel:'#2c1b16',panelRaised:'#40271e',accent:'#ff925c',accentSoft:'#ffd0ae',text:'#fff7f1',muted:'#dfc2b4',brightness:0}),
 graphite:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#111820',panel:'#202b35',panelRaised:'#30404d',accent:'#8db7d2',accentSoft:'#d1e8f6',text:'#f4f9fc',muted:'#bdcbd4',brightness:0}),
 sand:Object.assign({},DESIGN_DEFAULTS,{siteBg:'#f0ede6',panel:'#fffdf8',panelRaised:'#e6ded0',accent:'#946633',accentSoft:'#70502d',text:'#fffdf8',muted:'#a89b87',brightness:0})
};
function syncDesignPresetSelection(){
 var keys=['siteBg','panel','panelRaised','accent','accentSoft','text','muted','brightness'];
 var selected=Object.keys(DESIGN_PRESETS).find(function(name){return keys.every(function(key){return String(DESIGN_PRESETS[name][key])===String(designWorking[key]);});});
 document.querySelectorAll('[data-design-preset]').forEach(function(btn){btn.setAttribute('aria-pressed',btn.dataset.designPreset===selected?'true':'false');});
}
var designWorking=Object.assign({},DESIGN_DEFAULTS);
function normalizeDesign(value){
 var d=Object.assign({},DESIGN_DEFAULTS,value||{});
 ['navy','char','silver','light','steel'].concat(DESIGN_THEME_COLORS).forEach(function(k){if(!/^#[0-9a-f]{6}$/i.test(String(d[k]||'')))d[k]=DESIGN_DEFAULTS[k];});
 d.radius=Math.max(0,Math.min(24,Number(d.radius)||0));
 d.width=Math.max(860,Math.min(1440,Number(d.width)||1040));
 d.brightness=Math.max(0,Math.min(35,Math.round(Number(d.brightness)||0)));
 if(['ibm','system','tahoma','arial'].indexOf(d.font)<0)d.font='ibm';
 return d;
}
function designMixWithWhite(hex,amount){var n=parseInt(String(hex).slice(1),16),p=Math.max(0,Math.min(35,Number(amount)||0))/100,r=(n>>16)&255,g=(n>>8)&255,b=n&255;return '#'+[r,g,b].map(function(v){return Math.round(v+(255-v)*p).toString(16).padStart(2,'0');}).join('');}
function designLuminance(hex){var n=parseInt(String(hex).slice(1),16),a=[(n>>16)&255,(n>>8)&255,n&255].map(function(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*a[0]+.7152*a[1]+.0722*a[2];}
function designContrast(a,b){var x=designLuminance(a),y=designLuminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
function designSafeInk(preferred,surfaces){surfaces=(surfaces||[]).filter(Boolean);if(surfaces.every(function(bg){return designContrast(preferred,bg)>=4.5;}))return preferred;var dark='#071522',light='#f7fbff',d=Math.min.apply(null,surfaces.map(function(bg){return designContrast(dark,bg);})),l=Math.min.apply(null,surfaces.map(function(bg){return designContrast(light,bg);}));return l>=d?light:dark;}
function applyAdminDesignTheme(){
 var root=document.documentElement,bg=designMixWithWhite(designWorking.siteBg,designWorking.brightness),panel=designMixWithWhite(designWorking.panel,designWorking.brightness),raised=designMixWithWhite(designWorking.panelRaised,designWorking.brightness);
 var bgInk=designSafeInk(designWorking.text,[bg]),bgMuted=designSafeInk(designWorking.muted,[bg]),panelInk=designSafeInk(designWorking.text,[panel]),panelMuted=designSafeInk(designWorking.muted,[panel]),raisedInk=designSafeInk(designWorking.text,[raised]),raisedMuted=designSafeInk(designWorking.muted,[raised]),accentInk=designSafeInk('#071522',[designWorking.accent,designWorking.accentSoft]);
 var vars={
  '--admin-bg':bg,'--admin-surface':panel,'--admin-surface-raised':raised,
  '--admin-ink':bgInk,'--admin-muted':bgMuted,'--admin-panel-ink':panelInk,'--admin-panel-muted':panelMuted,
  '--admin-raised-ink':raisedInk,'--admin-raised-muted':raisedMuted,
  '--admin-accent':designWorking.accent,'--admin-accent-soft':designWorking.accentSoft,'--admin-accent-ink':accentInk,
  '--admin-border':'rgba('+parseInt(designWorking.accent.slice(1,3),16)+', '+parseInt(designWorking.accent.slice(3,5),16)+', '+parseInt(designWorking.accent.slice(5,7),16)+', .34)'
 };
 var targets=[root,document.body].filter(Boolean);targets.forEach(function(target){Object.keys(vars).forEach(function(key){target.style.setProperty(key,vars[key]);});});
}
async function loadAdminThemeOnly(){
 try{var r=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(!r.error&&r.data&&r.data.settings)designWorking=normalizeDesign(r.data.settings.design);}catch(e){}
 applyAdminDesignTheme();
}
function updateDesignMiniPreview(){
 applyAdminDesignTheme();
 var preview=$('design-live-preview');
 if(preview){
  var bg=designMixWithWhite(designWorking.siteBg,designWorking.brightness),panel=designMixWithWhite(designWorking.panel,designWorking.brightness),raised=designMixWithWhite(designWorking.panelRaised,designWorking.brightness);
  var vars={
   '--design-preview-bg':bg,'--design-preview-panel':panel,'--design-preview-raised':raised,
   '--design-preview-accent':designWorking.accent,'--design-preview-accent-soft':designWorking.accentSoft,
   '--design-preview-text':designSafeInk(designWorking.text,[bg]),
   '--design-preview-muted':designSafeInk(designWorking.muted,[raised]),
   '--design-preview-panel-text':designSafeInk(designWorking.text,[panel]),
   '--design-preview-panel-muted':designSafeInk(designWorking.muted,[panel]),
   '--design-preview-raised-text':designSafeInk(designWorking.text,[raised]),
   '--design-preview-brightness':'0',
   '--design-preview-radius':designWorking.radius+'px'
  };
  Object.keys(vars).forEach(function(key){preview.style.setProperty(key,vars[key]);});
 }
 DESIGN_THEME_COLORS.forEach(function(key){var output=document.querySelector('[data-design-hex="'+key+'"]');if(output)output.textContent=designWorking[key].toUpperCase();});
 var accentOutput=$('design-live-preview-accent');if(accentOutput)accentOutput.textContent=designWorking.accent.toUpperCase();
}
function renderDesignControls(){
 designWorking=normalizeDesign(designWorking);
 ['navy','char','silver','light','steel'].concat(DESIGN_THEME_COLORS).forEach(function(k){$('design-'+k).value=designWorking[k];});
 $('design-radius').value=designWorking.radius;$('design-radius-value').textContent=designWorking.radius+'px';
 $('design-width').value=designWorking.width;$('design-width-value').textContent=designWorking.width+'px';
 $('design-brightness').value=designWorking.brightness;$('design-brightness-value').textContent=designWorking.brightness+'%';
 $('design-font').value=designWorking.font;
 updateDesignMiniPreview();
 syncDesignPresetSelection();
}
function readDesignControls(){
 var d={};
 ['navy','char','silver','light','steel'].concat(DESIGN_THEME_COLORS).forEach(function(k){d[k]=$('design-'+k).value;});
 d.radius=Number($('design-radius').value);d.width=Number($('design-width').value);d.font=$('design-font').value;d.brightness=Number($('design-brightness').value);
 designWorking=normalizeDesign(d);
 $('design-radius-value').textContent=designWorking.radius+'px';$('design-width-value').textContent=designWorking.width+'px';$('design-brightness-value').textContent=designWorking.brightness+'%';
 updateDesignMiniPreview();
 syncDesignPresetSelection();
 return designWorking;
}
function applyPreset(name){if(!DESIGN_PRESETS[name])return;designWorking=Object.assign({},DESIGN_PRESETS[name]);renderDesignControls();syncDesignPresetSelection();setSettingsDirty(true);sendContentPreview();}
function bindDesignControls(){
 $('settings-form').addEventListener('input',function(e){if(e.target.id&&e.target.id.indexOf('design-')===0){readDesignControls();sendContentPreview();}});
 $('settings-form').addEventListener('change',function(e){if(e.target.id&&e.target.id.indexOf('design-')===0){readDesignControls();sendContentPreview();}});
 $('settings-form').addEventListener('click',function(e){var p=e.target.closest('[data-design-preset]');if(p)applyPreset(p.dataset.designPreset);});
 $('design-reset').onclick=function(){designWorking=Object.assign({},DESIGN_DEFAULTS);renderDesignControls();setSettingsDirty(true);sendContentPreview();};
}
bindDesignControls();

async function loadSiteSettingsAdmin(){var r=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(r.error){homeLayoutWorking=normalizeOrderedItems(null,HOME_LAYOUT_DEFAULTS);navItemsWorking=normalizeOrderedItems(null,NAV_ITEMS_DEFAULTS);renderOrderedEditor('home-layout-editor',homeLayoutWorking,HOME_LAYOUT_DEFAULTS,'home');renderOrderedEditor('nav-layout-editor',navItemsWorking,NAV_ITEMS_DEFAULTS,'nav');$('set-brand-name').value='EP Services';$('set-site-title').value='EP Services | الخدمات الأكاديمية والهندسية';$('set-site-description').value='منصة مستقلة للخدمات الأكاديمية والهندسية.';$('set-whatsapp').value='9647838455282';$('set-phone').value='07838455282';$('set-telegram').value='https://t.me/t_electricpulse';$('set-ep-telegram').value='https://t.me/t_electricpulse';$('set-services-telegram').value='https://t.me/EPservicces';$('set-logo-url').value='';$('set-hero-image-url').value='';$('set-hero-image-file').value='';customPagesWorking=[];pageBlocksWorking={};renderCustomPagesList();syncCustomPreviewOptions();designWorking=Object.assign({},DESIGN_DEFAULTS);renderDesignControls();msg('settings-message','نفّذ supabase/site-content.sql لتفعيل حفظ إعدادات الموقع.');sendContentPreview();return;}var v=r.data&&r.data.settings||{};customPagesWorking=normalizeCustomPages(v.customPages);pageBlocksWorking=normalizePageBlocks(v.pageBlocks);renderCustomPagesList();syncCustomPreviewOptions();designWorking=normalizeDesign(v.design);renderDesignControls();homeLayoutWorking=normalizeOrderedItems(v.homeLayout,HOME_LAYOUT_DEFAULTS);navItemsWorking=normalizeOrderedItems(v.navItems,NAV_ITEMS_DEFAULTS);renderOrderedEditor('home-layout-editor',homeLayoutWorking,HOME_LAYOUT_DEFAULTS,'home');renderOrderedEditor('nav-layout-editor',navItemsWorking,NAV_ITEMS_DEFAULTS,'nav');$('set-brand-name').value=v.brandName||'EP Services';$('set-site-title').value=v.siteTitle||'EP Services | الخدمات الأكاديمية والهندسية';$('set-site-description').value=v.siteDescription||'منصة مستقلة للخدمات الأكاديمية والهندسية.';$('set-logo-url').value=v.logoUrl||'';$('set-logo-file').value='';$('set-hero-image-url').value=v.heroImage||'';$('set-hero-image-file').value='';$('set-whatsapp').value=v.whatsapp||'9647838455282';$('set-phone').value=v.phoneDisplay||'07838455282';$('set-telegram').value=v.telegram||'https://t.me/t_electricpulse';var social={};(v.socials||[]).forEach(function(x){social[x.name]=x.url||'';});$('set-facebook').value=social.Facebook||'';$('set-instagram').value=social.Instagram||'';$('set-youtube').value=social.YouTube||'';$('set-ep-telegram').value=social['Electric Pulse Telegram']||'https://t.me/t_electricpulse';$('set-services-telegram').value=social['EP Services Telegram']||'https://t.me/EPservicces';setSettingsDirty(false);sendContentPreview();}
$('settings-form').addEventListener('submit',async function(e){e.preventDefault();var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('settings-message','جارٍ حفظ الإعدادات…');var v={brandName:$('set-brand-name').value.trim(),siteTitle:$('set-site-title').value.trim(),siteDescription:$('set-site-description').value.trim(),logoUrl:$('set-logo-url').value.trim(),heroImage:$('set-hero-image-url').value.trim(),design:readDesignControls(),whatsapp:$('set-whatsapp').value.replace(/[^0-9]/g,''),phoneDisplay:$('set-phone').value.trim(),telegram:$('set-telegram').value.trim(),socials:[{name:'Facebook',url:$('set-facebook').value.trim()},{name:'Instagram',url:$('set-instagram').value.trim()},{name:'YouTube',url:$('set-youtube').value.trim()},{name:'Electric Pulse Telegram',url:$('set-ep-telegram').value.trim()},{name:'EP Services Telegram',url:$('set-services-telegram').value.trim()}],homeLayout:homeLayoutWorking.map(function(x){return {key:x.key,visible:x.visible};}),navItems:navItemsWorking.map(function(x){return {key:x.key,visible:x.visible};}),customPages:customPagesWorking,pageBlocks:pageBlocksWorking};try{var logoFile=$('set-logo-file').files[0],heroFile=$('set-hero-image-file').files[0];if(logoFile)v.logoUrl=await uploadSiteImage(logoFile,'logo');if(heroFile)v.heroImage=await uploadSiteImage(heroFile,'hero');}catch(err){btn.disabled=false;msg('settings-message','تعذر رفع الشعار: '+(err.message||'خطأ غير معروف'));return;}if(v.logoUrl&&!/^https:\/\//i.test(v.logoUrl)){btn.disabled=false;msg('settings-message','رابط الشعار يجب أن يبدأ بـ HTTPS.');return;}if(v.heroImage&&!/^https:\/\//i.test(v.heroImage)){btn.disabled=false;msg('settings-message','رابط صورة الواجهة يجب أن يبدأ بـ HTTPS.');return;}if(v.whatsapp.length<10){btn.disabled=false;msg('settings-message','أدخل رقم واتساب دولياً بصورة صحيحة.');return;}var r=await client.from('site_settings').upsert({id:1,settings:v,updated_at:new Date().toISOString()},{onConflict:'id'});btn.disabled=false;if(r.error){msg('settings-message','تعذر الحفظ: '+r.error.message);return;}msg('settings-message','تم حفظ إعدادات الموقع.');setSettingsDirty(false);$('set-logo-file').value='';$('set-hero-image-file').value='';try{localStorage.setItem('ep-site-settings-updated',String(Date.now()));}catch(storageError){}sendContentPreview();});

/* ---- custom page builder ---- */
var CUSTOM_PAGE_TYPES=[{value:'hero',label:'واجهة رئيسية'},{value:'text',label:'قسم نصي'},{value:'image',label:'صورة'},{value:'features',label:'مميزات وقائمة'},{value:'cta',label:'دعوة لاتخاذ إجراء'}];
var CUSTOM_PAGE_RESERVED=['home','about','services','service','report-order','reports','portfolio','request','contact','faq','privacy','terms','page'];
var BUILTIN_SITE_PAGES=[
 {key:'home',title:'الرئيسية',description:'الواجهة الرئيسية، المقدمة، المميزات والدعوة إلى التواصل.',route:'home',section:'home',group:'الصفحات الرئيسية'},
 {key:'about',title:'من نحن',description:'التعريف بالمنصة والرؤية والرسالة والقيم والجودة.',route:'about',section:'about',group:'الصفحات الرئيسية'},
 {key:'services',title:'الخدمات',description:'تفاصيل الخدمات الأربعة وما تتضمنه والمتطلبات.',route:'services',section:'services',group:'الصفحات الرئيسية'},
 {key:'service-details',title:'تفاصيل الخدمة',description:'صفحة تفاصيل كل خدمة وآلية عرض نطاقها ومتطلباتها.',route:'service/reports',section:'services',group:'الصفحات الرئيسية'},
 {key:'process',title:'آلية العمل',description:'خطوات العمل والإرشادات المعروضة ضمن الصفحة الرئيسية.',route:'home',section:'process',group:'أقسام الصفحة الرئيسية'},
 {key:'interface',title:'رسائل النماذج والتنبيهات',description:'التسميات العامة ورسائل التحقق والتنبيهات التي تظهر داخل النماذج.',route:'request',section:'interface',group:'عناصر مشتركة'},
 {key:'portfolio',title:'أعمالنا',description:'مقدمة المعرض وتصنيفاته، مع إدارة الأعمال المنشورة وصورها.',route:'portfolio',section:'portfolio',group:'الصفحات الرئيسية',manager:'portfolio'},
 {key:'reports',title:'مكتبة التقارير',description:'محتوى المكتبة والبحث، إضافة التقارير الجاهزة وأسعارها وتفاصيلها.',route:'reports',section:'reports',group:'الصفحات الرئيسية',manager:'reports'},
 {key:'report-order',title:'طلب نسخة من تقرير',description:'نموذج الطلب المرتبط بكل تقرير؛ اختر تقريراً من المكتبة لفتح نموذج النسخة المخصصة.',route:'reports',section:'reports',group:'الصفحات الرئيسية'},
 {key:'request',title:'تقديم طلب خدمة',description:'مقدمة النموذج وحقوله ورسائل الإرشاد ورفع الملفات.',route:'request',section:'request',group:'الصفحات الرئيسية'},
 {key:'contact',title:'تواصل معنا',description:'بيانات التواصل وأزرار واتساب وتيليغرام وروابط الحسابات.',route:'contact',section:'contact',group:'الصفحات الرئيسية'},
 {key:'faq',title:'الأسئلة الشائعة',description:'عنوان الصفحة والأسئلة والأجوبة.',route:'faq',section:'faq',group:'الصفحات الرئيسية'},
 {key:'privacy',title:'سياسة الخصوصية',description:'المقدمة وفقرات سياسة الخصوصية.',route:'privacy',section:'legal',group:'الصفحات القانونية'},
 {key:'terms',title:'الشروط والأحكام',description:'مقدمة الشروط والأحكام وفقراتها.',route:'terms',section:'legal',group:'الصفحات القانونية'},
 {key:'site-footer',title:'التذييل والقوائم',description:'أسماء روابط التنقل والنص التعريفي والتذييل والعبارة التعريفية.',route:'home',section:'footer',group:'عناصر مشتركة'}
];


$('page-elements-cancel').onclick=closePageElementsEditor;
$('page-elements-add').onclick=function(){if(!pageElementsDraft)return;if(pageElementsDraft.length>=30){msg('page-elements-message','الحد الأقصى 30 عنصراً لكل صفحة.');return;}syncPageElementsDraft();pageElementsDraft.push(blankPageElement($('page-elements-type').value));renderPageElementBlocks();setPageElementsDirty(true);sendContentPreview();};
$('page-elements-form').addEventListener('input',function(){if(!pageElementsDraft)return;syncPageElementsDraft();setPageElementsDirty(true);});
$('page-elements-form').addEventListener('change',function(){if(!pageElementsDraft)return;syncPageElementsDraft();setPageElementsDirty(true);});
$('page-elements-blocks').addEventListener('change',async function(e){var input=e.target.closest('[data-element-image-upload]');if(!input||!pageElementsDraft)return;var file=input.files&&input.files[0];if(!file)return;var index=Number(input.dataset.elementImageUpload);if(!pageElementsDraft[index])return;input.disabled=true;msg('page-elements-message','جارٍ رفع الصورة…');try{var url=await uploadSiteImage(file,'page');pageElementsDraft[index].imageUrl=url;renderPageElementBlocks();setPageElementsDirty(true);sendContentPreview();msg('page-elements-message','تم رفع الصورة. احفظ التغييرات لإضافتها إلى الصفحة.');}catch(err){input.disabled=false;msg('page-elements-message','تعذر رفع الصورة: '+(err.message||'خطأ غير معروف'));}});
$('page-elements-blocks').addEventListener('click',function(e){if(!pageElementsDraft)return;var del=e.target.closest('[data-element-delete]'),move=e.target.closest('[data-element-move]');syncPageElementsDraft();if(del){pageElementsDraft.splice(Number(del.dataset.elementDelete),1);renderPageElementBlocks();setPageElementsDirty(true);sendContentPreview();return;}if(move){var i=Number(move.dataset.elementIndex),to=move.dataset.elementMove==='up'?i-1:i+1;if(to<0||to>=pageElementsDraft.length)return;var item=pageElementsDraft.splice(i,1)[0];pageElementsDraft.splice(to,0,item);renderPageElementBlocks();setPageElementsDirty(true);sendContentPreview();}});
$('page-elements-form').addEventListener('submit',async function(e){e.preventDefault();if(!pageElementsDraft||!activePageElementsKey)return;syncPageElementsDraft();for(var i=0;i<pageElementsDraft.length;i++){var b=pageElementsDraft[i];if(b.imageUrl&&!/^https:\/\//i.test(b.imageUrl)){msg('page-elements-message','رابط الصورة في العنصر '+(i+1)+' يجب أن يبدأ بـ HTTPS.');return;}if(b.buttonUrl&&!( /^https:\/\//i.test(b.buttonUrl)||/^#\/[a-z0-9/_-]+$/i.test(b.buttonUrl))){msg('page-elements-message','رابط الزر في العنصر '+(i+1)+' غير صالح.');return;}}var previous=JSON.parse(JSON.stringify(pageBlocksWorking));pageBlocksWorking[activePageElementsKey]=JSON.parse(JSON.stringify(pageElementsDraft));var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('page-elements-message','جارٍ حفظ إضافات الصفحة…');try{await persistPageElements();btn.disabled=false;setPageElementsDirty(false);msg('page-elements-message','تم حفظ الإضافات بنجاح، وأصبحت جزءاً من الصفحة.');sendContentPreview();}catch(err){pageBlocksWorking=previous;btn.disabled=false;msg('page-elements-message','تعذر حفظ الإضافات: '+(err.message||'خطأ غير معروف'));}});

function normalizePageBlocks(raw){var out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;Object.keys(raw).slice(0,40).forEach(function(key){if(!/^[a-z0-9][a-z0-9/-]{0,70}$/i.test(key))return;out[key]=(Array.isArray(raw[key])?raw[key]:[]).slice(0,30).map(function(b){b=b||{};return {type:['hero','text','image','features','cta'].indexOf(b.type)>=0?b.type:'text',titleAr:String(b.titleAr||''),titleEn:String(b.titleEn||''),bodyAr:String(b.bodyAr||''),bodyEn:String(b.bodyEn||''),imageUrl:String(b.imageUrl||''),buttonAr:String(b.buttonAr||''),buttonEn:String(b.buttonEn||''),buttonUrl:String(b.buttonUrl||''),position:b.position==='before'?'before':'after'};});});return out;}
function pageBlocksForPreview(){var copy=JSON.parse(JSON.stringify(pageBlocksWorking||{}));if(pageElementsDraft&&activePageElementsKey)copy[activePageElementsKey]=JSON.parse(JSON.stringify(pageElementsDraft));return copy;}
function pageBlocksKeyForSitePage(page){return !page?'home':page.key==='report-order'?'report-order':page.route||'home';}
function blankPageElement(type){return {type:type||'text',titleAr:'عنوان الحقل أو القسم',titleEn:'Section title',bodyAr:'اكتب النص الذي سيظهر في هذه الصفحة.',bodyEn:'Write the content shown on this page.',imageUrl:'',buttonAr:'',buttonEn:'',buttonUrl:'',position:'after'};}
function setPageElementsDirty(value){pageElementsDirty=!!value;var el=$('page-elements-dirty');if(el){el.textContent=pageElementsDirty?'توجد تغييرات غير محفوظة':'كل الإضافات محفوظة';el.classList.toggle('is-dirty',pageElementsDirty);}}
function renderPageElementBlocks(){var root=$('page-elements-blocks');if(!root)return;root.innerHTML=(pageElementsDraft||[]).map(function(b,i){return '<article class="custom-page-block page-element-card" data-element-card="'+i+'"><div class="custom-page-block-top"><b>العنصر '+(i+1)+'</b><div><button type="button" class="secondary" data-element-move="up" data-element-index="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="secondary" data-element-move="down" data-element-index="'+i+'" '+(i===pageElementsDraft.length-1?'disabled':'')+'>↓</button><button type="button" class="danger" data-element-delete="'+i+'">حذف</button></div></div><div class="editor-grid"><label>نوع العنصر<select data-element-index="'+i+'" data-element-key="type"><option value="text"'+(b.type==='text'?' selected':'')+'>حقل نصي / محتوى</option><option value="hero"'+(b.type==='hero'?' selected':'')+'>عنوان بارز</option><option value="image"'+(b.type==='image'?' selected':'')+'>صورة</option><option value="features"'+(b.type==='features'?' selected':'')+'>قائمة / مميزات</option><option value="cta"'+(b.type==='cta'?' selected':'')+'>زر / دعوة لاتخاذ إجراء</option></select></label><label>مكان الظهور<select data-element-index="'+i+'" data-element-key="position"><option value="after"'+(b.position!=='before'?' selected':'')+'>بعد المحتوى الأصلي</option><option value="before"'+(b.position==='before'?' selected':'')+'>قبل المحتوى الأصلي</option></select></label><label>العنوان بالعربية<input data-element-index="'+i+'" data-element-key="titleAr" value="'+escapeHtml(b.titleAr)+'" maxlength="180"></label><label>Title in English<input data-element-index="'+i+'" data-element-key="titleEn" value="'+escapeHtml(b.titleEn)+'" maxlength="180"></label><label class="wide">النص / محتوى الحقل بالعربية<textarea data-element-index="'+i+'" data-element-key="bodyAr" rows="3" maxlength="5000">'+escapeHtml(b.bodyAr)+'</textarea></label><label class="wide">Content in English<textarea data-element-index="'+i+'" data-element-key="bodyEn" rows="3" maxlength="5000">'+escapeHtml(b.bodyEn)+'</textarea></label><label class="wide">رابط الصورة (HTTPS)<input data-element-index="'+i+'" data-element-key="imageUrl" type="url" value="'+escapeHtml(b.imageUrl)+'" placeholder="https://..."></label><label class="wide">رفع صورة من جهازك<input type="file" data-element-image-upload="'+i+'" accept="image/png,image/jpeg,image/webp"><small>PNG أو JPG أو WEBP، بحد أقصى 8MB.</small></label><label>نص الزر بالعربية<input data-element-index="'+i+'" data-element-key="buttonAr" value="'+escapeHtml(b.buttonAr)+'"></label><label>Button text<input data-element-index="'+i+'" data-element-key="buttonEn" value="'+escapeHtml(b.buttonEn)+'"></label><label class="wide">رابط الزر (HTTPS أو رابط داخلي #/)<input data-element-index="'+i+'" data-element-key="buttonUrl" value="'+escapeHtml(b.buttonUrl)+'" placeholder="https://... أو #/contact"></label></div><p class="custom-page-block-hint">'+(b.type==='image'?'سيظهر العنصر كصورة مستقلة.':b.type==='features'?'كل سطر من النص يظهر كعنصر مستقل.':b.type==='cta'?'سيظهر عنوان ومحتوى وزر إجراء.':b.type==='hero'?'سيظهر كعنوان افتتاحي بارز.':'حقل محتوى نصي يظهر ضمن الصفحة المختارة.')+'</p></article>';}).join('')||'<div class="empty">لم تضف عناصر إلى هذه الصفحة بعد. استخدم «إضافة عنصر» للبدء.</div>';}
function openPageElementsEditor(key){var keepDraft=pageElementsDirty&&activePageElementsKey===key;if(pageElementsDirty&&!keepDraft&&!window.confirm('توجد إضافات غير محفوظة. هل تريد تركها وفتح صفحة أخرى؟'))return;if(pagesDirty&&!window.confirm('توجد تغييرات غير محفوظة في محرر الصفحة الجديدة. هل تريد تركها وفتح إضافات صفحة الموقع؟'))return;if(pagesDirty){customPageDraft=null;setPagesDirty(false);}showCustomPageForm(false);$('page-elements-form').hidden=false;if(!keepDraft)pageElementsDraft=JSON.parse(JSON.stringify(pageBlocksWorking[key]||[]));activePageElementsKey=key;$('page-elements-key').value=key;var page=BUILTIN_SITE_PAGES.find(function(p){return p.key===key;})||BUILTIN_SITE_PAGES.find(function(p){return pageBlocksKeyForSitePage(p)===key&&p.key!=='interface'&&p.key!=='process'&&p.key!=='site-footer';});$('page-elements-title').textContent='إضافات صفحة: '+(page?page.title:key);$('page-elements-form').hidden=false;renderPageElementBlocks();setPageElementsDirty(keepDraft);var picker=$('content-preview-route');if(picker)picker.value=key;sendContentPreview();$('page-elements-form').scrollIntoView({behavior:'smooth',block:'start'});}
function syncPageElementsDraft(){if(!pageElementsDraft)return;Array.prototype.forEach.call($('page-elements-blocks').querySelectorAll('[data-element-index][data-element-key]'),function(el){var i=Number(el.dataset.elementIndex),key=el.dataset.elementKey;if(pageElementsDraft[i])pageElementsDraft[i][key]=el.value;});sendContentPreview();}
async function persistPageElements(){var read=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(read.error)throw read.error;var settings=Object.assign({},read.data&&read.data.settings||{});settings.pageBlocks=pageBlocksWorking;var saved=await client.from('site_settings').upsert({id:1,settings:settings,updated_at:new Date().toISOString()},{onConflict:'id'});if(saved.error)throw saved.error;}
function closePageElementsEditor(){if(pageElementsDirty&&!window.confirm('توجد إضافات غير محفوظة. هل تريد إغلاق المحرر وإهمالها؟'))return;$('page-elements-form').hidden=true;pageElementsDraft=null;activePageElementsKey='';setPageElementsDirty(false);sendContentPreview();}

function normalizeCustomPages(rows){return (Array.isArray(rows)?rows:[]).slice(0,40).map(function(p){p=p||{};var placement=p.placement==='sub'&&String(p.parentPage||'')?'sub':'main';return {id:String(p.id||''),slug:String(p.slug||'').toLowerCase(),titleAr:String(p.titleAr||''),titleEn:String(p.titleEn||''),description:String(p.description||''),published:p.published===true,showInNav:p.showInNav!==false,placement:placement,parentPage:placement==='sub'?String(p.parentPage||''):'',navOrder:Math.max(1,Math.min(999,Number.isFinite(Number(p.navOrder))?Math.trunc(Number(p.navOrder)):100)),sections:(Array.isArray(p.sections)?p.sections:[]).slice(0,24).map(function(b){b=b||{};return {type:CUSTOM_PAGE_TYPES.some(function(t){return t.value===b.type;})?b.type:'text',titleAr:String(b.titleAr||''),titleEn:String(b.titleEn||''),bodyAr:String(b.bodyAr||''),bodyEn:String(b.bodyEn||''),imageUrl:String(b.imageUrl||''),buttonAr:String(b.buttonAr||''),buttonEn:String(b.buttonEn||''),buttonUrl:String(b.buttonUrl||'')};})};}).filter(function(p){return /^[a-z0-9][a-z0-9-]{1,47}$/.test(p.slug);});}
function customPagesForPreview(){var out=customPagesWorking.map(function(p){return JSON.parse(JSON.stringify(p));});if(customPageDraft){var i=out.findIndex(function(p){return p.id===customPageDraft.id;});var copy=JSON.parse(JSON.stringify(customPageDraft));if(i>=0)out[i]=copy;else out.push(copy);}return out;}
function setPagesDirty(value){pagesDirty=!!value;var el=$('custom-page-dirty-state');if(el){el.textContent=pagesDirty?'توجد تغييرات غير محفوظة':'كل الصفحات محفوظة';el.classList.toggle('is-dirty',pagesDirty);}}
function pageId(){return window.crypto&&crypto.randomUUID?crypto.randomUUID():'page-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
function pageTitle(p){return p.titleAr||p.titleEn||p.slug;}
var previewRevealTimer=null;function revealPreviewPanel(){var panel=$('site-preview-panel'),workspace=$('dashboard-workspace'),toggle=$('preview-collapse');if(!panel||!workspace)return;workspace.classList.add('preview-enabled');panel.hidden=false;if(panel.classList.contains('preview-collapsed')){panel.classList.remove('preview-collapsed');workspace.classList.remove('preview-collapsed');if(toggle){toggle.textContent='تصغير';toggle.setAttribute('aria-expanded','true');}}clearTimeout(previewRevealTimer);previewRevealTimer=setTimeout(function(){if(!panel.hidden)panel.scrollIntoView({behavior:'smooth',block:'start'});},140);}
function previewPageRoute(slug){syncCustomPreviewOptions();var picker=$('content-preview-route');if(picker)picker.value='page/'+slug;revealPreviewPanel();sendContentPreview();}
function syncCustomPreviewOptions(){var picker=$('content-preview-route');if(!picker)return;Array.prototype.forEach.call(picker.querySelectorAll('option[data-custom-page-option]'),function(x){x.remove();});customPagesForPreview().forEach(function(p){if(!p.slug||!/^[a-z0-9][a-z0-9-]{1,47}$/.test(p.slug))return;var o=document.createElement('option');o.value='page/'+p.slug;o.textContent='صفحة: '+pageTitle(p);o.dataset.customPageOption='1';picker.appendChild(o);});}
function pageParentLabel(ref){if(!ref)return '';if(ref.indexOf('site:')===0){var native=BUILTIN_SITE_PAGES.find(function(p){return p.key===ref.slice(5);});return native?native.title:'صفحة أساسية';}if(ref.indexOf('custom:')===0){var parent=customPagesWorking.find(function(p){return p.slug===ref.slice(7);});return parent?pageTitle(parent):'صفحة رئيسية مضافة';}return '';}
function customPageParents(){return customPagesWorking.filter(function(p){return p.placement!=='sub'&&p.id!== (customPageDraft&&customPageDraft.id);}).sort(function(a,b){return (a.navOrder||100)-(b.navOrder||100);});}
function renderCustomPageParentOptions(selected){var select=$('custom-page-parent');if(!select)return;var options=['<option value="">اختر الصفحة الرئيسية التابعة لها…</option>'];var keys=['home','about','services','reports','portfolio','request','contact','faq','privacy','terms'];keys.forEach(function(key){var p=BUILTIN_SITE_PAGES.find(function(x){return x.key===key;});if(p)options.push('<option value="site:'+key+'">'+escapeHtml(p.title)+'</option>');});customPageParents().forEach(function(p){options.push('<option value="custom:'+escapeHtml(p.slug)+'">'+escapeHtml(pageTitle(p))+' — صفحة رئيسية</option>');});select.innerHTML=options.join('');select.value=selected||'';}
function refreshCustomPagePlacementUI(){var placement=$('custom-page-placement'),wrap=$('custom-page-parent-wrap'),parent=$('custom-page-parent'),isSub=placement&&placement.value==='sub';if(wrap)wrap.hidden=!isSub;if(parent)parent.required=!!isSub;}
function sortedPages(rows){return rows.slice().sort(function(a,b){return (Number(a.navOrder)||100)-(Number(b.navOrder)||100);});}
function customPageCard(p,depth,parentTitle){var sub=depth>0,meta=sub?'صفحة فرعية ضمن: '+parentTitle:'صفحة رئيسية';return '<article class="catalog-item custom-page-item '+(sub?'custom-page-nested':'')+'" style="--page-depth:'+depth+'"><div><b>'+escapeHtml(pageTitle(p))+'</b><div class="meta">/'+escapeHtml(p.slug)+' · '+meta+' · ترتيب '+escapeHtml(String(p.navOrder||1))+' · '+(p.published?'منشورة':'مسودة')+' · '+p.sections.length+' أقسام'+(p.showInNav?' · تظهر بالقائمة':' · مخفية من القائمة')+'</div></div><div class="catalog-actions"><button type="button" class="secondary" data-custom-page-edit="'+escapeHtml(p.id)+'">فتح الصفحة وتحريرها</button><button type="button" class="secondary" data-custom-page-preview="'+escapeHtml(p.slug)+'">معاينة</button>'+(p.published?'<a class="secondary" href="./index.html#/page/'+escapeHtml(p.slug)+'" target="_blank" rel="noopener">فتح للزوار</a>':'')+'<button type="button" class="danger" data-custom-page-delete="'+escapeHtml(p.id)+'">حذف</button></div></article>';}
function renderCustomPageTree(p,depth,parentTitle,q){var match=!q||(pageTitle(p)+' '+p.slug+' '+p.description+' '+(parentTitle||'')).toLocaleLowerCase().indexOf(q)>=0,children=sortedPages(customPagesWorking.filter(function(x){return x.placement==='sub'&&x.parentPage==='custom:'+p.slug;})),childrenHtml=children.map(function(x){return renderCustomPageTree(x,depth+1,pageTitle(p),q);}).join('');if(!match&&!childrenHtml)return '';return (match||childrenHtml?customPageCard(p,depth,parentTitle):'')+childrenHtml;}
function renderCustomPagesList(){
 var root=$('custom-pages-list');if(!root)return;
 var q=String(($('site-pages-search')&&$('site-pages-search').value)||'').trim().toLocaleLowerCase(),groups={};
 BUILTIN_SITE_PAGES.forEach(function(p){var hay=(p.title+' '+p.description+' '+p.group).toLocaleLowerCase(),nativeMatch=!q||hay.indexOf(q)>=0,children=sortedPages(customPagesWorking.filter(function(x){return x.placement==='sub'&&x.parentPage==='site:'+p.key;})),childHtml=children.map(function(x){return renderCustomPageTree(x,1,p.title,q);}).join('');if(!nativeMatch&&!childHtml)return;(groups[p.group]||(groups[p.group]=[])).push('<article class="catalog-item site-page-item"><div><b>'+escapeHtml(p.title)+'</b><p class="site-page-description">'+escapeHtml(p.description)+'</p><div class="site-page-meta"><span class="site-page-type">صفحة أساسية</span><span>محرر: '+escapeHtml((CONTENT_SECTIONS.filter(function(s){return s.key===p.section;})[0]||{}).title||p.section)+'</span></div></div><div class="catalog-actions"><button type="button" class="secondary" data-site-page-edit="'+escapeHtml(p.key)+'">فتح الصفحة وتحريرها</button><button type="button" class="secondary" data-site-page-elements="'+escapeHtml(pageBlocksKeyForSitePage(p))+'">إضافة حقول وصور</button><button type="button" class="secondary" data-site-page-preview="'+escapeHtml(p.key)+'">معاينة</button>'+(p.manager?'<button type="button" class="secondary" data-site-page-manage="'+escapeHtml(p.manager)+'">'+(p.manager==='reports'?'إدارة التقارير':'إدارة الأعمال والصور')+'</button>':'')+'</div></article>'+childHtml);});
 var html=Object.keys(groups).map(function(g){return '<h3 class="site-page-group-title">'+escapeHtml(g)+'</h3>'+groups[g].join('');}).join('');
 var roots=sortedPages(customPagesWorking.filter(function(p){return p.placement!=='sub'||!p.parentPage||!pageParentLabel(p.parentPage);}));
 if(roots.length){var tree=roots.map(function(p){return renderCustomPageTree(p,0,'',q);}).join('');if(tree)html+='<h3 class="site-page-group-title">الصفحات الرئيسية المضافة</h3>'+tree;}
 var orphans=customPagesWorking.filter(function(p){return p.placement==='sub'&&p.parentPage&&!!pageParentLabel(p.parentPage)&&p.parentPage.indexOf('custom:')===0&&!customPagesWorking.some(function(parent){return parent.slug===p.parentPage.slice(7)&&parent.placement!=='sub';});});
 if(orphans.length)html+='<h3 class="site-page-group-title">صفحات فرعية غير مرتبطة</h3>'+sortedPages(orphans).map(function(p){return customPageCard(p,0,'');}).join('');
 root.innerHTML=html||'<div class="empty">'+(q?'لا توجد صفحات مطابقة لبحثك.':'لا توجد صفحات بعد.')+'</div>';
}
function blankPageBlock(type){return {type:type||'text',titleAr:'عنوان القسم',titleEn:'Section title',bodyAr:'اكتب محتوى هذا القسم هنا.',bodyEn:'Write this section content here.',imageUrl:'',buttonAr:'',buttonEn:'',buttonUrl:''};}
function renderCustomPageBlocks(){var root=$('custom-page-blocks');if(!root||!customPageDraft)return;root.innerHTML=customPageDraft.sections.map(function(b,i){return '<article class="custom-page-block" data-page-block-card="'+i+'"><div class="custom-page-block-top"><b>القسم '+(i+1)+'</b><div><button type="button" class="secondary" data-page-move="up" data-page-index="'+i+'" '+(i===0?'disabled':'')+'>↑</button><button type="button" class="secondary" data-page-move="down" data-page-index="'+i+'" '+(i===customPageDraft.sections.length-1?'disabled':'')+'>↓</button><button type="button" class="danger" data-page-delete-block="'+i+'">حذف</button></div></div><div class="editor-grid"><label>نوع القسم<select data-page-index="'+i+'" data-page-key="type">'+CUSTOM_PAGE_TYPES.map(function(t){return '<option value="'+t.value+'"'+(b.type===t.value?' selected':'')+'>'+t.label+'</option>';}).join('')+'</select></label><label>عنوان بالعربية<input data-page-index="'+i+'" data-page-key="titleAr" value="'+escapeHtml(b.titleAr)+'" maxlength="180"></label><label>Title in English<input data-page-index="'+i+'" data-page-key="titleEn" value="'+escapeHtml(b.titleEn)+'" maxlength="180"></label><label class="wide">النص بالعربية<textarea data-page-index="'+i+'" data-page-key="bodyAr" rows="3" maxlength="4000">'+escapeHtml(b.bodyAr)+'</textarea></label><label class="wide">Text in English<textarea data-page-index="'+i+'" data-page-key="bodyEn" rows="3" maxlength="4000">'+escapeHtml(b.bodyEn)+'</textarea></label><label class="wide">رابط الصورة (HTTPS)<input data-page-index="'+i+'" data-page-key="imageUrl" type="url" value="'+escapeHtml(b.imageUrl)+'" placeholder="https://..."></label><label class="wide">أو ارفع صورة من جهازك<input data-page-image-upload="'+i+'" type="file" accept="image/png,image/jpeg,image/webp"><small>PNG أو JPG أو WEBP، بحد أقصى 8MB.</small></label><label>نص الزر بالعربية<input data-page-index="'+i+'" data-page-key="buttonAr" value="'+escapeHtml(b.buttonAr)+'"></label><label>Button text<input data-page-index="'+i+'" data-page-key="buttonEn" value="'+escapeHtml(b.buttonEn)+'"></label><label class="wide">رابط الزر (HTTPS أو رابط داخلي #/)<input data-page-index="'+i+'" data-page-key="buttonUrl" value="'+escapeHtml(b.buttonUrl)+'" placeholder="https://... أو #/contact"></label></div><p class="custom-page-block-hint">'+(b.type==='hero'?'واجهة افتتاحية عريضة للصفحة.':b.type==='image'?'يعرض صورة كبيرة ضمن الصفحة.':b.type==='features'?'كل سطر من النص يتحول إلى نقطة ضمن قائمة.':b.type==='cta'?'قسم بارز يحتوي زر إجراء.':'قسم محتوى نصي عادي.')+'</p></article>';}).join('');}
function showCustomPageForm(show){$('custom-page-form').hidden=!show;if(show)$('custom-page-form').scrollIntoView({behavior:'smooth',block:'start'});}
function loadCustomPageEditor(p,revealPreview){customPageDraft=JSON.parse(JSON.stringify(p));$('custom-page-id').value=p.id;$('custom-page-title-ar').value=p.titleAr;$('custom-page-title-en').value=p.titleEn;$('custom-page-slug').value=p.slug;$('custom-page-description').value=p.description||'';$('custom-page-published').checked=!!p.published;$('custom-page-show-nav').checked=p.showInNav!==false;$('custom-page-placement').value=p.placement==='sub'?'sub':'main';renderCustomPageParentOptions(p.parentPage||'');$('custom-page-parent').value=p.parentPage||'';$('custom-page-order').value=String(p.navOrder||1);refreshCustomPagePlacementUI();$('custom-page-form-title').textContent='تحرير صفحة: '+pageTitle(p);renderCustomPageBlocks();showCustomPageForm(true);var picker=$('content-preview-route');if(picker)picker.value='page/'+p.slug;if(revealPreview===true)previewPageRoute(p.slug);else sendContentPreview();setPagesDirty(false);}
function startNewCustomPage(){if(pageElementsDirty&&!window.confirm('توجد إضافات غير محفوظة. هل تريد تركها وإنشاء صفحة جديدة؟'))return;if(pageElementsDirty){pageElementsDraft=null;activePageElementsKey='';$('page-elements-form').hidden=true;setPageElementsDirty(false);}if(pagesDirty&&!window.confirm('توجد تعديلات غير محفوظة في الصفحة الحالية. هل تريد تركها وإنشاء صفحة جديدة؟'))return;$('page-elements-form').hidden=true;customPageDraft={id:pageId(),slug:'new-page',titleAr:'صفحة جديدة',titleEn:'New page',description:'',published:false,showInNav:true,placement:'main',parentPage:'',navOrder:customPagesWorking.length+1,sections:[blankPageBlock('hero'),blankPageBlock('text')]};loadCustomPageEditor(customPageDraft);$('custom-page-form-title').textContent='إنشاء صفحة جديدة';$('custom-page-slug').focus();setPagesDirty(true);syncCustomPageDraft();sendContentPreview();}
function syncCustomPageDraft(){if(!customPageDraft)return;var oldSlug=customPageDraft.slug;customPageDraft.titleAr=$('custom-page-title-ar').value.trim();customPageDraft.titleEn=$('custom-page-title-en').value.trim();customPageDraft.slug=$('custom-page-slug').value.trim().toLowerCase();customPageDraft.description=$('custom-page-description').value.trim();customPageDraft.published=$('custom-page-published').checked;customPageDraft.showInNav=$('custom-page-show-nav').checked;customPageDraft.placement=$('custom-page-placement').value==='sub'?'sub':'main';customPageDraft.parentPage=customPageDraft.placement==='sub'?String($('custom-page-parent').value||''):'';customPageDraft.navOrder=Math.max(1,Math.min(999,parseInt($('custom-page-order').value,10)||1));Array.prototype.forEach.call($('custom-page-blocks').querySelectorAll('[data-page-index][data-page-key]'),function(el){var i=Number(el.dataset.pageIndex),key=el.dataset.pageKey;if(customPageDraft.sections[i])customPageDraft.sections[i][key]=el.value;});if(customPageDraft.slug&&/^[a-z0-9][a-z0-9-]{1,47}$/.test(customPageDraft.slug)&&oldSlug!==customPageDraft.slug){syncCustomPreviewOptions();var picker=$('content-preview-route');if(picker)picker.value='page/'+customPageDraft.slug;}sendContentPreview();}
async function persistCustomPages(){var read=await client.from('site_settings').select('settings').eq('id',1).maybeSingle();if(read.error)throw read.error;var settings=Object.assign({},read.data&&read.data.settings||{});settings.customPages=customPagesWorking;var saved=await client.from('site_settings').upsert({id:1,settings:settings,updated_at:new Date().toISOString()},{onConflict:'id'});if(saved.error)throw saved.error;}
$('new-custom-page').onclick=startNewCustomPage;
$('cancel-custom-page').onclick=$('cancel-custom-page-bottom').onclick=function(){if(pagesDirty&&!window.confirm('توجد تغييرات غير محفوظة. هل تريد إغلاق المحرر وإهمالها؟'))return;var saved=customPageDraft&&customPagesWorking.find(function(p){return p.id===customPageDraft.id;}),route=saved?'page/'+saved.slug:'home';customPageDraft=null;showCustomPageForm(false);setPagesDirty(false);syncCustomPreviewOptions();var picker=$('content-preview-route'),frame=$('content-preview-frame');if(picker)picker.value=route;if(frame&&frame.contentWindow)frame.contentWindow.location.hash='#/'+route;sendContentPreview();};
$('custom-page-placement').addEventListener('change',function(){refreshCustomPagePlacementUI();if(this.value!=='sub')$('custom-page-parent').value='';});
$('custom-page-form').addEventListener('input',function(e){if(!customPageDraft)return;syncCustomPageDraft();setPagesDirty(true);});
$('custom-page-form').addEventListener('change',function(e){if(!customPageDraft)return;syncCustomPageDraft();if(e.target.matches('[data-page-index][data-page-key="type"]'))renderCustomPageBlocks();setPagesDirty(true);});
$('add-custom-page-block').onclick=function(){if(!customPageDraft)return;if(customPageDraft.sections.length>=24){msg('custom-page-message','الحد الأقصى 24 قسماً للصفحة الواحدة.');return;}syncCustomPageDraft();customPageDraft.sections.push(blankPageBlock($('custom-page-block-type').value));renderCustomPageBlocks();setPagesDirty(true);sendContentPreview();};
$('custom-page-blocks').addEventListener('change',async function(e){var input=e.target.closest('[data-page-image-upload]');if(!input||!customPageDraft)return;var file=input.files&&input.files[0];if(!file)return;var index=Number(input.dataset.pageImageUpload);if(!customPageDraft.sections[index])return;input.disabled=true;msg('custom-page-message','جارٍ رفع صورة القسم '+(index+1)+'…');try{var url=await uploadSiteImage(file,'page');customPageDraft.sections[index].imageUrl=url;renderCustomPageBlocks();setPagesDirty(true);sendContentPreview();msg('custom-page-message','تم رفع الصورة وإضافتها إلى القسم. احفظ الصفحة لتثبيت التغيير.');}catch(err){input.disabled=false;msg('custom-page-message','تعذر رفع الصورة: '+(err.message||'خطأ غير معروف'));}});
$('custom-page-blocks').addEventListener('click',function(e){if(!customPageDraft)return;var del=e.target.closest('[data-page-delete-block]'),move=e.target.closest('[data-page-move]');syncCustomPageDraft();if(del){customPageDraft.sections.splice(Number(del.dataset.pageDeleteBlock),1);renderCustomPageBlocks();setPagesDirty(true);sendContentPreview();return;}if(move){var i=Number(move.dataset.pageIndex),to=move.dataset.pageMove==='up'?i-1:i+1;if(to<0||to>=customPageDraft.sections.length)return;var v=customPageDraft.sections.splice(i,1)[0];customPageDraft.sections.splice(to,0,v);renderCustomPageBlocks();setPagesDirty(true);sendContentPreview();}});
$('custom-pages-list').addEventListener('click',async function(e){var nativeEdit=e.target.closest('[data-site-page-edit]'),nativePreview=e.target.closest('[data-site-page-preview]'),nativeElements=e.target.closest('[data-site-page-elements]'),nativeManage=e.target.closest('[data-site-page-manage]'),edit=e.target.closest('[data-custom-page-edit]'),preview=e.target.closest('[data-custom-page-preview]'),del=e.target.closest('[data-custom-page-delete]');if(nativeEdit){if(pageElementsDirty&&!window.confirm('توجد إضافات غير محفوظة. هل تريد تركها وفتح محرر المحتوى؟'))return;pageElementsDraft=null;activePageElementsKey='';$('page-elements-form').hidden=true;setPageElementsDirty(false);openNativeSitePage(nativeEdit.dataset.sitePageEdit);return;}if(nativeElements){openPageElementsEditor(nativeElements.dataset.sitePageElements);return;}if(nativePreview){previewNativeSitePage(nativePreview.dataset.sitePagePreview);return;}if(nativeManage){showAdminView(nativeManage.dataset.sitePageManage);return;}if(edit){if(pageElementsDirty&&!window.confirm('توجد إضافات غير محفوظة. هل تريد تركها وفتح صفحة أخرى؟'))return;pageElementsDraft=null;activePageElementsKey='';$('page-elements-form').hidden=true;setPageElementsDirty(false);if(pagesDirty&&!window.confirm('توجد تعديلات غير محفوظة في المحرر. هل تريد تركها وفتح صفحة أخرى؟'))return;var p=customPagesWorking.find(function(x){return x.id===edit.dataset.customPageEdit;});if(p)loadCustomPageEditor(p);return;}if(preview){previewPageRoute(preview.dataset.customPagePreview);return;}if(del){var page=customPagesWorking.find(function(x){return x.id===del.dataset.customPageDelete;});if(!page||!window.confirm('حذف الصفحة «'+pageTitle(page)+'» نهائياً؟'))return;var previousPages=JSON.parse(JSON.stringify(customPagesWorking));customPagesWorking=customPagesWorking.filter(function(x){return x.id!==page.id;});customPagesWorking.forEach(function(x){if(x.parentPage==='custom:'+page.slug){x.parentPage='';x.placement='main';}});try{await persistCustomPages();renderCustomPagesList();syncCustomPreviewOptions();if($('content-preview-route').value==='page/'+page.slug){$('content-preview-route').value='home';$('content-preview-frame').contentWindow.location.hash='#/home';}setPagesDirty(false);sendContentPreview();msg('custom-page-message','تم حذف الصفحة.');}catch(err){customPagesWorking=previousPages;renderCustomPagesList();syncCustomPreviewOptions();msg('custom-page-message','تعذر حذف الصفحة: '+(err.message||'خطأ غير معروف'));}}});
$('custom-page-form').addEventListener('submit',async function(e){e.preventDefault();if(!customPageDraft)return;syncCustomPageDraft();var slug=customPageDraft.slug;if(!customPageDraft.titleAr||!/^([a-z0-9][a-z0-9-]{1,47})$/.test(slug)){msg('custom-page-message','أدخل عنواناً عربياً ورابطاً صحيحاً بالإنكليزية (حروف صغيرة وأرقام وشرطات فقط، بطول 2 إلى 48).');return;}if(CUSTOM_PAGE_RESERVED.indexOf(slug)>=0){msg('custom-page-message','هذا الرابط محجوز لصفحة أساسية في الموقع. اختر رابطاً آخر.');return;}if(customPageDraft.imageUrl&&!/^https:\/\//i.test(customPageDraft.imageUrl)){msg('custom-page-message','روابط الصور يجب أن تبدأ بـ HTTPS.');return;}var duplicate=customPagesWorking.find(function(x){return x.slug===slug&&x.id!==customPageDraft.id;});if(duplicate){msg('custom-page-message','هذا الرابط مستخدم في صفحة أخرى.');return;}if(customPageDraft.placement==='sub'){if(!customPageDraft.parentPage){msg('custom-page-message','اختر الصفحة الرئيسية التي ستندرج هذه الصفحة تحتها.');return;}var parentOk=customPageDraft.parentPage.indexOf('site:')===0?['home','about','services','reports','portfolio','request','contact','faq','privacy','terms'].indexOf(customPageDraft.parentPage.slice(5))>=0:customPageDraft.parentPage.indexOf('custom:')===0&&customPagesWorking.some(function(p){return p.slug===customPageDraft.parentPage.slice(7)&&p.placement!=='sub'&&p.id!==customPageDraft.id;});if(!parentOk){msg('custom-page-message','الصفحة الرئيسية المختارة غير صالحة. اختر صفحة رئيسية موجودة.');return;}}var existingPage=customPagesWorking.find(function(p){return p.id===customPageDraft.id;}),previousSlug=existingPage&&existingPage.slug;if(customPageDraft.placement==='sub'&&customPagesWorking.some(function(p){return (p.parentPage==='custom:'+slug||p.parentPage==='custom:'+previousSlug)&&p.id!==customPageDraft.id;})){msg('custom-page-message','هذه الصفحة تحتوي صفحات فرعية. انقل الصفحات التابعة أولاً قبل تحويلها إلى صفحة فرعية.');return;}if(!customPageDraft.sections.length){msg('custom-page-message','أضف قسماً واحداً على الأقل قبل حفظ الصفحة.');return;}for(var i=0;i<customPageDraft.sections.length;i++){var b=customPageDraft.sections[i];if(b.imageUrl&&!/^https:\/\//i.test(b.imageUrl)){msg('custom-page-message','رابط الصورة في القسم '+(i+1)+' يجب أن يبدأ بـ HTTPS.');return;}if(b.buttonUrl&&!( /^https:\/\//i.test(b.buttonUrl)||/^#\/[a-z0-9/_-]+$/i.test(b.buttonUrl))){msg('custom-page-message','رابط الزر في القسم '+(i+1)+' غير صالح. استخدم HTTPS أو رابطاً داخلياً يبدأ بـ #/.');return;}}var at=customPagesWorking.findIndex(function(x){return x.id===customPageDraft.id;});if(at>=0){var oldSlug=customPagesWorking[at].slug;if(oldSlug!==slug)customPagesWorking.forEach(function(x){if(x.parentPage==='custom:'+oldSlug)x.parentPage='custom:'+slug;});customPagesWorking[at]=customPageDraft;}else customPagesWorking.push(customPageDraft);var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('custom-page-message','جارٍ حفظ الصفحة…');try{await persistCustomPages();btn.disabled=false;renderCustomPagesList();syncCustomPreviewOptions();setPagesDirty(false);msg('custom-page-message','تم حفظ الصفحة بنجاح. '+(customPageDraft.published?'الصفحة منشورة.':'الصفحة محفوظة كمسودة.'));sendContentPreview();previewPageRoute(slug);}catch(err){btn.disabled=false;msg('custom-page-message','تعذر حفظ الصفحة: '+(err.message||'خطأ غير معروف'));}});
var CONTENT_SECTIONS=[{"key":"home","title":"الرئيسية","fields":[["hero.h","عنوان الواجهة","text"],["hero.s","وصف الواجهة","textarea"],["hero.b1","زر استكشاف الخدمات","text"],["hero.b2","زر تقديم الطلب","text"],["intro.h","عنوان المقدمة","text"],["intro.p","نص المقدمة","textarea"],["why.h","عنوان لماذا نحن","text"],["why.i","مميزاتنا (عنوان | وصف لكل سطر)","pairs"],["cta.h","عنوان الدعوة للتواصل","text"],["cta.p","وصف الدعوة للتواصل","textarea"]]},{"key":"about","title":"من نحن","fields":[["about.h","عنوان الصفحة","text"],["about.p","المقدمة","textarea"],["about.vis.0","عنوان الرؤية","text"],["about.vis.1","وصف الرؤية","textarea"],["about.mis.0","عنوان الرسالة","text"],["about.mis.1","وصف الرسالة","textarea"],["about.val.0","عنوان القيم","text"],["about.val.1","القيم (كل قيمة بسطر)","lines"],["about.com.0","عنوان الجودة","text"],["about.com.1","نص الجودة","textarea"],["about.link","ملاحظة ارتباط العلامة","textarea"]]},{"key":"services","title":"الخدمات","fields":[["nav.services","اسم قسم الخدمات في القائمة","text"],["services.0.t","التقارير: الاسم","text"],["services.0.d","التقارير: الوصف","textarea"],["services.0.inc","التقارير: ما تتضمنه (كل بند بسطر)","lines"],["services.0.need","التقارير: المطلوب من العميل (كل بند بسطر)","lines"],["services.0.n","التقارير: ملاحظة","textarea"],["services.1.t","المشاريع: الاسم","text"],["services.1.d","المشاريع: الوصف","textarea"],["services.1.inc","المشاريع: ما تتضمنه (كل بند بسطر)","lines"],["services.1.need","المشاريع: المطلوب (كل بند بسطر)","lines"],["services.1.n","المشاريع: ملاحظة","textarea"],["services.2.t","المحاكاة: الاسم","text"],["services.2.d","المحاكاة: الوصف","textarea"],["services.2.inc","المحاكاة: ما تتضمنه (كل بند بسطر)","lines"],["services.2.need","المحاكاة: المطلوب (كل بند بسطر)","lines"],["services.2.n","المحاكاة: ملاحظة","textarea"],["services.3.t","الدورات: الاسم","text"],["services.3.d","الدورات: الوصف","textarea"],["services.3.inc","الدورات: ما تتضمنه (كل بند بسطر)","lines"],["services.3.need","الدورات: المطلوب (كل بند بسطر)","lines"],["services.3.n","الدورات: ملاحظة","textarea"],["ui.scope","ملاحظة نطاق الخدمات","textarea"],["ui.det","زر التفاصيل","text"],["ui.req","زر طلب الخدمة","text"],["ui.all","رابط العودة إلى كل الخدمات","text"],["ui.ov","عنوان النظرة العامة","text"],["ui.inc","عنوان ما تتضمنه الخدمة","text"],["ui.need","عنوان المعلومات المطلوبة","text"],["ui.how","عنوان آلية التنفيذ","text"]]},{"key":"process","title":"آلية العمل","fields":[["flow.h","عنوان القسم","text"],["flow.s","خطوات العمل (عنوان | وصف لكل سطر)","pairs"],["preflight.h","عنوان قبل تقديم الطلب","text"],["preflight.i","إرشادات قبل الطلب (عنوان | وصف لكل سطر)","pairs"]]},{"key":"interface","title":"التسميات العامة ورسائل النظام","fields":[["f.req","رسالة الحقل المطلوب","text"],["f.min2","رسالة الحد الأدنى للحروف","text"],["f.min5","رسالة الوصف القصير","text"],["f.ph","رسالة الهاتف غير الصحيح","text"],["f.em","رسالة البريد غير الصحيح","text"],["f.fileCount","رسالة عدد الملفات","text"],["f.fileSize","رسالة حجم الملفات","text"],["f.fileType","رسالة نوع الملف","text"],["f.past","رسالة الموعد السابق","text"],["f.mh","عنوان رسالة واتساب للطلب","text"],["f.mf","عنوان الملفات في واتساب","text"],["f.none","النص البديل للقيمة الفارغة","text"],["contact.soon","رسالة رابط غير متاح بعد","text"]]},{"key":"portfolio","title":"أعمالنا","fields":[["port.h","عنوان صفحة الأعمال","text"],["port.p","مقدمة صفحة الأعمال","textarea"],["port.empty","رسالة المعرض الفارغ","textarea"],["port.ph","النص البديل لعنوان العمل","text"],["port.phd","الوصف البديل للعمل","textarea"],["port.cats","أسماء تصنيفات المعرض (كل تصنيف بسطر وبنفس الترتيب)","lines"]]},{"key":"reports","title":"مكتبة التقارير","fields":[["reports.h","عنوان المكتبة","text"],["reports.p","وصف المكتبة","textarea"],["reports.search","عنوان مربع البحث","text"],["reports.empty","رسالة عدم وجود تقارير","textarea"],["reports.noMatch","رسالة عدم وجود نتائج","textarea"],["reports.orderIntro","وصف طلب النسخة الخاصة","textarea"],["reports.order.back","العودة إلى مكتبة التقارير","text"],["reports.order.outline","عنوان محتويات التقرير","text"],["reports.order.basePrice","عنوان السعر الأساسي","text"],["reports.order.pages","عنوان عدد الصفحات","text"],["reports.order.estimated","عنوان مدة التجهيز","text"],["reports.order.daySuffix","وحدة مدة التجهيز","text"],["reports.order.studentHeading","عنوان بيانات الطالب","text"],["reports.order.fullName","حقل الاسم الرباعي","text"],["reports.order.phone","حقل الهاتف","text"],["reports.order.email","حقل البريد","text"],["reports.order.universityId","حقل الرقم الجامعي","text"],["reports.order.studyType","حقل نوع الدراسة","text"],["reports.order.studyPlaceholder","خيار نوع الدراسة الافتراضي","text"],["reports.order.morning","خيار الدراسة الصباحية","text"],["reports.order.evening","خيار الدراسة المسائية","text"],["reports.order.other","خيار أخرى","text"],["reports.order.section","حقل المرحلة والشعبة","text"],["reports.order.extra","حقل الإضافات","text"],["reports.order.extraPlaceholder","مثال الإضافات","textarea"],["reports.order.file","حقل ملف التعليمات","text"],["reports.order.fileHint","تعليمات الملف","text"],["reports.order.privacyNote","ملاحظة الخصوصية","textarea"],["reports.order.submit","زر تأكيد طلب التقرير","text"],["reports.order.loading","رسالة تحميل تفاصيل التقرير","text"],["reports.order.unavailable","رسالة التقرير غير المتاح","text"],["reports.order.databaseUnavailable","رسالة المكتبة غير المتاحة","text"],["reports.order.databaseError","رسالة خطأ تحميل التقرير","text"],["reports.order.nameError","رسالة خطأ الاسم","text"],["reports.order.phoneError","رسالة خطأ الهاتف","text"],["reports.order.fileError","رسالة خطأ الملف","text"],["reports.order.saving","رسالة حفظ الطلب","text"],["reports.order.connectionError","رسالة تعذر الاتصال","textarea"],["reports.order.saveError","رسالة فشل الحفظ","textarea"],["reports.order.saved","رسالة نجاح الحفظ","text"],["reports.order.savedFileError","رسالة حفظ الطلب دون الملف","textarea"]]},{"key":"request","title":"نموذج الطلب","fields":[["f.h","عنوان النموذج","text"],["f.intro","مقدمة النموذج","textarea"],["f.pre","نص اختيار الخدمة","text"],["f.send","زر الإرسال","text"],["f.note","ملاحظة الخصوصية والرفع","textarea"],["f.hint","أنواع الملفات والحدود","textarea"],["f.l.name","حقل الاسم","text"],["f.l.phone","حقل الهاتف","text"],["f.l.email","حقل البريد","text"],["f.l.service","حقل الخدمة","text"],["f.l.spec","حقل التخصص","text"],["f.l.title","حقل العنوان","text"],["f.l.desc","حقل الوصف","text"],["f.l.soft","حقل البرنامج","text"],["f.l.date","حقل الموعد","text"],["f.l.files","حقل الملفات","text"]]},{"key":"faq","title":"الأسئلة الشائعة","fields":[["faq.h","عنوان الصفحة","text"],["faq.i","الأسئلة والأجوبة (السؤال | الجواب لكل سطر)","pairs"]]},{"key":"contact","title":"التواصل","fields":[["contact.h","عنوان الصفحة","text"],["contact.p","الوصف","textarea"],["contact.wa","زر واتساب","text"],["contact.tg","زر تيليغرام","text"],["contact.soc","عنوان حسابات التواصل","text"],["contact.req","زر تقديم الطلب","text"]]},{"key":"legal","title":"الخصوصية والشروط","fields":[["privacy.h","عنوان سياسة الخصوصية","text"],["privacy.p","مقدمة سياسة الخصوصية","textarea"],["privacy.sections","فقرات الخصوصية (العنوان | النص لكل سطر)","pairs"],["terms.h","عنوان الشروط","text"],["terms.p","مقدمة الشروط","textarea"],["terms.sections","فقرات الشروط (العنوان | النص لكل سطر)","pairs"]]},{"key":"footer","title":"القائمة والتذييل","fields":[["nav.home","اسم الرئيسية","text"],["nav.about","اسم من نحن","text"],["nav.reports","اسم مكتبة التقارير","text"],["nav.portfolio","اسم أعمالنا","text"],["nav.request","اسم تقديم الطلب","text"],["nav.contact","اسم التواصل","text"],["nav.faq","اسم الأسئلة الشائعة","text"],["privacy.nav","اسم رابط سياسة الخصوصية","text"],["terms.nav","اسم رابط الشروط والأحكام","text"],["foot.assoc","النص التعريفي بالتذييل","textarea"],["foot.rights","عبارة الحقوق","text"],["tag","العبارة التعريفية","text"]]}]
var contentLocale='ar',contentWorking={},contentSaved={},contentActive='home',contentDirty=false,settingsDirty=false;
window.addEventListener('storage',function(event){
 if(event.key!=='ep-site-settings-updated'||!client||settingsDirty)return;
 client.from('site_settings').select('settings').eq('id',1).maybeSingle().then(function(r){
  if(r.error||!r.data||!r.data.settings)return;
  designWorking=normalizeDesign(r.data.settings.design);
  applyAdminDesignTheme();
  if(hasPermission('pages_manage')&&$('design-siteBg'))renderDesignControls();
 }).catch(function(){});
});
function contentGet(obj,path){return path.split('.').reduce(function(v,k){return v==null?undefined:v[k];},obj);}
function contentSet(obj,path,value){var p=path.split('.'),last=p.pop(),at=obj;for(var i=0;i<p.length;i++){var k=p[i];if(at[k]==null||typeof at[k]!=='object')at[k]=/^[0-9]+$/.test(p[i+1]||'')?[]:{};at=at[k];}at[last]=value;}
function contentEscape(v){return escapeHtml(v==null?'':v);}
function contentText(v,type){if(type==='pairs')return (v||[]).map(function(x){return (x[0]||'')+' | '+(x[1]||'');}).join('\n');if(type==='lines')return (v||[]).join('\n');return v==null?'':String(v);}
function contentParse(v,type){if(type==='pairs')return v.split(/\r?\n/).map(function(x){var i=x.indexOf('|');return i<0?[x.trim(),'']:[x.slice(0,i).trim(),x.slice(i+1).trim()];}).filter(function(x){return x[0]||x[1];});if(type==='lines')return v.split(/\r?\n/).map(function(x){return x.trim();}).filter(Boolean);return v;}
function contentClone(v){return JSON.parse(JSON.stringify(v));}
function showContentMode(mode){var text=mode!=='settings';$('content-text-mode').hidden=!text;$('settings-form').hidden=text;$('content-mode-text').classList.toggle('active',text);$('content-mode-settings').classList.toggle('active',!text);$('content-mode-text').setAttribute('aria-pressed',String(text));$('content-mode-settings').setAttribute('aria-pressed',String(!text));}
$('content-mode-text').onclick=function(){showContentMode('text');};$('content-mode-settings').onclick=function(){showContentMode('settings');};
function setContentDirty(value){contentDirty=!!value;var state=$('content-dirty-state');if(state){state.textContent=contentDirty?'توجد تغييرات لم تُحفظ بعد':'كل التغييرات محفوظة';state.classList.toggle('is-dirty',contentDirty);}}
function setSettingsDirty(value){settingsDirty=!!value;var state=$('settings-dirty-state');if(state){state.textContent=settingsDirty?'توجد إعدادات لم تُحفظ بعد':'كل الإعدادات محفوظة';state.classList.toggle('is-dirty',settingsDirty);}}
function renderContentSearch(){var input=$('content-search-input'),root=$('content-search-results');if(!input||!root)return;var q=input.value.trim().toLocaleLowerCase();if(q.length<2){root.hidden=true;root.innerHTML='';return;}var matches=[];CONTENT_SECTIONS.forEach(function(section){section.fields.forEach(function(field){var label=String(field[1]||''),value=contentText(contentGet(contentWorking,field[0]),field[2]),hay=(label+' '+value).toLocaleLowerCase();if(hay.indexOf(q)<0)return;var excerpt=String(value||'').replace(/\\s+/g,' ').trim();if(excerpt.length>130)excerpt=excerpt.slice(0,127)+'…';matches.push({section:section,path:field[0],label:label,excerpt:excerpt});});});root.hidden=false;root.innerHTML=matches.length?matches.slice(0,24).map(function(x){return '<button type="button" class="content-search-result" data-content-search-path="'+contentEscape(x.path)+'" data-content-search-section="'+contentEscape(x.section.key)+'"><span><b>'+contentEscape(x.label)+'</b><small>'+contentEscape(x.section.title)+' · '+contentEscape(x.path)+'</small></span><em>'+contentEscape(x.excerpt||'—')+'</em></button>';}).join(''):'<p class="content-search-empty">ما لكيت حقلاً مطابقاً. جرّب كلمة ثانية.</p>';if(matches.length>24){root.insertAdjacentHTML('beforeend','<p class="content-search-empty">أُظهرت أول 24 نتيجة؛ أضف كلمة أدق لتضييق البحث.</p>');}}
function renderContentTabs(){var root=$('content-tabs');root.innerHTML=CONTENT_SECTIONS.map(function(s){return '<button type="button" class="admin-tab '+(s.key===contentActive?'active':'')+'" data-content-tab="'+s.key+'" aria-pressed="'+(s.key===contentActive)+'">'+s.title+'</button>';}).join('');}
function renderContentFields(){var section=CONTENT_SECTIONS.find(function(s){return s.key===contentActive;});$('content-fields').innerHTML=section.fields.map(function(f){var val=contentText(contentGet(contentWorking,f[0]),f[2]);return '<label class="content-field">'+contentEscape(f[1])+(f[2]==='textarea'||f[2]==='pairs'||f[2]==='lines'?'<textarea data-content-path="'+f[0]+'" data-content-type="'+f[2]+'" rows="'+(f[2]==='pairs'?7:4)+'">'+contentEscape(val)+'</textarea>':'<input data-content-path="'+f[0]+'" data-content-type="'+f[2]+'" value="'+contentEscape(val)+'">')+'</label>';}).join('')+(contentActive==='portfolio'?'<div class="portfolio-shortcut"><b>إدارة محتويات المعرض والصور</b><p>أضف الأعمال الفعلية، ارفع صورها، عدّلها أو انشرها من شاشة إدارة الأعمال.</p><button id="content-manage-portfolio" type="button" class="secondary">فتح إدارة الأعمال والصور</button></div>':'')+(contentActive==='reports'?'<div class="portfolio-shortcut"><b>إدارة محتويات مكتبة التقارير</b><p>إضافة التقارير الحقيقية وتعديل الأسعار والبيانات والصور وحالة النشر تتم من إدارة التقارير الجاهزة.</p><button id="content-manage-reports" type="button" class="secondary">فتح إدارة التقارير الجاهزة</button></div>':'')+(contentActive==='home'?'<div class="portfolio-shortcut"><b>إعدادات الواجهة الرئيسية والتصميم</b><p>من هنا تتحكم بصورة الواجهة وترتيب أقسام الرئيسية والهوية البصرية والشعار.</p><button id="content-manage-home-settings" type="button" class="secondary">فتح إعدادات الواجهة والتصميم</button></div>':'');}
function contentLoadDefaults(){var base=window.EP_CONTENT&&window.EP_CONTENT[contentLocale];if(!base)throw new Error('تعذر تحميل النصوص الافتراضية.');contentWorking=contentClone(base);}
async function loadSiteContentAdmin(){contentLoadDefaults();var r=await client.from('site_content').select('content').eq('locale',contentLocale).maybeSingle();if(r.error){contentSaved=contentClone(contentWorking);setContentDirty(false);renderContentTabs();renderContentFields();msg('content-message','تعذر قراءة المحتوى. نفّذ ملف supabase/site-content.sql أولاً.');sendContentPreview();return;}if(r.data&&r.data.content)contentWorking=mergeContent(contentWorking,r.data.content);contentSaved=contentClone(contentWorking);setContentDirty(false);renderContentTabs();renderContentFields();renderContentSearch();msg('content-message','');sendContentPreview();}
function mergeContent(base,over){if(!over||typeof over!=='object')return base;Object.keys(over).forEach(function(k){if(over[k]&&typeof over[k]==='object'&&!Array.isArray(over[k])){base[k]=mergeContent(base[k]&&typeof base[k]==='object'?base[k]:{},over[k]);}else base[k]=over[k];});return base;}
$('content-locale').onchange=async function(){if(contentDirty&&!window.confirm('توجد تعديلات غير محفوظة. هل تريد تبديل اللغة وإهمال هذه التعديلات؟')){this.value=contentLocale;return;}contentLocale=this.value;await loadSiteContentAdmin();};
$('content-tabs').addEventListener('click',function(e){var b=e.target.closest('[data-content-tab]');if(!b)return;contentActive=b.dataset.contentTab;renderContentTabs();renderContentFields();setContentPreviewRoute(contentActive);});
$('content-fields').addEventListener('input',function(e){var el=e.target;if(!el.dataset.contentPath)return;contentSet(contentWorking,el.dataset.contentPath,contentParse(el.value,el.dataset.contentType));setContentDirty(true);renderContentSearch();sendContentPreview();});
$('content-search-input').addEventListener('input',renderContentSearch);
$('content-search-clear').onclick=function(){$('content-search-input').value='';renderContentSearch();$('content-search-input').focus();};
$('site-pages-search').addEventListener('input',renderCustomPagesList);
$('content-back-to-pages').onclick=function(){showAdminView('pages');resetContentEditorHeading();$('pages-view').scrollIntoView({behavior:'smooth',block:'start'});};

$('content-search-results').addEventListener('click',function(e){var b=e.target.closest('[data-content-search-path]');if(!b)return;focusContentPath(b.dataset.contentSearchPath,contentLocale);});
$('content-reset').onclick=function(){if(contentDirty&&!window.confirm('سيتم إلغاء كل تعديلات المحتوى غير المحفوظة. هل تريد المتابعة؟'))return;loadSiteContentAdmin();};
$('content-form').addEventListener('submit',async function(e){e.preventDefault();var btn=this.querySelector('[type=submit]');btn.disabled=true;msg('content-message','جارٍ حفظ المحتوى…');var r=await client.from('site_content').upsert({locale:contentLocale,content:contentWorking,updated_at:new Date().toISOString()},{onConflict:'locale'});btn.disabled=false;if(r.error){msg('content-message','تعذر الحفظ: '+r.error.message);return;}contentSaved=contentClone(contentWorking);setContentDirty(false);msg('content-message','تم حفظ المحتوى بنجاح.');sendContentPreview();});


var previewTimer=null;
function previewSettings(){return {design:readDesignControls(),homeLayout:homeLayoutWorking.map(function(x){return {key:x.key,visible:x.visible};}),navItems:navItemsWorking.map(function(x){return {key:x.key,visible:x.visible};}),customPages:customPagesForPreview(),pageBlocks:pageBlocksForPreview(),brandName:$('set-brand-name').value.trim(),siteTitle:$('set-site-title').value.trim(),siteDescription:$('set-site-description').value.trim(),logoUrl:$('set-logo-url').value.trim(),heroImage:$('set-hero-image-url').value.trim(),whatsapp:$('set-whatsapp').value.replace(/[^0-9]/g,''),phoneDisplay:$('set-phone').value.trim(),telegram:$('set-telegram').value.trim(),socials:[{name:'Facebook',url:$('set-facebook').value.trim()},{name:'Instagram',url:$('set-instagram').value.trim()},{name:'YouTube',url:$('set-youtube').value.trim()},{name:'Electric Pulse Telegram',url:$('set-ep-telegram').value.trim()},{name:'EP Services Telegram',url:$('set-services-telegram').value.trim()}]};}
function buildContentPreviewMap(){var out=[];var ps=previewSettings();out.push({path:'setting.brandName',text:ps.brandName},{path:'setting.siteTitle',text:ps.siteTitle},{path:'setting.siteDescription',text:ps.siteDescription});CONTENT_SECTIONS.forEach(function(section){section.fields.forEach(function(field){var v=contentGet(contentWorking,field[0]);if(field[2]==='pairs'&&Array.isArray(v)){v.forEach(function(pair){(pair||[]).forEach(function(t){if(t)out.push({path:field[0],text:String(t)});});});}else if(field[2]==='lines'&&Array.isArray(v)){v.forEach(function(t){if(t)out.push({path:field[0],text:String(t)});});}else if(typeof v==='string'&&v.trim())out.push({path:field[0],text:v});});});return out;}
function sendContentPreview(){var frame=$('content-preview-frame');if(!frame||!frame.contentWindow)return;clearTimeout(previewTimer);previewTimer=setTimeout(function(){var data={type:'ep-content-preview',locale:contentLocale,content:contentWorking,settings:previewSettings(),map:buildContentPreviewMap(),route:$('content-preview-route').value||'home'};try{frame.contentWindow.postMessage(data,window.location.origin);}catch(e){}},80);}
var CONTENT_PREVIEW_ROUTES={home:'home',about:'about',services:'services',process:'home',interface:'request',portfolio:'portfolio',reports:'reports','report-order':'report-order',request:'request',faq:'faq',contact:'contact',legal:'privacy',footer:'home'};
function previewNativeSitePage(key,scrollToPreview){var page=BUILTIN_SITE_PAGES.find(function(p){return p.key===key;});if(!page)return;var picker=$('content-preview-route');if(picker)picker.value=pageBlocksKeyForSitePage(page);if(scrollToPreview!==false)revealPreviewPanel();sendContentPreview();}
function openNativeSitePage(key){var page=BUILTIN_SITE_PAGES.find(function(p){return p.key===key;});if(!page)return;if(contentDirty&&!window.confirm('توجد تعديلات غير محفوظة في محرر المحتوى. هل تريد الانتقال إلى صفحة أخرى مع الاحتفاظ بالتعديلات الحالية؟'))return;showAdminView('content');showContentMode('text');contentActive=page.section;renderContentTabs();renderContentFields();$('content-heading').textContent='تحرير صفحة: '+page.title;$('content-heading-description').textContent=page.description+' يمكنك تعديل النصوص من الحقول، واستخدام أدوات إدارة العناصر والصور عند توفرها.';$('content-back-to-pages').hidden=false;previewNativeSitePage(key,false);$('content-view').scrollIntoView({behavior:'smooth',block:'start'});}
function resetContentEditorHeading(){$('content-heading').textContent='محرر الموقع المرئي';$('content-heading-description').textContent='عدّل المحتوى وشاهد النتيجة فوراً. اضغط على أي نص في المعاينة للانتقال إلى الحقل المسؤول عنه.';$('content-back-to-pages').hidden=true;}

function setContentPreviewRoute(key){var route=CONTENT_PREVIEW_ROUTES[key]||'home',picker=$('content-preview-route');if(picker)picker.value=route;sendContentPreview();}
function focusContentPath(path,locale){if(locale&&locale!==contentLocale){contentLocale=locale;$('content-locale').value=locale;loadSiteContentAdmin().then(function(){focusContentPath(path,locale);});return;}var section=CONTENT_SECTIONS.find(function(s){return s.fields.some(function(f){return f[0]===path;});});if(!section)return;showAdminView('content');showContentMode('text');contentActive=section.key;renderContentTabs();renderContentFields();setContentPreviewRoute(contentActive);var el=$('content-fields').querySelector('[data-content-path="'+path+'"]');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus();el.classList.add('content-field-focused');setTimeout(function(){el.classList.remove('content-field-focused');},1300);}}
$('content-preview-frame').addEventListener('load',sendContentPreview);
$('content-preview-frame').src='./index.html?ep_admin_preview=1#/home';
$('content-preview-route').onchange=function(){sendContentPreview();};
$('preview-collapse').onclick=function(){var panel=$('site-preview-panel'),workspace=$('dashboard-workspace'),collapsed=panel.classList.toggle('preview-collapsed');workspace.classList.toggle('preview-collapsed',collapsed);this.textContent=collapsed?'إظهار المعاينة':'تصغير';this.setAttribute('aria-expanded',String(!collapsed));};
$('preview-desktop').onclick=function(){$('preview-frame-wrap').classList.remove('preview-mobile');this.classList.add('active');$('preview-mobile').classList.remove('active');};
$('preview-mobile').onclick=function(){$('preview-frame-wrap').classList.add('preview-mobile');this.classList.add('active');$('preview-desktop').classList.remove('active');};
$('content-fields').addEventListener('click',function(e){if(e.target.id==='content-manage-portfolio')showAdminView('portfolio');else if(e.target.id==='content-manage-reports')showAdminView('reports');else if(e.target.id==='content-manage-home-settings'){showContentMode('settings');$('settings-form').scrollIntoView({behavior:'smooth',block:'start'});}});
$('settings-form').addEventListener('input',function(){setSettingsDirty(true);sendContentPreview();});
$('settings-form').addEventListener('change',function(){setSettingsDirty(true);sendContentPreview();});
window.addEventListener('beforeunload',function(e){if(!contentDirty&&!settingsDirty&&!pagesDirty&&!pageElementsDirty)return;e.preventDefault();e.returnValue='';});
document.addEventListener('keydown',function(e){if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==='k'&&!$('content-view').hidden){e.preventDefault();if($('content-text-mode').hidden)showContentMode('text');$('content-search-input').focus();$('content-search-input').select();return;}if(!(e.ctrlKey||e.metaKey)||String(e.key).toLowerCase()!=='s')return;var target=e.target;if(!target||!target.closest)return;if(target.closest('#custom-page-form')&&pagesDirty){e.preventDefault();$('custom-page-form').requestSubmit();return;}if(target.closest('#page-elements-form')&&pageElementsDirty){e.preventDefault();$('page-elements-form').requestSubmit();return;}if(target.closest('#content-form')&&contentDirty){e.preventDefault();$('content-form').requestSubmit();return;}if(target.closest('#settings-form')&&settingsDirty){e.preventDefault();$('settings-form').requestSubmit();return;}if(pageElementsDirty){e.preventDefault();$('page-elements-form').requestSubmit();}else if(pagesDirty){e.preventDefault();$('custom-page-form').requestSubmit();}else if(contentDirty){e.preventDefault();$('content-form').requestSubmit();}else if(settingsDirty){e.preventDefault();$('settings-form').requestSubmit();}});
window.addEventListener('message',function(e){if(e.origin!==window.location.origin||e.source!==$('content-preview-frame').contentWindow||!e.data)return;if(e.data.type==='ep-preview-edit'){focusContentPath(e.data.path,e.data.locale);}else if(e.data.type==='ep-preview-page-element'){showAdminView('pages');openPageElementsEditor(e.data.key);var item=$('page-elements-blocks').querySelector('[data-element-card="'+Number(e.data.index)+'"]');if(item){item.scrollIntoView({behavior:'smooth',block:'center'});var field=item.querySelector('[data-element-key="bodyAr"]');if(field)field.focus();}}else if(e.data.type==='ep-preview-setting'){var settingFields={'setting.logoUrl':'set-logo-file','setting.heroImage':'set-hero-image-file','setting.brandName':'set-brand-name','setting.siteTitle':'set-site-title','setting.siteDescription':'set-site-description'};var target=$(settingFields[e.data.path]||'set-logo-url');showAdminView('content');showContentMode('settings');target.scrollIntoView({behavior:'smooth',block:'center'});target.focus();}else if(e.data.type==='ep-preview-page-block'){if(pagesDirty&&customPageDraft&&customPageDraft.slug!==e.data.slug&&!window.confirm('توجد تعديلات غير محفوظة في صفحة أخرى. هل تريد تركها وفتح هذا القسم؟'))return;var keepPageDraft=pagesDirty,cp=customPageDraft&&customPageDraft.slug===e.data.slug?customPageDraft:customPagesWorking.find(function(x){return x.slug===e.data.slug;});if(cp){showAdminView('pages');loadCustomPageEditor(cp);if(keepPageDraft)setPagesDirty(true);var block=$('custom-page-blocks').querySelector('[data-page-block-card="'+Number(e.data.index)+'"]');if(block){block.scrollIntoView({behavior:'smooth',block:'center'});var field=block.querySelector('[data-page-key="bodyAr"]');if(field)field.focus();}}}else if(e.data.type==='ep-preview-work'){var w=portfolioRows.find(function(x){return x.id===e.data.id;});if(!w)return;showAdminView('portfolio');$('work-id').value=w.id;$('wk-title').value=w.title;$('wk-category').value=String(w.category);$('wk-description').value=w.description||'';$('wk-image').value=w.image_url||'';$('wk-image-file').value='';$('wk-sort').value=w.sort_order||0;$('wk-published').checked=!!w.is_published;$('work-form').hidden=false;$('work-form').scrollIntoView({behavior:'smooth',block:'start'});}});

async function boot(){
if(!cfg.supabaseUrl||!cfg.publishableKey||!window.supabase){show('setup');return}
client=window.supabase.createClient(cfg.supabaseUrl,cfg.publishableKey);
var session=await client.auth.getSession();
if(session.data.session){await verifyAdmin();return}
show('login');
}
async function verifyAdmin(){
var u=await client.auth.getUser();
if(!u.data.user){show('login');return;}
var m=await client.from('admin_users').select('user_id').eq('user_id',u.data.user.id).maybeSingle();
if(m.error||!m.data){await client.auth.signOut();isOwner=false;currentPermissions={};$('tab-members').hidden=true;show('login');msg('login-message','هذا الحساب غير مخوّل للوصول إلى لوحة الإدارة.');return;}
var ownerCheck=await client.rpc('ep_is_owner');
isOwner=!ownerCheck.error&&ownerCheck.data===true;
var access=await client.rpc('ep_admin_my_access');
if(access.error||!access.data){currentPermissions={};currentRoleLabel='عضو عادي';}
else{currentPermissions=access.data.permissions||{};currentRoleLabel=access.data.role_label||'عضو عادي';}
if(isOwner)currentPermissions={requests_view:true,requests_manage:true,completed_view:true,reports_manage:true,portfolio_manage:true,pages_manage:true,content_manage:true};
applyAdminAccess();
show('dashboard');
showAdminView(firstAvailableAdminView());
if(hasPermission('requests_view')||hasPermission('completed_view'))await load();
if(hasPermission('reports_manage'))await loadReports();
if(hasPermission('portfolio_manage'))await loadPortfolioAdmin();
if(hasPermission('pages_manage'))await loadSiteSettingsAdmin();else await loadAdminThemeOnly();
if(hasPermission('content_manage'))await loadSiteContentAdmin();
if(isOwner)await loadCommunityAdmin();
}
async function loadAdminMembers(){
if(!isOwner)return;
msg('members-message','جارٍ تحميل قائمة الأعضاء…');
var result=await client.rpc('ep_owner_list_members');
if(result.error){msg('members-message','تعذر تحميل الأعضاء: '+result.error.message);return;}
memberRows=result.data||[];renderAdminMembers();msg('members-message','');
}
function renderAdminMembers(){
var root=$('members-list');
if(!memberRows.length){root.innerHTML='<div class="empty">لا توجد حسابات مضافة إلى قائمة الإدارة.</div>';return;}
root.innerHTML=memberRows.map(function(member){
 var owner=!!member.is_owner,email=member.email||'حساب بدون بريد ظاهر',role=member.role_label||(owner?'المالك الرئيسي':'عضو عادي'),permissions=member.permissions||{};
 var roleText='<span class="member-admin-label">'+escapeHtml(role)+'</span>';
 if(owner)return '<article class="catalog-item member-row"><div><b>'+escapeHtml(email)+'</b><div class="meta">UID: '+escapeHtml(member.member_user_id)+'</div><div class="meta">تاريخ الإضافة: '+date(member.added_at)+'</div></div><div class="catalog-actions"><span class="member-owner-label">المالك الرئيسي — جميع الصلاحيات</span></div></article>';
 var roleOptions=MEMBER_ROLES.map(function(label){return '<option value="'+escapeHtml(label)+'"'+(label===role?' selected':'')+'>'+escapeHtml(label)+'</option>';}).join('');
 var permissionChecks=MEMBER_PERMISSION_ITEMS.map(function(item){return '<label class="member-permission-item"><input type="checkbox" data-member-permission="'+item.key+'"'+(permissions[item.key]===true?' checked':'')+'><span><b>'+item.label+'</b><small>'+item.description+'</small></span></label>';}).join('');
 var editor='<div class="member-permission-editor" data-member-editor hidden><label class="member-role-field">التصنيف الوظيفي<select data-member-role>'+roleOptions+'</select></label><div class="member-permission-grid">'+permissionChecks+'</div><div class="member-editor-actions"><button type="button" class="primary" data-member-save>حفظ الرتبة والصلاحيات</button><button type="button" class="secondary" data-member-cancel>إلغاء</button></div></div>';
 var actions='<button type="button" class="secondary" data-member-edit>تعديل الرتبة والصلاحيات</button><button type="button" class="danger" data-member-remove="'+escapeHtml(member.member_user_id)+'" data-member-email="'+escapeHtml(email)+'">إزالة العضوية</button>';
 return '<article class="catalog-item member-row"><div class="member-row-main"><b>'+escapeHtml(email)+'</b><div class="meta">UID: '+escapeHtml(member.member_user_id)+'</div><div class="meta">تاريخ الإضافة: '+date(member.added_at)+'</div><div class="member-role-line">'+roleText+'</div></div><div class="catalog-actions">'+actions+'</div>'+editor+'</article>';
}).join('');
}
$('members-refresh').onclick=loadAdminMembers;
$('member-add-form').addEventListener('submit',async function(e){
e.preventDefault();if(!isOwner)return;
var email=$('member-email').value.trim().toLowerCase(),button=$('member-add-form').querySelector('[type=submit]');
if(!email)return;button.disabled=true;msg('members-message','جارٍ إضافة العضو…');
var result=await client.rpc('ep_owner_add_member_by_email',{p_email:email});
button.disabled=false;
if(result.error){msg('members-message',result.error.message.includes('AUTH_ACCOUNT_NOT_FOUND')?'لم نعثر على حساب بهذا البريد. أنشئ الحساب أولاً من Supabase → Authentication → Users.':'تعذرت إضافة العضو: '+result.error.message);return;}
$('member-email').value='';await loadAdminMembers();msg('members-message','تمت إضافة العضو بصلاحيات متوقفة افتراضياً. افتح تعديل الرتبة والصلاحيات لتحديد ما تسمح له به.');
});
$('members-list').addEventListener('change',function(e){
if(!isOwner)return;
var field=e.target.closest('[data-member-permission]');if(!field)return;
var card=field.closest('.member-row'),manage=card.querySelector('[data-member-permission="requests_manage"]'),view=card.querySelector('[data-member-permission="requests_view"]'),completedDelete=card.querySelector('[data-member-permission="completed_delete"]'),completedView=card.querySelector('[data-member-permission="completed_view"]');
if(field.dataset.memberPermission==='requests_manage'&&field.checked)view.checked=true;
if(field.dataset.memberPermission==='requests_view'&&!field.checked)manage.checked=false;
if(field.dataset.memberPermission==='completed_delete'&&field.checked)completedView.checked=true;
if(field.dataset.memberPermission==='completed_view'&&!field.checked)completedDelete.checked=false;
});
$('members-list').addEventListener('click',async function(e){
if(!isOwner)return;
var edit=e.target.closest('[data-member-edit]');
if(edit){var editor=edit.closest('.member-row').querySelector('[data-member-editor]');editor.hidden=!editor.hidden;return;}
var cancel=e.target.closest('[data-member-cancel]');
if(cancel){cancel.closest('[data-member-editor]').hidden=true;return;}
var save=e.target.closest('[data-member-save]');
if(save){
 var card=save.closest('.member-row'),editor=card.querySelector('[data-member-editor]'),uid=card.querySelector('[data-member-remove]').dataset.memberRemove,role=editor.querySelector('[data-member-role]').value,permissions={};
 editor.querySelectorAll('[data-member-permission]').forEach(function(input){permissions[input.dataset.memberPermission]=input.checked;});
 if(permissions.requests_manage)permissions.requests_view=true;
 save.disabled=true;msg('members-message','جارٍ حفظ رتبة العضو وصلاحياته…');
 var updated=await client.rpc('ep_owner_update_member_access',{p_user_id:uid,p_role_label:role,p_permissions:permissions});
 if(updated.error){save.disabled=false;msg('members-message','تعذر حفظ الصلاحيات: '+updated.error.message);return;}
 await loadAdminMembers();msg('members-message','تم تحديث رتبة العضو وصلاحياته بنجاح.');return;
}
var button=e.target.closest('[data-member-remove]');
if(!button)return;
var memberId=button.dataset.memberRemove,email=button.dataset.memberEmail||'هذا العضو';
if(!window.confirm('هل تريد إلغاء صلاحية الإدارة عن '+email+'؟ لن يتم حذف حسابه من Supabase.'))return;
button.disabled=true;msg('members-message','جارٍ إلغاء الصلاحية…');
var result=await client.rpc('ep_owner_remove_member',{p_user_id:memberId});
if(result.error){button.disabled=false;msg('members-message','تعذر إلغاء الصلاحية: '+result.error.message);return;}
await loadAdminMembers();msg('members-message',result.data?'تم إلغاء صلاحية الإدارة.':'هذا الحساب غير موجود ضمن أعضاء الإدارة.');
});
$('login-form').addEventListener('submit',async function(e){e.preventDefault();msg('login-message','جارٍ التحقق…');var r=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(r.error){msg('login-message','تعذر تسجيل الدخول. تحقق من البيانات أو إعداد الحساب.');return}await verifyAdmin()});
$('logout').onclick=async function(){if((contentDirty||settingsDirty||pagesDirty||pageElementsDirty)&&!window.confirm('توجد تغييرات غير محفوظة. هل تريد تسجيل الخروج وإهمالها؟'))return;stopCommunityVoteRealtime();await client.auth.signOut();isOwner=false;currentPermissions={};currentRoleLabel='عضو عادي';applyAdminAccess();show('login');msg('login-message','تم تسجيل الخروج.')};
$('refresh').onclick=load;$('search').oninput=function(){render();renderCompletedWorks()};$('status-filter').onchange=render;$('service-filter').onchange=function(){render();renderCompletedWorks()};$('completed-list').addEventListener('click',async function(e){
var deleteButton=e.target.closest('[data-completed-delete]');
if(deleteButton){
 if(!hasPermission('completed_delete'))return;
 var requestId=deleteButton.dataset.completedDelete,row=current.find(function(item){return item.id===requestId;});
 if(!row||row.status!=='completed'){msg('completed-message','هذا الطلب غير موجود ضمن سجل الأعمال المكتملة. حدّث السجل وحاول مجدداً.');return;}
 var work=completedRegistry.find(function(item){return item.service_request_id===requestId;}),workRef=work?'EP-W-'+String(work.registry_number).padStart(6,'0'):'سجل التوثيق';
 if(!window.confirm('هل أنت متأكد من حذف الطلب المكتمل "'+(row.request_title||'')+'"? سيتم حذف بيانات طلب العميل ومرفقاته نهائياً. سيبقى سجل توثيق العمل '+workRef+' محفوظاً. لا يمكن التراجع عن حذف المرفقات.'))return;
 deleteButton.disabled=true;msg('completed-message','جارٍ حذف الطلب المكتمل ومرفقاته…');
 var paths=(row.request_files||[]).map(function(file){return file.storage_path;});
 if(paths.length){
  var removed=await client.storage.from('ep-request-files').remove(paths);
  if(removed.error){deleteButton.disabled=false;msg('completed-message','تعذر حذف المرفقات؛ لم نحذف سجل الطلب: '+removed.error.message);return;}
 }
 var deleted=await client.from('service_requests').delete().eq('id',requestId).eq('status','completed').select('id').maybeSingle();
 if(deleted.error){deleteButton.disabled=false;msg('completed-message','تم حذف المرفقات، لكن تعذر حذف سجل الطلب: '+deleted.error.message);return;}
 if(!deleted.data){deleteButton.disabled=false;msg('completed-message','لم يُحذف الطلب. تأكد أن الطلب ما زال مكتملاً وأن صلاحية حذف الطلب المكتمل مفعّلة لهذا الحساب.');return;}
 await load();msg('completed-message','تم حذف الطلب المكتمل ومرفقاته. بقي سجل توثيق العمل محفوظاً.');
 return;
}
var file=e.target.closest('[data-file]');if(!file)return;e.preventDefault();
var tab=window.open('about:blank','_blank');if(!tab){msg('completed-message','اسمح بالنوافذ المنبثقة لفتح المرفق.');return;}
var r=await client.storage.from('ep-request-files').createSignedUrl(file.dataset.file,60);
if(r.error){tab.close();msg('completed-message','تعذر فتح الملف: '+r.error.message);return;}
tab.location.href=r.data.signedUrl;
});
$('completed-refresh').onclick=load;
$('tab-requests').onclick=function(){showAdminView('requests')};$('tab-completed').onclick=function(){showAdminView('completed')};$('tab-reports').onclick=function(){showAdminView('reports')};$('tab-portfolio').onclick=function(){showAdminView('portfolio')};$('tab-pages').onclick=function(){showAdminView('pages')};$('tab-content').onclick=function(){resetContentEditorHeading();showAdminView('content')};$('tab-members').onclick=function(){if(!isOwner)return;showAdminView('members');loadAdminMembers()};$('tab-community').onclick=function(){if(!isOwner)return;showAdminView('community');loadCommunityAdmin()};
$('export').onclick=function(){var rows=filteredRows();if(!rows.length){msg('dash-message','لا توجد طلبات لتصديرها.');return}exportCsv(rows);msg('dash-message','تم تجهيز ملف CSV للطلبات الظاهرة حسب البحث والتصفية.')};
async function ensureCompletedWork(requestId,requestRow){
var types={reports:'report',projects:'graduation_project',sim:'simulation',courses:'other'};
var result=await client.rpc('ep_register_completed_work',{
 p_service_request_id:requestId,
 p_title:String(requestRow.request_title||'عمل مكتمل').slice(0,240),
 p_work_type:types[requestRow.service_type]||'other',
 p_discipline:String(requestRow.academic_specialization||'').slice(0,160),
 p_abstract:String(requestRow.description||'').slice(0,5000),
 p_submitter_name:String(requestRow.customer_name||'').slice(0,200),
 p_submitter_contact:String(requestRow.phone||'').slice(0,200)
});
if(result.error)throw result.error;
return Array.isArray(result.data)&&result.data.length?result.data[0]:null;
}
$('request-list').addEventListener('click',async function(e){
var file=e.target.closest('[data-file]');if(file){e.preventDefault();var tab=window.open('about:blank','_blank');if(!tab){msg('dash-message','اسمح بالنوافذ المنبثقة لفتح المرفق.');return}var r=await client.storage.from('ep-request-files').createSignedUrl(file.dataset.file,60);if(r.error){tab.close();msg('dash-message','تعذر فتح الملف: '+r.error.message);return}tab.location.href=r.data.signedUrl;return}
var btn=e.target.closest('.save');if(!btn||!hasPermission('requests_manage'))return;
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