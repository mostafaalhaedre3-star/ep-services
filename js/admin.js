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
function exportCsv(rows){var heads=['رقم الطلب','تاريخ الاستلام','الاسم','الهاتف','البريد','الخدمة','التخصص','العنوان','الوصف','البرنامج','الموعد','الحالة','ملاحظات الإدارة'];var data=rows.map(function(r){return [r.request_number,r.created_at,r.customer_name,r.phone,r.email,services[r.service_type]||r.service_type,r.academic_specialization,r.request_title,r.description,r.software,r.deadline,labels[r.status]||r.status,r.admin_notes]});var csv='\uFEFF'+[heads].concat(data).map(function(row){return row.map(csvCell).join(',')}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep-services-requests-'+new Date().toISOString().slice(0,10)+'.csv';document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}

function stats(rows){var total=rows.length, fresh=rows.filter(x=>x.status==='new').length, active=rows.filter(x=>['reviewing','accepted','in_progress','waiting_customer'].includes(x.status)).length, done=rows.filter(x=>x.status==='completed').length;$('stats').innerHTML=[['كل الطلبات',total],['جديدة',fresh],['قيد المتابعة',active],['مكتملة',done]].map(x=>'<div class="stat"><b>'+x[1]+'</b><span>'+x[0]+'</span></div>').join('')}
function render(){
var q=$('search').value.trim().toLowerCase(), st=$('status-filter').value;
var rows=current.filter(function(r){return(!st||r.status===st)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization].join(' ').toLowerCase().includes(q))});
$('result-count').textContent='عرض '+rows.length+' من '+current.length+' طلب';
if(!rows.length){$('request-list').innerHTML='<div class="empty">لا توجد طلبات مطابقة حالياً.</div>';return}
$('request-list').innerHTML=rows.map(function(r){
var options=Object.keys(labels).map(function(k){return '<option value="'+k+'"'+(r.status===k?' selected':'')+'>'+labels[k]+'</option>'}).join('');
var files=(r.request_files||[]).map(function(f){return '<a href="#" data-file="'+escapeHtml(f.storage_path)+'" data-name="'+escapeHtml(f.original_name)+'">'+escapeHtml(f.original_name)+'</a>'}).join('');
var wa=phoneLink(r.phone),customerLink=wa?'<a class="customer-wa" href="https://wa.me/'+escapeHtml(wa)+'" target="_blank" rel="noopener noreferrer">فتح محادثة واتساب</a>':'';
return '<article class="request" data-id="'+r.id+'"><div class="request-top"><div><div class="meta request-number">رقم الطلب: '+escapeHtml(r.request_number==null?'—':r.request_number)+'</div><h2>'+escapeHtml(r.request_title)+'</h2><div class="meta">'+escapeHtml(r.customer_name)+' · '+escapeHtml(r.phone)+' · '+date(r.created_at)+' · '+customerLink+'</div></div><span class="pill '+r.status+'">'+labels[r.status]+'</span></div><div class="details">'+escapeHtml(services[r.service_type]||r.service_type)+' · '+escapeHtml(r.academic_specialization)+'\n'+escapeHtml(r.description)+'</div><div class="meta">البريد: '+escapeHtml(r.email||'—')+' · البرنامج: '+escapeHtml(r.software||'—')+' · الموعد: '+escapeHtml(r.deadline||'—')+'</div>'+(files?'<div class="files">'+files+'</div>':'')+'<div class="request-actions"><select class="new-status" aria-label="حالة الطلب">'+options+'</select><textarea class="notes" placeholder="ملاحظات داخلية للإدارة">'+escapeHtml(r.admin_notes||'')+'</textarea><button class="save">حفظ التغييرات</button></div></article>';
}).join('');
}
async function load(){
msg('dash-message','جارٍ تحميل الطلبات…');
var res=await client.from('service_requests').select('*,request_files(*)').order('created_at',{ascending:false}).limit(200);
if(res.error){msg('dash-message','تعذر تحميل الطلبات: '+res.error.message);return}
current=res.data||[];stats(current);render();msg('dash-message','');
}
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
show('dashboard');await load();
}
$('login-form').addEventListener('submit',async function(e){e.preventDefault();msg('login-message','جارٍ التحقق…');var r=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(r.error){msg('login-message','تعذر تسجيل الدخول. تحقق من البيانات أو إعداد الحساب.');return}await verifyAdmin()});
$('logout').onclick=async function(){await client.auth.signOut();show('login');msg('login-message','تم تسجيل الخروج.')};
$('refresh').onclick=load;$('search').oninput=render;$('status-filter').onchange=render;
$('export').onclick=function(){var q=$('search').value.trim().toLowerCase(),st=$('status-filter').value;var rows=current.filter(function(r){return(!st||r.status===st)&&(!q||[r.request_number,r.customer_name,r.phone,r.email,r.request_title,r.academic_specialization].join(' ').toLowerCase().includes(q))});if(!rows.length){msg('dash-message','لا توجد طلبات لتصديرها.');return}exportCsv(rows);msg('dash-message','تم تجهيز ملف CSV للطلبات الظاهرة حسب البحث والتصفية.')};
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