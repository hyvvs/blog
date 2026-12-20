// Each editing session owns a separate recovery file. Serialize requests so
// slow networks cannot roll back newer text or resurrect a saved checkpoint.
function privateRecovery(){
 const request=async action=>(await api('/api/recovery',action)).json();
 let active=null,timer,deadline,chain=Promise.resolve(),copies=[];
 function enqueue(action){
  const task=chain.then(()=>request(action));chain=task.catch(()=>{});return task
 }
 function cancel(){clearTimeout(timer);clearTimeout(deadline);timer=deadline=null}
 function count(){
  const n=copies.filter(c=>c.id!==active?.id).length;
  $('recover').hidden=!n;$('recover').textContent='Recover edits ('+n+')'
 }
 async function refresh(){
  try{copies=await enqueue({op:'list'});count()}catch{}
 }
 function flush(){
  if(!active||!timer)return;
  cancel();
  const session=active,version=session.version;
  const snapshot=structuredClone(post);
  delete snapshot.media;delete snapshot.attachments;
  enqueue({op:'put',id:session.id,revision,post:snapshot}).then(()=>{
   session.written=version;
   if(active===session&&version===session.version)$('state').textContent='Autosaved privately'
  }).catch(()=>{
   if(active!==session||version!==session.version)return;
   $('state').textContent='Autosave failed · save manually';
   timer=setTimeout(flush,15000)
  })
 }
 function schedule(){
  active??={id:crypto.randomUUID(),version:0};
  active.version++;clearTimeout(timer);
  timer=setTimeout(flush,1800);deadline??=setTimeout(flush,12000)
 }
 function finish(){
  if(!active)return;
  const {id}=active;active=null;cancel();
  copies=copies.filter(c=>c.id!==id);count();
  enqueue({op:'remove',id}).catch(refresh)
 }
 function leave(){
  if(!active)return;
  flush();active=null;cancel();refresh()
 }
 async function recover(copy){
  if(!canLeave())return;
  try{
   const saved=await enqueue({op:'get',id:copy.id});
   const p=saved.post;
   const source=list().find(x=>p.original&&x.slug===p.original);
   const fork=!!p.original&&(!source||saved.revision!==revision);
   if(fork||(!p.original&&list().some(x=>x.slug===p.slug))){
    p.original=undefined;p.key=uid();p.slug='';p.draft=true
   }
   load(p);
   // Never have two tabs write the same recovery slot.
   save();$('modal').close();
   toast(fork?'Library changed. Recovered as a separate draft.':'Recovered edits. Review before saving.')
  }catch(e){trouble(e)}
 }
 $('recover').onclick=async()=>{
  await refresh();
  modal('Recover edits','<p>Open a private copy to review it. Saving creates or updates a post only when you choose to. Remove old copies after checking your work.</p><div id="copyList"></div>',[]);
  for(const copy of copies.filter(c=>c.id!==active?.id)){
   const row=document.createElement('div'),loadCopy=document.createElement('button'),remove=document.createElement('button');
   loadCopy.textContent=(copy.title||'Untitled')+' · '+new Date(copy.time).toLocaleString();
   loadCopy.onclick=()=>recover(copy);
   remove.textContent='Remove';remove.onclick=async()=>{
    if(!confirm('Remove this recovery copy?'))return;
    try{await enqueue({op:'remove',id:copy.id});row.remove();await refresh()}catch(e){trouble(e)}
   };
   row.append(loadCopy,remove);$('copyList').append(row)
  }
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 window.addEventListener('online',flush);
 return {schedule,finish,leave,refresh,flush,ready:()=>!!active&&active.written===active.version}
}
