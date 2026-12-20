// Use the reader's lexer so code, escaped syntax and ordinary prose remain
// editable text. Never turn arbitrary Markdown into HTML in the owner UI.
function writingFigures(body,lexer,blocks){
 if(!blocks&&!body.includes('!['))return [];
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
  const raw=block.raw.trimEnd(),rowEnd=from+raw.length;
  const pair=figurePair(block);
  const single=!pair&&figureParagraph(block);
  if(!pair&&!single)continue;
  const cells=pair?.cells||[{...single,raw}];
  for(const [side,cell] of cells.entries()){
   const {image:{href,text,raw:source},width,raw}=cell;
   const media=figureSource(href);
   if(!media||source.includes('\n')||(!width&&raw!==source))continue;
   const start=side?rowEnd-raw.length:from;
   figures.push({from:start,to:start+raw.length,raw,source,width,...media,alt:text,
    rowStart:from,rowEnd,side,split:pair?.split})
  }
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
 const index=blocks.findIndex(b=>b.from===item.rowStart);
 const partner=item.split&&figures.find(f=>f.rowStart===item.rowStart&&f!==item);
 return {body,blocks,figures,item,index,partner}
}
function pairSeparator(split){
 if(!Number.isInteger(split)||split<30||split>70)throw Error('Use a whole percentage from 30 to 70.');
 return ' {split='+split+'} '
}
function moveFigure(plan,slot,lexer){
 const {body,blocks,figures,item,index,partner}=plan;
 const {rowStart:from,rowEnd:to}=item;
 // Verify the exact moved occurrence and every remaining figure after
 // reparsing. Refuse ambiguous destinations such as unfinished code fences.
 function finish(changes,start){
  changes.sort((a,b)=>a.from-b.from);
  const next=changes.reduceRight((s,c)=>s.slice(0,c.from)+c.insert+s.slice(c.to),body);
  if(next===body)return null;
  const check=writingFigures(next,lexer);
  const moved=check.find(f=>f.from===start);
  const expected=figures.filter(f=>f!==item);
  if(moved?.raw!==item.raw||check.length!==figures.length||
     check.filter(f=>f!==moved).some((f,i)=>f.raw!==expected[i].raw)){
   throw Error('Choose a different position. Check for an unfinished Markdown block.')
  }
  return {changes,start,end:moved.rowEnd}
 }
 if(partner&&(slot==='swap'||slot==='separate'||slot===index||slot===index+1)){
  const first=slot==='swap'?item.side===1:slot==='separate'?item.side===0:slot===index;
  const gap=slot==='swap'?pairSeparator(item.split):'\n\n';
  const insert=first?item.raw+gap+partner.raw:partner.raw+gap+item.raw;
  return finish([{from,to,insert}],first?from:from+partner.raw.length+gap.length)
 }
 const pair=typeof slot==='object'&&slot!==null;
 const target=pair&&figures.find(f=>f.from===slot.target);
 if(pair){
  if(!target||target===item||target.split||![0,1].includes(slot.side))return null
 }else if(!Number.isInteger(slot)||slot<0||slot>blocks.length||slot===index||slot===index+1)return null;
 const at=pair?target.from:(blocks[slot]?.from??blocks.at(-1).to);
 // Moving one cell out of a pair restores its neighbour in place. A
 // standalone figure takes one separator with it, leaving extra space intact.
 const remove={from,to,insert:partner?partner.raw:''};
 if(!partner){
  const after=body.slice(to,to+2).match(/^\n{1,2}/)?.[0].length||0;
  const before=body.slice(Math.max(0,from-2),from).match(/\n{1,2}$/)?.[0].length||0;
  if(index<blocks.length-1&&after)remove.to+=after;
  else remove.from-=before
 }
 let left='',right='';
 if(pair){
  if(slot.side)left=target.raw+pairSeparator(50);
  else right=pairSeparator(50)+target.raw
 }else{
  left=at===0||body.slice(0,at).endsWith('\n\n')?'':body[at-1]==='\n'?'\n':'\n\n';
  const tail=body.slice(at);
  right=!tail.trim()||tail.startsWith('\n\n')?'':tail.startsWith('\n')?'\n':'\n\n'
 }
 const add={from:at,to:pair?target.to:at,insert:left+item.raw+right};
 const start=at+left.length+(at>=remove.to?remove.insert.length-(remove.to-remove.from):0);
 return finish([remove,add],start)
}
