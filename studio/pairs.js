// The only saved layout value is the left share of the available space.
// Individual resize settings stay on each figure and scale within the cell.
function figureColumns(view,current,replace){
 let active=null;
 const clamp=n=>Math.max(30,Math.min(70,Math.round(n)));
 function paint(grid,split){
  grid.style.cssText=pairStyle(split);
  const bar=grid.querySelector('.pairDivider');
  bar.setAttribute('aria-valuenow',split);
  bar.setAttribute('aria-valuetext',split+'% left, '+(100-split)+'% right');
  bar.dataset.label=split+' / '+(100-split)
 }
 function commit(left,split){
  if(split===left.split)return;
  const old=pairSeparator(left.split);
  if(view.state.sliceDoc(left.to,left.to+old.length)===old){
   replace(left.to,left.to+old.length,pairSeparator(split),false)
  }
 }
 function edit(grid){
  const left=current(grid.firstElementChild);
  if(!left?.split)return;
  modal('Column widths','<label><span class="cap">Left column · 30–70%</span>'+
   '<input type="number" id="columnWidth" min="30" max="70" required></label>'+
   '<p id="columnHint"></p>',[
   ['Apply',()=>{if(!input.reportValidity())return false;commit(left,input.valueAsNumber)}],
   ['Equal widths',()=>commit(left,50)]
  ]);
  const input=$('columnWidth');input.value=left.split;input.select();
  input.oninput=()=>$('columnHint').textContent=input.validity.valid?'Right column · '+(100-input.valueAsNumber)+'%':'Choose a whole number from 30 to 70.';
  input.oninput();
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('buttons').firstChild.click()}}
 }
 function begin(e,grid,bar){
  if(e.button!==0||!e.isPrimary||active)return;
  const item=current(grid.firstElementChild);
  if(!item?.split)return;
  e.preventDefault();e.stopPropagation();
  const id=e.pointerId,room=grid.clientWidth-bar.offsetWidth;
  const controller=new AbortController(),{signal}=controller;
  let split=item.split,dragging=false;
  function show(ev){
   const dx=ev.clientX-e.clientX;
   if(!dragging&&Math.abs(dx)<3)return;
   dragging=true;bar.classList.add('adjusting');
   split=clamp(item.split+dx*100/room);paint(grid,split)
  }
  function cancel(){
   controller.abort();active=null;
   if(bar.hasPointerCapture(id))bar.releasePointerCapture(id);
   bar.classList.remove('adjusting');paint(grid,item.split)
  }
  active={grid,cancel};
  bar.setPointerCapture(id);
  bar.addEventListener('pointermove',ev=>{if(ev.pointerId===id)show(ev)},{signal});
  bar.addEventListener('pointerup',ev=>{
   if(ev.pointerId!==id)return;
   show(ev);cancel();
   if(dragging){commit(item,split);view.focus()}
   else edit(grid)
  },{signal});
  for(const name of ['pointercancel','lostpointercapture']){
   bar.addEventListener(name,ev=>{if(ev.pointerId===id)cancel()},{signal})
  }
  document.addEventListener('keydown',ev=>{
   if(ev.key==='Escape'){ev.preventDefault();ev.stopPropagation();cancel()}
  },{signal,capture:true});
  window.addEventListener('blur',cancel,{signal});
  window.addEventListener('resize',cancel,{signal})
 }
 function attach(grid,split){
  const bar=document.createElement('div');
  bar.className='pairDivider';bar.tabIndex=0;
  bar.setAttribute('role','slider');bar.setAttribute('aria-label','Left column width');
  bar.setAttribute('aria-valuemin','30');bar.setAttribute('aria-valuemax','70');
  bar.title='Drag to adjust · Click for exact widths';
  grid.append(bar);paint(grid,split);
  bar.onpointerdown=e=>begin(e,grid,bar);
  bar.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault()},{passive:false});
  bar.onkeydown=e=>{
   if(active)return;
   const item=current(grid.firstElementChild);
   if(!item?.split)return;
   const step=e.shiftKey?5:1;
   const value={ArrowLeft:item.split-step,ArrowRight:item.split+step,ArrowDown:item.split-step,
    ArrowUp:item.split+step,Home:30,End:70}[e.key];
   if(value===undefined&&e.key!=='Enter'&&e.key!==' ')return;
   e.preventDefault();e.stopPropagation();
   if(value===undefined)edit(grid);
   else commit(item,clamp(value))
  }
 }
 return {attach,paint,edit,cancel:()=>active?.cancel(),detach:grid=>{if(active?.grid===grid)active.cancel()}}
}
