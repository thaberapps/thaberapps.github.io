(()=>{
'use strict';
/* Site settings for the own-app pages (ثابر، ذاكرتي، ملاحظات، ركّز، يومي).
   Same source and same fallback as the catalog: read /api/catalog, and if the
   Worker is down or slow, leave the page exactly as it is in the file. */
const API='https://thaberapps-comments.omar-hossam.workers.dev';
const BUILTIN='تطبيقاتي';
function pull(){
  try{
    const c=new AbortController();const t=setTimeout(()=>c.abort(),3500);
    return fetch(API+'/api/catalog',{cache:'no-store',signal:c.signal}).then(r=>r.ok?r.json():null).finally(()=>clearTimeout(t));
  }catch(e){return Promise.resolve(null)}
}
function swapText(node,from,to){
  if(!node||!node.nodeValue||node.nodeValue.indexOf(from)===-1)return;
  node.nodeValue=node.nodeValue.split(from).join(to);
}
function apply(st){
  if(!st||typeof st!=='object')return;
  const name=String(st.site_name||'').trim();
  const tag=String(st.tagline||'').trim();
  if(name){
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT,{acceptNode(n){
      const p=n.parentNode&&n.parentNode.nodeName;
      return p==='SCRIPT'||p==='STYLE'?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT;
    }});
    while(w.nextNode()) swapText(w.currentNode,BUILTIN,name);
    const brand=document.querySelector('.mast .brand');
    if(brand) brand.setAttribute('aria-label',name);
    if(document.title.indexOf(BUILTIN)!==-1) document.title=document.title.split(BUILTIN).join(name);
    else if(tag) document.title=document.title+' | '+name;
  }
  if(st.logo){
    const lg=document.querySelector('.mast .brand img');
    if(lg) lg.src=String(st.logo);
  }
  const primary=String(st.color_primary||'').trim();
  const ink=String(st.color_ink||'').trim();
  if(primary||ink){
    /* Light mode only: the pages keep their own dark-mode palette. */
    const css=[];
    if(primary) css.push('--green:'+primary);
    if(ink) css.push('--deep:'+ink);
    const tagEl=document.createElement('style');
    tagEl.id='site-settings-colors';
    tagEl.textContent='html:not(.dark){'+css.join(';')+'}';
    document.head.append(tagEl);
  }
  if(st.footer_links){
    let links=null;
    try{links=JSON.parse(st.footer_links)}catch(e){}
    const nav=document.querySelector('.footer .social-links');
    if(Array.isArray(links)&&links.length&&nav){
      nav.replaceChildren();
      for(const l of links){
        if(!l||!l.label||!l.href)continue;
        const a=document.createElement('a');
        a.textContent=String(l.label);
        a.href=String(l.href);
        if(/^https?:/i.test(a.href)){a.target='_blank';a.rel='noopener noreferrer'}
        nav.append(a);
      }
    }
  }
}
pull().then(j=>{if(j&&j.settings)apply(j.settings)}).catch(()=>{});
})();
