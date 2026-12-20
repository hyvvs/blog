import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export function bundle(embedded=false){
 const files={};
 for(const file of ['app.js','leads.js','style.css','spacegrotesk.ttf','mono.ttf','mark.svg']){
  const bin=file.endsWith('.ttf');
  files['assets/'+file]={text:fs.readFileSync(path.join(root,'theme',file),bin?'base64':'utf8'),bin};
 }
 for(const name of ['model.js','three-LICENSE.txt'])files['assets/'+name]={text:read('vendor/'+name),bin:false};
 // Keep Studio tools out of the Pages asset manifest. Both views use the
 // same standing-wave renderer, figure controls and Markdown lexer.
 const waves=read('theme/waves.js');
 files['assets/leads.js'].text=read('theme/steering.js')+'\n'+files['assets/leads.js'].text;
 files['assets/app.js'].text=waves+'\n'+files['assets/app.js'].text;
 const writer=['vendor/codemirror.js','vendor/marked.min.js','theme/waves.js','theme/steering.js','theme/leads.js','studio/figure-size.js','studio/figures.js','studio/reorder.js','studio/pairs.js','studio/resize.js','studio/writer.js'].map(read).join('\n;\n');
 const samples=JSON.parse(read('examples/posts.json'));
 for(const p of samples){
  const filename=path.join(root,'reference-images',p.slug+'.jpg');
  // The deployed Worker retrieves the private reference set from R2.
  if(embedded&&p.image){p.image='/samples/'+p.slug+'.jpg';continue}
  if(fs.existsSync(filename)){
   files['samples/'+p.slug+'.jpg']={bin:true,text:fs.readFileSync(filename,'base64')};
   p.image='/samples/'+p.slug+'.jpg';
  }
 }
 const figureCSS=read('theme/pairs.css')+'\n'+read('theme/steering.css');
 files['assets/style.css'].text+='\n'+figureCSS;
 const shell=read('theme/body.html');
 const imagePrivacy=read('studio/image-privacy.js')+'\n'+read('studio/avif-privacy.js')+'\n';
 const studio=read('studio/index.html').replace('</style>',()=>figureCSS+'</style>').replace('@@logic@@',()=>imagePrivacy+read('studio/portrait.js')+'\n'+read('studio/app.js')).replace('@@zip@@',()=>read('vendor/fflate-index.js'));
 const parser='const parser=(()=>{const module={exports:{}},exports=module.exports;\n'+read('vendor/marked.min.js')+'\n return module.exports;})();';
 return [parser,'const examples='+JSON.stringify(samples)+';', 'const shell='+JSON.stringify(shell)+', studio='+JSON.stringify(studio)+', resources='+JSON.stringify(files)+';','const writerSource='+JSON.stringify(writer)+';','const previewBridge='+JSON.stringify(read('studio/preview.js'))+';',read('studio/figure-size.js'),read('worker/engine.js'),read('worker/preview.js'),read('worker/media.js'),imagePrivacy,read('worker/github.js'),read('worker/access.js'),read('worker/index.js'), embedded?'export default service;':'export {cleanImage,isMedia,validateMedia,handle,publishTree,githubPublisher,fromFiles,applyAction,transform,rss,page,resources,writePost,parsePost,examples,validateEntry,isPublicImage,postImages,publicImages};'].join('\n')
}
export async function engine(){
 const src=bundle();return import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 fs.mkdirSync('dist/server',{recursive:true});fs.writeFileSync('dist/server/index.js',bundle(true));
}
