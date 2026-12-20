// File references stay under images/ for compatibility with the publisher and old backups.
const leadPath=/^images\/[a-zA-Z0-9_.-]+\.(?:mp4|webm|glb|viz\.json)$/i;
const isMedia=path=>typeof path==='string'&&(imagePath.test(path)||leadPath.test(path));
function validateLead(p){
 if(p.asset&&(typeof p.asset!=='string'||!leadPath.test(p.asset)))throw Error('Choose an uploaded GLB, MP4, WebM or custom interactive file.');
 if(p.series!=null&&(typeof p.series!=='string'||p.series.length>100||/[\r\n]/.test(p.series)))throw Error('Use a series name of up to 100 characters.');
 if(p.part&&(!p.series?.trim()||!/^[1-9]\d{0,3}$/.test(p.part)))throw Error('Add a series name and use a part number from 1 to 9999.');
 if(p.experiment&&!experimentOf(p.experiment))throw Error('Choose a supported simulation or formula.');
 if([p.image,p.asset,p.wave,p.knot,p.steering,p.experiment].filter(Boolean).length>1)throw Error('Choose only one lead.');
}
function validateMedia(ext,buffer){
 if(ext==='json'||ext==='viz.json'){visualFile(buffer);return}
 if(!['glb','mp4','webm'].includes(ext))return;
 if(buffer.byteLength<12)throw Error('The file is incomplete.');
 const view=new DataView(buffer);
 if(ext==='mp4'){
  if(view.getUint32(4)!==0x66747970)throw Error('Choose an MP4 video.');
  return
 }
 if(ext==='webm'){
  if(view.getUint32(0)!==0x1a45dfa3)throw Error('Choose a WebM video.');
  return
 }
 const bad='Choose a self-contained glTF 2.0 binary (.glb) with an embedded mesh.';
 if(view.byteLength<28||view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||
    view.getUint32(8,true)!==view.byteLength||view.getUint32(16,true)!==0x4e4f534a)throw Error(bad);
 const n=view.getUint32(12,true),end=20+n;
 if(n%4||end+8>=view.byteLength||view.getUint32(end+4,true)!==0x004e4942||end+8+view.getUint32(end,true)!==view.byteLength)throw Error(bad);
 let doc;
 try{doc=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)))}catch{throw Error(bad)}
 if(doc?.asset?.version!=='2.0'||doc.buffers?.length!==1||!doc.meshes?.length||!doc.scenes?.length||
    !doc.nodes?.length||!doc.accessors?.length||!doc.bufferViews?.length||!(doc.buffers[0].byteLength>0)||
    doc.buffers[0].byteLength>view.byteLength-end-8)throw Error(bad);
 if(doc.buffers.some(b=>b.uri!=null)||(doc.images||[]).some(i=>i.uri!=null||!Number.isInteger(i.bufferView)||!/^image\/(png|jpeg|webp)$/.test(i.mimeType)))
  throw Error('Embed the buffers and PNG, JPEG or WebP textures in the GLB before uploading.');
 if([...(doc.extensionsUsed||[]),...(doc.extensionsRequired||[])].some(x=>/draco|meshopt|basisu/i.test(x)))
  throw Error('Export the GLB without Draco, Meshopt or KTX2 compression.');
 for(const v of doc.bufferViews)if(!Number.isInteger(v.byteLength)||v.byteLength<=0||(v.byteOffset||0)<0||
   (v.byteOffset||0)+v.byteLength>doc.buffers[0].byteLength)throw Error(bad);
 if(!doc.meshes.some(m=>m.primitives?.some(p=>Number.isInteger(p.attributes?.POSITION)&&doc.accessors[p.attributes.POSITION]?.count>0)))throw Error(bad);
}
