
const $=id=>document.getElementById(id), labels=['Projects','Writing','Studies','Lab'];
const today=()=>{let d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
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

let revision,local=false,saving=false;
const headers={'X-After-Hours':'studio','Content-Type':'application/json'};
async function api(url,body){
 const r=await fetch(url,body?{method:'POST',headers,body:JSON.stringify(body)}:{cache:'no-store'});
 if(!r.ok)throw Error((await r.text()).slice(0,200));
 return r;
}
async function mutate(action){
 const r=await (await api('/api/library',{...action,revision})).json();
 revision=r.revision;
}
function save(){dirty=true;$('state').textContent='Unsaved changes'}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}};
function canLeave(){return !saving&&(!dirty||confirm('Discard the changes to this post?'))}
async function boot(selected){
 const r=await (await api('/api/library')).json();
 revision=r.revision;local=r.local;$('git').hidden=!local;
 data={...r,entries:r.entries.map(p=>({...p,original:p.slug}))};
 dirty=false;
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
function resize(){for(const id of ['titleField','bodyField']){const el=$(id);el.style.height='auto';el.style.height=el.scrollHeight+3+'px'}}
function thumb(){
 $('attach').replaceChildren();if(post.image){let im=new Image();im.src=photo(post.image);im.alt='Lead image';$('attach').append(im)}else $('attach').textContent=post.wave?'Live model':'+ Lead image';
 $('remove').hidden=!post.image&&!post.wave
}
const fields={repo:'repo',demo:'demo',name:'titleField',date:'date',body:'bodyField',dek:'intro',credit:'credit',slug:'slug',alt:'alt',note:'note'};
function write(){
 $('viewer').hidden=true;$('workspace').hidden=false;$('write').classList.add('on');$('view').classList.remove('on');$('preview').removeAttribute('srcdoc');resize()
}
function load(p){
 if(!p)return;dirty=false;$('state').textContent=p.original?'Saved':'New draft';
 post=structuredClone(p);data.selected=p.key;write();$('rail').classList.remove('open');
 $('label').textContent=p.sample?'Example · edit to create a draft':'Your post';
 for(const [key,id] of Object.entries(fields))$(id).value=p[key]||'';$('slug').disabled=!!p.original;
 $('group').selectedIndex=p.g;$('status').selectedIndex=p.draft?0:1;$('status').disabled=!!p.sample;
 $('extras').open=false;$('erase').hidden=!p.original;$('md').hidden=!!p.sample;
 $('editor').scrollTop=0;window.scrollTo(0,0);rows();resize();thumb()
}
function create(){if(!canLeave())return;const p=entry();load(p);$('titleField').focus()}

const photo=name=>name.startsWith('images/')?'/'+name:name;
function autoSlug(p){
 const base=slugify(p.name)||'note-'+p.key;
 let slug=base,n=1;while(list().some(x=>x.key!==p.key&&x.slug===slug))slug=base+'-'+(++n);
 return slug
}
function change(){rows();resize();save()}
for(const [k,id] of Object.entries(fields)){
 $(id).oninput=()=>{const v=$(id).value;post[k]=v;$(id).value=v;change()}
}
$('slug').onchange=()=>{if(post.sample)return;post.slug=slugify(post.slug)||autoSlug(post);$('slug').value=post.slug;change()};
$('group').onchange=()=>{post.g=$('group').selectedIndex;change()};
$('status').onchange=()=>{post.draft=$('status').selectedIndex===0;if(!post.slug&&!post.draft&&post.name.trim()){post.slug=autoSlug(post);$('slug').value=post.slug}change()};
function insert(str){
 const el=$('bodyField');el.setRangeText(str,el.selectionStart,el.selectionEnd,'end');post.body=el.value;change();el.focus()
}
for(const b of document.querySelectorAll('[data-kind]'))b.onclick=()=>{
 const el=$('bodyField'),t=el.value.slice(el.selectionStart,el.selectionEnd),fence=String.fromCharCode(96).repeat(3);
 insert({h:'\n\n## '+(t||'Heading')+'\n\n',b:'**'+(t||'bold')+'**',code:'\n\n'+fence+'js\n'+(t||'// code')+'\n'+fence+'\n\n',table:'\n\n| Method | Result |\n| --- | ---: |\n| A | 1 |\n| B | 2 |\n\n'}[b.dataset.kind])
};
function file(kind){uploadKind=kind;$('file').value='';$('file').click()}
$('attach').onclick=()=>file('lead');$('inside').onclick=()=>file('inline');
$('remove').onclick=()=>{post.image='';post.wave=false;post.credit=post.alt=post.source='';$('alt').value=$('credit').value='';thumb();change()};
$('file').onchange=async()=>{
 const input=$('file').files[0],target=post;if(!input)return;
 if(!/^image\/(png|jpeg|webp|gif|avif)$/i.test(input.type)){toast('Choose PNG, JPEG, GIF, AVIF or WebP.');return}
 try{

 if(input.size>15000000){toast('Choose an image under 15 MB.');return}
 const resp=await fetch('/api/upload',{method:'POST',headers:{...headers,'Content-Type':input.type},body:input});
 if(!resp.ok)throw Error('Upload failed');
 const {path}=await resp.json();if(target!==post)return;
 if(uploadKind==='inline')insert('\n\n![Describe the image]('+path+')\n\n');
 else{post.image=path;post.wave=false;post.alt=post.credit=post.source='';$('alt').value=$('credit').value='';thumb();change()}
 }catch{toast('That file could not be opened.')}
};
function prepared(){
 const out={...post,slug:post.slug||autoSlug(post),name:post.name.trim(),body:post.body.trim()};
 if(!out.name||!out.date||!out.body)throw Error('Enter a title, a date and some writing.');
 return out;
}
function trouble(e){toast(e.message||'Unable to save. Keep this tab open and download a backup.')}
async function publish(){
 if(saving)return;
 try{
  const p=prepared();saving=true;
  $('state').textContent='Saving…';$('editor').inert=true;
  await mutate({kind:'save',post:p,original:p.original});dirty=false;await boot(p.slug);
  toast(p.draft?'Saved as draft':p.date>today()?'Saved for '+p.date:local?'Markdown saved in content/posts.':'Published to your journal.');
 }catch(e){$('state').textContent='Not saved';trouble(e)}
 finally{saving=false;$('editor').inert=false}
}
$('export').onclick=publish;
async function preview(){
 try{
  const p=prepared();const r=await api('/api/preview',{...p,author:data.author,bio:data.bio,links:data.links});
  $('preview').srcdoc=await r.text();$('viewer').hidden=false;$('workspace').hidden=true;$('write').classList.remove('on');$('view').classList.add('on');
 }catch(e){trouble(e)}
}
$('view').onclick=preview;$('write').onclick=write;
$('phone').onclick=()=>{$('phone').textContent=$('preview').classList.toggle('phone')?'Full width':'Phone width'};
$('showRail').onclick=()=>{write();$('rail').classList.toggle('open')};$('add').onclick=create;
$('profile').onclick=()=>modal('Author profile','<p>For your byline, header and About page.</p><label><span class="cap">Name or alias</span><input id="author" maxlength="60" value="'+esc(data.author)+'"></label><label><span class="cap">Bio</span><textarea rows="4" id="bio" maxlength="360">'+esc(data.bio)+'</textarea></label><label><span class="cap">Profile links · one HTTPS URL per line</span><textarea rows="3" id="links" placeholder="https://github.com/hyvvs">'+esc((data.links||[]).join('\n'))+'</textarea></label>',[['Save profile',()=>{
 const author=$('author').value.trim(),bio=$('bio').value.trim();if(!author){toast('Add a name or alias');return false}
 const links=$('links').value.split('\n').map(s=>s.trim()).filter(Boolean);
 if(links.length>6||links.some(s=>{try{const u=new URL(s);return u.protocol!=='https:'||u.username||u.password||u.href.length>1000}catch{return true}})){toast('Use up to six HTTPS links, one per line.');return false}
 mutate({kind:'profile',author,bio,links}).then(()=>{data.links=links;data.author=author;data.bio=bio;toast('Profile saved.');$('rail').classList.remove('open')}).catch(trouble)
}]]);
$('erase').onclick=()=>modal('Delete this post?','<p>'+esc(post.name)+'</p><p>This removes the saved entry as well as any unsaved changes.</p>',[['Cancel',()=>{}],['Delete',()=>mutate({kind:'remove',slug:post.original}).then(()=>boot()).catch(trouble)]]);
function markdown(p){
 const m={title:p.name,date:p.date,slug:p.slug||autoSlug(p),collection:labels[p.g],draft:p.draft,summary:p.dek,note:p.note,image:p.image,credit:p.credit,alt:p.alt,source:p.source,repo:p.repo,demo:p.demo,interactive:p.wave?'wave':''};
 return '---\n'+Object.entries(m).filter(([k,v])=>v!==''&&v!=null).map(([k,v])=>k+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+p.body+'\n'
}
$('md').onclick=()=>download((post.slug||autoSlug(post))+'.md',markdown(post),'text/markdown');
async function backup(includeDrafts){
 const files={},utf=fflate.strToU8;
 files['content/profile.json']=utf(JSON.stringify({author:data.author,bio:data.bio,links:data.links},null,2));
 const rows=data.entries.filter(p=>includeDrafts||(!p.draft&&p.date<=today()));
 for(const p of rows){
  files[(p.draft?'.private/drafts/':'content/posts/')+p.slug+'.md']=utf(markdown(p));
  for(const name of (p.image+' '+p.body).match(/images\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|gif|webp|avif)/gi)||[]){
   const key=(p.draft?'.private/':'content/')+name;
   if(!files[key]){const r=await api('/'+name);files[key]=new Uint8Array(await r.arrayBuffer())}
  }
 }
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
 return {...entry(),name:m.title||'',g:g<0?1:g,date:m.date||today(),slug:slugify(m.slug||m.title||''),body:lines.join('\n').trim(),image:m.image||'',note:m.note||'',alt:m.alt||'',credit:m.credit||'',repo:m.repo||'',demo:m.demo||'',dek:m.summary||'',wave:m.interactive==='wave',draft:true}
}
async function oldImage(value){
 if(!value)return '';
 if(!/^data:image\/(png|jpeg|gif|webp|avif);base64,/i.test(value))throw Error('Use an After Hours backup with embedded images.');
 const file=await (await fetch(value)).blob();
 const resp=await fetch('/api/upload',{method:'POST',headers:{...headers,'Content-Type':file.type},body:file});
 if(!resp.ok)throw Error('Image failed to import.');
 return (await resp.json()).path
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
  if(file.size>50000000)throw Error('Use a smaller archive or import individual Markdown files.');
  const zip=fflate.unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:x=>x.originalSize<16000000});
  const entries=Object.keys(zip).filter(k=>/^(content\/posts|\.private\/drafts)\/[a-z0-9-]+\.md$/.test(k)).map(k=>parse(fflate.strFromU8(zip[k])));
  if(!entries.length)throw Error('No After Hours Markdown posts found.');
  const fresh=entries.filter(p=>!data.entries.some(q=>q.slug===p.slug));
  modal('Import as drafts','<p>'+fresh.length+' new drafts. Existing links will be skipped. Your current profile stays unchanged.</p>',[['Import drafts',()=>{
   (async()=>{
    for(const p of fresh){
     for(const name of new Set((p.image+' '+p.body).match(/images\/[a-zA-Z0-9._-]+\.(?:png|jpe?g|gif|webp|avif)/gi)||[])){
      const buffer=zip['content/'+name]||zip['.private/'+name];if(!buffer)continue;
      const mime='image/'+name.split('.').pop().toLowerCase().replace(/^jpg$/,'jpeg');
      const resp=await fetch('/api/upload',{method:'POST',headers:{...headers,'Content-Type':mime},body:buffer});if(!resp.ok)throw Error('Image failed');
      const {path}=await resp.json();if(p.image===name)p.image=path;p.body=p.body.replaceAll(name,path)
     }
     await mutate({kind:'save',post:p})
    }
    await boot();toast('Imported '+fresh.length+' drafts')
   })().catch(trouble)
  }],['Cancel',()=>{}]])
 }catch(e){trouble(e)}
};
function manage(){
 modal('Markdown & backups','<p>Download published Markdown and images to your repository’s content folder. A private backup also contains unpublished entries. Keep it outside Git. Save your changes first.</p>',[['Published ZIP',()=>backup(false).catch(trouble)],['Private backup',()=>backup(true).catch(trouble)],['Import Markdown, ZIP or editor JSON',()=>{if(canLeave()){$('restore').value='';$('restore').click()}}]])
}
$('backups').onclick=$('manage').onclick=manage;
$('how').onclick=()=>modal('After Hours','<p>Set your author profile once. Choose New, write in Markdown and preview. Save as a draft or select Published and save to put the post on the index. Changing a published post to Draft takes it offline.</p><p>Use a leading image or leave the field empty. Add code, tables, links and inline figures as you write.</p><p>'+(local?'This editor writes to your local checkout. Commit and push content to update GitHub.':'This workspace stores your writing privately. Download Published ZIP to move posts into GitHub.')+'</p>',[['Close',()=>{}]]);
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
boot().catch(e=>{trouble(e);$('state').textContent='Library unavailable';$('export').disabled=true});document.fonts.ready.then(resize);
