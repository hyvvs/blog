// Pointer, touch and keyboard use the same positions and one undoable edit.
function figureMover(view,parent,current,columns){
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
  const pos=move.end;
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
  toast(typeof slot==='object'?'Figures paired':slot==='swap'?'Sides swapped':slot==='separate'?'Figures separated':'Figure moved')
 }
 function directions(plan){
  const {index,blocks}=plan;
  const offset=plan.partner?0:1;
  return {ArrowUp:index-offset,ArrowDown:index+1+offset,Home:0,End:blocks.length}
 }
 function menu(box){
  const plan=layout(box);if(!plan)return;
  const {index,blocks}=plan,positions=directions(plan);
  const items=[];
  if(plan.partner){
   items.push(['Swap sides',()=>place(plan,'swap',true)],
    ['Column widths',()=>{columns.edit(box.parentElement);return false}],
    ['Separate figures',()=>place(plan,'separate',true)])
  }
  for(const [delta,label] of [[-1,'Pair with previous'],[1,'Pair with next']]){
   const target=plan.figures.find(f=>f.rowStart===blocks[index+delta]?.from&&!f.split);
   if(target)items.push([label,()=>place(plan,{target:target.from,side:delta===1?0:1},true)])
  }
  for(const [key,name] of [['ArrowUp','Move up'],['ArrowDown','Move down'],['Home','Move to start'],['End','Move to end']]){
   const at=positions[key];
   if(at<0||at>blocks.length||at===index||at===index+1)continue;
   if((key==='Home'&&at===positions.ArrowUp)||(key==='End'&&at===positions.ArrowDown))continue;
   items.push([name,()=>place(plan,at,true)])
  }
  if(!items.length){toast('Add another paragraph or figure first.');return}
  modal('Move figure','<p>Drag Move to a horizontal line for a separate row or to a figure’s left or right edge to pair them.</p>',items)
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
  const plan=layout(box);if(!plan||(!button&&!plan.partner&&plan.blocks.length<2))return;
  if(!button)e.preventDefault();
  const {pointerId,clientX:x0,clientY:y0}=e;
  const controller=new AbortController(),options={capture:true,signal:controller.signal};
  const rail=$('editor'),host=view.dom;
  const marker=document.createElement('div'),chip=document.createElement('div');
  marker.className='moveLine';chip.className='moveLabel';
  marker.setAttribute('aria-hidden','true');chip.setAttribute('aria-hidden','true');
  chip.textContent=plan.item.alt||'Move figure';
  let x=x0,y=y0,started=false,frame=0,last=0;
  // Target the outside quarters of a standalone figure. Its centre and
  // the surrounding paragraphs keep the usual vertical reorder behaviour.
  function sideTarget(min,max){
   for(const target of parent.querySelectorAll('.writeMedia')){
    if(target===box)continue;
    const rect=target.getBoundingClientRect();
    if(y<rect.top||y>rect.bottom||x<rect.left-8||x>rect.right+8)continue;
    const other=current(target,plan.figures);
    if(!other||other.from===plan.item.from)continue;
    const same=other.rowStart===plan.item.rowStart;
    if(other.split&&!same)continue;
    const frame=target.querySelector('.figureFrame').getBoundingClientRect();
    if(y<frame.top||y>frame.bottom)continue;
    const side=same?other.side:x<frame.left+frame.width*.25?0:x>frame.right-frame.width*.25?1:null;
    if(side===null)return;
    const edge=side?frame.right:frame.left;
    marker.classList.add('beside');marker.hidden=false;
    marker.style.left=edge+'px';marker.style.width='2px';
    marker.style.top=Math.max(min+4,frame.top)+'px';
    marker.style.height=Math.max(2,Math.min(max-4,frame.bottom)-Math.max(min+4,frame.top))+'px';
    const hint=same?'Swap sides':side?'Place right':'Place left';
    if(chip.textContent!==hint)chip.textContent=hint;
    chip.classList.remove('dim');
    return same?'swap':{target:other.from,side}
   }
  }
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
   const beside=inside&&sideTarget(min,max);
   if(beside)return beside;
   marker.classList.remove('beside');marker.style.height='';
   if(chip.textContent!==(plan.item.alt||'Move figure'))chip.textContent=plan.item.alt||'Move figure';
   const {slot,line}=destination(plan.blocks,y);
   const valid=inside&&y>=row.top-20&&y<=row.bottom+20&&(plan.partner||slot!==plan.index&&slot!==plan.index+1);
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
   if(at!==null)place(plan,at,false);
   else if(!started&&button&&ev.pointerType==='touch')menu(box)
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
  grip.title='Drag to a white line, drag to a side to pair, or click for move options';
  grip.onpointerdown=e=>begin(e,box,true);
  // A browser may suppress the click immediately after a canvas gesture.
  // Handle touch taps at pointer release and suppress their synthetic click.
  grip.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  grip.onclick=()=>{if(!$('modal').open)menu(box)};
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
