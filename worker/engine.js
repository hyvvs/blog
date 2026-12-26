// Markdown is shared by the disk editor, the hosted workspace and the static build.
const groups = ['Projects','Writing','Studies','Lab'];
const safeSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const escapeText = value => String(value??'').replace(/[<>&"']/g, c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const serialize = value=>JSON.stringify(value).replaceAll('<','\\u003c').replaceAll('>','\\u003e');
const todayUTC = ()=>new Date().toISOString().slice(0,10);
function parsePost(raw, filename){
 const lines=raw.replace(/\r\n/g,'\n').split('\n'),m={};
 if(lines.shift()!=='---')throw Error('Missing opening --- in '+filename);
 while(lines.length&&lines[0]!=='---'){
   const l=lines.shift(),i=l.indexOf(':');if(!l.trim()||l.startsWith('#'))continue;
   if(i<1)throw Error('Expected field: value in '+filename);
   let v=l.slice(i+1).trim();if(/^"/.test(v))v=JSON.parse(v);
   m[l.slice(0,i).trim()]=v;
 }
 if(lines.shift()!=='---')throw Error('Unclosed header in '+filename);
 const slug=m.slug||filename.replace(/\.md$/,'');
 const g=groups.findIndex(k=>k.toLowerCase()===String(m.collection||'Writing').toLowerCase());
 if(!safeSlug.test(slug)||g<0||!/^\d{4}-\d\d-\d\d$/.test(m.date)||!Number.isFinite(Date.parse(m.date)))throw Error('Check slug, collection or date in '+filename);
 return {key:slug,slug,g,name:m.title||'',date:m.date,series:m.series||'',part:m.part||'',experiment:experimentOf(m.interactive),dek:m.summary||'',note:m.note||'',draft:m.draft==='true',image:m.image||'',asset:m.lead||'',knot:m.interactive==='knot',steering:m.interactive==='steering',alt:m.alt||'',credit:m.credit||'',source:m.source||'',wave:m.interactive==='wave',repo:m.repo||'',demo:m.demo||'',body:lines.join('\n').trim(),attachments:{}};
}
function writePost(p){
 const fields={title:p.name,date:p.date,collection:groups[p.g],slug:p.slug,series:p.series?.trim(),part:p.part?String(p.part):'',draft:!!p.draft,summary:p.dek,image:p.image,lead:p.asset,alt:p.alt,credit:p.credit,source:p.source,note:p.note,interactive:p.wave?'wave':p.knot?'knot':p.steering?'steering':p.experiment||'',repo:p.repo,demo:p.demo};
 return '---\n'+Object.entries(fields).filter(([,v])=>v!==undefined&&v!=='').map(([key,v])=>key+': '+JSON.stringify(v)).join('\n')+'\n---\n\n'+p.body.trim()+'\n';
}
const imagePath = /^images\/[a-zA-Z0-9_.-]+\.(?:avif|gif|png|jpe?g|webp)$/i;
function pictureURL(path,base){
 if(imagePath.test(path))return base+path; if(/^\/samples\/[a-z0-9-]+\.jpg$/.test(path))return path;
 if(/^https:\/\//.test(path))return path;
 return '';
}
function safeLink(s){return /^(https?:\/\/|mailto:|#|\/(?!\/)|\.\.?\/)/i.test(s)}
function profilePhoto(value){
 if(value==null||value==='')return '';
 if(typeof value!=='string'||!imagePath.test(value))throw Error('Choose an uploaded profile photo.');
 return value;
}
// The avatar is the small square used for stamps. A framed portrait also
// keeps its full image and normalized crop centre for later adjustments.
function profileFrame(value,avatar){
 if(value==null)return;
 const {original,x,y,zoom}=value;
 if(!avatar||!profilePhoto(original)||![x,y,zoom].every(Number.isFinite)||
    x<0||x>1||y<0||y>1||zoom<1||zoom>5)throw Error('Invalid profile photo framing.');
 return {original,x,y,zoom}
}
function profileLinks(list){
 if(list==null)return [];
 if(!Array.isArray(list)||list.length>6)throw Error('Use up to six profile links.');
 return [...new Set(list.map(s=>{
   let u;
   try{u=new URL(s)}catch{}
   if(!u||u.protocol!=='https:'||u.username||u.password||u.href.length>1000)throw Error('Use a full HTTPS URL for each profile link.');
   return u.href
 }))];
}
function renderMarkdown(raw,base,images,figures=[]){
 const r=new parser.Renderer();
 r.html=({text})=>escapeText(text);
 r.link=function({href,tokens}){
  const inner=this.parser.parseInline(tokens);
  return safeLink(href)?'<a href="'+escapeText(href)+'">'+inner+'</a>':inner;
 };
 // A rich figure occupies its own paragraph. Keep examples, code,
 // ordinary images and arbitrary filenames out of the media manifest.
 const paragraph=r.paragraph;
 function renderFigure(figure){
   const {image,width}=figure;
   const {href,text}=image;
   const size=width?' style="width:'+width+'%"':'';
   const path=href.startsWith('media:')?href.slice(6):'';
   const kind=href==='simulation:wave'?'wave':href==='simulation:knot'?'knot':href==='simulation:steering'?'steering':
     leadPath.test(path)?assetKind(path):href.startsWith('simulation:')?experimentOf(href.slice(11)):'';
   if(kind){
    if(path)images?.add(path);
    const alt=text||experimentName(kind)||({wave:'Standing waves',knot:'Torus knot',steering:'Neuron steering',video:'Animation',model:'3D model',html:'Custom interactive'})[kind];
    const index=figures.push({kind,src:path?base+path:'',alt})-1;
    return '<figure class="inlineMedia'+(width?' sizedFigure':'')+'" data-figure="'+index+'"><div class="inlineStage"'+size+'></div><figcaption>'+escapeText(alt)+'</figcaption></figure>\n'
   }
   if(width&&pictureURL(href,base))return '<p class="sizedImage"'+size+'>'+r.image(image)+'</p>\n'
 }
 r.paragraph=function(token){
  const pair=figurePair(token);
  if(pair){
   const cells=pair.cells.map(cell=>'<div class="pairCell">'+(renderFigure(cell)??r.image(cell.image))+'</div>');
   return '<div class="figurePair"><div class="pairGrid" style="'+pairStyle(pair.split)+'">'+cells.join('')+'</div></div>\n'
  }
  const figure=figureParagraph(token);
  return (figure&&renderFigure(figure))??paragraph.call(this,token)
 };
 r.image=({href,text})=>{
  if(images&&imagePath.test(href))images.add(href);
  const src=pictureURL(href,base);
  return src?'<img loading="lazy" src="'+escapeText(src)+'" alt="'+escapeText(text)+'">':escapeText(text);
 };
 return researchMarkdown(raw,r);
}
// Collect the selected lead and only images that Markdown would actually display.
// This includes reference definitions and titles, but excludes code samples.
function postImages(post){
 const images=new Set();
 if(imagePath.test(post.image))images.add(post.image);
 if(leadPath.test(post.asset))images.add(post.asset);
 renderMarkdown(post.body,'/',images);
 return images;
}
function publicImages(library){
 const images=new Set(),today=todayUTC();
 if(library.avatar)images.add(profilePhoto(library.avatar));
 if(library.portrait)images.add(profileFrame(library.portrait,library.avatar).original);
 for(const post of library.entries){
  if(post.draft||post.date>today)continue;
  for(const name of postImages(post))images.add(name);
 }
 return images;
}
function transform(data,base,opts={}){
 const pics={},posts=[],seen=new Set();
 const ready=data.entries.filter(p=>opts.preview||(!p.draft&&p.date<=todayUTC()));
 const example=!ready.length&&!!opts.examples;
 const items=example?opts.examples:ready;
 for(const p of items){
   if(!safeSlug.test(p.slug)||seen.has(p.slug))throw Error('Duplicate or invalid post link: '+p.slug);
   seen.add(p.slug);
   validateLead(p);
   const img=pictureURL(p.image,base);
   const kind=p.experiment||(p.steering?'steering':p.knot?'knot':p.asset?assetKind(p.asset):'');
   const lead=kind?{kind,src:p.asset?base+p.asset:'',alt:p.alt||p.name,credit:p.credit||'',source:/^https:\/\//.test(p.source)?p.source:''}:undefined;
   const id=lead?'lead-'+p.slug:img?'pic-'+p.slug:p.wave?'wave':'none';
   if(img)pics[id]=[img,p.credit||p.alt||'Lead image',/^https:\/\//.test(p.source)?p.source:null,p.alt||p.name];
   const raw=p.body.trim(),parts=raw.split(/\n\s*\n/),first=parts[0]||'';
   const lift=!p.dek&&first&&first.length<235&&!/^[#>*|+~\x60-]|[\[\]*_<>\x60$]/.test(first);
   const dek=p.dek||(lift?first:'');
   const excerpt=dek||raw.replace(/[#*_\[\]~>|\x60]/g,'').slice(0,180)||p.name;
   const figures=[],html=renderMarkdown(lift?parts.slice(1).join('\n\n'):raw,base,null,figures);
   posts.push({name:p.name,slug:p.slug,label:groups[p.g],g:p.g,date:p.date,series:p.series?.trim()||'',part:Number(p.part)||0,html,dek,excerpt,note:p.note,id,lead,figures,repo:/^https:\/\//.test(p.repo)?p.repo:'',demo:/^https:\/\//.test(p.demo)?p.demo:'',minutes:Math.max(1,Math.ceil(raw.split(/\s+/).length/220))});
 }
 posts.sort((a,b)=>b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug));
 const portrait=profileFrame(data.portrait,data.avatar);
 return {originalPhoto:portrait?base+portrait.original:'',avatar:data.avatar?base+profilePhoto(data.avatar):'',links:profileLinks(data.links),author:data.author||'hyvvs',bio:data.bio||(example?'I build small instruments and draw what I can’t see. These are my projects, reading notes and unfinished experiments.':''),posts,pics,example,editor:!!opts.editor,base};
}
function rss(d,root){
 const e=escapeText;
 return '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>'+e(d.author)+' / After Hours</title><link>'+e(root)+'</link><description>'+e(d.bio||'Projects, writing, studies and experiments')+'</description>'+d.posts.map(p=>{
 const url=e(root+'posts/'+p.slug+'/');
 return '<item><title>'+e(p.name)+'</title><link>'+url+'</link><guid>'+url+'</guid><category>'+p.label+'</category><description>'+e(p.excerpt)+'</description><pubDate>'+new Date(p.date+'T12:00Z').toUTCString()+'</pubDate></item>'
 }).join('')+'</channel></rss>';
}
function page(d,route,root){
 const e=escapeText,tag=d.posts.find(p=>route==='posts/'+p.slug+'/');
 const title=(tag?.name||'After Hours')+' / '+d.author;
 const pic=tag&&d.pics[tag.id];
 const assets=d.preview?'/assets/':'assets/';
 const head='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="'+e(d.base)+'"><title>'+e(title)+'</title><meta name="description" content="'+e(tag?.excerpt||d.bio||title)+'"><link rel="canonical" href="'+e(root+route)+'"><meta property="og:title" content="'+e(title)+'"><link rel="alternate" type="application/rss+xml" href="feed.xml">'+appearanceBoot+'<link rel="stylesheet" href="'+assets+'style.css?v='+readerVersion+'"><link rel="icon" href="'+assets+'mark.svg?v='+readerVersion+'">';
 if(!d.posts.length)return head+'<main><header><img class="star" src="assets/mark.svg" alt="" width="24" height="24"><div class="inline">'+(d.avatar?'<a class="stamp" href="'+e(d.originalPhoto||d.avatar)+'" aria-label="View full profile photo"><img src="'+e(d.avatar)+'" alt=""></a>':'')+'<b>'+e(d.author)+'</b>'+appearanceButton+'</div></header><h1 id="headline">After Hours</h1><p>'+e(d.bio||'Projects, writing, studies and experiments.')+'</p>'+(d.editor?'<a href="studio/">Open Studio</a>':'')+'</main></html>';
 const fallback=tag?'<h1>'+e(tag.name)+'</h1><p>'+e(tag.dek)+'</p>'+(pic?'<img style="max-width:100%" src="'+e(pic[0])+'" alt="'+e(pic[3])+'">':'')+tag.html:d.posts.map(p=>'<p><a href="posts/'+p.slug+'/">'+e(p.name)+'</a></p>').join('');
 const math=d.posts.some(p=>p.html.includes('$$')||p.html.includes('\\('))?'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.css"><script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/katex.min.js"></script><script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.22/dist/contrib/auto-render.min.js"></script>':'';
 if(d.preview)return previewDocument(d,root,math);
 return head+math+'<noscript><style>#root,#frame{display:none}</style><main><p><a href="./">Index</a></p>'+fallback+'</main></noscript>'+shell+'<script type="application/json" id="payload">'+serialize(d)+'</script>'+(d.posts.some(p=>p.lead||p.figures.length)?'<script defer src="'+assets+'leads.js?v='+readerVersion+'"></script>':'')+'<script defer src="'+assets+'app.js?v='+readerVersion+'"></script></html>';
}
