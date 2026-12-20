// Shared by the browser and the upload endpoint. Copy encoded pixels, never
// decode or recompress them. Only carry forward data needed for rendering.
function cleanImage(type,input){
 const b=new Uint8Array(input),v=new DataView(b.buffer),n=b.length;
 function check(ok){
  if(!ok)throw Error('Could not safely remove image metadata. Choose a complete JPEG, PNG, GIF, WebP or AVIF file.')
 }
 check(n>8&&n<=15000000);
 const u16=p=>v.getUint16(p),u32=p=>v.getUint32(p);
 const text=(p,len)=>String.fromCharCode(...b.subarray(p,p+len));
 const bytes=s=>Uint8Array.from(s,c=>c.charCodeAt(0));
 const word=(x,le=false)=>{
  const out=new Uint8Array(4);new DataView(out.buffer).setUint32(0,x,le);return out
 };
 const join=parts=>{
  const size=parts.reduce((sum,a)=>sum+a.length,0);
  check(size<=15000000);
  const out=new Uint8Array(size);
  let p=0;for(const a of parts){out.set(a,p);p+=a.length}
  return out
 };
 function keep(list,start,end){
  check(end<=n&&end>=start&&list.length<100000);
  list.push(b.subarray(start,end))
 }
 // Rebuild a minimal orientation tag from scratch. Never copy a TIFF
 // directory, thumbnail, GPS pointer or private camera data.
 function orientation(p,end){
  if(text(p,6)==='Exif\0\0')p+=6;
  if(p+8>end)return;
  const le=text(p,2)==='II';
  if(!le&&text(p,2)!=='MM')return;
  const short=i=>v.getUint16(i,le);
  if(short(p+2)!==42)return;
  let dir=p+v.getUint32(p+4,le);
  if(dir<p+8||dir+2>end)return;
  const count=short(dir);dir+=2;
  for(let i=0;i<count&&dir+12<=end;i++,dir+=12){
   if(short(dir)!==274||short(dir+2)!==3||v.getUint32(dir+4,le)!==1)continue;
   const val=short(dir+8);
   if(val>=2&&val<=8)return Uint8Array.of(77,77,0,42,0,0,0,8,0,1,1,18,0,3,0,0,0,1,0,val,0,0,0,0,0,0);
   return
  }
 }
 function jpeg(){
  check(u16(0)===0xffd8);
  let p=2,scan=false,rotated=false;
  const out=[b.subarray(0,2)];
  while(p<n){
   check(b[p++]===255);
   while(b[p]===255)p++;
   const code=b[p++],start=p-2;
   if(code===217){
    check(scan);keep(out,start,p);return join(out)
   }
   check(code>=192&&!(code>=208&&code<=216));
   const size=u16(p),data=p+2,end=p+size;
   check(size>=2&&end<=n);
   if(code===224&&size>=16&&text(data,5)==='JFIF\0'){
    // Keep pixel aspect ratio, discard the optional JFIF thumbnail.
    out.push(Uint8Array.of(255,224,0,16),b.subarray(data,data+12),Uint8Array.of(0,0))
   }else if(code===225&&!rotated&&text(data,6)==='Exif\0\0'){
    const tag=orientation(data,end);
    if(tag){out.push(Uint8Array.of(255,225,0,34),bytes('Exif\0\0'),tag);rotated=true}
   }else if(code===226&&text(data,4)==='MPF\0'){
    throw Error('This multi-picture JPEG may contain an HDR gain map. Choose a single-image export to keep its rendering intact.')
   }else if(code===226&&size>=16&&text(data,12)==='ICC_PROFILE\0'){
    keep(out,start,end)
   }else if(code===238&&size===14&&text(data,5)==='Adobe'){
    keep(out,start,end)
   }else if(code<224){
    keep(out,start,end)
   }
   p=end;
   if(code!==218)continue;
   scan=true;
   // Progressive files can carry more metadata between scans.
   for(;;){
    p=b.indexOf(255,p);check(p>=0);
    const marker=p++;
    while(b[p]===255)p++;
    if(b[p]===0||(b[p]>=208&&b[p]<=215)){p++;continue}
    keep(out,end,marker);p=marker;break
   }
  }
  check(false)
 }
 function png(){
  check(u32(0)===0x89504e47&&u32(4)===0x0d0a1a0a);
  const out=[b.subarray(0,8)];
  const allowed=new Set('IHDR PLTE IDAT IEND tRNS gAMA cHRM sRGB iCCP cICP mDCv cLLi sBIT bKGD acTL fcTL fdAT'.split(' '));
  let p=8,image=false,rotated=false;
  while(p<n){
   const size=u32(p),name=text(p+4,4),end=p+12+size;
   check(end<=n&&(p===8?name==='IHDR'&&size===13:name!=='IHDR'));
   if(name==='IDAT'&&size)image=true;
   if(allowed.has(name))keep(out,p,end);
   else if(name==='eXIf'&&!rotated){
    const tag=orientation(p+8,end-4);
    if(tag){
     let crc=-1;
     for(const x of join([bytes(name),tag])){
      crc^=x;
      for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
     }
     out.push(word(tag.length),bytes(name),tag,word(~crc));rotated=true
    }
   }else check(b[p+4]&32); // Unknown critical chunk cannot be dropped.
   if(name==='IEND'){check(image&&!size);return join(out)}
   p=end
  }
  check(false)
 }
 function gif(){
  check(['GIF87a','GIF89a'].includes(text(0,6)));
  const palette=flags=>(flags&128)?6<<(flags&7):0;
  let p=13+palette(b[10]),image=false;
  const out=[];
  keep(out,0,p);
  function blocks(){
   while(p<n){const len=b[p++];if(!len)return;p+=len}
   check(false)
  }
  while(p<n){
   const start=p,kind=b[p++];
   if(kind===59){check(image);keep(out,start,p);return join(out)}
   if(kind===44){
    p+=10+palette(b[p+8]);blocks();keep(out,start,p);image=true;continue
   }
   check(kind===33);
   const label=b[p++],id=b[p]===11?text(p+1,11):'';
   blocks();
   if(label===249){
    check(p-start===8&&b[start+2]===4);
    keep(out,start,p)
   }else if(label===255){
    if(['NETSCAPE2.0','ANIMEXTS1.0'].includes(id)&&p-start>=19&&b[start+14]===3&&b[start+15]===1){
     keep(out,start,start+18);out.push(Uint8Array.of(0))
    }else if(id==='ICCRGBG1012')keep(out,start,p)
   }
  }
  check(false)
 }
 function webp(){
  const limit=v.getUint32(4,true)+8;
  check(text(0,4)==='RIFF'&&text(8,4)==='WEBP'&&limit<=n);
  let header,tag;
  const chunk=(name,payload)=>[bytes(name),word(payload.length,true),payload,...(payload.length%2?[Uint8Array.of(0)]:[])];
  function chunks(p,limit,nested){
   const out=[];
   let image=false;
   while(p<limit){
    const name=text(p,4),size=v.getUint32(p+4,true),data=p+8,end=data+size;
    check(end+size%2<=limit&&out.length<100000);
    if(name==='VP8 '||name==='VP8L'||name==='ALPH'||(!nested&&['ICCP','ANIM'].includes(name))){
     if(name==='VP8 '||name==='VP8L')image=true;
     keep(out,p,end);
     if(size%2)out.push(Uint8Array.of(0))
    }else if(!nested&&name==='VP8X'){
     check(size===10&&!header);header=b.slice(data,end);out.push(...chunk(name,header))
    }else if(!nested&&name==='EXIF'&&!tag){
     tag=orientation(data,end)
    }else if(!nested&&name==='ANMF'){
     check(size>=16);
     out.push(...chunk(name,join([b.subarray(data,data+16),...chunks(data+16,end,true)])));image=true
    }
    p=end+size%2
   }
   check(image);return out
  }
  const out=chunks(12,limit,false);
  if(header)header[0]=(header[0]&0x32)|(tag?8:0);
  if(tag){check(header);out.push(...chunk('EXIF',tag))}
  const size=out.reduce((sum,a)=>sum+a.length,4);
  return join([bytes('RIFF'),word(size,true),bytes('WEBP'),...out])
 }
 try{
  switch(type){
   case 'image/png':return png();
   case 'image/jpeg':return jpeg();
   case 'image/gif':return gif();
   case 'image/webp':return webp();
   case 'image/avif':return cleanAvif(b,check);
   default:check(false)
  }
 }catch(e){
  if(e instanceof RangeError)check(false);
  throw e
 }
}
