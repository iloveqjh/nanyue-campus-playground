import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {strip} from './geo.js'

// Image 2 of the 1.81 km walk was registered against A1, the entrance axis,
// the activity centre, the truss bridge and A5. Pixel coordinates are inferred.
// Parallel passes are separated for legibility. Do not measure the model with this line.
const outbound=[
  // IMG_6817 00:00–02:28. A1 and the canteen to the axis.
  [969.7,538.6],[968.5,535],[955.5,525.6],[945.2,537.2],[937.8,547.5],[919.3,569.1],[904.1,587.2],
  // Activity centre, looking towards the gate at 05:44. Turn back before the arch.
  [899.8,592.9],[898.8,625],[898.3,651],[899,669],[898.4,675],[888,677],
  [886,679.5],[886,683.6],[888.8,684],[900.3,677.6],[950,677.6],[967,677.6],
  [970,678.5],[969,680.5],[956,680.5],[908,680.5],[878,680.5],[862,679],[847,679],
  // Administration at 11:12, then the truss bridge and east bank.
  [832,679],[831,676],[842,664],[846.4,659],[852,654],[857.45,647.8],[857.7,642],
  [858.25,637],[858.4,634],[875,634],[874.5,619],[877.8,607],[881.1,596.8],
  // IMG_6818 00:00–01:48. Cross the creek beside the teaching complex.
  [884.9,590],[885.8,586],[875.3,586],[872.6,586],[872.6,582],[876.7,578.5],
  [877.3,576.5],[878.4,566],[879,558],[880.5,552],[883.6,546]
]
// B, C and D entrances, then a turn at the arcade. Its interior is not surveyed.
// Store the common path once and mark both directions on it.
const lake=[
  outbound.at(-1),[875,545],[867,543.5],[858,541],[850,536.5],
  [841,530],[833,521.4],[829.7,517.4],[825,511.7],[820,504],[818,501.3]
]
const home=[
  lake[0],[889,547.5],[894,551.2],[892,561],[890,575],[889.5,583.5],[900,584.5],
  [916.8,565.4],[933.8,541],[946.5,525.8],[951.6,520.3],[972,533.75],
  [986,544.25],[992,543.5],[1007,525.5]
]
export const walkRoute=[...outbound,...lake.slice(1),...lake.slice(1,-1).reverse(),...home]

// This visual offset clears the decks and the stepped overlook. It is not ground elevation.
function lift(x,z){
  if(x>=856&&x<=875.5&&Math.abs(z-634)<2.4)return 1.05
  if(Math.hypot(x-889,z-544)<7)return 1.02
  if((x>846&&x<864&&Math.abs(z-679)<3)||(x>871&&x<886&&Math.abs(z-586)<3))return .69
  return .49
}

// Round only the corners. Limit the tangent length so tight turns stay inside the path.
function rounded(points){
  const out=[points[0]]
  for(let i=1;i<points.length-1;i++){
    const p=points[i]
    const near=q=>{
      const t=Math.min(.31,2/Math.hypot(q[0]-p[0],q[1]-p[1]))
      return p.map((v,j)=>v+(q[j]-v)*t)
    }
    const a=near(points[i-1]),b=near(points[i+1])
    for(let j=0;j<=5;j++){
      const t=j/5
      out.push(p.map((v,k)=>(1-t)**2*a[k]+2*t*(1-t)*v+t*t*b[k]))
    }
  }
  return [...out,points.at(-1)]
}

function stripe(points,width){
  const geo=strip(points,width,()=>0,null)
  const pos=geo.attributes.position
  for(let i=0;i<points.length;i++){
    const h=lift(...points[i])
    pos.setY(2*i,h)
    pos.setY(2*i+1,h)
  }
  return geo
}

// Place arrows on chosen straight spans and keep the turnarounds unobstructed.
function chevron(points,index,fraction,size){
  const [x,z]=points[index], [a,b]=points[index+1],u=a-x,v=b-z
  const px=x+Math.abs(fraction)*u,pz=z+Math.abs(fraction)*v
  const rot=-Math.atan2(v,u)+(fraction<0?Math.PI:0)
  const vertices=[-1,1, -.1,1, 1,0, -.1,-1, -1,-1, -.12,0]
  const shape=new T.Shape()
  for(let i=0;i<vertices.length;i+=2){
    const X=vertices[i]*size,Y=vertices[i+1]*size
    if(i===0)shape.moveTo(X,Y)
    else shape.lineTo(X,Y)
  }
  return new T.ShapeGeometry(shape).rotateX(-Math.PI/2).rotateY(rot).translate(px,lift(px,pz)+.025,pz)
}
function disk([x,z],r){
  return new T.CircleGeometry(r,36).rotateX(-Math.PI/2).translate(x,lift(x,z)+.06,z)
}

export function makeRoute(){
  const group=new T.Group()
  group.name='A1 至 A5 · 实拍路线示意'
  group.position.set(-875,0,-570)
  const ink=0x073f41,paper=0xfffef2
  // Depth-test against the campus, not against other markings. No x-ray walls or coplanar flicker.
  function layer(name,color,geometries){
    const material=new T.MeshBasicMaterial({color,toneMapped:false,fog:false,side:T.DoubleSide,
      transparent:true,depthWrite:false})
    const mesh=new T.Mesh(mergeGeometries(geometries),material)
    mesh.renderOrder=30+group.children.length
    mesh.name=name
    group.add(mesh)
  }
  const tracks=[outbound,lake,home].map(rounded)
  layer('轮廓',ink,tracks.map(p=>stripe(p,1.86)))
  layer('步行路线',0x1de2bb,tracks.map(p=>stripe(p,1.18)))
  const arrows=[
    [outbound,4,.31],[outbound,7,.54],[outbound,8,.69],
    [outbound,16,.43],[outbound,16,.92],[outbound,21,.53],[outbound,22,.58],
    [outbound,27,.56],[outbound,34,.5],[outbound,37,.58],[outbound,46,.61],
    [lake,2,.53],[lake,4,-.43],[lake,5,.74],[lake,8,-.39],
    [home,3,.51],[home,6,.55],[home,8,.5],[home,10,.58],[home,13,.52]
  ]
  layer('方向轮廓',ink,arrows.map(([p,i,t])=>chevron(p,i,t,1.55)))
  layer('方向',paper,arrows.map(([p,i,t])=>chevron(p,i,t,.99)))
  const ends=[outbound[0],home.at(-1)]
  layer('起终点轮廓',ink,ends.map(p=>disk(p,2.75)))
  layer('起终点边框',paper,ends.map(p=>disk(p,2.35)))
  layer('A1 · 起点',0x12c26d,[disk(ends[0],1.7)])
  layer('A5 · 终点',0xf54d46,[disk(ends[1],1.7)])
  return group
}
