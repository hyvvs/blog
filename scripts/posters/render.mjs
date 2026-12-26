import path from 'node:path';
import {createHash} from 'node:crypto';
import {read} from '../bundle.mjs';

// Serve one published lead to a disposable, offline page. The reader keeps
// uploaded HTML inside its usual two opaque frames, even during capture.
async function capture(browser,output,base,post){
 const page=await browser.newPage({viewport:{width:704,height:400},reducedMotion:'reduce',serviceWorkers:'block'});
 const origin='https://archive.invalid',lead=post.lead;
 const timer=setTimeout(()=>page.close().catch(()=>{}),12000);
 try{
  page.setDefaultTimeout(6000);
  const files=new Map(['style.css','leads.js','model.js'].map(name=>[base+'assets/'+name,'assets/'+name]));
  if(lead?.src)files.set(lead.src,lead.src.slice(base.length));
  await page.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!==origin||req.frame()!==page.mainFrame())return route.abort();
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:
    '<!doctype html><link rel="stylesheet" href="'+base+'assets/style.css"><style>html{overflow:hidden;scrollbar-gutter:auto}:root[data-theme=light]{--paper:#fff}</style><body></body>'});
   const file=files.get(url.pathname);
   if(!file||!path.resolve(output,file).startsWith(output+path.sep))return route.abort();
   return route.fulfill({path:path.join(output,file)})
  });
  await page.goto(origin+'/');
  await page.addScriptTag({content:read('theme/waves.js')+'\n'+read('theme/archive.js')});
  if(lead)await page.addScriptTag({url:origin+base+'assets/leads.js'});
  await page.evaluate(({id,lead,base})=>{
   document.body.append(archiveArt({id,lead},base).layer)
  },{id:post.id,lead,base});
  const kind=await page.waitForFunction(()=>{
   const el=document.querySelector('.archiveArt');
   if(el.querySelector('.mediaError'))return 'error';
   if(el.querySelector('small'))return false;
   if(el.querySelector('iframe'))return 'html';
   const v=el.querySelector('video');
   if(v)return v.readyState>=2&&!v.seeking?'video':false;
   return el.querySelector('canvas')?'canvas':false
  }).then(handle=>handle.jsonValue());
  if(kind==='error')throw Error('media unavailable');
  // Give CSS, canvas and WebGL covers time to finish their initial layout.
  if(kind==='html')await page.waitForTimeout(600);
  async function snapshot(){
   for(let attempt=0;attempt<2;attempt++){
    const png=await page.screenshot({type:'png'});
    const result=await page.evaluate(async data=>{
     const img=new Image();img.src='data:image/png;base64,'+data;await img.decode();
     return archiveStill(img,lightArtwork())?.toDataURL('image/webp',.96).split(',')[1]
    },png.toString('base64'));
    if(result)return Buffer.from(result,'base64');
    await page.evaluate(()=>{const v=document.querySelector('video');if(v)v.currentTime=v.duration*.5});
    await page.waitForTimeout(700)
   }
   throw Error('blank frame')
  }
  const dark=await snapshot();
  if(kind==='video')return {dark};
  // Keep the exact same camera and playback position for both thumbnails.
  await page.evaluate(()=>{
   document.documentElement.dataset.theme='light';
   window.dispatchEvent(new Event('appearancechange'))
  });
  if(kind==='html'){
   const inner=page.frames().find(f=>f.parentFrame()?.parentFrame()===page.mainFrame());
   if(!inner)throw Error('Missing custom view');
   await inner.waitForFunction(()=>document.documentElement.dataset.ahTheme==='light')
  }
  return {dark,light:await snapshot()}
 }finally{clearTimeout(timer);await page.close()}
}

export async function buildPosters(data,output,emit){
 const rich=data.posts.filter(p=>p.lead||p.id==='wave');
 if(!rich.length)return;
 let browser;
 try{
  const {chromium}=await import('playwright-core');
  browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
  const cache=new Map();
  for(const post of rich){
   const key=JSON.stringify([post.lead?.kind,post.lead?.src]);
   if(!cache.has(key)){
    try{
     const {dark,light}=await capture(browser,output,data.base,post);
     const write=bytes=>{
      const file='assets/previews/'+createHash('sha256').update(bytes).digest('hex').slice(0,20)+'.webp';
      emit(file,bytes);return data.base+file
     };
     const pair={poster:write(dark)};
     if(light)pair.lightPoster=write(light);
     cache.set(key,pair)
    }catch(error){
     console.warn('Using browser preview for',post.slug,error.message.split('\n')[0]);continue
    }
   }
   Object.assign(post,cache.get(key))
  }
  console.log('Archive thumbnails:',rich.filter(p=>p.poster).length,'of',rich.length)
 }catch(error){
  console.warn('Using browser previews:',error.message.split('\n')[0])
 }finally{await browser?.close()}
}
