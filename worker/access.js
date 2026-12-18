// All Worker routes, including examples, image URLs and assets, require Access.
// The issuer and permitted origin come from deployment configuration, never the request.
const accessAlgorithm={name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'};
let accessKeys;
function decodeAccessPart(text){
 if(!/^[A-Za-z0-9_-]+$/.test(text))throw Error('Malformed token');
 return bytes(text.replaceAll('-','+').replaceAll('_','/'));
}
async function accessKey(issuer,kid){
 const now=Date.now();
 if(accessKeys?.issuer!==issuer||now>=accessKeys.until||
    (!accessKeys.keys.has(kid)&&now-accessKeys.loaded>60000)){
  const response=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'manual',signal:AbortSignal.timeout(6000)});
  if(!response.ok)throw Error('Signing keys unavailable');
  const {keys}=await response.json();
  const valid=keys.filter(k=>k.kty==='RSA'&&k.kid&&(!k.alg||k.alg==='RS256')&&(!k.use||k.use==='sig'));
  accessKeys={issuer,keys:new Map(valid.map(k=>[k.kid,k])),loaded:now,until:now+300000};
 }
 const key=accessKeys.keys.get(kid);
 if(!key)throw Error('Unknown signing key');
 return crypto.subtle.importKey('jwk',key,accessAlgorithm,false,['verify']);
}
async function studioOwner(request,env){
 const {STUDIO_ORIGIN:origin,ACCESS_TEAM:team,ACCESS_AUD:aud,OWNER_EMAIL:owner}=env;
 if(!origin||!owner||!aud||!team||!/^https:\/\/[a-z0-9.-]+$/.test(origin)||
    new URL(request.url).origin!==origin||!/^[a-z0-9-]+\.cloudflareaccess\.com$/.test(team))return null;
 const token=request.headers.get('Cf-Access-Jwt-Assertion');
 if(!token||token.length>16384)return null;
 try{
  const parts=token.split('.');
  if(parts.length!==3)return null;
  const [header,data,sig]=parts;
  const parse=part=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decodeAccessPart(part)));
  const h=parse(header);
  if(h.alg!=='RS256'||typeof h.kid!=='string'||!h.kid||h.crit)return null;
  const issuer='https://'+team;
  const key=await accessKey(issuer,h.kid);
  if(!await crypto.subtle.verify(accessAlgorithm,key,decodeAccessPart(sig),utf8(header+'.'+data)))return null;
  const p=parse(data),now=Math.floor(Date.now()/1000);
  if(p.iss!==issuer||p.type!=='app'||typeof p.sub!=='string'||!p.sub||
     !(Array.isArray(p.aud)?p.aud:[p.aud]).includes(aud)||
     !Number.isSafeInteger(p.exp)||p.exp<=now||!Number.isSafeInteger(p.iat)||p.iat>now+30||
     (p.nbf!==undefined&&(!Number.isSafeInteger(p.nbf)||p.nbf>now+30))||
     typeof p.email!=='string'||p.email.toLowerCase()!==owner.toLowerCase())return null;
  return owner.toLowerCase();
 }catch{return null}
}
