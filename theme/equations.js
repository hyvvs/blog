// An explicit, bounded arithmetic grammar. Formulas have no access to JS.
function compileCurve(input){
 const bad=()=>{throw Error('Use x, a, pi, numbers and + − * / ^. Try sin(a*x).')};
 if(typeof input!=='string'||!input||input.length>120)bad();
 const text=input.trim().toLowerCase().replace(/−/g,'-');
 const tokens=text.match(/(?:\d+\.?\d*|\.\d+)|[a-z]+|[^\s]/g)||[];
 let i=0;
 const take=t=>tokens[i]===t&&++i;
 const names=['sin','cos','tan','sqrt','abs','log','exp','atan','floor','ceil'];
 function value(){
  if(take('-')){const f=value();return (x,a)=>-f(x,a)}
  if(take('+'))return value();
  const t=tokens[i++];let f;
  if(t==='x')f=x=>x;
  else if(t==='a')f=(x,a)=>a;
  else if(t==='pi')f=()=>Math.PI;
  else if(t==='e')f=()=>Math.E;
  else if(Number.isFinite(Number(t)))f=()=>Number(t);
  else{
   if(t!=='('&&(!names.includes(t)||!take('(')))bad();
   const g=sum();if(!take(')'))bad();
   f=t==='('?g:(x,a)=>Math[t](g(x,a))
  }
  if(take('^')){const power=value();return (x,a)=>f(x,a)**power(x,a)}
  return f
 }
 function product(){
  let f=value();
  while(tokens[i]==='*'||tokens[i]==='/'){
   const op=tokens[i++],left=f,right=value();
   f=op==='*'?(x,a)=>left(x,a)*right(x,a):(x,a)=>left(x,a)/right(x,a)
  }
  return f
 }
 function sum(){
  let f=product();
  while(tokens[i]==='+'||tokens[i]==='-'){
   const op=tokens[i++],left=f,right=product();
   f=op==='+'?(x,a)=>left(x,a)+right(x,a):(x,a)=>left(x,a)-right(x,a)
  }
  return f
 }
 const result=sum();if(i!==tokens.length)bad();
 return result
}
function curveKey(formula){
 compileCurve(formula);
 return 'graph:'+encodeURIComponent(formula.trim()).replaceAll('(','%28').replaceAll(')','%29')
}
function experimentOf(key){
 if(key==='lorenz'||key==='pendulum')return key;
 if(typeof key==='string'&&key.startsWith('graph:')&&key.length<=366){
  try{return curveKey(decodeURIComponent(key.slice(6)))}catch{}
 }
 return ''
}
function experimentName(key){
 return key==='lorenz'?'Lorenz attractor':key==='pendulum'?'Pendulum':key?.startsWith('graph:')?'y = '+decodeURIComponent(key.slice(6)):''
}
