(()=>{
'use strict';
const area=document.querySelector('[data-app-comments]');if(!area)return;
const root='https://thaberapps-comments.omar-hossam.workers.dev/api/comments';
const own=new Set(['/thaber.html','/zakerti.html','/notes.html']);
let page=location.pathname;
if(page==='/app.html'){
 const id=new URLSearchParams(location.search).get('id');
 if(!id||!/^[a-z0-9-]{1,64}$/.test(id)||!(window.SiteCatalog||[]).some(x=>x.id===id&&x.category!=='own'))return;
 page='/app.html/'+id;
}else if(!own.has(page))return;
const list=area.querySelector('.comments-list'),message=area.querySelector('.comments-message'),form=area.querySelector('form'),status=area.querySelector('.comments-status'),button=form.querySelector('[type=submit]');
area.hidden=false;button.disabled=false;
function element(name,style,text){const n=document.createElement(name);if(style)n.className=style;if(text!=null)n.textContent=text;return n}
async function request(url,params,ms=6500){
 const controller=new AbortController();const cancel=setTimeout(()=>controller.abort(),ms);
 try{const response=await fetch(url,{...params,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:controller.signal});let data;try{data=await response.json()}catch{data=null}return {response,data}}
 finally{clearTimeout(cancel)}
}
function dateLabel(raw){
 if(typeof raw!=='string')return '';const d=new Date(raw.includes('T')?raw:raw.replace(' ','T')+'Z');if(isNaN(d.getTime()))return '';
 try{return new Intl.DateTimeFormat('ar-EG',{dateStyle:'medium',timeZone:'Africa/Cairo'}).format(d)}catch{return ''}
}
async function load(){
 let q=new URLSearchParams({page,limit:'50'});
 try{const {response,data}=await request(root+'?'+q);if(!response.ok||!Array.isArray(data?.comments))throw new Error('unavailable');
  list.replaceChildren();message.textContent=data.comments.length?'':'مفيش تعليقات منشورة لسه.';
  for(const c of data.comments){if(typeof c?.body!=='string')continue;const row=element('li','comment'),header=element('div','comment-head'),nickname=element('strong','',c.nickname||'زائر');nickname.dir='auto';header.append(nickname);const date=dateLabel(c.created_at);if(date)header.append(element('time','',date));const body=element('p','',c.body);body.dir='auto';row.append(header,body);list.append(row)}
 }catch{message.textContent='التعليقات مش متاحة دلوقتي. تقدر تكمل تصفح الصفحة عادي.'}
}
if('IntersectionObserver' in window){const ob=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){ob.disconnect();void load()}});ob.observe(area)}else{area.addEventListener('focusin',()=>void load(),{once:true});}
form.addEventListener('submit',async e=>{
 e.preventDefault();if(button.disabled)return;
 const payload={page,nickname:form.elements.nickname.value.trim(),body:form.elements.body.value.trim()};
 if(!payload.body){status.textContent='اكتب تعليق قبل ما تبعت.';form.elements.body.focus();return}
 if(payload.body.length>2000){status.textContent='التعليق طويل. خليه في ٢٠٠٠ حرف أو أقل.';return}
 button.disabled=true;button.textContent='بيتبعت…';status.textContent='';
 try{const {response,data}=await request(root,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},8500);
  if(response.status===201&&data?.ok&&data?.status==='pending'){
   form.reset();status.textContent='تعليقك هيظهر بعد المراجعة.';return
  }
  const code=data?.error||data?.code;
  if(response.status===429)status.textContent='استنى شوية قبل ما تبعت تاني';
  else if(response.status===413||code==='too_long')status.textContent='التعليق طويل. خليه في ٢٠٠٠ حرف أو أقل.';
  else if(response.status===400&&code==='empty_body')status.textContent='اكتب تعليق قبل ما تبعت.';
  else if(response.status===400&&code==='bad_page')status.textContent='مش قادرين نوصل لصفحة التطبيق دي. افتحها تاني وجرب.';
  else if(response.status===400&&code==='bad_json')status.textContent='التعليق ما اتبعتش بشكل صحيح. جرّب تاني.';
  else status.textContent='مش قادرين نأكد إن التعليق اتبعت. جرب بعد شوية.';
 }catch{status.textContent='الاتصال اتأخر ومش قادرين نأكد الإرسال. جرّب بعد شوية.'}
 finally{button.disabled=false;button.textContent='إرسال التعليق'}
});
})();
