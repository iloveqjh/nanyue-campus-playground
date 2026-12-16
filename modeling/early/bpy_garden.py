"""Lake promenade detail from IMG_6818 01:16–04:10.

The plan uses image X/Z and height in diagram units. Path, building and lettering
coordinates stay intact. Horticulture and furniture dimensions are approximations.
"""
from math import cos, sin, pi, tau, hypot, ceil, sqrt
from random import Random

import bpy


def world(x, z, height):
    return (x-875)*1.65, (570-z)*1.65, height*1.65


class Batch:
    def __init__(self, label, materials):
        self.label = label
        self.vertices, self.faces, self.indices = [], [], []
        self.materials = materials

    def add(self, points, faces, mat):
        start = len(self.vertices)
        self.vertices.extend(world(*p) for p in points)
        for face in faces:
            self.faces.append(tuple(start+j for j in face))
            self.indices.append(mat)

    def solid(self, outline, bottom, top, mat=0):
        # Clockwise in the world XY plane before reversing the top.
        n = len(outline)
        points = [(x,z,h) for h in (bottom,top) for x,z in outline]
        faces = [tuple(range(n)),tuple(reversed(range(n,2*n)))]
        faces += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        self.add(points,faces,mat)

    def box(self,x,z,w,d,base,height,mat=0,ang=0):
        c,s = cos(ang),sin(ang)
        self.solid([(x+c*u-s*v,z+c*v+s*u) for u,v in
                    [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]],
                   base,base+height,mat)

    def disc(self,x,z,a,b,base,top,mat=0,n=32):
        self.solid([(x+a*cos(i*tau/n),z+b*sin(i*tau/n)) for i in range(n)],base,top,mat)

    def ring(self,x,z,a,b,width,base,top,mat=0,n=80,start=0,end=tau):
        def section(i):
            t=start+(end-start)*i/n
            return [(x+(a-d)*cos(t),z+(b-d)*sin(t)) for d in (0,width)]
        for i in range(n):
            a0,b0=section(i)
            a1,b1=section(i+1)
            self.solid([a0,a1,b1,b0],base,top,mat)

    def link(self,collection):
        data=bpy.data.meshes.new(self.label)
        data.from_pydata(self.vertices,[],self.faces)
        for m in self.materials:
            data.materials.append(m)
        data.polygons.foreach_set('material_index',self.indices)
        data.update()
        ob=bpy.data.objects.new(self.label,data)
        collection.objects.link(ob)


def material(label,srgb,emission=0):
    mat=bpy.data.materials.new('湖岸 · '+label)
    rgb=tuple((v/255)**2.2 for v in bytes.fromhex(srgb))+(1.,)
    mat.diffuse_color=rgb
    if mat.node_tree is None:
        mat.use_nodes=True
    shader=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value=rgb
    shader.inputs['Roughness'].default_value=.78
    if emission:
        shader.inputs['Emission Color'].default_value=rgb
        shader.inputs['Emission Strength'].default_value=emission
    return mat


def enhance_garden(scene):
    garden=bpy.data.collections.new('湖滨 · 草坪与座墙')
    scene.collection.children.link(garden)
    night=any(o.type=='LIGHT' and o.name.startswith('湖滨路') for o in scene.objects)
    # Only the four red characters use this pigment in the v0.3 scene.
    if night:
        for m in bpy.data.materials:
            if m.name.split('.')[0].endswith('ab3431') and m.node_tree:
                shader=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
                shader.inputs['Emission Color'].default_value=(.82,.038,.015,1.)
                shader.inputs['Emission Strength'].default_value=.245
    rand=Random(6818)
    stone=bpy.data.materials.get('NY_f1e8d9') or material('白石','dedbcd')
    grass=bpy.data.materials.get('NY_b4c693') or material('草坪','7d974f')
    hard=Batch('湖岸 · 坐凳与路缘',[stone,material('基座','97958a'),material('收边','716d64'),
                                        material('深木','90694c'),material('浅木','a77c57')])
    ground=Batch('湖岸 · 绿台与树池',[grass,material('树池土','594838')])
    leaves=Batch('湖岸 · 麦冬与花境',[material('叶'+str(i),c) for i,c in enumerate(
        ['376036','598042','819946','acc260','527451','324e32','8b9a5e','b69d70'])])
    lights=Batch('湖岸 · 庭院灯',[material('庭院灯','383b3e'),material('灯罩','ffeac3',6.2 if night else 0)])

    def bollard(x,z,h=0):
        lights.disc(x,z,.093,.093,h-.025,h+.055,0,12)
        lights.disc(x,z,.072,.072,h+.045,h+.406,0,12)
        lights.disc(x,z,.067,.067,h+.406,h+.479,1,12)
        lights.disc(x,z,.080,.080,h+.479,h+.521,0,12)
        if night:
            light=bpy.data.lights.new('草坪灯','POINT')
            light.energy=9
            light.color=(1,.81,.53)
            light.shadow_soft_size=.17
            ob=bpy.data.objects.new('草坪灯',light)
            ob.location=world(x,z,h+.454)
            garden.objects.link(ob)

    def tuft(x,z,h,size,count=6):
        # Individual bending leaf ribbons. Heights are only a few cm on the lawn.
        for i in range(count):
            t=rand.random()*tau
            u,v=cos(t),sin(t)
            length=rand.uniform(.55,1.2)*size
            out=rand.uniform(.28,.9)*length
            w=length*rand.uniform(.042,.11)
            root=rand.random()*.37*size
            def point(d,r,dh):
                return x+u*(root+d)-v*r,z+v*(root+d)+u*r,h+dh
            leaves.add([point(0,-w,-.018),point(0,w,-.018),
                        point(.39*out,-w*.86,.67*length),point(.39*out,w*.86,.67*length),
                        point(out,0,length-out*.36)],[(0,1,3,2),(2,3,4)],rand.choice((0,1,1,2,2,3,4,5,6)))

    def patch(x,z,r,h,size,n):
        for _ in range(n):
            a=rand.random()*tau
            d=r*sqrt(rand.random())
            tuft(x+d*cos(a),z+d*sin(a),h,size*(1-.36*d/r))

    # A continuous toe closes the air gap below the existing 0.3 platform.
    hard.disc(889,544,7.987,6.987,-.035,.159,1,56)
    hard.ring(889,544,7.996,6.996,.21,.329,.339,1,56)
    hard.ring(889,544,4.964,4.566,.16,.33,.476,0,72)
    hard.ring(889,544,4.783,4.386,.082,.333,.495,2,72)
    # Gentle convex mound above the old, stepped base. Sign feet emerge above it.
    def rise(t):
        return .864-.346*t**4
    def lawn(t,a):
        return 889+4.72*t*cos(a),544+4.31*t*sin(a),rise(t)
    for j in range(14):
        inner,outer=j/14,(j+1)/14
        for i in range(72):
            a,b=i*tau/72,(i+1)*tau/72
            pts=[lawn(inner,a),lawn(outer,a),lawn(outer,b),lawn(inner,b)]
            if not j:pts.pop()
            ground.add(pts,[tuple(reversed(range(len(pts))))],0)
    ground.ring(889,544,4.72,4.31,.105,.455,.52,0,72)
    for i in range(3400):
        t=sqrt(rand.random())*.996
        x,z,h=lawn(t,rand.random()*tau)
        tuft(x,z,h,rand.uniform(.037,.086),3)
    for i in range(41):
        a=rand.uniform(1.54,6.04)
        t=rand.uniform(.76,.922)
        x,z,h=lawn(t,a)
        tuft(x,z,h,.152,10)

    # The approach partly spans the head of 南溪. Close the exposed narrow
    # triangle of water and blend the granite verge into the planting bed.
    for j in range(5):
        z=550.45+j*.924
        x=890.848+j*.0554
        hard.solid([(x-.025,z),(x+.398,z),(x+.453,z+.919),(x+.03,z+.919)],-.021,.236,0)
        for i in range(21):
            d=rand.uniform(.02,.91)
            tuft(x+.487+.06*d,z+d,.016,rand.uniform(.126,.284),9)

    # Interrupted seat-walls on the promenade, kept off the entrance axis.
    for a,b in [(.1,.86),(2.,2.66),(3.66,4.32),(5.17,5.83)]:
        hard.ring(889,544,7.86,6.87,.36,.32,.56,1,18,a,b)
        for j in range(6):
            u=a+j*(b-a)/6
            v=u+(b-a)/6-.0015
            hard.ring(889,544,7.89,6.90,.419,.557,.62,0,3,u,v)
    for a in [.034,.93,1.963,2.714,3.598,5.914]:
        bollard(889+7.61*cos(a),544+6.65*sin(a),.332)

    # The axes below are offset inland from the Catmull-Rom shore samples in plan.js.
    # Gap and step pairing follow 03:24 and 03:42. Keep walking lane clear of furniture.
    shore=[(823.58,505.83),(829.15,513.01),(836.14,521.55),(841.92,527.15),
           (847.94,532.08),(854,536),(859.71,538.75),(865.84,540.99),
           (872.15,542.69),(878.42,543.78)]
    opposite=[(839,497.1),(843.24,500.16),(848.05,503.03),(853.04,505.64),
              (858,508),(863.44,510.32),(869.23,512.43),(875.24,514.26),
              (881.3,515.69),(887.27,516.64),(893,517),(898.28,516.37),
              (903.81,514.77),(909.27,512.77),(914.33,510.94),(918.68,509.83)]
    from math import atan2
    for bank,sgn in [(shore,1),(opposite,-1)]:
        for k,((x,z),(u,v)) in enumerate(zip(bank,bank[1:])):
            length=hypot(u-x,v-z)
            c,s=(u-x)/length,(v-z)/length
            ang=atan2(s,c)
            def at(t,d):
                return x+c*t-s*d*sgn,z+s*t+c*d*sgn
            if sgn==1:
                a,b=.51,length-.62
                hard.box(*at((a+b)/2,.39),b-a,.335,.101,.245,0,ang)
                pieces=ceil((b-a)/1.45)
                for j in range(pieces):
                    step=(b-a)/pieces
                    hard.box(*at(a+(j+.5)*step,.39),step-.009,.38,.342,.058,0,ang)
                if k in (2,4,6):
                    for j in range(4):
                        for side in (-1,1):
                            hard.box(*at(length+.26*side,.79+.49*j+.09*side),.408,.348,.097,.089,0,ang)
                if k in (1,3,5,7):bollard(*at(.91,.795),.164)
                for j in range(int(length*4)):
                    tuft(*at(rand.uniform(a,b),.163),.119,rand.uniform(.17,.32),8)
            else:
                if k in (0,2,4,8,11,13):
                    for i in range(23):
                        tuft(*at(rand.uniform(.11,length-.11),rand.uniform(.86,1.44)),.12,rand.uniform(.2,.44),9)
                if k in (2,5,8,10,13):bollard(*at(1.6,1.64),.11)

    # Tree basins use the same palm centres as landscape.js.
    for x,z in [(839,495),(846,499),(853,503),(860,506),(867,509),(886,511),(894,512),
                (903,511),(912,509),(920,506),(824,510),(830,517),(844,532),(854,538),
                (865,543),(873,545)]:
        hard.ring(x,z,.69,.69,.086,.027,.212,1,18)
        ground.disc(x,z,.611,.611,.02,.194,1,18)
        for i in range(15):
            a=i*tau/15
            tuft(x+.453*cos(a),z+.453*sin(a),.187,.255,9)

    # Low planting beds flanking the southern and eastern approaches.
    for x,z,r in [(896.6,548.6,.69),(897.7,549.2,.83),(898.9,549.2,.59),(892.6,552.3,.87),
                  (893.8,551.3,.75),(892.05,554,.5),(899,553,.7),(900.1,553.6,.77),
                  (882.3,550,.68),(881.2,549.3,.75),(880.5,548,.66),(902.8,542.35,.73)]:
        ground.disc(x,z,r,r,-.016,.117,0,14)
        patch(x,z,r*.87,.112,.376,56)
    for x,z in [(893.26,552.63),(897.08,547.56),(899.48,552.69),(882.74,549.76)]:
        bollard(x,z,.111 if x!=897.08 else 0)
    for part in [hard,ground,lights,leaves]:
        part.link(garden)
    return garden

