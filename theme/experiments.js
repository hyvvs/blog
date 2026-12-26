// Sample trajectories once per parameter change. Simulation time is separate
// from the camera, so rotating a paused figure never advances the solution.
function experimentView(canvas,kind){
 const ctx=canvas.getContext('2d');
 canvas.width=1200;canvas.height=680;
 const pendulum=kind==='pendulum';
 const parameters=pendulum?[9.81,1.62,3.71]:[28,20,36];
 let mode,points;
 function change(index){
  mode=index;const k=parameters[index];points=[];
  if(pendulum){
   // A one metre pendulum released at 60 degrees. Velocity Verlet.
   let t=Math.PI/3,v=0;
   const h=1/240;
   for(let i=0;i<240*90;i++){
    points.push([Math.sin(t),Math.cos(t),0]);
    v-=h*k*Math.sin(t)/2;t+=h*v;v-=h*k*Math.sin(t)/2
   }
   return ['Earth','Moon','Mars'][mode]+' · '+k+' m/s²'
  }
  // Lorenz system, sigma = 10 and beta = 8/3, integrated with RK4.
  const rate=([x,y,z])=>[10*(y-x),x*(k-z)-y,x*y-8*z/3];
  const add=(p,v,h)=>p.map((x,i)=>x+v[i]*h);
  let p=[.1,.2,1];
  for(let i=0;i<7000;i++){
   const h=.005,a=rate(p),b=rate(add(p,a,h/2)),c=rate(add(p,b,h/2)),d=rate(add(p,c,h));
   p=p.map((x,j)=>x+(a[j]+2*b[j]+2*c[j]+d[j])*h/6);
   points.push([p[0],k-p[2],p[1]])
  }
  return 'ρ = '+k
 }
 function paint(yaw,tilt,zoom,time){
  const day=lightArtwork();
  clearArtwork(ctx);
  const c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
  const project=([x,y,z])=>{
   const d=x*s+z*c,scale=zoom*(pendulum?430:10.4);
   return [600+(x*c-z*s)*scale,(pendulum?95:340)+(y*ct-d*st)*scale]
  };
  function path(start,end,alpha,width){
   ctx.beginPath();ctx.strokeStyle=(day?'rgba(14,44,58,':'rgba(204,222,235,')+alpha+')';ctx.lineWidth=width;
   for(let i=start;i<=end;i++){
    const [x,y]=project(points[i]);if(i===start)ctx.moveTo(x,y);else ctx.lineTo(x,y)
   }
   ctx.stroke()
  }
  const i=Math.floor(time*(pendulum?240:290))%points.length;
  const [x,y]=project(points[i]);
  if(pendulum){
   path(0,900,.28,2);
   ctx.beginPath();ctx.moveTo(600,95);ctx.lineTo(x,y);ctx.strokeStyle=day?'#425660':'#c2d0d7';ctx.lineWidth=3;ctx.stroke();
   ctx.beginPath();ctx.arc(600,95,7,0,2*Math.PI);ctx.fillStyle=day?'#1e2b30':'#eee';ctx.fill()
  }else path(0,points.length-1,.48,1.7);
  for(let j=0;j<12;j++){
   const a=i-j*(pendulum?6:38);
   if(a<0)break;
   path(Math.max(0,a-(pendulum?6:38)),a,1-j/12,3.5)
  }
  const r=pendulum?32:8,gradient=ctx.createRadialGradient(x-.32*r,y-.38*r,0,x,y,r);
  gradient.addColorStop(0,'white');gradient.addColorStop(1,day?'#263b45':pendulum?'#657681':'#c3dfea');
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=gradient;ctx.fill()
 }
 return {paint,change}
}

function graphView(canvas,tools,button,formula,state,isActive){
 const evaluate=compileCurve(formula),ctx=canvas.getContext('2d');
 canvas.width=1200;canvas.height=680;
 let {factor=1,span=6,point=1}=state;
 const label=document.createElement('label'),slider=document.createElement('input'),out=document.createElement('output');
 label.className='curveLabel';slider.type='range';slider.min=-5;slider.max=5;slider.step=.05;
 slider.setAttribute('aria-label','Parameter a');label.append('a',slider);
 out.className='curveOutput';tools.append(label,out);
 const fmt=n=>!Number.isFinite(n)?'undefined':Math.abs(n)>9999?n.toExponential(2):String(+n.toFixed(3));
 const line=(x,y,u,v)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()};
 function draw(){
  const scale=600/span,step=span>=15?5:span>=5?1:span>=2?.5:.2;
  const day=lightArtwork();
  clearArtwork(ctx);
  ctx.strokeStyle=day?'#d8dcdd':'#25282a';ctx.lineWidth=1.5;ctx.fillStyle=day?'#505b60':'#b9bdbf';ctx.font='24px monospace';
  for(let i=-Math.floor(span/step);i<=span/step;i++){
   const n=i*step,x=600+n*scale,y=340-n*scale;
   line(x,0,x,680);line(0,y,1200,y);
   if(i%2===0&&i!==0){
    if(x>30&&x<1160)ctx.fillText(fmt(n),x-12,374);
    if(y>38&&y<660)ctx.fillText(fmt(n),611,y-6)
   }
  }
  ctx.strokeStyle=day?'#788287':'#85898e';line(0,340,1200,340);line(600,0,600,680);
  ctx.strokeStyle=day?'#172d3a':'#e3eef6';ctx.lineWidth=4;ctx.beginPath();
  let last=Infinity;
  for(let col=0;col<=1200;col++){
   const y=340-scale*evaluate((col-600)/scale,factor);
   if(Number.isFinite(y)&&Math.abs(y)<4000){
    if(Math.abs(y-last)>640)ctx.moveTo(col,y);else ctx.lineTo(col,y)
   }
   last=y
  }
  ctx.stroke();
  const value=evaluate(point,factor),x=600+point*scale,y=340-value*scale;
  ctx.fillStyle=ctx.strokeStyle=day?'#b24a0d':'#ffae65';ctx.lineWidth=2;line(x,0,x,680);
  if(Number.isFinite(y)&&y>=0&&y<=680){ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2);ctx.fill()}
  slider.value=factor;out.textContent='a '+fmt(factor)+'  /  x '+fmt(point)+'  /  y '+fmt(value);
  Object.assign(state,{factor,span,point})
 }
 const zoom=k=>{span=Math.max(1,Math.min(24,span*k));point=Math.min(span,Math.max(-span,point));draw()};
 const reset=()=>{factor=1;span=6;point=1;draw()};
 slider.oninput=()=>{factor=Number(slider.value);draw()};
 viewControls(tools,button,reset,()=>zoom(1.5),()=>zoom(1/1.5));
 canvas.setAttribute('aria-label','y = '+formula+'. Drag or use left and right arrows to inspect x. Use the slider to vary a.');
 function inspect(e){
  if(!isActive())return;
  const box=canvas.getBoundingClientRect();
  point=span*Math.max(-1,Math.min(1,2*(e.clientX-box.left)/box.width-1));draw()
 }
 canvas.onpointerdown=e=>{if(isActive()){canvas.setPointerCapture(e.pointerId);inspect(e)}};
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)||e.pointerType==='mouse')inspect(e)};
 canvas.onkeydown=e=>{
  if(e.key==='Home')reset();
  else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){point=Math.min(span,Math.max(-span,point+span/60*(e.key==='ArrowRight'?1:-1)));draw()}
  else if(e.key==='+'||e.key==='=')zoom(1/1.5);
  else if(e.key==='-')zoom(1.5);
  else return;
  e.preventDefault()
 };
 draw();
 return draw
}
