import http from 'node:http';
import {engine} from './bundle.mjs';
import {disk} from './disk.mjs';
const lib=await engine(),storage=disk(lib);
const a=process.argv,port=Number(a[a.indexOf('--port')+1])||Number(process.env.PORT)||5173;
const managed=process.env.SITES_MANAGED_LINUX_CONTAINER==='1';
http.createServer(async(req,res)=>{
 try{
  const host=req.headers.host;
  if(!managed&&!['localhost:'+port,'127.0.0.1:'+port].includes(host)){res.writeHead(403);return res.end()}
  const base=(managed&&req.headers['x-forwarded-proto']==='https'?'https':'http')+'://'+host;
  const r=new Request(new URL(req.url,base),{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})});
  const response=await lib.handle(r,storage,true,true);
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch(e){res.writeHead(400,{'Content-Type':'text/plain'});res.end(e.message)}
}).listen(port,managed?'0.0.0.0':'127.0.0.1',()=>console.log('After Hours · http://127.0.0.1:'+port+'/studio/'));
