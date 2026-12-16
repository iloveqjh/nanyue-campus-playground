"""A1/A5 entrances. References IMG_6817 00:04–16 and IMG_6818 11:40–12:05.
Portal positions follow field-life.js. Fine joinery, colours, fittings and
opaque bands are estimates. No invented shop names or notices are added.
"""
import json
from math import hypot
from pathlib import Path
import bpy
from bpy_facade import _Members

METAL, DARK, BRASS, FROST, RED, COOL, GLASS, WARM, MAT, BLUE = range(10)


def _palette():
    result=[]
    for name,col,metal,rough,trans in [
        ('不锈钢',(.53,.59,.61),.72,.24,0),
        ('深色铝框',(.042,.057,.068),.5,.33,0),
        ('拉丝铜',(.47,.311,.135),.61,.32,0),
        ('磨砂膜',(.57,.63,.64),.09,.47,.34),
        ('烤漆红',(.406,.025,.021),.28,.36,0),
        ('侧窗',(.125,.184,.223),.24,.17,.38),
        ('玻璃',(.209,.31,.37),.26,.145,.72),
        ('暖色衬板',(.63,.411,.216),.12,.43,.37),
        ('地垫',(.077,.084,.093),.01,.89,0),
        ('告示栏',(.043,.137,.27),.21,.46,0)]:
        m=bpy.data.materials.new('公寓细部 · '+name)
        m.diffuse_color=(*col,1)
        if not m.node_tree:
            m.use_nodes=True
        tree=m.node_tree
        bs=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value=m.diffuse_color
        bs.inputs['Metallic'].default_value=metal
        bs.inputs['Roughness'].default_value=rough
        if trans:
            out=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
            mix=tree.nodes.new('ShaderNodeMixShader')
            mix.inputs[0].default_value=trans
            clear=tree.nodes.new('ShaderNodeBsdfTransparent')
            tree.links.new(bs.outputs[0],mix.inputs[1])
            tree.links.new(clear.outputs[0],mix.inputs[2])
            tree.links.new(mix.outputs[0],out.inputs[0])
        result.append(m)
    return result


def _detail(m,b):
    one=b['id']=='A1'
    edge=3 if one else 0
    end,start=b['points'][edge:edge+2]
    dx,dz=end[0]-start[0],end[1]-start[1]
    l=hypot(dx,dz)
    def p(x,d,h):
        return (start[0]+dx*(.5+x/l)-dz*d/l,start[1]+dz*(.5+x/l)+dx*d/l,h)
    def box(x,d,y,w,t,h,k):
        m.add(p(x-w/2,d,y),p(x+w/2,d,y),t,h,k)
    x=l*(.31 if one else -.308)
    w=4.18 if one else 4.82
    bay=w/6
    # Glazing behind the original mullions and over the existing luminous wall.
    for j in range(-3,3):
        a=x+(j+.5)*bay
        side=abs(j+.5)>1
        box(a,.177,1.263,bay-.045,.012,1.5,COOL if side and one else GLASS)
        box(a,.183,2.188,bay-.052,.012,.207,GLASS)
        box(a,.206,.578,bay-.057,.048,.101,METAL)
        box(a,.231,1.249,bay-.05,.013,.102,DARK if one else FROST)
        box(a,.231,1.159,bay-.05,.013,.021,METAL)
        if side:
            box(a,.165,.806,bay-.06,.018,.344,FROST)
            box(a-.09,.15,1.824,bay*.56,.015,.24,WARM)
        for s in (-1,1):
            box(a+s*(bay*.5-.039),.251,1.27,.012,.025,1.497,METAL)
    # Dual central pulls on brackets. Keep original outer oak grips visible.
    for s in (-1,1):
        for h in (.945,1.568):
            box(x+s*.085,.321,h,.034,.139,.034,DARK)
        box(x+s*.085,.391,1.253,.035,.033,.741,METAL)
        box(x+s*.085,.393,1.255,.037,.034,.305,BRASS)
        box(x+s*bay,.314,1.244,.047,.029,.476,METAL)
        for h in (.703,1.834):
            box(x+s*(bay-.034),.282,h,.076,.045,.081,METAL)
        box(x+s*(w/2-.235),.847,.517,.038,1.44,.09,DARK)
    box(x,.86,.479,2*bay+.355,.753,.016,MAT)
    for i in range(12):
        box(x,.545+i*.057,.488,2*bay+.28,.019,.005,DARK)
    for i in range(3):
        box(x,2.037-i*.225,.114+.116*(i+1),w-.494,.035,.011,DARK)
    for s in (-1,1):
        box(x+s*w*.5,1.717,.375,.463,.055,.319,DARK)
    # Small notice holder alongside the doorway, no fabricated text.
    a=x+2.45*bay
    box(a,.267,1.53,.315,.028,.372,METAL)
    box(a,.284,1.53,.299,.008,.355,FROST)
    box(a,.293,1.672,.299,.009,.065,BLUE)
    for i in range(4):
        box(a-.017,.296,1.57-i*.038,.194,.007,.008,DARK)
    # Ground-floor glazing, gaskets, and continuous soffit trim.
    for j in range(28):
        a=(j-13.5)*l/28
        if abs(a-x)<w/2+.34 or (one and abs(a+.24)<2.85):
            continue
        box(a,.142,1.861,l/28-.058,.057,.043,DARK)
        box(a,.142,.549,l/28-.058,.057,.074,DARK)
        box(a,.123,1.123,l/28-.066,.014,.052,FROST)
    for left,right in [(-l/2,x-w/2-.24),(x+w/2+.24,l/2)]:
        box((left+right)/2,.379,2.214,right-left,.043,.037,METAL)
        box((left+right)/2,.4,2.767,right-left,.079,.047,DARK)
    # Frame and latch the recessed dormitory windows above each portal.
    for k in range(1,b['floors']):
        y=2.8+(k-1)*2.06
        for j in range(5):
            mid=(j-2)*l/5
            if not one and j<2:
                for s in (-1,1):
                    a=mid+s*.235*l/5
                    for t in (-1,0,1):
                        box(a+t*.16*l/5,1.565,y+.965,.033,.043,1.213,DARK)
                    for z in (.36,1.57):
                        box(a,1.57,y+z,.32*l/5,.051,.035,DARK)
                continue
            for t in (-1,0,1):
                box(mid-1+t*.46,.233,y+1.085,.033,.046,.907,DARK)
            for z in (.64,1.33,1.53):
                box(mid-1,.244,y+z,.945,.052,.038,DARK)
            box(mid+.03,.256,y+1.664,.797,.057,.047,DARK)
            box(mid-.21,.291,y+.87,.112,.048,.027,METAL)
    if one:
        a=-.24
        for j in range(6):
            u=a+(j-2.5)*5.15/6
            for y,h in ((.895,.677),(1.71,.508)):
                box(u,.298,y,.782,.011,h,FROST)
            box(u,.359,1.306,.793,.014,.023,RED)
            box(u,.343,.6,.796,.018,.078,METAL)
            box(u,.321,2.102,.779,.028,.074,COOL)
        for s in (-1,1):
            box(a+s*.092,.428,1.092,.034,.039,.519,METAL)
            for z in (.871,1.315):
                box(a+s*.092,.36,z,.03,.15,.035,DARK)
        for z in (2.191,2.744):
            box(a,.594,z,5.17,.033,.033,RED)
        box(a,.42,2.147,5.14,.174,.05,DARK)


def enhance_entries(scene):
    data=json.loads((Path(__file__).parent/'zones'/'A.json').read_text(encoding='utf-8-sig'))
    hosts={o.get('id'):o for o in scene.objects if 'id' in o}
    mats=_palette()
    total=0
    for b in data:
        if b['id'] in ('A1','A5'):
            mesh=_Members(hosts[b['id']],mats)
            _detail(mesh,b)
            total+=mesh.finish()
    print('Entry details',total,'triangles')
    return total
