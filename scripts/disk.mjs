import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {root} from './bundle.mjs';
export function disk(engine,dir=root){
 const base=path.join(dir,'content'),priv=path.join(dir,'.private');
 const pathOf=(name,draft)=>path.join(draft?path.join(priv,'drafts'):path.join(base,'posts'),name+'.md');
 const media=(name,live)=>path.join(live?base:priv,name);
 const permitted=engine.isMedia;
 const write=(file,raw)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',raw);fs.renameSync(file+'.tmp',file)};
 const indexPath=path.join(priv,'post-index.json');
 const read=()=>{
  const profile=JSON.parse(fs.readFileSync(path.join(base,'profile.json'),'utf8'));
  const posts=Object.create(null);
  for(const d of [false,true]){
   const folder=path.dirname(pathOf('x',d));if(!fs.existsSync(folder))continue;
   for(const name of fs.readdirSync(folder).sort().filter(f=>/^[a-z0-9-]+\.md$/.test(f))){
    const raw=fs.readFileSync(path.join(folder,name),'utf8'),p=engine.parsePost(raw,name);
    if(p.slug+'.md'!==name||Object.hasOwn(posts,p.slug))throw Error('Use a unique filename matching the slug: '+name);
    posts[p.slug]=d?engine.writePost({...p,draft:true}):raw
   }
  }
  const {modified={},shelf={}}=fs.existsSync(indexPath)?JSON.parse(fs.readFileSync(indexPath,'utf8')):{};
  for(const name of Object.keys(shelf))if(Object.hasOwn(posts,name))throw Error('A private archive or trash entry already has the link '+name+'. Resolve the duplicate before publishing.');
  return {...profile,posts,modified,shelf,revision:createHash('sha256').update(JSON.stringify([profile,posts,modified,shelf])).digest('hex')};
 };
 const recovery=path.join(priv,'recovery');
 const copyFile=id=>path.join(recovery,id+'.json');
 const catalogPath=path.join(priv,'interactives.json');
 const catalog=()=>{
  if(!fs.existsSync(catalogPath))return {revision:'new',items:{}};
  const text=fs.readFileSync(catalogPath,'utf8');
  return {revision:createHash('sha256').update(text).digest('hex'),items:JSON.parse(text)}
 };
 return {read,catalog,
 saveCatalog(revision,items){
  if(catalog().revision!==revision)return;
  write(catalogPath,JSON.stringify(items));
  return catalog().revision
 },
 media(cursor){
  const files=new Map();
  for(const folder of [priv,base]){
   const dir=path.join(folder,'images');if(!fs.existsSync(dir))continue;
   for(const file of fs.readdirSync(dir)){
    const name='images/'+file;
    if(permitted(name))files.set(name,{path:name,size:fs.statSync(path.join(dir,file)).size})
   }
  }
  const start=Number(cursor)||0,list=[...files.values()];
  return {items:list.slice(start,start+50),next:start+50<list.length?String(start+50):''}
 },
 recoveries(){
  if(!fs.existsSync(recovery))return [];
  return fs.readdirSync(recovery).filter(name=>/^[a-f0-9-]+\.json$/.test(name)).map(name=>{
   const id=name.slice(0,-5);
   return {id,time:fs.statSync(copyFile(id)).mtimeMs,title:this.recover(id).post.name.slice(0,70)}
  })
 },
 recover(id){if(fs.existsSync(copyFile(id)))return JSON.parse(fs.readFileSync(copyFile(id),'utf8'))},
 checkpoint(id,entry){
  if(entry)write(copyFile(id),JSON.stringify(entry));
  else fs.rmSync(copyFile(id),{force:true})
 },
 write(old,action){
  const before=read();
  if(before.revision!==old.revision)throw Error('File changed. Refresh first.');
  const next=engine.applyAction(old,action);
  if(action.kind==='profile'){
   for(const name of new Set([next.avatar,next.portrait?.original].filter(Boolean))){
    const src=media(name,false),dest=media(name,true);
    if(fs.existsSync(src))write(dest,fs.readFileSync(src));
    else if(!fs.existsSync(dest))throw Error('Missing profile photo. Choose it again.');
   }
   write(path.join(base,'profile.json'),JSON.stringify({author:next.author,bio:next.bio,links:next.links,avatar:next.avatar||undefined,portrait:next.portrait},null,2)+'\n');
  }else{
   const key=action.kind==='save'?action.post.slug:action.slug;
   const held=Object.hasOwn(next.shelf,key);
   if(!held){
    const p=engine.parsePost(next.posts[key],key+'.md');
    if(!p.draft)for(const m of engine.postImages(p)){
     if(permitted(m)&&fs.existsSync(media(m,false)))write(media(m,true),fs.readFileSync(media(m,false)))
    }
    write(pathOf(key,p.draft),next.posts[key]);
    fs.rmSync(pathOf(key,!p.draft),{force:true})
   }
  }
  // Persist the private copy before withdrawing either Markdown file.
  write(indexPath,JSON.stringify({modified:next.modified,shelf:next.shelf}));
  if(action.kind==='archive'||action.kind==='remove'){
   for(const d of [true,false])fs.rmSync(pathOf(action.slug,d),{force:true})
  }
  return read().revision;
 },get(name){if(!permitted(name))return;for(const pub of [true,false])if(fs.existsSync(media(name,pub)))return fs.readFileSync(media(name,pub))},
 put(name,buf){if(!permitted(name))throw Error('Invalid image.');write(media(name,false),new Uint8Array(buf))}
 };
}
