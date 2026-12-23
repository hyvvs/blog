// The Pages build photographs this same cover view. The Worker and local
// builds can render it directly without a poster or an external service.
function archiveArt(post,base){
 let layer,dispose=()=>{};
 if(post.id==='wave'){
  layer=document.createElement('span');
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=680;
  paintStanding(canvas.getContext('2d'),-.48,.43,2,0);
  layer.append(canvas)
 }else{
  const view=createLead(post,base,{matches:true},null,{paused:true,thumbnail:true});
  layer=view.layer;dispose=view.dispose;
  const video=layer.querySelector('video');
  if(video)video.addEventListener('loadedmetadata',()=>{
   if(Number.isFinite(video.duration))video.currentTime=Math.min(1,video.duration*.2)
  },{once:true})
 }
 layer.className='archiveArt';
 layer.inert=true;
 layer.style.width='704px';layer.style.height='400px';
 return {layer,dispose}
}

// A high-quality reduction keeps fine dots and curves legible. Lift the
// midtones of dark diagrams a little without turning the black page grey.
function archiveStill(source){
 const tile=document.createElement('canvas');tile.width=352;tile.height=200;
 const ctx=tile.getContext('2d');ctx.imageSmoothingQuality='high';
 ctx.fillStyle='#000';ctx.fillRect(0,0,tile.width,tile.height);
 ctx.drawImage(source,0,0,tile.width,tile.height);
 const frame=ctx.getImageData(0,0,tile.width,tile.height),pixels=frame.data;
 let sum=0,min=255,max=0;
 for(let i=0;i<pixels.length;i+=4){
  const y=(pixels[i]+pixels[i+1]+pixels[i+2])/3;
  min=Math.min(min,y);max=Math.max(max,y);sum+=y
 }
 if(max-min<8)return null;
 const mean=sum*4/pixels.length;
 if(mean<24){
  const gain=2-mean/24;
  for(let i=0;i<pixels.length;i+=4){
   for(let c=i;c<i+3;c++)pixels[c]=pixels[c]*gain/(1+(gain-1)*pixels[c]/255)
  }
  ctx.putImageData(frame,0,0)
 }
 return tile
}

function archiveThumbnails(base){
 const pending=new Map(),active=new Map();
 function fit(box){
  const view=active.get(box);
  if(view)view.layer.style.transform='scale('+box.getBoundingClientRect().width/704+')'
 }
 const resize=new ResizeObserver(items=>items.forEach(item=>fit(item.target)));
 function stop(box){
  active.get(box)?.dispose();active.delete(box);resize.unobserve(box);box.replaceChildren()
 }
 const near=new IntersectionObserver(items=>{
  for(const {target:box,isIntersecting} of items){
   const post=pending.get(box);
   if(!post)continue;
   if(!isIntersecting){stop(box);continue}
   if(active.has(box))continue;
   const view=archiveArt(post,base);
   // Built-in scenes draw synchronously. Keep just a small still of them.
   if(post.id==='wave'||!['model','video','html'].includes(post.lead.kind)){
    const canvas=view.layer.querySelector('canvas'),still=canvas&&archiveStill(canvas);
    if(still){
     view.dispose();box.replaceChildren(still);near.unobserve(box);pending.delete(box);continue
    }
   }
   active.set(box,view);box.append(view.layer);fit(box);resize.observe(box)
  }
 },{rootMargin:'140px 0px'});
 function fallback(box,post){
  const stage=document.createElement('span');stage.className='archiveView';
  box.replaceChildren(stage);pending.set(stage,post);near.observe(stage)
 }
 return {
  add(box,post,image){
   box.setAttribute('aria-hidden','true');
   if(image||post.poster){
    const img=new Image();img.loading='lazy';img.alt='';
    if(!image)img.onerror=()=>{if(box.isConnected)fallback(box,post)};
    img.src=image||post.poster;box.append(img)
   }else if(post.lead||post.id==='wave'){
    fallback(box,post)
   }else box.textContent='“ ”'
  },
  reset(){
   near.disconnect();pending.clear();
   for(const box of active.keys())stop(box)
  }
 }
}
