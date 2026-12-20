"""From a checkout with npm ci installed, run python dorm05_teaching.py OUTPUT.json.
This exports the game's teaching wing before running dorm05.py inside Blender.
"""
from pathlib import Path
import subprocess
import sys

JS = r"""
import fs from 'node:fs'
import {read} from './read.mjs'
import {Paint,Shape} from './models.mjs'
const campus=read(), paint=new Paint(campus.metadata.materials), parts=[]
function collect(name,geo){
    const {position:p,matId:m}=geo.attributes, ix=geo.index.array
    const verts=Array.from({length:p.count},(_,i)=>[p.getX(i),-p.getZ(i),p.getY(i)].map(v=>+v.toFixed(5)))
    const faces=[],colors=[]
    for(let i=0;i<ix.length;i+=3){
        faces.push([ix[i],ix[i+1],ix[i+2]])
        colors.push(campus.metadata.materials[m.getX(ix[i])][1])
    }
    parts.push({name,verts,colors,faces})
}
for(const c of campus.cells){
    if(c.mesh.name.startsWith('南教学楼 · '))collect(c.mesh.name,c.geo)
}
// Show door leaves swung open in the static file.
for(const d of campus.classDoors){
    const [x,y,z]=d.center, v=z+d.width/2
    const s=new Shape(paint)
    s.box('bc8955',[x-.64,y,v],1.26,2.33,.052)
    s.box('d9ded9',[x-.96,y+.44,v],.42,.442,.059)
    s.box('465453',[x-1.095,y-.166,v],.19,.031,.155)
    collect('南教学楼 · '+d.label+' 门',s.mesh())
}
if(parts.length!==13)throw Error('Expected corridor and four rooms with windows and doors')
fs.writeFileSync(process.argv[1],JSON.stringify(parts))
"""
if __name__=='__main__':
    target=Path(sys.argv[1]).resolve()
    subprocess.run(['node','--input-type=module','-e',JS,str(target)],
                   cwd=Path(__file__).resolve().parents[3],check=True)
