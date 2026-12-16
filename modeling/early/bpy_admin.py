"""Administration forecourt, calibrated to field-path.js and IMG_6817 frames
330, 335 and 340. Stone joints, entrance fittings and ball spacing estimated.
The table of offsets is in the portal's frontage/depth coordinate system.
"""
from math import cos,sin,pi
import bpy
from bpy_facade import _Members, _world

C,S=cos(.91),sin(.91)


def _at(u,d,h):
    return 845+u*C+d*S,654.83-u*S+d*C,h


def _bollard(mesh,u):
    # Profile of the two stone plinth rings and the cut sphere.
    rings=[(.144,.221),(.144,.254),(.131,.267),(.129,.288),(.091,.30)]
    rings.extend((.164*cos(q*.2),.43+.164*sin(q*.2)) for q in range(-5,8))
    start=len(mesh.vertices)
    for r,h in rings:
        for j in range(16):
            a=j*pi/8
            mesh.vertices.append(mesh.transform @ _world(_at(u+r*cos(a),7.765+r*sin(a),h)))
    for i in range(len(rings)-1):
        k=start+i*16
        for j in range(16):
            a,b=k+j,k+(j+1)%16
            mesh.faces.append((a,a+16,b+16,b))
            mesh.slots.append(4)
    mesh.faces.append(tuple(start+j for j in range(16)))
    mesh.faces.append(tuple(len(mesh.vertices)-j-1 for j in range(16)))
    mesh.slots.extend([4,4])


def enhance_admin(scene):
    host=next(o for o in scene.objects if o.get('id')=='ADM')
    mats=[]
    for label,rgb,metal,rgh in [
        ('暖灰花岗岩',(.46,.442,.403),.03,.68),
        ('踏步',(.345,.341,.312),.04,.51),
        ('深色铝框',(.05,.067,.081),.64,.28),
        ('门把手',(.56,.576,.577),.69,.28),
        ('石球',(.414,.406,.386),.09,.41),
        ('中空玻璃',(.103,.179,.203),.23,.146),
        ('室内反光',(.186,.23,.231),.21,.212)]:
        mat=bpy.data.materials.new('行政前庭 · '+label)
        mat.diffuse_color=(*rgb,1)
        if not mat.node_tree:mat.use_nodes=True
        bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value=mat.diffuse_color
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['Roughness'].default_value=rgh
        if label=='室内反光':
            bs.inputs['Emission Color'].default_value=(.72,.77,.73,1)
            bs.inputs['Emission Strength'].default_value=.128
        mats.append(mat)
    mesh=_Members(host,mats)
    def box(u,d,h,w,t,z,slot):
        mesh.add(_at(u-w/2,d,h),_at(u+w/2,d,h),t,z,slot)
    # Continuous paved run towards the existing path, slight tonal variation.
    # The north end stops west of the creek and clear of the bridge deck.
    box(-2.2,4.03,.083,20.28,8.28,.252,1)
    for j in range(14):
        for i in range(26):
            box(-11.95+.78*i,.235+.585*j,.213,.769,.575,.025,
                1 if j==13 or i in (0,25) else 0)
    for i in range(-8,6):
        if abs(i)>1:
            _bollard(mesh,1.45*i)
    # Two low risers and dark inset nosing strips as seen in the curved approach.
    for d,h,depth in ((1.024,.422,1.19),(1.821,.324,.414)):
        box(.0,d,h-.108,14.94,depth,.216,1)
        for j in range(18):
            box((j-8.5)*.83,d,h,.822,depth-.01,.019,0)
        box(0,d+depth*.5-.065,h+.012,14.89,.026,.006,2)
        box(0,d+depth*.5,h-.052,14.91,.012,.048,2)
    # Opaque reflective panes over the solid lobby shell. Leave sign intact.
    def pane(x,d,h,w,t,z,k):
        box(x,d+.61,h,w,t,z,k)
    for j in range(-5,5):
        x=(j+.5)*.905
        pane(x,.417,1.431,.84,.021,1.995,5)
        pane(x,.448,2.144,.83,.012,.508,6 if j in (-4,-1,2,3) else 5)
        if j not in (-1,0):
            pane(x+.137,.449,1.197,.034,.019,1.414,3)
        if j in (-4,2,3):
            pane(x-.107,.442,1.212,.337,.018,1.278,6)
        pane(x,.459,1.188,.835,.016,.042,3)
    for j in range(-5,6):
        pane(j*.905,.458,1.45,.04,.055,2.013,2)
    for h in (.485,1.908,2.393):
        pane(0,.471,h,9.056,.052,.047,2)
    for side in (-1,1):
        pane(side*.115,.535,1.171,.032,.037,.742,3)
        for h in (.88,1.462):
            pane(side*.115,.482,h,.035,.111,.033,3)
        box(side*4.695,1.86,.48,.445,.599,.17,1)
        box(side*4.69,1.86,2.398,.468,.627,.107,1)
        box(side*4.96,2.322,3.133,.038,.131,.773,3)
    for h in (2.765,3.521):
        box(0,2.348,h,9.95,.125,.026,3)
    box(0,1.36,.44,2.31,.446,.017,2)
    for i in range(10):
        box(0,1.179+.041*i,.451,2.269,.017,.008,1)
    mesh.finish()
    obj=host.children[-1]
    if obj.data and obj.data.name.startswith(host.name+' · 窗框'):
        obj.name=obj.data.name='行政服务中心 · 前庭与门厅'
        for poly in obj.data.polygons:
            if poly.material_index==4:poly.use_smooth=True
    count=sum(len(f)-2 for f in mesh.faces)
    print('Admin detail',count,'triangles')
    return count


