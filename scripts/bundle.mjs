import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export function bundle(embedded=false){
 const files={};
 for(const file of ['app.js','style.css','spacegrotesk.ttf','mono.ttf','mark.svg']){
  const bin=file.endsWith('.ttf');
  files['assets/'+file]={text:fs.readFileSync(path.join(root,'theme',file),bin?'base64':'utf8'),bin};
 }
 const samples=JSON.parse(read('examples/posts.json'));
 for(const p of samples){
  const filename=path.join(root,'reference-images',p.slug+'.jpg');
  if(fs.existsSync(filename)){
   files['samples/'+p.slug+'.jpg']={bin:true,text:fs.readFileSync(filename,'base64')};
   p.image='/samples/'+p.slug+'.jpg';
  }
 }
 const shell=read('theme/body.html');
 const studio=read('studio/index.html').replace('@@logic@@',()=>read('studio/app.js')).replace('@@zip@@',()=>read('vendor/fflate-index.js'));
 const parser='const parser=(()=>{const module={exports:{}},exports=module.exports;\n'+read('vendor/marked.min.js')+'\n return module.exports;})();';
 return [parser,'const examples='+JSON.stringify(samples)+';', 'const shell='+JSON.stringify(shell)+', studio='+JSON.stringify(studio)+', resources='+JSON.stringify(files)+';',read('worker/engine.js'),read('worker/github.js'),read('worker/index.js'), embedded?'export default service;':'export {handle,publishTree,githubPublisher,fromFiles,applyAction,transform,rss,page,resources,writePost,parsePost,examples,validateEntry,isPublicImage,postImages,publicImages};'].join('\n')
}
export async function engine(){
 const src=bundle();return import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 fs.mkdirSync('dist/server',{recursive:true});fs.mkdirSync('dist/.openai',{recursive:true});if(fs.existsSync('.openai/hosting.json'))fs.copyFileSync('.openai/hosting.json','dist/.openai/hosting.json');else fs.writeFileSync('dist/.openai/hosting.json',JSON.stringify({d1:null,r2:'BUCKET'}));fs.writeFileSync('dist/server/index.js',bundle(true));
}
