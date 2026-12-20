// The static payload already contains public posts. Search stays on this device.
const normalized=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[‐‑–—]/g,'-').toLowerCase();
const searchIndex=new WeakMap();
function searchText(p){
 if(!searchIndex.has(p)){
  const template=document.createElement('template');template.innerHTML=p.html;
  for(const image of template.content.querySelectorAll('img'))image.replaceWith(' '+image.alt+' ');
  searchIndex.set(p,normalized([p.name,p.label,p.series,p.date,p.dek,p.note,template.content.textContent].join(' ')).replace(/\s+/g,' '))
 }
 return searchIndex.get(p)
}
function matchesQuery(){
 const query=normalized($('search').value.trim()).split(/\s+/).filter(Boolean);
 const result=query.length?posts.filter(p=>query.every(term=>searchText(p).includes(term))):posts;
 $('matches').textContent=query.length?(result.length?result.length+' '+(result.length===1?'post':'posts'):'No matches'):'';
 return result
}
$('search').oninput=()=>{visible=24;feed()};
$('search').onkeydown=e=>{
 if(e.key==='Escape'){e.preventDefault();$('search').value='';$('search').oninput();$('search').blur()}
 if(e.key==='Enter')$('posts').firstElementChild?.focus()
};
function sections(){
 const nav=$('sections');nav.replaceChildren();$('contents').open=false;
 const titles=$('prose').querySelectorAll('h1,h2,h3');
 const used=new Set();
 for(const h of titles){
  const key=normalized(h.textContent).replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')||'heading';
  const base='section-'+key;let id=base,n=1;
  while(used.has(id))id=base+'-'+(++n);
  h.id=id;used.add(id);h.tabIndex=-1;
  const a=document.createElement('a');a.textContent=h.textContent;a.setAttribute('href','#'+id);
  if(h.tagName==='H3')a.className='subheading';
  nav.append(a)
 }
 $('contents').hidden=!titles.length;
 $('printArticle').hidden=!!preview;
 $('researchTools').hidden=!titles.length&&!!preview;
 // The document has a site-wide <base>. Point fragment links at this article.
 for(const a of $('paper').querySelectorAll('a[href^="#"]')){
  const fragment=a.getAttribute('href');let id;
  try{id=decodeURIComponent(fragment.slice(1))}catch{continue}
  const dest=document.getElementById(id);
  if(!dest||!$('prose').contains(dest))continue;
  if(!preview)a.href=location.pathname+location.search+fragment;
  a.onclick=e=>{
   if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   e.preventDefault();$('contents').open=false;
   if(!preview)history.replaceState({...history.state,anchor:id},'',a.href);
   focusSection(dest)
  }
 }
}
function focusSection(el){
 el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})
}
function openSection(){
 if(depth!==2||!location.hash||preview)return;
 try{
  const node=document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if(node&&$('prose').contains(node))focusSection(node)
 }catch{}
}
async function copySource(button,code){
 const value=code.textContent;
 try{
  if(!navigator.clipboard)throw Error();
  await navigator.clipboard.writeText(value)
 }catch{
  const selection=window.getSelection(),range=document.createRange();
  range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);
  try{if(!document.execCommand('copy'))throw Error()}
  catch{button.textContent='Selected · copy manually';return}
  selection.removeAllRanges()
 }
 button.textContent='Copied';
 setTimeout(()=>{button.textContent='Copy code'},1700)
}
function readingTools(p){
 $('paper').dataset.permalink=location.origin+location.pathname;
 sections();
 for(const code of $('prose').querySelectorAll('pre > code')){
  const button=document.createElement('button');button.textContent='Copy code';button.className='copySource mono';
  button.onclick=()=>copySource(button,code);
  code.parentElement.before(button)
 }
 const series=normalized(p.series||'');
 const parts=series?posts.filter(q=>normalized(q.series||'')===series).sort((a,b)=>
  (a.part||Infinity)-(b.part||Infinity)||a.date.localeCompare(b.date)||a.slug.localeCompare(b.slug)):[];
 function group(el,title,items,ordered){
  el.replaceChildren();el.hidden=!items.length;
  if(!items.length)return;
  const caption=document.createElement('small');caption.textContent=title;el.append(caption);
  for(const q of items){
   const line=document.createElement(q===p?'div':'a');
   const label=document.createElement('small'),name=document.createElement('span'),end=document.createElement('span');
   label.textContent=ordered?(q.part?'Part '+num(q.part):dateOf(q)):q.label;
   name.textContent=q.name;end.textContent=q===p?'•':'↗';
   if(q===p)line.setAttribute('aria-current','page');
   else{
    line.href=url(2,q);line.onclick=e=>{
     if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     e.preventDefault();go(2,q)
    }
   }
   line.append(label,name,end);el.append(line)
  }
 }
 group($('sequence'),'Series / '+p.series,parts,true);
 // Do not fill the page with unrelated posts or repeat the next entry.
 const next=parts[parts.indexOf(p)+1]||posts[(posts.indexOf(p)+1)%posts.length];
 $('nextname').textContent=next.name;$('next').onclick=()=>go(2,next);
 const words=q=>new Set(normalized(q.name+' '+q.dek).match(/[\p{L}\p{N}]{5,}/gu)?.filter(w=>!['their','there','where','about','which','these','through','would','other','could','using','while'].includes(w)));
 const topic=words(p);
 const related=posts.filter(q=>q!==p&&q!==next&&!parts.includes(q)).map(q=>{
  const common=[...words(q)].filter(w=>topic.has(w)).length;
  return {q,score:(q.g===p.g?2:0)+common}
 }).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.q);
 group($('related'),'Related posts',related,false);
 requestAnimationFrame(progress)
}
function progress(){
 if(depth!==2)return;
 const bottom=$('copy').getBoundingClientRect().bottom+scrollY;
 $('track').style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,bottom-innerHeight)))+')'
}
window.addEventListener('scroll',progress,{passive:true});
window.addEventListener('resize',progress);
// The PDF action prepares a still for each uploaded movie or model, one at
// a time. Never hold an extra WebGL context after capturing its first frame.
async function printMedia(post,signal){
 const shots=new Map();
 const stageList=[[$('slot2'),post.lead],...Array.from($('prose').querySelectorAll('.inlineMedia'),el=>[el.querySelector('.inlineStage'),post.figures[+el.dataset.figure]])];
 for(const [stage,item]of stageList){
  if(signal.aborted||current!==post)return;
  if(!['video','model'].includes(item?.kind))continue;
  const controller=new AbortController();
  const cancel=()=>controller.abort();
  signal.addEventListener('abort',cancel,{once:true});
  try{
   if(!shots.has(item.src)){
    const c=document.createElement('canvas');
    const ctx=c.getContext('2d');
    if(item.kind==='model'){
     const api=await loadViewer(base);
     if(signal.aborted)return;
     const gl=document.createElement('canvas');
     const draw=await api.mount(gl,item.src,controller.signal);
     if(!draw||signal.aborted)return;
     draw(0,0,1,0);c.width=gl.width;c.height=gl.height;ctx.drawImage(gl,0,0)
    }else{
     let v=stage.querySelector('video');
     if(!v||v.readyState<2){
      v=document.createElement('video');v.muted=true;v.playsInline=true;v.preload='auto';
      await new Promise((resolve,reject)=>{
       v.onloadeddata=resolve;v.onerror=reject;
       controller.signal.addEventListener('abort',reject,{once:true});
       v.src=item.src
      })
     }
     c.width=v.videoWidth;c.height=v.videoHeight;ctx.drawImage(v,0,0)
    }
    shots.set(item.src,c)
   }
   if(signal.aborted||current!==post)return;
   const source=shots.get(item.src),still=document.createElement('canvas');
   still.className='printStill';still.width=source.width;still.height=source.height;
   still.getContext('2d').drawImage(source,0,0);stage.append(still)
  }catch{/* The caption and online address remain available in print. */}
  finally{cancel();signal.removeEventListener('abort',cancel)}
 }
}
$('printArticle').onclick=async()=>{
 const button=$('printArticle');button.disabled=true;button.textContent='Preparing…';
 const paper=$('paper'),slug=current.slug;
 const capture=new AbortController();
 try{
  const wait=Array.from(paper.querySelectorAll('img'),img=>{img.loading='eager';return img.decode().catch(()=>{})});
  await Promise.race([Promise.all([...wait,document.fonts.ready,printMedia(current,capture.signal)]),new Promise(resolve=>setTimeout(resolve,7000))]);
  if(depth===2&&current.slug===slug)await window.print()
 }finally{
  capture.abort();
  for(const el of paper.querySelectorAll('.printStill'))el.remove();
  button.disabled=false;button.textContent='Print / PDF ↗'
 }
};
