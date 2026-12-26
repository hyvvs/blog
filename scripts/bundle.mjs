import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
export const root=fileURLToPath(new URL('../',import.meta.url));
export const read=file=>fs.readFileSync(path.join(root,file),'utf8');
export function bundle(embedded=false){
 const files={};
 for(const file of ['app.js','leads.js','style.css','spacegrotesk.ttf','mono.ttf','mark.svg','seal.webp']){
  const bin=/\.(ttf|webp)$/.test(file);
  files['assets/'+file]={text:fs.readFileSync(path.join(root,'theme',file),bin?'base64':'utf8'),bin};
 }
 for(const name of ['model.js','three-LICENSE.txt'])files['assets/'+name]={text:read('vendor/'+name),bin:false};
 // Keep Studio tools out of the Pages asset manifest. Both views use the
 // same standing-wave renderer, figure controls and Markdown lexer.
 // Input modality belongs to each document, including the opaque visual frame.
 const focus=read('theme/focus.html');
 const frame=read('theme/visual-frame.js').replace("'@@focus@@'",()=>JSON.stringify(focus));
 const waves=read('theme/waves.js');
 files['assets/leads.js'].text=read('theme/visual.js')+'\n'+frame+'\n'+read('theme/equations.js')+'\n'+read('theme/experiments.js')+'\n'+read('theme/steering.js')+'\n'+files['assets/leads.js'].text;
 files['assets/app.js'].text=waves+'\n'+read('theme/archive.js')+'\n'+files['assets/app.js'].text+'\n'+read('theme/reading.js')+'\nstartReader();';
 const writer=['vendor/codemirror.js','vendor/marked.min.js','theme/waves.js','theme/visual.js','theme/visual-frame.js','theme/steering.js','theme/experiments.js','theme/leads.js','studio/figure-size.js','studio/figures.js','studio/reorder.js','studio/pairs.js','studio/resize.js','studio/writer.js'].map(file=>file==='theme/visual-frame.js'?frame:read(file)).join('\n;\n');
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
 const figureCSS=read('theme/visual.css')+'\n'+read('theme/pairs.css')+'\n'+read('theme/steering.css')+'\n'+read('theme/experiments.css');
 files['assets/style.css'].text+='\n'+figureCSS+'\n'+read('theme/reading.css');
 const appearanceCSS=read('theme/appearance.css');
 const appearanceBoot='<script>'+read('theme/appearance.js')+'</script>';
 const appearanceButton=read('theme/appearance.html').trim();
 files['assets/style.css'].text+='\n'+appearanceCSS;
 const shell=focus+read('theme/body.html').replace('@@appearance@@',appearanceButton);
 // Keep the new shell and reader in sync across cached Pages releases.
 const version=createHash('sha256').update(shell).update(files['assets/mark.svg'].text).update(files['assets/seal.webp'].text).update(files['assets/app.js'].text)
  .update(files['assets/leads.js'].text).update(files['assets/style.css'].text).digest('hex').slice(0,12);
 const imagePrivacy=read('studio/image-privacy.js')+'\n'+read('studio/avif-privacy.js')+'\n';
 const studio=read('studio/index.html').replace('@@appearance@@',appearanceButton).replace('<style>',appearanceBoot+'<style>').replace('@@equations@@',()=>read('theme/equations.js')).replace('</style>',()=>figureCSS+'\n'+read('studio/media.css')+'\n'+appearanceCSS+'</style>'+focus).replace('@@logic@@',()=>imagePrivacy+read('studio/portrait.js')+'\n'+read('studio/recovery.js')+'\n'+read('studio/app.js')+'\n'+read('studio/posts.js')+'\n'+read('studio/media.js')+'\n'+read('studio/theme-check.js')+'\n'+read('studio/interactives.js')+'\n'+read('studio/research.js')).replace('@@zip@@',()=>read('vendor/fflate-index.js'));
 const parser='const parser=(()=>{const module={exports:{}},exports=module.exports;\n'+read('vendor/marked.min.js')+'\n return module.exports;})();';
 return [parser,'const readerVersion='+JSON.stringify(version)+';', 'const examples='+JSON.stringify(samples)+';', 'const appearanceBoot='+JSON.stringify(appearanceBoot)+', appearanceButton='+JSON.stringify(appearanceButton)+';', 'const shell='+JSON.stringify(shell)+', studio='+JSON.stringify(studio)+', resources='+JSON.stringify(files)+';','const writerSource='+JSON.stringify(writer)+';','const previewBridge='+JSON.stringify(read('studio/preview.js'))+';',read('studio/figure-size.js'),read('theme/equations.js'),read('worker/notes.js'),read('worker/engine.js'),read('worker/preview.js'),read('theme/visual.js'),read('worker/media.js'),imagePrivacy,read('worker/github.js'),read('worker/access.js'),read('worker/index.js'), embedded?'export default service;':'export {cleanImage,isMedia,validateMedia,handle,publishTree,githubPublisher,fromFiles,applyAction,transform,rss,page,resources,writePost,parsePost,examples,validateEntry,isPublicImage,postImages,publicImages};'].join('\n')
}
export async function engine(){
 const src=bundle();return import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 fs.mkdirSync('dist/server',{recursive:true});fs.writeFileSync('dist/server/index.js',bundle(true));
}
