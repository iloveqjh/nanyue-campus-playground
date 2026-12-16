import * as T from 'three'
import outlines from './signs.json' with {type:'json'}
import {put} from './parts.js'
// Outlines for the observed sign text, sampled from Noto Sans SC at weight 650.
const chars=new Map()
function glyph(ch){
  if(!outlines[ch])throw new Error('Missing sign outline '+ch)
  if(!chars.has(ch)){
    const path=new T.ShapePath()
    for(const stroke of outlines[ch]){
      path.moveTo(...stroke[0])
      for(const p of stroke.slice(1))path.lineTo(...p)
    }
    const geo=new T.ExtrudeGeometry(path.toShapes(false),{depth:1,bevelEnabled:false})
    geo.computeBoundingBox()
    const size=geo.boundingBox.getSize(new T.Vector3())
    geo.center();geo.scale(1/size.x,1/size.y,1)
    chars.set(ch,geo)
  }
  return chars.get(ch)
}
export function sign(g,text,x,z,y,width,height,r,color){
  const dx=width/text.length
  Array.from(text).forEach((ch,i)=>{
    if(ch===' ')return
    const k=dx*(i-(text.length-1)/2)
    const m=put(g,glyph(ch),color)
    m.position.set(x+k*Math.cos(r)+.019*Math.sin(r),y,z-k*Math.sin(r)+.019*Math.cos(r))
    m.scale.set(Math.min(dx*.9,height*1.03)*(/[0-9A-Z]/.test(ch)?.74:1),height,.032)
    m.rotation.y=r
  })
}
