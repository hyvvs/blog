// The same handler serves the private deployment and the local Markdown checkout.
const types={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',svg:'image/svg+xml',css:'text/css',ttf:'font/ttf',js:'application/javascript',xml:'application/rss+xml'};
const fileType=key=>types[key.split('.').pop().toLowerCase()]||'application/octet-stream';
const result=(content,type='text/plain',status=200,cache='private, no-store')=>new Response(content,{status,headers:{'Content-Type':type,'Cache-Control':cache,'X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'}});
const dataResponse=data=>result(JSON.stringify(data),'application/json');
const bytes=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
function validateEntry(p){
 if(!safeSlug.test(p.slug)||!Number.isInteger(p.g)||!groups[p.g])throw Error('Choose a valid collection and a lowercase link.');
 for(const k of ['name','body','date','slug','note','dek','image','alt','credit','source','demo','repo'])if(typeof (p[k]??'')!=='string')throw Error('Invalid '+k);
 if(!p.name.trim()||!p.body.trim()||!/^\d{4}-\d\d-\d\d$/.test(p.date)||!Number.isFinite(Date.parse(p.date)))throw Error('Add a title, body and date.');
 if(p.image&&!pictureURL(p.image,'/'))throw Error('Use an uploaded lead image or HTTPS URL.');
 if(p.body.length>750000)throw Error('This post is too large. Upload images separately.');
}
function fromFiles(files){
 return {author:files.author,links:profileLinks(files.links),bio:files.bio,revision:files.revision,entries:Object.entries(files.posts).map(([name,value])=>parsePost(value,name+'.md')).sort((a,b)=>b.date.localeCompare(a.date))};
}
function applyAction(files,action){
 if(action.revision!==files.revision)throw Error('Your library changed. Back up your draft and reload before saving.');
 if(action.kind==='profile'){
   files.links=profileLinks(action.links);files.author=String(action.author||'').trim().slice(0,60)||'hyvvs';files.bio=String(action.bio||'').trim().slice(0,360);
 }else if(action.kind==='remove'){
   if(!safeSlug.test(action.slug)||!Object.hasOwn(files.posts,action.slug))throw Error('Post not found.');
   delete files.posts[action.slug];
 }else if(action.kind==='save'){
   const p=action.post;validateEntry(p);
   if(action.original&&action.original!==p.slug)throw Error('Published links are permanent.');
   if(!action.original&&Object.hasOwn(files.posts,p.slug))throw Error('This link is already in use. Choose another.');
   Object.defineProperty(files.posts,p.slug,{enumerable:true,configurable:true,writable:true,value:writePost(p)});
 }else throw Error('Unknown action.');
 files.revision=crypto.randomUUID();
 return files;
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
  get:async name=>(await bucket.get('journal/'+name))?.body
 };
}
function isPublicImage(data,path){
 return publicImages(data).has(path);
}
async function handle(request,storage,authorized,local=false,github=null,exampleCatalog=authorized?examples:null){
 const u=new URL(request.url),path=u.pathname.slice(1);
 if(path.startsWith('assets/')||path.startsWith('samples/')){
  if(!Object.hasOwn(resources,path)||(!exampleCatalog&&path.startsWith('samples/')))return result('Not found','text/plain',404);
  const a=resources[path];return result(a.bin?bytes(a.text):a.text,fileType(path),200,'private, max-age=600');
 }
 if(path.startsWith('studio')||path.startsWith('api/')){
  if(!authorized)return result('Owner sign-in required.','text/plain',403);
  if(path==='studio')return Response.redirect(u.origin+'/studio/',302);
  if(path==='studio/')return result(studio,'text/html; charset=utf-8');
  if(path==='api/library'&&request.method==='GET'){
   const files=await storage.read();return dataResponse({...fromFiles(files),examples:examples,local,github:github?await github.status():null});
  }
  if(request.method!=='POST'||request.headers.get('Origin')!==u.origin||request.headers.get('X-After-Hours')!=='studio')return result('Not allowed','text/plain',403);
  if(path==='api/github'&&github)return dataResponse(await github.action(await request.json(),u.origin));
  if(path==='api/upload'){
   const ext={'image/jpeg':'jpg','image/png':'png','image/gif':'gif','image/avif':'avif','image/webp':'webp'}[request.headers.get('Content-Type')];
   if(!ext)return result('Unsupported image','text/plain',400);
   const buf=await request.arrayBuffer();
   if(buf.byteLength>15000000)return result('Maximum image size is 15 MB.','text/plain',400);
   const name='images/'+crypto.randomUUID()+'.'+ext;
   await storage.put(name,buf);return dataResponse({path:name})
  }
  if(path==='api/library'){
   const action=await request.json();const old=await storage.read();
   const wasLive=Object.hasOwn(old.posts,action.slug||action.post?.slug)&&!parsePost(old.posts[action.slug||action.post?.slug],'old.md').draft;
   const shouldPush=github&&(action.kind==='profile'||wasLive||action.post?.draft===false);
   const revision=await storage.write(old,action);
   let delivery=null;
   if(shouldPush){
    try{delivery=await github.sync()}catch(err){delivery={error:err.message}}
   }
   return dataResponse({revision,delivery})
  }
  if(path==='api/preview'){
   const post=await request.json();validateEntry(post);post.draft=false;
   const d=transform({author:post.author,links:post.links,bio:post.bio,entries:[post]},'/',{preview:true});d.preview=true;d.initial=post.slug;
   return result(page(d,'posts/'+post.slug+'/',u.origin+'/'),'text/html; charset=utf-8')
  }
  return result('Not found','text/plain',404);
 }
 if(!['GET','HEAD'].includes(request.method))return result('Not allowed','text/plain',405);
 if(path==='favicon.ico')return Response.redirect(u.origin+'/assets/mark.svg',302);
 const library=fromFiles(await storage.read());
 if(imagePath.test(path)){
  if(!authorized&&!isPublicImage(library,path))return result('Not found','text/plain',404);
  const file=await storage.get(path);return file?result(file,fileType(path),200,'private, max-age=3600'):result('Not found','text/plain',404);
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
 async fetch(req,env){
  try{
   const user=req.headers.get('oai-authenticated-user-id');
   // Provision the owner on the first private Studio visit. The Site is owner-only.
   let owner=(await env.BUCKET.get('journal/owner'))?.text();
   owner=await owner;
   if(!owner&&user&&new URL(req.url).pathname==='/studio/'){
    await env.BUCKET.put('journal/owner',user,{onlyIf:{etagDoesNotMatch:'*'}});
    owner=await (await env.BUCKET.get('journal/owner'))?.text();
   }
   const editing=Boolean(user&&owner===user);
   const landing=Boolean(user&&!owner&&req.method==='GET'&&!/^\/(studio|api)/.test(new URL(req.url).pathname));
   const storage=storeFor(env.BUCKET);
   // The private Site supplies the built-in catalog to readers independently of
   // Studio access. Only the editor may open private files or publishing APIs.
   return await handle(req,storage,editing||landing,false,editing?githubPublisher(env,user,storage):null,examples)
  }catch(err){
   const api=new URL(req.url).pathname.startsWith('/api/');
   if(!api)console.error(err.message);
   return result(api?err.message:'Could not load this page.','text/plain',api?409:500);
  }
 }
};
