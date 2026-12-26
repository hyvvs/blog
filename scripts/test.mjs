import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {engine,root,read,bundle} from './bundle.mjs';
import {disk} from './disk.mjs';
const lib=await engine();
test('HTML modes opt in on the document root only and match the Studio prompt',()=>{
 const modes=new Function(read('theme/visual-frame.js')+';return visualModes')();
 const prompt=new Function(read('studio/interactives.js')+';return modePrompt()')();
 const marker='data-after-hours-modes="1"';
 for(const key of [marker,'after-hours-view','cover','data-ah-controls','one quiet row','Explore + only if explicitly requested','Escape','Reset'])assert.ok(prompt.includes(key),key);
 assert.ok(modes('<!doctype html>\n<!-- file --> <html lang="en" '+marker+'>'));
 assert.ok(modes("<html data-after-hours-modes = '1'>"));
 for(const input of ['<html>','<html data-after-hours-modes="2">','<html><p '+marker+'>','<!-- <html '+marker+'> --><html>','<html><script>const text=\'<html '+marker+'>\'</script>'])assert.equal(modes(input),false);
});
test('switching article and cover only remounts mode-aware HTML and keeps it isolated',async()=>{
 const stub=()=>({setAttribute(){},remove(){},get outerHTML(){return this.srcdoc}});
 const document={createElement:stub};
 for(const opt of [false,true]){
  const item={html:opt?'<html data-after-hours-modes="1"></html>':'<html></html>'};
  let own=0,loads=0;
  const frames=[],controller=new AbortController();
  const mount=new Function('document','fetch','visualFile',read('theme/visual-frame.js')+';return mountVisual')(document,async()=>{loads++;return {ok:true,arrayBuffer:async()=>item}},x=>x);
  const api=mount({prepend:f=>{if(f.srcdoc)frames.push(f)}},'file','Chart',controller.signal,null,()=>own++);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(own,Number(opt));assert.equal(frames.length,1);assert.equal(frames[0].inert,true);
  assert.equal(frames[0].srcdoc.includes('content="cover"'),opt);
  api.display(true);api.display(true);
  assert.equal(frames.length,opt?2:1);assert.equal(frames.at(-1).inert,false);
  assert.equal(frames.at(-1).srcdoc.includes('content="article"'),opt);
  assert.ok(frames.at(-1).srcdoc.includes("connect-src 'none'"));
  api.display(false);assert.equal(frames.length,opt?3:1);assert.equal(loads,1);
  controller.abort();api.reset();assert.equal(frames.length,opt?3:1)
 }
});

test('HTML theme declarations only count on the root and media opt out of blanket filters',()=>{
 const theme=new Function(read('theme/visual-frame.js')+';return visualTheme')();
 const attr='data-after-hours-theme="1"';
 assert.deepEqual(theme('<!doctype html><!-- title --><html '+attr+'>'),{native:true,media:false});
 for(const input of ['<html><body '+attr+'>','<!-- <html '+attr+'> --><html>','<html data-after-hours-theme="2">'])
  assert.equal(theme(input).native,false);
 for(const tag of ['<img src="data:image/jpeg;base64,abc">','<video>','<image href="data:image/gif;base64,abc"/>','new Image()','url(data:image/webp;base64,abc)'])
  assert.equal(theme('<html>'+tag+'</html>').media,true);
 const prompt=new Function(read('studio/interactives.js')+';return modePrompt()')();
 for(const word of ['#f8f8f5','#151616','4.5:1','3:1','GIFs','data-after-hours-theme'])assert.ok(prompt.includes(word));
 const style={},doc={head:{append(){}},createElement:()=>style,documentElement:{dataset:{}},body:{}};
 const handlers={};
 const start=new Function('document','addEventListener',read('theme/visual-frame.js')+';return visualAppearance')(doc,(key,fn)=>handlers[key]=fn);
 start('light',true);handlers.DOMContentLoaded();assert.equal(style.textContent,'')
});
test('Studio checks use isolated previews and relay one fixed status only from the actual child',()=>{
 const child={},log=[],listeners=new Map();
 const relay=new Function('parent','frames','addEventListener','removeEventListener',
  read('studio/theme-check.js')+';return relayArtworkCheck')({postMessage:value=>log.push(value)},[child],
   (key,fn)=>listeners.set(key,fn),key=>listeners.delete(key));
 relay();
 const tell=(source,data)=>listeners.get('message')?.({source,data});
 tell({},'art:ready');tell(child,{});tell(child,'art:ready <markup>');tell(child,'ah:dark');
 assert.deepEqual(log,[]);tell(child,'art:blank');tell(child,'art:ready');assert.deepEqual(log,['art:blank']);
 const createElement=()=>({setAttribute(){},get outerHTML(){return this.srcdoc}});
 const frame=new Function('document',read('theme/visual-frame.js')+';return visualFrame')({createElement});
 const item={html:'<html><canvas></canvas></html>'};
 const check=frame(item,'test',false,{theme:'light',probe:'testProbe',relay:'testRelay'}).srcdoc;
 assert.match(check,/testProbe/);assert.match(check,/testRelay/);assert.match(check,/connect-src 'none'/);
 assert.doesNotMatch(frame(item,'test').srcdoc,/testProbe|testRelay|art:ready/);
 assert.doesNotMatch(lib.resources['assets/leads.js'].text,/inspectArtwork|relayArtworkCheck/)
});
const sample={g:0,name:'A field note',date:'2025-02-10',slug:'a-note',body:'I tested a lens.\n\n## Testing\n\n| Test | Time |\n| -- | -- |\n| A | 20 |\n\n```js\nlet a=3\n```',draft:true,note:'Repeat twice.',image:'images/test.png'};
// Tiny synthetic 3 x 2 fixtures, no personal data. Compare encoded payloads
// independently of the cleaner, including orientation and animation controls.
const privacyFixtures={
 "jpeg": "/9j/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAACAAMDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFAEBAAAAAAAAAAAAAAAAAAAAAf/EABQRAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhEDEQA/AIIAh//Z",
 "webp": "UklGRkoAAABXRUJQVlA4WAoAAAAQAAAAAgAAAQAAQUxQSAcAAAAAf39/gIB/AFZQOCAcAAAAUAEAnQEqAwACAAFAJiWkAAQzgAD+7z0ulmAAAA==",
 "gif": "R0lGODlhAwACAIAAAExpcaOlpyH5BAUAAAAALAAAAAADAAIAAAIDhBNQADs=",
 "avif": "AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAAXBtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAADRpbG9jAAAAAERAAAIAAQAAAAABlAABAAAAAAAAAB8AAgAAAAABswABAAAAAAAAABEAAAA4aWluZgAAAAAAAgAAABVpbmZlAgAAAAABAABhdjAxAAAAABVpbmZlAgAAAAACAABhdjAxAAAAAA5waXRtAAAAAAABAAAAr2lwcnAAAACKaXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAMAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAcAAAAAA5waXhpAAAAAAEIAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAdaXBtYQAAAAAAAAACAAEDgQIDAAIEhAIFhgAAABppcmVmAAAAAAAAAA5hdXhsAAIAAQABAAAAOG1kYXQSAAoIOAQrSAhoNIAyERlCYwTAADQAAJBAyRxgjotoEgAKBRgEKwqAMgYYAAABQA8=",
 "png": "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAYAAACddGYaAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAHElEQVQImWNYsmxF/ZIly+pBNMPipcsbQBjEAQC/WQ6f5bkWTgAAAABJRU5ErkJggg=="
};
const fixture=ext=>Buffer.from(privacyFixtures[ext],'base64');
const privateTag=Buffer.from('GPS PRIVATE_CAMERA');
const imageBytes=(...parts)=>Buffer.concat(parts.map(p=>typeof p==='string'?Buffer.from(p,'latin1'):Buffer.from(p)));
function pngLabel(png){
 const text=Buffer.from('Author\0PRIVATE_CAMERA');
 const chunk=imageBytes('tEXt',text);
 let crc=-1;
 for(const byte of chunk){
  crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
 }
 const checksum=Buffer.alloc(4);checksum.writeUInt32BE((~crc)>>>0);
 return imageBytes(png.subarray(0,33),[0,0,0,text.length],chunk,checksum,png.subarray(33))
}
function withoutDensity(png){
 const start=png.indexOf('pHYs')-4;
 return imageBytes(png.subarray(0,start),png.subarray(start+21))
}
test('Image privacy removes camera tags, text and trailing data without recompressing pixels',()=>{
 const clean=(ext,bytes)=>Buffer.from(lib.cleanImage('image/'+ext,bytes));
 const png=fixture('png'),jpeg=fixture('jpeg'),gif=fixture('gif'),webp=fixture('webp'),avif=fixture('avif');
 const jpgTag=marker=>imageBytes([255,marker,0,privateTag.length+2],privateTag);
 const comment=imageBytes([33,254,privateTag.length],privateTag,[0]);
 const loop=imageBytes([33,255,11],'NETSCAPE2.0',[3,1,3,0,0]);
 const gifWithLoop=imageBytes(gif.subarray(0,19),loop,gif.subarray(19));
 const riff=imageBytes(webp,'XMP ',[privateTag.length,0,0,0],privateTag);
 riff.writeUInt32LE(riff.length-8,4);riff[20]|=4;
 const avifTagged=imageBytes(avif,[0,0,0,8+privateTag.length],'uuid',privateTag);
 for(const [type,tagged,expected] of [
  ['png',pngLabel(png),withoutDensity(png)],
  ['jpeg',imageBytes(jpeg.subarray(0,2),jpgTag(225),jpgTag(237),jpeg.subarray(2,-2),jpgTag(254),jpeg.subarray(-2)),jpeg],
  ['gif',imageBytes(gifWithLoop.subarray(0,19),comment,gifWithLoop.subarray(19)),gifWithLoop],
  ['webp',riff,webp],
  ['avif',avifTagged,imageBytes(avif,[0,0,0,8+privateTag.length],'free',Buffer.alloc(privateTag.length))]
 ]){
  const output=clean(type,tagged);
  assert.deepEqual(output,expected,type);
  assert.deepEqual(clean(type,output),output);
  assert.ok(!output.includes(privateTag));
  if(type!=='avif')assert.deepEqual(clean(type,imageBytes(tagged,privateTag)),output)
 }
});
test('Only a minimal rotation survives a JPEG EXIF block, in either byte order',()=>{
 const jpeg=fixture('jpeg');
 for(const le of [true,false]){
  const tiff=Buffer.alloc(26);
  const put=(n,p,size=2)=>le?tiff.writeUIntLE(n,p,size):tiff.writeUIntBE(n,p,size);
  put(le?0x4949:0x4d4d,0);put(42,2);put(8,4,4);put(1,8);put(274,10);put(3,12);put(1,14,4);put(6,18);
  const meta=imageBytes('Exif\0\0',tiff,privateTag);
  const tagged=imageBytes(jpeg.subarray(0,2),[255,225,0,meta.length+2],meta,jpeg.subarray(2));
  const result=Buffer.from(lib.cleanImage('image/jpeg',tagged));
  assert.equal(result.length,jpeg.length+36);assert.equal(result.readUInt16BE(30),6);
  assert.ok(!result.includes(privateTag));assert.deepEqual(result.subarray(38),jpeg.subarray(2));
  assert.deepEqual(Buffer.from(lib.cleanImage('image/jpeg',result)),result)
 }
});
test('AVIF discards the EXIF item and GPS payload while keeping colour and alpha at their existing offsets',()=>{
 // Two AV1 items and an EXIF item sharing one mdat. The EXIF item has
 // synthetic GPS coordinates and no connection to a real photograph.
 const input=Buffer.from('AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAAaVtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAAEZpbG9jAAAAAERAAAMAAQAAAAACVwABAAAAAAAAAB8AAgAAAAACdgABAAAAAAAAABEAAwAAAAAAAAABAAAByQAAAI4AAABNaWluZgAAAAAAAwAAABVpbmZlAgAAAAABAABhdjAxAAAAABVpbmZlAgAAAAACAABhdjAxAAAAABVpbmZlAgAAAQADAABFeGlmAAAAAA5waXRtAAAAAAABAAAAr2lwcnAAAACKaXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAMAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAcAAAAAA5waXhpAAAAAAEIAAAAOGF1eEMAAAAAdXJuOm1wZWc6bXBlZ0I6Y2ljcDpzeXN0ZW1zOmF1eGlsaWFyeTphbHBoYQAAAAAdaXBtYQAAAAAAAAACAAEDgQIDAAIEhAIFhgAAAChpcmVmAAAAAAAAAA5hdXhsAAIAAQABAAAADmNkc2MAAwABAAEAAADGbWRhdAAAAAZFeGlmAABNTQAqAAAACAADAQ8AAgAAAA8AAAAyAhMAAwAAAAEAAQAAiCUABAAAAAEAAABCAAAAAFBSSVZBVEVfQ0FNRVJBAAAAAwAAAAEAAAAEAgMAAAABAAIAAAACTgAAAAACAAUAAAADAAAAbAAAAAAAAAAhAAAAAQAAAA4AAAABAAAAGAAAAAESAAoIOAQrSAhoNIAyERlCYwTAADQAAJBAyRxgjotoEgAKBRgEKwqAMgYYAAABQA8=','base64');
 const output=Buffer.from(lib.cleanImage('image/avif',input));
 const start=input.indexOf('mdat')+4,end=start+142;
 assert.ok(start>4&&input.includes('PRIVATE_CAMERA'));
 assert.ok(!output.includes('Exif')&&!output.includes('cdsc'));
 assert.deepEqual(output.subarray(start,end),Buffer.alloc(142));
 assert.deepEqual(output.subarray(end),input.subarray(end));
 assert.deepEqual(Buffer.from(lib.cleanImage('image/avif',output)),output)
});
test('Multi-picture JPEGs are stopped before dropping auxiliary rendering data',()=>{
 const jpeg=fixture('jpeg');
 const mpf=imageBytes(jpeg.subarray(0,2),[255,226,0,6],'MPF\0',jpeg.subarray(2));
 assert.throws(()=>lib.cleanImage('image/jpeg',mpf),/multi-picture JPEG/)
});
test('Image uploads reject mismatches and truncated containers before storage',async t=>{
 const {db}=temporary(t);let writes=0;
 const upload=(format,body)=>lib.handle(new Request('https://journal.test/api/upload',{method:'POST',headers:{Origin:'https://journal.test','X-After-Hours':'studio','Content-Type':'image/'+format},body}),{...db,put:()=>{writes++}},true);
 for(const ext of Object.keys(privacyFixtures)){
  const input=fixture(ext);
  for(const bad of [input.subarray(0,-1),Buffer.from('unreadable'),fixture(ext==='png'?'gif':'png')]){
   assert.equal((await upload(ext,bad)).status,400,ext)
  }
 }
 assert.equal(writes,0)
});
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
import {accessConfig,accessFetch,signedRequest,signAccess} from './test-access.mjs';
test('Owner workspace persistence and conflict detection',async t=>{
 accessFetch(t);
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 const files=new Map(),env={...accessConfig(),BUCKET:{async get(key){return files.get(key)},async put(k,v){const value={text:()=>v,json:()=>JSON.parse(v),etag:'1'};files.set(k,value);return value}}};
 async function run(p,body=null,user='owner'){return worker.fetch(await signedRequest(p,body,user),env)}
 assert.equal((await run('studio/')).status,200);
 assert.equal((await run('studio/',null,'b')).status,403);
 const a={kind:'save',post:{...sample,draft:false},revision:'new'};
 assert.equal((await run('api/library',a)).status,200);
 assert.equal((await run('api/library',a)).status,409);
 assert.equal((await (await run('api/library')).json()).entries[0].slug,'a-note');
 assert.equal((await run('posts/a-note/',null,'')).status,403);
 assert.match(await (await run('posts/a-note/')).text(),/A field note/);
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

import {createHash,generateKeyPairSync,verify,randomBytes} from 'node:crypto';
function gitMock(){
 const remote=new Map([['README.md','leave'],['content/profile.json','6c4ebb8659bd89499a100103b553c2ed0ff7b0a9']]);
 const blobs=new Map(),updates=[];
 let changes=[],head='initial';
 async function api(path,body,method){
  if(path==='/git/ref/heads/main')return {object:{sha:head}};
  if(path==='/git/commits/'+head)return {tree:{sha:'tree'}};
  if(path==='/git/trees/tree?recursive=1')return {tree:Array.from(remote,([path,sha])=>({path,sha}))};
  if(path==='/git/blobs'){
   const b=Buffer.from(body.content,body.encoding);
   const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
   blobs.set(sha,b);return {sha}
  }
  if(path==='/git/trees'){assert.equal(body.base_tree,'tree');changes=body.tree;return {sha:'updated'}}
  if(path==='/git/commits'){assert.equal(body.parents[0],head);return {sha:head+'1'}}
  if(path==='/git/refs/heads/main'){
   assert.equal(method,'PATCH');assert.equal(body.force,false);
   for(const c of changes)c.sha?remote.set(c.path,c.sha):remote.delete(c.path);
   head=body.sha;updates.push(changes);return {object:{sha:head}}
  }
  throw Error('Unexpected API '+path)
 }
 return {api,remote,updates,blobs}
}
test('Sync accepts an upgraded HTML file only when the Studio and GitHub copies agree',async()=>{
 const git=gitMock(),name='images/one.viz.json',key='content/'+name;
 const files={author:'A',posts:{'a-note':lib.writePost({...sample,image:'',asset:name,draft:false})}};
 const version=attr=>Buffer.from(JSON.stringify({name:'one.html',format:'after-hours/1',html:'<html '+attr+'>Diagram</html>'}));
 let bytes=version('');
 const sync=owned=>lib.publishTree(files,{get:()=>bytes},owned,git.api,()=>{});
 const initial=await sync({});
 bytes=version('data-after-hours-theme="1"');
 git.remote.set(key,'unrelated');
 await assert.rejects(sync(initial.owned),/changed on GitHub/);
 const id=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 git.remote.set(key,id);
 const adopted=await sync(initial.owned);
 assert.equal(adopted.changed,false);assert.equal(adopted.owned[key],id);
 assert.equal(git.updates.length,1)
});
test('Author profile photo appears in private examples, previews and static pages, with a circular initials fallback',async t=>{
 const {db,dir}=temporary(t),avatar='images/me.webp',image=Buffer.from('portrait');
 const save=photo=>db.write(db.read(),{kind:'profile',revision:db.read().revision,author:'Hayden V',bio:'',avatar:photo,links:[]});
 db.put(avatar,image);
 assert.equal((await lib.handle(request(avatar),db,false)).status,404);
 for(const invalid of ['https://unrelated.test/a.jpg','../images/private.jpg','images/x.svg','/samples/one-turn.jpg',42]){
  assert.throws(()=>save(invalid),/uploaded profile photo/);
 }
 assert.throws(()=>save('images/missing.webp'),/Missing profile photo/);
 save(avatar);
 assert.deepEqual(fs.readFileSync(path.join(dir,'content',avatar)),image);
 const profile=lib.fromFiles(db.read());
 assert.equal(profile.author,'Hayden V');assert.equal(profile.avatar,avatar);
 assert.deepEqual([...lib.publicImages(profile)],[avatar]);
 const homepage=lib.page(lib.transform(profile,'/blog/'),'','https://journal.test/blog/');
 assert.match(homepage,/Hayden V/);assert.match(homepage,/\/blog\/images\/me.webp/);
 const demo=await (await lib.handle(request('?examples=1'),db,true)).text();
 const preview=await (await lib.handle(request('api/preview',{...sample,author:'Hayden V',avatar}),db,true)).text();
 for(const html of [demo,preview]){
  assert.ok(html.includes('"avatar":"/images/me.webp"'));
  assert.ok(html.includes('"author":"Hayden V"'));
  assert.equal((html.match(/class="stamp"/g)||[]).length,2);
  assert.match(html,/<dialog id="dialog">[^]*?<button id="profilePhoto"[^>]*disabled[^>]*aria-label="Enlarge profile photo"[^>]*aria-haspopup="dialog"/);
  assert.match(html,/<dialog id="large" aria-labelledby="imageLabel">/);
  assert.equal((html.match(/id="profilePhoto"/g)||[]).length,1)
 }
 save('');
 assert.equal((await lib.handle(request(avatar),db,false)).status,404);
 assert.equal(lib.transform(lib.fromFiles(db.read()),'/blog/').avatar,'');
});
test('Profile framing stays in bounds, centred on the saved point across zoom and aspect ratios',()=>{
 const rect=new Function(read('studio/portrait.js')+'\nreturn portraitRect')();
 assert.deepEqual(rect(1200,600,{x:.5,y:.5,zoom:1}),{left:300,top:0,edge:600,x:.5,y:.5});
 assert.deepEqual(rect(600,1200,{x:1,y:0,zoom:2}),{left:300,top:0,edge:300,x:.75,y:.125});
 for(const [w,h] of [[803,401],[401,803],[512,512]])for(const zoom of [1,1.81,5]){
  for(const [x,y] of [[-1,2],[.62,.49],[2,-1]]){
   const crop=rect(w,h,{x,y,zoom});
   assert.ok(crop.left>=0&&crop.top>=0&&crop.left+crop.edge<=w+1e-8&&crop.top+crop.edge<=h+1e-8);
   const reopened=rect(w,h,{x:crop.x,y:crop.y,zoom});
   assert.ok(Math.abs(reopened.left-crop.left)<1e-8&&Math.abs(reopened.top-crop.top)<1e-8);
  }
 }
});
test('Profile saves keep the exact original for enlargement and the framed thumbnail for bylines',async t=>{
 const {db,dir}=temporary(t),avatar='images/thumb.webp',original='images/full.png';
 const portrait={original,x:.2,y:.6,zoom:2};
 const save=changes=>db.write(db.read(),{kind:'profile',revision:db.read().revision,author:'Test',avatar,...changes});
 db.put(avatar,Buffer.from('thumb'));db.put(original,Buffer.from('uncropped'));
 for(const invalid of [{x:-.2},{y:1.1},{zoom:0},{zoom:5.1},{x:'0'},{y:NaN},{original:'images/other.glb'},{original:'../private.jpg'}]){
  assert.throws(()=>save({portrait:{...portrait,...invalid}}),/profile photo/);
 }
 assert.throws(()=>save({portrait:{...portrait,original:'images/missing.png'}}),/Missing profile photo/);
 save({portrait});save({bio:'New bio'});
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'content/profile.json'))).portrait,portrait);
 const profile=lib.fromFiles(db.read()),site=lib.transform(profile,'/blog/');
 assert.deepEqual([...lib.publicImages(profile)],[avatar,original]);
 assert.equal(site.avatar,'/blog/'+avatar);assert.equal(site.originalPhoto,'/blog/'+original);
 assert.equal(await (await lib.handle(request(original),db,false)).text(),'uncropped');
 for(const route of [request('?examples=1'),request('api/preview',{...sample,avatar,portrait})]){
  const html=await (await lib.handle(route,db,true)).text();
  assert.ok(html.includes('"avatar":"/images/thumb.webp"'));
  assert.ok(html.includes('"originalPhoto":"/images/full.png"'));
 }
 save({avatar:''});
 assert.equal((await lib.handle(request(original),db,false)).status,404);
 assert.equal(lib.fromFiles(db.read()).portrait,undefined);
});
test('Reframing publishes only the new thumbnail, and preserves shared originals on removal',async()=>{
 const git=gitMock(),files={author:'Test',revision:'new',posts:{}},original='images/landscape.jpg';
 const send=owned=>lib.publishTree(files,{get:name=>Buffer.from(name)},owned,git.api,()=>{});
 const save=(avatar,zoom)=>lib.applyAction(files,{kind:'profile',revision:files.revision,author:'Test',avatar,portrait:avatar?{original,x:.4,y:.5,zoom}:null});
 save('images/first.webp',2);
 const first=await send({}),sha=git.remote.get('content/'+original);
 assert.ok(sha&&git.remote.has('content/images/first.webp'));
 save('images/next.webp',3);
 const second=await send(first.owned);
 assert.equal(git.remote.get('content/'+original),sha);
 assert.deepEqual(JSON.parse(git.blobs.get(git.remote.get('content/profile.json')).toString()).portrait,files.portrait);
 assert.ok(git.remote.has('content/images/next.webp')&&!git.remote.has('content/images/first.webp'));
 files.posts['a-note']=lib.writePost({...sample,draft:false,image:original});
 save('');
 const third=await send(second.owned);
 assert.ok(!git.remote.has('content/images/next.webp'));assert.equal(git.remote.get('content/'+original),sha);
 delete files.posts['a-note'];await send(third.owned);
 assert.ok(!git.remote.has('content/'+original));
});
test('Saving a profile can publish before the first post, with safe avatar replacement and removal',async()=>{
 const git=gitMock(),storage={get:name=>Buffer.from(name)};
 const files={author:'hyvvs',bio:'',revision:'new',posts:{secret:lib.writePost({...sample,slug:'secret'})}};
 const send=owned=>lib.publishTree(files,storage,owned,git.api,()=>{});
 assert.equal((await send({})).changed,false);
 const save=avatar=>lib.applyAction(files,{kind:'profile',revision:files.revision,author:'Hayden V',avatar,links:[]});
 save('images/first.jpg');
 const first=await send({});
 assert.deepEqual([...git.remote.keys()].sort(),['README.md','content/.studio-published','content/images/first.jpg','content/profile.json']);
 const profile=()=>JSON.parse(git.blobs.get(git.remote.get('content/profile.json')).toString());
 assert.equal(profile().author,'Hayden V');assert.equal(profile().avatar,'images/first.jpg');
 save('images/second.webp');
 const second=await send(first.owned);
 assert.ok(!git.remote.has('content/images/first.jpg'));assert.ok(git.remote.has('content/images/second.webp'));
 assert.equal((await send(second.owned)).changed,false);
 files.posts['a-note']=lib.writePost({...sample,draft:false,image:'images/second.webp'});
 save('');
 const shared=await send(second.owned);
 assert.ok(git.remote.has('content/images/second.webp'));
 assert.equal(profile().avatar,undefined);
 delete files.posts['a-note'];await send(shared.owned);
 assert.ok(!git.remote.has('content/images/second.webp'));
 assert.ok(!git.remote.has('content/posts/secret.md'));
});
test('Only public entries and referenced media are sent in one update. Git edits survive.',async()=>{
 const git=gitMock(),p={...sample,draft:false,body:'![Photo](images/inner.jpg)'};
 const files={author:'A',bio:'',posts:{[p.slug]:lib.writePost(p),secret:lib.writePost({...p,slug:'secret',draft:true,body:'hidden text'}),future:lib.writePost({...p,slug:'future',date:'2099-12-31',body:'future text'})}};
 const storage={get:name=>Buffer.from(name)};
 const send=owned=>lib.publishTree(files,storage,owned,git.api,()=>{});
 const first=await send({});
 assert.equal(git.updates.length,1);
 assert.deepEqual([...git.remote.keys()].sort(),['README.md','content/.studio-published','content/images/inner.jpg','content/images/test.png','content/posts/a-note.md','content/profile.json']);
 for(const b of git.blobs.values())assert.doesNotMatch(b.toString(),/hidden text|future text/);
 assert.equal((await send(first.owned)).changed,false);
 files.posts[p.slug]=lib.writePost({...p,name:'Retitled'});
 const second=await send(first.owned);
 assert.equal(git.updates.length,2);
 const path='content/posts/a-note.md';
 git.remote.set(path,'other');
 await assert.rejects(send(second.owned),/changed on GitHub/);
 assert.equal(git.updates.length,2);
 git.remote.set(path,second.owned[path]);delete files.posts[p.slug];
 await send(second.owned);assert.ok(!git.remote.has(path));assert.ok(git.remote.has('content/.studio-published'));
 assert.equal(git.remote.get('README.md'),'leave');
});
test('Private GitHub App registration, scoped tokens, automatic saves, outage and retry',async t=>{
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
 const pem=privateKey.export({format:'pem',type:'pkcs1'}).toString();
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 const git=gitMock(),objects=new Map(),env={...accessConfig(),STUDIO_WRAP_KEY:randomBytes(32).toString('base64'),BUCKET:{
  async get(k){return objects.get(k)},async delete(k){objects.delete(k)},
  async put(k,v,o){
   if(o?.onlyIf?.etagMatches&&o.onlyIf.etagMatches!==objects.get(k)?.etag)return null;
   if(o?.onlyIf?.etagDoesNotMatch&&objects.has(k))return null;
   const obj={text:()=>v,json:()=>JSON.parse(v),body:v,etag:crypto.randomUUID()};
   objects.set(k,obj);return obj
  }
 }};
 const run=async(p,a,user='owner')=>worker.fetch(await signedRequest(p,a,user),env);
 const action=async body=>await (await run('api/github',body)).json();
 await run('studio/');
 assert.equal((await run('api/github',{kind:'register'},'other')).status,403);
 assert.equal((await run('api/github',{kind:'exchange',state:'invalid',code:'invalid'})).status,409);
 const {state,manifest}=await action({kind:'register'});assert.equal(manifest.public,false);
 assert.deepEqual(manifest.default_permissions,{contents:'write'});
 let offline=false,authCount=0,access='read',selection='all';
 accessFetch(t,async(url,options)=>{
  if(offline)return new Response('',{status:503});
  const path=new URL(url).pathname+new URL(url).search;
  const body=options.body?JSON.parse(options.body):undefined;
  if(path==='/app-manifests/testcode/conversions')return Response.json({owner:{login:'hyvvs'},pem,client_id:'client',id:101,slug:'studio'});
  const auth=options.headers.Authorization.slice(7);
  if(auth!=='installation'){
   const [header,payload,sig]=auth.split('.');
   assert.ok(verify('RSA-SHA256',Buffer.from(header+'.'+payload),publicKey,Buffer.from(sig,'base64url')));
   if(path==='/repos/hyvvs/blog/installation')return Response.json({account:{login:'hyvvs'},repository_selection:selection,id:10,app_id:101});
   assert.equal(path,'/app/installations/10/access_tokens');
   assert.deepEqual(body,{repositories:['blog'],permissions:{contents:'write'}});authCount++;
   return Response.json({token:'installation',permissions:{contents:access}})
  }
  assert.ok(path.startsWith('/repos/hyvvs/blog/'));
  return Response.json(await git.api(path.slice('/repos/hyvvs/blog'.length),body,options.method))
 });
 const setup=await action({kind:'exchange',code:'testcode',state});assert.equal(setup.slug,'studio');
 assert.doesNotMatch(objects.get('studio-github/app').text(),/PRIVATE KEY/);
 assert.match((await action({kind:'enable'})).error,/Only select repositories/);
 assert.equal(authCount,0);selection='selected';
 assert.match((await action({kind:'enable'})).error,/read and write/);
 assert.equal(git.updates.length,0);access='write';
 const enabled=await action({kind:'enable'});assert.equal(enabled.enabled,true,enabled.error);assert.equal(git.updates.length,0);
 let revision='new';
 const save=async(post,original)=>{
  const reply=await (await run('api/library',{kind:'save',revision,post,original})).json();
  revision=reply.revision;return reply.delivery
 };
 await save(sample);assert.equal(authCount,2);
 const live={...sample,draft:false,image:''};
 assert.equal((await save(live,live.slug)).changed,true);
 assert.equal(git.updates.length,1);
 offline=true;
 assert.match((await save({...live,body:'Revised'},live.slug)).error,/503/);
 const saved=await (await run('api/library')).json();
 assert.equal(saved.entries[0].body,'Revised');assert.doesNotMatch(JSON.stringify(saved.github),/PRIVATE KEY|cipher|installation/);
 offline=false;assert.equal((await action({kind:'retry'})).changed,true);
 assert.equal(git.updates.length,2);
 await save(sample,live.slug);assert.equal(git.remote.has('content/posts/a-note.md'),false);
 // Exercise both upload types through the Worker and build what Git actually received.
 const upload=async bytes=>{
  const r=new Request('https://journal.test/api/upload',{method:'POST',body:bytes,headers:{
   'Content-Type':'image/png',Origin:'https://journal.test','X-After-Hours':'studio','Cf-Access-Jwt-Assertion':await signAccess()
  }});
  const result=await worker.fetch(r,env);
  assert.equal(result.status,200);
  return (await result.json()).path
 };
 const cover=fixture('png'),inline=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAYAAACddGYaAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAG0lEQVQImWOIjgxviI6ObADRDDFREfUgDOIAAHejCUvUMjvRAAAAAElFTkSuQmCC','base64');
 const lead=await upload(pngLabel(cover)),figure=await upload(pngLabel(inline)),unused=await upload(cover);
 const illustrated={...live,image:lead,body:'![Plot][ref]\n\n[ref]: '+figure+' "Plot"'};
 assert.equal((await save(illustrated,live.slug)).changed,true);
 assert.equal(git.updates.length,4);
 assert.ok(!git.remote.has('content/'+unused));
 const {dir}=temporary(t);
 for(const folder of ['scripts','theme','studio','worker','vendor','examples']){
  fs.cpSync(path.join(root,folder),path.join(dir,folder),{recursive:true})
 }
 for(const [name,sha] of git.remote){
  if(!name.startsWith('content/'))continue;
  const file=path.join(dir,name);
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,git.blobs.get(sha))
 }
 const {execFileSync}=await import('node:child_process');
 const build=()=>execFileSync(process.execPath,['scripts/static.mjs'],{cwd:dir,env:{...process.env,GITHUB_SHA:'a'.repeat(40),BLOG_URL:'https://hyvvs.github.io/blog/'},stdio:'pipe'});
 build();
 const site=path.join(dir,'_site');
 assert.equal(JSON.parse(fs.readFileSync(path.join(site,'deployment.json'),'utf8')).commit,'a'.repeat(40));
 assert.deepEqual(fs.readFileSync(path.join(site,lead)),withoutDensity(cover));
 assert.deepEqual(fs.readFileSync(path.join(site,figure)),withoutDensity(inline));
 const html=fs.readFileSync(path.join(site,'posts/a-note/index.html'),'utf8');
 for(const name of [lead,figure])assert.ok(html.includes('/blog/'+name));
 assert.doesNotMatch(html,/Browse examples|last-visible-edge|Connect GitHub/);
 for(const file of ['feed.xml','sitemap.xml'])assert.match(fs.readFileSync(path.join(site,file),'utf8'),/https:\/\/hyvvs.github.io\/blog\/posts\/a-note\//);
 assert.ok(!fs.existsSync(path.join(site,'studio')));
 assert.ok(!fs.existsSync(path.join(site,unused)));
 fs.unlinkSync(path.join(dir,'content',figure));
 assert.throws(build,/Missing published image/);
 await action({kind:'pause'});await save(live,live.slug);assert.equal(git.updates.length,4);
 await action({kind:'disconnect'});assert.ok(!objects.has('studio-github/app'))
});
test('Markdown media match the rendered figures, including references and titles, never code',async t=>{
 const {db,dir}=temporary(t);
 const body=[
  '![Chart][figure]','[figure]: images/ref.png "Chart"','![Another](images/plot.webp "Plot")',
  '![Again](images/ref.png)','~~~md\n![Code](images/private.png)\n~~~',
  '![Remote](https://example.org/images/photo.jpg)','[unused]: images/private.png'
 ].join('\n\n');
 const post={...sample,draft:false,body};
 const names=['images/test.png','images/ref.png','images/plot.webp'];
 for(const name of [...names,'images/private.png'])await db.put(name,Buffer.from(name));
 db.write(db.read(),{kind:'save',revision:db.read().revision,post});
 const files=db.read(),library=lib.fromFiles(files);
 assert.deepEqual([...lib.publicImages(library)],names);
 for(const name of names)assert.ok(fs.existsSync(path.join(dir,'content',name)));
 assert.ok(!fs.existsSync(path.join(dir,'content/images/private.png')));
 assert.equal((await lib.handle(request('images/private.png'),db,false)).status,404);
 const git=gitMock();
 await lib.publishTree(files,db,{},git.api,()=>{});
 assert.deepEqual([...git.remote.keys()].filter(k=>k.startsWith('content/images/')),names.map(n=>'content/'+n));
 const missing=gitMock();
 await assert.rejects(lib.publishTree(files,{get:()=>null},{},missing.api,()=>{}),/Missing image/);
 assert.equal(missing.updates.length,0);
});
test('New mock articles can be opened privately even after publishing a real entry',async t=>{
 const {db}=temporary(t);db.write(db.read(),{kind:'save',revision:db.read().revision,post:{...sample,draft:false,image:''}});
 for(const slug of ['one-turn','last-visible-edge','still-points']){
  const url='posts/'+slug+'/?examples=1';
  const page=await lib.handle(request(url),db,true);assert.equal(page.status,200);
  assert.match(await page.text(),new RegExp(slug));
  assert.equal((await lib.handle(request(url),db,false)).status,404);
 }
 assert.doesNotMatch(await (await lib.handle(request(''),db,true)).text(),/last-visible-edge/)
})

test('Private preview renders B2.2 and isolates read-only rendering from admin routes',async t=>{
 accessFetch(t);
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 const files={author:'Test',bio:'',revision:'1',posts:{[sample.slug]:lib.writePost(sample)}};
 const env={...accessConfig(),BUCKET:{async get(key){
  if(key.startsWith('samples/'))return {body:new Uint8Array([1,2])};
  if(key==='journal/files.json')return {json:async()=>files};
  return null;
 }}};
 const get=async(path,user)=>{
  if(user==='owner')return worker.fetch(await signedRequest(path),env);
  assert.equal((await worker.fetch(await signedRequest(path,null,user||''),env)).status,403);
  return lib.handle(request(path),{read:async()=>files},false,false,null,lib.examples)
 };
 const payload=async(path,user)=>{
  const response=await get(path,user);assert.equal(response.status,200);
  const html=await response.text();
  const match=html.match(/<script type="application\/json" id="payload">([\s\S]*?)<\/script>/);
  assert.ok(match,'Reader received the empty fallback instead of the collection index');
  return JSON.parse(match[1]);
 };
 for(const user of [undefined,'reader']){
  const index=await payload('',user);
  assert.equal(index.editor,false);assert.equal(index.example,true);
  assert.equal(index.posts.length,lib.examples.length);
  assert.equal(new Set(index.posts.map(p=>p.label)).size,4);
  assert.ok(!index.posts.some(p=>p.slug===sample.slug));
  const lead=index.pics[index.posts[0].id][0];
  if(lead.startsWith('/samples/'))assert.equal((await get(lead.slice(1),user)).status,200);
  for(const path of ['studio/','api/library','api/github'])assert.equal((await get(path,user)).status,403);
  assert.equal((await get('images/test.png',user)).status,404);
  assert.equal((await get('posts/a-note/',user)).status,404);
  assert.equal((await get('posts/one-turn/?examples=1',user)).status,200);
  assert.doesNotMatch(await (await get('feed.xml',user)).text(),/<item>/);
 }
 files.posts[sample.slug]=lib.writePost({...sample,draft:false,image:''});
 const hostedDemo=await payload('?examples=1','owner');
 assert.equal(hostedDemo.posts.length,11);
 assert.equal((await get('samples/one-turn.jpg','owner')).status,200);
 const published=await payload('');
 assert.equal(published.example,false);assert.deepEqual(published.posts.map(p=>p.slug),[sample.slug]);
 assert.equal((await payload('?examples=1')).example,true);
 assert.equal((await payload('','owner')).editor,true);
});

function sampleGLB(override={}){
 const mesh=new Float32Array([0,0,0,1,0,0,0,1,0]),bytes=mesh.byteLength;
 const doc={asset:{version:'2.0'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0}],
 meshes:[{primitives:[{attributes:{POSITION:0}}]}],buffers:[{byteLength:bytes}],bufferViews:[{buffer:0,byteLength:bytes}],
 accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0]}],...override};
 const json=JSON.stringify(doc),n=(json.length+3)&~3;
 const b=Buffer.alloc(28+n+bytes,32);b.write('glTF');b.writeUInt32LE(2,4);b.writeUInt32LE(b.length,8);
 b.writeUInt32LE(n,12);b.write('JSON',16);b.write(json,20);b.writeUInt32LE(bytes,20+n);b.write('BIN\0',24+n);
 Buffer.from(mesh.buffer).copy(b,28+n);return b
}
test('Steering changes only one activation in the third plane and propagates through the fixed network',()=>{
 const run=new Function(read('theme/steering.js')+'\nreturn steeringPass')();
 const {planes:base,centre}=run(0);
 assert.equal(base.length,7);
 for(const dose of [-1,0,1]){
  const {planes}=run(dose);
  assert.deepEqual(planes.slice(0,2),base.slice(0,2));
  for(let i=0;i<planes[2].length;i++){
   assert.equal(planes[2][i].value,base[2][i].value+(i===centre?dose:0))
  }
  for(const [i,nodes] of planes.entries()){
   assert.equal(nodes.length,19*19);
   if(i<3)continue;
   const changed=nodes.filter((p,j)=>p.value!==base[i][j].value);
   assert.equal(changed.length>0,!!dose);
   for(const p of nodes)assert.equal(p.value,Math.tanh(p.inputs.reduce((sum,e)=>sum+planes[i-1][e.from].value*e.w,0)))
  }
  const last=planes[6][centre].value;
  assert.equal(last.toFixed(3),['-0.845','-0.162','0.876'][dose+1]);
  assert.equal((last-base[6][centre].value).toFixed(3),['-0.682','0.000','1.038'][dose+1])
 }
});
test('Steering survives Markdown, paired figures, private preview and public rendering without an external viewer',async t=>{
 const p={...sample,draft:false,image:'',steering:true,body:'![Field](simulation:steering){width=60%} {split=50} ![Other](simulation:wave)'};
 const raw=lib.writePost(p);
 assert.match(raw,/interactive: "steering"/);
 const parsed=lib.parsePost(raw,'a-note.md');
 assert.equal(parsed.steering,true);
 assert.deepEqual(writerTools().scan(p.body).map(i=>i.kind),['steering','wave']);
 assert.equal([...lib.postImages(parsed)].length,0);
 const d=lib.transform({entries:[parsed]},'/blog/');
 assert.deepEqual(d.posts[0].figures.map(i=>i.kind),['steering','wave']);
 assert.equal(d.posts[0].lead.kind,'steering');
 assert.match(lib.page(d,'posts/a-note/','https://journal.test/blog/'),/assets\/leads\.js/);
 const {db}=temporary(t),res=await lib.handle(request('api/preview',p),db,true);
 assert.equal(res.status,200);
 const preview=await res.text();
 assert.ok(preview.includes('function steeringView(')&&preview.includes('"kind":"steering"'));
 assert.throws(()=>lib.validateEntry({...p,wave:true}),/only one lead/);
 assert.throws(()=>lib.validateEntry({...p,image:'images/photo.jpg'}),/only one lead/)
});
test('Lead picker, interactive front matter and lazy viewer assets',async t=>{
 const {db}=temporary(t),get=async path=>await lib.handle(request(path),db,true);
 const studio=await (await get('studio/')).text();
 for(const kind of ['Image','Animation','3D model','Interactive','Standing waves','Torus knot','Neuron steering'])assert.ok(studio.includes(kind));
 for(const file of ['leads.js','model.js']){
  const r=await get('assets/'+file);assert.equal(r.status,200);new Function(await r.text())
 }
 for(const lead of [{knot:true},{wave:true},{steering:true},{asset:'images/a.glb'},{asset:'images/a.mp4'},{asset:'images/a.webm'}]){
  const p={...sample,draft:false,image:'',...lead};
  const parsed=lib.parsePost(lib.writePost(p),'a-note.md');
  for(const key of Object.keys(lead))assert.equal(parsed[key],lead[key]);
  const data=lib.transform({entries:[parsed]},'/blog/'),html=lib.page(data,'posts/a-note/','https://journal.test/blog/');
  if(lead.wave){assert.equal(data.posts[0].id,'wave');assert.doesNotMatch(html,/assets\/leads\.js/)}
  else{
   assert.match(html,/assets\/leads\.js/);
   assert.equal(data.posts[0].lead.kind,lead.steering?'steering':lead.knot?'knot':lead.asset.endsWith('.glb')?'model':'video');
   assert.equal(data.posts[0].lead.src,lead.asset?'/blog/'+lead.asset:'')
  }
 }
 for(const p of [{...sample,knot:true},{...sample,image:'',asset:'../images/a.glb'},{...sample,image:'',asset:'https://test.site/a.glb'}])
  assert.throws(()=>lib.validateEntry(p));
});
test('Only self-contained model uploads can become leads, never inline figures or portraits',async t=>{
 const {db}=temporary(t);
 const upload=(body,mime='model/gltf-binary')=>lib.handle(new Request('https://journal.test/api/upload',{method:'POST',headers:{Origin:'https://journal.test','X-After-Hours':'studio','Content-Type':mime},body}),db,true);
 for(const bad of [Buffer.from('bad'),sampleGLB({images:[{uri:'https://example.test/x'}]}),sampleGLB({extensionsUsed:['KHR_draco_mesh_compression']}),sampleGLB({buffers:[{uri:'part.bin'}]}),sampleGLB({bufferViews:[{buffer:0,byteLength:9000}]})])
  assert.equal((await upload(bad)).status,400);
 const {path}=await (await upload(sampleGLB())).json();assert.match(path,/\.glb$/);
 assert.equal((await lib.handle(request(path),db,false)).status,404);
 assert.throws(()=>lib.applyAction(db.read(),{kind:'profile',revision:db.read().revision,avatar:path}));
 const p={...sample,image:'',asset:path,draft:false,body:'![bad](images/unused.glb)'};
 db.write(db.read(),{kind:'save',revision:db.read().revision,post:p});
 const publicFile=await lib.handle(request(path),db,false);
 assert.equal(publicFile.headers.get('Content-Type'),'model/gltf-binary');
 assert.deepEqual(Buffer.from(await publicFile.arrayBuffer()),sampleGLB());
 assert.deepEqual([...lib.postImages(p)],[path]);
 assert.equal((await upload(sampleGLB(),'video/mp4')).status,400)
});
test('Video byte ranges, private media and replacement in one GitHub update',async t=>{
 const {db}=temporary(t),git=gitMock(),movie=Buffer.from('0000ftypisom123456');
 const path='images/test.mp4',model='images/mesh.glb';
 db.put(path,movie);db.put(model,sampleGLB());
 const range=(bytes)=>lib.handle(new Request('https://journal.test/'+path,{headers:{Range:bytes}}),db,true);
 const piece=await range('bytes=4-7');assert.equal(piece.status,206);assert.equal(await piece.text(),'ftyp');
 assert.equal((await range('bytes=123-')).status,416);assert.equal(await (await range('bytes=-3')).text(),'456');
 const send=(change,previous={})=>lib.publishTree({author:'A',posts:{'a-note':lib.writePost({...sample,image:'',draft:false,...change})}},db,previous,git.api,()=>{});
 const a=await send({asset:path});assert.ok(git.remote.has('content/'+path));assert.ok(!git.remote.has('content/'+model));
 const b=await send({asset:model},a.owned);assert.ok(!git.remote.has('content/'+path));assert.ok(git.remote.has('content/'+model));
 const c=await send({knot:true},b.owned);assert.ok(!git.remote.has('content/'+model));
 await send({knot:true,draft:true},c.owned);assert.ok(!git.remote.has('content/posts/a-note.md'))
});

test('Inline media use whole Markdown paragraphs, share assets, and retain independent positions',async()=>{
 const body=['## A field test','![A](media:images/part.glb)','![B](simulation:wave)','![C](simulation:knot)',
  '![D][film]','[film]: media:images/film.webm','![E](media:images/part.glb)','![Photo](images/plot.gif)',
  '![F](media:images/clip.mp4)','![G](simulation:wave)',
  '~~~md\n![hidden](media:images/secret.glb)\n~~~','![bad](media:../private.glb)',
  '![A plain image](images/raw.glb)','Inline code: `![code](media:images/example.glb)`'].join('\n\n');
 const p={...sample,draft:false,image:'',body},q=lib.parsePost(lib.writePost(p),'a-note.md');
 assert.equal(q.body,body);
 const d=lib.transform({entries:[q]},'/blog/');
 const {figures,html}=d.posts[0];
 assert.deepEqual(figures.map(f=>f.kind),['model','wave','knot','video','model','video','wave']);
 assert.equal(figures[0].src,'/blog/images/part.glb');
 assert.deepEqual([...lib.postImages(p)],['images/part.glb','images/film.webm','images/plot.gif','images/clip.mp4']);
 assert.equal((html.match(/data-figure="/g)||[]).length,7);
 assert.match(lib.page(d,'posts/a-note/','https://journal.test/blog/'),/assets\/leads\.js/);
 assert.equal(lib.publicImages({entries:[{...q,draft:true}]}).size,0);
 const git=gitMock(),db={get:k=>Buffer.from(k)};
 const save=(content,prev={})=>lib.publishTree({author:'A',posts:{'a-note':lib.writePost({...p,body:content})}},db,prev,git.api,()=>{});
 const a=await save(body);assert.equal([...git.remote.keys()].filter(k=>k.startsWith('content/images/')).length,4);
 const b=await save('![B](media:images/part.glb)',a.owned);
 assert.ok(git.remote.has('content/images/part.glb'));assert.ok(!git.remote.has('content/images/film.webm'));
 await save('![B](simulation:wave)',b.owned);assert.ok(!git.remote.has('content/images/part.glb'))
});
test('Reader, Studio and embedded figures switch from pointer to keyboard focus cues',async t=>{
 const {db}=temporary(t);
 const site=lib.transform({entries:[{...sample,draft:false}]},'/blog/');
 const html=lib.page(site,'','https://journal.test/blog/');
 assert.match(html,/<header>.*class="star" src="assets\/mark\.svg"/);
 assert.match(html,/<footer>.*class="seal" src="assets\/seal\.webp"/);
 const seal=await lib.handle(request('assets/seal.webp'),db,true);
 assert.match(seal.headers.get('Content-Type'),/^image\/webp/);
 assert.equal(Buffer.from(await seal.arrayBuffer()).toString('ascii',8,12),'WEBP');
 const focus=read('theme/focus.html'),listeners={},attrs=new Map();
 const root={setAttribute:(k,v)=>attrs.set(k,v),removeAttribute:k=>attrs.delete(k)};
 new Function('document','addEventListener',focus.match(/<script>([\s\S]+?)<\/script>/)[1])(
  {documentElement:root},(name,fn)=>{listeners[name]=fn});
 listeners.pointerdown();assert.ok(attrs.has('data-pointer-input'));
 listeners.keydown({key:'Tab'});assert.ok(!attrs.has('data-pointer-input'));
 listeners.pointerdown();listeners.keyup({key:'Tab'});assert.ok(!attrs.has('data-pointer-input'));
 for(const text of [html,await (await lib.handle(request('studio/'),db,true)).text(),lib.resources['assets/leads.js'].text,await (await lib.handle(request('studio/writer.js'),db,true)).text()]){
  assert.ok(text.includes('data-pointer-input'));assert.ok(!text.includes('@@focus@@'))
 }
});
test('Sandboxed Studio preview carries its own fonts, CSS and reader without authenticated child requests',async t=>{
 const {db}=temporary(t);
 const draft={...sample,name:'Story <script>text</script>',body:'![Moving](media:images/part.glb)\n\n![Wave](simulation:wave)\n\n![Diagram](images/plot.png)'};
 const r=await lib.handle(request('api/preview',draft),db,true),html=await r.text();
 assert.match(r.headers.get('X-Preview-ID'),/^[0-9a-f-]{36}$/);
 assert.ok(html.includes(r.headers.get('X-Preview-ID')));
 assert.match(html,/data:font\/ttf;base64,/);assert.match(html,/new MessageChannel/);
 assert.match(html,/<img class="star" src="data:image\/svg\+xml,/);
 assert.match(html,/<img class="seal" src="data:image\/webp;base64,/);
 assert.doesNotMatch(html,/<img[^>]+src="\/?assets\//);
 assert.ok(html.includes('AfterHours3D'));assert.ok(html.includes('function mountInline'));
 assert.ok(!html.includes('<script>text</script>'));
 assert.doesNotMatch(html,/<(?:link|script)[^>]+(?:href|src)="\/?assets\//);
 assert.equal((await lib.handle(request('api/preview',draft),db,false)).status,403);
 const plain=await (await lib.handle(request('api/preview',sample),db,true)).text();
 assert.ok(!plain.includes('AfterHours3D'));
 const editor=await (await lib.handle(request('studio/'),db,true)).text();
 assert.ok(!editor.includes('allow-same-origin'));assert.ok(editor.includes('event.source!==frame.contentWindow'));
 for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script)
});

function writerTools(){
 const mod={exports:{}};
 new Function('module','exports',read('vendor/marked.min.js'))(mod,mod.exports);
 const {writingFigures,changeDescription,figureLocations,moveFigure,figureMarkup}=new Function(read('theme/equations.js')+read('studio/figure-size.js')+read('studio/figures.js')+
  '\nreturn {writingFigures,changeDescription,figureLocations,moveFigure,figureMarkup}')();
 const {lexer}=mod.exports;
 const layout=(s,from)=>figureLocations(s,from,lexer);
 const move=(plan,slot)=>{
  const change=moveFigure(plan,slot,lexer);
  if(!change)return plan.body;
  return change.changes.reduceRight((s,c)=>s.slice(0,c.from)+c.insert+s.slice(c.to),plan.body)
 };
 return {scan:s=>writingFigures(s,lexer),changeDescription,layout,move,figureMarkup}
}
test('Width belongs to the figure, survives moving and renaming, and resets without rewriting links',()=>{
 const {scan,layout,move,figureMarkup}=writerTools();
 const ref='[A]: images/p.png "Title"',fig='![A]';
 const body=[ref,fig+'{width=30%}',fig+'{width=90%}','End'].join('\n\n');
 const [small,large]=scan(body);
 assert.equal(figureMarkup(small,60,'A [new]'),'![A \\[new\\]][A]{width=60%}');
 assert.equal(figureMarkup(large,null),fig);
 assert.equal(figureMarkup(large,100),'![A]{width=100%}');
 assert.equal(body.slice(small.from,small.to),small.raw);
 assert.deepEqual(scan(move(layout(body,large.from),0)).map(f=>f.width),[90,30]);
 for(const x of [0,20,45.1,101,NaN,'50'])assert.throws(()=>figureMarkup(small,x))
});
test('Article output and Write agree on widths without affecting assets or default markup',()=>{
 const {scan}=writerTools();
 const blocks=['images/a.gif','images/a.gif','media:images/v.mp4','media:images/m.glb','simulation:wave','simulation:knot'];
 const sizes=[30,100,59,86,71,42];
 const body=blocks.map((x,i)=>'![Fig '+i+']('+x+'){width='+sizes[i]+'%}').join('\n\n');
 const post={...sample,draft:false,body,image:'',asset:''};
 const [reader]=lib.transform({entries:[post]},'/blog/').posts;
 assert.deepEqual(scan(body).map(f=>f.width),sizes);
 assert.deepEqual([...reader.html.matchAll(/style="width:(\d+)%"/g)].map(m=>Number(m[1])),sizes);
 assert.deepEqual([...lib.postImages(post)],['images/a.gif','images/v.mp4','images/m.glb']);
 assert.equal(reader.figures.length,4);
 assert.ok(!reader.html.includes('{width='));
 const [original]=lib.transform({entries:[{...post,body:'![A](images/a.gif)'}]},'/blog/').posts;
 assert.equal(original.html.trim(),'<p><img loading="lazy" src="/blog/images/a.gif" alt="A"></p>')
});
test('Only an exact width on a standalone figure becomes a layout instruction',()=>{
 const {scan}=writerTools(),img='![A](images/a.gif)';
 const body=['29','101','33.5','070','30%}more{width=60','50%";color:red'].map(w=>img+'{width='+w+'%}')
  .concat(['~~~\n'+img+'{width=50%}\n~~~','Text '+img+'{width=50%}',img+'{width=50%} trailing']).join('\n\n');
 assert.equal(scan(body).length,0);
 const [p]=lib.transform({entries:[{...sample,body,draft:false}]},'/').posts;
 assert.ok(!p.html.includes('style='))
});
test('Pair and unpair either occurrence without rewriting widths, text or references',()=>{
 const {scan,layout,move}=writerTools();
 const a='![Wave](simulation:wave){width=60%}',b='![Diagram][plot]',c='![Knot](simulation:knot)';
 const body=['[plot]: images/sample.png','Start',a,'Space',b,c,'End'].join('\n\n');
 for(const [src,target] of [[a,b],[b,a]])for(const side of [0,1]){
  const pair=move(layout(body,body.indexOf(src)),{target:body.indexOf(target),side});
  const cells=scan(pair).filter(f=>f.split);
  assert.deepEqual(cells.map(f=>f.raw),side?[target,src]:[src,target]);
  assert.ok(cells.every(f=>f.split===50&&pair.slice(f.from,f.to)===f.raw));
  assert.ok(pair.includes('Start')&&pair.includes('Space')&&pair.endsWith('End'));
  for(const cell of cells){
   const plan=layout(pair,cell.from),swap=move(plan,'swap');
   assert.deepEqual(scan(swap).filter(f=>f.split).map(f=>f.raw),cells.map(f=>f.raw).reverse());
   assert.equal(move(plan,'separate'),pair.replace(' {split=50} ','\n\n'));
   for(let i=0;i<=plan.blocks.length;i++){
    const detached=move(plan,i);
    assert.ok(!detached.includes('{split='));
    assert.deepEqual(scan(detached).map(f=>f.raw).sort(),[a,b,c].sort())
   }
   const other=move(plan,{target:pair.indexOf(c),side:1});
   assert.deepEqual(scan(other).filter(f=>f.split).map(f=>f.raw),[c,cell.raw])
  }
  assert.equal(move(layout(pair,pair.indexOf(c)),{target:cells[0].from,side:1}),pair)
 }
});
test('Two media per row retain their own paths, widths and order in the article and publication',()=>{
 const {scan}=writerTools();
 const sources=['images/a.gif','images/a.png','media:images/v.mp4','media:images/r.glb','simulation:wave','simulation:knot'];
 for(const a of sources)for(const b of sources){
  const pair='![A]('+a+'){width=49%} {split=70} ![B]('+b+'){width=83%}';
  const post={...sample,draft:false,body:pair+'\n\n'+pair,image:'',asset:''};
  const items=scan(post.body),[reader]=lib.transform({entries:[post]},'/blog/').posts;
  assert.equal((reader.html.match(/class="figurePair"/g)||[]).length,2);
  assert.deepEqual(items.map(f=>f.width),[49,83,49,83]);
  assert.deepEqual(items.map(f=>f.side),[0,1,0,1]);
  assert.equal(reader.figures.length,items.filter(f=>f.kind!=='image').length);
  assert.ok(reader.html.includes('--left:70fr;--right:30fr'));
  assert.ok(!reader.html.includes('{split='));
  assert.deepEqual([...lib.postImages(post)],[...new Set([a,b].filter(x=>!x.startsWith('simulation')).map(x=>x.replace(/^media:/,'')))])
 }
});
test('Pair syntax stays literal in code, prose and malformed or oversized groups',()=>{
 const {scan}=writerTools(),a='![K](simulation:knot)',b='![W](simulation:wave)';
 const row=a+' {split=30} '+b;
 const body=['~~~\n'+row+'\n~~~','Lead '+row,row+' {split=50} '+a,row+' end',row.replace('30','29'),
  row.replace('30','71'),row.replace('30','4.5'),row.replace('30','50;opacity:0'),row.replace('wave','unknown')].join('\n\n');
 assert.equal(scan(body).length,0);
 const [p]=lib.transform({entries:[{...sample,body,draft:false}]},'/').posts;
 assert.ok(!p.html.includes('pairGrid'));assert.equal(p.figures.length,0);
 assert.deepEqual(scan(row).map(f=>f.split),[30,30])
});
test('Write shows media from actual paragraphs with original document offsets',()=>{
 const {scan}=writerTools();
 const raw=['[fig]: images/p.png','## A curve','![Graph][fig]','![Loop](images/knot.gif "Title")',
  '![Model](media:images/curve.glb)','![Animation](media:images/film.webm)','![Video](media:images/film.mp4)',
  '![Standing waves](simulation:wave)','![Torus knot](simulation:knot)','![Torus knot](simulation:knot)'].join('\n\n');
 const figures=scan(raw);
 assert.deepEqual(figures.map(f=>f.kind),['image','image','model','video','video','wave','knot','knot']);
 for(const f of figures)assert.equal(raw.slice(f.from,f.to),f.raw);
 assert.notEqual(figures[6].from,figures[7].from);
 const reader=lib.transform({entries:[{...sample,body:raw,draft:false}]},'/').posts[0];
 assert.deepEqual(figures.slice(2).map(f=>f.kind),reader.figures.map(f=>f.kind));
 assert.deepEqual(scan(['An inline link ![File](images/a.gif) in text.','~~~\n![Model](media:images/a.glb)\n~~~',
  '    ![A](simulation:wave)','![Unknown](simulation:other)','![File](media:other.glb)',
  '![File](media:images/../foo.glb)','![X](javascript:test)','![Part](images/a.png'].join('\n\n')),[])
});
test('Editing descriptions preserves titles, reference definitions and escaped brackets',()=>{
 const {scan,changeDescription}=writerTools();
 const text='View [1] and right ]';
 const changed=changeDescription('![View](images/p.png "Study")',text);
 assert.ok(changed.endsWith('(images/p.png "Study")'));
 assert.equal(scan(changed)[0].alt,text);
 assert.equal(changeDescription(changed,'New'),'![New](images/p.png "Study")');
 for(const raw of ['![A]','![A][]','![Other][A]'])assert.equal(changeDescription(raw,'B'),'![B][A]')
});
test('The visual editing bundle stays in the authorized Studio and out of public resources',async t=>{
 const {db}=temporary(t),url='studio/writer.js';
 assert.equal((await lib.handle(request(url),db,false)).status,403);
 const r=await lib.handle(request(url),db,true);
 assert.equal(r.status,200);assert.match(r.headers.get('Content-Type'),/javascript/);
 const source=await r.text();new Function(source);
 for(const name of ['createWriter','paintStanding','createLead','writingFigures','figureMover'])assert.ok(source.includes('function '+name+'('));
 assert.ok(!Object.keys(lib.resources).some(k=>/writer|codemirror/.test(k)));
 const html=await (await lib.handle(request('studio/'),db,true)).text();
 assert.match(html,/src="\/studio\/writer.js"/);
 assert.ok(html.includes('id="bodyField"')&&html.includes('id="markup"'))
});

test('Write moves each figure to every block gap without changing captions or text',()=>{
 const {layout,move}=writerTools();
 const parts=['## First','![Still](images/a.png "Title")','Two lines\nin a paragraph.',
  '![Loop](images/k.gif)','![Loop](media:images/v.mp4)','![Loop](media:images/v.webm)',
  '![View \\[2\\]](media:images/m.glb)','![Waves](simulation:wave)','![Knot](simulation:knot)','Last.'];
 const text=parts.join('\n\n')+'\n\n';
 for(const [i,raw] of parts.entries()){
  if(!raw.startsWith('!'))continue;
  const plan=layout(text,text.indexOf(raw));
  assert.equal(plan.index,i);
  for(let slot=0;slot<=parts.length;slot++){
   const expected=parts.slice();
   expected.splice(i,1);expected.splice(slot>i?slot-1:slot,0,raw);
   assert.equal(move(plan,slot),expected.join('\n\n')+'\n\n')
  }
 }
});
test('Repeated uploads move by occurrence and code, lists, quotes and tables stay whole',()=>{
 const {layout,move,scan}=writerTools();
 const raw='![One][fig]',start='[fig]: images/a.png\n\n';
 const parts=[raw,'~~~md\n'+raw+'\n~~~','- One\n- Two','> Quote\n> More',raw,'| A | B |\n| - | - |\n| a | b |','End'];
 const text=start+parts.join('\n\n');
 const plan=layout(text,text.lastIndexOf(raw));
 assert.equal(plan.index,4);assert.equal(plan.blocks.length,7);
 const out=move(plan,7);assert.equal(out,start+[...parts.slice(0,4),...parts.slice(5),raw].join('\n\n'));
 assert.deepEqual(scan(out).map(f=>f.src),['/images/a.png','/images/a.png']);
 assert.equal(layout(text,text.indexOf(raw,text.indexOf('~~~'))),null)
});
test('Drop guards preserve incomplete Markdown and separate neighboring blocks',()=>{
 const {layout,move}=writerTools(),media='![Waves](simulation:wave)';
 const text=media+'\n\nBefore.\n\n~~~js\n// unfinished';
 const plan=layout(text,0);
 assert.throws(()=>move(plan,3),/unfinished/);
 for(const slot of [0,1,-1,4,0.5])assert.equal(move(plan,slot),text);
 const tight='## Heading\nText.\n\n'+media;
 assert.equal(move(layout(tight,tight.indexOf(media)),1),'## Heading\n\n'+media+'\n\nText.')
});

test('Footnotes, citations and repeats share a source and never scan code or HTML',()=>{
 const body=['## Measurements','See [@demo] and a note[^a]. Again [@demo].','[^a]: A *short* note.','[@demo]: A. Student. [Study](https://example.org/study) <b>safe</b>', '~~~','[^b]: Secret','[@demo]','~~~','Inline `[@demo]` and [^undefined].'].join('\n\n');
 const p=lib.transform({entries:[{...sample,body,draft:false}]},'/blog/').posts[0];
 assert.match(p.html,/id="ref-1-2"/);assert.match(p.html,/href="#ref-1-2"/);
 assert.match(p.html,/id="note-1"/);assert.match(p.html,/<em>short<\/em>/);
 assert.match(p.html,/https:\/\/example.org\/study/);
 assert.doesNotMatch(p.html,/id="ref-1-3"|<b>safe|<script>/);
 assert.match(p.html,/\[\^undefined\]/);
});
test('Graph grammar, series and both new physical simulations survive Markdown and paired media',()=>{
 const {compileCurve,curveKey}=new Function(read('theme/equations.js')+';return {compileCurve,curveKey}')();
 assert.equal(compileCurve('2^3^2')(0,1),512);
 assert.equal(compileCurve('-x^2+a')(3,2),-7);
 assert.equal(compileCurve('sin(pi/2)+log(e)')(1,2),2);
 for(const bad of ['document.cookie','a(1)','x=1','sqrt(','**2','1 2','x;1','2x','x+'.repeat(100)+'1'])assert.throws(()=>compileCurve(bad));
 for(const experiment of ['lorenz','pendulum',curveKey('a * sin(x)')]){
  const body='![Plot](simulation:'+experiment+'){width=80%} {split=60} ![Orbit](simulation:lorenz)';
  const p={...sample,draft:false,series:'Light & sound',part:3,image:'',experiment,body};
  const parsed=lib.parsePost(lib.writePost(p),'example.md');
  const view=lib.transform({entries:[parsed]},'/blog/').posts[0];
  assert.equal(view.series,p.series);assert.equal(view.part,3);assert.equal(view.lead.kind,experiment);
  assert.deepEqual(view.figures.map(f=>f.kind),[experiment,'lorenz']);
  assert.deepEqual(writerTools().scan(body).map(f=>f.kind),[experiment,'lorenz']);assert.deepEqual([...lib.postImages(p)],[]);
  assert.throws(()=>lib.validateEntry({...p,part:-2}));
  assert.throws(()=>lib.validateEntry({...p,steering:true}))
 }
});
test('Private recovery stores incomplete edits separately and cannot publish or change the saved library',async t=>{
 const {db}=temporary(t),head=db.read().revision,id=crypto.randomUUID();
 const call=async(op,authorized=true)=>lib.handle(request('api/recovery',{op,id,post:{name:'Unfinished',body:''},revision:head}),db,authorized);
 assert.equal((await call('put',false)).status,403);
 assert.equal((await call('put')).status,200);
 assert.equal((await (await call('list')).json())[0].id,id);
 assert.equal((await (await call('get')).json()).post.name,'Unfinished');
 assert.equal(db.read().revision,head);
 assert.doesNotMatch(await (await lib.handle(request(''),db,false)).text(),/Unfinished/);
 assert.equal((await call('remove')).status,200);
 assert.equal((await call('get')).status,404);
});

const vizMime='application/vnd.after-hours.visual+json';
const vizBytes=html=>JSON.stringify({name:'Test plot.html',format:'after-hours/1',html});
const plotFile=vizBytes('<!doctype html><html><body><canvas></canvas><script>document.title="Plot";</script></body></html>');
function uploadVisual(db,body,mime=vizMime){
 return lib.handle(new Request('https://journal.test/api/upload',{method:'POST',headers:{Origin:'https://journal.test','X-After-Hours':'studio','Content-Type':mime},body}),db,true)
}
test('A visual is inert JSON at rest and does not become an image, portrait or page',async t=>{
 const {db}=temporary(t);
 const {path}=await (await uploadVisual(db,plotFile)).json();
 assert.match(path,/^images\/test-plot-[\da-f-]+\.viz\.json$/);
 assert.equal((await lib.handle(request(path),db,false)).status,404);
 const file=await lib.handle(request(path),db,true);
 assert.equal(file.headers.get('Content-Type'),'application/json');
 assert.equal(file.headers.get('X-Content-Type-Options'),'nosniff');
 assert.equal(await file.text(),plotFile);
 assert.ok(db.media().items.some(x=>x.path===path));
 assert.throws(()=>lib.applyAction(db.read(),{kind:'profile',revision:db.read().revision,avatar:path}));
 assert.throws(()=>lib.validateEntry({...sample,image:path}));
 assert.ok(!lib.isMedia('images/a.html'));assert.ok(!lib.isMedia('images/draft.json'))
});
test('Custom visual upload requires a complete offline package and has a separate size limit',async t=>{
 const {db}=temporary(t);
 for(const body of ['{}',vizBytes('Not a document'),vizBytes('<html><script src="library.js"></script></html>'),
  vizBytes('<html><iframe></iframe></html>'),vizBytes('<html><link href="https://example.org/theme.css"></html>'),
  vizBytes('<html>'+' '.repeat(5000000)+'</html>')])assert.equal((await uploadVisual(db,body)).status,400);
 assert.equal((await uploadVisual(db,'<html></html>','text/html')).status,400);
 assert.equal((await uploadVisual(db,vizBytes('<html><img src="data:image/png;base64,abc"></html>'))).status,200)
});
test('Custom figures share Markdown, media discovery, editor, preview and Pages paths',async t=>{
 const {db}=temporary(t),asset='images/waves.viz.json';
 const row='![Figure A](media:'+asset+'){width=60%} {split=40} ![Graph](simulation:graph:a*x)';
 const body=['Two modes',row,'~~~md\n![Code](media:images/unused.viz.json)\n~~~','![Bad](media:images/page.html)'].join('\n\n');
 const p={...sample,draft:false,image:'',asset,body};
 const q=lib.parsePost(lib.writePost(p),'a-note.md');
 const data=lib.transform({entries:[q]},'/blog/');
 const article=data.posts[0];
 assert.equal(article.lead.kind,'html');assert.equal(article.lead.src,'/blog/'+asset);
 assert.deepEqual(article.figures.map(f=>f.kind),['html','graph:a*x']);
 assert.deepEqual(writerTools().scan(body).map(f=>[f.kind,f.width]),[['html',60],['graph:a*x',null]]);
 assert.deepEqual([...lib.postImages(p)],[asset]);
 assert.equal(lib.publicImages({entries:[{...q,draft:true}]}).size,0);
 const preview=await (await lib.handle(request('api/preview',p),db,true)).text();
 assert.match(preview,/allow-scripts/);assert.match(preview,/connect-src 'none'/);assert.match(preview,/frame-src /);
 assert.doesNotMatch(preview,/allow-same-origin/);assert.ok(preview.includes('/'+asset))
});
test('Withdrawing a custom lead retains shared inline data until its last reference is removed',async()=>{
 const asset='images/reuse.viz.json',git=gitMock(),db={get:()=>Buffer.from(plotFile)};
 const one={...sample,asset,image:'',draft:false};
 const two={...one,asset:'',slug:'reuse',body:'![Plot](media:'+asset+')'};
 const save=(posts,prev={})=>lib.publishTree({author:'A',posts:Object.fromEntries(posts.map(p=>[p.slug,lib.writePost(p)]))},db,prev,git.api,()=>{});
 const a=await save([one,two]);assert.ok(git.remote.has('content/'+asset));
 const b=await save([two],a.owned);assert.ok(git.remote.has('content/'+asset));
 await save([{...two,draft:true}],b.owned);assert.ok(!git.remote.has('content/'+asset))
});

test('The personal interactive library requires the owner and detects stale writes separately from drafts',async t=>{
 const {db,dir}=temporary(t),url='api/interactives',rev=db.read().revision;
 const row={name:'Hidden title',favorite:true,description:'Personal notes',folder:'Lab',previous:false};
 const body={items:{'simulation:wave':row},revision:'new'};
 const send=(b,owner=true)=>lib.handle(request(url,b),db,owner);
 assert.equal((await send(null,false)).status,403);
 assert.equal((await send(body,false)).status,403);
 assert.equal((await lib.handle(new Request('https://journal.test/'+url,{method:'POST'}),db,true)).status,403);
 assert.equal((await send(body)).status,200);
 assert.equal((await send(body)).status,409);
 const catalog=await (await send()).json();
 assert.deepEqual(catalog.items,body.items);
 assert.equal(db.read().revision,rev);
 assert.deepEqual(disk(lib,dir).catalog(),catalog);
 assert.deepEqual(fs.readdirSync(dir+'/content'),['profile.json']);
 assert.equal((await send({...catalog,items:{'../note':row}})).status,400);
 assert.equal((await send({...catalog,items:{'simulation:wave':{...row,favorite:'yes'}}})).status,400);
 const reader=await lib.handle(request(''),db,false);
 assert.doesNotMatch(await reader.text(),/Personal notes|Hidden title/)
});
test('Stored scene copies accept only the native controls with valid starting values',async t=>{
 const {db}=temporary(t);
 const {starterFile}=new Function(read('theme/visual.js')+'\n'+read('studio/interactives.js')+'\nreturn {starterFile}')();
 for(const kind of ['wave','knot','steering','pendulum','lorenz']){
  const file=starterFile(kind);
  const a=await (await uploadVisual(db,JSON.stringify(file))).json();
  file.values.speed=1.5;
  const b=await (await uploadVisual(db,JSON.stringify(file))).json();
  assert.ok(a.path&&b.path&&a.path!==b.path);
  assert.equal(JSON.parse(db.get(a.path)).values.speed,1)
 }
 const scene=starterFile('steering');
 for(const patch of [{side:8},{layers:22},{warm:'red'},{paused:'yes'},{mode:3},{speed:0},{dose:'3'}]){
  assert.equal((await uploadVisual(db,JSON.stringify({...scene,values:{...scene.values,...patch}}))).status,400)
 }
 for(const patch of [{scene:'video'},{html:'<html></html>'},{values:null}])
  assert.equal((await uploadVisual(db,JSON.stringify({...scene,...patch}))).status,400)
});
test('Opt-in HTML controls edit only their JSON data, preserve ordinary files and reject ambiguous input',()=>{
 const parse=new Function(read('theme/visual.js')+'\n'+read('studio/interactives.js')+'\nreturn htmlSettings')();
 const wrap=s=>'<script id="after-hours-settings" type="application/json">'+JSON.stringify(s)+'</script>';
 const speed={label:'Run',type:'range',min:0,max:10,step:1,value:3};
 const block=wrap({speed}),view=parse('<html>'+block+'<script>run()</script></html>');
 assert.equal(parse('<html>no controls</html>'),null);
 view.fields.speed.value=5;
 assert.equal(view.render(),'<html>'+wrap({speed:{...speed,value:5}})+'<script>run()</script></html>');
 assert.throws(()=>parse(block+block));
 for(const field of [{...speed,step:0},{...speed,value:2.5},{...speed,type:'code'},
  {type:'select',options:['on'],value:'off',label:'Mode'},{label:'Flag',value:'1',type:'toggle'}])
  assert.throws(()=>parse(wrap({speed:field})))
});

test('Archive holds a complete post privately, reserves its slug and always restores a draft',async t=>{
 const {db,dir}=temporary(t),slug=sample.slug;
 const update=action=>db.write(db.read(),{revision:db.read().revision,...action});
 const library=async()=>await (await lib.handle(request('api/library'),db,true)).json();
 const post={...sample,draft:false,series:'Light',part:'3',body:sample.body+'\n\n![A](media:images/clock.glb)'};
 update({kind:'save',post});
 const current=db.read(),saved=await library();
 assert.ok(saved.entries[0].modified>0);
 assert.doesNotMatch(current.posts[slug],/modified|expiresAt|shelf/);
 update({kind:'archive',slug});
 assert.throws(()=>db.write(current,{revision:current.revision,kind:'remove',slug}),/changed/);
 assert.throws(()=>update({kind:'save',post}),/reserved/);
 assert.throws(()=>update({kind:'save',post,original:slug}),/reserved/);
 assert.ok(!fs.existsSync(dir+'/content/posts/'+slug+'.md'));
 const archived=await library();
 assert.deepEqual(archived.entries,[]);assert.equal(archived.shelf[0].body,post.body);
 assert.deepEqual(archived.shelf[0].media.sort(),['images/clock.glb','images/test.png']);
 assert.equal(archived.shelf[0].expiresAt,null);
 assert.equal((await lib.handle(request('posts/a-note/'),db,false)).status,404);
 for(const p of ['','feed.xml'])assert.doesNotMatch(await (await lib.handle(request(p),db,false)).text(),/A field note|clock\.glb/);
 assert.equal((await lib.handle(request('api/library'),db,false)).status,403);
 update({kind:'restore',slug});
 const restored=await library();
 assert.deepEqual(restored.shelf,[]);assert.deepEqual(restored.entries[0],{...saved.entries[0],draft:true});
 assert.ok(fs.existsSync(dir+'/.private/drafts/'+slug+'.md'));
 assert.throws(()=>update({kind:'restore',slug}),/unavailable/);
 update({kind:'remove',slug});update({kind:'restore',slug});
 assert.equal((await library()).entries[0].draft,true)
});

test('Trash enforces 30 days on the server and never purges archived posts or shared uploads',async t=>{
 t.mock.timers.enable({apis:['Date'],now:Date.parse('2026-03-20T14:00:00Z')});
 const {db}=temporary(t),slug=sample.slug;
 const update=action=>db.write(db.read(),{revision:db.read().revision,...action});
 const library=async()=>await (await lib.handle(request('api/library'),db,true)).json();
 await db.put(sample.image,new Uint8Array([1,2]));
 update({kind:'save',post:sample});update({kind:'archive',slug});update({kind:'remove',slug});
 update({kind:'save',post:{...sample,slug:'second'},archive:true});
 assert.throws(()=>update({kind:'remove',slug}),/unavailable/);
 const duration=30*24*60*60*1000;
 assert.equal((await library()).shelf.find(p=>p.slug===slug).expiresAt,Date.now()+duration);
 t.mock.timers.tick(duration-1);
 assert.equal((await library()).shelf.length,2);
 assert.throws(()=>update({kind:'save',post:sample}),/reserved/);
 t.mock.timers.tick(1);
 assert.deepEqual((await library()).shelf.map(p=>p.slug),['second']);
 assert.throws(()=>update({kind:'restore',slug}),/unavailable/);
 update({kind:'save',post:sample});
 assert.deepEqual(Object.keys(db.read().shelf),['second']);
 assert.equal(db.get(sample.image).length,2)
});

test('Scheduled Trash cleanup is conditional on the storage revision and leaves other data intact',async()=>{
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 let stored={revision:'abc',posts:{active:'stay'},shelf:{past:{markdown:'old',expiresAt:Date.now()-1},held:{markdown:'kept'},later:{markdown:'future',expiresAt:Date.now()+86400000}}};
 let writes=0;
 const env={BUCKET:{
  async get(k){assert.equal(k,'journal/files.json');return {etag:'tag',json:()=>structuredClone(stored)}},
  async put(k,v,o){assert.equal(k,'journal/files.json');assert.deepEqual(o.onlyIf,{etagMatches:'tag'});stored=JSON.parse(v);writes++}
 }};
 const expected=structuredClone(stored);delete expected.shelf.past;
 await worker.scheduled({},env);await worker.scheduled({},env);
 assert.deepEqual(stored,expected);assert.equal(writes,1)
});

test('Publication removes withdrawn posts and only their exclusive files, with no silent republication',async()=>{
 const git=gitMock(),files={author:'A',posts:{},revision:'new'};
 const sync=owned=>lib.publishTree(files,{get:name=>Buffer.from(name)},owned,git.api,()=>{});
 const update=action=>lib.applyAction(files,{revision:files.revision,...action});
 const slug=sample.slug;
 update({kind:'save',post:{...sample,draft:false,body:'![Only here](images/only.jpg)'}});
 update({kind:'save',post:{...sample,draft:false,slug:'other'}});
 const start=await sync({});
 update({kind:'archive',slug});
 const next=await sync(start.owned);
 assert.ok(next.changed);assert.ok(git.remote.has('content/images/test.png'));assert.ok(!git.remote.has('content/images/only.jpg'));
 assert.ok(!git.remote.has('content/posts/'+slug+'.md'));
 update({kind:'restore',slug});assert.equal((await sync(next.owned)).changed,false);
 update({kind:'remove',slug:'other'});
 const last=await sync(next.owned);
 assert.ok(!git.remote.has('content/images/test.png'));assert.ok(git.remote.has('content/.studio-published'));
 update({kind:'restore',slug:'other'});assert.equal((await sync(last.owned)).changed,false)
});

test('All posts uses lazy cover images and observes only missing or unavailable thumbnails',()=>{
 const observed=new Set();
 class Near{
  observe(el){observed.add(el)}
  disconnect(){observed.clear()}
 }
 const box=()=>({
  isConnected:true,setAttribute(){},
  append(child){this.child=child},
  replaceChildren(child){this.child=child}
 });
 const feed=new Function('Image','IntersectionObserver','ResizeObserver','document',
  read('theme/archive.js')+';return archiveThumbnails("/blog/")'
 )(class {},Near,class {},{createElement:box});
 const photo=box(),html=box(),wave=box(),empty=box();
 const lead={kind:'html',src:'/blog/images/scene.viz.json'};
 feed.add(photo,{},'/blog/images/original.webp');
 feed.add(html,{lead,poster:'/blog/assets/previews/scene.webp'});
 feed.add(empty,{});
 assert.equal(photo.child.src,'/blog/images/original.webp');
 assert.equal(html.child.src,'/blog/assets/previews/scene.webp');
 assert.equal(html.child.loading,'lazy');
 assert.equal(html.child.alt,'');
 assert.equal(empty.textContent,'“ ”');
 assert.equal(observed.size,0);
 html.child.onerror();
 feed.add(wave,{id:'wave'});
 assert.equal(html.child.className,'archiveView');
 assert.deepEqual([...observed],[html.child,wave.child]);
 feed.reset();
 assert.equal(observed.size,0)
});

test('Cover capture retries blank frames and keeps black and white intact on fine diagrams',()=>{
 const data=new Uint8ClampedArray(352*200*4);
 const ctx={fillRect(){},drawImage(){},getImageData(){return {data}},putImageData(){}};
 const tile={getContext:()=>ctx};
 const still=new Function('document',read('theme/archive.js')+';return archiveStill')({createElement:()=>tile});
 assert.equal(still({}),null);
 data.set([255,255,255,255,65,65,65,255,0,0,0,255]);
 assert.equal(still({}),tile);
 assert.deepEqual([tile.width,tile.height],[352,200]);
 assert.equal(data[0],255);assert.equal(data[8],0);
 assert.ok(data[4]>65&&data[4]<255);
 assert.equal(data[7],255)
});

test('Appearance restores before paint, responds to other tabs and works with storage blocked',()=>{
 const init=new Function('document','window','localStorage',read('theme/appearance.js'));
 const listeners={},root={dataset:{}},btn={
  hidden:true,setAttribute(key,v){this[key]=v},addEventListener(key,fn){listeners[key]=fn}
 };
 const env={documentElement:root,getElementById:()=>btn,addEventListener:btn.addEventListener,dispatchEvent(){}};
 let value='light';
 init(env,env,{getItem:()=>value,setItem:(key,v)=>{value=v}});
 assert.equal(root.dataset.theme,'light');
 listeners.DOMContentLoaded();
 assert.equal(btn['aria-label'],'Switch to dark mode');
 listeners.click();
 assert.equal(value,'dark');
 assert.equal(btn['aria-label'],'Switch to light mode');
 value='light';listeners.storage({key:'after-hours:theme'});
 assert.equal(root.dataset.theme,'light');
 value='invalid';listeners.pageshow({persisted:true});
 assert.equal(root.dataset.theme,'dark');
 const blocked=()=>{throw Error('Storage disabled')};
 init(env,env,{getItem:blocked,setItem:blocked});
 listeners.DOMContentLoaded();listeners.click();
 assert.equal(root.dataset.theme,'light')
});

test('All reader routes and Studio offer one appearance switch and Preview follows Studio',async t=>{
 const {db}=temporary(t),url='https://journal.test/blog/';
 const entry={...sample,draft:false};
 const site=lib.transform({entries:[entry]},'/blog/');
 const empty=lib.transform({entries:[]},'/blog/');
 const editor=await (await lib.handle(request('studio/'),db,true)).text();
 for(const html of [editor,lib.page(empty,'',url),...['','collections/projects/','posts/a-note/'].map(path=>lib.page(site,path,url))]){
  assert.equal(html.split('id="appearance"').length,2);
  assert.ok(html.includes('after-hours:theme'));
  assert.ok(!html.includes('@@appearance@@'))
 }
 const preview=await (await lib.handle(request('api/preview',sample),db,true)).text();
 assert.match(preview,/data-theme="dark"/);
 assert.ok(!preview.includes('id="appearance"'));
 assert.ok(!preview.includes('after-hours:theme'))
});

test('Only the parent can change a sandboxed figure theme and native palettes skip automatic correction',()=>{
 const appearance=new Function('document','parent','getComputedStyle','addEventListener','dispatchEvent',
  read('theme/visual-frame.js')+';return visualAppearance');
 for(const [background,native,adapt] of [
  ['rgb(0, 0, 0)',false,true],['rgb(12, 12, 12)',false,true],
  ['rgb(255, 255, 255)',false,false],['rgb(0, 0, 0)',true,false]
 ]){
  const root={dataset:native?{afterHoursTheme:'1'}:{}},style={},source={},events=[],handlers={};
  const doc={documentElement:root,createElement:()=>style,head:{append(){}},body:root,elementFromPoint:()=>root};
  const setup=appearance(doc,source,()=>({backgroundColor:background}),(k,fn)=>handlers[k]=fn,e=>events.push(e.type));
  setup('dark');handlers.DOMContentLoaded();
  handlers.message({source:{},data:'ah:light'});handlers.message({source,data:'light'});
  assert.equal(root.dataset.ahTheme,'dark');
  assert.equal(style.textContent,'');
  handlers.message({source,data:'ah:light'});
  assert.equal(root.dataset.ahTheme,'light');
  assert.equal(style.textContent.includes('invert(1)'),adapt);
  handlers.message({source,data:'ah:light'});handlers.message({source,data:'ah:dark'});
  assert.equal(style.textContent,'');
  assert.deepEqual(events,['after-hours-theme','after-hours-theme'])
 }
 const prompt=new Function(read('studio/interactives.js')+';return modePrompt()')();
 for(const key of ['data-after-hours-theme="1"','dataset.ahTheme','after-hours-theme','paused'])assert.ok(prompt.includes(key))
});

test('All posts switches interactive stills in place and leaves photographs unchanged',()=>{
 let day=false,update;
 const doc={defaultView:{addEventListener(key,fn){assert.equal(key,'appearancechange');update=fn}}};
 const feed=new Function('Image','IntersectionObserver','ResizeObserver','document','lightArtwork',
  read('theme/archive.js')+';return archiveThumbnails("/")'
 )(class {},class {disconnect(){}},class {},doc,()=>day);
 const images=[],box={setAttribute(){},append(img){images.push(img)}};
 const post={poster:'/night.webp',lightPoster:'/day.webp'};
 feed.add(box,post);feed.add(box,{},'/photo.png');
 assert.equal(images[0].src,'/night.webp');
 day=true;update();assert.equal(images[0].src,'/day.webp');
 feed.add(box,post);assert.equal(images[2].src,'/day.webp');
 day=false;update();
 assert.deepEqual(images.map(img=>img.src),['/night.webp','/photo.png','/night.webp']);
 feed.reset();day=true;update();assert.equal(images[0].src,'/night.webp')
});
