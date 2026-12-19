// Loaded only for journals with a film, a GLB, or a torus knot.
function torusKnot(cv){
 const ctx=cv.getContext('2d');
 cv.width=1440;cv.height=816;
 let mode=3;
 const tau=2*Math.PI;
function mesh(){
 const rings=[],N=mode===3?330:440;
 for(let j=0;j<N;j++){
  const t=tau*j/N,f=mode*t,ct=Math.cos(t*2),st=Math.sin(t*2),r=102+44*Math.cos(f);
  const x=r*ct,y=r*st,z=44*Math.sin(f),dr=-44*mode*Math.sin(f);
  const X=dr*ct-2*y,Y=dr*st+2*x,Z=44*mode*Math.cos(f),len=Math.hypot(X,Y,Z),xy=Math.hypot(X,Y);
  const ax=-Y/xy,ay=X/xy,bx=-Z*ay/len,by=Z*ax/len,bz=xy/len;
  const points=[];
  for(let m=0;m<28;m++){
   const k=tau*m/28,rad=mode===3?14:11,a=rad*Math.cos(k),b=rad*Math.sin(k);
   points.push([x+a*ax+b*bx,y+a*ay+b*by,z+b*bz]);
  }
  rings.push({x,y,z,points})
 }
 return rings
}
let rings=mesh();
function paint(angle,tilt,zoom){
 const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
 const fit=Math.min(3.12,365/(146*Math.abs(st)+44*ct+14));
 ctx.fillStyle='#000';ctx.fillRect(0,0,1440,816);
 for(const ring of rings)ring.depth=ct*(ring.x*sa+ring.y*ca)-st*ring.z;
 rings.sort((a,b)=>a.depth-b.depth);
 for(const ring of rings){
  const light=Math.round(36+188*(ring.depth+156)/312);
  ctx.strokeStyle='rgb('+Math.floor(light*.66)+','+Math.floor(light*.91)+','+Math.min(255,light+26)+')';
  ctx.lineWidth=2.1;ctx.beginPath();
  for(let j=0;j<ring.points.length;j++){
   const [x,y,z]=ring.points[j],dx=ca*x-sa*y,dy=sa*x+ca*y;
   const scale=fit*zoom*1400/(1400-(ct*dy-st*z));
   const u=720+dx*scale,v=408-(st*dy+ct*z)*scale;
   if(j===0)ctx.moveTo(u,v);else ctx.lineTo(u,v)
  }
  ctx.closePath();ctx.fill();ctx.stroke()
 }
}

 return {paint,change(){mode=mode===3?5:3;rings=mesh();return mode}}
}

let modelScript;
function loadViewer(base){
 if(!modelScript)modelScript=new Promise((resolve,reject)=>{
  const js=document.createElement('script');js.src=base+'assets/model.js';
  js.onload=()=>resolve(window.AfterHours3D);
  js.onerror=()=>{modelScript=null;reject(Error('Viewer unavailable'))};
  document.head.append(js)
 });
 return modelScript
}
function createLead(p,base,reduced){
 const {kind,src,alt,credit,source}=p.lead;
 const layer=document.createElement('div'),tools=document.createElement('div'),ink=document.createElement('div');
 layer.className='layer rich';tools.id='leadControls';ink.className='ink';
 const controller=new AbortController(),{signal}=controller;
 const button=(label,click,title)=>{
  const node=document.createElement('button');node.textContent=label;node.onclick=click;
  if(title)node.setAttribute('aria-label',title);
  tools.append(node);return node
 };
 let article=false,failed=false,paused=reduced.matches,frame=0,mode=3,video,canvas;
 const caption=()=>{
  const text=credit||(kind==='video'?'Animation':kind==='model'?'3D model':'Torus knot (2, '+mode+')');
  const el=document.getElementById('credit');el.replaceChildren('Fig. 01  /  ');
  if(source){
   const link=document.createElement('a');link.textContent=text+' ↗';link.href=source;
   link.target='_blank';link.rel='noopener';el.append(link)
  }else el.append(text)
 };
 const fail=()=>{
  if(signal.aborted)return;
  failed=true;tools.hidden=true;
  const msg=document.createElement('p');msg.className='mediaError';
  msg.textContent=alt+' · '+(video?'Video unavailable in this browser.':'3D view unavailable. Try a browser with WebGL 2.');
  layer.replaceChildren(msg)
 };
 const toggle=()=>{
  paused=!paused;
  if(video){if(paused)video.pause();else play()}
  pause.textContent=paused?'Play':'Pause'
 };
 const play=()=>video.play().catch(()=>{if(!signal.aborted){paused=true;pause.textContent='Play'}});
 let pause;
 if(kind==='video'){
  video=document.createElement('video');video.muted=video.defaultMuted=video.loop=video.playsInline=true;
  video.preload='auto';video.setAttribute('aria-label',alt);
  video.onerror=fail;video.src=src;layer.append(video,ink);
  pause=button(paused?'Play':'Pause',toggle);
  if(!paused)play()
 }else{
  const knot=kind==='knot',yaw=knot?-.36:0,pitch=knot ? .50 : 0;
  let angle=yaw,tilt=pitch,zoom=1,drag,paint,previous=0;
  canvas=document.createElement('canvas');canvas.className='live';
  canvas.setAttribute('aria-label',alt+'. Drag or use arrows to rotate, plus and minus to zoom, Space to pause and Home to reset.');
  layer.append(canvas,ink);
  const draw=()=>paint?.(angle,tilt,zoom,0);
  const limit=t=>Math.max(-1.48,Math.min(1.48,t));
  const scale=f=>{zoom=Math.min(2.2,Math.max(.5,f*zoom));draw()};
  const reset=()=>{angle=yaw;tilt=pitch;zoom=1;draw()};
  const tick=now=>{
   if(signal.aborted||failed)return;
   if(paint&&!paused&&!drag&&!document.hidden&&now-previous>=32){
    const step=Math.min(60,now-previous)/1000;previous=now;
    angle+=step*(knot ? .42 : .25);paint(angle,tilt,zoom,step)
   }
   frame=requestAnimationFrame(tick)
  };
  button('Rotate ↻',()=>{angle+=.44;draw()});
  if(knot){
   const model=torusKnot(canvas);paint=model.paint;
   button('Change knot',()=>{mode=model.change();caption();draw()});
   draw()
  }else{
   const status=document.createElement('small');status.textContent='Loading 3D model…';layer.append(status);
   loadViewer(base).then(viewer=>signal.aborted?null:viewer.mount(canvas,src,signal)).then(render=>{
    if(!render||signal.aborted)return;
    paint=render;status.remove();draw();
    const observer=new ResizeObserver(draw);observer.observe(canvas);
    signal.addEventListener('abort',()=>observer.disconnect(),{once:true})
   }).catch(fail)
  }
  pause=button(paused?'Play':'Pause',toggle);
  button('−',()=>scale(1/1.18),'Zoom out');button('+',()=>scale(1.18),'Zoom in');button('Reset',reset);
  canvas.onpointerdown=e=>{
   if(!article||!e.isPrimary)return;
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   drag=[e.clientX,e.clientY,angle,tilt];canvas.style.cursor='grabbing'
  };
  canvas.onpointermove=e=>{
   if(!drag)return;
   angle=drag[2]+(e.clientX-drag[0])*.009;tilt=limit(drag[3]+(e.clientY-drag[1])*.007);draw()
  };
  canvas.onlostpointercapture=()=>{drag=null;canvas.style.cursor='grab'};
  canvas.onkeydown=e=>{
   switch(e.key){
    case 'ArrowLeft':angle-=.14;break;
    case 'ArrowRight':angle+=.14;break;
    case 'ArrowUp':tilt=limit(tilt-.12);break;
    case 'ArrowDown':tilt=limit(tilt+.12);break;
    case '+':case '=':scale(1.18);break;
    case '-':scale(1/1.18);break;
    case ' ':toggle();break;
    case 'Home':reset();break;
    default:return
   }
   e.preventDefault();draw()
  };
  frame=requestAnimationFrame(tick)
 }
 function motion(e){if(e.matches&&!paused)toggle()}
 reduced.addEventListener?.('change',motion,{signal});
 return {
  layer,
  display(open){
   article=open;
   if(canvas)canvas.tabIndex=open?0:-1;
   tools.hidden=!open||failed;
   if(open){document.getElementById('plate').append(tools);caption()}
  },
  dispose(){
   tools.remove();cancelAnimationFrame(frame);controller.abort();
   if(video){video.onerror=null;video.pause();video.removeAttribute('src');video.load()}
  }
 }
}
