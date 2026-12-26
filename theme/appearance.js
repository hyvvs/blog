// Run before the stylesheet, including on deep links and the empty journal.
(()=>{
 const key='after-hours:theme',root=document.documentElement;
 const stored=()=>{try{return localStorage.getItem(key)}catch{return null}};
 let button;
 function apply(value){
  const light=value==='light';
  root.dataset.theme=light?'light':'dark';
  if(button){
   button.title=light?'Switch to dark mode':'Switch to light mode';
   button.setAttribute('aria-label',button.title);
   window.dispatchEvent(new Event('appearancechange'))
  }
 }
 apply(stored());
 document.addEventListener('DOMContentLoaded',()=>{
  button=document.getElementById('appearance');
  apply(root.dataset.theme);
  button.hidden=false;
  button.addEventListener('click',()=>{
   apply(root.dataset.theme==='dark'?'light':'dark');
   try{localStorage.setItem(key,root.dataset.theme)}catch{/* Keep this page usable in private browsing. */}
  })
 });
 window.addEventListener('storage',event=>{
  if(event.key===key||event.key===null)apply(stored())
 });
 window.addEventListener('pageshow',event=>{
  if(event.persisted)apply(stored()||root.dataset.theme)
 })
})();
