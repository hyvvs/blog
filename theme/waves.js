// The same drawing functions run in the reader, Studio and poster capture.
function lightArtwork(){return document.documentElement.dataset.theme==='light'}
function clearArtwork(ctx){
 const {width,height}=ctx.canvas;
 if(lightArtwork())ctx.clearRect(0,0,width,height);
 else {ctx.fillStyle='#000';ctx.fillRect(0,0,width,height)}
}

function paintStanding(ctx,angle,tilt,mode,time,zoom=1){
 const pigment=lightArtwork()?'rgba(26,46,57,':'rgba(232,242,250,';
 const ca=Math.cos(angle),sa=Math.sin(angle),ct=Math.cos(tilt),st=Math.sin(tilt),amp=110*Math.cos(time);
 ctx.clearRect(0,0,1200,680);
 for(let z=0;z<=88;z++){
 const v=z/88-.5,d=v*700,w=amp*Math.sin((mode+1)*Math.PI*(v+.5));
 ctx.fillStyle=pigment+(.45+z/165)+')';
 for(let x=0;x<=110;x++){
 const u=x/110-.5,h=w*Math.sin(mode*Math.PI*(u+.5)),l=u*760;
 const X=ca*l-sa*d,Z=sa*l+ca*d,Y=st*Z-ct*h,k=1850*zoom/(1850-Z*ct-h*st);
 ctx.fillRect(600+k*X,312+k*Y,k*2.15,k*2.15);
 }}
}
