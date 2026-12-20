// A null insertion point edits the lead. A replacement carries a guarded
// callback into the same picker so attachments can never change another row.
const visualMime='application/vnd.after-hours.visual+json';
const visualPrompt='Make a downloadable, self-contained UTF-8 HTML file for my After Hours article about [topic]. Show [visualization] and let the reader [interactions]. Use a complete HTML document, inline CSS and plain inline JavaScript. No CDN, external resources, requests, imports, frames, links, forms, storage, permissions, workers or eval. Embed any assets as data URLs. Keep the file under 4 MB. Use black, fine graphite rules, off-white type and one restrained accent. Fill the available 16:9 frame, use responsive canvas or SVG, and adapt to narrow screens and resizing. Make controls usable by touch and keyboard. Include reset, respect reduced motion and provide pause for animation. Return a single .html file ready to upload.';
const accepts={lead:'image/png,image/jpeg,image/webp,image/avif',animation:'image/gif,image/webp,video/mp4,video/webm,.mp4,.webm',model:'.glb,model/gltf-binary',html:'.html,.htm,text/html'};
const simulationNames={wave:'Standing waves',knot:'Torus knot',steering:'Neuron steering'};
const visualName=name=>name.replace(/^images\//,'').replace(/-?[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}\.viz\.json$/i,'').replace(/\.viz\.json$/i,'').replaceAll('-',' ')||'Custom interactive';
const mediaKind=path=>path.startsWith('simulation:')?path.slice(11):fileType(path).startsWith('image/')?'image':assetKind(path);
function mediaTitle(path){
 const kind=mediaKind(path);
 return simulationNames[kind]||experimentName(kind)||(kind==='html'?visualName(path):kind==='video'?'Animation':kind==='model'?'3D model':'Describe the image')
}
function mediaMarkup(path,caption=mediaTitle(path),width=null){
 const dest=path.startsWith('simulation:')||mediaKind(path)==='image'?path:'media:'+path;
 return figureMarkup({source:'![]('+dest+')',alt:''},width,caption)
}
function useMedia(point,path,caption){
 if(point){insertFigure(point,path,caption);return}
 const kind=mediaKind(path);
 if(simulationNames[kind])setLead({[kind]:true});
 else if(experimentOf(kind))setLead({experiment:kind});
 else setLead(kind==='image'?{image:path}:{asset:path});
 if(caption){post.alt=caption;$('alt').value=caption}
}
let previewCleanup;
function stopMediaPreview(){previewCleanup?.();previewCleanup=null}
$('modal').addEventListener('close',()=>{if(!$('modal').open){stopMediaPreview();$('mediaDemo')?.remove();uploadKind=null}});
const previewSlot='<div id="mediaDemo" class="writeMedia"></div>';
function mediaPreview(kind,src,alt,release){
 stopMediaPreview();
 const root=$('mediaDemo');root.replaceChildren();
 let view;
 if(kind==='image'){
  const img=new Image();img.alt=alt;img.src=src;img.referrerPolicy='no-referrer';root.append(img)
 }else{
  const area=document.createElement('div');area.className='inlineStage';root.append(area);
  view=createLead({lead:{kind,src,alt}},'/',matchMedia('(prefers-reduced-motion: reduce)'),root);
  area.append(view.layer);view.display(true)
 }
 previewCleanup=()=>{view?.dispose();root.replaceChildren();release?.()}
}
const graphForm='<label class="graphField"><span class="cap">Equation · y =</span><input id="formula" autocomplete="off" maxlength="120" spellcheck="false" aria-describedby="graphError"></label><p id="graphError" role="alert"></p>';
function graphPreview(initial){
 const formula=$('formula');
 function redraw(){
  let key;
  try{key=curveKey(formula.value)}
  catch(e){stopMediaPreview();$('graphError').textContent=e.message;return}
  $('graphError').textContent='';mediaPreview(key,'',experimentName(key));return key
 }
 formula.value=decodeURIComponent(initial.slice(6));formula.oninput=redraw;redraw();return redraw
}
function chooseGraph(point){
 const initial=point?.item?.kind||(!point&&post.experiment)||'';
 modal('Function graph',graphForm+previewSlot+'<p class="hint">Use x, a, pi, e, + − * / ^ and parentheses. Try sin(a*x), a*x^2 or exp(-x^2). The slider varies a from −5 to 5.</p>',[
  [point?.commit?'Replace figure':'Insert graph',()=>{
   const key=redraw();if(!key)return false;
   useMedia(point,'simulation:'+key)
  }],['Back',()=>{chooseLead(false,point);return false}]
 ]);
 const redraw=graphPreview(initial.startsWith('graph:')?initial:'graph:sin(a*x)');
 $('formula').select()
}
function choices(rows){
 return rows.map(([key,title,detail])=>'<button class="leadChoice" data-lead="'+key+'"><span>'+title+'</span><small>'+detail+'</small></button>').join('')
}
function useLabel(point){return point?.commit?'Replace figure':point?'Insert figure':'Use as lead'}
function chooseLead(simulation=false,point=null){
 const rows=simulation?[
  ['wave','Standing waves','Drag · rotate · change mode'],
  ['knot','Torus knot','Drag · zoom · change knot'],
  ['steering','Neuron steering','Rotate · step through layers · steer'],
  ['pendulum','Pendulum','Compare gravity on three worlds'],
  ['lorenz','Lorenz attractor','Rotate · vary ρ']
 ]:[
  ['lead','Image','JPG · PNG · WebP · AVIF'],
  ['animation','Animation','GIF · WebP · MP4 · WebM'],
  ['model','3D model','GLB'],
  ['simulation','Interactive simulation','5 built-in scenes'],
  ['graph','Function graph','Plot y = f(x, a)'],
  ['html','Custom interactive','HTML · ChatGPT prompt'],
  ['library','Media library','Reuse an upload']
 ];
 const help=simulation?'Choose a simulation to try it.':'Preview before adding. Files up to 15 MB, packaged HTML up to 5 MB.';
 const back=()=>{chooseLead(false,point);return false};
 modal(simulation?'Interactive simulation':point?.commit?'Replace figure':point?'Inline media':'Lead media',choices(rows)+'<p class="leadHint">'+help+'</p>',simulation?[['Back',back]]:[]);
 for(const b of $('msg').querySelectorAll('[data-lead]'))b.onclick=()=>{
  const key=b.dataset.lead;
  if(key==='simulation'){chooseLead(true,point);return}
  if(key==='graph'){chooseGraph(point);return}
  if(key==='html'){htmlPicker(point);return}
  if(key==='library'){browseMedia('',point).catch(e=>mediaIssue(e));return}
  if(simulation){
   const path='simulation:'+key,title=mediaTitle(path);
   modal(title,previewSlot,[[useLabel(point),()=>useMedia(point,path)],['Back',()=>{chooseLead(true,point);return false}]]);
   mediaPreview(key,'',title);return
  }
  file(key,point)
 };
 $('msg').querySelector('button').focus({preventScroll:true})
}
function mediaIssue(error){
 if(!$('modal').open){trouble(error);return}
 let message=$('mediaError');
 if(!message){message=document.createElement('p');message.id='mediaError';message.setAttribute('role','alert');$('msg').prepend(message)}
 message.textContent=error.message;$('modal').scrollTop=0
}
function htmlPicker(point){
 modal('Custom interactive','<p>Choose one trusted, offline HTML file. Scripts run in an isolated frame. Use inline code and embedded assets. Keep the packaged file under 5 MB. Publishing shares the filename and source.</p>'+
  '<button class="light" id="chooseHTML">Choose HTML file</button><p>Creating a new figure? Copy this prompt and replace the words in brackets.</p>'+
  '<textarea aria-label="ChatGPT prompt" readonly rows="6" id="visualPrompt"></textarea><button class="border" id="copyPrompt">Copy ChatGPT prompt</button>',[
   ['Back',()=>{chooseLead(false,point);return false}]
  ]);
 $('visualPrompt').value=visualPrompt;
 $('chooseHTML').onclick=()=>file('html',point);
 $('copyPrompt').onclick=async e=>{
  const button=e.currentTarget,field=$('visualPrompt');
  try{await navigator.clipboard.writeText(field.value);button.textContent='Copied'}
  catch{field.select();button.textContent='Selected · Ctrl+C or ⌘C'}
 }
}
function file(kind,point){
 if(saving||uploading)return;
 uploadKind={kind,point};$('file').accept=accepts[kind];$('file').value='';$('file').click()
}
async function confirmUpload(point,body,type,caption){
 const target=post,button=$('buttons').firstChild;
 if(uploading||saving)return;
 uploading=true;button.textContent='Uploading…';$('msg').inert=true;
 const dialog=$('modal'),lock=e=>e.preventDefault();
 dialog.addEventListener('cancel',lock);
 for(const b of [$('close'),...$('buttons').children])b.disabled=true;
 try{
  const path=await uploadMedia(body,type);
  if(post===target)useMedia(point,path,caption);
  dialog.close()
 }catch(e){button.textContent=useLabel(point);mediaIssue(e)}
 finally{
  uploading=false;dialog.removeEventListener('cancel',lock);$('msg').inert=false;
  for(const b of [$('close'),...$('buttons').children])b.disabled=false;
  saveLabel()
 }
}
$('file').onchange=async()=>{
 const input=$('file').files[0],target=post,choice=uploadKind;
 if(!input||uploading||saving||!choice)return;
 const {kind,point}=choice,screen=$('msg').firstChild;
 const active=()=>post===target&&choice===uploadKind&&$('modal').open&&$('msg').firstChild===screen;
 try{
  if(!input.size||input.size>15000000)throw Error('Choose a non-empty file up to 15 MB.');
  let type=/\.(mp4|webm|glb)$/i.test(input.name)?fileType(input.name):input.type||fileType(input.name);
  let body=input,caption;
  if(kind==='html'){
   if(!/\.html?$/i.test(input.name)||input.size>5000000)throw Error('Choose an .html file under 5 MB.');
   const html=new TextDecoder('utf-8',{fatal:true}).decode(await input.arrayBuffer());
   const raw=JSON.stringify({format:'after-hours/1',name:input.name,html});
   body=new Blob([raw],{type:visualMime});type=visualMime;
   if(body.size>5000000)throw Error('The packaged HTML exceeds 5 MB. Use a smaller file.');
   visualData(raw);caption=input.name.replace(/\.html?$/i,'').replace(/[-_]+/g,' ')
  }else if(!accepts[kind].split(',').includes(type))throw Error('Choose a matching media type.');
  if(kind==='model')await (await modelTools()).check(await input.arrayBuffer());
  if(type.startsWith('video/'))await checkMovie(input);
  if(!active())return;
  const display=type.startsWith('image/')?'image':kind==='model'?'model':kind==='html'?'html':'video';
  modal('Preview media',previewSlot+'<p>'+esc(input.name)+'</p>',[
   [useLabel(point),()=>{confirmUpload(point,body,type,caption);return false}],
   ['Choose another',()=>{file(kind,point);return false}],
   ['Back',()=>{chooseLead(false,point);return false}]
  ]);
  const url=URL.createObjectURL(body);
  mediaPreview(display,url,input.name,()=>URL.revokeObjectURL(url))
 }catch(e){if(active())mediaIssue(e)}
};

// Filter by type, caption or the post using an upload. Never run files
// while listing them. Only a selected item gets a live preview.
async function browseMedia(cursor='',point=insertionPoint(),manage=false){
 const target=post,entries=[],screen=$('msg').firstChild;
 do{
  const page=await (await api('/api/media?cursor='+encodeURIComponent(cursor))).json();
  entries.push(...page.items);cursor=page.next
 }while(cursor);
 if(target!==post||!$('modal').open||screen!==$('msg').firstChild)return;
 const uploads=entries.map(item=>{
  const path=item.path,uses=data.entries.filter(p=>p.media?.includes(path));
  const names=uses.map(p=>p.name);
  if(data.avatar===path)names.unshift('Author profile');
  if(data.portrait?.original===path)names.unshift('Full profile photo');
  const label=mediaKind(path)==='html'?visualName(path):uses.find(p=>(p.asset===path||p.image===path)&&p.alt)?.alt||names[0]||path.slice(7,15);
  return {...item,label,where:names.join(', '),type:mediaKind(path)==='html'?'HTML':path.split('.').pop().toUpperCase()}
 });
 let search='';
 function list(){
  modal('Media library','<input id="findUpload" type="search" aria-label="Search uploads" placeholder="Search title, article or format"><div id="uploadList"></div>',[
   ['Back',()=>{if(manage)$('manage').click();else chooseLead(false,point);return false}]
  ]);
  const input=$('findUpload'),area=$('uploadList');input.value=search;
  function show(){
   search=input.value;area.replaceChildren();
   for(const item of uploads){
    if(!(item.type+' '+item.label+' '+item.where+' '+item.path).toLowerCase().includes(search.trim().toLowerCase()))continue;
    const b=document.createElement('button');b.className='leadChoice';
    b.innerHTML='<span>'+esc(item.label)+'</span><small>'+esc(item.type)+' · '+Math.ceil(item.size/1024)+' KB</small>';
    b.onclick=()=>inspect(item);area.append(b)
   }
   if(!area.childElementCount)area.textContent=entries.length?'No matching uploads.':'No uploads yet. Add a file to a draft to keep it here.'
  }
  input.oninput=show;show()
 }
 function inspect({path,label,where,type}){
  const actions=manage?[
   ['Use as cover',()=>{useMedia(null,path);write()}],
   ['Insert figure',()=>{write();insertFigure(point,path)}]
  ]:[[useLabel(point),()=>useMedia(point,path)]];
  modal('Uploaded media',previewSlot+'<p>'+esc(label)+' · '+esc(type)+'</p><p>'+esc(where?'In '+where:'No saved post uses this file.')+'</p>',[
   ...actions,['Download',()=>{
    (async()=>{
     const blob=await (await api('/'+path)).blob();
     if(type==='HTML'){
      const data=visualFile(await blob.arrayBuffer());download(data.name,data.html,'text/html')
     }else download(path.slice(7),blob,blob.type)
    })().catch(mediaIssue);return false
   }],['Back',()=>{list();return false}]
  ]);
  mediaPreview(mediaKind(path),'/'+path,label)
 }
 list()
}
$('editLead').onclick=()=>{
 const path=post.asset||post.image||'simulation:'+(post.experiment||(post.wave?'wave':post.steering?'steering':'knot'));
 const kind=mediaKind(path),graph=kind.startsWith('graph:');
 const point=insertionPoint();
 modal('Edit lead',(graph?graphForm:'')+previewSlot+'<label><span class="cap">Description</span><input id="leadText"></label>',[
  ['Apply',()=>{
   if(graph){
    const key=redraw();if(!key)return false;post.experiment=key
   }
   $('alt').value=post.alt=$('leadText').value.trim();thumb();change()
  }],
  ['Replace',()=>{chooseLead();return false}],
  ['Duplicate in article',()=>{
   const key=graph&&redraw();if(graph&&!key)return false;
   insertFigure(point,key?'simulation:'+key:path,$('leadText').value.trim()||undefined)
  }],
  ['Remove',()=>setLead()]
 ]);
 $('leadText').value=post.alt||'';
 const redraw=graph?graphPreview(kind):mediaPreview(kind,kind==='image'||kind==='html'||kind==='model'||kind==='video'?photo(path):'',post.alt||mediaTitle(path))
};
