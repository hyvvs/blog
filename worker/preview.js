// An opaque srcdoc cannot rely on the editor's Access cookies. Keep the
// sandbox, embed trusted reader code, and receive per-draft blobs by port.
function previewDocument(data,root,math){
 const asset=name=>resources['assets/'+name].text;
 const css=asset('style.css').replace(/url\('(\w+\.ttf)'\)/g,(_,name)=>'url(data:font/ttf;base64,'+asset(name)+')');
 // The Studio toolbar owns the switch even at phone width.
 const body=shell.replace(appearanceButton,'').replace('src="assets/mark.svg"',()=> 'src="data:image/svg+xml,'+encodeURIComponent(asset('mark.svg'))+'"')
  .replace('src="assets/seal.webp"',()=> 'src="data:image/webp;base64,'+asset('seal.webp')+'"');
 const p=data.posts[0],rich=[p.lead,...p.figures].filter(Boolean);
 const script=code=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>';
 const vendor=rich.some(item=>item.kind==='model')?script(asset('model.js')):'';
 const reader=(rich.length?asset('leads.js')+'\n':'')+asset('app.js');
 const boot=previewBridge+'\npreviewReader('+serialize(new URL(root).origin)+',function(){\n'+reader+'\n})';
 return '<!doctype html><html lang="en" data-theme="dark"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>Draft preview</title><style>'+css+'#previewWait{position:fixed;inset:0;display:grid;place-items:center;background:var(--paper,#000);z-index:10}</style>'+math+'<small id="previewWait" role="status">Preparing preview…</small>'+body+
  '<script type="application/json" id="payload">'+serialize(data)+'</script>'+vendor+script(boot)+'</html>'
}
