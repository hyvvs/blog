// The document is always Markdown. Replacing a range affects its display
// only, so selection, clipboard, undo, backups and publishing share one text.
function createWriter(parent,source,toggle,changed){
 const {EditorState,StateField,StateEffect,EditorView,Decoration,WidgetType,
        keymap,defaultKeymap,history,historyKeymap,redo,isolateHistory,placeholder}=StudioCM;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const showSource=StateEffect.define();
 const widgets=new WeakMap();
 const scan=(doc,blocks)=>{
  // A partial Markdown edit must never make the text field unusable.
  try{return writingFigures(doc.toString(),marked.lexer,blocks)}catch{return []}
 };
 function current(dom,items=scan(view.state.doc)){
  const row=dom.closest('.figurePair')||dom;
  const pos=view.posAtDOM(row),side=Number(dom.dataset.side||0);
  return items.find(f=>f.rowStart<=pos&&pos<=f.rowEnd&&f.side===side)
 }
 function edit(dom){
  const item=current(dom);
  if(!item)return;
  const graph=item.kind.startsWith('graph:');
  const snapshot=view.state.doc;
  function draft(){
   if(!size.reportValidity())return;
   const width=size.value?size.valueAsNumber:null;
   const caption=input.value.trim();
   if(graph){
    const key=redraw();if(!key)return;
    const label=caption===experimentName(item.kind)?experimentName(key):caption;
    return mediaMarkup('simulation:'+key,label,width)
   }
   return figureMarkup(item,width,caption)
  }
  modal('Edit figure',(graph?graphForm:'')+previewSlot+
   '<label><span class="cap">Description</span><input id="figureText" autocomplete="off"></label>'+
   '<label><span class="cap">Width · 30–100% of '+(item.split?'cell':'column')+'</span><input type="number" id="figureWidth" min="30" max="100" step="1" placeholder="Automatic"></label>',[
   ['Apply',()=>{
    const raw=draft();if(!raw)return false;
    if(raw!==item.raw)replace(item.from,item.to,raw,false)
   }],
   ...(interactivePath(item.src||'simulation:'+item.kind)?[['Settings',()=>{
    if(!size.reportValidity())return false;
    const caption=input.value.trim(),width=size.value?size.valueAsNumber:null;
    openInteractives({item,commit(path){
     if(view.state.doc!==snapshot)throw Error('The article changed. Choose the figure again.');
     replace(item.from,item.to,mediaMarkup(path,caption,width))
    }},(item.src||'simulation:'+item.kind).replace(/^\//,''));return false
   }]]:[]),
   ['Replace',()=>{
    const caption=input.value.trim(),width=size.value?size.valueAsNumber:null;
    if(!size.reportValidity())return false;
    chooseLead(false,{item,commit(path,label){
     if(view.state.doc!==snapshot)throw Error('The article changed. Choose the figure again.');
     const generated=caption===mediaTitle(item.src||'simulation:'+item.kind);
     replace(item.from,item.to,mediaMarkup(path,generated?label:caption,width))
    }});return false
   }],
   ['Duplicate',()=>{
    const raw=draft();if(!raw)return false;
    replace(item.rowEnd,item.rowEnd,'\n\n'+raw)
   }],
   ...(item.width?[['Reset size',()=>{size.value='';$('buttons').firstChild.click();return false}]]:[]),
   ['Remove figure',()=>{
    if(item.split){
     const sibling=scan(view.state.doc).find(f=>f.rowStart===item.rowStart&&f.side!==item.side);
     replace(item.rowStart,item.rowEnd,sibling.raw,false);
     requestAnimationFrame(()=>view.focus());return
    }
    const end=item.to+(view.state.sliceDoc(item.to,item.to+2)==='\n\n'?2:0);
    replace(item.from,end,'',false);
    requestAnimationFrame(()=>view.focus())
   }]
  ]);
  const input=$('figureText');input.value=item.alt;if(!graph)input.select();
  const size=$('figureWidth');size.value=item.width??'';
  const redraw=graph?graphPreview(item.kind):mediaPreview(item.kind,item.src,item.alt);
  const resizeDemo=()=>{$('mediaDemo').style.setProperty('--demo-width',size.value&&size.validity.valid?size.value+'%':'100%')};
  size.oninput=resizeDemo;resizeDemo();
  if(graph)$('formula').select();
  if(graph)$('formula').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('buttons').firstChild.click()}}
  size.onkeydown=input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('buttons').firstChild.click()}}
 }
 class Figure extends WidgetType{
  constructor(item){super();this.item=item}
  eq(other){
   const {raw,src}=this.item;
   return raw===other.item.raw&&src===other.item.src
  }
  get estimatedHeight(){return 425}
  // Width-only changes preserve video playback, model rotation and focus.
  updateDOM(box){
   const previous=widgets.get(box)?.item;
   if(!previous||previous.source!==this.item.source||previous.src!==this.item.src)return false;
   setFigureWidth(box.querySelector('.figureFrame'),this.item.width);
   return true
  }
  toDOM(view){
   const {kind,src,alt}=this.item;
   const box=document.createElement('div'),figure=document.createElement('figure');
   box.className='writeMedia';box.contentEditable='false';box.append(figure);
   const frame=document.createElement('div'),screen=document.createElement('div');
   frame.className='figureFrame';figure.append(frame);frame.append(screen);
   const detach=resizer.attach(box,frame,this.item.width);
   const caption=document.createElement('figcaption');
   const label=document.createElement('button'),action=document.createElement('button');
   label.textContent=alt||'Add description';action.textContent='Edit';
   label.title=action.title='Edit, replace, duplicate or remove this figure';
   label.onclick=action.onclick=()=>edit(box);action.setAttribute('aria-label','Edit figure');
   caption.append(label,mover.attach(box,screen,kind),action);figure.append(caption);
   const measure=new ResizeObserver(()=>view.requestMeasure());measure.observe(box);
   let dispose;
   if(kind==='image'){
    const img=new Image();img.draggable=false;img.alt=alt;img.referrerPolicy='no-referrer';img.loading='lazy';
    img.onerror=()=>{screen.textContent='Image unavailable. Check the file or sign in again.'};
    img.src=src;screen.append(img)
   }else{
    figure.className='inlineMedia';figure.dataset.figure='0';screen.className='inlineStage';
    dispose=mountInline(box,[this.item],'/',reduced)
   }
   widgets.set(box,{item:this.item,dispose:()=>{detach();measure.disconnect();dispose?.()}});
   return box
  }
  destroy(dom){widgets.get(dom)?.dispose();widgets.delete(dom)}
 }
 // Treat the row as one Markdown block while mounting each figure with
 // its own media lifecycle. Divider changes never recreate a playing video.
 class Pair extends WidgetType{
  constructor(left,right){
   super();this.split=left.split;this.cells=[new Figure(left),new Figure(right)]
  }
  eq(other){return this.split===other.split&&this.cells.every((cell,i)=>cell.eq(other.cells[i]))}
  get estimatedHeight(){return 340}
  toDOM(view){
   const row=document.createElement('div'),grid=document.createElement('div');
   row.className='figurePair';row.contentEditable='false';grid.className='pairGrid';row.append(grid);
   this.cells.forEach((cell,i)=>{
    const box=cell.toDOM(view);box.dataset.side=i;box.classList.add('pairCell');grid.append(box)
   });
   columns.attach(grid,this.split);
   return row
  }
  updateDOM(row){
   const grid=row.firstElementChild;
   if(!this.cells.every((cell,i)=>cell.updateDOM(grid.children[i])))return false;
   columns.paint(grid,this.split);
   return true
  }
  destroy(row){
   const grid=row.firstElementChild;
   columns.detach(grid);
   this.cells.forEach((cell,i)=>cell.destroy(grid.children[i]))
  }
 }
 // A small gutter control at a genuine paragraph gap. It never becomes
 // part of the Markdown and doesn't appear inside code, lists or tables.
 class Gap extends WidgetType{
  eq(){return true}
  toDOM(view){
   const b=document.createElement('button');b.type='button';b.className='mediaGap';
   b.setAttribute('aria-label','Insert media between paragraphs');b.setAttribute('aria-haspopup','dialog');
   b.title='Insert media here';b.textContent='+';
   b.onclick=()=>{
    const point=insertionPoint();point.end=view.posAtDOM(b)-1;chooseLead(false,point)
   };
   return b
  }
 }
 function display(doc,raw){
  if(raw)return Decoration.none;
  const blocks=[],items=scan(doc,blocks),ranges=[];
  for(let i=1;i<blocks.length;i++){
   const prev=blocks[i-1].to,next=blocks[i].from;
   if(/^\n[ \t]*\n\s*$/.test(doc.sliceString(prev,next))){
    ranges.push(Decoration.widget({widget:new Gap(),side:-1}).range(prev+1))
   }
  }
  for(let i=0;i<items.length;i++){
   const item=items[i];
   const widget=item.split?new Pair(item,items[++i]):new Figure(item);
   ranges.push(Decoration.replace({block:true,inclusive:false,widget}).range(item.rowStart,item.rowEnd))
  }
  return Decoration.set(ranges,true)
 }
 const media=StateField.define({
  create:state=>({raw:false,ranges:display(state.doc,false)}),
  update(value,tr){
   const mode=tr.effects.find(e=>e.is(showSource));
   if(!tr.docChanged&&!mode)return value;
   const raw=mode?mode.value:value.raw;
   return {raw,ranges:display(tr.newDoc,raw)}
  },
  provide:field=>[
   EditorView.decorations.from(field,v=>v.ranges),
   EditorView.atomicRanges.of(v=>v.state.field(field).ranges)
  ]
 });
 function syncMode(state){
  const {raw}=state.field(media);
  toggle.hidden=!raw&&!state.doc.toString().includes('![');
  toggle.textContent=raw?'Show media':'Markdown';
  toggle.title=raw?'Display figures in the text':'Show Markdown for all figures';
  toggle.setAttribute('aria-pressed',String(raw))
 }
 // A saved article may begin or end with a block. Typing at either edge
 // must start a paragraph without joining the text to a hidden destination.
 const separate=EditorState.transactionFilter.of(tr=>{
  if(!tr.docChanged||!tr.isUserEvent('input'))return tr;
  const {ranges}=tr.startState.field(media);
  if(!ranges.size)return tr;
  let gap;
  tr.changes.iterChanges((a,b,c,d,inserted)=>{
   if(a!==b||!inserted.length)return;
   ranges.between(a,a,(from,to)=>{
    const text=inserted.toString();
    if(a===from&&!text.endsWith('\n\n')){
     gap={changes:{from:d,insert:text.endsWith('\n')?'\n':'\n\n'},selection:{anchor:d}}
    }else if(a===to&&!text.startsWith('\n\n')){
     const padding=text.startsWith('\n')?'\n':'\n\n';
     gap={changes:{from:c,insert:padding},selection:{anchor:d+padding.length}}
    }
   })
  });
  return gap?[tr,{...gap,sequential:true}]:tr
 });
 const extensions=[
  media,separate,history(),keymap.of([...defaultKeymap,...historyKeymap,{win:'Ctrl-Shift-z',run:redo,preventDefault:true}]),
  EditorView.lineWrapping,placeholder(source.placeholder),
  EditorView.contentAttributes.of({'aria-label':'Body in Markdown',spellcheck:'false',autocapitalize:'off'}),
  EditorView.updateListener.of(update=>{
   if(update.docChanged||update.startState.field(media)!==update.state.field(media)){
    mover.cancel();resizer.cancel();columns.cancel();syncMode(update.state)
   }
   if(update.docChanged){
    source.value=update.state.doc.toString();changed(source.value)
   }
  })
 ];
 const state=doc=>EditorState.create({doc,extensions});
 const view=new EditorView({parent,state:state('')});
 const columns=figureColumns(view,current,replace);
 const mover=figureMover(view,parent,current,columns),resizer=figureResizer(view,current,replace);
 source.hidden=true;parent.hidden=false;
 function reset(){
  mover.cancel();resizer.cancel();columns.cancel();view.setState(state(source.value));syncMode(view.state)
 }
 function select(){
  const {from,to}=view.state.selection.main;
  return {start:from,end:to}
 }
 function replace(from,to,insert,focus=true){
  const row=!view.state.field(media).raw&&scan(view.state.doc).find(f=>f.split&&from>=f.rowStart&&to<=f.rowEnd&&from!==to);
  const anchor=(row?row.rowEnd-to:0)+from+insert.length;
  view.dispatch({changes:{from,to,insert},selection:{anchor},
   userEvent:'input.media',annotations:isolateHistory.of('full'),scrollIntoView:focus});
  if(focus)view.focus()
 }
 toggle.onclick=()=>{
  const {raw}=view.state.field(media);
  const pos=view.state.selection.main.head;
  const item=raw&&scan(view.state.doc).find(f=>pos>f.rowStart&&pos<f.rowEnd);
  view.dispatch({effects:showSource.of(!raw),selection:item?{anchor:item.rowEnd}:undefined,scrollIntoView:true});
  view.focus()
 };
 if(source.value)reset();else syncMode(view.state);
 // In Markdown mode the insertion point can be inside a size or reference.
 function afterFigure(at){
  const item=scan(view.state.doc).find(f=>at>f.rowStart&&at<f.rowEnd);
  return item?.rowEnd??at
 }
 function reference(at,tag,definition){
  const end=view.state.doc.length;
  view.dispatch({changes:at===end?{from:at,insert:tag+definition}:[{from:at,insert:tag},{from:end,insert:definition}],
   selection:{anchor:at+tag.length},annotations:isolateHistory.of('full'),scrollIntoView:true})
 }
 return {reset,select,replace,reference,afterFigure,measure:()=>view.requestMeasure()}
}
