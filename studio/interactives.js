// Library organisation is private. The only public reference is an existing
// simulation token or a new, immutable .viz.json asset.
const starterScenes={
 wave:'Drag to rotate and switch between wave modes.',
 knot:'Rotate a torus knot and compare two windings.',
 steering:'Trace a change through a toy neural network.',
 pendulum:'Compare gravity on Earth, the Moon and Mars.',
 lorenz:'Rotate a trajectory and vary the parameter ρ.'
};
const interactivePath=path=>/^\/?images\/[\w.-]+\.viz\.json$/i.test(path)||path.startsWith('simulation:')&&Object.hasOwn(starterScenes,path.slice(11));
const readCatalog=async()=>await (await api('/api/interactives')).json();
async function saveCatalog(catalog,items){
 const response=await (await api('/api/interactives',{revision:catalog.revision,items})).json();
 Object.assign(catalog,{revision:response.revision,items})
}
async function restoreCatalog(saved,uploaded){
 const catalog=await readCatalog(),items={...catalog.items};
 for(const [path,row] of Object.entries(saved)){
  const key=path.startsWith('simulation:')?path:uploaded.get(path);
  if(key&&interactivePath(key)&&!Object.hasOwn(items,key))items[key]=row
 }
 await saveCatalog(catalog,items)
}

function modePrompt(){
 return 'Put data-after-hours-modes="1" on the opening <html> tag. Use document.querySelector(\'meta[name="after-hours-view"]\')?.content === "cover" to detect a cover. Mark every group of controls with data-ah-controls. In a cover show only the artwork, without controls, labels or readouts. In articles let the figure fill the frame. Prefer direct manipulation. Include only controls the article needs, in one quiet row, with Pause/Play for motion. Keep author settings in Writing Studio. Omit extra panels, menus, toolbars and duplicate readouts. Add Explore + only if explicitly requested. If requested, Done × or Escape closes it without changing the camera, edits or playback. Use Home on the focused figure for Reset. Handle focus, keyboard, touch and widths down to 240 px. Add data-after-hours-theme="1" to the opening <html> tag. Use document.documentElement.dataset.ahTheme === "light" to detect light mode, otherwise start dark. On window event "after-hours-theme", read it again and redraw even when paused, preserving the camera, controls and time. Design two native palettes for the same geometry. Dark page #000000, ink #f2f3f4, muted #adb5bc. Light page #f8f8f5, ink #151616, muted #535653. The reader blends white into light paper, so paint white or transparent in light mode. If you embed media use #f8f8f5 directly. Use deeper accents of the same hues in light mode. Use Space Grotesk with a system sans fallback, IBM Plex Mono with a monospace fallback for labels. Do not fetch fonts. Aim for text contrast of at least 4.5:1 and essential marks of at least 3:1. Set the palette before first paint. Style text, axes, grid, focus, buttons and canvas or SVG explicitly. Never invert the page or recolour photos, videos or GIFs. Do not depend on the OS theme. No parent messaging. Test dark, light and switching back while paused at narrow and wide sizes, in cover and article. Verify legibility, no clipping and no state reset.'
}
function settingsPrompt(){
 const example={speed:{type:'range',label:'Speed',min:.25,max:3,step:.25,value:1},ink:{type:'color',label:'Line',value:'#e2e8eb'},grid:{type:'toggle',label:'Grid',value:true},shape:{type:'select',label:'Shape',options:['Line','Dots'],value:'Line'}};
 return 'Make the most useful starting values editable in Writing Studio. Include exactly one <script id="after-hours-settings" type="application/json">'+JSON.stringify(example)+'<\/script> before the main script. Adapt this example to the visualization. Use strict JSON with 1 to 12 named fields, labels and values. Use only these four control types, ranges with a positive step and string options for selects. Read it with const settings=JSON.parse(document.getElementById("after-hours-settings").textContent) and actually use each settings.key.value on load and Reset. Keep the visualization usable on its own.'
}

// The opt-in settings block is data. Read it as text without parsing the
// uploaded page into Studio's document or evaluating any of its scripts.
function htmlSettings(html){
 const tag=/<script\b(?=[^>]*\sid\s*=\s*["']after-hours-settings["'])(?=[^>]*\stype\s*=\s*["']application\/json["'])[^>]*>([\s\S]*?)<\/script\s*>/gi;
 const match=tag.exec(html);
 if(!match)return null;
 const invalid=()=>{throw Error('Check after-hours-settings. Use 1–12 labelled controls with valid starting values. See Copy ChatGPT prompt.')};
 if(tag.test(html)||match[1].length>16000)invalid();
 let fields;
 try{fields=JSON.parse(match[1])}catch{invalid()}
 const label=v=>typeof v==='string'&&v.trim()&&v.length<=60;
 if(!fields||Array.isArray(fields)||typeof fields!=='object'||!Object.keys(fields).length||Object.keys(fields).length>12)invalid();
 for(const [key,f] of Object.entries(fields)){
  if(!/^[a-zA-Z][\w-]{0,40}$/.test(key)||Object.hasOwn(Object.prototype,key)||!f||!label(f.label))invalid();
  if(f.type==='range'&&(![f.min,f.max,f.step].every(Number.isFinite)||f.min>=f.max||f.step<=0||
     Math.max(Math.abs(f.min),Math.abs(f.max))>1e9||f.step>f.max-f.min||(f.max-f.min)/f.step>1000000))invalid();
  if(f.type==='select'&&(!Array.isArray(f.options)||f.options.length>40||!f.options.every(label)))invalid();
  if(!validControl(f,f.value))invalid()
 }
 const start=match.index+match[0].indexOf('>')+1;
 return {fields,render:()=>html.slice(0,start)+JSON.stringify(fields).replace(/</g,'\\u003c')+html.slice(start+match[1].length)}
}
const fieldValues=fields=>Object.fromEntries(Object.entries(fields).map(([k,f])=>[k,f.value]));
function starterFile(scene){
 return {format:'after-hours/scene-1',name:scene,scene,values:fieldValues(sceneControls(scene))}
}

function settingForm(fields,onChange){
 const controls=$('vizFields');
 for(const [key,f] of Object.entries(fields)){
  const row=document.createElement('label'),name=document.createElement('span');
  name.textContent=f.label;
  const input=document.createElement(f.type==='select'?'select':'input');
  input.setAttribute('aria-label',f.label);input.dataset.setting=key;
  row.append(name,input);
  if(f.type==='select')for(const v of f.options)input.add(new Option(v,v));
  else input.type=f.type==='toggle'?'checkbox':f.type;
  if(f.type==='range'){
   input.min=f.min;input.max=f.max;input.step=f.step
  }
  const value=document.createElement('output');
  if(f.type==='range')name.append(value);
  function refresh(){
   if(f.type==='toggle')input.checked=f.value;
   else input.value=f.value;
   value.textContent=String(f.value)
  }
  input.oninput=()=>{
   const v=f.type==='range'?input.valueAsNumber:f.type==='toggle'?input.checked:input.value;
   if(!validControl(f,v)){refresh();return}
   f.value=v;value.textContent=String(v);onChange()
  };
  refresh();controls.append(row)
 }
}

// Remember inspected versions until reload, without running the rest of the library.
const themeChecks=new Map();
function openInteractives(point,selected){
 const target=post;
 let catalog,paths,search='',filter='all',busy=false;
 const library={list,preview};
 let selection=0;
 const back=()=>{chooseLead(false,point);return false};
 const active=node=>post===target&&$('modal').open&&node.isConnected;
 function info(path){
  const scene=path.startsWith('simulation:')?path.slice(11):'';
  return catalog.items[path]||{name:mediaTitle(path),description:starterScenes[scene]||'',folder:'',favorite:false,previous:false}
 }
 function folders(){
  return [...new Set(paths.map(p=>info(p).folder).filter(Boolean))].sort()
 }
 function list(){
  modal('Interactive',
   '<div class="vizBar"><button id="newHTML" class="light">Upload HTML</button><button id="promptHelp" class="border">ChatGPT prompt</button></div>'+
   '<div class="vizBar"><input id="findViz" type="search" aria-label="Search interactives" placeholder="Search library"><select aria-label="Filter library" id="vizFilter"></select></div>'+
   '<div id="vizList"></div>',[['Back',back]]);
  const menu=$('vizFilter'),input=$('findViz'),area=$('vizList');
  for(const [value,name] of [['all','All'],['star','Favourites'],['old','Earlier versions'],...folders().map(s=>['folder:'+s,s])])menu.add(new Option(name,value));
  input.value=search;menu.value=filter;
  if(!menu.value)menu.value='all';
  function draw(){
   search=input.value;filter=menu.value;area.replaceChildren();
   const matches=paths.filter(path=>{
    const f=info(path);
    if(f.previous!==(filter==='old')||filter==='star'&&!f.favorite||filter.startsWith('folder:')&&f.folder!==filter.slice(7))return false;
    const uses=postsUsing(path).map(p=>p.name);
    const terms=[f.name,f.description,f.folder,path,...uses].join(' ');
    return terms.toLowerCase().includes(search.trim().toLowerCase())
   }).sort((a,b)=>Number(info(b).favorite)-Number(info(a).favorite));
   for(const path of matches){
    const row=document.createElement('div'),open=document.createElement('button'),star=document.createElement('button');
    const f=info(path);
    row.className='vizRow';open.className='vizOpen';open.dataset.visual=path;
    open.innerHTML='<span>'+esc(f.name)+'</span><small>'+esc([themeChecks.get(path),f.folder,f.description].filter(Boolean).join(' · ')||'Open preview')+'</small>';
    star.className='vizStar';star.textContent=f.favorite?'★':'☆';star.setAttribute('aria-pressed',String(f.favorite));
    star.setAttribute('aria-label','Favourite '+f.name);star.title='Favourite';
    star.onclick=async()=>{
     if(busy)return;
     busy=true;
     try{
      await saveCatalog(catalog,{...catalog.items,[path]:{...f,favorite:!f.favorite}});
      if(active(area)){draw();[...area.children].find(r=>r.firstChild.dataset.visual===path)?.lastChild.focus()}
     }catch(e){if(active(area))mediaIssue(e)}finally{busy=false}
    };
    open.onclick=()=>{if(!busy)inspect(path)};
    row.append(open,star);area.append(row)
   }
   if(!matches.length)area.textContent='No matches. Try All or clear the search.'
  }
  $('newHTML').onclick=()=>htmlPicker(point,library);
  $('promptHelp').onclick=()=>{htmlPicker(point,library);$('visualPrompt').focus();$('visualPrompt').select()};
  input.oninput=menu.onchange=draw;draw()
 }
 async function inspect(path){
  const index=++selection;
  const node=$('msg').firstChild;
  try{
   const item=path.startsWith('simulation:')?starterFile(path.slice(11)):visualFile(await (await api('/'+path)).arrayBuffer());
   if(active(node)&&index===selection)preview(path,item)
  }catch(e){if(active(node))mediaIssue(e)}
 }
 function preview(path,item,fresh=false){
  const scene=item.scene,config=scene?null:htmlSettings(item.html);
  const fields=scene?sceneControls(scene):config?.fields||{};
  if(scene)for(const [k,f] of Object.entries(fields))f.value=item.values[k];
  const initial=JSON.stringify(fieldValues(fields));
  const changed=()=>initial!==JSON.stringify(fieldValues(fields));
  function generate(){
   if(!changed())return item;
   if(scene)return {...item,values:fieldValues(fields)};
   return {...item,html:config.render()}
  }
  const original=path?info(path):{name:item.name.replace(/\.html?$/i,'').replace(/[-_]+/g,' ').slice(0,90)||'Interactive',description:'',folder:'',favorite:false,previous:false};
  const action=point?.lead?'Apply to lead':useLabel(point);
  const save=mode=>()=>{commit(mode);return false};
  const actions=[
   [action,save('insert')],[fresh&&path?'Save replacement':'Save to library',save('save')],
   ...(!fresh?[['Duplicate',save('copy')]]:[]),
   ...(!scene&&!fresh?[['Download HTML',()=>{download(item.name,item.html,'text/html');return false}],
    ['Replace HTML',()=>{htmlPicker(point,library,path);return false}]]:[]),
   ...(fresh?[['Choose another',()=>{file('html',point,{library,previous:path});return false}]]:[]),
   ['Back',()=>{list();return false}]
  ];
  const settings=Object.keys(fields).length>0;
  modal(fresh?'Preview interactive':original.name,previewSlot+
   (settings?'<div class="vizBar"><span class="cap">Starting settings</span><button id="vizReset">Reset settings</button></div><div id="vizFields"></div>':
    '<p>This file uses its own controls. To edit starting values, use the ChatGPT prompt to add settings.</p>')+
   '<p id="vizHint"></p><details id="vizDetails"><summary>Library details</summary>'+
   '<label>Name<input id="vizName" maxlength="90" required></label>'+
   '<label>Description<input id="vizDesc" maxlength="240"></label>'+
   '<label>Folder<input id="vizFolder" maxlength="48" list="folders" placeholder="Choose or create a folder"></label><datalist id="folders"></datalist>'+
   '<label><input id="vizFav" type="checkbox"> Favourite</label>'+
   '<p>Private labels stay in Studio. Publishing shares the file and its settings.</p></details>',actions);
  const screen=$('mediaDemo');
  $('vizName').value=original.name;$('vizDesc').value=original.description;
  $('vizFolder').value=original.folder;$('vizFav').checked=original.favorite;
  for(const s of folders())$('folders').append(new Option(s,s));
  const hint=()=>{
   $('vizHint').textContent=fresh&&path?'Saving replaces the library entry. Existing articles keep the earlier version.':
    fresh?'Try the controls before saving.':
    changed()?'New settings save a separate copy. Other figures stay unchanged.':
    'Use Library details to rename, describe or organise this item.'
  };
  let timer,checking=false;
  function checkState(pending,review){
   checking=pending;
   $('buttons').firstChild.disabled=pending||busy;
   if(path&&!fresh&&!changed()&&!pending)themeChecks.set(path,$('themeSupport').textContent+(review?' · Review':''))
  }
  function refresh(){
   clearTimeout(timer);
   if(!active(screen))return;
   if(!scene){
    stopMediaPreview();
    previewCleanup=previewThemes(generate(),screen,checkState);
    $('retryThemes').onclick=refresh;
    hint();return
   }
   const source=new Blob([JSON.stringify(generate())],{type:visualMime});
   const url=URL.createObjectURL(source);
   mediaPreview('html',url,original.name,()=>URL.revokeObjectURL(url));hint()
  }
  if(settings){
   settingForm(fields,()=>{if(!scene){previewCleanup?.(true);checkState(true)}clearTimeout(timer);timer=setTimeout(refresh,150)});
   $('vizReset').onclick=()=>{
    clearTimeout(timer);
    const values=JSON.parse(initial);
    for(const input of $('vizFields').querySelectorAll('[data-setting]')){
     const f=fields[input.dataset.setting];f.value=values[input.dataset.setting];
     if(f.type==='toggle')input.checked=f.value;else input.value=f.value;
     if(f.type==='range')input.previousSibling.lastChild.textContent=String(f.value)
    }
    refresh()
   }
  }
  refresh();
  async function commit(mode){
   if(busy||uploading||saving||mode==='insert'&&checking)return;
   const name=$('vizName').value.trim();
   if(!name){$('vizDetails').open=true;$('vizName').focus();mediaIssue(Error('Give this interactive a name.'));return}
   const duplicate=mode==='copy'||(!fresh&&changed());
   const row={name:duplicate&&name===original.name?name.slice(0,83)+' · copy':name,
    description:$('vizDesc').value.trim(),folder:$('vizFolder').value.trim(),favorite:$('vizFav').checked,previous:!fresh&&!duplicate&&original.previous};
   const dialog=$('modal'),lock=e=>e.preventDefault();
   const controls=[$('close'),...$('buttons').children];
   busy=uploading=true;dialog.addEventListener('cancel',lock);$('msg').inert=true;
   controls.forEach(b=>b.disabled=true);
   try{
    let next=path;
    const items={...catalog.items};
    if(fresh||duplicate){
     const blob=new Blob([JSON.stringify(generate())],{type:visualMime});
     if(blob.size>5000000)throw Error('The packaged file exceeds 5 MB.');
     next=await uploadMedia(blob,visualMime);
     if(fresh&&path)items[path]={...original,previous:true};
    }
    if(next!==path||JSON.stringify(row)!==JSON.stringify(original)){
     items[next]=row;await saveCatalog(catalog,items)
    }
    if(next!==path)paths.unshift(next);
    if(!scene&&!checking)themeChecks.set(next,$('themeSupport').textContent+($('themeAdvice').classList.contains('warn')?' · Review':''));
    if(mode==='insert'){
     if(point?.lead)point.commit(next);
     else useMedia(point,next,scene?mediaTitle('simulation:'+scene):item.name.replace(/\.html?$/i,'').replace(/[-_]+/g,' '));
     dialog.close()
    }else{
     search='';filter='all';list();toast(duplicate?'Copy saved in Interactive':'Saved in Interactive')
    }
   }catch(e){mediaIssue(e)}
   finally{
    dialog.removeEventListener('cancel',lock);controls.forEach(b=>b.disabled=false);
    $('msg').inert=false;busy=uploading=false;saveLabel()
   }
  }
 }
 modal('Interactive','<p>Loading library…</p>',[['Back',back]]);
 const node=$('msg').firstChild;
 (async()=>{
  catalog=await readCatalog();
  paths=Object.keys(starterScenes).map(key=>'simulation:'+key);
  let cursor='';
  do{
   const page=await (await api('/api/media?cursor='+encodeURIComponent(cursor))).json();
   if(!active(node))return;
   for(const {path} of page.items)if(interactivePath(path))paths.push(path);
   cursor=page.next
  }while(cursor);
  if(selected)await inspect(selected);else list()
 })().catch(e=>{if(active(node))mediaIssue(e)})
}
