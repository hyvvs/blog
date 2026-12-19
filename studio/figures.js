// Use the reader's lexer so code, escaped syntax and ordinary prose remain
// editable text. Never turn arbitrary Markdown into HTML in the owner UI.
function writingFigures(body,lexer,blocks){
 if(!body.includes('!['))return [];
 const figures=[];
 let offset=0;
 for(const block of lexer(body,{gfm:true})){
  // Marked omits link definitions from its top-level token list.
  const from=body.indexOf(block.raw,offset);
  if(from<0){
   if(blocks)throw Error('Could not locate a Markdown block.');
   break
  }
  offset=from+block.raw.length;
  if(blocks&&block.type!=='space'&&block.raw.trim()){
   blocks.push({from,to:from+block.raw.replace(/\n+$/,'').length})
  }
  const figure=figureParagraph(block);
  if(!figure)continue;
  const {image:{href,text,raw:source},width}=figure;
  const raw=block.raw.trimEnd();
  if(source.includes('\n')||(!width&&raw!==source))continue;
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
  figures.push({from,to:from+raw.length,raw,source,width,kind,src,alt:text})
 }
 return figures
}

function figureMarkup(item,width,alt=item.alt){
 const source=alt===item.alt?item.source:changeDescription(item.source,alt);
 if(width===null)return source;
 if(!Number.isInteger(width)||width<30||width>100)throw Error('Use a whole percentage from 30 to 100.');
 return source+'{width='+width+'%}'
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

// Destinations are boundaries in the original document. Use source offsets,
// not filenames or rendered DOM order (uploads can repeat, widgets recycle).
function figureLocations(body,position,lexer){
 const blocks=[];
 const figures=writingFigures(body,lexer,blocks);
 const item=figures.find(f=>f.from===position);
 if(!item)return null;
 const index=blocks.findIndex(b=>b.from===position);
 return {body,blocks,figures,item,index}
}
function moveFigure(layout,slot,lexer){
 const {body,blocks,figures,item,index}=layout;
 if(!Number.isInteger(slot)||slot<0||slot>blocks.length||slot===index||slot===index+1)return null;
 const last=blocks.at(-1),at=blocks[slot]?.from??last.to;
 // Carry just one separator with the figure. Preserve extra spacing, link
 // definitions and the original text of every other block.
 let {from,to}=item;
 const after=body.slice(to,to+2).match(/^\n{1,2}/)?.[0].length||0;
 const before=body.slice(Math.max(0,from-2),from).match(/\n{1,2}$/)?.[0].length||0;
 if(index<blocks.length-1&&after)to+=after;
 else from-=before;
 const left=at===0||body.slice(0,at).endsWith('\n\n')?'':body[at-1]==='\n'?'\n':'\n\n';
 const tail=body.slice(at);
 const right=!tail.trim()||tail.startsWith('\n\n')?'':tail.startsWith('\n')?'\n':'\n\n';
 const insert=left+item.raw+right;
 const changes=[{from,to,insert:''},{from:at,to:at,insert}].sort((a,b)=>a.from-b.from);
 const [a,b]=changes;
 const next=body.slice(0,a.from)+a.insert+body.slice(a.to,b.from)+b.insert+body.slice(b.to);
 if(next===body)return null;
 const start=at+left.length-(at>to?to-from:0);
 // Reject ambiguous moves, e.g. after an unfinished code fence, rather
 // than silently hiding a figure or interpreting a code sample as one.
 const check=writingFigures(next,lexer);
 const expected=figures.filter(f=>f!==item).map(f=>f.raw);
 const moved=check.find(f=>f.from===start);
 const others=check.filter(f=>f!==moved);
 if(moved?.raw!==item.raw||check.length!==figures.length||others.some((f,i)=>f.raw!==expected[i])){
  throw Error('Choose a different position. Check for an unfinished Markdown block.')
 }
 return {changes,start}
}
