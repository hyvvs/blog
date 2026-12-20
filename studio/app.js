
const $=id=>document.getElementById(id), labels=['Projects','Writing','Studies','Lab'];
const today=()=>new Date().toISOString().slice(0,10);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const slugify=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,85).replace(/-+$/,'');
let data={author:'',bio:'',entries:[]},post,toastTimer,uploadKind,dirty=false;
const list=()=>data.entries;
const esc=s=>s.replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4100)}
function download(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),20000)
}
function modal(title,text,actions){
 $('heading').textContent=title;$('msg').innerHTML=text;$('buttons').replaceChildren();
 for(const [label,action] of actions){
 const b=document.createElement('button');b.textContent=label;b.className=$('buttons').children.length?'border':'light';b.onclick=()=>{if(action()!==false)$('modal').close()};$('buttons').append(b)
 }
 if(!$('modal').open)$('modal').showModal()
}
$('close').onclick=()=>$('modal').close();

let revision,local=false,saving=false,uploading=false;
const headers={'X-After-Hours':'studio','Content-Type':'application/json'};
async function api(url,body){
 let r;
 try{r=await fetch(url,{redirect:'error',cache:'no-store',...(body?{method:'POST',headers,body:JSON.stringify(body)}:{})})}
 catch{throw Error('Check your connection or sign in to Studio in another tab. Keep this tab open and retry.')}
 if(r.status===401||r.status===403)throw Error('Sign in to Studio in another tab and retry here.');
 if(!r.ok)throw Error((await r.text()).slice(0,200));
 return r;
}
async function mutate(action){
 const r=await (await api('/api/library',{...action,revision})).json();
 revision=r.revision;
 if(r.delivery){
  updateCloud(r.delivery);
  if(r.delivery.error)modal('Saved in Studio','<p>Your work is safe here. The public website may be out of date.</p><p class="warn">'+esc(r.delivery.error)+'</p>',[['Retry sync',()=>githubAction('retry')],['Later',()=>{}]]);
 }
 return r.delivery;
}
const recovery=privateRecovery();
function save(){dirty=true;recovery.schedule();$('state').textContent='Unsaved changes'}
window.onbeforeunload=e=>{if(dirty&&!recovery.ready()){recovery.flush();e.preventDefault();e.returnValue=''}};
function canLeave(){return !saving&&!uploading&&(!dirty||recovery.ready()||confirm('The latest edits are still unsaved. Leave anyway?'))}
async function boot(selected){
 const r=await (await api('/api/library')).json();
 revision=r.revision;local=r.local;$('git').hidden=!local;
 data={...r,entries:r.entries.map(p=>({...p,original:p.slug}))};
 dirty=false;
 updateCloud(r.github);
 $('seriesNames').replaceChildren(...Array.from(new Set(data.entries.map(p=>p.series).filter(Boolean)),v=>new Option(v,v)));
 recovery.refresh();
 if(data.entries.length)load(data.entries.find(p=>p.slug===selected)||data.entries[0]);
 else load(entry());
}
function entry(){
 return {key:uid(),name:'',g:1,slug:'',body:'',date:today(),note:'',dek:'',alt:'',credit:'',source:'',image:'',attachments:{},draft:true,repo:'',demo:''}
}
function rows(){
 const frag=document.createDocumentFragment();
 for(const p of list()){
  const b=document.createElement('button');b.className='item'+(p.key===post.key?' on':'');
  b.innerHTML='<small></small><strong></strong>';
  b.children[0].textContent=(p.sample?'EXAMPLE':p.draft?'DRAFT':p.date>today()?'FUTURE':'LIVE')+'  /  '+labels[p.g];
  b.children[1].textContent=p.name.trim()||'Untitled';b.onclick=()=>{if(canLeave())load(p)};frag.append(b)
 }
 $('items').replaceChildren(frag)
}
// The original textarea remains a plain Markdown fallback if the optional
// editor bundle cannot load, and a synchronized source for toolbar actions.
let writer;
try{
 writer=createWriter($('writing'),$('bodyField'),$('markup'),body=>{post.body=body;change()})
}catch{
 $('bodyField').hidden=false;$('writing').hidden=$('markup').hidden=true;
 toast('Media view unavailable. You can still write in Markdown.')
}
function resize(){
 for(const id of writer?['titleField']:['titleField','bodyField']){
  const el=$(id);el.style.height='auto';el.style.height=el.scrollHeight+3+'px'
 }
 writer?.measure()
}
function thumb(){
 const el=$('attach');el.replaceChildren();
 if(post.image){const im=new Image();im.src=photo(post.image);im.alt='Lead image';el.append(im)}
 else if(post.asset&&!/\.glb$/i.test(post.asset)){
  const v=document.createElement('video');v.src=photo(post.asset);v.preload='metadata';v.muted=true;v.playsInline=true;el.append(v)
 }else el.textContent=post.asset?'3D model':post.experiment?experimentName(post.experiment):post.steering?'Neuron steering':post.knot?'Torus knot':post.wave?'Standing waves':'+ Lead image';
 $('remove').hidden=!post.image&&!post.asset&&!post.wave&&!post.knot&&!post.steering&&!post.experiment
}
const fields={series:'series',part:'part',repo:'repo',demo:'demo',name:'titleField',date:'date',body:'bodyField',dek:'intro',credit:'credit',slug:'slug',alt:'alt',note:'note'};
function write(){
 $('viewer').hidden=true;$('workspace').hidden=false;$('write').classList.add('on');$('view').classList.remove('on');stopPreview();resize()
}
function load(p){
 if(!p)return;recovery.leave();dirty=false;$('state').textContent=p.original?'Saved':'New draft';
 post=structuredClone(p);data.selected=p.key;write();$('rail').classList.remove('open');
 $('label').textContent=p.sample?'Example · edit to create a draft':'Your post';
 for(const [key,id] of Object.entries(fields))$(id).value=p[key]||'';$('slug').disabled=!!p.original;
 $('group').selectedIndex=p.g;$('status').selectedIndex=p.draft?0:1;$('status').disabled=!!p.sample;
 $('extras').open=false;$('erase').hidden=!p.original;$('md').hidden=!!p.sample;
 writer?.reset();$('editor').scrollTop=0;window.scrollTo(0,0);rows();resize();thumb();saveLabel()
}
function create(){if(!canLeave())return;const p=entry();load(p);$('titleField').focus()}

const photo=name=>name.startsWith('images/')?'/'+name:name;
function autoSlug(p){
 const base=slugify(p.name)||'note-'+p.key;
 let slug=base,n=1;while(list().some(x=>x.key!==p.key&&x.slug===slug))slug=base+'-'+(++n);
 return slug
}
function change(){rows();resize();save();saveLabel()}
for(const [k,id] of Object.entries(fields)){
 $(id).oninput=()=>{const v=$(id).value;post[k]=v;$(id).value=v;change()}
}
$('slug').onchange=()=>{if(post.sample)return;post.slug=slugify(post.slug)||autoSlug(post);$('slug').value=post.slug;change()};
$('group').onchange=()=>{post.g=$('group').selectedIndex;change()};
$('status').onchange=()=>{post.draft=$('status').selectedIndex===0;if(!post.slug&&!post.draft&&post.name.trim()){post.slug=autoSlug(post);$('slug').value=post.slug}change()};
function selection(){
 const el=$('bodyField');
 return writer?writer.select():{start:el.selectionStart,end:el.selectionEnd}
}
function replaceBody(start,end,str){
 if(writer)return writer.replace(start,end,str);
 const el=$('bodyField');el.setRangeText(str,start,end,'end');post.body=el.value;change();el.focus()
}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{
 const {start,end}=selection(),t=$('bodyField').value.slice(start,end),fence=String.fromCharCode(96).repeat(3);
 replaceBody(start,end,{h:'\n\n## '+(t||'Heading')+'\n\n',b:'**'+(t||'bold')+'**',code:'\n\n'+fence+'js\n'+(t||'// code')+'\n'+fence+'\n\n',table:'\n\n| Method | Result |\n| --- | ---: |\n| A | 1 |\n| B | 2 |\n\n'}[b.dataset.kind])
};

// Remember the position before the native picker takes focus. Insert a block
// after any surrounding figure or link, never over a selection or in its URL.
function insertionPoint(){
 const el=$('bodyField');
 return {target:post,body:el.value,end:selection().end}
}
function insertFigure(point,path){
 if(point.target!==post)return;
 const el=$('bodyField'),body=el.value;
 let at=body===point.body?point.end:selection().end;
 if(writer)at=writer.afterFigure(at);
 const links=/!?\[(?:\\.|[^\]\\\n])*\](?:\((?:\\.|[^()\\\n]|\([^()\n]*\))*\)|\[[^\]\n]*\])(?:\{width=\d+%\})?/g;
 for(const match of body.matchAll(links)){
  const end=match.index+match[0].length;
  if(at>match.index&&at<end){at=end;break}
 }
 const src=path.startsWith('simulation:')?path:/\.(?:mp4|webm|glb)$/i.test(path)?'media:'+path:path;
 const label=src.startsWith('simulation:')&&experimentName(src.slice(11))||'';
 const description=label||(src==='simulation:wave'?'Standing waves':src==='simulation:knot'?'Torus knot':src==='simulation:steering'?'Neuron steering':
  /\.glb$/i.test(path)?'3D model':/\.(?:mp4|webm)$/i.test(path)?'Animation':'Describe the image');
 const before=body.slice(0,at),after=body.slice(at);
 const left=before&&!before.endsWith('\n\n')?(before.endsWith('\n')?'\n':'\n\n'):'';
 const right=after.startsWith('\n\n')?'':after.startsWith('\n')?'\n':'\n\n';
 const block=left+'!['+description+']('+src+')'+right;
 replaceBody(at,at,block)
}
function offerRepair(){
 // Only recognize the old picker's exact placeholder nested in another
 // uploaded-image description. Never edit a stored article without review.
 const split=/^!\[([^\]\n]+?)\n[ \t]*\n(!\[Describe the image\]\(images\/[\w.-]+\))\n[ \t]*\n([^\]\n]+)\]\((images\/[\w.-]+)\)[ \t]*$/gm;
 const fixed=post.body.replace(split,(_,start,inner,end,path)=>'!['+start.trimEnd()+' '+end.trimStart()+']('+path+')\n\n'+inner);
 if(fixed===post.body)return false;
 modal('Split image description','<p>An image was inserted inside another image’s description. Rejoin the description and place the new image directly below it? You can review the change in Write before saving.</p>',[
  ['Repair and preview',()=>{replaceBody(0,post.body.length,fixed);preview(false)}],
  ['Preview as written',()=>preview(false)]
 ]);
 return true
}

function setLead({image='',asset='',wave=false,knot=false,steering=false,experiment=''}={}){
 Object.assign(post,{image,asset,wave,knot,steering,experiment,alt:'',credit:'',source:''});
 $('alt').value=$('credit').value='';
 if($('source'))$('source').value='';
 thumb();change()
}
$('remove').onclick=()=>setLead();
function chooseGraph(point){
 modal('Function graph','<label><span class="cap">y =</span><input id="formula" maxlength="120" spellcheck="false"></label><p class="hint">Use x, a, pi, e, + − * / ^ and parentheses. Try sin(a*x), a*x^2 or exp(-x^2). The slider varies a from −5 to 5.</p><p id="graphError" role="alert"></p>',[
  ['Insert graph',()=>{
   try{
    const key=curveKey($('formula').value);
    if(point)insertFigure(point,'simulation:'+key);else setLead({experiment:key})
   }catch(e){$('graphError').textContent=e.message;return false}
  }],['Back',()=>{chooseLead(true,point);return false}]
 ]);
 $('formula').value=!point&&post.experiment?.startsWith('graph:')?decodeURIComponent(post.experiment.slice(6)):'sin(a*x)';
 $('formula').select()
}
function chooseLead(simulation=false,point=null){
 const rows=simulation?[
  ['wave','Standing waves','Drag · rotate · change mode'],
  ['knot','Torus knot','Drag · zoom · change knot'],
  ['steering','Neuron steering','Rotate · step through layers · steer'],
  ['graph','Function graph','Plot y = f(x, a) · explore values'],
  ['pendulum','Pendulum','Compare gravity on three worlds'],
  ['lorenz','Lorenz attractor','Rotate · vary ρ']
 ]:[
  ['lead','Image','JPG · PNG · WebP · AVIF'],
  ['animation','Animation','GIF · WebP · MP4 · WebM'],
  ['model','3D model','GLB'],
  ['simulation','Interactive','Simulations · function graphs']
 ];
 const help=simulation?(point?'Choose a simulation to use in your article.':'Choose a built-in simulation. Open Preview to interact with it.'):'Up to 15 MB per file. Videos loop silently. Use a self-contained GLB with embedded textures.';
 modal(simulation?'Interactive simulation':point?'Inline media':'Lead image',rows.map(([key,title,detail])=>'<button class="leadChoice" data-lead="'+key+'"><span>'+title+'</span><small>'+detail+'</small></button>').join('')+'<p class="leadHint">'+help+'</p>',simulation?[[point?'← Inline options':'← Lead options',()=>{chooseLead(false,point);return false}]]:[]);
 for(const b of $('msg').querySelectorAll('[data-lead]'))b.onclick=()=>{
  const key=b.dataset.lead;
  if(key==='simulation'){chooseLead(true,point);return}
  if(key==='graph'){chooseGraph(point);return}
  $('modal').close();
  if(simulation&&experimentOf(key)&&!point){setLead({experiment:key});return}
  if(simulation){if(point)insertFigure(point,'simulation:'+key);else setLead({[key]:true})}
  else file(key,point)
 };
 $('msg').querySelector('button').focus()
}
const accepts={lead:'image/png,image/jpeg,image/webp,image/avif',animation:'image/gif,image/webp,video/mp4,video/webm,.mp4,.webm',model:'.glb,model/gltf-binary'};
function file(kind,point){
 if(saving||uploading)return;
 uploadKind={kind,point};$('file').accept=accepts[kind];$('file').value='';$('file').click()
}
function fileType(name){
 const ext=name.split('.').pop().toLowerCase();
 return ({mp4:'video/mp4',webm:'video/webm',glb:'model/gltf-binary',jpg:'image/jpeg',jpeg:'image/jpeg'})[ext]||'image/'+ext
}
$('attach').onclick=()=>chooseLead();
$('inside').onclick=()=>chooseLead(false,insertionPoint());
function modelTools(){
 if(window.AfterHours3D)return Promise.resolve(window.AfterHours3D);
 return new Promise((ok,no)=>{
  const tag=document.createElement('script');tag.src='/assets/model.js';
  tag.onload=()=>ok(window.AfterHours3D);tag.onerror=()=>no(Error('Could not load the 3D viewer. Sign in and retry.'));
  document.head.append(tag)
 })
}
async function checkMovie(file){
 const url=URL.createObjectURL(file),v=document.createElement('video');
 v.muted=true;v.playsInline=true;v.preload='metadata';
 try{
  await new Promise((resolve,reject)=>{
   const fail=()=>reject(Error('Choose a playable MP4 or WebM video.'));
   const timer=setTimeout(fail,15000);
   v.onloadedmetadata=()=>{clearTimeout(timer);if(v.videoWidth)resolve();else fail()};
   v.onerror=()=>{clearTimeout(timer);fail()};v.src=url
  })
 }finally{v.removeAttribute('src');URL.revokeObjectURL(url)}
}
$('file').onchange=async()=>{
 const input=$('file').files[0],target=post,{kind,point}=uploadKind||{};if(!input||uploading||saving)return;
 const type=/\.(mp4|webm|glb)$/i.test(input.name)?fileType(input.name):input.type||fileType(input.name);
 if(!accepts[kind].split(',').includes(type)){toast('Choose a file matching this lead format.');return}
 if(input.size>15000000||!input.size){toast('Choose a non-empty file up to 15 MB.');return}
 uploading=true;
 $('export').disabled=$('attach').disabled=$('inside').disabled=$('remove').disabled=true;
 $('export').textContent='Uploading…';
 try{
  if(kind==='model')await (await modelTools()).check(await input.arrayBuffer());
  if(type.startsWith('video/'))await checkMovie(input);
  const path=await uploadMedia(input,type);if(target!==post)return;
  if(point)insertFigure(point,path);
  else setLead(type.startsWith('image/')?{image:path}:{asset:path})
 }catch(e){trouble(e)}
 finally{
  uploading=false;
  $('export').disabled=$('attach').disabled=$('inside').disabled=$('remove').disabled=false;
  saveLabel()
 }
};
function prepared(){
 const out={...post,slug:post.slug||autoSlug(post),name:post.name.trim(),body:post.body.trim()};
 if(!out.name||!out.date||!out.body)throw Error('Enter a title, a date and some writing.');
 return out;
}
function trouble(e){toast(e.message||'Unable to save. Keep this tab open and download a backup.')}
async function publish(){
 if(saving||uploading)return;
 try{
  const p=prepared();saving=true;
  $('state').textContent='Saving…';$('editor').inert=true;
  const sent=await mutate({kind:'save',post:p,original:p.original});recovery.finish();dirty=false;
  try{await boot(p.slug)}catch{
   $('state').textContent='Saved';toast('Saved in Studio. Reload to check GitHub status.');return
  }
  if(sent?.error)return;
  if(sent?.enabled&&sent.changed){toast('Pushed to GitHub. Follow the Pages build in GitHub status.');return}
  toast(p.draft?'Saved as draft':p.date>today()?'Saved for '+p.date+' UTC. Sync on that date for GitHub.':local?'Markdown saved in content/posts.':sent?.enabled?'GitHub is up to date.':'Saved in Studio. Automatic publishing is off.');
 }catch(e){$('state').textContent='Not saved';trouble(e)}
 finally{saving=false;$('editor').inert=false}
}
$('export').onclick=publish;
let previewSession;
function stopPreview(){
 previewSession?.abort();previewSession=null;
 $('preview').removeAttribute('srcdoc');$('view').disabled=false
}
async function preview(repair=true){
 if(uploading){toast('Wait for the upload to finish.');return}
 if(repair&&offerRepair())return;
 stopPreview();
 const session=previewSession=new AbortController(),{signal}=session;
 $('view').disabled=true;
 try{
  const p=prepared();const r=await api('/api/preview',{...p,author:data.author,avatar:data.avatar,portrait:data.portrait,bio:data.bio,links:data.links});
  const html=await r.text(),id=r.headers.get('X-Preview-ID'),frame=$('preview');
  if(signal.aborted)return;
  if(!id)throw Error('Refresh Studio after saving your draft, then try Preview again.');
  const timer=setTimeout(()=>{if(!signal.aborted){write();toast('Preview did not start. Save your draft and reload Studio.')}},15000);
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
  async function connect(event){
   if(event.source!==frame.contentWindow||event.origin!=='null'||event.data?.previewID!==id||event.ports.length!==1)return;
   window.removeEventListener('message',connect);clearTimeout(timer);
   const port=event.ports[0],files=new Map(),pending=[...new Set(event.data.paths)];
   const media=/^\/(?:images\/[\w.-]+\.(?:avif|gif|png|jpe?g|webp|mp4|webm|glb)|samples\/[a-z0-9-]+\.jpg)$/i;
   let missing=0;
   async function fetchNext(){
    while(pending.length&&!signal.aborted){
     const path=pending.pop();
     if(!media.test(path)){missing++;continue}
     try{
      const response=await fetch(path,{signal,redirect:'error',cache:'no-store'});
      const type=response.headers.get('content-type')||'';
      if(!response.ok||!/^(image\/|video\/|model\/gltf-binary)/i.test(type))throw Error();
      files.set(path,await response.blob())
     }catch{missing++}
    }
   }
   await Promise.all(Array.from({length:Math.min(4,pending.length)},fetchNext));
   if(!signal.aborted){
    port.postMessage(files);
    if(missing)toast('Some media could not load. Check the file references and your sign-in.')
   }
   port.close()
  }
  window.addEventListener('message',connect,{signal});
  frame.srcdoc=html;
  $('viewer').hidden=false;$('workspace').hidden=true;$('write').classList.remove('on');$('view').classList.add('on');
 }catch(e){if(!signal.aborted)trouble(e)}
 finally{if(!signal.aborted)$('view').disabled=false}
}
$('view').onclick=()=>preview();$('write').onclick=write;
$('phone').onclick=()=>{$('phone').textContent=$('preview').classList.toggle('phone')?'Full width':'Phone width'};
$('showRail').onclick=()=>{write();$('rail').classList.toggle('open')};$('add').onclick=create;
async function uploadMedia(body,mime){
 if(mime.startsWith('image/')){
  if((body.size??body.byteLength)>15000000)throw Error('Choose a file up to 15 MB.');
  body=cleanImage(mime,body instanceof Blob?await body.arrayBuffer():body)
 }
 const r=await fetch('/api/upload',{method:'POST',redirect:'error',headers:{...headers,'Content-Type':mime},body});
 if(!r.ok)throw Error(r.status===400?(await r.text()).slice(0,180):'Upload failed. Check your connection and sign-in.');
 return (await r.json()).path
}
$('profile').onclick=()=>{
 if(saving||uploading)return;
 let avatar=data.avatar||'',framing=data.portrait||null,sourceFile=null;
 let pending=null,thumbnail='',processing=false;
 modal('Author profile',
  '<div class="portraitRow"><span id="portrait" aria-hidden="true"></span><div class="portraitActions"><button id="choosePhoto" class="border"></button><button id="adjustPhoto" class="textbtn">Adjust</button><button id="clearPhoto" class="textbtn">Remove</button></div></div>'+
  '<p id="photoNotice" hidden>Saving publishes the full photo. Studio removes location and camera tags. Check for private details outside the circle.</p>'+
  '<input type="file" id="photoFile" accept="image/png,image/jpeg,image/gif,image/avif,image/webp" hidden>'+
  '<label><span class="cap">Name or alias</span><input id="author" maxlength="60" value="'+esc(data.author)+'"></label>'+
  '<label><span class="cap">Bio</span><textarea rows="4" id="bio" maxlength="360">'+esc(data.bio)+'</textarea></label>'+
  '<label><span class="cap">Profile links · one HTTPS URL per line</span><textarea rows="3" id="links" placeholder="https://github.com/hyvvs">'+esc((data.links||[]).join('\n'))+'</textarea></label>'+
  '<p>'+(local?'Saved to this checkout.':data.github?.enabled?'Saving publishes this profile and photo to GitHub and Pages.':'This profile and photo will be public when publishing is enabled.')+'</p>'+
  '<p id="photoError" role="alert" class="warn"></p>',[['Save profile',()=>{saveProfile();return false}]]);
 const dialog=$('modal'),picker=$('photoFile'),portrait=$('portrait'),name=$('author'),button=$('buttons').firstElementChild;
 const message=$('photoError'),choose=$('choosePhoto'),adjust=$('adjustPhoto'),remove=$('clearPhoto');
 function release(){if(thumbnail)URL.revokeObjectURL(thumbnail);thumbnail=''}
 dialog.addEventListener('close',release,{once:true});
 function draw(){
  const url=thumbnail||(avatar&&photo(avatar));
  choose.textContent=url?'Change photo':'Upload photo';remove.hidden=adjust.hidden=!url;
  $('photoNotice').hidden=!sourceFile;
  if(url){const img=new Image();img.alt='';img.src=url;portrait.replaceChildren(img)}
  else portrait.textContent=name.value.trim().split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()||'–'
 }
 function busy(on){
  processing=on;button.disabled=choose.disabled=adjust.disabled=remove.disabled=on;
 }
 name.oninput=()=>{if(!avatar&&!thumbnail)draw()};
 choose.onclick=()=>{picker.value='';picker.click()};
 remove.onclick=()=>{release();pending=null;sourceFile=null;framing=null;avatar='';message.textContent='';draw()};
 picker.onchange=()=>{if(picker.files[0])adjustPhoto(picker.files[0])};
 adjust.onclick=()=>adjustPhoto();
 async function adjustPhoto(file){
  message.textContent='';busy(true);
  try{
   const original=file?'':(framing?.original||avatar);
   const source=file||sourceFile||await (await api(photo(original))).blob();
   const result=await framePortrait(source,file?null:framing,portrait);
   if(!result||!dialog.open||!portrait.isConnected)return;
   release();
   if(file)sourceFile=file;
   framing={original,...result.frame};
   pending=result.thumbnail;thumbnail=URL.createObjectURL(pending);draw()
  }catch(e){message.textContent=e.message}
  finally{busy(false)}
 }
 async function saveProfile(){
  if(processing||saving)return;
  const author=name.value.trim(),bio=$('bio').value.trim(),links=$('links').value.split('\n').map(s=>s.trim()).filter(Boolean);
  if(!author){message.textContent='Add a name or alias.';return}
  if(links.length>6||links.some(s=>{try{const u=new URL(s);return u.protocol!=='https:'||u.username||u.password||u.href.length>1000}catch{return true}})){
   message.textContent='Use up to six HTTPS links, one per line.';return
  }
  message.textContent='';busy(true);saving=true;button.textContent='Saving…';
  const keepOpen=e=>e.preventDefault();
  dialog.addEventListener('cancel',keepOpen);$('close').disabled=true;$('msg').inert=true;
  try{
   if(sourceFile){
    framing.original=await uploadMedia(sourceFile,sourceFile.type);sourceFile=null
   }
   if(pending){avatar=await uploadMedia(pending,pending.type);pending=null}
   const profile={author,avatar,portrait:framing,bio,links};
   const delivery=await mutate({kind:'profile',...profile});
   Object.assign(data,profile);
   $('rail').classList.remove('open');
   if(!delivery?.error){
    dialog.close();
    toast(delivery?.changed?'Profile pushed to GitHub. Check Pages in GitHub status.':'Profile saved.')
   }
  }catch(e){message.textContent=e.message}
  finally{
   dialog.removeEventListener('cancel',keepOpen);$('close').disabled=false;$('msg').inert=false;
   saving=false;busy(false);button.textContent='Save profile'
  }
 }
 draw()
};
$('erase').onclick=()=>modal('Delete this post?','<p>'+esc(post.name)+'</p><p>This removes the saved entry as well as any unsaved changes.</p>',[['Cancel',()=>{}],['Delete',()=>mutate({kind:'remove',slug:post.original}).then(()=>{recovery.finish();return boot()}).catch(trouble)]]);
function markdown(p){
 const m={title:p.name,series:p.series,part:p.part,date:p.date,slug:p.slug||autoSlug(p),collection:labels[p.g],draft:p.draft,summary:p.dek,note:p.note,image:p.image,lead:p.asset,credit:p.credit,alt:p.alt,source:p.source,repo:p.repo,demo:p.demo,interactive:p.wave?'wave':p.knot?'knot':p.steering?'steering':p.experiment||''};
 return '---\n'+Object.entries(m).filter(([k,v])=>v!==''&&v!=null).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+p.body+'\n'
}
$('md').onclick=()=>download((post.slug||autoSlug(post))+'.md',markdown(post),'text/markdown');
async function backup(includeDrafts){
 const files={},utf=fflate.strToU8;
 files['content/profile.json']=utf(JSON.stringify({author:data.author,bio:data.bio,links:data.links,avatar:data.avatar||undefined,portrait:data.portrait},null,2));
 for(const name of new Set([data.avatar,data.portrait?.original].filter(Boolean))){
  files['content/'+name]=new Uint8Array(await (await api('/'+name)).arrayBuffer())
 }
 const rows=data.entries.filter(p=>includeDrafts||(!p.draft&&p.date<=today()));
 for(const p of rows){
  files[(p.draft?'.private/drafts/':'content/posts/')+p.slug+'.md']=utf(markdown(p));
  for(const name of p.media||[]){
   const key=(p.draft?'.private/':'content/')+name;
   if(!files[key]){const r=await api('/'+name);files[key]=new Uint8Array(await r.arrayBuffer())}
  }
 }
 if(includeDrafts&&!local)await archiveMedia(files);
 download((includeDrafts?'private-backup-':'published-')+today()+'.zip',fflate.zipSync(files,{level:1}),'application/zip')
}
function parse(raw){
 const lines=raw.replace(/\r/g,'').split('\n'),m={};
 if(lines.shift()!=='---')throw Error('Expected Markdown with a header.');
 while(lines.length&&lines[0]!=='---'){
   const l=lines.shift(),i=l.indexOf(':');if(i<1)continue;
   const v=l.slice(i+1).trim();m[l.slice(0,i)]=v.startsWith('"')?JSON.parse(v):v;
 }
 lines.shift();const g=labels.indexOf(m.collection);
 return {...entry(),series:m.series||'',part:m.part||'',experiment:experimentOf(m.interactive),name:m.title||'',g:g<0?1:g,date:m.date||today(),slug:slugify(m.slug||m.title||''),body:lines.join('\n').trim(),image:m.image||'',asset:m.lead||'',knot:m.interactive==='knot',steering:m.interactive==='steering',note:m.note||'',alt:m.alt||'',credit:m.credit||'',source:m.source||'',repo:m.repo||'',demo:m.demo||'',dek:m.summary||'',wave:m.interactive==='wave',draft:true}
}
async function oldImage(value){
 if(!value)return '';
 if(!/^data:image\/(png|jpeg|gif|webp|avif);base64,/i.test(value))throw Error('Use an After Hours backup with embedded images.');
 const file=await (await fetch(value)).blob();
 return uploadMedia(file,file.type)
}
$('restore').accept='.md,.zip,.json';
$('restore').onchange=async()=>{
 const file=$('restore').files[0];if(!file)return;
 try{
  if(file.name.endsWith('.json')){
   const old=JSON.parse(await file.text());
   if(old.version!==1||!Array.isArray(old.entries))throw Error('Expected an After Hours editor backup.');
   modal('Import earlier editor backup','<p>Import '+old.entries.length+' saved posts as drafts. Existing posts and profile will stay unchanged.</p>',[['Import drafts',()=>{
    (async()=>{
     for(const item of old.entries){
      if(item.sample)continue;
      const p={...entry(),name:item.name||'Untitled',g:item.g,date:item.date||today(),body:item.body||item.dek||'Draft',alt:item.alt||'',credit:item.credit||'',note:item.note||'',dek:item.dek||'',image:await oldImage(item.image)};
      for(const [id,value] of Object.entries(item.attachments||{})){
       if(p.body.includes(']('+id+')'))p.body=p.body.replaceAll(']('+id+')',']('+await oldImage(value)+')');
      }
      p.slug=autoSlug(p);await mutate({kind:'save',post:p});data.entries.push(p);
     }
     await boot();toast('Imported saved entries as drafts.')
    })().catch(trouble)
   }],['Cancel',()=>{}]]);return
  }
  if(file.name.endsWith('.md')){const p=parse(await file.text());p.slug=autoSlug(p);load(p);save();return}
  if(file.size>250000000)throw Error('Use a smaller archive or import individual Markdown files.');
  let total=0;
  const zip=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:x=>{
   total+=x.originalSize;
   if(total>300000000||x.originalSize>16000000)throw Error('The archive is too large to restore safely in this browser.');
   return true
  }});
  const entries=Object.keys(zip).filter(k=>/^(content\/posts|\.private\/drafts)\/[a-z0-9-]+\.md$/.test(k)).map(k=>parse(fflate.strFromU8(zip[k])));
  const profile=zip['content/profile.json']?JSON.parse(fflate.strFromU8(zip['content/profile.json'])):null;
  for(const name of [profile?.avatar,profile?.portrait?.original].filter(Boolean)){
   if(typeof name!=='string'||!/^images\/[a-zA-Z0-9._-]+\.(png|jpe?g|gif|webp|avif)$/i.test(name)||!zip['content/'+name])throw Error('Invalid or missing profile photo in backup.')
  }
  if(profile?.portrait!=null){
   const {original,x,y,zoom}=profile.portrait;
   if(!profile.avatar||!original||![x,y,zoom].every(Number.isFinite)||x<0||x>1||y<0||y>1||zoom<1||zoom>5)throw Error('Invalid profile photo framing in backup.')
  }
  const loose=Object.keys(zip).filter(k=>/^\.private\/images\/[a-zA-Z0-9._-]+\.(png|jpe?g|gif|webp|avif|glb|mp4|webm)$/i.test(k)&&!entries.some(p=>p.image===k.slice(9)||p.asset===k.slice(9)||p.body.includes(k.slice(9))));
  if(!entries.length&&!profile&&!loose.length)throw Error('No After Hours posts or profile found.');
  const mediaChoice=loose.length?'<label><input id="restoreMedia" type="checkbox" style="width:auto"> Restore '+loose.length+' unused file'+(loose.length===1?'':'s')+'</label>':'';
  const restoreProfile=profile&&typeof profile.author==='string'&&profile.author.trim();
  const profileChoice=restoreProfile?'<p><label><input id="restoreProfile" type="checkbox" style="width:auto"> Restore the author profile from this backup</label> A connected profile syncs publicly, including the full photo. Studio removes location and camera tags from imported images.</p>':'';
  const fresh=entries.filter(p=>!data.entries.some(q=>q.slug===p.slug));
  modal('Import as drafts','<p>'+fresh.length+' new drafts. Existing links will be skipped. New entries stay private.</p>'+profileChoice+mediaChoice,[['Import drafts',()=>{
   const withProfile=$('restoreProfile')?.checked;
   const withMedia=$('restoreMedia')?.checked;
   (async()=>{
    const uploaded=new Map();
    const restoreImage=async name=>{
     if(uploaded.has(name))return uploaded.get(name);
     const mime=fileType(name);
     const bytes=zip['content/'+name]||zip['.private/'+name];
     if(!bytes?.length)throw Error('Missing media in backup: '+name);
     const path=await uploadMedia(bytes,mime);
     uploaded.set(name,path);return path
    };
    for(const p of fresh){
     for(const name of new Set((p.image+' '+(p.asset||'')+' '+p.body).match(/images\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|gif|webp|avif|glb|mp4|webm)/gi)||[])){
      const buffer=zip['content/'+name]||zip['.private/'+name];if(!buffer){if(p.asset===name||p.body.includes('](media:'+name+')'))throw Error('The backup is missing '+name);continue}
      const path=await restoreImage(name);if(p.image===name)p.image=path;if(p.asset===name)p.asset=path;p.body=p.body.replaceAll(name,path)
     }
     await mutate({kind:'save',post:p})
    }
    if(withMedia)for(const key of loose)await restoreImage(key.slice('.private/'.length));
    if(withProfile){
     const avatar=profile.avatar?await restoreImage(profile.avatar):'';
     const portrait=profile.portrait?{...profile.portrait,original:await restoreImage(profile.portrait.original)}:null;
     await mutate({kind:'profile',author:profile.author,bio:profile.bio,links:profile.links||[],avatar,portrait})
    }
    await boot();toast('Imported '+fresh.length+' drafts'+(withProfile?' and profile':''))
   })().catch(trouble)
  }],['Cancel',()=>{}]])
 }catch(e){trouble(e)}
};
async function browseMedia(cursor='',point=insertionPoint()){
 if(uploading||saving)return;
 const page=await (await api('/api/media?cursor='+encodeURIComponent(cursor))).json();
 const entries=page.items;
 if(!entries.length){toast('No uploads yet.');return}
 let at=0;
 const show=()=>{
  const item=entries[at],url='/'+item.path;
  const uses=data.entries.filter(p=>p.media?.includes(item.path)).map(p=>p.name);
  if(data.avatar===item.path)uses.unshift('Author profile');
  if(data.portrait?.original===item.path)uses.unshift('Full profile photo');
  const next=()=>{if(at+1<entries.length){at++;show()}else if(page.next)browseMedia(page.next,point).catch(trouble);else browseMedia('',point).catch(trouble);return false};
  const image=fileType(item.path).startsWith('image/'),model=/\.glb$/i.test(item.path);
  const style='style="width:100%;height:34vh;object-fit:contain"';
  const display=model?'<p>3D model · GLB</p>':image?'<img '+style+' alt="Image preview" src="'+esc(url)+'">':'<video controls muted playsinline '+style+' src="'+esc(url)+'"></video>';
  modal('Uploaded media',display+'<p><a download href="'+esc(url)+'">Download</a> · '+Math.ceil(item.size/1024)+' KB</p><p>'+esc(uses.length?'In '+uses.join(', '):'No saved post uses this file.')+'</p>',[
   ['Use as cover',()=>{setLead(image?{image:item.path}:{asset:item.path});write()}],
   ['Insert figure',()=>{write();insertFigure(point,item.path)}],
   ['Next file',next]
  ])
 };
 show()
}
async function archiveMedia(files){
 let cursor='';
 do{
  const page=await (await api('/api/media?cursor='+encodeURIComponent(cursor))).json();
  for(const {path} of page.items){
   if(!files['content/'+path]&&!files['.private/'+path])files['.private/'+path]=new Uint8Array(await (await api('/'+path)).arrayBuffer());
  }
  cursor=page.next
 }while(cursor)
}
function manage(){
 modal('Markdown & backups','<p>Download published Markdown and media to your repository’s content folder. A private backup includes drafts and the profile. Hosted backups also include unused uploads. Keep it outside Git. Save your changes first.</p>',[...(!local?[['Uploaded media',()=>browseMedia().catch(trouble)]]:[]),['Published ZIP',()=>backup(false).catch(trouble)],['Private backup',()=>backup(true).catch(trouble)],['Import Markdown, ZIP or editor JSON',()=>{if(canLeave()){$('restore').value='';$('restore').click()}}]])
}
$('backups').onclick=$('manage').onclick=manage;
$('how').onclick=()=>modal('After Hours','<p>Set your author profile once. Choose New, write in Markdown and preview. Save as a draft or select Published and save to put the post on the index. Changing a published post to Draft takes it offline.</p><p>Choose an image, animation, 3D model or interactive simulation for your lead, or leave it empty. Use + Image to add figures between paragraphs. In Write, drag Move to reposition a figure or drop it at another figure’s left or right edge to pair them. Drag the divider to adjust column widths. Click Move to swap or separate the figures. Drag a corner to resize a figure. Use Edit for an exact width, reset, description or removal. Choose Markdown to see the source.</p><p>'+(local?'This editor writes to your local checkout. Commit and push content to update GitHub.':'Choose Connect GitHub once to publish directly to hyvvs/blog. Published posts are public on GitHub. Drafts and examples stay here. <a target="_top" href="/cdn-cgi/access/logout">Sign out of Studio</a>')+'</p>',[['Close',()=>{}]]);
$('git').onclick=async()=>{
 if(dirty){toast('Save your current post before reviewing Git changes.');return}
 const requestGit=async action=>(await api('/api/git',action)).json();
 try{
  const {items,token}=await requestGit({kind:'review'});
  if(!items.length){toast('No publishable changes. Drafts and future posts are excluded.');return}
  const files=items.map(x=>'<li>'+esc(x.change)+' '+esc(x.path)+'</li>').join('');
  modal('Publish to GitHub','<p>Commit and push these saved files to the public repository hyvvs/blog on main. This starts the Pages workflow.</p><ul style="font:13px Mono;overflow-wrap:anywhere">'+files+'</ul>',[['Push to main',()=>{
   $('git').disabled=true;
   requestGit({kind:'push',token}).then(r=>toast('Pushed '+r.published+' files to GitHub.')).catch(e=>modal('GitHub', '<p>'+esc(e.message)+'</p>',[['Close',()=>{}]])).finally(()=>$('git').disabled=false)
  }],['Cancel',()=>{}]])
 }catch(e){trouble(e)}
};
window.addEventListener('resize',()=>{if(!$('workspace').hidden)resize()});
boot().then(githubReturn).catch(e=>{trouble(e);$('state').textContent='Library unavailable';$('export').disabled=true});document.fonts.ready.then(resize);

function saveLabel(){
 if(!post||uploading)return;
 const published=data.entries.some(x=>x.slug===post.original&&!x.draft);
 const cloud=data.github?.enabled;
 $('export').textContent=post.draft?(published?'Unpublish':'Save draft'):post.date>today()?'Save for later':cloud?(published?'Update live':'Publish'):(local?'Save post':'Publish privately');
}
function updateCloud(status){
 if(!status){$('cloud').hidden=true;return}
 data.github={...data.github,...status};
 const g=data.github,active=g.enabled;
 $('cloud').hidden=false;
 $('cloud').dataset.state=g.error?'error':active?'ok':'';
 $('cloudTitle').textContent=g.error?'GitHub needs attention':active?'GitHub status':g.slug?'Finish GitHub setup':'Connect GitHub';
 $('cloudState').textContent=g.error?'Review and retry':active?'Automatic · main · '+g.commit.slice(0,7):'hyvvs/blog · main';
 saveLabel()
}
async function showDeployment(){
 const line=$('deployment');
 if(!line)return;
 try{
  const {state,run}=await (await api('/api/deployment')).json();
  line.textContent='Pages · '+state;
  if(Number.isSafeInteger(run)){
   const a=document.createElement('a');a.textContent='View run';a.target='_blank';a.rel='noopener';
   a.href='https://github.com/hyvvs/blog/actions/runs/'+run;
   line.append(' · ',a)
  }
 }catch{line.textContent='Pages · Status unavailable'}
}
function cloudDialog(){
 if(saving||uploading)return;
 const g=data.github;
 const warning=g.error?'<p class="warn">'+esc(g.error)+'</p>':'';
 const pages='<a href="https://github.com/hyvvs/blog/settings/pages" target="_blank" rel="noopener">Pages settings</a>';
 const install=g.slug?'<a href="https://github.com/apps/'+encodeURIComponent(g.slug)+'/installations/new" target="_blank" rel="noopener">Install the app</a>':'';
 const live=data.entries.filter(p=>!p.draft&&p.date<=today());
 const remove=['Disconnect',()=>{modal('Disconnect GitHub?','<p>Automatic publishing will stop. This deletes the stored signing key. Existing posts will stay public. You can also remove the app in <a href="https://github.com/settings/apps" target="_blank" rel="noopener">GitHub settings</a>.</p>',[['Disconnect',()=>githubAction('disconnect')],['Cancel',()=>{}]]);return false}];
 if(g.enabled){
  const commit=g.commit?'<p>Last sync · <a target="_blank" rel="noopener" href="https://github.com/hyvvs/blog/commit/'+g.commit+'">'+g.commit.slice(0,7)+'</a> · '+new Date(g.at).toLocaleString()+'</p>':'';
  modal('Automatic publishing',warning+commit+'<p id="deployment">Pages · Checking deployment…</p><p>Published posts and your profile sync to <a href="https://github.com/hyvvs/blog" target="_blank" rel="noopener">hyvvs/blog</a>. Moving a post to Draft or deleting it removes it from the next build. Git history remains public.</p><p><a href="https://github.com/hyvvs/blog/actions/workflows/pages.yml" target="_blank" rel="noopener">Check Pages builds</a> · <a href="'+esc(data.site||'https://hyvvs.github.io/blog/')+'" target="_blank" rel="noopener">Public website</a></p>',[[g.error?'Retry sync':'Sync now',()=>githubAction('retry')],['Pause',()=>githubAction('pause')],remove]);
  showDeployment();
 }else if(g.slug){
  modal('Finish GitHub setup',warning+'<ol><li>'+install+' under hyvvs. Choose <b>Only select repositories</b> and select <b>hyvvs/blog</b>.</li><li>In '+pages+', set Source to <b>GitHub Actions</b>.</li><li>Enable automatic publishing below.</li></ol><p>'+ (live.length?'Your profile and these entries will become public on GitHub immediately.':'Your saved profile will sync. No published entries yet.')+'</p><ul>'+live.map(p=>'<li>'+esc(p.name)+'</li>').join('')+'</ul><p>Drafts and examples are excluded. Future entries need a sync when due.</p>',[['Enable automatic publishing',()=>githubAction('enable')],remove])
 }else{
  modal('Connect GitHub','<p>Publish entries and their images to <b>hyvvs/blog</b> on main. Each push starts a GitHub Pages build. Drafts and examples stay private.</p><p>First create a private GitHub App on your <b>hyvvs</b> account. It needs read and write access to repository contents. You’ll return here to choose the repository and turn on publishing.</p>',[['Continue to GitHub',()=>{if(dirty){toast('Save your current post first.');return}githubAction('register')}],['Later',()=>{}]])
 }
}
$('cloud').onclick=cloudDialog;
async function githubAction(kind,extra={}){
 if(saving)return;
 saving=true;$('cloud').disabled=true;$('export').disabled=true;
 $('cloudState').textContent='Connecting…';
 try{
  const result=await (await api('/api/github',{kind,...extra})).json();
  if(kind==='register'){
   const form=document.createElement('form'),input=document.createElement('input');
   form.method='post';form.action='https://github.com/settings/apps/new?state='+encodeURIComponent(result.state);form.target='_top';
   input.type='hidden';input.name='manifest';input.value=JSON.stringify(result.manifest);
   form.append(input);document.body.append(form);form.submit();return
  }
  updateCloud(result);saving=false;
  if(result.error||kind==='exchange')cloudDialog();
  else toast(({enable:'Automatic publishing is on.',retry:result.changed?'Pushed to GitHub.':'GitHub is up to date.',pause:'Publishing paused.',disconnect:'GitHub disconnected.'})[kind]);
 }catch(e){
  updateCloud(data.github);
  modal('GitHub connection','<p class="warn">'+esc(e.message)+'</p>',[['Close',()=>{}]])
 }finally{saving=false;$('cloud').disabled=false;$('export').disabled=false}
}
async function githubReturn(){
 if(!data.github)return;
 const query=new URLSearchParams(location.search);
 if(query.has('code')&&query.has('state')){
  history.replaceState(null,'','/studio/');
  await githubAction('exchange',{code:query.get('code'),state:query.get('state')})
 }else if(query.has('github')||query.has('installation_id')){
  history.replaceState(null,'','/studio/');cloudDialog()
 }
}
