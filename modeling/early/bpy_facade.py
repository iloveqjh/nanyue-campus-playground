"""Additional native detail on the lakeside façades of the 0.3 campus.

Bays follow the glazing and slab datums in architecture.js, with a common
coordinate frame in map units. The photographed frames, end trims, joints
and railings are approximations, not measured fabrication details.
"""
import json
from math import cos, sin, pi, hypot
from pathlib import Path

import bpy
from mathutils import Vector


FRAME, SILVER, STONE, SHADOW = range(4)


def _world(p):
    return Vector((p[0]-875, 570-p[1], p[2])) * 1.65


def _material(label, rgb, metal, rough):
    m = bpy.data.materials.new('临湖细部 · '+label)
    m.diffuse_color = (*rgb, 1)
    if not m.node_tree:
        m.use_nodes = True
    bs = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value = m.diffuse_color
    bs.inputs['Metallic'].default_value = metal
    bs.inputs['Roughness'].default_value = rough
    return m


class _Members:
    # Merge the members into a single mesh in each host building's local space.
    def __init__(self, host, materials):
        self.host = host
        self.materials = materials
        self.transform = host.matrix_world.inverted()
        self.vertices, self.faces, self.slots = [], [], []

    def add(self, a, b, width, depth, slot=FRAME):
        start, end = _world(a), _world(b)
        tangent = (end-start).normalized()
        across = Vector((-tangent.y,tangent.x,0))
        if across.length_squared < .0001:
            across = Vector((1,0,0))
        across.normalize()
        up = tangent.cross(across) * (.825*depth)
        across *= .825*width
        off = len(self.vertices)
        for p in (start,end):
            for q in (p-across-up, p+across-up, p+across+up, p-across+up):
                self.vertices.append(self.transform @ q)
        for face in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            self.faces.append(tuple(off+i for i in face))
        self.slots.extend([slot]*6)

    def finish(self):
        name = self.host.name+' · 窗框与收口'
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(self.vertices,[],self.faces)
        for mat in self.materials:
            mesh.materials.append(mat)
        mesh.polygons.foreach_set('material_index',self.slots)
        mesh.update()
        detail = bpy.data.objects.new(name,mesh)
        self.host.users_collection[0].objects.link(detail)
        detail.parent = self.host
        return len(self.faces)*2


def _radii(poly, radius):
    # Six linear facets per rounded corner, as on the original shell.
    result = []
    for i,(x,z) in enumerate(poly):
        def trim(pt):
            dx,dz=pt[0]-x,pt[1]-z
            s=min(.37,radius/hypot(dx,dz))
            return dx*s,dz*s
        a,b=trim(poly[i-1])
        c,d=trim(poly[(i+1)%len(poly)])
        for j in range(7):
            t=j/6
            result.append((x+a*(1-t)**2+c*t*t,z+b*(1-t)**2+d*t*t))
    return result


def _wall(mesh,a,b,storeys,base=0,south=False,library=False):
    dx,dz=b[0]-a[0],b[1]-a[1]
    length=hypot(dx,dz)
    u,v=dx/length,dz/length
    def pt(x,d,y):
        return (a[0]+x*u+v*d,a[1]+x*v-u*d,y)
    def line(x0,x1,d,y,w,h,slot):
        mesh.add(pt(x0,d,y),pt(x1,d,y),w,h,slot)
    def post(x,d,y0,y1,w,h,slot):
        line(x-w/2,x+w/2,d,(y0+y1)/2,h,y1-y0,slot)
    count=max(1,int(length/(2.05 if south else 1.48)+.5))
    pitch=length/count
    top=base+.26+2.75*storeys
    # Shallow coping with metal shadow return. Leave all luminous strips exposed.
    line(-.034,length+.034,.005,top+.725,.352,.033,SILVER)
    line(-.024,length+.024,.152,top+.58,.032,.036,SHADOW)
    if length>4:
        for j in range(1,count):
            post(j*pitch,.157,top+.28,top+.643,.015,.019,SHADOW)
    for level in range(storeys):
        y=base+.26+level*2.75
        ground=not south and level==0
        if level:
            line(-.055,length+.055,.222,y-.07,.063,.051,SILVER)
            line(-.012,length+.012,.197,y+.176,.088,.025,SHADOW)
        if length<1.65:
            if library:
                # The original rounded glass is blank at the returns.
                post(.008,.098,y+.156,y+2.57,.031,.067,FRAME)
                line(-.035,length+.035,.111,y+2.06,.063,.037,FRAME)
            continue
        if not ground and not library and length<5:
            continue
        # Library's north elevation features a solid wall with narrow slit windows.
        if library and not ground and length>5 and (a[1]+b[1])/2<488:
            continue
        line(.026,length-.026,.157,y+.22,.044,.038,SILVER)
        line(.026,length-.026,.164,y+2.13,.065,.033,SILVER)
        line(.026,length-.026,.131,y+2.47,.047,.055,FRAME)
        # Narrow black gaskets, a central transom, and occasional top-hung lights.
        for i in range(count):
            x=(i+.06)*pitch
            post(x,.139,y+.224,y+2.48,.036,.064,FRAME)
            if south or ground:
                post(x+pitch*.228,.132,y+.225,y+2.05,.028,.066,FRAME)
            if not ground and (i+2*level)%4==1:
                start,end=x+.035,x+pitch*(.25 if south else .34)
                line(start,end,.204,y+2.18,.033,.033,FRAME)
                for t in (start,end):
                    mesh.add(pt(t,.204,y+2.18),pt(t,.145,y+2.46),.024,.03,FRAME)
            if ground:
                # Existing support columns on every other bay.
                if i%2==0:
                    line(x+pitch*.44-.189,x+pitch*.44+.189,.43,y+2.48,.394,.073,STONE)
                continue
            if south:
                # Alternating white edge and inset shadow on projected spandrels.
                if (i+1)%3==0:
                    post(x,.395,y+2.661,y+2.741,.018,.048,FRAME)
        if ground and length>4:
            line(.05,length-.05,.688,y+2.628,.042,.035,SILVER)
        if south:
            # Rails at the sill and a fine metal cap behind the outer sun baffles.
            line(.185,length-.185,.516,y+.488,.044,.048,SILVER)
            for i in range(count):
                post((i+.5)*pitch,.51,y+.195,y+.493,.037,.049,FRAME)
            line(.06,length-.06,.393,y+2.692,.134,.065,STONE)


def _south(mesh,p):
    def mix(i,j,t):
        return [a+(b-a)*t for a,b in zip(p[i],p[j])]
    # Projecting upper wings, staggered to match the podium. Do not cover the
    # two-storey arcade cut-through or the B/C/D labels on the lower façade.
    for a,b,n in [(p[1],p[2],3),(p[2],p[3],3),
                  (mix(3,4,.1),mix(3,4,.92),2),(mix(4,5,.08),p[5],3),
                  (mix(5,6,.26),p[6],2),(p[6],p[7],2),(p[7],p[8],2)]:
        _wall(mesh,a,b,n,base=6.03,south=True)
    # East end and the west return have regular lower-level glazed bays.
    _wall(mesh,[p[6][0],p[6][1]+1.16],p[7],2)
    _wall(mesh,p[1],[p[2][0]-.52,p[2][1]+.91],2)
    q=[list(a) for a in p]
    for i,dx,dz in [(2,-.52,.91),(3,-.92,.76),(4,-.71,.98),(5,-.32,1.16),(6,0,1.16)]:
        q[i][0]+=dx
        q[i][1]+=dz
    for i in (2,3,4,5):
        a,b=q[i:i+2]
        dx,dz=b[0]-a[0],b[1]-a[1]
        length=hypot(dx,dz)
        def pt(t,d,y):
            return a[0]+dx*t+dz*d/length,a[1]+dz*t-dx*d/length,y
        for start,end in ([(0,.12),(.535,1)] if i==3 else [(0,1)]):
            mesh.add(pt(start,1.236,2.782),pt(end,1.236,2.782),.047,.039,SILVER)
            mesh.add(pt(start,1.147,3.614),pt(end,1.147,3.614),.109,.044,SILVER)
            mesh.add(pt(start,.148,4.014),pt(end,.148,4.014),.055,.053,FRAME)
            n=max(1,round(length*(end-start)/.94))
            for j in range(n+1):
                t=start+(end-start)*j/n
                mesh.add(pt(t,1.16,3.258),pt(t,1.16,3.633),.036,.043,FRAME)
                mesh.add(pt(t,.134,3.569),pt(t,.134,5.577),.038,.066,FRAME)


def _library(mesh):
    # Horizontal reveal joints follow the 36-sided tower of the 0.3 mesh.
    def pt(i,r,h):
        t=i*pi/18
        return 887+r*sin(t),502.5+r*cos(t),h
    for i in range(-7,8):
        for y in (1.56,3.01,4.35,5.76,7.09,8.51,9.88,11.26):
            mesh.add(pt(i,3.052,y),pt(i+1,3.052,y),.021,.013,SILVER)
        mesh.add(pt(i,3.163,11.561),pt(i+1,3.163,11.561),.085,.068,SHADOW)
        if i%3==0:
            mesh.add(pt(i,3.051,.37),pt(i,3.051,11.556),.014,.014,SILVER)
    # The stairs already include three sloped rails. Add their uprights and
    # transverse nosing inserts over the existing treads.
    for j in range(15):
        z=505-.41*j
        h=.43+2.60*j/14
        mesh.add((874.38,z+.141,h+.006),(881.02,z+.141,h+.006),.044,.012,SILVER)
        if j%2==0:
            for x in (874.4,877.7,881):
                mesh.add((x,z,h),(x,z,1+.41*j*2.75/6),.048,.048,FRAME)
    for x in (874.4,877.7,881):
        mesh.add((x,505,.81),(x,499,3.56),.028,.028,SILVER)
        mesh.add((x,505,1),(x,505.38,1),.081,.076,FRAME)
        mesh.add((x,505.38,1),(x,505.38,.25),.048,.048,FRAME)


def enhance_facades(scene):
    """Add the calibrated architectural detail to the original building IDs."""
    hosts={o.get('id'):o for o in scene.objects if 'id' in o}
    source=Path(__file__).parent/'zones'/'teaching.json'
    data=json.loads(source.read_text(encoding='utf-8-sig'))
    materials=[
        _material('深灰铝合金',(.058,.082,.101),.69,.29),
        _material('阳极氧化铝',(.343,.373,.382),.67,.33),
        _material('浅色压顶',(.72,.704,.634),.10,.55),
        _material('背衬条',(.038,.054,.060),.39,.46),
    ]
    total=0
    for b in data:
        key=b['id']
        mesh=_Members(hosts[key],materials)
        if key=='S':
            _south(mesh,b['points'])
        else:
            p=_radii(b['points'],6 if key=='LIB' else 2.25)
            for i,a in enumerate(p):
                _wall(mesh,a,p[(i+1)%len(p)],b['floors'],library=key=='LIB')
            if key=='LIB':
                _library(mesh)
        total+=mesh.finish()
    print('Lakeside detail',len(data),'meshes',total,'triangles')
    return total

