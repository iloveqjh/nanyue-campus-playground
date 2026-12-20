"""Patch the 97-camera dorm05 campus, leaving the other seven scenes untouched.

blender -b SOURCE.blend --python-exit-code 1 --python dorm05_bridge.py -- NEW.blend
The route through the existing ADM facade is a design study, not a survey.
"""
from pathlib import Path
import sys
import bpy
from mathutils import Vector
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from kit import SC,Mesh,layer,mat,grain
from library import cut_groups

dst=Path(sys.argv[sys.argv.index('--')+1]).resolve()
if dst.exists():raise FileExistsError(dst)
assert SC.name.startswith('南粤校园') and SC.frame_end==97 and len(SC.timeline_markers)==97
night='夜景' in SC.name
cy=-105.6
before=[(item.frame,item.camera.name) for item in SC.timeline_markers]
old=SC.camera
group=layer('zidu','22 · 自度桥西端 · 架空步道',None,'桥头至行政楼另一侧的走行方案。位置、尺度、坡度与外观均属推演。')
# Center-line first hit was the projecting pier at x=-30.36, ahead of the glass.
cut_groups('ADM 行政服务中心 ·',[(-50.9,-29.8,cy-2.84,cy+2.84,.68,4.12)],tuple,lambda *p:p)

for key,label,hexval in [
    ('ivory','米白粉墙','eaddc6'),('shell','廊顶','f3f0e6'),('stone','亚光地砖','d8d2c6'),
    ('oak','暖色木格','a06643'),('bronze','阳极氧化铝','725446'),('trim','砖色收边','9e503b'),
    ('iron','手扶栏杆','485a5c'),('green','墨青色釉砖','316060'),('seam','砖缝','9e9b92')]:
    m=mat('zd'+key,'桥廊 · '+label,hexval,.47 if key in ('iron','bronze') else .72,.33 if key in ('iron','bronze') else 0)
    if key=='stone':grain(m,'cfc8bb','e2dbca',21,.003,.15)
    if key=='oak':grain(m,'8f5537','b07950',18,.002,.12)
m=mat('zdlamp','廊顶灯光','ffead0')
bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
bs.inputs['Emission Color'].default_value=m.diffuse_color
bs.inputs['Emission Strength'].default_value=5 if night else 2.8

def height(x):
    return .76+min(10,max(0,x+41.35))*.065

def ribbon(me,x0,x1,y,w,dz,h,key):
    a=height(x0)+dz
    b=height(x1)+dz
    me.cross([(x0,a-h),(x1,b-h),(x1,b),(x0,a)],cy+y,w,'zd'+key)

def make(label):
    return Mesh('自度桥西 · '+label,'zidu')

floor=make('西行缓坡、平台和庭前台阶')
segments=[(-50.5,-41.35),(-41.35,-31.35)]
for a,b in segments:
    ribbon(floor,a,b,0,5.59,0,.22,'stone')
    for i in (-1,1):
        ribbon(floor,a,b,i*2.265,.12,.005,.01,'green')
        ribbon(floor,a,b,i*2.155,.037,.006,.01,'trim')
        for y in (.45,1.35):
            ribbon(floor,a,b,i*y,.009,.002,.004,'seam')
    for j in range(11):
        x=a+(b-a)*j/11
        floor.box(x,cy,.009,5.35,height(x)-.002,.005,'zdseam')
for j in range(4):
    x=-50.75-.5*j
    top=.76-.1425*j
    floor.box(x,cy,.5,5.6,.018,top-.018,'zdstone')
    floor.box(x-.218,cy,.046,5.41,top-.004,.008,'zdbronze')
floor.box(-54.25,cy,3.5,7.65,.015,.165,'zdstone')
for j in range(5):floor.box(-52.53-j*.694,cy,.014,7.6,.179,.004,'zdseam')
floor.build()

# Leave the next pair of structural knees in place and open just the last railing bay.
openings=[(-31.32,-28.05,cy-3.69,cy-2.631,1.411,3.8),(-31.32,-28.05,cy+2.631,cy+3.69,1.411,3.8)]
cut_groups('自度桥 ·',openings,tuple,lambda *p:p)
cut_groups('ADM 行政服务中心 ·',[(-31.32,-28.05,cy-7.8,cy+7.8,.28,3.8)],tuple,lambda *p:p)
cut_groups('南溪 · 自度桥驳岸与水生植物',[(-30.93,-28.43,-136,-69,.168,1.8)],tuple,lambda *p:p)
paths=make('桥头两侧下行梯与河畔小路')
sx=-29.68
paths.box(sx,-102.5,2.5,67,.02,.15,'zdstone')
for j in range(56):
    paths.box(sx,-135.8+1.206*j,2.493,.012,.169,.003,'zdseam')
for side in (-1,1):
    paths.box(sx+1.213*side,-102.5,.072,67,.155,.025,'zdgreen')
    paths.box(sx,cy+3.625*side,3.26,1.25,.088,1.322,'zdstone')
    for j in range(8):
        y=cy+(4.25+.43*(j+.5))*side
        z=1.41-.155*(j+1)
        paths.box(sx,y,3.26,.43,.056,z-.056,'zdstone')
        paths.box(sx,y+.176*side,3.081,.037,z-.004,.008,'zdbronze')
    for t in (-1,1):
        x=sx+1.553*t
        for j in range(5):
            y=cy+side*(4.136+.812*j)
            paths.pole(x,y,.032,.161,2.157-.293*j,'zdiron')
        paths.pole(x,cy+side*3.035,.032,1.348,.97,'zdiron')
        for height_off in (0,.42):
            paths.tube((x,cy+side*3.035,2.318-height_off),(x,cy+side*4.136,2.318-height_off),.038,'zdiron',14)
            paths.tube((x,cy+side*4.136,2.318-height_off),(x,cy+side*7.384,1.146-height_off),.038,'zdiron',14)
paths.build()

walls=make('门套、墙裙和垂直木格')
rails=make('双侧扶手')
for i in (-1,1):
    y=cy+i*2.78
    walls.box(-40.925,y,19.15,.2,.36,3.75,'zdivory')
    for a,b in segments:
        ribbon(walls,a,b,i*2.663,.04,.204,.21,'green')
        ribbon(walls,a,b,i*2.658,.028,1.035,.036,'bronze')
        rails.tube((a,cy+i*2.495,height(a)+.911),(b,cy+i*2.495,height(b)+.911),.038,'zdiron',16)
        for j in range(7):
            x=a+.19+(b-a-.38)*j/6
            z=height(x)+.911
            rails.tube((x,y,z-.11),(x,cy+i*2.495,z-.11),.024,'zdiron',10)
            rails.pole(x,cy+i*2.495,.024,z-.11,.11,'zdiron',10)
    for j in range(7):
        x=-32.135-2.91*j
        z=height(x)+1.113
        walls.box(x,y-i*.112,1.27,.039,z,3.965-z,'zdbronze')
        for k in range(-4,5):
            walls.box(x+k*.143,y-i*.16,.077,.081,z,3.964-z,'zdoak')
    for end,facing in [(-31.35,1),(-50.5,-1)]:
        walls.box(end-.21*facing,y,.66,.465,.365,3.848,'zdtrim')
        walls.box(end+.124*facing,y,.07,.397,.391,3.721,'zdoak')
    for j in range(5):
        x=-50.5-.5*j
        rails.pole(x,cy+2.69*i,.028,.14,1.529-.1425*j,'zdiron')
    rails.tube((-50.5,cy+2.69*i,1.669),(-52.5,cy+2.69*i,1.099),.039,'zdiron',16)
for end in (-31.29,-50.56):
    walls.box(end,cy, .514,6.07,3.931,.313,'zdtrim')
    walls.box(end,cy, .554,6.107,4.204,.072,'zdbronze')
# Cap clipped projecting pier ends and tie each head to its cover.
for x,w in ((-30.83,1.586),(-50.28,1.352)):
    walls.box(x,cy,w,6.21,4.088,.276,'zdbronze')
    walls.box(x,cy,w+.018,6.23,4.058,.034,'zdoak')
walls.build()
rails.build()
ceiling=make('浅色廊顶与嵌灯')
ceiling.box(-40.925,cy,19.15,5.65,3.974,.159,'zdshell')
for i in (-1,1):
    ceiling.box(-40.925,cy+i*2.338,19.13,.114,3.94,.044,'zdbronze')
    ceiling.box(-40.925,cy+i*2.338,19.13,.05,3.931,.013,'zdlamp')
for j in range(7):
    x=-32.135-2.91*j
    ceiling.box(x,cy,.286,5.279,3.921,.063,'zdoak')
    ceiling.box(x,cy,.167,2.67,3.911,.015,'zdbronze')
    ceiling.box(x,cy,.087,2.59,3.898,.021,'zdlamp')
    d=bpy.data.lights.new('自度桥西 · 廊灯','AREA')
    d.energy=88 if night else 135;d.shape='RECTANGLE'
    d.size=.61;d.size_y=2.62;d.color=(1,.825,.638)
    ob=bpy.data.objects.new(d.name,d);group.objects.link(ob)
    ob.location=(x,cy,3.866)
ceiling.build()

def view(no,label,pos,look,lens):
    name=f'{no} · 自度桥西 · {label}'
    cam=bpy.data.cameras.new(name)
    cam.lens=lens;cam.clip_start=.025;cam.clip_end=3200;cam.display_size=.12
    ob=bpy.data.objects.new(name,cam);group.objects.link(ob)
    ob.location=pos;ob.rotation_euler=(Vector(look)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    SC.timeline_markers.new(name,frame=no).camera=ob

view(98,'从桥面向西',(-26.71,cy+.51,2.99),(-37.2,cy,2.42),24)
view(99,'从庭前回望',(-56.15,cy-1.05,1.93),(-48.5,cy+.21,2.42),21)
SC.frame_end=99
SC.frame_set(90)
SC.camera=old
assert all(pair in [(m.frame,m.camera.name) for m in SC.timeline_markers] for pair in before)
dg=bpy.context.evaluated_depsgraph_get()
for y in (-2,-1,0,1,2):
    for z in (1.6,2.6,3.35):
        ok,p,n,idx,o,m=SC.ray_cast(dg,Vector((-28,cy+y,z)),Vector((-1,0,0)),distance=27)
        assert not ok,(p,o.name if o else '')
for x in (-30.38,-29.68,-28.99):
    for z in (1.61,2.4,3.05):
        ok,p,n,idx,o,m=SC.ray_cast(dg,Vector((x,cy-8,z)),Vector((0,1,0)),distance=16)
        assert not ok,(p,o.name if o else '')
for x in (-30,-32,-36.35,-40,-41.35,-46,-50.25,-50.75,-51.25,-51.75,-52.25,-54.55):
    ok,p,n,idx,o,m=SC.ray_cast(dg,Vector((x,cy,2.55)),Vector((0,0,-1)),distance=3)
    print('SURFACE',x,p.z,o.name if o else None)
    expected=height(x) if x>=-50.5 else .18 if x<-52.5 else .76-.1425*int((-x-50.5)*2)
    assert ok and abs(p.z-expected)<.039,(x,p.z,expected)
print('PASS 24 transverse-clearance checks and 12 deck heights')
bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)
