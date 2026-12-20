"""Add the owner's four-bed source to an existing 0.7 campus file.

python dorm05_teaching.py teaching.json   (Node.js and npm ci are needed for this step)
blender -b BASE.blend --python-exit-code 1 --python dorm05.py -- ROOM.blend OUTPUT.blend [teaching.json]
blender -b OUTPUT.blend --python-exit-code 1 --python dorm05_verify.py -- photos 南粤:90 户型:1
For the full 97-camera file, pass teaching.json in Blender metres with one RGB hex per face.
ROOM.blend means the original owner-supplied four-bed dorm scene, stored outside the repository.
"""
import bpy, json, sys
from math import atan2, pi, cos, sin
from mathutils import Vector, Matrix
from pathlib import Path

sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from kit import Mesh, mat, MAT, COL, rgb, SC, ROOT
from library import cut_groups
from lobby import CORE

args=sys.argv[sys.argv.index('--')+1:]
room_path, output=[Path(x).resolve() for x in args[:2]]
night='夜景' in SC.name
D=bpy.data
SCALE=3.84
GAP=1.44
EDGE=4.8
STEP=3.399
FIRST=4.536
CODES=['A'+str(i) for i in range(1,9)]+[a+str(i) for a in 'BC' for i in range(1,7)]

def collection(name,parent=None):
    c=D.collections.new(name)
    if parent:parent.children.link(c)
    return c

def obj(c,name,data=None):
    o=D.objects.new(name,data)
    c.objects.link(o)
    return o

def place(c,name,master,pos=(0,0,0),yaw=0,mirror=False):
    o=obj(c,name)
    o.instance_type='COLLECTION';o.instance_collection=master
    o.empty_display_size=.24
    o.location=pos;o.rotation_euler.z=yaw
    if mirror:o.scale.x=-1
    return o

def assemble(mesh,c,bevel=0):
    o=mesh.build(proto=True);c.objects.link(o)
    if bevel:
        mod=o.modifiers.new('封边','BEVEL')
        mod.width=bevel;mod.segments=3
        mod.limit_method='ANGLE';mod.use_clamp_overlap=False;mod.harden_normals=True
    return o

def line_of_sight(o,pos,target):
    o.location=pos
    o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()

def camera(s,n,label,pos,target,lens=23,ortho=None,c=None):
    name=f'{n:02d} · {label}'
    data=D.cameras.new(name);data.display_size=.14
    data.clip_start=.018;data.clip_end=3200;data.lens=lens
    if ortho:data.type='ORTHO';data.ortho_scale=ortho
    o=obj(c or s.collection,name,data);line_of_sight(o,pos,target)
    marker=s.timeline_markers.new(name,frame=n);marker.camera=o
    if n==1:s.camera=o
    s.frame_end=n
    return o

def area(c,name,p,t,w,sz,col=(1,.95,.88)):
    d=D.lights.new(name,'AREA');d.energy=w;d.size=sz;d.color=col
    line_of_sight(obj(c,name,d),p,t)

def study(name,ambient=.6):
    s=D.scenes.new(name)
    s.render.engine='CYCLES';s.cycles.samples=24
    s.cycles.device=SC.cycles.device
    s.cycles.max_bounces=8;s.cycles.diffuse_bounces=4;s.cycles.use_denoising=True
    s.render.resolution_x=1920;s.render.resolution_y=1280
    s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG'
    s.unit_settings.system='METRIC';s.world=D.worlds.new(name)
    s.world.use_nodes=True
    bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs[0].default_value=(.8,.9,1.,1)
    bg.inputs[1].default_value=ambient
    s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    return s

def palette():
    for key,name,hue in [
        ('clay','陶壶','ba603f'), ('terr','赤陶','a24230'),('oat','杏色布','dfcdb2'),
        ('ink','碳黑','263039'),('fern','绿植','457255'),('sprout','嫩叶','89ad75'),
        ('cream','棉白','f2eddf'),('ochre','暖黄','e9af50'), ('jade','深青','245760'),
        ('mist','灰绿','8cb4ae'),('oak','白蜡木','d5ac79'),('walnut','胡桃木','91623f'),
        ('slate','玄武石','343f45'),('snow','暖白','f4f3ec'),('brass','铜扣','ca9760'),
        ('steel','不锈钢','adb5b5'),('tile','地砖','c7b9aa'),('coffee','咖啡','6a4834')]:
        mat(key,name,hue,.38 if key in ('steel','brass') else .62,.6 if key in ('steel','brass') else 0)
    mat('lit','照明','fff2d5',.4,0,3,2)
    mat('led','楼显','f8a54a',.4,0,2,1)

def plant(m,x,y,z,r):
    m.pole(x,y,r*.71,z,r*1.5,'clay',24,r);m.pole(x,y,r*.92,z+r*1.49,.004,'coffee',24)
    for i in range(12):
        a=i*2.4
        u,v=x+cos(a)*r*(1-i*.05),y+sin(a)*r*(1-i*.05)
        top=z+r*(2.25+i*.155)
        m.tube((x,y,z+r*1.5),(u,v,top),r*.045,'fern')
        m.ball(u,v,top,r*.85,r*.34,r*.18,'fern' if i%3 else 'sprout',10,6,a)

def lounge(c,one):
    # The right-hand pair has been removed. All furniture here is illustrative.
    m=Mesh('阅读角 · 双层书架和唱片')
    m.box(1.545,3.21,.444,1.25,.106,.697,'oak')
    for v in (2.66,3.76):
        for u in (1.40,1.69):m.pole(u,v,.025,0,.112,'walnut')
    m.box(1.545,3.21,.466,1.28,.80,.032,'cream')
    for j in range(3):
        y=2.796+.415*j
        m.box(1.314,y,.014,.403,.13,.646,'oat')
        m.box(1.302,y,.017,.078,.69,.017,'brass')
    for j in range(8):
        h=.17+.027*(j%4)
        m.box(1.49,2.77+j*.043,.215,.041,.835,h,('ink','jade','ochre','cream')[j%4])
    plant(m,1.49,3.575,.834,.112)
    # An abstract landscape in a solid wood frame.
    m.box(1.762,3.217,.054,.89,1.15,.68,'walnut')
    m.box(1.73,3.217,.01,.847,1.179,.62,'cream')
    m.box(1.719,3.217,.012,.752,1.22,.524,'mist')
    m.tube((1.698,3.063,1.585),(1.716,3.063,1.585),.09,'ochre',36)
    for i in range(17):
        m.box(1.701,2.865+i*.044,.015,.044,1.22,.14+.058*cos(i*.51)+i*.004,'jade')
    assemble(m,c)
    m=Mesh('阅读角 · 棉麻软榻与抱枕')
    for x in (.997,1.612):
        for y in (4.29,5.727):m.pole(x,y,.042,0,.193,'walnut')
    m.box(1.325,5.01,.84,1.746,.145,.219,'jade')
    m.box(1.635,5.01,.235,1.724,.33,.606,'jade')
    for y in (4.197,5.823):m.box(1.312,y,.795,.145,.32,.325,'jade')
    for j,y in enumerate((4.629,5.386)):
        m.box(1.208,y,.61,.743,.34,.16,'mist')
        m.box(1.462,y,.14,.729,.492,.379,'mist')
    for idx,y in enumerate((4.44,5.637)):
        m.ball(1.273,y,.672,.106,.206,.202,('ochre','cream')[idx],20,12,.18)
    assemble(m,c,.021)
    m=Mesh('阅读角 · 织毯、边几与台灯')
    m.box(1.04,5.094,1.233,2.724,.002,.008,'oat')
    for j in range(12):m.box(.453,4+j*.206,.038,.093,.010,.001,'clay' if j%2 else 'jade')
    m.pole(1.333,6.37,.283,.48,.045,'oak',36)
    m.pole(1.333,6.37,.043,.067,.42,'walnut',18)
    m.pole(1.333,6.37,.212,.008,.061,'walnut',32)
    m.pole(1.38,6.43,.092,.53,.035,'steel',24)
    m.pole(1.38,6.43,.018,.54,.361,'brass',16)
    m.pole(1.38,6.43,.163,.789,.218,'lit',32,.087)
    for j in range(2):m.box(1.19,6.29,.104,.15,.526+j*.017,.017,('terr','cream')[j],.2*j)
    assemble(m,c)
    if one:
        m=Mesh('单人 · 落地床与床头柜')
        m.box(-1.285,6.22,.823,1.902,.042,.233,'walnut')
        m.box(-1.285,6.22,.959,2.07,.273,.092,'oak')
        m.box(-1.285,7.255,.97,.063,.161,.876,'oak')
        m.box(-1.285,7.225,.889,.03,.677,.315,'mist')
        m.box(-1.39,4.873,.684,.448,.018,.52,'oak')
        for z in (.04,.285):
            m.box(-1.037,4.873,.02,.425,z,.233,'oat')
            m.box(-1.014,4.873,.029,.086,z+.167,.028,'brass')
        m.box(-1.359,4.876,.218,.15,.54,.024,'jade',-.26)
        assemble(m,c,.006)
        # Support the source mattress at 365 mm and keep its sheets, duvet and pillow.
        bed=next(x for x in D.collections if x.name.startswith('Bedding 3'))
        place(c,'单人 · 落地寝具',bed,(0,0,-1.415))

def import_rooms():
    with D.libraries.load(str(room_path),link=False) as (src,dst):
        dst.collections=[n for n in src.collections if not n.startswith(('Scene','Cameras'))]
    src=dst.collections
    # No objects from the former window backdrop are used. Bedroom lights are separate.
    shared=collection('户型共用 · 地坪、盥洗、卫生间、家务阳台')
    top=collection('顶板与灯槽')
    left=collection('双床 · 左列家具');right=collection('双床 · 右列家具')
    full_light=collection('四床 · 桌灯');light=collection('共用 · 顶灯')
    single_desk=None
    for c in src:
        key=c.name.split(' · ')[0]
        if key.startswith('Roof'):top.children.link(c)
        elif key=='Frame':
            for o in list(c.objects):(left if o.location.x<0 else right).objects.link(o)
        elif key=='Light':
            for o in c.objects:
                if o.name.startswith(('天光','日光')):continue
                if o.name.startswith('窗光'):o.data.energy=4 if night else 64
                (full_light if o.name.startswith(('挂灯','台灯','床内反射')) else light).objects.link(o)
        elif key.startswith(('Desk','Bedding','Canopy')):
            if key=='Desk2':single_desk=c
            (left if key[-1] in '23' else right).children.link(c)
        elif key in ('Steps','Upper'):
            (left if '左' in c.name or '西' in c.name else right).children.link(c)
        else:shared.children.link(c)
    masters={};cuts={}
    for n,name in ((4,'四人原型'),(2,'双人推定'),(1,'单人推定')):
        full=collection('整间 · '+name);cut=collection('揭顶 · '+name)
        masters[n]=full;cuts[n]=cut
        for c in (cut,light,top):full.children.link(c)
        cut.children.link(shared);cut.children.link(left if n!=1 else single_desk)
        if n==4:
            cut.children.link(right);full.children.link(full_light)
        else:lounge(cut,n==1)
    return masters,cuts

def merged_room(cut,n):
    """Bake local vertices for the floor cutaways. Keep the detail scenes fully editable."""
    verts=[];faces=[];slots={};ids=[];uvs=[];smooth=[]
    def add(c,M):
        for ob in c.all_objects:
            Q=M @ ob.matrix_basis
            if ob.type=='EMPTY' and ob.instance_collection:
                add(ob.instance_collection,Q)
            if ob.type!='MESH' or max(ob.dimensions)<.11:continue
            me=ob.data
            if len(me.polygons)>3200 and max(ob.dimensions)<.65:continue
            start=len(verts)
            verts.extend(tuple(Q@v.co) for v in me.vertices)
            mslots=[slots.setdefault(mat0,len(slots)) for mat0 in me.materials]
            for p in me.polygons:
                faces.append(tuple(start+i for i in p.vertices))
                ids.append(mslots[p.material_index]);smooth.append(p.use_smooth)
            if me.uv_layers.active:
                uvs.extend(tuple(l.uv) for l in me.uv_layers.active.data)
            else:uvs.extend([(0,0)]*len(me.loops))
    add(cut,Matrix.Identity(4))
    mesh=D.meshes.new(f'{n} 人间 · 分层组合')
    mesh.from_pydata(verts,[],faces)
    for m in slots:mesh.materials.append(m)
    mesh.polygons.foreach_set('material_index',ids)
    mesh.polygons.foreach_set('use_smooth',smooth)
    layer=mesh.uv_layers.new()
    import numpy as np
    layer.data.foreach_set('uv',np.asarray(uvs,dtype=np.float32).ravel())
    mesh.update()
    print('MERGED',n,len(mesh.vertices),len(mesh.polygons),flush=True)
    return mesh

def furnishing():
    c=collection('公共区域 · 共享厨房与电梯')
    m=Mesh('电梯厅 · 轿厢、开门与层显')
    m.box(-1.06,0,2.12,1.96,-.114,.111,'slate')
    for s in (-1,1):
        m.box(-1.065,.999*s,2.132,.068,0,2.78,'steel')
        m.box(-.096,.923*s,.186,.454,0,2.52,'ink')
        m.box(-.147,.982*s,.056,.695,0,2.418,'steel')
        m.box(-1.095,.948*s,1.009,.046,.994,.055,'brass')
        for j in range(6):m.box(-.699- j*.221,.942*s,.006,.014,.013,2.5,'slate')
    m.box(-2.123,0,.053,2.063,0,2.79,'slate')
    m.box(-2.085,0,.045,1.83,.184,2.282,'steel')
    m.box(-.096,0,.184,2.304,2.416,.39,'ink')
    m.box(.008,0,.036,.46,2.48,.237,'slate')
    for i in range(3):m.box(.029,(i-1)*.037,.011,.024,2.602+.032*(1-abs(i-1)),.023,'led')
    for side in (-1,1):
        m.box(.026,.136*side,.011,.013,2.537,.121,'led')
        m.box(-.084,side*1.326,.15,.424,0,3.137,'oak')
    m.box(.013,-1.231,.032,.139,.971,.456,'ink')
    for z in (1.087,1.281):m.box(.038,-1.231,.028,.066,z,.066,'led')
    m.box(2.4,1.381,4.84,.125,0,3.19,'cream')
    m.box(2.31,1.294,2.6,.062,.986,1.169,'jade')
    for y in (1.618,1.87):m.box(2.264,1.25,2.22,.031,y,.04,'oat')
    for j in range(5):m.box(1.62+j*.323,1.25,.216,.04,1.171,.284,('oat','ochre')[j%2])
    for s in (-1,1):m.box(2.34+s*1.983,1.258,.066,.133,.238,2.542,'oak')
    assemble(m,c,.004)
    m=Mesh('厨房 · 铺砖、木饰边、高窗')
    m.box(2.4,-3.821,4.8,4.998,-.147,.14,'tile')
    for j in range(8):
        for k in range(8):m.box(.3+j*.6,-1.707-k*.60,.597,.597,-.008,.009,'cream')
    for x in (.056,4.744):
        m.box(x,-3.826,.112,4.985,0,3.16,'snow')
    m.box(2.4,-6.245,4.8,.129,0,1.312,'cream')
    for x in (.943,3.857):
        m.box(x,-1.381,1.893,.124,0,3.16,'snow')
    for x in (1.88,2.92):
        m.box(x,-1.353,.072,.172,0,2.37,'oak')
    m.box(2.4,-1.381,1.112,.124,2.348,.81,'cream')
    for x in (.196,1.294,2.391,3.488,4.601):
        m.box(x,-6.245,.061,.087,1.31,1.85,'ink')
    for z in (1.31,2.489,3.10):
        m.box(2.4,-6.245,4.614,.113,z,.062,'ink')
    assemble(m,c)
    m=Mesh('厨房 · 台面、洗槽与收纳')
    m.box(2.044,-5.843,3.691,.642,.046,.82,'oak')
    for j in range(7):
        x=.459+j*.525
        m.box(x,-5.513,.514,.036,.083,.763,'oat')
        m.box(x,-5.481,.268,.026,.743,.021,'walnut')
    m.box(2.043,-5.842,3.759,.716,.863,.054,'snow')
    for x in (.945,1.489):
        m.box(x,-5.845,.516,.444,.916,.019,'steel')
        m.box(x,-5.845,.48,.41,.932,.011,'slate')
        m.pole(x,-5.845,.043,.941,.005,'steel')
    m.pole(1.24,-6.101,.025,.916,.314,'steel')
    m.tube((1.24,-6.101,1.21),(1.24,-5.859,1.21),.023,'steel',16)
    m.pole(1.24,-5.859,.022,1.131,.081,'steel')
    m.box(2.93,-5.837,1.08,.502,.918,.035,'ink')
    for x in (2.685,3.176):
        m.pole(x,-5.859,.184,.953,.006,'steel',36)
        m.pole(x,-5.859,.177,.959,.005,'slate',36)
    m.pole(3.186,-5.859,.123,.967,.105,'clay',24)
    m.pole(3.186,-5.859,.131,1.072,.013,'ink',24)
    m.pole(3.186,-5.859,.032,1.086,.024,'oak')
    for y in (-4.077,-3.281,-2.522):
        m.box(.478,y,.653,.778,.039,.836,'oak')
        m.box(.814,y,.039,.765,.068,.791,'mist')
        m.box(.849,y,.026,.263,.767,.029,'brass')
        m.box(.482,y,.684,.799,.869,.046,'snow')
        m.box(.340,y,.436,.779,1.629,.697,'oak')
        m.box(.563,y,.02,.761,1.656,.64,'oat')
    m.box(.51,-4.099,.48,.604,.917,.437,'ink')
    m.box(.751,-4.16,.009,.41,.959,.334,'steel')
    for z in (1.025,1.23):m.box(.762,-3.878,.025,.087,z,.071,'cream')
    plant(m,.536,-2.529,.916,.157)
    for y in (-3.489,-3.341,-3.203):
        m.pole(.547,y,.052,.918,.166,'mist',20)
        m.pole(.547,y,.054,1.084,.023,'walnut',20)
    assemble(m,c)
    m=Mesh('厨房 · 双门冰箱')
    m.box(4.253,-5.724,.755,.783,.046,1.905,'steel')
    for z,h in [(.056,.685),(.763,1.179)]:
        m.box(4.253,-5.312,.755,.127,z,h,'snow')
        m.box(4.518,-5.234,.041,.064,z+.109,.412,'ink')
    m.box(4.138,-5.236,.194,.033,1.413,.133,'slate')
    m.box(4.138,-5.216,.082,.011,1.466,.017,'led')
    assemble(m,c,.009)
    m=Mesh('厨房 · 吧台和三把高脚椅')
    m.box(3.91,-3.184,.672,2.16,.981,.057,'oak')
    for y in (-2.189,-4.18):m.box(3.91,y,.601,.069,0,.984,'oak')
    for j,y in enumerate((-2.501,-3.183,-3.872)):
        for u in (-1,1):
            for v in (-1,1):m.tube((3.22+u*.169,y+v*.169,.007),(3.22+.124*u,y+.124*v,.63),.022,'walnut')
        m.pole(3.22,y,.206,.626,.061,('jade','clay','jade')[j],24)
    plant(m,3.924,-2.536,1.038,.152)
    assemble(m,c)
    return c


def cloud_unit(n):
    """Distant model, scaled for all 1,235 visible units at once."""
    m=Mesh('楼群远模 · '+str(n)+' 人间')
    m.box(0,4.32,3.84,8.9,-.148,.15,'tile')
    for side in (-1,1):
        m.box(1.867*side,3.59,.108,7.42,0,3.083,'cream')
        m.box(1.84*side,8,.159,1.38,0,3.085,'terr')
    m.box(.0,-.057,3.6,.09,0,3.01,'snow')
    m.box(.97,2.366,1.63,.122,0,2.96,'cream')
    m.box(.537,1.16,.09,2.33,0,2.78,'cream')
    m.box(-1.44,1.32,.68,1.866,0,.876,'snow')
    m.box(0,8.677,3.66,.054,0,1.065,'terr')
    m.box(0,8.677,3.68,.073,1.065,.085,'steel')
    for i in range(4):
        x=.0+(1 if i>1 else -1)*1.285;y=3.52 if i%2==0 else 6.219
        if i>=2 and n<4:continue
        if n==1:
            if i==0:m.box(x,y,.939,1.87,0,.786,'oak')
            else:m.box(x,y,.94,2.038,0,.526,'mist')
        else:
            m.box(x,y,.935,2.036,0,1.738,'oak')
            m.box(x,y,.934,2.03,1.738,1.216,('mist','jade','clay','oat')[i])
    if n!=4:m.box(1.251,5.166,.932,1.861,0,.731,'jade')
    return m.build(proto=True).data

def overhead(s,span):
    c=collection('公共区顶棚 · 第 1 帧自动隐藏',s.collection)
    m=Mesh('厨房及走廊吊顶')
    m.box((span-2.193)*.5,0,span+2.193,2.713,3.049,.088,'cream')
    m.box(2.4,-3.855,4.84,5.016,3.082,.095,'snow')
    m.box(-1.059,0,2.116,2.049,2.769,.313,'steel')
    m.box(-1.063,0,1.469,1.193,2.738,.043,'lit')
    for x in (1.413,3.391):
        m.box(x,-3.725,.352,2.634,3.036,.056,'lit')
        area(c,'厨房照明',(x,-3.725,3.014),(x,-3.725,0),116,2.672)
    for j in range(1,int(span),3):
        m.box(j,.0,1.623,.182,2.974,.077,'lit')
        area(c,'走道照明',(j,0,2.963),(j,0,0),77,1.6)
    area(c,'电梯补光',(-1.137,0,2.683),(-1.137,0,0),47,1.486)
    assemble(m,c)
    for o in c.objects:
        for frame,hidden in [(2,False),(1,True)]:
            o.hide_render=hidden;o.hide_viewport=hidden
            for prop in ('hide_render','hide_viewport'):o.keyframe_insert(data_path=prop,frame=frame)

def nameplate(m,x,side,num):
    # A pair of seven-segment digits marks the room suffix.
    for j,ch in enumerate(f'{num:02d}'):
        for pos in ['abcdef','bc','abged','abgcd','fgbc','afgcd','afgecd','abc','abcdefg','abcdfg'][int(ch)]:
            a,b,w,h={'a':(0,.045,.044,.009),'d':(0,-.045,.044,.009),'g':(0,0,.044,.009),
                     'b':(.022,.022,.008,.044),'c':(.022,-.022,.008,.044),
                     'e':(-.022,-.022,.008,.044),'f':(-.022,.022,.008,.044)}[pos]
            m.box(x+((j-.5)*.078+a)*side,side*1.263,w,.013,1.626+b-h*.5,h,'cream')

def level(count,rooms,hall):
    m=(count+1)//2; span=m*SCALE
    c=collection(f'标准层 · {count} 间')
    place(c,'电梯厅与厨房',hall)
    frame=Mesh('走道 · 瓷砖、边带、栏杆与楼牌')
    frame.box((EDGE+span)/2,0,EDGE+span,2*GAP,-.154,.15,'tile')
    for j in range(m*6+8):
        for y in (-.99,-.33,.33,.99):
            frame.box(.32+j*.64,y,.637,.657,-.004,.006,'cream' if .4>abs(y) else 'oat')
    for s in (-1,1):
        frame.box((span+EDGE)/2,1.225*s,span+EDGE,.033,.002,.003,'jade')
    for z in (.145,1.051):frame.box(EDGE+span-.04,0,.081,2.66,z,.041,'slate')
    for j in range(21):frame.box(EDGE+span-.04,-1.3+j*.13,.036,.026,0,1.057,'ink')
    if count%2:
        x=EDGE+span-SCALE/2
        frame.box(x,-3.72,SCALE,4.845,-.151,.15,'tile')
        frame.box(x,-6.101,SCALE,.109,0,1.119,'oat')
        frame.box(x+1.884,-3.72,.089,4.835,0,1.119,'oat')
        frame.box(x,-4.967,2.9,.626,.083,.38,'oak')
        for k in (-1,1):
            plant(frame,x+1.457*k,-5.613,.002,.273)
    for num in range(1,count+1):
        side=1 if num<=m else -1
        x=EDGE+SCALE*(.5+(num-1)%m)
        n={2:2,3:1}.get(num,4); flip=num%2==0
        o=obj(c,f'{num:02d} · {n}人'+(' · 镜像' if flip else ''),rooms[n])
        o.location=(x,side*GAP,0);o.rotation_euler.z=pi if side<0 else 0
        o.scale.x=-1 if flip else 1
        o['房号尾数']=num;o['床位']=n;o['镜像']=flip
        s=side*(-1 if flip else 1)
        frame.box(x-.957*s,1.299*side,.356,.06,1.548,.159,'jade' if n==4 else 'terr')
        nameplate(frame,x-.957*s,side,num)
        if num%3!=2:
            frame.box(x-.192*s,1.024*side,.761,.422,.002,.008,('mist','clay','oat','jade')[num%4])
            for t in (-1,1):frame.box(x-.192*s+t*.285,1.024*side,.012,.391,.01,.001,'oat')
        if num%4==3:plant(frame,x+1.563*s,1.055*side,.006,.104)
        frame.box(x-.19*s,1.363*side,.875,.021,.029,2.036,'oak')
        frame.box(x-.535*s,1.332*side,.089,.033,.932,.314,'ink')
        frame.box(x-.493*s,1.27*side,.159,.09,1,.036,'brass')
    assemble(frame,c)
    return c

def teaching(file):
    group=collection('22 · 南教学楼 · 首层推定',SC.collection)
    c=collection('教室与走廊',group);l=collection('照明与机位',group)
    identity=lambda p:tuple(p)
    cut_groups('S 南教学楼 ·',[(1.28,2.85,y-1.58,y+1.58,.71,4.18) for y in (10.7,31.7)],identity,lambda *a:a)
    for d in json.loads(file.read_text('utf8')):
        data=D.meshes.new(d['name'])
        data.from_pydata(d['verts'],[],d['faces'])
        palette={}
        for col in d['colors']:
            if col in palette:continue
            palette[col]=len(palette)
            glow=2.5 if col in ('fff6e1','f8f5df') else 0
            m=mat('class'+col,'教室 · '+col,col,.54,0,glow,glow)
            if '走廊窗' in d['name']:
                ng=m.node_tree
                tr=ng.nodes.new('ShaderNodeBsdfTransparent')
                tr.inputs[0].default_value=(.86,.96,.99,1)
                ng.links.new(tr.outputs[0],next(n for n in ng.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
            data.materials.append(m)
        data.polygons.foreach_set('material_index',[palette[k] for k in d['colors']])
        data.update();obj(c,d['name'],data)
    for j,title in enumerate(['普通教室','讨论教室','制图教室','研讨教室']):
        y=34-j*10.5
        for u in (-3.8,-8.34):
            for v in (2.2,5.18,8.1):
                area(l,'灯带补光',(u,y-v,3.984),(u,y-v,.86),107,2.74)
        for k in (2,7.25):area(l,'走廊补光',(.25,y-k,4.04),(.25,y-k,.96),106,2.53)
        camera(SC,94+j,title,(-1.687,y-9.694,2.407),(-6.514,y-3.511,2.01),18,c=l)

def campus(master):
    group=collection('20 · A5 四人间 · 替换旧样板',SC.collection)
    cams=collection('20.1 · 入户与住宿机位',group)
    archive=collection('21 · 旧样板 · 已停用',SC.collection)
    archive.hide_viewport=archive.hide_render=True
    for o in list(SC.objects):
        if o.type not in ('MESH','LIGHT'):continue
        if o.name.startswith(('四人间 ·','宿舍照明')):
            for c in list(o.users_collection):c.objects.unlink(o)
            archive.objects.link(o)
    p,q=CORE['buildings']['A5']['points'][5:7]
    yaw=atan2(q[1]-p[1],q[0]-p[0])
    tr=Matrix.Translation((*p,11.334)) @ Matrix.Rotation(yaw,4,'Z') @ Matrix.Translation((10.657,-7.3,0))
    F=lambda xyz:tuple(tr @ Vector(xyz))
    inv=tr.inverted()
    root=place(group,'A5 · 四人间实模〔共享原型〕',master,F((0,0,0)),yaw)
    root['位置说明']='沿用校园原样板的借位，真实室号、楼层与朝向未录入。'
    cut_groups('A5 · 内院阳台、竖格与百叶 5',[(-1.931,1.931,6.83,9.58,-.015,3.082)],lambda xyz:tuple(inv@xyz),lambda *a:F(a))
    # A closure strip under the old guard rail connects to the new balcony.
    mm=Mesh('阳台 · 立面侧封与局部收边')
    for side in (-1,1):
        mm.box(side*1.882,8.42,.12,2.154,.005,3.08,'oat')
    mm.box(2.181,7.302,.522,.146,.0,3.08,'cream')
    mm.box(.0,8.97,3.731,.425,.0,.128,'terr')
    closure=assemble(mm,group);closure.matrix_world=tr
    # Replace only the three old interior cameras' transforms.
    for nr,from0,to0 in [(41,(-.222,2.317,1.476),(.122,5.583,1.38)),(42,(-.18,6.69,1.53),(.81,8.171,1.103)),(82,(-.084,6.854,1.475),(.14,3.069,1.3))]:
        o=next(t.camera for t in SC.timeline_markers if t.frame==nr)
        line_of_sight(o,F(from0),F(to0));o.data.lens=16
    for j,(title,pos,target,lens) in enumerate([
        ('A5 · 四人间',(-.222,2.317,1.476),(.122,5.583,1.38),15.7),
        ('A5 · 玄关盥洗',(-.15,3.25,1.59),(-.24,.54,1.202),19),
        ('A5 · 卧室回望',(-.084,6.854,1.475),(.14,3.069,1.3),16),
        ('A5 · 阳台家务',(.203,7.724,1.57),(1.426,8.103,.835),17)]):
        camera(SC,90+j,title,F(pos),F(target),lens,c=cams)

def styles(masters,cuts):
    # These scenes link the same source collections, allowing object-level edits.
    for n,name in ((4,'四人间 · 原型'),(2,'双人间 · 推定'),(1,'单人间 · 推定')):
        s=study(name,.18 if night else 1.2)
        s.collection.children.link(masters[n])
        camera(s,1,'书桌与床铺',(-.211,2.335,1.479),(.092,5.703,1.376),15.8)
        camera(s,2,'入户盥洗',(-.15,3.25,1.59),(-.24,.54,1.202),19)
        camera(s,3,'向内回望',(-.084,6.854,1.475),(.14,3.069,1.3),16)
        camera(s,4,'洗衣阳台',(.203,7.724,1.57),(1.426,8.103,.835),17)
    s=study('户型对比 · 由左至右四、双、单',.74)
    base=Mesh('展台 · 户型对照');base.box(0,4.43,700,600,-.542,.246,'slate')
    for x,n in ((-4.332,4),(0,2),(4.332,1)):
        place(s.collection,f'{n} 床 · 空间剖视',cuts[n],(x,0,0))
        base.box(x,4.296,3.87,8.914,-.292,.165,'jade')
        base.box(x,4.296,3.899,8.928,-.163,.022,'brass')
        for j in range(n):
            base.box(x+(j-(n-1)/2)*.136,-.449,.097,.168,-.289,.018,'ochre')
    assemble(base,s.collection)
    area(s.collection,'天光',(-5,1,13),(.3,5,0),1833,8)
    area(s.collection,'天光补光',(7,5,10),(0,4,.4),937,6,(.84,.945,1))
    camera(s,1,'三种户型',(0,1,22),(0,4.24,0),ortho=16.84)
    camera(s,2,'垂直俯瞰',(0,4.25,22),(0,4.251,0),ortho=16.84)
    levels={};hall=furnishing()
    rooms={n:merged_room(cuts[n],n) for n in cuts}
    overview={n:cloud_unit(n) for n in rooms}
    for count in (12,19):
        layer=level(count,rooms,hall)
        scene=study(f'{count} 间 · 宿舍标准层',.8)
        scene.collection.children.link(layer)
        span=EDGE+((count+1)//2)*SCALE
        x=span*.5-1
        overhead(scene,span)
        levels[count]=level(count,overview,hall)
        base=Mesh('剖面底座')
        base.box(x,0,700,700,-.58,.325,'slate')
        base.box(x,0,span+2.15,20.624,-.24,.086,'jade')
        assemble(base,scene.collection)
        area(scene.collection,'天光',(x-6,-5,21),(x,0,0),5623,14)
        area(scene.collection,'天光补光',(x+8,12,18),(x,0,0),2516,10,(.84,.945,1))
        camera(scene,1,'标准层剖面',(x-1.36,-14.16,36),(x,0,0),ortho=max(37.78,span+6.728))
        camera(scene,2,'共享厨房',(1.081,-1.605,2.061),(2.339,-4.868,.999),20)
        camera(scene,3,'电梯厅',(4.402,.09,1.584),(-.088,-.432,1.387),18)
        camera(scene,4,'走道',(.825,-.327,1.537),(9.7,.388,1.223),21)
    # Keep away from the non-surveyed campus exterior. Share one level with each identical floor.
    s=study('全校宿舍 · 分层示意',.85)
    rooms=0
    for i,code in enumerate(CODES):
        c=collection(code+' · 分层推演',s.collection)
        pts=CORE['buildings'][code]['points']
        p,q=max(zip(pts,pts[1:]+pts[:1]),key=lambda z:(z[0][0]-z[1][0])**2+(z[0][1]-z[1][1])**2)
        yaw=atan2(q[1]-p[1],q[0]-p[0])
        count=19 if code=='A8' else 12
        off=(EDGE+SCALE*((count+1)//2))*.5-1
        x=sum(v[0] for v in pts)/len(pts)-off*cos(yaw)
        y=sum(v[1] for v in pts)/len(pts)-off*sin(yaw)
        place(c,code+' · 首层电梯与公厨定位',hall,(x,y,.44),yaw)
        for j in range(5):
            o=place(c,f'{code} · {j+2} 层 · {count} 间',levels[count],(x,y,FIRST+j*STEP),yaw)
            o['房间数']=count;o['楼层']=j+2;o['楼栋']=code
            rooms+=count
    s['房间总数']=rooms
    assert rooms==1235
    camera(s,1,'生活区分层',(166,-610,930),(4,246,0),ortho=842)
    camera(s,2,'A 区',(237,-136,252),(235,78,0),ortho=349)
    camera(s,3,'B 区',(-192,-153,249),(-201,78,0),ortho=401)
    camera(s,4,'C 区',(-171,84,316),(-196,395,0),ortho=436)
    print('LAYOUT',len(CODES),'buildings, 100 upper floors,',rooms,'rooms',flush=True)

NOTES="""宿舍与教室 05

校园时间轴第 90–93 帧看 A5 四人间、双盆、床位和阳台，94–97 看南教学楼四个教室。
按数字键盘 0 进出摄像机视角，按 F12 渲染。主校园使用原 A5 样板所在位置，未绑定真人、房号或实际住宿层。
场景下拉菜单可切到「四人间 · 原型」「双人间 · 推定」「单人间 · 推定」。局部构件为可编辑的共享数据，改动前按需单独复制。
「户型对比」第 1 帧斜俯视，2 帧平面。户型依次为四、双、单；双人撤掉一侧上下床桌，单人保留一张低床。
「12 间」「19 间」各有四个机位，分别是楼层、厨房、电梯和走道。机位 1 自动隐藏公共顶棚，2 至 4 显示。右侧厨房、电梯、休闲区及镜像均为示例。
「全校宿舍」是独立分层空间，沿原 20 栋建筑中心和长边投放，全区浏览采用轻量网格；首层仅标示电梯与厨房。这些示意空间不对应实测平面，未强套外墙。改动单间精模后请重新生成标准层合并网格。
房数为 A8 每层 19 个演示，其余 12 个，每栋 2 至 6 层，共 1235 个示意单元。楼型、分配、家具及朝向仍待核，不对应真实住宿安排。
门与升降的交互仅在游戏中实现。Blender 工程展示静态状态。"""

def main():
    SC.name='南粤校园 · '+('夜景' if night else '日景')+' · 宿舍与教室 05'
    palette()
    print('APPEND',room_path.name,flush=True)
    masters,cuts=import_rooms()
    print('ROOMS',[(n,len(c.all_objects)) for n,c in masters.items()],flush=True)
    campus(masters[4])
    if len(args)>2:teaching(Path(args[2]))
    styles(masters,cuts)
    D.texts.new('从这里开始 · 宿舍与教室 05').write(NOTES)
    SC.frame_set(90)
    SC.camera=next(m.camera for m in SC.timeline_markers if m.frame==90)
    for screen in D.screens:
        for a in screen.areas:
            if a.type!='VIEW_3D':continue
            v=a.spaces.active;v.overlay.show_overlays=False
            v.clip_start=.015;v.clip_end=3200
            v.shading.color_type='TEXTURE';v.shading.light='STUDIO'
            v.shading.show_cavity=True;v.shading.cavity_type='BOTH'
            v.region_3d.view_perspective='CAMERA'
            v.region_3d.view_camera_zoom=8
            v.region_3d.view_location=SC.camera.location
            v.region_3d.view_distance=4
    output.parent.mkdir(parents=True,exist_ok=True)
    bpy.context.preferences.filepaths.save_version=0
    assert output.resolve() not in (Path(D.filepath).resolve(),room_path.resolve())
    assert not any(o.library for o in D.objects)
    assert all(i.packed_file or i.source!='FILE' for i in D.images)
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
    print('SAVED',output.name,flush=True)

if __name__=='__main__':main()
