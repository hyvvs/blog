// Runs in the sandbox. Never ask for arbitrary endpoints or editor credentials.
function previewReader(origin,start){
 const payload=document.getElementById('payload'),data=JSON.parse(payload.textContent);
 const sources=new Map();
 function collect(src,set){
  if(!/^\/(?:images\/[\w.-]+|samples\/[a-z0-9-]+\.jpg)$/.test(src))return;
  if(!sources.has(src))sources.set(src,[]);
  sources.get(src).push(set)
 }
 collect(data.avatar,url=>data.avatar=url);
 collect(data.originalPhoto,url=>data.originalPhoto=url);
 for(const pic of Object.values(data.pics))collect(pic[0],url=>pic[0]=url);
 const p=data.posts[0];
 for(const item of [p.lead,...p.figures])if(item)collect(item.src,url=>item.src=url);
 const template=document.createElement('template');template.innerHTML=p.html;
 for(const img of template.content.querySelectorAll('img'))collect(img.getAttribute('src'),url=>img.src=url);
 const pair=new MessageChannel(),port=pair.port1;
 let started=false;
 port.onmessage=({data:files})=>{
  if(files==='dark'||files==='light'){
   document.documentElement.dataset.theme=files;
   window.dispatchEvent(new Event('appearancechange'));
   return
  }
  if(started||!(files instanceof Map))return;
  started=true;
  for(const [path,setters] of sources){
   const file=files.get(path);
   const src=file?URL.createObjectURL(file):'data:,';
   setters.forEach(set=>set(src))
  }
  p.html=template.innerHTML;
  payload.textContent=JSON.stringify(data);
  start();document.getElementById('previewWait').remove()
 };
 parent.postMessage({previewID:data.previewID,paths:[...sources.keys()]},origin,[pair.port2])
}
