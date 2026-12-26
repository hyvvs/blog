// Only the two Studio comparison frames run this probe. Keep the samples
// inside the opaque document. The result is a hint, never a trust decision.
function inspectArtwork(){
 let failed=false;
 const fail=()=>{failed=true};
 addEventListener('error',fail,true);
 addEventListener('unhandledrejection',fail);
 addEventListener('securitypolicyviolation',fail);
 function inspect(){
  if(failed)return 'error';
  const root=document.documentElement;
  const light=root.dataset.ahTheme==='light';
  const auto=getComputedStyle(root).filter.includes('invert(');
  const mismatch=value=>(light!==auto)?value<100:value>190;
  const visible=node=>{
   const r=node.getBoundingClientRect();
   return r.width>0&&r.height>0&&r.left<innerWidth&&r.top<innerHeight&&r.right>0&&r.bottom>0&&
    getComputedStyle(node).visibility==='visible'&&getComputedStyle(node).opacity!=='0'
  };
  // Check a substantial canvas independently of the surrounding page.
  // A black drawing on a black canvas can otherwise pass a DOM-only test.
  const canvas=[...document.querySelectorAll('canvas')].filter(visible)
   .sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];
  if(canvas&&canvas.clientWidth*canvas.clientHeight>innerWidth*innerHeight*.15){
   const tile=document.createElement('canvas');
   tile.width=96;tile.height=54;
   const ctx=tile.getContext('2d');
   ctx.drawImage(canvas,0,0,tile.width,tile.height);
   const pixels=ctx.getImageData(0,0,tile.width,tile.height).data;
   let low=255,high=0,opaque=0,transparent=0,total=0;
   for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<8){transparent++;continue}
    const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
    low=Math.min(low,y);high=Math.max(high,y);
    if(pixels[i+3]>230){total+=y;opaque++}
   }
   if(transparent===pixels.length/4||!transparent&&high-low<4)return 'blank';
   if(opaque>pixels.length*.2&&mismatch(total/opaque))return 'paper'
  }
  for(let el=document.elementFromPoint(2,2);el;el=el.parentElement){
   const rgb=getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
   if(!rgb||rgb[3]<.85)continue;
   if(mismatch((rgb[0]+rgb[1]+rgb[2])/3))return 'paper';
   break
  }
  const body=document.body;
  if(!body||(!body.innerText.trim()&&![...body.querySelectorAll('*')].some(el=>
   visible(el)&&(el.matches('canvas,img,video,svg :is(path,circle,rect,line,polygon,ellipse,polyline,use)')||
    getComputedStyle(el).backgroundImage!=='none'||getComputedStyle(el).backgroundColor!=='rgba(0, 0, 0, 0)'||
    parseFloat(getComputedStyle(el).borderTopWidth)>0))))return 'blank';
  return 'ready'
 }
 addEventListener('load',()=>setTimeout(()=>{
  let result='review';
  try{result=inspect()}catch{}
  parent.postMessage('art:'+result,'*')
 },450),{once:true})
}
function relayArtworkCheck(){
 addEventListener('message',function receive(event){
  if(event.source!==frames[0]||typeof event.data!=='string'||!/^art:(ready|error|blank|paper|review)$/.test(event.data))return;
  removeEventListener('message',receive);
  parent.postMessage(event.data,'*')
 })
}
function previewThemes(item,screen,onState){
 const {native,media}=visualTheme(item.html);
 const declaredOnly=native&&!/data-ah-theme|dataset\s*\.\s*ahTheme/.test(item.html);
 const missingRedraw=native&&/<canvas\b|getContext\s*\(/i.test(item.html)&&!/after-hours-theme|MutationObserver/.test(item.html);
 const label=native?'Native themes':media?'Original colours':'Automatic theme';
 const hint=native?'Check the lines, labels and controls in both views.':
  media?'This file contains media. Automatic recolouring is off. Ask for native themes if it needs a light background.':
  'Studio adapts older diagrams. Check the colours, especially if they represent measurements.';
 screen.innerHTML='<div class="vizBar"><span class="cap" id="themeSupport"></span><button type="button" id="retryThemes">Test again</button></div>'+
  '<div id="themePair"></div><p id="themeAdvice" role="status"></p>';
 $('themeSupport').textContent=label;
 const pair=$('themePair'),advice=$('themeAdvice');
 const reasons={error:'Script or resource error',blank:'Possibly blank',paper:'Check background',review:'Check manually',ready:'Rendered'};
 const warnings=[];
 const control=new AbortController(),{signal}=control;
 const script=fn=>'<script>('+fn.toString()+')()<\/script>';
 let waiting=2;
 onState(true);advice.textContent='Checking both themes…';
 for(const theme of ['dark','light']){
  const name=theme==='dark'?'Dark':'Light';
  const figure=document.createElement('section');
  figure.dataset.mode=theme;
  figure.innerHTML='<div class="cap">'+name+' <span>Checking…</span></div><div class="themeStage"></div>';
  const status=figure.querySelector('span');
  const view=visualFrame(item,name+' preview',false,{theme,probe:script(inspectArtwork),relay:script(relayArtworkCheck)});
  const timeout=setTimeout(()=>finish('review'),5000);
  signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
  function receive(event){
   if(event.source!==view.contentWindow||event.origin!=='null'||typeof event.data!=='string'||!event.data.startsWith('art:'))return;
   const result=event.data.slice(4);
   if(Object.hasOwn(reasons,result))finish(result)
  }
  function finish(result){
   clearTimeout(timeout);window.removeEventListener('message',receive);
   if(signal.aborted)return;
   status.textContent=reasons[result];
   if(result!=='ready')warnings.push(name);
   if(--waiting)return;
   const review=warnings.length>0||declaredOnly||missingRedraw;
   advice.classList.toggle('warn',review);
   advice.textContent=missingRedraw?'The canvas may not redraw on theme changes. Switch themes in article Preview while paused to check.':
    declaredOnly?'This file declares native themes, but Studio could not find a theme rule. Check both views or ask for an updated file.':
    review?'Review the '+warnings.join(' and ').toLowerCase()+' preview. Try Test again for a slow figure. If it looks wrong, ask for a revised HTML file before inserting.':hint;
   onState(false,review)
  }
  window.addEventListener('message',receive,{signal});
  figure.lastChild.append(view);
  pair.append(figure)
 }
 return preserve=>{control.abort();if(!preserve)screen.replaceChildren()}
}
