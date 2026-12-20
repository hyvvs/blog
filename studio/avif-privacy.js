// AVIF keeps item locations separate from item types. Rebuild the indexes
// without descriptive items. Keep absolute offsets stable with empty 'free'
// boxes, and copy only referenced image extents into media payloads.
function cleanAvif(b,check){
 const v=new DataView(b.buffer),output=b.slice(),dest=new DataView(output.buffer);
 const u16=p=>v.getUint16(p),u32=p=>v.getUint32(p);
 const name=p=>String.fromCharCode(...b.subarray(p,p+4));
 const uint=(p,width)=>{
  if(width===0)return 0;
  if(width===1)return b[p];
  if(width===2)return u16(p);
  if(width===8){check(u32(p)===0);return u32(p+4)}
  check(width===4);return u32(p)
 };
 function boxes(start,end){
  const list=[];
  for(let p=start;p<end;){
   const length=u32(p),type=name(p+4);
   const next=length===0?end:p+(length===1?uint(p+8,8):length);
   const data=p+(length===1?16:8);
   check(data<=next&&next<=end&&list.length<50000);
   list.push({start:p,data,end:next,type});p=next
  }
  return list
 }
 const children=(box,skip=0)=>boxes(box.data+skip,box.end);
 const find=(list,type)=>list.find(item=>item.type===type);
 function free(start,end){
  check(end-start>=8);
  dest.setUint32(start,end-start);dest.setUint32(start+4,0x66726565);
  output.fill(0,start+8,end)
 }
 function trim(box,end){
  if(end===box.end)return;
  check(box.data===box.start+8);
  dest.setUint32(box.start,end-box.start);free(end,box.end)
 }
 function handler(box){
  check(box.end>=box.data+24);
  output.fill(0,box.data+24,box.end)
 }
 const top=boxes(0,b.length),ftyp=top[0],media=top.filter(o=>o.type==='mdat');
 check(ftyp.type==='ftyp'&&ftyp.end-ftyp.data>=8&&media.length>0&&media.length<=100);
 let avif=false;
 for(let p=ftyp.data;p+4<=ftyp.end;p+=4)if(['avif','avis'].includes(name(p)))avif=true;
 check(avif);
 for(const box of media)output.fill(0,box.data,box.end);
 let copied=0;
 function extent(start,size,idat){
  const end=start+size;
  copied+=size;check(copied<=b.length*4);
  check(size>0&&(idat?start>=idat.data&&end<=idat.end:media.some(box=>start>=box.data&&end<=box.end)));
  output.set(b.subarray(start,end),start)
 }
 // Technical properties include rotation/mirroring, ICC colour, HDR and
 // auxiliary alpha planes. Do not retain free-form labels or UUID blocks.
 const properties=new Set('av1C ispe pixi colr auxC irot imir clap pasp clli mdcv a1lx a1op lsel ccst amve auxi fiel'.split(' '));
 function property(box){
  if(!properties.has(box.type))free(box.start,box.end)
 }
 function items(meta){
  const list=children(meta,4),info=find(list,'iinf'),loc=find(list,'iloc'),idat=find(list,'idat');
  check(info&&loc);
  const ids=new Set();
  const wide=b[info.data]!==0;
  let at=info.data+4+(wide?4:2);
  for(const entry of boxes(at,info.end)){
   const p=entry.data,version=b[p],width=version===2?2:4;
   check(entry.type==='infe'&&(version===2||version===3)&&p+10+width<entry.end);
   const id=uint(p+4,width),format=name(p+6+width);
   if(!['av01','grid','iovl','iden','tmap','sato'].includes(format))continue;
   ids.add(id);
   output.set(b.subarray(entry.start,entry.end),at);
   output.fill(0,at+p+10+width-entry.start,at+entry.end-entry.start);
   at+=entry.end-entry.start
  }
  check(ids.size>0);
  if(wide)dest.setUint32(info.data+4,ids.size);else dest.setUint16(info.data+4,ids.size);
  trim(info,at);
  if(idat)output.fill(0,idat.data,idat.end);
  const version=b[loc.data],width=version===2?4:2;
  check(version<=2);
  const offset=b[loc.data+4]>>4,length=b[loc.data+4]&15,base=b[loc.data+5]>>4,index=version?b[loc.data+5]&15:0;
  const count=uint(loc.data+6,width);
  let p=loc.data+6+width,retained=0;at=p;
  for(let i=0;i<count;i++){
   const start=p,id=uint(p,width);p+=width;
   const method=version?u16(p)&15:0;if(version)p+=2;
   check(method<=1&&u16(p)===0&&(!method||idat));p+=2;
   const origin=uint(p,base)+(method?idat.data:0);p+=base;
   const pieces=u16(p);p+=2;
   for(let j=0;j<pieces;j++){
    p+=index;
    const pos=origin+uint(p,offset);p+=offset;
    const size=uint(p,length);p+=length;
    if(ids.has(id))extent(pos,size,method?idat:null)
   }
   check(p<=loc.end);
   if(ids.has(id)){
    output.set(b.subarray(start,p),at);at+=p-start;retained++
   }
  }
  check(retained>0&&p===loc.end);
  if(width===4)dest.setUint32(loc.data+6,retained);else dest.setUint16(loc.data+6,retained);
  trim(loc,at);
  for(const box of list){
   if([info,loc,idat].includes(box)||box.type==='pitm')continue;
   if(box.type==='hdlr')handler(box);
   else if(box.type==='iprp'){
    for(const child of children(box)){
     if(child.type==='ipco')children(child).forEach(property);
     else if(child.type!=='ipma')free(child.start,child.end)
    }
   }else if(box.type==='iref'){
    const width=b[box.data]===0?2:4;
    at=box.data+4;
    for(const ref of boxes(at,box.end)){
     if(!ids.has(uint(ref.data,width))||ref.type==='cdsc')continue;
     output.set(b.subarray(ref.start,ref.end),at);at+=ref.end-ref.start
    }
    trim(box,at)
   }else free(box.start,box.end)
  }
 }
 // Animated AVIF has a second set of byte ranges in its movie sample tables.
 function samples(table){
  const list=children(table),stsz=find(list,'stsz'),stsc=find(list,'stsc');
  const offsets=find(list,'stco')||find(list,'co64'),desc=find(list,'stsd');
  check(stsz&&stsc&&offsets&&desc);
  for(const codec of children(desc,8)){
   check(codec.type==='av01'&&codec.data+78<=codec.end);
   output.fill(0,codec.data+42,codec.data+74); // compressor name
   children(codec,78).forEach(property)
  }
  const size=u32(stsz.data+4),total=u32(stsz.data+8),chunks=u32(offsets.data+4);
  const stride=offsets.type==='stco'?4:8,groups=u32(stsc.data+4);
  check(total&&chunks&&groups&&stsc.data+8+12*groups<=stsc.end&&offsets.data+8+chunks*stride<=offsets.end);
  check(size||stsz.data+12+total*4<=stsz.end);
  let group=0,sample=0;
  for(let i=0;i<chunks;i++){
   if(group+1<groups&&u32(stsc.data+8+12*(group+1))===i+1)group++;
   const count=u32(stsc.data+12+12*group);
   check(count>0&&sample+count<=total);
   let bytes=size*count;
   if(!size)for(let j=0;j<count;j++)bytes+=u32(stsz.data+12+4*(sample+j));
   extent(uint(offsets.data+8+i*stride,stride),bytes);sample+=count
  }
  check(sample===total);
  for(const box of list)if(!['stsd','stsc','stsz','stco','co64','stts','ctts','stss','sdtp','sbgp','sgpd'].includes(box.type))free(box.start,box.end)
 }
 function movie(box,depth=0){
  check(depth<6);
  for(const child of children(box)){
   const {type,data,start,end}=child;
   if(['trak','mdia','minf'].includes(type))movie(child,depth+1);
   else if(['mvhd','tkhd','mdhd'].includes(type))output.fill(0,data+4,data+(b[data]?20:12));
   else if(type==='hdlr')handler(child);
   else if(type==='stbl')samples(child);
   else if(!['vmhd','smhd','dinf','edts','tref','nmhd'].includes(type))free(start,end)
  }
 }
 check(top.filter(x=>x.type==='meta').length===1);
 for(const box of top){
  if(box===ftyp||box.type==='mdat')continue;
  if(box.type==='meta')items(box);
  else if(box.type==='moov')movie(box);
  else free(box.start,box.end)
 }
 return output
}
