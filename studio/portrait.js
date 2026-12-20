// Store the crop centre in source-image coordinates, independent of screen size.
function portraitRect(width,height,frame){
 const edge=Math.min(width,height)/frame.zoom;
 const bound=(value,size)=>Math.max(0,Math.min(size-edge,value*size-edge/2));
 const left=bound(frame.x,width),top=bound(frame.y,height);
 return {left,top,edge,x:(left+edge/2)/width,y:(top+edge/2)/height}
}

// No upload until Save profile. Draw the thumbnail from the full source each
// time, so adjusting an existing crop never magnifies a previous thumbnail.
async function framePortrait(file,initial,owner){
 if(!/^image\/(png|jpeg|webp|gif|avif)$/i.test(file.type)||file.size>15000000)throw Error('Choose a JPEG, PNG, GIF, AVIF or WebP under 15 MB.');
 const url=URL.createObjectURL(file),img=new Image();
 const editor=document.createElement('dialog');
 try{
  img.src=url;img.alt='Full profile photo';
  try{await img.decode()}catch{throw Error('This image could not be opened. Try another photo.')}
  if(!owner.isConnected||!owner.closest('dialog')?.open)return;
  const w=img.naturalWidth,h=img.naturalHeight;
  if(!w||!h)throw Error('Choose another image.');
  editor.id='frameEditor';editor.setAttribute('aria-labelledby','frameTitle');
  editor.innerHTML='<div class="h"><h2 id="frameTitle">Frame photo</h2><button id="cancelFrame">Cancel ×</button></div>'+
   '<div id="frameStage"><canvas id="frameCircle" tabindex="0" role="img" aria-label="Profile circle. Drag or use arrow keys to position the photo." width="512" height="512"></canvas></div>'+
   '<div class="h"><span id="frameHint">Drag or use arrow keys to move</span><button id="fullFrame">Full photo ↗</button></div>'+
   '<div id="zoomRow"><label class="cap" for="frameZoom">Zoom</label><input id="frameZoom" type="range" min="100" max="500" step="1"><output for="frameZoom" id="frameValue"></output></div>'+
   '<p>The circle is your thumbnail. Readers can open the entire original file, including any embedded metadata.</p>'+
   '<div class="actions"><button id="applyFrame" class="light">Apply framing</button><button id="resetFrame" class="border">Reset</button></div>';
  document.body.append(editor);
  const canvas=$('frameCircle'),zoom=$('frameZoom'),toggle=$('fullFrame'),reset=$('resetFrame');
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('This browser could not prepare the photo.');
  ctx.imageSmoothingQuality='high';
  img.hidden=true;$('frameStage').append(img);
  let frame={x:initial?.x??.5,y:initial?.y??.5,zoom:initial?.zoom??1},rect,drag;
  function paint(){
   rect=portraitRect(w,h,frame);
   frame.x=rect.x;frame.y=rect.y;
   ctx.clearRect(0,0,512,512);
   ctx.drawImage(img,rect.left,rect.top,rect.edge,rect.edge,0,0,512,512);
   zoom.value=Math.round(frame.zoom*100);
   $('frameValue').textContent=zoom.value+'%';
   zoom.setAttribute('aria-valuetext',zoom.value+'%')
  }
  function move(start,dx,dy){
   frame.x=start.x-dx*rect.edge/w;
   frame.y=start.y-dy*rect.edge/h;
   paint()
  }
  canvas.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary||drag)return;
   e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   drag={...frame,id:e.pointerId,left:e.clientX,top:e.clientY,size:canvas.getBoundingClientRect().width}
  };
  canvas.onpointermove=e=>{
   if(e.pointerId===drag?.id)move(drag,(e.clientX-drag.left)/drag.size,(e.clientY-drag.top)/drag.size)
  };
  canvas.onpointercancel=e=>{
   if(e.pointerId===drag?.id){frame.x=drag.x;frame.y=drag.y;drag=null;paint()}
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onkeydown=e=>{
   const step=(e.shiftKey?10:1)/canvas.clientWidth;
   const delta={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];
   if(delta){e.preventDefault();move(frame,...delta)}
  };
  zoom.oninput=()=>{frame.zoom=Number(zoom.value)/100;paint()};
  reset.onclick=()=>{frame={x:.5,y:.5,zoom:1};paint()};
  toggle.onclick=()=>{
   canvas.hidden=!canvas.hidden;img.hidden=!canvas.hidden;
   reset.disabled=zoom.disabled=canvas.hidden;
   toggle.textContent=canvas.hidden?'Show circle':'Full photo ↗';
   $('frameHint').textContent=canvas.hidden?'What readers can open':'Drag or use arrow keys to move'
  };
  $('cancelFrame').onclick=()=>editor.close();
  $('applyFrame').onclick=()=>editor.close('apply');
  paint();
  const closed=new Promise(resolve=>editor.addEventListener('close',resolve,{once:true}));
  editor.showModal();
  await closed;
  if(editor.returnValue!=='apply')return;
  const thumbnail=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94));
  if(!thumbnail)throw Error('The photo could not be prepared.');
  return {thumbnail,frame}
 }finally{
  editor.remove();URL.revokeObjectURL(url)
 }
}
