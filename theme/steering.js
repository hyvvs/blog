// A deliberately small, sparse network for the article. Its weights
// and input are identical across runs. Only the centre of plane 3 is edited.
function steeringPass(dose,{layers=7,side=19}={}){
 const mid=(side-1)/2,centre=(side*side-1)/2;
 const links=[[0,0,.84],[2,1,.48],[-2,-1,.38],[1,-2,-.44],[-1,2,-.33]];
 const index=(x,y)=>y*side+x;
 const planes=[];
 for(let layer=0;layer<layers;layer++){
  const nodes=[];
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
   const inputs=[];
   let value;
   if(!layer){
    value=.52*Math.sin(x*.52+y*.32)+.33*Math.cos(y*.68-x*.35+1.5)
   }else{
    let sum=0;
    for(const [dx,dy,w] of links){
     const u=x+dx,v=y+dy;
     if(u<0||u>=side||v<0||v>=side)continue;
     const from=index(u,v);
     inputs.push({from,w});
     sum+=w*planes[layer-1][from].value
    }
    value=Math.tanh(sum)
   }
   if(layer===2&&nodes.length===centre)value+=dose;
   nodes.push({x:(layer-(layers-1)/2)*188,y:(y-mid)*19,z:(x-mid)*19,inputs,value})
  }
  planes.push(nodes)
 }
 return {planes,centre}
}

function steeringView(canvas,options={}){
 const layers=options.layers??7;
 const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16)).join(',');
 const {planes:base,centre}=steeringPass(0,options);
 const ctx=canvas.getContext('2d');
 canvas.width=1440;canvas.height=816;
 const dark=[rgb(options.warm||'#ff9f4a'),rgb(options.cool||'#54c7ff'),'201,218,229'];
 // Keep the hue of hand-picked signals while giving them enough contrast on paper.
 const ink=hex=>rgb(hex).split(',').map(n=>Math.round(n*.68)).join(',');
 const day=[options.warm?ink(options.warm):'184,77,6',options.cool?ink(options.cool):'0,100,161','23,44,57'];
 let planes,edges,points,camera;
 function change(dose){
  camera=null;
  planes=steeringPass(dose,options).planes;edges=[];points=[];
  for(const [layer,nodes] of planes.entries()){
   for(const [id,p] of nodes.entries()){
    p.layer=layer;p.id=id;p.diff=p.value-base[layer][id].value;
    p.strength=Math.min(1,Math.sqrt(Math.abs(p.diff)*2.8));
    points.push(p);
    for(const {from,w} of p.inputs){
     const a=planes[layer-1][from];
     const magnitude=Math.abs(a.diff*w);
     // A sparse sample of the unchanged connections keeps the edit visible.
     if(magnitude>.002||from===id&&(id%11===2||id===centre))
      edges.push({a,b:p,strength:Math.min(1,Math.sqrt(4*magnitude))})
    }
   }
  }
  return planes.at(-1)[centre].diff
 }
 const stroke=(x,y,u,v,c,width)=>{
  ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();
  ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()
 };
 const disc=(x,y,r,c)=>{
  ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 };
 const rgba=(c,t)=>'rgba('+c+','+Math.min(1,t).toFixed(3)+')';
 function flare(x,y,r,c,t){
  const light=ctx.createRadialGradient(x,y,0,x,y,r);
  light.addColorStop(0,rgba(c,t));light.addColorStop(.24,rgba(c,t*.4));light.addColorStop(1,rgba(c,0));
  ctx.fillStyle=light;ctx.fillRect(x-r,y-r,2*r,2*r)
 }
 // Orbit the entire volume in 3D. Refit the projected bounds while rotating
 // so that the first and last layers stay on screen at the default zoom.
 function paint(angle,tilt,zoom,time){
  const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt);
  const position=angle+'/'+tilt+'/'+zoom;
  if(position!==camera){
   camera=position;
   let width=0,height=0;
   for(const p of points){
    const d=p.z*ca+p.x*sa;
    p.depth=d*ct-p.y*st;
    p.scale=2400/(2400-p.depth);
    p.u=(p.x*ca-p.z*sa)*p.scale;
    p.v=(d*st+p.y*ct)*p.scale;
    width=Math.max(width,Math.abs(p.u));height=Math.max(height,Math.abs(p.v))
   }
   const fit=zoom*Math.min(660/width,356/height);
   for(const p of points){p.u=720+p.u*fit;p.v=408+p.v*fit}
   points.sort((a,b)=>a.depth-b.depth)
  }
  clearArtwork(ctx);
  const [warm,cool,neutral]=lightArtwork()?day:dark;
  const colour=x=>x>0?warm:x<0?cool:neutral;
  const pulse=lightArtwork()?'#111a20':'#fff';
  // One pulse is a forward pass. Faint residual colour preserves its full
  // path between pulses and when reduced motion starts the scene paused.
  const cursor=time%(layers+1);
  const peaks=planes.map((_,i)=>Math.exp(-5*(cursor-i)**2));
  for(const {a,b,strength} of edges){
   const t=cursor-a.layer,c=strength?colour(b.diff):neutral;
   const glow=t>=0&&t<1;
   stroke(a.u,a.v,b.u,b.v,rgba(c,.078+.39*strength),.9+strength*1.35);
   if(!glow)continue;
   const dx=b.u-a.u,dy=b.v-a.v;
   const x=a.u+dx*t,y=a.v+dy*t,s=Math.max(0,t-.32);
   stroke(a.u+s*dx,a.v+s*dy,x,y,rgba(c,.42+strength*.56),1.8+strength*2);
   if(strength)flare(x,y,13+strength*11,c,.5);
   disc(x,y,2.5+strength*2.4,pulse)
  }
  for(const p of points){
   const k=p.strength,light=peaks[p.layer],m=Math.abs(p.value);
   const level=.29+.45*m+.2*(p.depth+600)/1200;
   const c=k?colour(p.diff):neutral;
   const r=(1.28+1.55*m+light*1.8+k*2.65)*p.scale*zoom;
   if(k>.12)flare(p.u,p.v,r*(4+light*2),c,k*(.58+light*.4));
   disc(p.u,p.v,r,rgba(c,level+.42*light+.66*k))
  }
  for(const layer of [2,layers-1]){
   const p=planes[layer][centre],c=colour(p.diff);
   const r=layer===2?16:11;
   flare(p.u,p.v,layer===2?57:29,c,.74);
   disc(p.u,p.v,5.4,pulse);
   ctx.beginPath();ctx.arc(p.u,p.v,r,0,Math.PI*2);
   ctx.strokeStyle=rgba(c,.98);ctx.lineWidth=2;ctx.stroke()
  }
 }
 return {paint,change}
}
