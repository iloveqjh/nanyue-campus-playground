"""南溪自度桥局部岸线。沿 plan.js 的南溪折线布置，植物与石块为示意。"""
import bpy
from math import sin, cos, tau, ceil
from random import Random
from bpy_finishes import rgba

# smooth(waters[2], true) clipped to the bridge and railing. Plan units.
WEST = [(870.87,602.19),(868.85,610.48),(866.75,618.88),(864.49,627.39),
        (862,636),(859.19,646.31),(856.45,657.51),(853.52,668.85)]
EAST = [(876.8,602.96),(874.57,610.48),(872.32,618.12),(870.11,625.94),
        (868,634),(865.91,644.02),(864.11,654.99),(862.37,666.19)]
PALETTE = ('756f62','8c897c','a29f92','b1aa99','656758','928d78',
           '365636','506e38','708e47','98a456','ded6b0','b5a25f')

def enhance_creek(scene):
    if scene.objects.get('南溪 · 自度桥驳岸与水生植物'):
        return
    rng=Random(84621)
    u=rng.uniform
    verts,faces,ids=[],[],[]
    def v(x,z,y):
        verts.append(((x-875)*1.65,(570-z)*1.65,y*1.65))
        return len(verts)-1
    def face(ids_,m):
        faces.append(ids_)
        ids.append(m)
    def rock(x,z,r):
        p=u(0,tau)
        h=r*u(.48,1.01)
        m=rng.choice((0,1,2,4,5))
        rings=[]
        for width,height in ((.95,-.045),(1,h*.54),(.61,h)):
            ring=[]
            for k in range(7):
                a=p+k*tau/7
                s=r*width*u(.8,1.16)
                ring.append(v(x+cos(a)*s,z-sin(a)*s*1.24,height+u(-.11,.11)*h))
            if rings:
                prev=rings[-1]
                for i in range(7):
                    face((prev[i-1],prev[i],ring[i],ring[i-1]),m)
            rings.append(ring)
        face(rings[-1],m)
    def sedge(x,z,h):
        tint=rng.choice((6,6,7,7,8))
        for j in range(14):
            a=tau*j*.618
            s,c=sin(a),cos(a)
            spread=u(.23,.98)
            w=h*u(.034,.069)
            b=h*spread
            base_x=x+b*c*.12
            base_z=z+b*s*.12
            mid=h*u(.67,.98)*(1-.42*spread)
            tip=mid+h*(.5-.79*spread)
            left=v(base_x-s*w,base_z+c*w,-.02)
            right=v(base_x+s*w,base_z-c*w,-.02)
            t=v(x+c*b*.48-s*w,z+s*b*.48+c*w,mid)
            q=v(x+c*b*.48+s*w,z+s*b*.48-c*w,mid)
            face((left,right,q,t),tint)
            face((t,q,v(x+c*b,z+s*b,tip)),tint+rng.randrange(2))
        if rng.random()<.22:
            a=u(0,tau)
            ht=h*u(1.15,1.5)
            s,c=sin(a),cos(a)
            for start,end,w,mat in ((-.05,.88,.006,8),(.88,1,.016,rng.choice((10,11)))):
                def stem(y,d):
                    return v(x+.063*y*c+d*s,z+.063*y*s-d*c,ht*y)
                face((stem(start,-w),stem(start,w),stem(end,w),stem(end,-w)),mat)
    for side,points in ((-1,WEST),(1,EAST)):
        for (x0,z0),(x1,z1) in zip(points,points[1:]):
            def edge(z):
                return x0+(x1-x0)*(z-z0)/(z1-z0)
            n=ceil((z1-z0)/.94)
            for k in range(n):
                a=z0+(z1-z0)*k/n
                b=z0+(z1-z0)*(k+1)/n
                # Continuous sloping toe and inset, individually chamfered coping stones.
                def section(z,seam):
                    x=edge(z)
                    return [v(x+side*d,z,y) for d,y in
                            ((-.136,-.034),(-.076,.137),(-.047,.168-seam),
                             (.235,.169-seam),(.269,.146),(.306,-.03))]
                prev=section(a,.009)
                m=rng.choice((1,2,2,3))
                for nxt in (section(a+.018,0),section(b-.018,0),section(b,.009)):
                    for j in range(5):
                        f=(prev[j],nxt[j],nxt[j+1],prev[j+1])
                        face(f if side>0 else f[::-1],0 if j==0 else m)
                    prev=nxt
            for _ in range(round((z1-z0)*2.35)):
                z=u(z0,z1)
                if abs(z-634)<2.7:
                    continue
                # Keep the rail, both walkways and the administration facade unobstructed.
                width=.83 if side>0 else min(2.55,edge(z)-857.2)
                if width<.56:
                    continue
                d=u(.48,max(width,.485))
                h=u(.155,.42)
                if rng.random()<.27:
                    r=u(.105,.285)
                    for j in range(4):
                        zz=z+u(-.35,.35)
                        rock(edge(zz)+side*max(.33+1.35*r,d+u(-.16,.16)),zz,r)
                        r*=.72
                for j in range(rng.randint(4,10)):
                    zz=z+u(-.55,.55)
                    sedge(edge(zz)+side*(d+u(-.055,.17)),zz,h*u(.56,1.14))
    name='南溪 · 自度桥驳岸与水生植物'
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    for color in PALETTE:
        mat=bpy.data.materials.new('南溪 · '+color)
        mat.use_nodes=True
        mat.diffuse_color=rgba(color)
        bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value=mat.diffuse_color
        bs.inputs['Roughness'].default_value=.84
        mesh.materials.append(mat)
    mesh.polygons.foreach_set('material_index',ids)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    print('Creek mesh',len(mesh.loop_triangles),'triangles')
