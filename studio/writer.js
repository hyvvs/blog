// The document is always Markdown. Replacing a range affects its display
// only, so selection, clipboard, undo, backups and publishing share one text.
function createWriter(parent,source,toggle,changed){
 const {EditorState,StateField,StateEffect,EditorView,Decoration,WidgetType,
        keymap,defaultKeymap,history,historyKeymap,redo,isolateHistory,placeholder}=StudioCM;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const showSource=StateEffect.define();
 const cleanups=new WeakMap();
 const scan=doc=>{
  // A partial Markdown edit must never make the text field unusable.
  try{return writingFigures(doc.toString(),marked.lexer)}catch{return []}
 };
 function current(dom){
  const pos=view.posAtDOM(dom);
  return scan(view.state.doc).find(f=>f.from<=pos&&pos<=f.to)
 }
 function edit(dom){
  const item=current(dom);
  if(!item)return;
  modal('Edit figure','<label><span class="cap">Description</span><input id="figureText" autocomplete="off"></label>',[
   ['Apply',()=>{
    const label=$('figureText').value.trim();
    if(label!==item.alt)replace(item.from,item.to,changeDescription(item.raw,label),false)
   }],
   ['Remove figure',()=>{
    const end=item.to+(view.state.sliceDoc(item.to,item.to+2)==='\n\n'?2:0);
    replace(item.from,end,'',false);
    requestAnimationFrame(()=>view.focus())
   }]
  ]);
  const input=$('figureText');input.value=item.alt;input.select();
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('buttons').firstChild.click()}}
 }
 class Figure extends WidgetType{
  constructor(item){super();this.item=item}
  eq(other){
   const {raw,src}=this.item;
   return raw===other.item.raw&&src===other.item.src
  }
  get estimatedHeight(){return 425}
  toDOM(view){
   const {kind,src,alt}=this.item;
   const box=document.createElement('div'),figure=document.createElement('figure');
   box.className='writeMedia';box.contentEditable='false';box.append(figure);
   const screen=document.createElement('div');figure.append(screen);
   const caption=document.createElement('figcaption');
   const label=document.createElement('button'),action=document.createElement('button');
   label.textContent=alt||'Add description';action.textContent='Edit';
   label.title=action.title='Edit description or remove figure';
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
   cleanups.set(box,()=>{measure.disconnect();dispose?.()});
   return box
  }
  destroy(dom){cleanups.get(dom)?.();cleanups.delete(dom)}
 }
 function display(doc,raw){
  if(raw)return Decoration.none;
  const ranges=scan(doc).map(item=>Decoration.replace({
   block:true,inclusive:false,widget:new Figure(item)
  }).range(item.from,item.to));
  return Decoration.set(ranges)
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
  const {raw,ranges}=state.field(media);
  toggle.hidden=!raw&&!ranges.size;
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
   if(update.docChanged||update.startState.field(media)!==update.state.field(media))mover.cancel();
   if(update.docChanged){
    source.value=update.state.doc.toString();changed(source.value)
   }
   if(update.docChanged||update.startState.field(media)!==update.state.field(media))syncMode(update.state)
  })
 ];
 const state=doc=>EditorState.create({doc,extensions});
 const view=new EditorView({parent,state:state(source.value)});
 const mover=figureMover(view,parent,current);
 source.hidden=true;parent.hidden=false;
 function reset(){
  mover.cancel();view.setState(state(source.value));syncMode(view.state)
 }
 function select(){
  const {from,to}=view.state.selection.main;
  return {start:from,end:to}
 }
 function replace(from,to,insert,focus=true){
  view.dispatch({changes:{from,to,insert},selection:{anchor:from+insert.length},
   userEvent:'input.media',annotations:isolateHistory.of('full'),scrollIntoView:focus});
  if(focus)view.focus()
 }
 toggle.onclick=()=>{
  const {raw}=view.state.field(media);
  const pos=view.state.selection.main.head;
  const item=raw&&scan(view.state.doc).find(f=>pos>f.from&&pos<f.to);
  view.dispatch({effects:showSource.of(!raw),selection:item?{anchor:item.to}:undefined,scrollIntoView:true});
  view.focus()
 };
 syncMode(view.state);
 return {reset,select,replace,measure:()=>view.requestMeasure()}
}
