(()=>{
'use strict';
const data=window.SiteCatalog||[];const byId=new Map(data.map(a=>[a.id,a]));
const API='https://thaberapps-comments.omar-hossam.workers.dev';
let fromD1=false;
function pull(){try{const c=new AbortController();const t=setTimeout(()=>c.abort(),3500);return fetch(API+'/api/catalog',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).finally(()=>clearTimeout(t))}catch(e){return Promise.resolve(null)}}

const labels={own:'تطبيقاتنا',study:'أدوات المذاكرة',general:'أدوات عامة'};
const blurbs={own:'أربع أدوات من عندنا، وكل واحدة ليها صفحة وتحميل.',study:'تطبيقات تساعدك تراجع وتحل وتفهم أسرع.',general:'أدوات بتسهّل يومك برّه المذاكرة كمان.'};
const marks={own:'★',study:'▤',general:'✦'};
const groups=['own','study','general'];
const token=s=>String(s??'').toLowerCase().trim().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/[\u064b-\u065f\u0670]/g,'');
const nf=n=>String(n);
function el(tag,cls,text){const x=document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=text;return x}
const imageNodes=new Map(),iconData=new Map(),started=new Set();
window.CatalogIcons={add(obj){for(const [id,src] of Object.entries(obj)){iconData.set(id,src);for(const n of imageNodes.get(id)||[])n.src=src}}};
function request(a){if(a.icon||started.has(a.pack))return;started.add(a.pack);const s=el('script');s.src='catalog-icons-'+a.pack+'.js';s.async=true;document.head.append(s)}
const observe='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){observe.unobserve(e.target);request(byId.get(e.target.dataset.catalogIcon))}},{rootMargin:'80px'}):null;
function image(a,cls){const box=el('span',cls||'icon-tile'),n=el('img');n.alt='';n.width=112;n.height=112;n.decoding='async';n.loading='lazy';if(a.icon)n.src=a.icon;else{n.dataset.catalogIcon=a.id;if(!imageNodes.has(a.id))imageNodes.set(a.id,[]);imageNodes.get(a.id).push(n);if(iconData.has(a.id))n.src=iconData.get(a.id);else if(fromD1)n.src=API+'/api/icon/'+encodeURIComponent(a.id);else if(observe)observe.observe(n);else request(a)}box.append(n);return box}
function makeLink(label,href,cls){const a=el('a',cls,label);a.href=href;return a}
function detailsURL(a){return a.page||('app.html?id='+encodeURIComponent(a.id))}
function action(a,cls){if(a.url){const link=makeLink('تحميل من المتجر',a.url,cls);link.target='_blank';link.rel='noopener noreferrer';return link}const link=makeLink(a.action,a.file,cls);if(a.download)link.download=a.download;return link}
function card(a){
 const box=el('article','card app-card');
 const top=el('div','card-top');
 top.append(image(a),el('span','badge'+(a.category==='own'?' own':''),a.category==='own'?'تطبيقاتي':'Google Play'));
 const head=el('h3','card-title');const title=makeLink(a.title,detailsURL(a),'');title.dir='auto';head.append(title);
 box.append(top,head,el('p','card-desc',a.card));
 if(a.early)box.append(el('p','card-early',a.early));
 const foot=el('div','card-foot');
 const meta=el('span','',a.meta);meta.dir='auto';
 const src=el('span','',a.source);src.dir='auto';
 foot.append(meta,src);
 box.append(foot,action(a,'btn btn-primary btn-block btn-card'));
 return box;
}
/* ---------- detail page ---------- */
const detail=document.querySelector('#directory-app');
function renderDetail(a){
 document.title=a.title+' | تطبيقاتي';
 const crumb=document.querySelector('#app-crumb');if(crumb){crumb.textContent=a.title;crumb.dir='auto'}
 const pill=document.querySelector('#app-band-pill');if(pill)pill.textContent=labels[a.category];
 const title=document.querySelector('#app-detail-title');title.textContent=a.title;title.dir='auto';
 const sub=document.querySelector('#app-band-sub');if(sub){sub.textContent='من '+a.developer;sub.dir='auto'}
 document.querySelector('#app-icon').replaceChildren(image(a,'detail-icon'));
 const facts=document.querySelector('#app-facts');facts.replaceChildren();
 for(const [k,v] of [['المطوّر',a.developer],['القسم',labels[a.category]],['المصدر',a.source||'Google Play'],['المنصة','أندرويد']]){
  const row=el('div','spec');row.append(el('dt','',k));const dd=el('dd','',v);row.append(dd);facts.append(row);
 }
 const dl=document.querySelector('#app-download');dl.replaceChildren();
 dl.append(action(a,'btn btn-primary btn-block'));
 const back=makeLink('كل التطبيقات','index.html','btn btn-ghost btn-block');dl.append(back);
 const about=document.querySelector('#app-about');if(about)about.textContent=a.summary||a.card||'';
 const tip=document.querySelector('#app-tip');if(tip)tip.textContent=a.tip||'';
 document.querySelector('#directory-more').replaceChildren(...data.filter(o=>o.id!==a.id&&o.category===a.category).slice(0,4).map(card));
}
if(detail){
 const key=new URLSearchParams(location.search).get('id'),a=byId.get(key);
 if(!a||a.category==='own'){document.querySelector('#app-not-found').hidden=false;return}
 renderDetail(a);
 detail.hidden=false;
 pull().then(j=>{
  if(!j||!Array.isArray(j.apps)||!j.apps.length)return;
  fromD1=true;
  const rec=j.apps.find(x=>x.id===key);
  data.length=0;for(const x of j.apps)data.push(x);
  byId.clear();for(const x of j.apps)byId.set(x.id,x);
  applySettings(j.settings||{});
  if(rec)renderDetail(rec);
 }).catch(()=>{});
 return;
}
/* ---------- home ---------- */
const mount=document.querySelector('#catalog-mount');if(!mount)return;
const search=document.querySelector('#query'),searchBox=document.querySelector('#search-box'),toggle=document.querySelector('#toggle-search'),articles=document.querySelector('#articles'),hero=document.querySelector('#hero'),closing=document.querySelector('#closing');
const tabs=[...document.querySelectorAll('[data-category]')],hideFallback=document.querySelector('#catalog-fallback');
let selection='all';
const normHash=()=>({ '#apps':'own','#tools':'study','#general':'general','#articles':'articles' })[location.hash]||'all';
function nav(cat,setHash){selection=cat;const target={own:'#apps',study:'#tools',general:'#general',articles:'#articles',all:''}[cat];if(setHash&&location.hash!==target)history.replaceState(null,'',location.pathname+location.search+target);update()}
function update(){
 const q=token(search.value);
 for(const tab of tabs){if(tab.dataset.category===selection)tab.setAttribute('aria-current','true');else tab.removeAttribute('aria-current')}
 articles.hidden=selection!=='articles';mount.hidden=selection==='articles';
 if(hero)hero.hidden=selection!=='all'||Boolean(q);
 if(closing)closing.hidden=selection==='articles';
 if(selection==='articles')return;
 for(const shelf of mount.querySelectorAll('[data-shelf]')){
  const cat=shelf.dataset.shelf;let count=0;
  for(const box of shelf.querySelectorAll('[data-record]')){
   const a=byId.get(box.dataset.record);
   const visible=(selection==='all'||a.category===selection)&&(!q||token([a.title,a.card,a.developer,a.summary,labels[a.category]].join(' ')).includes(q));
   box.hidden=!visible;count+=visible?1:0;
  }
  shelf.hidden=!count;
 }
 const empty=document.querySelector('#directory-empty');
 if(empty)empty.hidden=[...mount.querySelectorAll('[data-shelf]')].some(s=>!s.hidden);
}
function shelf(group){
 const list=data.filter(x=>x.category===group);
 const sec=el('section','shelf');sec.dataset.shelf=group;
 const head=el('div','shelf-head');
 const titleWrap=el('div','shelf-title');
 titleWrap.append(el('i','',marks[group]));
 const text=el('div','');
 text.append(el('h2','',labels[group]),el('p','',blurbs[group]+' ('+nf(list.length)+')'));
 titleWrap.append(text);
 head.append(titleWrap);
 if(group!=='own'){const more=el('button','shelf-link','اعرض الكل');more.type='button';more.addEventListener('click',()=>nav(group,true));head.append(more)}
 const grid=el('div','grid');
 for(const a of list){const box=card(a);box.dataset.record=a.id;grid.append(box)}
 sec.append(head,grid);return sec;
}
for(const group of groups)mount.append(shelf(group));
const empty=el('p','empty','مفيش تطبيق مطابق للاسم ده. جرّب كلمة تانية أو ارجع لكل التطبيقات.');empty.id='directory-empty';empty.hidden=true;mount.append(empty);
if(hideFallback)hideFallback.hidden=true;
/* real counts only */
const playCount=data.filter(a=>a.category!=='own').length,ownCount=data.filter(a=>a.category==='own').length;
const videos=document.querySelectorAll('.video-card').length;
const set=(id,v)=>{const n=document.getElementById(id);if(n)n.textContent=nf(v)};
set('stat-apps',data.length);set('stat-play',playCount);set('stat-videos',videos);
const ownMini=document.querySelector('#own-mini');
if(ownMini){for(const a of data.filter(x=>x.category==='own')){const link=makeLink('',detailsURL(a),'');const text=el('div','');const b=el('b','',a.title);b.dir='auto';const sub=el('span','',a.card);sub.dir='auto';text.append(b,sub);link.append(image(a,'own-icon'),text);ownMini.append(link)}}
for(const b of tabs)b.addEventListener('click',()=>nav(b.dataset.category,true));
search.addEventListener('input',update);
if(toggle)toggle.addEventListener('click',()=>{searchBox.hidden=!searchBox.hidden;toggle.setAttribute('aria-expanded',String(!searchBox.hidden));if(!searchBox.hidden){if(selection==='articles')nav('all',true);search.focus()}else{search.value='';update()}});
function applySettings(st){
 const name=(st.site_name||'').trim();
 const tag=(st.tagline||'').trim();
 if(name){const b=document.querySelector('.brand-text b');if(b)b.textContent=name;
  const f=document.querySelector('.footer-brand b');if(f)f.textContent=name;
  document.title=name+(tag?' | '+tag:'')}
 if(st.logo){const lg=document.querySelector('.brand-mark img');if(lg)lg.src=st.logo}
 if(st.color_primary)document.documentElement.style.setProperty('--green',st.color_primary);
 if(st.color_ink)document.documentElement.style.setProperty('--ink',st.color_ink);
 if(st.footer_links){let links=null;try{links=JSON.parse(st.footer_links)}catch(e){}
  const navEl=document.querySelector('.footer-links');
  if(Array.isArray(links)&&links.length&&navEl){navEl.replaceChildren();
   for(const l of links){if(!l||!l.label||!l.href)continue;const a=makeLink(String(l.label),String(l.href),'');navEl.append(a)}}}
}
function loadApiIcons(apps){
 const ids=apps.map(a=>a.id).filter(Boolean);
 for(let i=0;i<ids.length;i+=12){
  const chunk=ids.slice(i,i+12);
  fetch(API+'/api/icons?ids='+chunk.map(encodeURIComponent).join(',')).then(r=>r.ok?r.json():null).then(j=>{
   if(!j||!j.icons)return;
   for(const [id,src] of Object.entries(j.icons)){iconData.set(id,src);for(const n of imageNodes.get(id)||[])n.src=src}
  }).catch(()=>{});
 }
}
function applyCatalog(apps){
 fromD1=true;
 data.length=0;for(const a of apps)data.push(a);
 byId.clear();for(const a of apps)byId.set(a.id,a);
 mount.replaceChildren();
 for(const g of groups)mount.append(shelf(g));
 mount.append(empty);
 if(ownMini){ownMini.replaceChildren();
  for(const a of data.filter(x=>x.category==='own')){const link=makeLink('',detailsURL(a),'');const text=el('div','');const b=el('b','',a.title);b.dir='auto';const sub=el('span','',a.card);sub.dir='auto';text.append(b,sub);link.append(image(a,'own-icon'),text);ownMini.append(link)}}
 set('stat-apps',data.length);set('stat-play',data.filter(a=>a.category!=='own').length);
 update();
 loadApiIcons(apps);
}
pull().then(j=>{
 if(!j||!Array.isArray(j.apps)||!j.apps.length)return;
 applySettings(j.settings||{});
 applyCatalog(j.apps);
}).catch(()=>{});
window.addEventListener('hashchange',()=>nav(normHash(),false));nav(normHash(),false);
for(const btn of document.querySelectorAll('.player .play'))btn.addEventListener('click',()=>{const box=btn.closest('.player'),frame=el('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+box.dataset.video;frame.title=btn.closest('.video-card').querySelector('h3').textContent;frame.allow='encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';box.replaceChildren(frame);frame.focus()});
})();
