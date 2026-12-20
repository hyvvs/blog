// An HTML upload is always a data asset, never a document served by the site.
// Use the same format check on import, upload, build and display.
function visualData(raw){
 const bad=()=>{throw Error('Choose a self-contained HTML document saved as UTF-8.')};
 let item;
 try{item=JSON.parse(raw)}catch{bad()}
 if(item?.format!=='after-hours/1'||typeof item.html!=='string'||typeof item.name!=='string'||
    !/^[^\\/\x00-\x1f]{1,120}$/.test(item.name)||Object.keys(item).length!==3)bad();
 const html=item.html;
 if(!/^\s*(?:<!doctype\s+html\s*>\s*)?(?:<!--[\s\S]*?-->\s*)*<html(?:\s|>)/i.test(html)||
   !/<\/html\s*>\s*$/i.test(html)||html.includes('\0'))bad();
 // Catch common export mistakes up front. The browser sandbox and CSP
 // enforce the restrictions independently of these authoring checks.
 if(/<(?:iframe|frame|object|embed|base|form)\b|<meta\b[^>]*http-equiv\s*=\s*['"]?refresh\b/i.test(html)||
   /<(?:script|img|audio|video|source|link|use)\b[^>]*?\s(?:src|href)\s*=\s*['"]?\s*(?!data:|#)[a-z0-9_./-]/i.test(html)||
   /@import\s+(?:url|\x22|')/i.test(html))
  throw Error('Use one offline HTML file with inline scripts, styles and data. Remove external files, forms, frames and redirects.');
 return item
}
function visualFile(buffer){
 if(buffer.byteLength>5000000)throw Error('Keep packaged HTML under 5 MB.');
 return visualData(new TextDecoder('utf-8',{fatal:true}).decode(buffer))
}
