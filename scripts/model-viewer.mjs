// Optional rebuild only. See README. The deployed viewer is a single local classic script.
import {
 AnimationMixer,Box3,Group,LoadingManager,PerspectiveCamera,PMREMGenerator,Scene,Sphere,WebGLRenderer
} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

function release(root){
 const textures=new Set();
 root.traverse(node=>{
  node.geometry?.dispose();
  node.skeleton?.dispose();
  for(const mat of [].concat(node.material||[])){
   for(const map of Object.values(mat))if(map?.isTexture)textures.add(map);
   mat.dispose()
  }
 });
 for(const texture of textures){texture.image?.close?.();texture.dispose()}
}

async function parse(bytes){
 const manager=new LoadingManager();
 manager.setURLModifier(url=>{
  if(!url.startsWith('blob:'))throw Error('Embed the textures and buffers in your GLB.');
  return url
 });
 const gltf=await new GLTFLoader(manager).parseAsync(bytes,'');
 const bounds=new Box3().setFromObject(gltf.scene).getBoundingSphere(new Sphere());
 if(!Number.isFinite(bounds.radius)||bounds.radius<=0){release(gltf.scene);throw Error('Empty model')}
 return {...gltf,bounds}
}

export async function check(bytes){
 try{const model=await parse(bytes);release(model.scene)}
 catch{throw Error('Choose a self-contained GLB with visible geometry, embedded textures and no mesh compression.')}
}

export async function mount(canvas,src,signal){
 const res=await fetch(src,{signal});
 if(!res.ok)throw Error('Could not load this model.');
 const {scene:object,animations,bounds}=await parse(await res.arrayBuffer());
 if(signal.aborted){release(object);return}
 let renderer,environment,mixer;
 const dispose=()=>{
  mixer?.stopAllAction();release(object);environment?.dispose();
  renderer?.dispose();renderer?.forceContextLoss()
 };
 try{
  renderer=new WebGLRenderer({canvas,antialias:true,alpha:true});
  const light=new RoomEnvironment(),generator=new PMREMGenerator(renderer);
  try{environment=generator.fromScene(light,.04)}finally{light.dispose();generator.dispose()}
  const scene=new Scene(),camera=new PerspectiveCamera(35,1,.01,100);
  scene.environment=environment.texture;
  const pivot=new Group(),offset=new Group();
  offset.position.copy(bounds.center).multiplyScalar(-1);
  offset.add(object);pivot.add(offset);pivot.scale.setScalar(1/bounds.radius);
  scene.add(pivot);
  if(animations.length){
   mixer=new AnimationMixer(object);mixer.clipAction(animations[0]).play()
  }
  let w=0,h=0;
  signal.addEventListener('abort',dispose,{once:true});
  return (yaw,pitch,zoom,seconds)=>{
   if(signal.aborted)return;
   const width=canvas.clientWidth||720,height=canvas.clientHeight||410;
   if(w!==width||h!==height){
    w=width;h=height;
    const density=Math.min(devicePixelRatio||1,2,2048/Math.max(w,h));
    renderer.setSize(Math.round(w*density),Math.round(h*density),false);
    camera.aspect=w/h;
    camera.updateProjectionMatrix()
   }
   const fov=Math.atan(Math.tan(Math.PI*camera.fov/360)*Math.min(1,camera.aspect));
   camera.position.z=1.12/Math.sin(fov)/zoom;
   pivot.rotation.set(pitch,yaw,0,'XYZ');
   mixer?.update(seconds);
   renderer.render(scene,camera)
  }
 }catch(e){dispose();throw e}
}
