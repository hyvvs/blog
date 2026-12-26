// The outer sandbox restricts the inner frame's navigations. Within it,
// a separate opaque document runs the HTML. The only signal sent down is
// the colour mode. Neither document can request anything from its host.
// Only a versioned opt-in on the root tag changes the host controls.
// Never parse uploaded markup into the parent document.
function visualRoot(html){
 const tag=html.match(/^\s*(?:<!doctype\s+html\s*>\s*)?(?:<!--[\s\S]*?-->\s*)*(<html\b[^>]*>)/i);
 return tag?.[1]||''
}
function visualModes(html){
 return /\sdata-after-hours-modes\s*=\s*(?:"1"|'1')(?=\s|>)/i.test(visualRoot(html))
}
function visualTheme(html){
 // Avoid applying a whole-document colour filter to embedded media.
 const media=/<(?:img|image|video|picture)\b|data:(?:image|video)\/|new\s+Image\s*\(/i.test(html);
 const native=/\sdata-after-hours-theme\s*=\s*(?:"1"|'1')(?=\s|>)/i.test(visualRoot(html));
 return {media,native}
}
// Serialized into the innermost, sandboxed document before the file runs.
// A native theme can redraw its own canvas. Existing dark diagrams get a
// luminance reversal with hue correction, leaving pale backgrounds alone.
function visualAppearance(initial,media=false){
 const root=document.documentElement;
 const style=document.createElement('style');
 document.head.append(style);
 function update(theme){
  root.dataset.ahTheme=theme;
  style.textContent='';
  if(theme==='light'&&document.body&&!media&&root.dataset.afterHoursTheme!=='1'){
   let shade=0;
   for(let el=document.elementFromPoint(2,2)||document.body;el;el=el.parentElement){
    const rgba=getComputedStyle(el).backgroundColor.match(/[\d.]+/g)?.map(Number);
    if(!rgba||rgba[3]<.8)continue;
    shade=(rgba[0]+rgba[1]+rgba[2])/3;
    break
   }
   if(shade<110){
    const contrast=255/(255-2*Math.min(shade,48));
    style.textContent='html{filter:invert(1) hue-rotate(180deg) contrast('+contrast+')!important}'
   }
  }
 }
 update(initial);
 addEventListener('DOMContentLoaded',()=>update(root.dataset.ahTheme));
 addEventListener('message',event=>{
  if(event.source!==parent||!['ah:dark','ah:light'].includes(event.data))return;
  const theme=event.data.slice(3);
  if(theme===root.dataset.ahTheme)return;
  update(theme);dispatchEvent(new Event('after-hours-theme'))
 })
}
function visualFrame(item,title,cover=false,preview=null){
 const frame=document.createElement('iframe');
 frame.className='visualFrame';frame.title=title||item.name;
 frame.setAttribute('sandbox','allow-scripts');
 frame.setAttribute('referrerpolicy','no-referrer');
 frame.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; fullscreen 'none'; payment 'none'");
 const policy="default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'; worker-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; frame-src ";
 const head=frames=>'<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="'+policy+frames+'"><meta name="referrer" content="no-referrer"><meta http-equiv="x-dns-prefetch-control" content="off">';
 const inner=document.createElement('iframe');
 inner.title=frame.title;inner.setAttribute('sandbox','allow-scripts');
 inner.referrerPolicy='no-referrer';
 const context=visualModes(item.html)?'<meta name="after-hours-view" content="'+(cover?'cover':'article')+'">'+
  (cover?'<style>[data-ah-controls]{display:none!important}</style>':''):'';
 const initial=preview?.theme||(document.documentElement?.dataset.theme==='light'?'light':'dark');
 const {media}=visualTheme(item.html);
 if(media)frame.className+=' embeddedMedia';
 const init='<script>('+visualAppearance.toString()+')("'+initial+'",'+media+')<\/script>'+(preview?.probe||'');
 inner.srcdoc=head("'none'")+context+init+'@@focus@@'+'<style>html{background:#000;color:#eee}html:where([data-after-hours-theme="1"][data-ah-theme="light"]){background:white;color:#151616;color-scheme:light}body{margin:0}</style>'+item.html.replace(/^\s*<!doctype\s+html\s*>/i,'');
 // Opaque origins need "*" as the target. No credentials, ports,
 // identifiers or user data are ever forwarded in this direction.
 function relayTheme(event){
  if(event.source!==parent||!document.body||!['ah:dark','ah:light'].includes(event.data))return;
  document.body.style.background=event.data==='ah:light'?'white':'black';
  frames[0]?.postMessage(event.data,'*')
 }
 const relay='<script>addEventListener("message",'+relayTheme.toString()+')<\/script>';
 frame.srcdoc=head('about:')+(preview?.relay||relay)+'<style>body{margin:0;background:'+(initial==='light'?'white':'black')+'}iframe{display:block;width:100%;height:100vh;border:0}</style>'+inner.outerHTML;
 return frame
}
function mountVisual(layer,src,title,signal,showScene,ownControls){
 const note=document.createElement('small');
 note.textContent='Loading interactive…';layer.prepend(note);
 let open=false,modes=false,visual,frame;
 const sync=()=>frame?.contentWindow?.postMessage(lightArtwork()?'ah:light':'ah:dark','*');
 document.defaultView?.addEventListener('appearancechange',sync,{signal});
 function reset(){
  if(!visual||signal.aborted)return;
  frame?.remove();frame=visualFrame(visual,title,!open);
  frame.onload=sync;
  frame.inert=!open;note.remove();layer.prepend(frame)
 }
 async function load(){
  const response=await fetch(src,{signal,redirect:'error'});
  if(!response.ok)throw Error();
  const item=visualFile(await response.arrayBuffer());
  if(signal.aborted)return;
  if(item.scene){showScene(item);return}
  visual=item;modes=visualModes(item.html);
  if(modes)ownControls();
  reset()
 }
 load().catch(()=>{note.textContent='Interactive unavailable. Check the file or reload.'});
 signal.addEventListener('abort',()=>{frame?.remove();visual=null},{once:true});
 return {reset,display(value){
  if(open===value)return;
  open=value;
  // Only crossing the cover/article boundary reloads an opted-in file.
  // Exploration, pause and camera changes stay inside the same document.
  if(modes)reset();
  else if(frame)frame.inert=!open
 }}
}
