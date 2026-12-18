import http from 'node:http';
import {publisher} from './publish.mjs';
import {engine,root} from './bundle.mjs';
import {disk} from './disk.mjs';
const lib=await engine(),storage=disk(lib);
const a=process.argv,port=Number(a[a.indexOf('--port')+1])||Number(process.env.PORT)||5173;
const managed=process.env.SITES_MANAGED_LINUX_CONTAINER==='1';
const publish=publisher(root,storage,lib);
http.createServer(async(req,res)=>{
 try{
  const host=req.headers.host;
  if(!managed&&!['localhost:'+port,'127.0.0.1:'+port].includes(host)){res.writeHead(403);return res.end()}
  const base=(managed&&req.headers['x-forwarded-proto']==='https'?'https':'http')+'://'+host;
  const r=new Request(new URL(req.url,base),{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})});
  if(!managed&&req.url==='/api/git'&&req.method==='POST'&&r.headers.get('Origin')===base&&r.headers.get('X-After-Hours')==='studio'){
   try{
    const outcome=await publish(await r.json());
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(outcome));
   }catch(e){res.writeHead(409,{'Content-Type':'text/plain'});res.end(e.code?'Check that Git is installed and this is a clone of hyvvs/blog.':e.message)}
   return;
  }
  const response=await lib.handle(r,storage,true,!managed);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch(e){res.writeHead(400,{'Content-Type':'text/plain'});res.end(e.message)}
}).listen(port,managed?'0.0.0.0':'127.0.0.1',()=>console.log('After Hours · http://127.0.0.1:'+port+'/studio/'));
