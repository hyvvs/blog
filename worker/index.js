// The same handler serves the private deployment and the local Markdown checkout.
const types={json:'application/json',mp4:'video/mp4',webm:'video/webm',glb:'model/gltf-binary',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',css:'text/css',ttf:'font/ttf',js:'application/javascript',xml:'application/rss+xml'};
const fileType=key=>types[key.split('.').pop().toLowerCase()]||'application/octet-stream';
const result=(content,type='text/plain',status=200,cache='private, no-store')=>new Response(content,{status,headers:{'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
const dataResponse=data=>result(JSON.stringify(data),'application/json');
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function validateEntry(p){
 if(!safeSlug.test(p.slug)||!Number.isInteger(p.g)||!groups[p.g])throw Error('Choose a valid collection and a lowercase link.');
 for(const k of ['name','body','date','slug','note','dek','image','alt','credit','source','demo','repo'])if(typeof (p[k]??'')!=='string')throw Error('Invalid '+k);
 if(!p.name.trim()||!p.body.trim()||!/^\d{4}-\d\d-\d\d$/.test(p.date)||!Number.isFinite(Date.parse(p.date)))throw Error('Add a title, body and date.');
 validateLead(p);
 if(p.image&&!pictureURL(p.image,'/'))throw Error('Use an uploaded lead image or HTTPS URL.');
 if(p.body.length>750000)throw Error('This post is too large. Upload images separately.');
}
function fromFiles(files){
 return {author:files.author,avatar:profilePhoto(files.avatar),portrait:profileFrame(files.portrait,files.avatar),links:profileLinks(files.links),bio:files.bio,revision:files.revision,entries:Object.entries(files.posts).map(([name,value])=>parsePost(value,name+'.md')).sort((a,b)=>b.date.localeCompare(a.date))};
}
// Keep withdrawal records and edit dates out of public Markdown. The publisher,
// reader, RSS and sitemap all start from files.posts, never the private shelf.
const trashLifetime=30*24*60*60*1000;
function expireTrash(files,now){
 let changed=false;
 for(const [slug,item] of Object.entries(files.shelf||{})){
  if(item.expiresAt&&item.expiresAt<=now){
   delete files.shelf[slug];changed=true
  }
 }
 return changed
}
function ownerLibrary(files){
 const library=fromFiles(files),now=Date.now();
 for(const post of library.entries){
  post.modified=files.modified?.[post.slug]||null;
  post.media=Array.from(postImages(post))
 }
 library.shelf=[];
 for(const [slug,item] of Object.entries(files.shelf||{})){
  if(item.expiresAt&&item.expiresAt<=now)continue;
  const post=parsePost(item.markdown,slug+'.md');
  library.shelf.push({...post,draft:true,modified:item.modified,expiresAt:item.expiresAt||null,media:Array.from(postImages(post))})
 }
 return library
}
function applyAction(files,action){
 if(action.revision!==files.revision)throw Error('Your library changed. Back up your draft and reload before saving.');
 const now=Date.now();
 expireTrash(files,now);
 const {kind}=action;
 if(kind==='profile'){
   const avatar=Object.hasOwn(action,'avatar')?profilePhoto(action.avatar):files.avatar;
   const portrait=Object.hasOwn(action,'portrait')?action.portrait:avatar===files.avatar?files.portrait:undefined;
   files.portrait=avatar?profileFrame(portrait,avatar):undefined;
   files.avatar=avatar;
   files.profileSaved=true;
   files.links=profileLinks(action.links);files.author=String(action.author||'').trim().slice(0,60)||'hyvvs';files.bio=String(action.bio||'').trim().slice(0,360);
 }else if(kind==='archive'||kind==='remove'||kind==='restore'){
   const slug=action.slug;
   if(typeof slug!=='string'||!safeSlug.test(slug))throw Error('Invalid post link.');
   const shelf=files.shelf??={},modified=files.modified??={};
   const held=Object.hasOwn(shelf,slug)?shelf[slug]:null;
   const active=Object.hasOwn(files.posts,slug);
   if(kind==='restore'){
    if(!held||active)throw Error('Post unavailable. Reload the library.');
    const post=parsePost(held.markdown,slug+'.md');
    files.posts[slug]=writePost({...post,draft:true});
    modified[slug]=held.modified;
    delete shelf[slug]
   }else if(held&&!held.expiresAt&&kind==='remove'&&!active){
    held.expiresAt=now+trashLifetime
   }else{
    if(!active||held)throw Error('Post unavailable. Reload the library.');
    shelf[slug]={markdown:files.posts[slug],modified:modified[slug]||null};
    if(kind==='remove')shelf[slug].expiresAt=now+trashLifetime;
    delete files.posts[slug];delete modified[slug]
   }
 }else if(kind==='save'){
   const p=action.post;validateEntry(p);
   if(action.original&&action.original!==p.slug)throw Error('Published links are permanent.');
   if(!action.original&&Object.hasOwn(files.posts,p.slug))throw Error('This link is already in use. Choose another.');
   if(Object.hasOwn(files.shelf||{},p.slug))throw Error('This link is reserved in Archived or Trash. Restore that post or choose another link.');
   if(action.archive){
    if(action.original||!p.draft)throw Error('Only new private backups can import into Archived.');
    (files.shelf??={})[p.slug]={markdown:writePost(p),modified:now}
   }else{
    (files.modified??={})[p.slug]=now;
    Object.defineProperty(files.posts,p.slug,{enumerable:true,configurable:true,writable:true,value:writePost(p)})
   }
 }else throw Error('Unknown action.');
 files.revision=crypto.randomUUID();
 return files;
}
// Library notes are owner-only. Keep a separate revision so organising a
// collection never touches a draft, starts a sync or changes an article.
function checkCatalog(items){
 const bad=()=>{throw Error('Invalid interactive library. Check the names and descriptions.')};
 if(!items||typeof items!=='object'||Array.isArray(items)||JSON.stringify(items).length>2000000)bad();
 for(const [path,row] of Object.entries(items)){
  if(!/^(?:simulation:(?:wave|knot|steering|pendulum|lorenz)|images\/[a-zA-Z0-9_.-]+\.viz\.json)$/.test(path)||
    !row||Object.keys(row).length!==5||typeof row.favorite!=='boolean'||typeof row.previous!=='boolean')bad();
  for(const [k,max] of [['name',90],['description',240],['folder',48]]){
   if(typeof row[k]!=='string'||row[k].length>max||/[\x00-\x1f]/.test(row[k]))bad()
  }
  if(!row.name.trim()||path.startsWith('simulation:')&&row.previous)bad()
 }
 return items
}
function storeFor(bucket){
 return {
  async read(){
   const obj=await bucket.get('journal/files.json');
   if(!obj)return {author:'hyvvs',bio:'',revision:'new',posts:{}};
   return {...await obj.json(),etag:obj.etag};
  },
  async write(old,a){
   const {etag,...f}=old;
   const update=applyAction(f,a);
   const saved=await bucket.put('journal/files.json',JSON.stringify(update),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'}});
   if(!saved)throw Error('An edit was saved elsewhere. Reload the library.');
   return update.revision;
  },
  put:(name,buf)=>bucket.put('journal/'+name,buf),
  async catalog(){
   const obj=await bucket.get('private/interactives.json');
   return obj?{revision:obj.etag,items:await obj.json()}:{revision:'new',items:{}}
  },
  async saveCatalog(revision,items){
   const onlyIf=revision==='new'?{etagDoesNotMatch:'*'}:{etagMatches:revision};
   const saved=await bucket.put('private/interactives.json',JSON.stringify(items),{onlyIf});
   return saved?.etag
  },
  async recoveries(){
   const items=[];let cursor;
   do{
    const page=await bucket.list({prefix:'recovery/',include:['customMetadata'],cursor});
    for(const obj of page.objects)items.push({id:obj.key.slice(9),time:obj.uploaded.getTime(),title:decodeURIComponent(obj.customMetadata?.title||'')});
    cursor=page.truncated?page.cursor:undefined
   }while(cursor);
   return items
  },
  async recover(id){return (await bucket.get('recovery/'+id))?.json()},
  async checkpoint(id,entry){
   if(!entry)return bucket.delete('recovery/'+id);
   const title=encodeURIComponent(Array.from(entry.post.name).slice(0,70).join(''));
   await bucket.put('recovery/'+id,JSON.stringify(entry),{customMetadata:{title}})
  },
  async media(cursor){
   const page=await bucket.list({prefix:'journal/images/',limit:50,cursor});
   const items=page.objects.map(o=>({path:o.key.slice(8),size:o.size})).filter(o=>isMedia(o.path));
   return {items,next:page.truncated?page.cursor:''}
  },
  sample:async name=>(await bucket.get(name))?.body,
  get:async name=>(await bucket.get('journal/'+name))?.body
 };
}
function isPublicImage(data,path){
 return publicImages(data).has(path);
}
async function handle(request,storage,authorized,local=false,github=null,exampleCatalog=authorized?examples:null){
 const u=new URL(request.url),path=u.pathname.slice(1);
 if(path.startsWith('assets/')||path.startsWith('samples/')){
  if(path.startsWith('samples/')){
   if(!exampleCatalog?.some(p=>p.image==='/'+path))return result('Not found','text/plain',404);
   if(storage.sample){
    const file=await storage.sample(path);
    return file?result(file,fileType(path)):result('Not found','text/plain',404)
   }
  }
  if(!Object.hasOwn(resources,path))return result('Not found','text/plain',404);
  const a=resources[path];return result(a.bin?bytes(a.text):a.text,fileType(path),200,'private, max-age=600');
 }
 if(path.startsWith('studio')||path.startsWith('api/')){
  if(!authorized)return result('Owner sign-in required.','text/plain',403);
  if(path==='studio')return Response.redirect(u.origin+'/studio/',302);
  if(path==='studio/')return result(studio,'text/html; charset=utf-8');
  if(path==='studio/writer.js')return result(writerSource,fileType(path));
  if(path==='api/interactives'&&storage.catalog&&request.method==='GET')return dataResponse(await storage.catalog());
  if(path==='api/media'&&storage.media&&request.method==='GET'){
   const page=await storage.media(u.searchParams.get('cursor')||undefined);
   return dataResponse(page)
  }
  if(path==='api/deployment'&&github&&request.method==='GET'){
   const {commit}=await github.status();
   return dataResponse(await deploymentStatus(commit,storage.site))
  }
  if(path==='api/library'&&request.method==='GET'){
   const files=await storage.read();const library=ownerLibrary(files);
   return dataResponse({...library,examples,local,site:storage.site,github:github?await github.status():null});
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==u.origin||request.headers.get('X-After-Hours')!=='studio')return result('Not allowed','text/plain',403);
  if(path==='api/interactives'&&storage.saveCatalog){
   const {revision,items}=await request.json();
   if(typeof revision!=='string'||!/^(?:new|[a-f0-9]{32,64})$/i.test(revision))return result('Invalid revision.','text/plain',400);
   try{checkCatalog(items)}catch(error){return result(error.message,'text/plain',400)}
   const next=await storage.saveCatalog(revision,items);
   if(!next)return result('Library changed in another tab. Reopen Interactive and try again.','text/plain',409);
   return dataResponse({revision:next})
  }
  if(path==='api/recovery'&&storage.recoveries){
   const {op,id,post,revision}=await request.json();
   if(op==='list')return dataResponse((await storage.recoveries()).sort((a,b)=>b.time-a.time));
   if(typeof id!=='string'||!/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/.test(id))return result('Invalid recovery ID','text/plain',400);
   if(op==='get'){
    const copy=await storage.recover(id);
    return copy?dataResponse(copy):result('Copy no longer available','text/plain',404)
   }
   if(op==='put'){
    // An incomplete draft is valid here. This store has no path into publication.
    if(!post||typeof post.name!=='string'||typeof post.body!=='string'||typeof revision!=='string'||JSON.stringify(post).length>1000000)return result('Cannot save this recovery copy','text/plain',400);
    await storage.checkpoint(id,{post,revision})
   }else if(op==='remove')await storage.checkpoint(id,null);
   else return result('Invalid recovery action','text/plain',400);
   return dataResponse({ok:true})
  }
  if(path==='api/github'&&github)return dataResponse(await github.action(await request.json(),u.origin));
  if(path==='api/upload'){
   const ext={'application/vnd.after-hours.visual+json':'viz.json','video/mp4':'mp4','video/webm':'webm','model/gltf-binary':'glb','image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/avif':'avif','image/webp':'webp'}[request.headers.get('Content-Type')];
   if(typeof ext!=='string')return result('Unsupported media','text/plain',400);
   let buf=await request.arrayBuffer(),visual;
   if(buf.byteLength>15000000)return result('Maximum image size is 15 MB.','text/plain',400);
   try{
    const type=request.headers.get('Content-Type');
    if(type.startsWith('image/'))buf=cleanImage(type,buf).buffer;
    else if(ext==='viz.json')visual=visualFile(buf);
    else validateMedia(ext,buf)
   }catch(e){return result(e.message,'text/plain',400)}
   const label=visual?visual.name.replace(/\.html?$/i,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,50)+'-':'';
   const name='images/'+label+crypto.randomUUID()+'.'+ext;
   await storage.put(name,buf);return dataResponse({path:name})
  }
  if(path==='api/library'){
   const action=await request.json();const old=await storage.read();
   const slug=action.kind==='save'?action.post.slug:action.slug;
   const wasLive=Object.hasOwn(old.posts,slug)&&!parsePost(old.posts[slug],slug+'.md').draft;
   const shouldPush=github&&(action.kind==='profile'||wasLive||(action.kind==='save'&&action.post.draft===false));
   const revision=await storage.write(old,action);
   let delivery=null;
   if(shouldPush){
    try{delivery=await github.sync()}catch(err){delivery={error:err.message}}
   }
   return dataResponse({revision,delivery})
  }
  if(path==='api/preview'){
   const post=await request.json();validateEntry(post);post.draft=false;
   const d=transform({author:post.author,avatar:post.avatar,portrait:post.portrait,links:post.links,bio:post.bio,entries:[post]},'/',{preview:true});d.preview=true;d.initial=post.slug;
   d.previewID=crypto.randomUUID();
   const preview=result(page(d,'posts/'+post.slug+'/',u.origin+'/'),'text/html; charset=utf-8');
   preview.headers.set('X-Preview-ID',d.previewID);
   return preview
  }
  return result('Not found','text/plain',404);
 }
 if(!['GET','HEAD'].includes(request.method))return result('Not allowed','text/plain',405);
 if(path==='favicon.ico')return Response.redirect(u.origin+'/assets/mark.svg',302);
 const library=fromFiles(await storage.read());
 if(isMedia(path)){
  if(!authorized&&!isPublicImage(library,path))return result('Not found','text/plain',404);
  const file=await storage.get(path);
  if(!file)return result('Not found','text/plain',404);
  if(!/\.(mp4|webm)$/i.test(path))return result(file,fileType(path),200,'private, max-age=3600');
  // Serve single ranges for mobile video clients, also on the local disk adapter.
  const data=await new Response(file).arrayBuffer(),size=data.byteLength;
  const range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range')||'');
  let start=0,end=size-1;
  if(range){
   start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]));
   if(range[1]&&range[2])end=Math.min(end,Number(range[2]));
   if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  }
  const resp=result(request.method==='HEAD'?null:new Uint8Array(data,start,end-start+1),fileType(path),range?206:200);
  resp.headers.set('Accept-Ranges','bytes');resp.headers.set('Content-Length',String(end-start+1));
  if(range)resp.headers.set('Content-Range','bytes '+start+'-'+end+'/'+size);
  return resp;
 }
 // The feed always follows published posts, including while the reader shows examples.
 if(path==='feed.xml')return result(rss(transform(library,'/'),u.origin+'/'),'application/rss+xml; charset=utf-8');
 const demo=exampleCatalog&&u.searchParams.get('examples')==='1';
 const d=transform(demo?{...library,entries:[]}:library,'/',{editor:authorized,examples:exampleCatalog});
 if(path&&!d.posts.some(p=>path==='posts/'+p.slug+'/')&&!groups.some(g=>path==='collections/'+g.toLowerCase()+'/')){
  if(!path.endsWith('/')&&/^(posts|collections)\/[a-z0-9-]+$/.test(path))return Response.redirect(u.href.replace(u.pathname,u.pathname+'/'),301);
  return result('Page not found.','text/plain',404);
 }
 return result(page(d,path,u.origin+'/'),'text/html; charset=utf-8')
}
const service={
 // Expired posts are already inaccessible. Discard their text even if Studio
 // stays idle. A simultaneous owner save wins and retries cleanup on write.
 async scheduled(event,env){
  const {etag,...files}=await storeFor(env.BUCKET).read();
  if(etag&&expireTrash(files,Date.now())){
   await env.BUCKET.put('journal/files.json',JSON.stringify(files),{onlyIf:{etagMatches:etag}})
  }
 },
 async fetch(req,env){
  const owner=await studioOwner(req,env);
  if(!owner)return result('Owner sign-in required.','text/plain',403);
  const api=new URL(req.url).pathname.startsWith('/api/');
  try{
   const storage=storeFor(env.BUCKET);
   const site=new URL(env.BLOG_URL||'https://hyvvs.github.io/blog/');
   if(site.protocol!=='https:'||site.username||site.password)throw Error('Check BLOG_URL.');
   storage.site=site.href.replace(/\/?$/,'/');
   const response=await handle(req,storage,true,false,githubPublisher(env,owner,storage));
   const headers=new Headers(response.headers);
   headers.set('Cache-Control','private, no-store');
   headers.set('Referrer-Policy','no-referrer');
   headers.set('X-Frame-Options','SAMEORIGIN');
   headers.set('Content-Security-Policy',"frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self' https://github.com");
   headers.set('X-Robots-Tag','noindex, nofollow');
   return new Response(response.body,{status:response.status,headers});
  }catch(err){
   return result(api?err.message.slice(0,240):'Could not load this page.','text/plain',api?409:500);
  }
 }
};
