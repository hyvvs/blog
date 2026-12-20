// Shared by the visual editor and both article renderers. Only the exact
// suffix on a standalone Markdown image can become a layout instruction.
const figureSizePattern=/^\{width=(100|[3-9]\d)%\}$/;
function figureParagraph(block){
 if(block.type!=='paragraph')return;
 const [image,suffix]=block.tokens;
 if(image?.type!=='image')return;
 if(block.tokens.length===1)return {image,width:null};
 if(block.tokens.length!==2||suffix.type!=='text')return;
 const match=figureSizePattern.exec(suffix.raw);
 if(match&&image.raw+suffix.raw===block.raw.trimEnd())return {image,width:Number(match[1])}
}

// Pair only two complete supported figures in a single paragraph. The marker
// is plain text in other Markdown readers and carries the left column share.
function assetKind(path){
 return /\.viz\.json$/i.test(path)?'html':/\.glb$/i.test(path)?'model':'video'
}
function figureSource(href){
  let kind,src='';
  if(href==='simulation:wave')kind='wave';
  else if(href==='simulation:knot')kind='knot';
  else if(href==='simulation:steering')kind='steering';
  else if(href.startsWith('simulation:')&&experimentOf(href.slice(11)))kind=experimentOf(href.slice(11));
  else if(/^media:images\/[\w.-]+\.(glb|mp4|webm|viz\.json)$/i.test(href)){
   kind=assetKind(href);src='/'+href.slice(6)
  }else if(/^images\/[\w.-]+\.(avif|gif|png|jpe?g|webp)$/i.test(href)){
   kind='image';src='/'+href
  }else if(/^https:\/\//.test(href)||/^\/samples\/[a-z0-9-]+\.jpg$/.test(href)){
   kind='image';src=href
  }else return;
  return {kind,src}
}
function figurePair(block){
 if(block.type!=='paragraph'||block.tokens.length<3||block.tokens.length>4)return;
 const [left,divider,right,end]=block.tokens;
 if(left.type!=='image'||right.type!=='image'||divider.type!=='text'||(end&&end.type!=='text'))return;
 const mark=/^(\{width=(100|[3-9]\d)%\})? \{split=([3-6]\d|70)\} $/.exec(divider.raw);
 const last=end&&figureSizePattern.exec(end.raw);
 if(!mark||(end&&!last)||!figureSource(left.href)||!figureSource(right.href))return;
 const raw=left.raw+divider.raw+right.raw+(end?.raw||'');
 if(raw.includes('\n')||raw!==block.raw.trimEnd())return;
 return {split:Number(mark[3]),cells:[
  {image:left,width:mark[2]?Number(mark[2]):null,raw:left.raw+(mark[1]||'')},
  {image:right,width:last?Number(last[1]):null,raw:right.raw+(end?.raw||'')}
 ]}
}
function pairStyle(split){
 return '--left:'+split+'fr;--right:'+(100-split)+'fr'
}
