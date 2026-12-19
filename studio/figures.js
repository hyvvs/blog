// Use the reader's lexer so code, escaped syntax and ordinary prose remain
// editable text. Never turn arbitrary Markdown into HTML in the owner UI.
function writingFigures(body,lexer){
 if(!body.includes('!['))return [];
 const figures=[];
 let offset=0;
 for(const block of lexer(body,{gfm:true})){
  // Marked omits link definitions from its top-level token list.
  const from=body.indexOf(block.raw,offset);
  if(from<0)break;
  offset=from+block.raw.length;
  if(block.type!=='paragraph'||block.tokens.length!==1)continue;
  const token=block.tokens[0];
  if(token.type!=='image'||token.raw.includes('\n')||block.raw.trimEnd()!==token.raw)continue;
  const {href,raw,text}=token;
  let kind,src='';
  if(href==='simulation:wave')kind='wave';
  else if(href==='simulation:knot')kind='knot';
  else if(/^media:images\/[\w.-]+\.(glb|mp4|webm)$/i.test(href)){
   kind=/\.glb$/i.test(href)?'model':'video';src='/'+href.slice(6)
  }else if(/^images\/[\w.-]+\.(avif|gif|png|jpe?g|webp)$/i.test(href)){
   kind='image';src='/'+href
  }else if(/^https:\/\//.test(href)||/^\/samples\/[a-z0-9-]+\.jpg$/.test(href)){
   kind='image';src=href
  }else continue;
  figures.push({from,to:from+raw.length,raw,kind,src,alt:text})
 }
 return figures
}

// Keep destinations, optional titles and reference IDs intact when changing
// just the description. Expand a shortcut reference before renaming it.
function changeDescription(raw,description){
 let depth=1,i=2;
 for(;i<raw.length;i++){
  if(raw[i]==='\\'){i++;continue}
  if(raw[i]==='[')depth++;
  if(raw[i]===']'&&!--depth)break
 }
 let target=raw.slice(i+1);
 if(!target||target==='[]')target=raw.slice(1,i+1);
 return '!['+description.replace(/[\r\n]/g,' ').replace(/[\\[\]]/g,'\\$&')+']'+target
}
