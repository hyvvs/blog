// The drag is a visual preview. Only release changes Markdown, as one undo step.
function setFigureWidth(frame,width){
 frame.classList.toggle('sized',width!==null);
 frame.style.width=width===null?'':width+'%'
}
function figureResizer(view,current,replace){
 let stop=null;
 function begin(e,box,frame,corner){
  if(e.button!==0||!e.isPrimary||stop)return;
  const item=current(box);
  if(!item)return;
  e.preventDefault();e.stopPropagation();
  const grip=e.currentTarget,id=e.pointerId,rect=frame.getBoundingClientRect();
  const column=frame.parentElement.getBoundingClientRect().width;
  if(!column||!rect.height)return;
  const controller=new AbortController(),{signal}=controller;
  const badge=document.createElement('span');badge.className='sizeReadout';
  const initial=item.width??rect.width*100/column;
  let width=item.width,started=false;
  function show(ev){
   const dx=(ev.clientX-e.clientX)*(corner.endsWith('w')?-1:1);
   const dy=(ev.clientY-e.clientY)*(corner.startsWith('n')?-1:1);
   if(!started){
    if(Math.hypot(dx,dy)<4)return;
    started=true;frame.classList.add('resizing');frame.append(badge)
   }
   // The center stays fixed. Both horizontal edges move together. A mostly
   // vertical pull also works, including on tall portrait photographs.
   const vertical=Math.max(0,Math.abs(dy)-1.5*Math.abs(dx));
   const delta=2*dx+Math.sign(dy)*vertical*rect.width/rect.height;
   width=Math.max(30,Math.min(100,Math.round(initial+100*delta/column)));
   setFigureWidth(frame,width);
   badge.textContent=width+'%';
   // Keep the readout visible when the top of a portrait is offscreen.
   const bounds=frame.getBoundingClientRect();
   badge.style.top=Math.min(bounds.height*.15,8)+'px';
   if(bounds.top<80)badge.style.top=Math.max(0,Math.min(bounds.height-34,88-bounds.top))+'px'
  }
  function cancel(){
   controller.abort();stop=null;
   if(grip.hasPointerCapture(id))grip.releasePointerCapture(id);
   frame.classList.remove('resizing');badge.remove();
   setFigureWidth(frame,item.width)
  }
  stop=cancel;
  grip.setPointerCapture(id);
  grip.addEventListener('pointermove',ev=>{if(ev.pointerId===id)show(ev)},{signal});
  grip.addEventListener('pointerup',ev=>{
   if(ev.pointerId!==id)return;
   show(ev);cancel();
   if(width!==item.width&&box.isConnected){
    replace(item.from,item.to,figureMarkup(item,width),false);
    view.focus()
   }
  },{signal});
  for(const name of ['pointercancel','lostpointercapture']){
   grip.addEventListener(name,ev=>{if(ev.pointerId===id)cancel()},{signal})
  }
  document.addEventListener('keydown',ev=>{
   if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();cancel()}
  },{signal,capture:true});
  window.addEventListener('blur',cancel,{signal});
  window.addEventListener('resize',cancel,{signal})
 }
 function attach(box,frame,width){
  setFigureWidth(frame,width);
  // Keyboard and precision input use the same width via Edit figure.
  for(const corner of ['nw','ne','sw','se']){
   const grip=document.createElement('span');
   grip.className='resizeGrip '+corner;grip.setAttribute('aria-hidden','true');
   grip.title='Drag to resize · Escape to cancel';
   grip.onpointerdown=e=>begin(e,box,frame,corner);
   frame.append(grip)
  }
  return ()=>{if(frame.classList.contains('resizing'))stop?.()}
 }
 return {attach,cancel:()=>stop?.()}
}
