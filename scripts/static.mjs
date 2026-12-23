import fs from 'node:fs';
import path from 'node:path';
import {engine,root} from './bundle.mjs';
import {disk} from './disk.mjs';
const e=await engine(),store=disk(e),library=e.fromFiles(store.read());
const url=new URL(process.env.BLOG_URL||'https://hyvvs.github.io/blog/');
if(!url.pathname.endsWith('/'))url.pathname+='/';
const output=path.join(root,'_site');
fs.rmSync(output,{recursive:true,force:true});
function emit(name,data){
 const file=path.join(output,name);
 fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,data);
}
const d=e.transform(library,url.pathname);
for(const [k,v] of Object.entries(e.resources))if(k.startsWith('assets/'))emit(k,v.bin?Buffer.from(v.text,'base64'):v.text);
for(const f of ['spacegrotesk.txt','ibmplexmono.txt'])emit('assets/'+f,fs.readFileSync(path.join(root,'theme',f)));
for(const name of e.publicImages(library)){
 const file=path.join(root,'content',name);
 if(!fs.existsSync(file))throw Error('Missing published image: content/'+name);
 const bytes=fs.readFileSync(file);
 if(/\.(?:glb|webm|mp4|viz\.json)$/i.test(name))e.validateMedia(name.split('.').pop().toLowerCase(),bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
 emit(name,bytes);
}
if(process.env.ARCHIVE_PREVIEWS==='1'){
 const {buildPosters}=await import('./posters/render.mjs');
 await buildPosters(d,output,emit)
}
const paths=new Set(['',...d.posts.flatMap(p=>['posts/'+p.slug+'/','collections/'+p.label.toLowerCase()+'/'])]);
for(const route of paths)emit(route+'index.html',e.page(d,route,url.href));
emit('feed.xml',e.rss(d,url.href));
if(/^[a-f0-9]{40}$/.test(process.env.GITHUB_SHA||''))emit('deployment.json',JSON.stringify({commit:process.env.GITHUB_SHA}));
emit('.nojekyll','');
emit('sitemap.xml','<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+[...paths].map(k=>'<url><loc>'+url.href+k+'</loc></url>').join('')+'</urlset>');
console.log('Built',d.posts.length,'published posts at',output);
