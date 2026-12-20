const $=id=>document.getElementById(id), reduce=matchMedia('(prefers-reduced-motion:reduce)');
const {author,avatar,originalPhoto,bio,links,posts,pics,example,editor,base,preview,initial}=JSON.parse(document.getElementById('payload').textContent);
const labels=['Projects','Writing','Studies','Lab'],num=i=>String(i).padStart(2,'0'),vis={};
let active='',depth=0,angle=-.48,tilt=.43,mode=2,paused=reduce.matches,time=0,drag=null;

const cv=document.createElement('canvas'),ctx=cv.getContext('2d');cv.width=1200;cv.height=680;cv.setAttribute('aria-label','A three-dimensional point lattice oscillating in standing waves');
vis.wave=document.createElement('div');vis.wave.className='layer';cv.className='live';vis.wave.append(cv);
function renderWave(){paintStanding(ctx,angle,tilt,mode,time)}
let last=0;
function wave(t){if(active==='wave'&&!paused&&!document.hidden&&t-last>30){time+=Math.min(.06,(t-last)*.00115);last=t;renderWave()}requestAnimationFrame(wave)}
requestAnimationFrame(wave);
cv.onpointerdown=e=>{if(!depth||active!=='wave')return;cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,tilt]};
cv.onpointermove=e=>{if(!drag)return;angle=drag[2]+(e.clientX-drag[0])*.009;tilt=Math.max(.10,Math.min(.85,drag[3]+(e.clientY-drag[1])*.004));renderWave()};
cv.onlostpointercapture=()=>drag=null;
$('turn').onclick=()=>{angle+=.38;renderWave()};$('mode').onclick=()=>{mode=mode===2?3:2;renderWave()};$('pause').textContent=paused?'Play':'Pause';$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'Play':'Pause'};

const ease='cubic-bezier(.68,0,.15,1)';
const art=p=>p.id, dateOf=p=>new Date(p.date+'T12:00Z').toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric',timeZone:'UTC'});
const media=p=>pics[art(p)],byGroup=g=>posts.filter(p=>p.g===g),slug=s=>posts.find(p=>p.slug===s);
let current=posts[0],group=0,frame=$('frame'),shown=null,ignoreHover=0,flight=null;
function animate(el,frames,duration=540,delay=0,curve=ease){
 if(reduce.matches)return;
 return el.animate(frames,{duration,delay,fill:'backwards',easing:curve});
}
function enter(el,delay=0,dx=0){animate(el,[{opacity:0,transform:'translate('+dx+'px,19px)'},{opacity:1,transform:'none'}],510,delay,'cubic-bezier(.17,.8,.25,1)')}
function setIdentity(){
 document.querySelectorAll('[data-name]').forEach(n=>n.textContent=author);
 const initials=author.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
 document.querySelectorAll('[data-initials]').forEach(n=>{
  if(avatar&&n.classList.contains('stamp')){
   if(n.firstElementChild?.getAttribute('src')===avatar)return;
   const photo=new Image();photo.alt='';photo.onerror=()=>{n.textContent=initials};
   if(n===$('profilePhoto'))photo.onload=()=>{n.disabled=false;n.removeAttribute('aria-hidden')};
   photo.src=avatar;n.replaceChildren(photo);
  }else n.textContent=initials;
 });
 document.querySelectorAll('[data-bio]').forEach(n=>n.textContent=bio);
 $('profileLinks').replaceChildren(...links.map(href=>{
  const a=document.createElement('a');a.href=href;a.textContent=new URL(href).hostname.replace(/^www[.]/,'')+' ↗';a.title=href;return a
 }));
 $('now').textContent='Most recently I wrote “'+posts[0].name+'”.';
 $('sample').hidden=!example;$('studio').hidden=!editor||preview;document.title=(depth===2?current.name:'After Hours')+' / '+author;
}
function makeLayer(id,p){
 if(id==='wave')return vis.wave;
 const div=document.createElement('div');div.className='layer';
 if(id==='none'){const quote=document.createElement('p');quote.className='extract';quote.textContent=p.excerpt||p.name;div.append(quote)}
 else{const im=new Image();
 im.onload=()=>{
  // Measure only a small local thumbnail. Cross-origin images retain the default treatment.
  if(new URL(im.src).origin!==location.origin)return;
  try{
   const tile=document.createElement('canvas');tile.width=tile.height=16;
   const c=tile.getContext('2d');c.drawImage(im,0,0,16,16);
   const px=c.getImageData(0,0,16,16).data;
   let light=0;
   for(let i=0;i<px.length;i+=4)light+=(px[i]*.2126+px[i+1]*.7152+px[i+2]*.0722)*px[i+3]/255;
   div.classList.toggle('dark',light/256<67);
  }catch{}
 };
 im.onerror=()=>{div.className='layer';div.replaceChildren();let q=document.createElement('p');q.className='extract';q.textContent=p.excerpt||p.name;div.append(q)};im.src=pics[id][0];im.alt=pics[id][3];const screen=document.createElement('div');screen.className='ink';div.append(im,screen)}
 return div;
}
let richLead;
function show(p,immediate=false){
 const id=art(p),key=id==='none'?id+p.slug:id;
 if(richLead&&active!==id){richLead.dispose();richLead=null}
 active=id;
 let layer;
 if(p.lead){
  richLead??=createLead(p,base,reduce);
  richLead.display(depth===2);layer=richLead.layer
 }else layer=vis[key]??=makeLayer(id,p);
 if(layer===shown)return;
 const old=shown;shown=layer;
 for(const n of [...$('clip').children])if(n!==old)n.remove();
 layer.getAnimations().forEach(a=>a.cancel());$('clip').append(layer);
 if(old){old.getAnimations().forEach(a=>a.cancel());if(immediate||reduce.matches)old.remove();
 else{const exit=animate(old,[{opacity:1},{opacity:0}],365);exit.onfinish=()=>{if(shown!==old)old.remove()}}}
 if(!immediate){
 animate(layer,[{clipPath:'inset(0 100% 0 0)',opacity:.5},{clipPath:'inset(0 0 0 0)',opacity:1}],540,0,'cubic-bezier(.29,.64,.19,1)')}
 if(id==='wave')renderWave();
}
function select(p,immediate=false){
 current=p;group=p.g;show(p,immediate);
 [...$('rows').children].forEach((el,k)=>el.setAttribute('aria-current',k===group));
 [...$('choices').children].forEach(el=>el.setAttribute('aria-current',el.dataset.key===p.slug));
 $('date').textContent=dateOf(p)+'   /   '+p.label;
 $('title').textContent=p.name;$('hit').setAttribute('aria-label',depth===2?'Enlarge '+p.name:'Read '+p.name);
 $('hit').hidden=depth===2&&(art(p)==='wave'||!!p.lead);
 if(!immediate)enter($('title'));
}
function hover(b,p){
 b.onpointerenter=e=>{if(e.pointerType==='mouse'&&performance.now()>ignoreHover&&current!==p)select(p)};
 b.onfocus=()=>{if(b.matches(':focus-visible')&&current!==p)select(p)};
}
function index(){
 $('rows').replaceChildren();labels.forEach((v,g)=>{
 const b=document.createElement('button');b.className='row';b.innerHTML=v+'<small>'+num(g+1)+'</small>';const p=byGroup(g)[0];if(p){hover(b,p);b.onclick=()=>go(1,p)}else{b.disabled=true;b.title='No published posts yet'}$('rows').append(b)
 });
}
function list(g){
 const groupPosts=byGroup(g);
 $('category').textContent=labels[g];$('where').textContent=num(groupPosts.length)+(groupPosts.length===1?' post':' posts');$('choices').replaceChildren();
 groupPosts.forEach(p=>{
 const b=document.createElement('button');b.className='choice';b.dataset.key=p.slug;
 b.innerHTML='<small></small><b></b><span>↗</span>';b.children[0].textContent=dateOf(p);b.children[1].textContent=p.name;b.title=p.name;
 hover(b,p);b.onclick=()=>go(2,p);$('choices').append(b)})
}
function imgBox(b){return b.querySelector('img')?.getBoundingClientRect()}
let visible=24; $('more').onclick=()=>{visible+=24;feed()};
function feed(){
 const matches=matchesQuery();
 $('more').hidden=matches.length<=visible;
 $('posts').replaceChildren();
 for(const p of matches.slice(0,visible)){
 const b=document.createElement('a');b.className='line';b.href=url(2,p);b.innerHTML='<small></small><span class="mini"></span><b></b><small></small><span>↗</span>';
 b.children[0].textContent=dateOf(p);b.children[2].textContent=p.name;b.children[3].textContent=p.label;
 const box=b.children[1];
 if(media(p)){const img=new Image();img.loading='lazy';img.src=media(p)[0];img.alt='';box.append(img)}
 else box.textContent=p.lead?.kind==='html'?'◈':p.lead?.kind==='video'?'▶':p.lead?.kind==='model'?'◇':p.lead?.kind==='knot'?'∮':p.lead?.kind==='steering'?'Δ':p.lead?.kind==='lorenz'?'∞':p.lead?.kind==='pendulum'?'◷':p.lead?.kind.startsWith('graph:')?'ƒ':art(p)==='wave'?'∿':'“ ”';
 b.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();go(2,p,imgBox(b))};$('posts').append(b)
 }
}
function credit(el,id,n){
 el.replaceChildren('Fig. '+num(n)+'  /  ');
 if(id==='wave'){el.append('Live model');return}
 if(!pics[id][2]){el.append(pics[id][1]||'Lead image');return}
 const a=document.createElement('a');a.textContent=pics[id][1]+' ↗';a.href=pics[id][2];a.target='_blank';a.rel='noopener';el.append(a)
}
let clearFigures;
function article(p){
 const id=art(p),blank=id==='none',live=id==='wave';
 $('paper').classList.toggle('textonly',blank);$('plate').hidden=blank;
 $('controls').hidden=!live;$('zoom').hidden=live||!!p.lead;
 $('headline').textContent=p.name;$('topic').textContent=p.label+'   /   '+num(posts.length-posts.indexOf(p));
 $('published').textContent=dateOf(p);$('dek').textContent=p.dek;$('dek').hidden=!p.dek;$('copy').hidden=!p.html&&!p.note;

 $('kind').textContent=live||(p.lead&&p.lead.kind!=='video')?'Interactive':p.minutes+' min read';
 $('aside').textContent=p.note;$('aside').parentElement.hidden=!p.note;
 $('prose').innerHTML=p.html;
 if(p.figures?.length)clearFigures=mountInline($('prose'),p.figures,base,reduce);
 $('projectLinks')?.remove();
 if(p.repo||p.demo){
  const links=document.createElement('div');links.id='projectLinks';
  for(const [text,href] of [['Source code',p.repo],['Live project',p.demo]])if(href){const a=document.createElement('a');a.textContent=text;a.href=href;links.append(a)}
  $('lead').append(links)
 }
 $('prose').querySelectorAll('img').forEach(im=>{im.loading='lazy';im.tabIndex=0;
 im.onclick=()=>showImage(im.src,im.alt);
 im.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(!e.repeat)im.click()}}});
 $('next').hidden=posts.length<2;
 if(window.renderMathInElement)window.renderMathInElement($('prose'),{throwOnError:false});
 if(!blank&&!p.lead)credit($('credit'),id,1);
 $('plate').classList.remove('tall');
 const img=shown.querySelector('img');
 if(img){const measured=()=>{if(current===p)$('plate').classList.toggle('tall',img.naturalHeight>img.naturalWidth)};if(img.complete)measured();else img.addEventListener('load',measured,{once:true})}
 readingTools(p);
}
function draw(d,p,initial=false,scroll=0,origin=null){
 const was=depth,before=origin||frame.getBoundingClientRect(),same=!!origin||art(current)===art(p),fromHere=before.bottom>0&&before.top<innerHeight&&before.height>0;
 if(flight)flight.cancel();flight=null;
 clearFigures?.();clearFigures=null;
 depth=d;ignoreHover=performance.now()+620;
 $('front').hidden=d===2;$('paper').hidden=d!==2;$('menu').hidden=!!d;$('inside').hidden=d!==1;
 $('back').hidden=!d;$('back').textContent=d===2?'← '+p.label:'← Index';$('all').hidden=!!d;
 $('root').classList.toggle('collection',d===1);
 if(d===1)list(p.g);
 const target=d===2?$('slot2'):$('slot');
 if(frame.parentNode!==target)target.append(frame);
 select(p,true);if(d===2)article(p);setIdentity();
 window.scrollTo(0,scroll);
 if(initial){progress();if(!history.state?.y)openSection();return}
 const after=frame.getBoundingClientRect();
 const move=fromHere&&same&&after.width&&after.height&&after.top<innerHeight&&(d===2||was===2);
 if(move){
 const scale=Math.min(before.width/after.width,before.height/after.height),x=before.left+before.width/2-after.left-after.width/2,y=before.top+before.height/2-after.top-after.height/2;
 flight=animate(frame,[{transform:'translate('+x+'px,'+y+'px) scale('+scale+')'},{transform:'translate('+x*.47+'px,'+(y*.49-20)+'px) scale('+(scale*.52+.52)+')',offset:.5},{transform:'none'}],840);
 const img=shown.querySelector('img');
 if(img&&d===2)animate(img,[{filter:'grayscale(1) contrast(1.13) brightness(.78)'},{filter:'grayscale(1) contrast(1.08)',offset:.42},{filter:'none'}],980);
 }else if(!same||!fromHere){animate(frame,[{clipPath:'inset(0 0 100% 0)'},{clipPath:'inset(0)'}],630)}
 if(d===2){
 animate($('headline'),[{clipPath:'inset(0 0 100% 0)',transform:'translateY(25px)'},{clipPath:'inset(0 0 -12% 0)',transform:'none'}],650,50);
 enter($('issue'),85);enter($('lead'),move?420:190,16);enter($('plate').querySelector('figcaption'),470);enter($('copy'),240);
 $('headline').focus({preventScroll:true})
 }else{
 enter($('left'),was===2?260:0,-20);enter($('feature'),170);
 if(d===1)[...$('choices').children].forEach((b,k)=>enter(b,110+k*70));
 if(d===1||scroll===0){const t=d===1?document.querySelector('.choice[aria-current="true"]'):$('rows').children[p.g];if(t)t.focus({preventScroll:true})}else{const b=$('posts').children[matchesQuery().indexOf(p)];if(b)b.focus({preventScroll:true})}
 }
}
function url(d,p){return base+(d===2?'posts/'+p.slug+'/':d===1?'collections/'+p.label.toLowerCase()+'/':'')+(example?'?examples=1':'')}
function go(d,p,origin=null){if(!p)return;
 try{history.replaceState({key:origin?p.slug:current.slug,d:depth,y:scrollY},'',location.href);history.pushState({key:p.slug,d,y:0},'',url(d,p))}catch{}
 draw(d,p,false,0,origin)
}
function route(initial=false){
 const path=location.pathname.slice(base.length).split('/'),item=path[0]==='posts'&&slug(path[1]),g=labels.findIndex(l=>l.toLowerCase()===path[1]);
 const s=history.state;
 if(s&&slug(s.key))draw(s.d,slug(s.key),initial,s.y);
 else if(item)draw(2,item,initial);
 else if(g>=0&&byGroup(g).length)draw(1,byGroup(g)[0],initial);
 else draw(0,posts[0],initial);
}
history.scrollRestoration='manual';window.onpopstate=()=>route();
function back(){go(depth===2?1:0,current)}
$('home').onclick=()=>go(0,posts[0]);$('back').onclick=back;
$('all').onclick=()=>$('feed').scrollIntoView({behavior:reduce.matches?'auto':'smooth'});
$('top').onclick=()=>window.scrollTo({top:0,behavior:reduce.matches?'auto':'smooth'});
$('title').onclick=$('open').onclick=()=>go(2,current);
function showImage(src,alt,portrait=false){
 const viewer=$('large'),image=$('detail');
 viewer.classList.toggle('portrait',portrait);
 $('imageLabel').textContent=portrait?'Profile photo':'Original image';
 image.classList.remove('zoomed');
 image.src=src;image.alt=alt;
 viewer.showModal();
}
function enlarge(id){if(pics[id])showImage(pics[id][0],pics[id][3])}
$('profilePhoto').onclick=()=>{
 $('profilePhoto').focus({preventScroll:true});
 showImage(originalPhoto||avatar,'Profile photo of '+author,true)
};
$('hit').onclick=()=>depth===2?enlarge(art(current)):go(2,current);
$('zoom').onclick=()=>enlarge(art(current));
$('dismiss').onclick=()=>$('large').close();
$('detail').onclick=()=>$('large').classList.contains('portrait')?$('large').close():$('detail').classList.toggle('zoomed');
$('large').onclick=e=>{if(e.target===$('large')&&$('large').classList.contains('portrait'))$('large').close()};
$('large').onclose=()=>$('detail').classList.remove('zoomed');
$('about').onclick=$('author').onclick=()=>$('dialog').showModal();
document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]')||e.target.matches('input,textarea,select'))return;
 if(depth<2&&e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();$('search').focus();return}
 if(e.key==='Escape'&&depth)back();
 if(depth<2&&scrollY<100&&['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const rows=depth?byGroup(group):labels.map((v,i)=>byGroup(i)[0]).filter(Boolean),n=depth?rows.indexOf(current):rows.findIndex(p=>p.g===group),k=(n+rows.length+(e.key==='ArrowDown'?1:-1))%rows.length;select(rows[k]);$(depth?'choices':'rows').children[depth?k:rows[k].g].focus()}
});
function startReader(){index();feed();if(preview&&slug(initial))draw(2,slug(initial),true);else route(true)}
if(!preview)document.getElementById('fallback')?.remove();
