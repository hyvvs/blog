// An owner installs a private GitHub App once. Only this worker handles its signing key.
const repository='/repos/hyvvs/blog', ghFolder='studio-github/';
const utf8=s=>new TextEncoder().encode(s);
function to64(a){
 let out='';
 for(let i=0;i<a.length;i+=16384)out+=String.fromCharCode(...a.subarray(i,i+16384));
 return btoa(out)
}
const url64=b=>to64(b).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
async function ghRequest(path,auth,body,method=body?'POST':'GET'){
 const headers={'User-Agent':'After-Hours-Studio',Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'};
 if(auth)headers.Authorization='Bearer '+auth;
 let res;
 try{res=await fetch('https://api.github.com'+path,{redirect:'manual',method,headers,body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(20000)})}
 catch{throw Error('GitHub is unreachable. Retry in a moment.')}
 if(!res.ok){
  const reason=({401:'Check your GitHub App installation.',403:'Check access to hyvvs/blog and branch rules.',404:'Make sure the app is installed on hyvvs/blog.',409:'The branch changed. Retry to pick up the latest changes.',422:'GitHub rejected the update. Check main and retry.'})[res.status]||'Retry in a moment.';
  throw Error('GitHub '+res.status+'. '+reason)
 }
 return res.json()
}
// GitHub issues PKCS#1 PEM. WebCrypto imports RSA signing keys in PKCS#8.
function signingKey(pem){
 const raw=bytes(pem.replace(/-----[^-]+-----|\s/g,''));
 if(!pem.includes('BEGIN RSA PRIVATE KEY'))return raw;
 const der=(tag,b)=>[tag,0x82,b.length>>8,b.length&255,...b];
 return Uint8Array.from(der(48,[2,1,0,48,13,6,9,42,134,72,134,247,13,1,1,1,5,0,...der(4,raw)]))
}
async function appJWT(app,pem){
 const key=await crypto.subtle.importKey('pkcs8',signingKey(pem),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']);
 const now=Math.floor(Date.now()/1000);
 const parts=[{alg:'RS256',typ:'JWT'},{iat:now-60,exp:now+480,iss:app.client}].map(obj=>url64(utf8(JSON.stringify(obj)))).join('.');
 return parts+'.'+url64(new Uint8Array(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',key,utf8(parts))))
}
async function wrapKey(secret){
 if(!secret)throw Error('Publishing is unavailable until the server key is configured.');
 return crypto.subtle.importKey('raw',bytes(secret),'AES-GCM',false,['encrypt','decrypt'])
}
async function gitBlobID(payload){
 const data=await new Blob(['blob '+payload.length+'\0',payload]).arrayBuffer();
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-1',data)),n=>n.toString(16).padStart(2,'0')).join('')
}
async function publishTree(files,storage,previous,call,verify){
 const library=fromFiles(files);
 const live=library.entries.filter(p=>!p.draft&&p.date<=todayUTC());
 const head=await call('/git/ref/heads/main');
 const parent=head.object.sha, commit=await call('/git/commits/'+parent);
 const tree=await call('/git/trees/'+commit.tree.sha+'?recursive=1');
 if(tree.truncated)throw Error('The repository is too large to compare safely.');
 const remote=new Map(tree.tree.map(x=>[x.path,x.sha]));
 const owned={},changes=[],needed=new Set();
 // A saved profile can launch an empty journal. A newly connected, untouched library stays read-only.
 const syncProfile=files.profileSaved||live.length||previous['content/profile.json'];
 if(syncProfile&&library.avatar)needed.add(library.avatar);
 if(syncProfile&&library.portrait)needed.add(library.portrait.original);
 const update=async(path,payload,binary=false)=>{
  const present=remote.get(path),sha=await gitBlobID(payload);
  const known=previous[path]||(path==='content/profile.json'?'6c4ebb8659bd89499a100103b553c2ed0ff7b0a9':undefined);
  if(present!==sha&&((present&&present!==known)||(!present&&previous[path])))throw Error(path+' changed on GitHub. Reconcile it before syncing.');
  owned[path]=sha;
  if(present===sha)return;
  const blob=await call('/git/blobs',{encoding:binary?'base64':'utf-8',content:binary?to64(payload):new TextDecoder().decode(payload)});
  if(blob.sha!==sha)throw Error('GitHub returned an unexpected file digest.');
  changes.push({path,mode:'100644',type:'blob',sha})
 };
 for(const p of live){
  validateEntry(p);
  await update('content/posts/'+p.slug+'.md',utf8(files.posts[p.slug]));
  for(const name of postImages(p))needed.add(name);
 }
 for(const name of needed){
  const path='content/'+name;
  if(previous[path]&&remote.get(path)===previous[path]){owned[path]=previous[path];continue}
  const stream=await storage.get(name);
  if(!stream)throw Error('Missing image '+name+'. Replace it in Studio.');
  await update(path,new Uint8Array(await new Response(stream).arrayBuffer()),true)
 }
 if(syncProfile){
  await update('content/profile.json',utf8(JSON.stringify({author:library.author,bio:library.bio,links:library.links,avatar:library.avatar||undefined,portrait:library.portrait},null,2)+'\n'));
  await update('content/.studio-published',utf8('After Hours\n'))
 }
 for(const [path,id] of Object.entries(previous)){
  if(owned[path]||!remote.has(path)||!/^content\/(posts\/[a-z0-9-]+\.md|images\/[a-zA-Z0-9._-]+)$/.test(path))continue;
  if(id!==remote.get(path))throw Error(path+' changed on GitHub. Its removal was stopped.');
  // Keep uploaded images if a separately authored Markdown file could still reference them.
  if(path.startsWith('content/images/')&&tree.tree.some(x=>/^content\/posts\/.*\.md$/.test(x.path)&&!previous[x.path]&&!owned[x.path]))continue;
  changes.push({path,mode:'100644',type:'blob',sha:null})
 }
 if(!changes.length)return {owned,commit:parent,changed:false};
 const next=await call('/git/trees',{base_tree:commit.tree.sha,tree:changes});
 const created=await call('/git/commits',{message:'Publish After Hours from Writing Studio',tree:next.sha,parents:[parent]});
 await verify();
 await call('/git/refs/heads/main',{sha:created.sha,force:false},'PATCH');
 return {owned,commit:created.sha,changed:true}
}
// Match an observed live build to the last GitHub commit. The App needs no Actions permissions.
async function deploymentStatus(commit,url){
 if(!/^[a-f0-9]{40}$/.test(commit))return {state:'No commit recorded'};
 try{
  const res=await fetch(url+'deployment.json?commit='+commit,{redirect:'manual',signal:AbortSignal.timeout(6000),headers:{'Cache-Control':'no-cache'}});
  if(res.ok&&(await res.json()).commit===commit)return {state:'Live on Pages'};
 }catch{}
 try{
  const {workflow_runs:runs}=await ghRequest(repository+'/actions/workflows/pages.yml/runs?head_sha='+commit+'&branch=main&per_page=5');
  const run=runs.find(r=>r.head_sha===commit&&r.event!=='pull_request');
  if(run){
   const state=run.status!=='completed'?'Build in progress':run.conclusion==='success'?'Build passed. Live version unconfirmed.':'Build did not complete successfully';
   return {state,run:run.id}
  }
 }catch{}
 return {state:'Deployment unconfirmed'};
}
function githubPublisher(env,owner,storage){
 const bucket=env.BUCKET;
 const read=async k=>await (await bucket.get(ghFolder+k))?.json();
 const put=(k,v,opts)=>bucket.put(ghFolder+k,JSON.stringify(v),opts);
 async function connect(app){
  const key=await wrapKey(env.STUDIO_WRAP_KEY);
  const pem=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(app.iv),additionalData:utf8(owner)},key,bytes(app.cipher));
  const jwt=await appJWT(app,new TextDecoder().decode(pem));
  const install=await ghRequest(repository+'/installation',jwt);
  if(install.account?.login?.toLowerCase()!=='hyvvs'||install.app_id!==app.id)throw Error('Install this app on hyvvs/blog.');
  if(install.repository_selection!=='selected')throw Error('Choose Only select repositories and allow hyvvs/blog in the GitHub App settings.');
  const session=await ghRequest('/app/installations/'+install.id+'/access_tokens',jwt,{repositories:['blog'],permissions:{contents:'write'}});
  if(session.repositories&&(session.repositories.length!==1||session.repositories[0].full_name?.toLowerCase()!=='hyvvs/blog'))throw Error('Check the GitHub App repository selection.');
  if(!session.token||session.permissions?.contents!=='write')throw Error('Allow read and write access to contents for hyvvs/blog in the GitHub App settings.');
  return (path,body,method)=>ghRequest(repository+path,session.token,body,method)
 }
 async function status(){
  const app=await read('app'),last=await read('last');
  return {enabled:!!app?.enabled,slug:app?.slug||'',commit:last?.commit||'',error:last?.error||'',at:last?.at||''}
 }
 async function sync(enable=false){
  const app=await read('app');
  if(!app||(!app.enabled&&!enable))return status();
  const slot=await bucket.get(ghFolder+'lock');
  if(slot&&(await slot.json()).until>Date.now())throw Error('Another sync is running. Retry shortly.');
  const lock=await put('lock',{until:Date.now()+150000},{onlyIf:slot?{etagMatches:slot.etag}:{etagDoesNotMatch:'*'}});
  if(!lock)throw Error('Sync already started. Retry shortly.');
  let previous;
  try{
   previous=await read('last')||{};
   const api=await connect(app);
   const files=await storage.read();
   const verify=async()=>{
    const currentApp=await read('app');
    if(currentApp?.id!==app.id||(!enable&&!currentApp?.enabled))throw Error('GitHub publishing paused.');
    if((await storage.read()).revision!==files.revision||(await bucket.get(ghFolder+'lock'))?.etag!==lock.etag)throw Error('Your posts changed during the sync. Retry to send the latest version.')
   };
   const update=await publishTree(files,storage,previous.owned||{},api,verify);
   await put('last',{...update,at:new Date().toISOString(),revision:files.revision});
   if(!app.enabled)await put('app',{...app,enabled:true});
   const current=await status();
   if((await storage.read()).revision!==files.revision)throw Error('New edits waiting. Retry sync.');
   return {...current,changed:update.changed}
  }catch(err){
   const error=err.message.slice(0,240);
   if(previous)await put('last',{...previous,error});
   return {...await status(),error}
  }finally{await put('lock',{until:0},{onlyIf:{etagMatches:lock.etag}})}
 }
 async function action(input,origin){
  const app=await read('app');
  if(input.kind==='register'&&!app){
   await wrapKey(env.STUDIO_WRAP_KEY);
   const state=crypto.randomUUID();
   await put('pending',{state,owner,expires:Date.now()+3600000});
   return {state,manifest:{name:'After Hours '+state.slice(0,8),url:origin+'/',public:false,hook_attributes:{active:false,url:origin+'/github/inactive'},default_permissions:{contents:'write'},redirect_url:origin+'/studio/',callback_urls:[origin+'/studio/'],request_oauth_on_install:false,setup_url:origin+'/studio/?github=install',description:'Publish the After Hours journal to hyvvs/blog.'}}
  }
  if(input.kind==='exchange'&&!app){
   const pending=await read('pending');
   if(!pending||pending.state!==input.state||pending.owner!==owner||pending.expires<Date.now()||!/^[-a-zA-Z0-9_]{5,256}$/.test(input.code))throw Error('Setup expired. Start the connection again.');
   const x=await ghRequest('/app-manifests/'+input.code+'/conversions',null,{},'POST');
   if(x.owner?.login?.toLowerCase()!=='hyvvs'||!x.pem||!x.client_id||!x.id||!/.+/.test(x.slug||''))throw Error('Create the GitHub App under the hyvvs account.');
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8(owner)},await wrapKey(env.STUDIO_WRAP_KEY),utf8(x.pem));
   const stored=await put('app',{id:x.id,client:x.client_id,slug:x.slug,cipher:to64(new Uint8Array(cipher)),iv:to64(iv),enabled:false},{onlyIf:{etagDoesNotMatch:'*'}});
   if(!stored)throw Error('A GitHub app is already connected. Refresh Studio.');
   await bucket.delete(ghFolder+'pending');
   return status()
  }
  if(input.kind==='enable'&&app)return sync(true);
  if(input.kind==='retry'&&app?.enabled)return sync();
  if(input.kind==='pause'&&app){await put('app',{...app,enabled:false});return status()}
  if(input.kind==='disconnect'&&app){await bucket.delete(ghFolder+'app');return status()}
  throw Error('Refresh Studio and check the GitHub connection.')
 }
 return {status,action,sync}
}
