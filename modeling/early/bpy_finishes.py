"""Procedural building and ground finishes for the native 0.4 study.
World distances are in provisional metres. No external maps are required.
"""
import bpy
from math import radians
from mathutils import Vector

def rgba(value):
    if isinstance(value,(float,int)): return (value,value,value,1.)
    if isinstance(value,str):
        return tuple(((i/255+.055)/1.055)**2.4 if i>10 else i/3294.6 for i in bytes.fromhex(value))+(1.,)
    return tuple(value[:3])+(1.,)

def tint(color,factor):
    return tuple(c*factor for c in color[:3])+(1.,)

class Surface:
    """Build small left-to-right shader graphs, preserving glTF's surface output."""
    def __init__(self,material,bs=None):
        self.tree=material.node_tree
        self.bs=bs
        self.rows={}
        if not bs:return
        self.c=tuple(bs.inputs['Base Color'].default_value)
        self.bs.location=(840,460)
        for n in self.tree.nodes:
            if n.type=='OUTPUT_MATERIAL': n.location=(1180,460)
        self.geom=self.add('NewGeometry',-8,'世界坐标')
        self.pos=self.geom.outputs['Position']
    def add(self,kind,level,title=''):
        node=self.tree.nodes.new('ShaderNode'+kind)
        node.location=(level*238,480-self.rows.get(level,0))
        self.rows[level]=self.rows.get(level,0)+(520 if 'Tex' in kind else 295)
        node.label=title
        return node
    def connect(self,v,ip):
        if hasattr(v,'node'):
            self.tree.links.new(v,ip)
        else:
            ip.default_value=rgba(v) if ip.type=='RGBA' else v
    def apply(self,name,val):self.connect(val,self.bs.inputs[name])
    def math(self,op,a,b=0,level=-3):
        n=self.add('Math',level)
        n.operation=op
        self.connect(a,n.inputs[0]);self.connect(b,n.inputs[1])
        return n.outputs[0]
    def vec(self,op,a,b=None,level=-5):
        n=self.add('VectorMath',level)
        n.operation=op
        self.connect(a,n.inputs[0])
        if b is not None:self.connect(b,n.inputs[1])
        return n.outputs[1 if op=='DOT_PRODUCT' else 0]
    def noise(self,scale,detail=3,v=None,level=-4,rough=.58):
        n=self.add('TexNoise',level)
        self.connect(v if v is not None else self.pos,n.inputs[0])
        n.inputs['Scale'].default_value=scale
        n.inputs['Detail'].default_value=detail
        n.inputs['Roughness'].default_value=rough
        return n.outputs['Fac']
    def mix(self,fac,a,b,level=0,op='MIX'):
        n=self.add('MixRGB',level)
        n.blend_type=op
        for i,v in enumerate((fac,a,b)):self.connect(v,n.inputs[i])
        return n.outputs[0]
    def ramp(self,value,points,level=-1):
        n=self.add('ValToRGB',level)
        el=n.color_ramp.elements
        for j,(t,col) in enumerate(points):
            e=el[j] if j<2 else el.new(t)
            e.position=t;e.color=rgba(col)
        self.connect(value,n.inputs[0])
        return n.outputs[0]
    def bump(self,height,distance,strength):
        n=self.add('Bump',2)
        self.connect(height,n.inputs['Height'])
        n.inputs['Distance'].default_value=distance
        n.inputs['Strength'].default_value=strength
        self.apply('Normal',n.outputs[0])
    def vertical(self):
        tangent=self.vec('CROSS_PRODUCT',self.geom.outputs['True Normal'],(0,0,1),-7)
        u=self.vec('DOT_PRODUCT',self.pos,tangent,-6)
        v=self.vec('DOT_PRODUCT',self.pos,(0,0,1),-6)
        n=self.add('CombineXYZ',-5)
        self.connect(u,n.inputs[0]);self.connect(v,n.inputs[1])
        return n.outputs[0]
    def masonry(self,vertical,w,h,gap,mortar,factor,grain,offset=.5):
        n=self.add('TexBrick',-3,'墙面砌纹' if vertical else '步道板缝')
        n.offset=offset;n.offset_frequency=2
        self.connect(self.vertical() if vertical else self.pos,n.inputs[0])
        for key,v in [('Color1',tint(self.c,.8*factor)),('Color2',tint(self.c,1.13*factor)),
                      ('Mortar',tint(self.c,mortar)),('Scale',1.),('Mortar Size',gap),
                      ('Mortar Smooth',.36),('Brick Width',w),('Row Height',h)]:
            self.connect(v,n.inputs[key])
        grit=self.noise(grain,3)
        surface=self.mix(grit,.6,1.28,-1)
        self.apply('Base Color',self.mix(.79,n.outputs[0],surface,1,'MULTIPLY'))
        self.bump(self.math('ADD',self.math('SUBTRACT',1,n.outputs['Fac'],-1),self.math('MULTIPLY',grit,.27,-1),0),gap*1.9,.52)
        self.apply('Roughness',.77 if vertical else .65)
    def turf(self,hill):
        low=self.noise(.094,4)
        blade=self.noise(31,2)
        patches=[(.18,'33492a'),(.42,'52683c'),(.69,'879b4f'),(.86,'9baf66')] if hill else [
            (.21,'405524'),(.43,'657d3b'),(.63,'80934c'),(.81,'a4a961')]
        hue=self.ramp(low,patches)
        grit=self.ramp(blade,[(.24,.28),(.48,.8),(.69,1.53)],0)
        self.apply('Base Color',self.mix(.77,hue,grit,1,'MULTIPLY'))
        self.bump(blade,.037,.64)
        self.apply('Roughness',.96)
    def stone(self):
        n=self.noise(3.3,5)
        self.apply('Base Color',self.mix(n,tint(self.c,.67),tint(self.c,1.04)))
        self.bump(n,.005,.21)
        self.apply('Roughness',.65)
    def road(self):
        n=self.noise(34,2)
        coarse=self.mix(self.noise(.56,4),.47,1.1)
        self.apply('Base Color',self.mix(.81,self.mix(n,'28333a','6c7374'),coarse,1,'MULTIPLY'))
        self.apply('Roughness',.81)
        self.bump(n,.008,.42)
    def lake(self):
        # Wind-aligned ripples, with shorter capillary waves on top.
        a=self.noise(1.28,3,self.vec('MULTIPLY',self.pos,(.72,2.68,.12)))
        b=self.noise(6.,2,self.vec('MULTIPLY',self.pos,(.75,3.42,.19)))
        self.apply('Base Color',self.mix(self.noise(.061,2),'254444','406665'))
        self.apply('Roughness',.073)
        self.apply('Metallic',.43)
        self.apply('IOR',1.34)
        self.bump(self.mix(.21,a,b),.024,.49)
    def window(self,night,dorm):
        # Slight variations by bay, interior screen and transom. This is opaque proxy glazing.
        v=self.vertical()
        n=self.add('TexBrick',-3,'玻璃与背衬')
        n.offset=0.
        self.connect(v,n.inputs[0])
        for key,val in [('Scale',1.),('Color1',.1),('Color2',.94),('Mortar',.065),
                        ('Mortar Size',.014),('Mortar Smooth',.19),
                        ('Brick Width',1.54 if dorm else 2.14),('Row Height',3.565 if dorm else 4.54)]:
            self.connect(val,n.inputs[key])
        toned=self.ramp(n.outputs[0],[(0.,'14232b'),(.35,'213343'),(.62,'344758'),(.94,'687985')])
        self.apply('Base Color',toned)
        self.apply('Metallic',.44 if not night else .29)
        self.apply('Roughness',.152)
        self.apply('IOR',1.63)
        self.apply('Coat Weight',.31)
        self.apply('Coat Roughness',.09)
        if night:
            col=self.ramp(n.outputs[0],[(.13,'101923'),(.48,'182034'),(.58,'374661'),(.69,'768eaa'),(.86,'ffe2ae')],0)
            self.apply('Emission Color',col)
            self.apply('Emission Strength',.36 if dorm else .55)

def refine_materials(scene,night):
    turf={'b4c693','92ab79','8f9f62','94ae74','9bb476','9bb477','c2d0bd'}
    tiles={'f9f6ea','faf8ed','e6dfd1','e6e2d6','d5ccba','c8c6b9','ebe5d7','d3ccb8','e1dacf','c8c5bb','f5efe1','dcd8ce'}
    terra={'94513f','b85437','b9573f','c95d43','874335','975444','b6543d','cd6849','c65c3a','b69882','ccb6a2'}
    metal={'34383c','344247','353a40','363f48','475150','525b59','54585b','5e6261','a3adb1'}
    for m in list(bpy.data.materials):
        if m.node_tree is None:continue
        bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not bs:continue
        key=m.name.split('.')[0].split(' · ')[-1].removeprefix('NY_')
        if key in turf:
            Surface(m,bs).turf(key=='92ab79')
            m.diffuse_color=rgba('778f49' if key!='92ab79' else '687c43')
        elif key in tiles:
            Surface(m,bs).masonry(False,1.12,.56,.007,.37,.78,16,.5)
        elif key in terra:
            Surface(m,bs).masonry(True,.26,.085,.0031,.5,.93,21)
        elif key in {'747d82','757e81','7f898d','818b8b'}:
            Surface(m,bs).road()
        elif key in {'b3aca3','d7d5cb','ddbb89','dac6a5','d9b787'}:
            Surface(m,bs).masonry(True,1.42,.72,.006,.49,.96,7,0.)
        elif m.name.startswith('窗玻璃') or key in {'334859','385065','38515c','445761'}:
            Surface(m,bs).window(night,key=='385065' or m.users>10)
        elif m.name.startswith('水面'):
            Surface(m,bs).lake()
        elif key in metal:
            bs.inputs['Metallic'].default_value=.65
            bs.inputs['Roughness'].default_value=.34
        elif key in {'f5f3e9','f6f3e8','b7b8b5','faf6ed','eeeade','d7d2c7','浅色石材','f1e8d9'}:
            Surface(m,bs).stone()
        elif key in {'bc855d','b67d52'}:
            s=Surface(m,bs)
            grain=s.noise(3.,3,s.vec('MULTIPLY',s.pos,(14.,.4,1.)))
            s.apply('Base Color',s.mix(grain,'734228','c4915b'))
            s.bump(grain,.0015,.32)
        elif night and key=='ffe3a6':
            bs.inputs['Emission Strength'].default_value=3.4


def sky(scene,night):
    """Separate diffuse skylight from camera contrast, with a thin high cloud layer."""
    world=scene.world
    world.name='蓝调夜空' if night else '薄云晴天'
    graph=Surface(world)
    graph.tree.nodes.clear()
    diff=graph.add('LightPath',0,'环境散射')
    v=graph.add('TexCoord',-10).outputs['Normal']
    z=graph.math('ABSOLUTE',graph.vec('DOT_PRODUCT',v,(0.,0.,1.),-9),0,-8)
    height=graph.math('MAXIMUM',z,.04,-7)
    planar=graph.vec('DIVIDE',v,height,-6)
    cumulus=graph.noise(1.26,6,graph.vec('MULTIPLY',planar,(.65,1.15,0.)),-4,.62)
    cloud=graph.ramp(cumulus,[(.45,0.),(.57,.075),(.637,.58),(.72,.92)],-2)
    falloff=graph.ramp(z,[(0.,0.),(.09,.39),(.245,1.),(.68,.35)],-3)
    density=graph.math('MULTIPLY',cloud,falloff,-1)
    colors=[(0.,(.079,.105,.183)),(.14,(.024,.045,.104)),(.5,(.004,.011,.043))] if night else [
        (0.,(1.29,1.42,1.48)),(.115,(.61,.936,1.38)),(.32,(.2,.51,1.05)),(.88,(.072,.24,.67))]
    base=graph.ramp(z,colors,-2)
    sky_col=graph.mix(density,base,(.072,.092,.16) if night else (1.97,2.00,2.09),0)
    bg=graph.add('Background',3)
    graph.connect(sky_col,bg.inputs[0])
    graph.connect(graph.mix(diff.outputs['Is Diffuse Ray'],.59 if night else .84,1.14 if night else 1.31,1),bg.inputs[1])
    graph.connect(bg.outputs[0],graph.add('OutputWorld',4).inputs[0])
    if night:
        bpy.data.lights['广场草坪字'].energy=192
        bpy.data.lights['西南日光'].energy=.268
        return
    sun=bpy.data.lights['西南日光']
    sun.energy=3.3
    sun.angle=radians(4.8)
    sun.color=(1,.847,.682)
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.16
    lights=bpy.data.collections.new('05 · 日间环境补光')
    scene.collection.children.link(lights)
    def light(name,kind,pos,aim,energy,color,size):
        data=bpy.data.lights.new(name,kind)
        data.color=color
        data.energy=energy
        if kind=='SUN':data.angle=radians(size)
        else:
            data.shape='DISK'
            data.size=size
        ob=bpy.data.objects.new(name,data)
        lights.objects.link(ob)
        ob.location=Vector((pos[0]-875,570-pos[2],pos[1]))*1.65
        target=Vector((aim[0]-875,570-aim[2],aim[1]))*1.65
        ob.rotation_euler=(target-ob.location).to_track_quat('-Z','Y').to_euler()
    light('天空散射','SUN',(942,65,462),(875,0,570),.79,(.78,.885,1),38)
    for name,x,z,dx,dz in [('A1',967.6,541.58,.39,-.92),('A5',1010.43,527.45,-.81,-.59),
                           ('便利店',975.2,545.1,.39,-.92)]:
        light(name+' · 对面反光','AREA',(x+dx*5.8,3.45,z+dz*5.8),(x,2.83,z),870,(1,.94,.86),10.)
    for x in [859,865,871]:
        light('自度桥 · 地面反光','AREA',(x,2.98,634),(x,.75,634),135,(1,.9,.75),4.5)
    for x in [915,920.8,926]:
        light('架空层 · 地面反光','AREA',(x,2.95,652),(x,.1,652),325,(1,.958,.865),5.7)


