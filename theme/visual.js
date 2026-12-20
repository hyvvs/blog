// A configured scene stores only validated starting values for the same
// renderer as its original. No uploaded script is run as a native scene.
function sceneControls(kind){
 const range=(label,value,min,max,step)=>({type:'range',label,value,min,max,step});
 const list=(label,value,options)=>({type:'select',label,value,options});
 const specific={
  wave:{waveMode:list('Wave mode','2',['2','3'])},
  knot:{mode:list('Knot winding','3',['3','5'])},
  steering:{
   layers:range('Layers',7,4,10,1),side:range('Neurons per side',19,7,23,2),
   dose:list('Layer 3 offset','1',['-1','0','1']),
   warm:{type:'color',label:'Positive',value:'#ff9f4a'},cool:{type:'color',label:'Negative',value:'#54c7ff'}
  },
  pendulum:{world:list('Gravity','Earth',['Earth','Moon','Mars'])},
  lorenz:{rho:list('ρ','28',['28','20','36'])}
 };
 if(!Object.hasOwn(specific,kind))throw Error('Unknown scene.');
 return {...specific[kind],speed:range('Playback speed',1,.25,3,.25),zoom:range('Initial zoom',1,.5,2,.05),
  paused:{type:'toggle',label:'Start paused',value:false}}
}
function validControl(field,v){
 if(field.type==='color')return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
 if(field.type==='toggle')return typeof v==='boolean';
 if(field.type==='select')return field.options.includes(v);
 if(field.type!=='range'||!Number.isFinite(v)||v<field.min||v>field.max)return false;
 const n=(v-field.min)/field.step;
 return Number.isFinite(n)&&Math.abs(n-Math.round(n))<1e-6
}
function checkedScene(item){
 const schema=sceneControls(item.scene),values=item.values;
 if(typeof item.name!=='string'||item.name!==item.scene||Object.keys(item).length!==4||!values||
    Array.isArray(values)||Object.keys(values).length!==Object.keys(schema).length||
    !Object.entries(schema).every(([key,field])=>Object.hasOwn(values,key)&&validControl(field,values[key])))
  throw Error('Invalid scene settings.');
 return item
}

// An HTML upload is always a data asset, never a document served by the site.
// Use the same format check on import, upload, build and display.
function visualData(raw){
 const bad=()=>{throw Error('Choose a self-contained HTML document saved as UTF-8.')};
 let item;
 try{item=JSON.parse(raw)}catch{bad()}
 if(item?.format==='after-hours/scene-1')return checkedScene(item);
 if(item?.format!=='after-hours/1'||typeof item.html!=='string'||typeof item.name!=='string'||
    !/^[^\\/\x00-\x1f]{1,120}$/.test(item.name)||Object.keys(item).length!==3)bad();
 const html=item.html;
 if(!/^\s*(?:<!doctype\s+html\s*>\s*)?(?:<!--[\s\S]*?-->\s*)*<html(?:\s|>)/i.test(html)||
   !/<\/html\s*>\s*$/i.test(html)||html.includes('\0'))bad();
 // Catch common export mistakes up front. The browser sandbox and CSP
 // enforce the restrictions independently of these authoring checks.
 if(/<(?:iframe|frame|object|embed|base|form)\b|<meta\b[^>]*http-equiv\s*=\s*['"]?refresh\b/i.test(html)||
   /<(?:script|img|audio|video|source|link|use)\b[^>]*?\s(?:src|href)\s*=\s*['"]?\s*(?!data:|#)[a-z0-9_./-]/i.test(html)||
   /@import\s+(?:url|\x22|')/i.test(html))
  throw Error('Use one offline HTML file with inline scripts, styles and data. Remove external files, forms, frames and redirects.');
 return item
}
function visualFile(buffer){
 if(buffer.byteLength>5000000)throw Error('Keep packaged HTML under 5 MB.');
 return visualData(new TextDecoder('utf-8',{fatal:true}).decode(buffer))
}
