import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {engine,root,read,bundle} from './bundle.mjs';
import {disk} from './disk.mjs';
const lib=await engine();
const sample={g:0,name:'A field note',date:'2025-02-10',slug:'a-note',body:'I tested a lens.\n\n## Testing\n\n| Test | Time |\n| -- | -- |\n| A | 20 |\n\n```js\nlet a=3\n```',draft:true,note:'Repeat twice.',image:'images/test.png'};
function temporary(t){
 const dir=fs.mkdtempSync(path.join(root,'.private-test-'));
 fs.mkdirSync(dir+'/content');fs.writeFileSync(dir+'/content/profile.json','{"author":"Test","bio":""}');
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return {dir,db:disk(lib,dir)}
}
function request(p,data){return new Request('https://journal.test/'+p,data?{method:'POST',body:JSON.stringify(data),headers:{Origin:'https://journal.test','X-After-Hours':'studio'}}:{})}
test('Markdown round-trips and the article supports tables and code',()=>{
 const p=lib.parsePost(lib.writePost(sample),'a-note.md');assert.equal(p.body,sample.body);
 const data=lib.transform({entries:[{...p,draft:false}]},'/blog/');
 assert.match(data.posts[0].html,/<table>/);assert.match(data.posts[0].html,/<pre>/);
 assert.equal(data.pics['pic-a-note'][0],'/blog/images/test.png');
 assert.equal(data.posts[0].dek,'I tested a lens.');assert.ok(!data.posts[0].html.includes('I tested a lens.'));
 const plain=lib.parsePost('---\ntitle: Hello\ncollection: Studies\ndate: 2020-01-03\n---\n\nNew note','hello.md');
 assert.equal(plain.slug,'hello');assert.equal(plain.g,2)
});
test('Studio, preview and reader scripts compile',async t=>{
 const {db}=temporary(t);
 for(const p of ['studio/','']){
  const page=await (await lib.handle(request(p),db,true)).text();
  for(const [,script] of page.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
  assert.ok(!page.includes('@@'));
 }
 new Function(read('theme/app.js'));
 const preview=await (await lib.handle(request('api/preview',sample),db,true)).text();
 assert.match(preview,/A field note/);assert.match(preview,/application\/json/);
});
test('Private editing, publish, retitle, draft, future and delete',async t=>{
 const {db,dir}=temporary(t);
 const save=async(p,original)=>{const a=await lib.handle(request('api/library',{kind:'save',revision:db.read().revision,post:p,original}),db,true);assert.equal(a.status,200)};
 const get=async p=>await (await lib.handle(request(p),db,false)).text();
 await db.put('images/test.png',new Uint8Array([0,1]));
 await save(sample);assert.ok(fs.existsSync(dir+'/.private/drafts/a-note.md'));
 assert.doesNotMatch(await get(''),/A field note/);assert.equal((await lib.handle(request('images/test.png'),db,false)).status,404);
 for(const p of ['studio/','api/library','api/preview'])assert.equal((await lib.handle(request(p),db,false)).status,403);
 await save({...sample,draft:false},sample.slug);assert.ok(fs.existsSync(dir+'/content/posts/a-note.md'));
 assert.match(await get('posts/a-note/'),/A field note/);assert.match(await get('feed.xml'),/A field note/);
 assert.equal((await lib.handle(request('images/test.png'),db,false)).status,200);
 await save({...sample,draft:false,name:'Changed title'},sample.slug);
 assert.match(await get('posts/a-note/'),/Changed title/);
 await save({...sample,draft:false,date:'2099-12-31'},sample.slug);
 assert.doesNotMatch(await get('feed.xml'),/A field note/);
 await save(sample,sample.slug);
 assert.doesNotMatch(await get(''),/A field note/);
 await db.write(db.read(),{kind:'remove',slug:sample.slug,revision:db.read().revision});assert.equal(Object.keys(db.read().posts).length,0);
});
test('Long text, changing collections, many entries, one unillustrated line',()=>{
 const entries=Array.from({length:66},(_,n)=>({...sample,g:n%4,draft:false,image:'',name:'long'.repeat(30),slug:'note-'+n,body:'One short line.'}));
 const d=lib.transform({entries},'/');assert.equal(d.posts.length,66);assert.equal(d.posts[0].id,'none');assert.equal(d.posts[0].html,'');assert.equal(d.posts[0].dek,'One short line.');
 assert.match(lib.page(d,'','https://journal.test/'),/posts\/note-65/);
});
test('Owner workspace persistence and conflict detection',async()=>{
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 const files=new Map(),env={BUCKET:{async get(key){return files.get(key)},async put(k,v){const value={text:()=>v,json:()=>JSON.parse(v),etag:'1'};files.set(k,value);return value}}};
 async function run(p,body=null,user='a'){const r=request(p,body);if(user)r.headers.set('oai-authenticated-user-id',user);return worker.fetch(r,env)}
 assert.equal((await run('studio/')).status,200);
 assert.equal((await run('studio/',null,'b')).status,403);
 const a={kind:'save',post:{...sample,draft:false},revision:'new'};
 assert.equal((await run('api/library',a)).status,200);
 assert.equal((await run('api/library',a)).status,409);
 assert.equal((await (await run('api/library')).json()).entries[0].slug,'a-note');
 assert.match(await (await run('posts/a-note/',null,'')).text(),/A field note/);
});
test('Local Git review excludes drafts and refuses stale approvals',async t=>{
 const {db,dir}=temporary(t);const {publisher}=await import('./publish.mjs');
 const calls=[];
 const mock=async(cmd,args)=>{
  const key=args.join(' ');calls.push(key);
  const stdout={'remote get-url --push origin':'git@github.com:hyvvs/blog.git','branch --show-current':'main','rev-parse HEAD':'abc','rev-parse origin/main':'abc'}[key]??(args[0]==='status'?'?? content/posts/a-note.md\0?? content/images/private.png\0':'');
  return {stdout}
 };
 const run=publisher(dir,db,lib,mock);
 const save=post=>db.write(db.read(),{kind:'save',revision:db.read().revision,post,original:post.slug});
 save(sample);assert.equal((await run({kind:'review'})).items.length,0);
 save({...sample,draft:false});const plan=await run({kind:'review'});
 assert.equal(plan.items.length,1);assert.equal(plan.items[0].path,'content/posts/a-note.md');
 save({...sample,draft:false,name:'Revised'});
 await assert.rejects(run({kind:'push',token:plan.token}),/review changed/);
 assert.equal(calls.some(x=>x.startsWith('push ')),false);
 const next=await run({kind:'review'});await run({kind:'push',token:next.token});
 assert.equal(calls.at(-1),'push origin HEAD:refs/heads/main');
});
test('Profile links persist across edits and are validated before publication',t=>{
 const {db}=temporary(t),old=db.read();
 db.write(old,{kind:'profile',revision:old.revision,author:'Test',bio:'About',links:['https://github.com/hyvvs']});
 const saved=db.read();
 assert.deepEqual(lib.transform(lib.fromFiles(saved),'/').links,['https://github.com/hyvvs']);
 assert.throws(()=>db.write(saved,{kind:'profile',revision:saved.revision,links:['file:///private']}),/HTTPS/);
 assert.equal(db.read().revision,saved.revision);
});
