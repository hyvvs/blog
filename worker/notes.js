// Use Marked's block and inline passes so a reference in a fence, escape,
// link destination or code span stays literal. Notes never inject raw HTML.
function researchMarkdown(raw,renderer){
 if(!/\[[@^]/.test(raw))return parser.parse(raw,{gfm:true,renderer});
 const definitions=new Map(),notes=[],sources=[];
 const markdown=new parser.Marked({extensions:[{
  name:'endDefinition',level:'block',
  start(src){return src.search(/\n {0,3}\[[@^][\w.-]+\]:[ \t]+/)},
  tokenizer(src){
   const match=/^ {0,3}\[([@^][\w.-]+)\]:[ \t]+([^\n]+)(?:\n|$)/.exec(src);
   if(!match)return;
   const [,key,value]=match;
   if(definitions.has(key))return {type:'endDefinition',raw:match[0],duplicate:true};
   definitions.set(key,{value,refs:[]});
   return {type:'endDefinition',raw:match[0]}
  },
  renderer(token){return token.duplicate?'<p>'+escapeText(token.raw)+'</p>':''}
 },{
  name:'referenceMark',level:'inline',
  start(src){return src.search(/\[[@^][\w.-]+\]/)},
  tokenizer(src){
   if(this.lexer.state.inLink)return;
   const m=/^\[([@^][\w.-]+)\](?!\(|\[(?![@^]))/.exec(src);
   if(m)return {type:'referenceMark',raw:m[0],key:m[1]}
  },
  renderer({key,raw}){
   const item=definitions.get(key);
   if(!item)return escapeText(raw);
   const cite=key[0]==='@',group=cite?sources:notes;
   if(!item.id){
    item.number=group.push(item);
    item.id=(cite?'ref-':'note-')+item.number
   }
   const id=item.id+'-'+(item.refs.length+1);
   item.refs.push(id);
   const text=cite?'['+item.number+']':'<sup>'+item.number+'</sup>';
   return '<a class="noteLink" id="'+id+'" href="#'+item.id+'" aria-label="'+(cite?'Reference ':'Note ')+item.number+'">'+text+'</a>'
  }
 }]});
 const html=markdown.parse(raw,{renderer,gfm:true});
 const section=(items,title)=>{
  if(!items.length)return '';
  const rows=items.map(({id,value,refs})=>{
   const body=parser.parseInline(value,{renderer,gfm:true});
   const back=refs.map((ref,i)=>'<a class="returnMark" href="#'+ref+'" aria-label="Return to mention '+(i+1)+'">↩'+(refs.length>1?i+1:'')+'</a>').join(' ');
   return '<li id="'+id+'">'+body+' '+back+'</li>'
  });
  return '<section class="endNotes"><h2>'+title+'</h2><ol>'+rows.join('')+'</ol></section>'
 };
 return html+section(notes,'Notes')+section(sources,'References')
}
