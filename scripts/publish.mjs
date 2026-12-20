// Local Studio only. Requests can select a reviewed change set, never a Git command.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,lstatSync} from 'node:fs';
import {join} from 'node:path';
const run=promisify(execFile);
const digest=x=>createHash('sha256').update(x).digest('hex');
const isEntry=/^content\/posts\/[a-z0-9-]+\.md$/;
const isImage=/^content\/images\/[a-zA-Z0-9_.-]+\.(?:png|jpe?g|gif|webp|avif|glb|mp4|webm|viz\.json)$/i;
export function publisher(root,storage,lib,execute=run){
 let busy=false;
 async function git(...args){
  const res=await execute('git',args,{cwd:root,env:{...process.env,GIT_TERMINAL_PROMPT:'0'},timeout:60000,maxBuffer:2097152});
  return res.stdout.trimEnd();
 }
 async function review(){
  const url=await git('remote','get-url','--push','origin');
  if(!/^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)hyvvs\/blog(?:\.git)?\/?$/i.test(url))
   throw Error('Open the hyvvs/blog checkout with its GitHub origin to publish.');
  if(await git('branch','--show-current')!=='main')throw Error('Switch to main first.');
  if(await git('diff','--cached','--name-only'))throw Error('Finish your existing staged Git changes first.');
  const head=await git('rev-parse','HEAD');
  if(head!==await git('rev-parse','origin/main'))throw Error('Sync your local commits with origin/main first.');
  const index=lib.fromFiles(storage.read()),images=lib.publicImages(index);
  const files=(await git('status','--porcelain=v1','-z','--untracked-files=all','--','content')).split('\0').filter(Boolean);
  const items=[];
  for(const record of files){
   const path=record.slice(3),code=record.slice(0,2);
   if(![' M',' D','??'].includes(code))throw Error('Review conflicting or renamed files in Git first.');
   if(path!=='content/profile.json'&&!isEntry.test(path)&&!isImage.test(path))continue;
   const full=join(root,path),present=existsSync(full);
   if(!present&&code!==' D')continue;
   if(present&&!lstatSync(full).isFile())throw Error('Only regular content files can be published.');
   if(isImage.test(path)&&present&&!images.has(path.slice(8)))continue;
   if(isEntry.test(path)&&present){
    const p=index.entries.find(p=>'content/posts/'+p.slug+'.md'===path);
    if(!p||p.draft||p.date>new Date().toISOString().slice(0,10))continue;
    lib.validateEntry(p)
   }
   items.push({path,change:present?(code==='??'?'Add':'Update'):'Remove',hash:present?digest(readFileSync(full)):''})
  }
  return {items,token:digest(JSON.stringify([head,items]))}
 }
 return async function publish(action){
  if(busy)throw Error('A publish is in progress.');
  busy=true;
  try{
   const plan=await review();
   if(action.kind==='review')return plan;
   if(action.kind!=='push'||action.token!==plan.token||!plan.items.length)throw Error('The review changed. Review the files again.');
   const files=plan.items.map(x=>x.path);
   await git('add','--',...files);
   try{await git('commit','--only','-m','Publish After Hours content','--',...files)}
   catch{throw Error('Commit failed. Your files are staged. Check your Git name and email and finish the commit in Git.')}
   try{await git('push','origin','HEAD:refs/heads/main')}
   catch{throw Error('Committed locally. Check your GitHub login and sync main, then run git push origin main.')}
   return {published:files.length}
  }finally{busy=false}
 }
}
