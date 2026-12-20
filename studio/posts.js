// The sidebar filters saved posts. Searching never reloads the open editor.
const postBrowser=(()=>{
 const search=$('findPosts'),scope=$('postStatus'),group=$('postGroup'),sort=$('postSort');
 const options=$('postOptions'),filters=$('filters'),cache=new WeakMap();
 const normalize=s=>s.normalize('NFKD').replace(/\p{M}/gu,'').replace(/[‐‑–—]/g,'-').toLowerCase();
 const byTitle=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});
 const when=time=>new Date(time).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
 function indexed(p){
  if(!cache.has(p))cache.set(p,normalize([p.name,p.slug,labels[p.g],p.series,p.date,p.dek,p.note,p.alt,p.credit,p.body].join(' ')));
  return cache.get(p)
 }
 function clear(){
  search.value='';scope.value='active';group.value='';sort.value='date'
 }
 function render(){
  const terms=normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  const target=scope.value,held=target==='archived'||target==='trash',now=Date.now(),date=today();
  const status=p=>held?(p.expiresAt?'trash':'archived'):p.draft?'draft':p.date>date?'scheduled':'live';
  const posts=(held?data.shelf||[]:data.entries).filter(p=>
   (!p.expiresAt||p.expiresAt>now)&&(target==='active'||status(p)===target)&&
   (!group.value||labels[p.g]===group.value)&&terms.every(word=>indexed(p).includes(word)));
  posts.sort((a,b)=>{
   const dateOrder=b.date.localeCompare(a.date);
   if(sort.value==='modified')return (b.modified||0)-(a.modified||0)||dateOrder;
   if(sort.value==='name')return byTitle.compare(a.name,b.name)||dateOrder;
   return sort.value==='oldest'?-dateOrder:dateOrder
  });
  const narrowing=group.value||sort.value!=='date';
  $('postSummary').hidden=!(terms.length||target!=='active'||narrowing);
  $('postCount').textContent=posts.length+(posts.length===1?' post':' posts');
  filters.textContent=options.hidden?(narrowing?'Filtered +':'Filters +'):'Filters −';
  const frag=document.createDocumentFragment();
  for(const p of posts){
   const b=document.createElement('button');
   b.className='item'+(p.key===post?.key?' on':'');
   const meta=document.createElement('small'),title=document.createElement('strong');
   meta.textContent=status(p).toUpperCase()+'  /  '+labels[p.g];
   title.textContent=p.name.trim()||'Untitled';b.append(meta,title);
   if(p.expiresAt||sort.value==='modified'){
    const line=document.createElement('small');line.className='expiry';
    line.textContent=p.expiresAt?'Until '+when(p.expiresAt):p.modified?'Edited '+when(p.modified):'Post date '+p.date;
    b.append(line)
   }
   b.onclick=()=>{if(held)inspect(p);else if(canLeave())load(p)};
   frag.append(b)
  }
  if(!posts.length){
   const msg=document.createElement('p');msg.className='emptyList';
   msg.textContent=terms.length||group.value?'No matching posts.':target==='trash'?'Trash is empty.':held?'No archived posts.':target==='active'?'Choose + New to start writing.':'No posts with this status.';
   frag.append(msg)
  }
  $('items').replaceChildren(frag)
 }
 function inspect(p){
  const trash=!!p.expiresAt;
  const actions=[['Restore as draft',()=>move(p,'restore')]];
  if(!trash)actions.push(['Move to Trash',()=>{confirmMove(p,'remove');return false}]);
  const info=trash?'Restore before '+when(p.expiresAt)+'.':'Archived privately.';
  modal(trash?'Trash':'Archived','<p><b>'+esc(p.name)+'</b></p><p>'+labels[p.g]+' · '+esc(p.date)+' · /'+esc(p.slug)+'/</p><p>'+esc((p.dek||p.body).slice(0,240))+'</p><p>'+info+' Restoring keeps the link and media. You choose when to publish.</p>',actions)
 }
 function confirmMove(p,kind){
  if(!p||saving||uploading)return;
  const archive=kind==='archive',affected=!p.draft;
  const warning=affected?(p.date>today()?'This cancels the scheduled post.':'This takes the post offline after the next successful deployment. Git history remains public.'):'';
  const edits=dirty&&post.original===p.slug?'<p class="warn">Only the last saved version will move. Cancel and save first to include your latest edits.</p>':'';
  const message=archive?'Keep this post privately in Archived until you restore it.':'You can restore this post as a private draft for 30 days. After that its text expires. Uploads stay in your library.';
  const label=archive?'Archive':'Move to Trash';
  modal(label+'?','<p><b>'+esc(p.name)+'</b></p><p>'+message+'</p>'+(warning?'<p>'+warning+'</p>':'')+edits,
   [['Cancel',()=>{}],[label,()=>move(p,kind)]])
 }
 async function move(p,kind){
  if(saving||uploading)return;
  const restore=kind==='restore',current=post.original===p.slug;
  const keep=!current&&(!restore||dirty);
  saving=true;$('editor').inert=true;$('export').disabled=true;$('rail').inert=true;
  try{
   if(current&&dirty)recovery.flush();
   const sent=await mutate({kind,slug:p.slug});
   if(restore)clear();
   try{await boot(restore?p.slug:null,keep)}catch{
    toast('Post moved. Reload Studio to refresh the list.');return
   }
   if(!sent?.error)toast(restore?'Restored to Draft.':kind==='archive'?'Moved to Archived.':'Moved to Trash for 30 days.')
  }catch(e){trouble(e)}
  finally{saving=false;$('editor').inert=false;$('export').disabled=false;$('rail').inert=false}
 }
 filters.onclick=()=>{options.hidden=!options.hidden;filters.setAttribute('aria-expanded',String(!options.hidden));render()};
 $('clearPosts').onclick=()=>{clear();render();search.focus()};
 search.oninput=render;scope.onchange=group.onchange=sort.onchange=render;
 search.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();search.value='';render()}
  if(e.key==='Enter'){e.preventDefault();$('items').querySelector('button')?.focus()}
 };
 const selected=()=>data.entries.find(p=>p.slug===post.original);
 $('archive').onclick=()=>confirmMove(selected(),'archive');
 $('erase').onclick=()=>confirmMove(selected(),'remove');
 return {render,clear}
})();
function rows(){postBrowser.render()}
function postsUsing(path){
 return [...data.entries,...data.shelf].filter(p=>p.media?.includes(path))
}
