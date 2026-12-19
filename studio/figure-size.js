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
