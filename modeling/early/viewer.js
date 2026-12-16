import {illumination} from './night.js'
import {makeRoute} from './walk-route.js'
import stops from './stops.json' with {type:'json'}
import {daylight} from './daylight.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {make} from './scene.js'
import {metresPerPixel} from './plan.js'
const {root,extra,trees,labels}=make()
const scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,1,4000)
const eye=new T.PerspectiveCamera(39,1,.32,2100)
const setSky=daylight(scene)
let cam=ortho
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
document.body.append(renderer.domElement)
renderer.setClearColor(0xe8eeec)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const sun=new T.DirectionalLight(0xfff5e6,2.15)
sun.position.set(-330,520,320)
sun.castShadow=true;sun.shadow.mapSize.set(4096,4096)
Object.assign(sun.shadow.camera,{left:-490,right:490,top:530,bottom:-530,near:5,far:1500})
sun.shadow.bias=-.000059;sun.shadow.normalBias=.105
const hemi=new T.HemisphereLight(0xe6f2ff,0xffe8d7,1.66),route=makeRoute()
route.visible=false
scene.add(root,sun,sun.target,hemi,route)
extra.visible=false
const $=s=>document.querySelector(s)
const ctrl=new OrbitControls(cam,renderer.domElement)
ctrl.minDistance=3;ctrl.maxDistance=740;ctrl.maxPolarAngle=Math.PI*.486;ctrl.minZoom=.38;ctrl.maxZoom=17;ctrl.screenSpacePanning=false
const views=[
 ['一期',-6,6,510,392,.12,54],
 ['俯视',-6,6,480,418,0,89.99],
 ['总图',-177,-125,965,855,0,89.99],
 ['教学区',-10,-66,203,170,.46,42],
 ['A 区',133,-44,185,169,-.48,44],
 ['B 区',-114,-46,178,174,.6,48],
 ['正门',11,152,32,18,.16,5,3.85],
 ['湖畔',16,-73,83,38,.26,6.2,5.0,46],
 ['主轴',9,69,190,110,.13,23,3.5],
 ['南教',-38,-37,68,36,2.37,4.5,6.15,70]]
const pins=labels.map(b=>{
 const el=document.createElement('span');el.textContent=/^[ABCJ]\d/.test(b.id)?b.id:b.name
 $('#pins').append(el)
 return {...b,el}
}).sort((a,b)=>a.name.includes('宿舍')-b.name.includes('宿舍'))
const presets=views.length
for(const [name,time] of stops){
  views.push([name])
  $('#walk').add(new Option(time+'　'+name,views.length-1))
}
$('#walk').onchange=()=>fit(Number($('#walk').value))
let view=17,enabled=true,mode=0
function render(){
 cam.updateMatrixWorld();setSky(cam,view,mode);renderer.render(scene,cam);renderer.shadowMap.autoUpdate=false
 const used=[]
 for(const b of pins){
  b.el.hidden=true
  if(!enabled||route.visible&&!(b.id==='A1'||b.id==='A5'||b.id==='S'||b.id==='ACT'||b.id==='ADM')||b.extra&&!extra.visible)continue
  const v=new T.Vector3(b.x-875,b.h,b.z-570).project(cam)
  if(v.z>1||v.z< -1||cam===eye&&view!==8)continue
  const x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2-8
  const size=b.el.textContent.length*6+10
  if(x<size||x>innerWidth-size||y<37||y>innerHeight-75||x>innerWidth-154&&y<266||x<280&&y<151)continue
  if(used.some(([a,c,w])=>Math.abs(a-x)<w+size&&Math.abs(c-y)<30))continue
  used.push([x,y,size]);b.el.hidden=false;b.el.style.left=x+'px';b.el.style.top=y+'px'
 }
}
function fit(i){
 view=i
 const stop=stops[i-presets],aspect=innerWidth/innerHeight
 const [name,x,z,w,h,az,e]=stop?[stop[0],stop[3][0]-875,stop[3][2]-570,49,27,0,0]:views[i],a=e*Math.PI/180
 $('#walk').value=stop?i:''
 if(i!==1&&route.visible){route.visible=false;$('#route').classList.remove('on');$('#route').setAttribute('aria-pressed',false)}
 const size=Math.max(h,w/aspect)*(innerWidth<600?1.15:1.02)
 const focus=stop?stop[3][1]:views[i][7]??0
 cam=focus?eye:ortho
 ctrl.object=cam
 ctrl.target.set(x,focus,z)
 if(focus){
  eye.aspect=aspect;eye.fov=stop?Math.min(91,T.MathUtils.radToDeg(2*Math.atan(Math.tan(stop[4]*Math.PI/360)/aspect))):views[i][8]??39
  scene.background=new T.Color(0xc7dfef);scene.fog=new T.FogExp2(0xd2e3ea,.00237)
 }else{
  Object.assign(cam,{left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,zoom:1})
  scene.background=scene.fog=null
 }
 cam.updateProjectionMatrix()
 cam.position.setFromSphericalCoords(focus?Math.min(size,w*.89)/(2*Math.tan(eye.fov*Math.PI/360)):1300,Math.PI/2-a,az).add(ctrl.target)
 if(stop)cam.position.set(stop[2][0]-875,stop[2][1],stop[2][2]-570)
 const radius=Math.min(780,Math.max(78,size*Math.max(1,aspect)*.86))
 sun.target.position.copy(ctrl.target)
 sun.position.set(-330,520,320).add(ctrl.target)
 Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=radius*.00053
 renderer.shadowMap.needsUpdate=true
 ctrl.update();render()
 $('#names').disabled=cam===eye&&view!==8
 document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('on',i===j))
 $('#info').style.display='none'
}
views.slice(0,presets).forEach(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>fit(i);$('nav').append(b)})
function resize(){renderer.setSize(innerWidth,innerHeight);fit(view)}
window.addEventListener('resize',resize)
function toggle(id,fn){
 const b=$(id);b.setAttribute('aria-pressed',b.classList.contains('on'))
 b.onclick=()=>{const val=b.classList.toggle('on');b.setAttribute('aria-pressed',val);renderer.shadowMap.needsUpdate=true;fn(val);render()}
}
toggle('#phase',v=>{extra.visible=v;$('#info').style.display='none';if(v&&view!==2)fit(2)})
const originalColors=new Map(),facades=new Map()
root.children.filter(o=>o.name==='一期建筑').forEach(g=>g.traverse(o=>{
 if(!o.isMesh)return
 if(!facades.has(o.material))facades.set(o.material,o.material.clone())
 const copy=facades.get(o.material)
 originalColors.set(copy,copy.color.clone());o.material=copy
}))
const light=illumination(root,sun,hemi)
function setLighting(){
 mode=Number($('#light').value)
 light(mode,$('#clay').classList.contains('on'))
 document.body.classList.toggle('night',!!mode)
 renderer.setClearColor(mode?0x101d34:0xe8eeec)
}
$('#light').onchange=()=>{setLighting();render()}
toggle('#route',v=>{route.visible=v;if(v){fit(1);$('#info').style.display='block';$('#info').innerHTML='<b>A1 → A5</b><br>运动记录 1.81 公里<br>按截图推定，位置有偏差'}else $('#info').style.display='none'})
toggle('#clay',v=>{
 setLighting()
 for(const [material,col] of originalColors)material.color.copy(v?new T.Color(0xf5f4ee):col)
})
toggle('#veg',v=>trees.visible=v);toggle('#names',v=>enabled=v)
ctrl.addEventListener('change',render)
let start
renderer.domElement.onpointerdown=e=>start=[e.clientX,e.clientY]
renderer.domElement.onpointerup=e=>{
 if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5||e.button!==0)return
 const ray=new T.Raycaster();ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam)
 const hit=ray.intersectObjects(root.children.filter(c=>c.visible),true).find(h=>h.object.parent.userData.id)
 const b=labels.find(o=>o.id===hit?.object.parent.userData.id)
 const info=$('#info');info.style.display=b?'block':'none'
 if(b){info.innerHTML='<b>'+b.name+'</b><button aria-label="关闭">×</button><br>暂按 '+b.floors+' 层建模 · '+(b.extra?'参考层':['S','A1','A5','AX','ACT','ADM'].includes(b.id)?'夜拍校正 · 尺寸估计':'待实景核对');info.querySelector('button').onclick=()=>info.style.display='none'}
}
$('#light').value='1';setLighting();resize()
window.exportCampus=async()=>{
 const obj=root.clone(true);obj.scale.setScalar(metresPerPixel);obj.position.multiplyScalar(metresPerPixel)
 obj.children.find(o=>o.name.startsWith('参考层')).visible=false
 // Bake instancing for editors lacking EXT_mesh_gpu_instancing.
 const grove=obj.children.find(o=>o.name==='示意植被')
 for(const m of [...grove.children]){
   if(!m.isInstancedMesh)continue
   const a=[],matrix=new T.Matrix4()
   for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);a.push(m.geometry.clone().applyMatrix4(matrix))}
   grove.remove(m);grove.add(new T.Mesh(mergeGeometries(a),m.material))
 }
 const data=await new GLTFExporter().parseAsync(obj,{binary:true,onlyVisible:true})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download='Nanyue.glb';a.click()
}
window.modelStats={buildings:labels.filter(b=>!b.extra).length,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}
