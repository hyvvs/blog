import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bundle} from './bundle.mjs';
function request(p,data){return new Request('https://journal.test/'+p,data?{method:'POST',body:JSON.stringify(data),headers:{Origin:'https://journal.test','X-After-Hours':'studio'}}:{})}
export {accessConfig,accessFetch,signedRequest,signAccess};
// Sign realistic Access tokens with a fresh test-only identity provider.
const testIssuer='https://journal-test.cloudflareaccess.com';
const testDomain='https://journal.test';
const testOwner='writer@example.test';
const testKey=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const testJwk={...await crypto.subtle.exportKey('jwk',testKey.publicKey),kid:'current'};
function accessConfig(){
 return {ACCESS_TEAM:new URL(testIssuer).host,ACCESS_AUD:'studio-audience',STUDIO_ORIGIN:testDomain,OWNER_EMAIL:testOwner}
}
async function signAccess(options={},header={}){
 const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');
 const now=Math.floor(Date.now()/1000);
 const data=encode({alg:'RS256',kid:'current',...header})+'.'+encode({iat:now,nbf:now,exp:now+3600,iss:testIssuer,sub:'one',type:'app',email:testOwner,aud:['studio-audience'],...options});
 const sig=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',testKey.privateKey,Buffer.from(data));
 return data+'.'+Buffer.from(sig).toString('base64url')
}
const certs=()=>Response.json({keys:[testJwk]});
function accessFetch(t,other=async()=>{throw Error('Unexpected request')}){
 t.mock.method(globalThis,'fetch',(url,opts)=>{
  // The pinned Workers runtime supports manual redirect handling. Never forward App authorization.
  assert.equal(opts.redirect,'manual');
  return url===testIssuer+'/cdn-cgi/access/certs'?certs():other(url,opts)
 })
}
async function signedRequest(path,body,user='owner'){
 const req=request(path,body);
 if(user)req.headers.set('Cf-Access-Jwt-Assertion',await signAccess({email:user==='owner'?testOwner:'reader@example.test'}));
 return req;
}
test('Every hosted route requires a verified owner, the configured issuer, audience and hostname',async t=>{
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 let reads=0;
 const env={...accessConfig(),BUCKET:{async get(){reads++;return null}}};
 accessFetch(t);
 for(const route of ['', 'assets/app.js','samples/one-turn.jpg','studio/','api/github','api/media','api/deployment','api/library','api/preview','api/upload','images/test.png','feed.xml','?examples=1']){
  const r=request(route);
  r.headers.set('Cf-Access-Authenticated-User-Email',testOwner);
  assert.equal((await worker.fetch(r,env)).status,403,route)
 }
 const valid=await signAccess();
 for(const jwt of ['invalid',valid.slice(0,-6)+'xxxxxx',await signAccess({email:'other@example.test'}),await signAccess({iss:'https://other.cloudflareaccess.com'}),await signAccess({aud:['another']}),await signAccess({exp:1}),await signAccess({nbf:3000000000}),await signAccess({type:'org'}),await signAccess({sub:''}),await signAccess({},{kid:'other'}),await signAccess({},{alg:'none'})]){
  const req=request('api/library');req.headers.set('Cf-Access-Jwt-Assertion',jwt);
  assert.equal((await worker.fetch(req,env)).status,403)
 }
 const req=await signedRequest('api/library');
 for(const k of Object.keys(accessConfig()))assert.equal((await worker.fetch(req,{...env,[k]:''})).status,403);
 assert.equal((await worker.fetch(new Request('https://other.test/api/library',{headers:req.headers}),env)).status,403);
 for(const path of ['api/library','api/upload','api/github','api/preview']){
  const r=await signedRequest(path,{kind:'register'});
  r.headers.set('Origin','https://other.test');assert.equal((await worker.fetch(r,env)).status,403);
  r.headers.set('Origin',testDomain);r.headers.delete('X-After-Hours');assert.equal((await worker.fetch(r,env)).status,403)
 }
 assert.equal(reads,0);
 const ok=await worker.fetch(req,env);
 assert.equal(ok.status,200);assert.match(ok.headers.get('Cache-Control'),/no-store/);
 assert.ok(reads>0)
});
test('Private image inventory paginates without exposing credentials or demo assets',async t=>{
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 accessFetch(t);
 const env={...accessConfig(),BUCKET:{async list({prefix,limit,cursor}){
  assert.equal(prefix,'journal/images/');assert.equal(limit,50);
  if(cursor==='next batch')return {objects:[{key:prefix+'spare.png',size:3}],truncated:false};
  return {objects:[{key:prefix+'cover.jpg',size:9},{key:prefix+'skip.json',size:90}],truncated:true,cursor:'next batch'}
 }}};
 assert.equal((await worker.fetch(await signedRequest('api/media',null,'other'),env)).status,403);
 const page=async p=>await (await worker.fetch(await signedRequest('api/media'+p),env)).json();
 assert.deepEqual(await page(''),{items:[{path:'images/cover.jpg',size:9}],next:'next batch'});
 assert.deepEqual(await page('?cursor=next%20batch'),{items:[{path:'images/spare.png',size:3}],next:''});
});
test('Pages is live only when its deployed revision matches the last Studio commit',async t=>{
 const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(bundle(true)).toString('base64'));
 const commit='a'.repeat(40);
 const env={...accessConfig(),BUCKET:{async get(key){return key==='studio-github/last'?{json:()=>({commit})}:null}}};
 let revision='b'.repeat(40),state='queued',conclusion=null;
 accessFetch(t,async (url,options)=>{
  assert.ok(!options.headers?.Authorization);
  if(url==='https://hyvvs.github.io/blog/deployment.json?commit='+commit)return Response.json({commit:revision});
  assert.ok(url.startsWith('https://api.github.com/repos/hyvvs/blog/actions/workflows/pages.yml/runs?head_sha='+commit));
  return Response.json({workflow_runs:[{event:'push',head_sha:commit,id:42,status:state,conclusion}]});
 });
 const status=async()=>await (await worker.fetch(await signedRequest('api/deployment'),env)).json();
 assert.deepEqual(await status(),{state:'Build in progress',run:42});
 state='completed';conclusion='failure';assert.match((await status()).state,/did not complete/);
 conclusion='success';assert.match((await status()).state,/unconfirmed/);
 revision=commit;assert.deepEqual(await status(),{state:'Live on Pages'});
});
