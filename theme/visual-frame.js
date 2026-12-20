// The outer sandbox restricts the inner frame's navigations. Within it,
// a separate opaque document runs the HTML without any parent messaging API.
// Only a versioned opt-in on the root tag changes the host controls.
// Never parse uploaded markup into the parent document.
function visualModes(html){
 const tag=html.match(/^\s*(?:<!doctype\s+html\s*>\s*)?(?:<!--[\s\S]*?-->\s*)*(<html\b[^>]*>)/i);
 return !!tag&&/\sdata-after-hours-modes\s*=\s*(?:"1"|'1')(?=\s|>)/i.test(tag[1])
}
function visualFrame(item,title,cover=false){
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
 inner.srcdoc=head("'none'")+context+'@@focus@@'+'<style>html{background:#000;color:#eee}body{margin:0}</style>'+item.html.replace(/^\s*<!doctype\s+html\s*>/i,'');
 frame.srcdoc=head('about:')+'<style>body{margin:0;background:#000}iframe{display:block;width:100%;height:100vh;border:0}</style>'+inner.outerHTML;
 return frame
}
function mountVisual(layer,src,title,signal,showScene,ownControls){
 const note=document.createElement('small');
 note.textContent='Loading interactive…';layer.prepend(note);
 let open=false,modes=false,visual,frame;
 function reset(){
  if(!visual||signal.aborted)return;
  frame?.remove();frame=visualFrame(visual,title,!open);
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
