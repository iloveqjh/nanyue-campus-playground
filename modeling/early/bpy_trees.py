"""Rebuild the original campus tree proxies in place using the source planting coordinates."""
from math import sin, cos, pi, sqrt, hypot
from random import Random

import bpy
from mathutils import Vector

CROWNS = ('658767', '829e68', '547960')
PALM, FRONDS, TRUNKS = '98846c', '618457', '756858'
PHI = (1 + sqrt(5)) / 2
UNIT = [(x/sqrt(1+PHI**2), y/sqrt(1+PHI**2), z/sqrt(1+PHI**2))
        for x,y,z in [(-1,PHI,0),(1,PHI,0),(-1,-PHI,0),(1,-PHI,0),
                      (0,-1,PHI),(0,1,PHI),(0,-1,-PHI),(0,1,-PHI),
                      (PHI,0,-1),(PHI,0,1),(-PHI,0,-1),(-PHI,0,1)]]
ICO = [(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),
       (1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),
       (3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),
       (4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]

def material(name, dark, light, scale):
    """Shared, world-space colour variation, with no external textures."""
    m = bpy.data.materials.new('绿植 · '+name)
    if m.node_tree is None:
        m.use_nodes = True
    m.diffuse_color = (*[(a+b)*.5 for a,b in zip(dark,light)],1.)
    graph = m.node_tree
    bsdf = next(n for n in graph.nodes if n.type=='BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value=.81
    bsdf.inputs['Specular IOR Level'].default_value=.22
    geom = graph.nodes.new('ShaderNodeNewGeometry')
    tex = graph.nodes.new('ShaderNodeTexNoise')
    ramp = graph.nodes.new('ShaderNodeValToRGB')
    geom.location=(-880,0)
    tex.location=(-660,0)
    ramp.location=(-405,0)
    tex.inputs['Scale'].default_value = scale
    tex.inputs['Detail'].default_value = 2.2
    for stop,t,c in zip(ramp.color_ramp.elements,(.34,.68),(dark,light)):
        stop.position=t
        stop.color=(*c,1)
    graph.links.new(geom.outputs['Position'],tex.inputs['Vector'])
    graph.links.new(tex.outputs['Fac'],ramp.inputs['Fac'])
    graph.links.new(ramp.outputs[0],bsdf.inputs['Base Color'])
    return m

class Batch:
    """Preserve the original six parent transforms and collection visibility."""
    def __init__(self, mats):
        self.mats=mats
        self.verts=[]
        self.faces=[]
        self.colors=[]

    def add(self, vertices, faces, slot):
        off=len(self.verts)
        self.verts.extend(vertices)
        self.faces.extend(tuple(off+i for i in f) for f in faces)
        self.colors.extend([slot]*len(faces))

    def replace(self, obj, name, smooth):
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(self.verts,[],self.faces)
        for m in self.mats:
            mesh.materials.append(m)
        mesh.polygons.foreach_set('material_index',self.colors)
        if smooth:
            mesh.polygons.foreach_set('use_smooth',[True]*len(self.faces))
        mesh.update()
        prev=obj.data
        obj.name=name
        obj.data=mesh
        if prev.users==0:
            bpy.data.meshes.remove(prev)
        return sum(len(f)-2 for f in self.faces)

    def stem(self, p, q, radius, end, sides, slot):
        p,q=Vector(p),Vector(q)
        axis=(q-p).normalized()
        u=axis.orthogonal().normalized()
        v=axis.cross(u)
        spokes=[u*cos(i*2*pi/sides)+v*sin(i*2*pi/sides) for i in range(sides)]
        ring=[p+radius*d for d in spokes]+[q+end*d for d in spokes]
        self.add(ring,[(i,(i+1)%sides,(i+1)%sides+sides,i+sides) for i in range(sides)],slot)

    def cluster(self,rng,x,y,z,r,h,slot,leaf_count=0):
        theta=rng.random()*2*pi
        c,s=cos(theta),sin(theta)
        verts=[]
        for a,b,d in UNIT:
            k=rng.uniform(.84,1.19)
            verts.append((x+k*r*(a*c-b*s),y+k*r*(a*s+b*c),z+k*d*h))
        self.add(verts,ICO,slot)
        # Bent, tapering sprays break up the silhouette of the nearer tree crowns.
        for j in range(leaf_count):
            a=theta+j*2.39996
            c,s=cos(a),sin(a)
            t=rng.uniform(-.65,.85)
            root=Vector((x+c*r*.45,y+s*r*.45,z+t*h*.52))
            tip=Vector((x+c*r*1.16,y+s*r*1.16,z+(t+.08)*h*1.25))
            width=Vector((-s*r*.155,c*r*.155,0))
            knee=root.lerp(tip,.55)+Vector((0,0,.11*h))
            self.add([root,knee-width,tip,knee+width],[(0,1,2),(0,2,3)],slot)

def decode(geo,count):
    """The Three.js exporter bakes one proxy into each successive block of vertices."""
    verts=geo.vertices
    if len(verts)%count:
        raise ValueError('植被导出格式已改变，请核对 landscape.js')
    for i in range(0,len(verts),count):
        coords=[verts[j].co for j in range(i,i+count)]
        low,high=[tuple(f(v) for v in zip(*coords)) for f in (min,max)]
        yield tuple((a+b)*.5 for a,b in zip(low,high)),tuple((b-a)*.5 for a,b in zip(low,high))

def street_tree(wood, leaves, rng, center, base, r, slot, nearby):
    x,y,z=center
    bark=rng.randrange(2)
    phase=rng.random()*pi
    knee=(x+r*.05*cos(phase),y+r*.05*sin(phase),base+1.43)
    wood.stem((x,y,base-.07),knee,.13,.09,7,bark)
    wood.stem(knee,(x,y,z+.22*r),.095,.048,6,bark)
    leaves.cluster(rng,x,y,z+.43*r,.64*r,.83*r,slot,12)
    for j in range(5):
        a=phase+2*pi*j/5
        c,s=cos(a),sin(a)
        b=r*rng.uniform(.41,.65)
        tip=(x+c*b,y+s*b,z+r*rng.uniform(-.15,.28))
        wood.stem(knee,tip,.062,.022,4,bark)
        shade=(slot+j%2)%4
        leaves.cluster(rng,*tip,.54*r,.64*r,shade,9 if nearby else 4)
        upper=(x+c*b*.77-s*.22*r,y+s*b*.77+c*.22*r,tip[2]+r*.37)
        leaves.cluster(rng,*upper,.42*r,.55*r,slot,8 if nearby else 3)

def palm(wood, blades, rng, center, height):
    x,y,z=center
    root=z-height/2
    top=z+height/2
    wood.stem((x,y,root-.1),(x,y,top-.51),.148,.097,9,0)
    wood.stem((x,y,top-.52),(x,y,top),.102,.145,9,1)
    for i in range(7):
        level=top-.04-i*.061
        wood.stem((x,y,level-.065),(x,y,level),.112,.171,8,i%2)
    angle=rng.uniform(0,pi)
    for j in range(13):
        # A spiral of older pendant fronds, medium blades and young upright spears.
        a=angle+j*2.39996
        c,s=cos(a),sin(a)
        u=Vector((c,s,0))
        side=Vector((-s,c,0))
        age=j/12
        span=(.8+age*1.42)*rng.uniform(.88,1.08)
        drop=1.7-2.64*age+rng.uniform(-.12,.12)
        shade=2 if j<4 else j%2
        def at(t):
            return Vector((x,y,top-.19*age+drop*t+3.07*t*(1-t)))+u*(span*t)
        for i in range(6):
            t=i/6
            w=side*(.049-.033*t)
            blades.add([at(t)-w,at(t+1/6)-w,at(t+1/6)+w,at(t)+w],[(0,1,2,3)],shade)
        for k in range(14):
            t=.135+.058*k
            breadth=(.185+.225*sin(t*pi))*rng.uniform(.8,1.13)
            for way in [-1,1]:
                o=at(t)
                knee=at(t+.045)+way*breadth*side*.68
                tip=at(t+.1)+way*breadth*side
                knee.z-=.046
                tip.z-=rng.uniform(.14,.31)
                wing=u*(.04+.023*sin(t*pi))
                blades.add([o-wing,o+wing,knee+wing,knee-wing,tip],
                           [(0,1,2,3),(3,2,4)],shade)

def enhance_trees(scene):
    sources={}
    for obj in scene.objects:
        if obj.type=='MESH' and any('示意植被' in c.name for c in obj.users_collection):
            if obj.data.materials:
                sources[obj.data.materials[0].name.removeprefix('NY_')]=obj
    if not all(k in sources for k in (*CROWNS,PALM,FRONDS,TRUNKS)):
        raise ValueError('缺少 0.3 的原始树木图层，植被升级只需运行一次')
    rng=Random(68176818)
    matrix=sources[PALM].matrix_world.inverted()
    camera_xy=[(matrix@o.matrix_world.translation).xy for o in scene.objects
               if o.type=='CAMERA' and o.data.type=='PERSP']
    foliage=[material(name,a,b,3.8) for name,a,b in [
        ('苍绿',(.021,.058,.024),(.139,.276,.088)),
        ('冬青',(.023,.073,.045),(.108,.231,.096)),
        ('春梢',(.036,.095,.031),(.23,.34,.084)),
        ('榄绿',(.04,.081,.032),(.196,.34,.116))]]
    bark=[material('树干',(.058,.043,.033),(.233,.189,.131),6.1),
          material('嫩枝',(.089,.063,.04),(.239,.181,.11),7.3)]
    trunks=Batch(bark)
    palm_stems=Batch(bark)
    blades=Batch(foliage)
    for center,span in decode(sources[PALM].data,52):
        palm(palm_stems,blades,rng,center,span[2]*2)
    stem_bases={(round(x,3),round(y,3)):z-d[2] for (x,y,z),d in decode(sources[TRUNKS].data,40)}
    triangles=0
    street_count=0
    for slot,key in enumerate(CROWNS):
        batch=Batch(foliage)
        for center,d in decode(sources[key].data,60):
            x,y,z=center
            r=d[0]/.85065081
            if z<1:
                batch.cluster(rng,x,y,z,r*.81,d[2],slot,12)
                for j in range(5):
                    angle=j*2*pi/5
                    batch.cluster(rng,x+.58*r*cos(angle),y+.58*r*sin(angle),z,.53*r,d[2]*.79,(slot+j%2)%4,6)
            elif d[2]/d[0]<1.23:
                base=stem_bases.get((round(x,3),round(y,3)),z-1.58-r*.82)
                distance=min((hypot(v.x-x,v.y-y) for v in camera_xy),default=1000)
                # Keep the nearby canopy clear at the activity centre sight line.
                spread=r*(.67 if distance<7 else 1)
                street_tree(trunks,batch,rng,center,base,spread,slot,distance<60)
                street_count+=1
            else:
                batch.cluster(rng,x,y,z-.26*r,.85*r,1.39*r,slot)
                angle=rng.uniform(-pi,pi)
                batch.cluster(rng,x+.44*r*cos(angle),y+.44*r*sin(angle),z+.33*r,.72*r,.99*r,(slot+rng.randrange(2))%4)
        triangles+=batch.replace(sources[key],'树冠和灌木 · '+str(slot+1),True)
    if street_count!=len(stem_bases):
        raise ValueError('行道树与树干数量不符')
    triangles+=trunks.replace(sources[TRUNKS],'行道树 · 分枝',True)
    triangles+=palm_stems.replace(sources[PALM],'棕榈 · 树干',True)
    triangles+=blades.replace(sources[FRONDS],'棕榈 · 羽叶',False)
    print('TREES',street_count,'street trees, triangles',triangles)

