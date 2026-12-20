// The outer sandbox restricts the inner frame's navigations. Within it,
// a separate opaque document runs the HTML without any parent messaging API.
function visualFrame(item,title){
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
 inner.srcdoc=head("'none'")+'<style>html{background:#000;color:#eee}body{margin:0}</style>'+item.html.replace(/^\s*<!doctype\s+html\s*>/i,'');
 frame.srcdoc=head('about:')+'<style>body{margin:0;background:#000}iframe{display:block;width:100%;height:100vh;border:0}</style>'+inner.outerHTML;
 return frame
}
function mountVisual(layer,src,title,signal,showScene){
 const note=document.createElement('small');
 note.textContent='Loading interactive…';layer.prepend(note);
 let open=false,visual,frame;
 function reset(){
  if(!visual||signal.aborted)return;
  frame?.remove();frame=visualFrame(visual,title);
  frame.inert=!open;note.remove();layer.prepend(frame)
 }
 async function load(){
  const response=await fetch(src,{signal,redirect:'error'});
  if(!response.ok)throw Error();
  const item=visualFile(await response.arrayBuffer());
  if(signal.aborted)return;
  if(item.scene){showScene(item);return}
  visual=item;reset()
 }
 load().catch(()=>{note.textContent='Interactive unavailable. Check the file or reload.'});
 signal.addEventListener('abort',()=>{frame?.remove();visual=null},{once:true});
 return {reset,display(value){open=value;if(frame)frame.inert=!open}}
}
