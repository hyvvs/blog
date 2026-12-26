// Rich leads and article figures share the same controls and rendering code.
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
let rings=mesh(),paper;
function paint(angle,tilt,zoom){
 const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
 const fit=Math.min(3.12,365/(146*Math.abs(st)+44*ct+14));
 const day=lightArtwork();
 clearArtwork(ctx);
 if(day){
  paper??=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()||'#fff';
  ctx.fillStyle=paper
 }
 for(const ring of rings)ring.depth=ct*(ring.x*sa+ring.y*ca)-st*ring.z;
 rings.sort((a,b)=>a.depth-b.depth);
 for(const ring of rings){
  const light=Math.round(36+188*(ring.depth+156)/312);
  ctx.strokeStyle=day?'rgb('+(224-light)+','+(242-light)+','+(252-light)+')':
   'rgb('+Math.floor(light*.66)+','+Math.floor(light*.91)+','+Math.min(255,light+26)+')';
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
 if(window.AfterHours3D)return Promise.resolve(window.AfterHours3D);
 if(!modelScript)modelScript=new Promise((resolve,reject)=>{
  const js=document.createElement('script');js.src=base+'assets/model.js';
  js.onload=()=>resolve(window.AfterHours3D);
  js.onerror=()=>{modelScript=null;reject(Error('Viewer unavailable'))};
  document.head.append(js)
 });
 return modelScript
}
// A compact disclosure keeps the less frequent, single-tap alternatives to
// gestures reachable on touch screens and keyboards, including in pairs.
function viewControls(tools,button,reset,zoomOut,zoomIn,rotate){
 button('Reset',reset);
 const toggle=button('⋯',()=>expand(extra.hidden),rotate?'Rotate and zoom':'Zoom controls');
 toggle.title=toggle.getAttribute('aria-label');
 const extra=document.createElement('span');
 extra.className='viewOptions';
 extra.setAttribute('role','group');extra.setAttribute('aria-label',toggle.title);
 if(rotate)extra.append(button('Rotate ↻',rotate));
 extra.append(button('−',zoomOut,'Zoom out'),button('+',zoomIn,'Zoom in'));
 tools.append(extra);
 function expand(open){
  extra.hidden=!open;toggle.setAttribute('aria-expanded',String(open))
 }
 expand(false);
 tools.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!extra.hidden){
   e.stopPropagation();e.preventDefault();expand(false);toggle.focus()
  }
 });
 tools.addEventListener('focusout',e=>{if(!tools.contains(e.relatedTarget))expand(false)})
}

function createLead(p,base,reduced,figure=null,state={},host=null){
 const {kind,src,alt,credit,source}=p.lead;
 const layer=host?.layer||document.createElement('div'),tools=host?.tools||document.createElement('div'),ink=document.createElement('div');
 if(!host)layer.className='layer rich';ink.className='ink';
 if(figure)tools.className='inlineControls';else tools.id='leadControls';
 const controller=new AbortController(),{signal}=controller;
 const button=(label,click,title)=>{
  const node=document.createElement('button');node.textContent=label;node.onclick=click;
  if(title)node.setAttribute('aria-label',title);
  tools.append(node);return node
 };
 const cfg=host?.values;
 const layers=cfg?.layers??7,initialMode=cfg?.world?['Earth','Moon','Mars'].indexOf(cfg.world):cfg?.rho?['28','20','36'].indexOf(cfg.rho):Number(cfg?.mode??3);
 const initialTime=layers/2;
 let article=false,failed=false,paused=state.paused??(reduced.matches||!!cfg?.paused),frame=0,mode=state.mode??initialMode,video,canvas,saveView;
 const caption=()=>{
  if(figure)return;
  const text=credit||experimentName(kind)||(kind==='steering'?'Neuron steering · toy network':kind==='wave'?'Standing waves':kind==='html'?alt||'Custom interactive':kind==='video'?'Animation':kind==='model'?'3D model':'Torus knot (2, '+mode+')');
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
 let pause,custom,sceneView;
 if(kind==='html'){
  layer.append(ink);custom=mountVisual(layer,src,alt,signal,item=>{
   layer.replaceChildren();tools.replaceChildren();
   sceneView=createLead({lead:{...p.lead,kind:item.scene}},base,reduced,figure,state,{layer,tools,values:item.values});
   sceneView.display(article)
  },()=>{tools.replaceChildren();tools.hidden=true});
  button('Restart',custom.reset)
 }else if(kind.startsWith('graph:')){
  canvas=document.createElement('canvas');canvas.className='live curve';layer.append(canvas,ink);
  const redraw=graphView(canvas,tools,button,decodeURIComponent(kind.slice(6)),state,()=>article);
  window.addEventListener('appearancechange',redraw,{signal})
 }else if(kind==='video'){
  video=document.createElement('video');video.muted=video.defaultMuted=video.loop=video.playsInline=true;
  video.preload='auto';video.setAttribute('aria-label',alt);
  video.onerror=fail;
  if(figure)video.onloadedmetadata=()=>{
   if(video.videoHeight)figure.querySelector('.inlineStage').style.aspectRatio=video.videoWidth+'/'+video.videoHeight;
   if(state.seconds)video.currentTime=state.seconds
  };
  video.src=src;layer.append(video,ink);
  pause=button(paused?'Play':'Pause',toggle);
  if(!paused)play()
 }else{
  const knot=kind==='knot',wave=kind==='wave',steering=kind==='steering';
  const experiment=kind==='pendulum'||kind==='lorenz';
  const yaw=steering?-.46:wave?-.48:knot?-.36:0,pitch=steering?-.26:wave ? .43 : knot ? .50 : 0;
  let {angle=yaw,tilt=pitch,zoom=cfg?.zoom??1,time=steering?initialTime:0,waveMode=Number(cfg?.waveMode??2),dose=Number(cfg?.dose??1)}=state;
  let drag,knotModel,paint,previous=0,edit,visible=true;
  saveView=()=>Object.assign(state,{angle,tilt,zoom,time,waveMode,mode,dose});
  canvas=document.createElement('canvas');canvas.className='live';
  layer.append(canvas,ink);
  const draw=()=>paint?.(angle,tilt,zoom,0);
  if(kind!=='model')window.addEventListener('appearancechange',draw,{signal});
  else canvas.classList.add('model');
  const limit=t=>Math.max(-1.48,Math.min(1.48,t));
  const scale=f=>{zoom=Math.min(2.2,Math.max(.5,f*zoom));draw()};
  const reset=()=>{angle=yaw;tilt=pitch;zoom=cfg?.zoom??1;if(steering){time=initialTime;edit(Number(cfg?.dose??1))}if(experiment){time=0;edit(cfg?initialMode:0)}
   if(cfg&&wave){waveMode=Number(cfg.waveMode);time=0}
   if(cfg&&knot&&mode!==initialMode){mode=knotModel.change();caption()}draw()};
  const tick=now=>{
   if(signal.aborted||failed)return;
   if(paint&&visible&&!paused&&!drag&&!document.hidden&&now-previous>=32){
    const step=Math.min(60,now-previous)/1000*(cfg?.speed??1);previous=now;
    if(experiment)time+=step;else if(steering)time=(time+step*1.45)%(layers+1);else if(wave)time+=step*1.15;else angle+=step*(knot ? .42 : .25);
    paint(angle,tilt,zoom,step)
   }
   frame=requestAnimationFrame(tick)
  };
  if(experiment||steering){
   const view=new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting});
   view.observe(canvas);
   signal.addEventListener('abort',()=>view.disconnect(),{once:true})
  }
  if(experiment){
   const scene=experimentView(canvas,kind);
   const selector=button('',()=>{edit((mode+1)%3);time=0;draw()});
   selector.title=kind==='pendulum'?'Change gravity':'Change ρ';
   edit=index=>{mode=index;selector.textContent=scene.change(index)};
   edit(state.mode??(cfg?initialMode:0));paint=()=>scene.paint(angle,tilt,zoom,time);draw()
  }else if(steering){
   tools.classList.add('steeringControls');
   const model=steeringView(canvas,cfg);
   paint=()=>model.paint(angle,tilt,zoom,time);
   const doses=document.createElement('span'),output=document.createElement('output');
   doses.className='steer';doses.setAttribute('role','group');doses.setAttribute('aria-label','Layer 3 activation offset');
   doses.append('Steer');
   const choices=[-1,0,1].map(value=>{
    const item=button(['−1','0','+1'][value+1],()=>{edit(value);draw()});
    item.title=value?'Add '+item.textContent+' to the selected activation':'Unmodified network';
    doses.append(item);return item
   });
   edit=value=>{
    dose=value;
    const delta=model.change(dose);
    output.textContent='Output Δ '+(delta>0?'+':'')+delta.toFixed(3).replace('-','−');
    choices.forEach((item,i)=>item.setAttribute('aria-pressed',String(i===dose+1)))
   };
   edit(dose);
   doses.append(output);tools.prepend(doses);
   button('Step →',()=>{
    if(!paused)toggle();
    time=time>=layers-1?0:Math.floor(time)+1;draw()
   });
   draw()
  }else if(wave){
   canvas.width=1200;canvas.height=680;
   const ctx=canvas.getContext('2d');
   paint=()=>paintStanding(ctx,angle,tilt,waveMode,time,zoom);
   button('Change mode',()=>{waveMode=waveMode===2?3:2;draw()});
   draw()
  }else if(knot){
   const model=torusKnot(canvas);knotModel=model;paint=model.paint;
   if(mode===5)model.change();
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
  viewControls(tools,button,reset,()=>scale(1/1.18),()=>scale(1.18),()=>{angle+=.44;draw()});
  canvas.classList.add('orbit');
  canvas.setAttribute('aria-label',alt+'. Drag or use arrows to rotate, pinch or use plus and minus to zoom, Space to pause and Home to reset.');
  const points=new Map();
  function startGesture(){
   const [a,b]=points.values();
   if(b)drag={distance:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y)),zoom};
   else drag=a?{...a,angle,tilt}:null;
   canvas.style.cursor=drag?'grabbing':'grab'
  }
  canvas.onpointerdown=e=>{
   if(!article||points.size>=2||e.button!==0)return;
   canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});startGesture()
  };
  canvas.onpointermove=e=>{
   if(!points.has(e.pointerId))return;
   points.set(e.pointerId,{x:e.clientX,y:e.clientY});
   if(drag.distance){
    const [a,b]=points.values();
    scale(drag.zoom*Math.hypot(b.x-a.x,b.y-a.y)/(drag.distance*zoom))
   }else{
    angle=drag.angle+(e.clientX-drag.x)*.009;tilt=limit(drag.tilt-(e.clientY-drag.y)*.007);draw()
   }
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
   if(points.delete(e.pointerId))startGesture()
  };
  canvas.ondblclick=()=>{if(article)scale(zoom>(cfg?.zoom??1)?(cfg?.zoom??1)/zoom:1.55)};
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
  if(!state.thumbnail)frame=requestAnimationFrame(tick)
 }
 function motion(e){if(pause&&e.matches&&!paused)toggle()}
 reduced.addEventListener?.('change',motion,{signal});
 return {
  layer,
  display(open){
   article=open;if(sceneView)return sceneView.display(open);custom?.display(open);
   if(canvas)canvas.tabIndex=open?0:-1;
   tools.hidden=!open||failed||(custom&&!tools.childElementCount);
   if(open){(figure||document.getElementById('plate')).append(tools);caption()}
  },
  dispose(){
   if(sceneView){controller.abort();sceneView.dispose();return}
   if(!custom)state.paused=paused;saveView?.();
   if(video){state.seconds=video.currentTime;video.onloadedmetadata=null}
   tools.remove();cancelAnimationFrame(frame);controller.abort();
   if(video){video.onerror=null;video.pause();video.removeAttribute('src');video.load()}
  }
 }
}

// Keep independent views. Release distant WebGL contexts when reading a
// long article, preserving each figure's camera, mode and pause state.
function mountInline(prose,figures,base,reduced){
 const active=new Map(),saved=new WeakMap(),nearby=new WeakSet();
 let closed=false;
 function update(el,near){
  if(closed)return;
  if(near)nearby.add(el);else nearby.delete(el);
  const widget=active.get(el),stage=el.querySelector('.inlineStage');
  if(near&&!widget){
   const lead=figures[Number(el.dataset.figure)];
   if(!lead)return;
   const state=saved.get(el)||{};saved.set(el,state);
   const item=createLead({lead},base,reduced,el,state);
   active.set(el,item);stage.append(item.layer);item.display(true);el.classList.add('mounted')
  }else if(!near&&widget&&!el.contains(document.activeElement)){
   el.style.setProperty('--controls-height',el.querySelector('.inlineControls').offsetHeight+'px');
   widget.dispose();stage.replaceChildren();active.delete(el);el.classList.remove('mounted')
  }
 }
 const observer=new IntersectionObserver(items=>{
  for(const entry of items)update(entry.target,entry.isIntersecting)
 },{rootMargin:'320px 0px'});
 // A browser print is synchronous. Supply still frames even for simulations
 // several screens away, without opening additional video or WebGL contexts.
 const printViews=new Map();
 function beforePrint(){
  for(const el of prose.querySelectorAll('.inlineMedia')){
   if(active.has(el)||printViews.has(el))continue;
   const lead=figures[Number(el.dataset.figure)];
   if(!lead||lead.kind==='model'||lead.kind==='video'||lead.kind==='html')continue;
   const widget=createLead({lead},base,reduced,el,{...saved.get(el),paused:true});
   const stage=el.querySelector('.inlineStage');
   stage.append(widget.layer);printViews.set(el,widget)
  }
 }
 function afterPrint(){
  for(const widget of printViews.values()){widget.dispose();widget.layer.remove()}
  printViews.clear()
 }
 window.addEventListener('beforeprint',beforePrint);
 window.addEventListener('afterprint',afterPrint);
 // Keep keyboard focus while a figure scrolls offscreen, then free it on blur.
 const blur=e=>{
  const el=e.target.closest('.inlineMedia');
  if(el)queueMicrotask(()=>{if(!nearby.has(el))update(el,false)})
 };
 prose.addEventListener('focusout',blur);
 for(const el of prose.querySelectorAll('.inlineMedia'))observer.observe(el);
 return ()=>{
  closed=true;observer.disconnect();afterPrint();
  window.removeEventListener('beforeprint',beforePrint);
  window.removeEventListener('afterprint',afterPrint);prose.removeEventListener('focusout',blur);
  for(const widget of active.values())widget.dispose();
  active.clear()
 }
}
