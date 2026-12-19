// Run from the temporary build directory described in README.md.
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const here=process.cwd();
const {build}=createRequire(path.join(here,'package.json'))('esbuild');
const result=await build({
 stdin:{resolveDir:here,contents:`
  export {EditorState, StateEffect, StateField} from '@codemirror/state';
  export {EditorView, Decoration, WidgetType, keymap, placeholder} from '@codemirror/view';
  export {defaultKeymap, history, historyKeymap, redo, isolateHistory} from '@codemirror/commands';
 `},
 format:'iife',globalName:'StudioCM',target:'es2022',minify:true,
 write:false,bundle:true,metafile:true,legalComments:'none'
});
const notices=new Map();
for(const [file,entry] of Object.entries(Object.values(result.metafile.outputs)[0].inputs)){
 if(!entry.bytesInOutput||file==='<stdin>')continue;
 let dir=path.dirname(path.resolve(file));
 while(!fs.existsSync(path.join(dir,'package.json'))){
  if(dir===path.dirname(dir))throw Error(file);
  dir=path.dirname(dir)
 }
 const {name,version}=JSON.parse(fs.readFileSync(path.join(dir,'package.json')));
 const license=fs.readFileSync(path.join(dir,'LICENSE'),'utf8').trim();
 if(!notices.has(license))notices.set(license,new Set());
 notices.get(license).add(name+'@'+version)
}
const comments=[...notices].map(([license,packages])=>[...packages].join(', ')+'\n'+license).join('\n\n');
const dest=fileURLToPath(new URL('../vendor/codemirror.js',import.meta.url));
fs.writeFileSync(dest,'/*!\n'+comments+'\n*/\n'+result.outputFiles[0].text);
console.log('Built private writing tools with',Object.keys(result.metafile.inputs).length,'inputs')
