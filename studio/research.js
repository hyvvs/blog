// Insert the marker and definition in the same editor transaction.
$('reference').onclick=()=>{
 const {end}=selection(),at=writer?writer.afterFigure(end):end;
 const body=post.body;
 modal('Note / Cite','<label><span class="cap">Type</span><select id="noteType"><option value="^">Footnote</option><option value="@">Citation</option></select></label>'+
  '<label><span class="cap">Key</span><input id="noteKey" maxlength="64" placeholder="e.g. turing-1950"></label>'+
  '<label><span class="cap">Note or reference</span><textarea rows="3" id="noteValue" placeholder="Author, title, year and page, or a short note"></textarea></label>'+
  '<label><span class="cap">Source link · optional</span><input type="url" id="noteUrl" placeholder="https://…"></label>'+
  '<p class="hint">Use an existing key to cite the same source again. The definition lives at the end of your Markdown.</p><p id="noteIssue" role="alert"></p>',[
  ['Insert',()=>{
   const key=$('noteKey').value.trim(),kind=$('noteType').value;
   const value=$('noteValue').value.trim().replace(/\s+/g,' '),url=$('noteUrl').value.trim();
   const warn=message=>{$('noteIssue').textContent=message;return false};
   if(!/^[\w.-]+$/.test(key))return warn('Use letters, numbers, periods, underscores and hyphens for the key.');
   const tag='['+kind+key+']';
   const existing=body.split('\n').some(line=>line.trimStart().startsWith(tag+':'));
   if(existing&&(value||url))return warn('This key already has a definition. Clear the note and URL to reuse it.');
   if(!existing&&!value)return warn('Add a note or reference.');
   if(url&&(!/^https:\/\/[^\s]+$/i.test(url)||!URL.canParse(url)))return warn('Use a full HTTPS source link.');
   const definition=existing?'':'\n\n'+tag+': '+value+(url?' [Source]('+url.replaceAll('(','%28').replaceAll(')','%29')+')':'');
   if(writer)writer.reference(at,tag,definition);
   else{
    replaceBody(at,body.length,tag+body.slice(at)+definition);
    $('bodyField').setSelectionRange(at+tag.length,at+tag.length)
   }
  }]
 ]);
 let n=1;while(body.includes('[^'+n+']'))n++;
 $('noteKey').value=n;$('noteKey').select()
};
