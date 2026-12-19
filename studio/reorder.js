// Pointer, touch and keyboard use the same positions and one undoable edit.
function figureMover(view,parent,current){
 const {EditorView,isolateHistory}=StudioCM;
 let stop=null;
 function layout(box){
  const item=current(box);
  if(!item)return;
  try{return figureLocations(view.state.doc.toString(),item.from,marked.lexer)}
  catch{toast('Check the Markdown before moving this figure.')}
 }
 function place(plan,slot,focus){
  if(view.state.doc.toString()!==plan.body)return;
  let move;
  try{move=moveFigure(plan,slot,marked.lexer)}
  catch(e){toast(e.message);return}
  if(!move)return;
  const {changes,start}=move;
  const pos=start+plan.item.raw.length;
  view.dispatch({changes,selection:{anchor:pos},userEvent:'move.figure',
   annotations:isolateHistory.of('full'),
   effects:EditorView.scrollIntoView(start+1,{y:'center'})});
  view.focus();
  if(focus){
   requestAnimationFrame(()=>{
    for(const box of parent.querySelectorAll('.writeMedia')){
     if(current(box)?.from===start){box.querySelector('.moveFigure').focus({preventScroll:true});break}
    }
   })
  }
  toast('Figure moved')
 }
 function directions(plan){
  const {index,blocks}=plan;
  return {ArrowUp:index-1,ArrowDown:index+2,Home:0,End:blocks.length}
 }
 function menu(box){
  const plan=layout(box);if(!plan)return;
  const {index,blocks}=plan,positions=directions(plan);
  const items=[];
  for(const [key,name] of [['ArrowUp','Move up'],['ArrowDown','Move down'],['Home','Move to start'],['End','Move to end']]){
   const at=positions[key];
   if(at<0||at>blocks.length||at===index||at===index+1)continue;
   if((key==='Home'&&at===positions.ArrowUp)||(key==='End'&&at===positions.ArrowDown))continue;
   items.push([name,()=>place(plan,at,true)])
  }
  if(!items.length){toast('Add another paragraph or figure first.');return}
  modal('Move figure','<p>Move one block at a time, or drag Move to a line between paragraphs.</p>',items)
 }
 // CodeMirror renders only nearby figures. Its document geometry still
 // supplies the boundaries of distant paragraphs while the page scrolls.
 function destination(blocks,y){
  const origin=view.documentTop;
  const top=b=>origin+view.lineBlockAt(b.from).top;
  const bottom=b=>origin+view.lineBlockAt(b.to-1).bottom;
  let lo=0,hi=blocks.length;
  while(lo<hi){
   const mid=(lo+hi)>>1,b=blocks[mid];
   if(y<(top(b)+bottom(b))/2)hi=mid;else lo=mid+1
  }
  const line=lo===0?top(blocks[0])-5:lo===blocks.length?bottom(blocks.at(-1))+5:
   (bottom(blocks[lo-1])+top(blocks[lo]))/2;
  return {slot:lo,line}
 }
 function begin(e,box,button){
  if(e.button!==0||!e.isPrimary||stop||(!button&&e.pointerType!=='mouse'))return;
  const plan=layout(box);if(!plan||plan.blocks.length<2)return;
  if(!button)e.preventDefault();
  const {pointerId,clientX:x0,clientY:y0}=e;
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  const rail=$('editor'),host=view.dom;
  const marker=document.createElement('div'),chip=document.createElement('div');
  marker.className='moveLine';chip.className='moveLabel';
  marker.setAttribute('aria-hidden','true');chip.setAttribute('aria-hidden','true');
  chip.textContent=plan.item.alt||'Move figure';
  let x=x0,y=y0,started=false,frame=0,last=0;
  function paint(time){
   const row=parent.getBoundingClientRect();
   const top=$('workspace').getBoundingClientRect().top;
   const min=Math.max(top,document.querySelector('.top').getBoundingClientRect().bottom);
   const max=innerHeight;
   const inside=x>=row.left-14&&x<=row.right+14&&y>=min&&y<=max;
   chip.style.left=Math.max(8,Math.min(innerWidth-chip.offsetWidth-8,x+13))+'px';
   chip.style.top=Math.max(min+6,y-42)+'px';
   if(time&&inside){
    const speed=Math.max(-1,Math.min(1,y<min+62?(y-min-62)/62:y>max-62?(y-max+62)/62:0));
    const dy=speed*Math.min(36,time-last)*.85;
    if((dy<0&&row.top<min)||(dy>0&&row.bottom>max)){
     const scroller=rail.scrollHeight>rail.clientHeight?rail:document.scrollingElement;
     scroller.scrollTop+=dy
    }
    last=time
   }
   const {slot,line}=destination(plan.blocks,y);
   const valid=inside&&y>=row.top-20&&y<=row.bottom+20&&slot!==plan.index&&slot!==plan.index+1;
   marker.hidden=!valid;
   marker.style.left=row.left+'px';marker.style.width=row.width+'px';marker.style.top=Math.max(min+5,Math.min(max-5,line))+'px';
   chip.classList.toggle('dim',!valid);
   return valid?slot:null
  }
  function tick(time){paint(time);frame=requestAnimationFrame(tick)}
  function cancel(){
   controller.abort();cancelAnimationFrame(frame);stop=null;
   if(started){
    if(host.hasPointerCapture(pointerId))host.releasePointerCapture(pointerId);
    chip.remove();marker.remove();box.classList.remove('moving');document.body.classList.remove('movingFigure')
   }
  }
  stop=cancel;
  function move(ev){
   if(ev.pointerId!==pointerId)return;
   x=ev.clientX;y=ev.clientY;
   if(!started){
    if(Math.hypot(x-x0,y-y0)<5)return;
    started=true;
    // Keep capture on the stable editor when the original widget scrolls away.
    host.setPointerCapture(pointerId);
    document.body.classList.add('movingFigure');box.classList.add('moving');
    document.body.append(chip,marker);frame=requestAnimationFrame(tick)
   }
   ev.preventDefault();paint()
  }
  function release(ev){
   if(ev.pointerId!==pointerId)return;
   x=ev.clientX;y=ev.clientY;
   const at=started?paint():null;
   cancel();
   if(at!==null)place(plan,at,false)
  }
  document.addEventListener('pointermove',move,options);
  document.addEventListener('pointerup',release,options);
  document.addEventListener('pointercancel',ev=>{if(ev.pointerId===pointerId)cancel()},options);
  host.addEventListener('lostpointercapture',ev=>{if(ev.target===host&&ev.pointerId===pointerId)cancel()},options);
  document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();cancel()}},options);
  window.addEventListener('blur',cancel,{signal:controller.signal})
 }
 function attach(box,screen,kind){
  const grip=document.createElement('button');
  grip.className='moveFigure';grip.textContent='Move';
  grip.setAttribute('aria-label','Move figure');grip.setAttribute('aria-haspopup','dialog');
  grip.title='Drag to move · Click for options · Arrow keys to move one block';
  grip.onpointerdown=e=>begin(e,box,true);
  grip.onclick=()=>menu(box);
  grip.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   const plan=layout(box);if(plan)place(plan,directions(plan)[e.key],true)
  };
  if(kind==='image'||kind==='video'){
   screen.classList.add('grabMedia');
   screen.onpointerdown=e=>begin(e,box,false);
   screen.ondragstart=e=>e.preventDefault()
  }
  return grip
 }
 return {attach,cancel:()=>stop?.()}
}
