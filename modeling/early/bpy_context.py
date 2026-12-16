"""Stylised distant tree lines and ridges. The whole collection can be hidden."""
from math import sin,cos,tau
from random import Random
import bpy
from bpy_trees import Batch,material
from bpy_finishes import rgba
from bpy_garden import world

def context(scene,night):
    dest=bpy.data.collections.new('06 · 远景示意（可隐藏）')
    scene.collection.children.link(dest)
    dest['说明']='作为视线尽头的景观衬托，位置和样式不代表校外实测地形。'
    rand=Random(731)
    def new_mesh(name):
        o=bpy.data.objects.new(name,bpy.data.meshes.new(name))
        dest.objects.link(o)
        return o
    # Keep the far ridgelines outside the map. Haze and small irregularities break up the horizon.
    for k,(radius,hexday,hexnight) in enumerate([(1770,'b4c5d1','172236'),(1450,'93abb6','121d2a'),(1140,'6d8686','0c151d')]):
        col=rgba(hexnight if night else hexday)
        m=bpy.data.materials.new('远山 · '+str(k+1))
        if not m.node_tree:m.use_nodes=True
        m.diffuse_color=col
        bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value=(0,0,0,1)
        bs.inputs['Specular IOR Level'].default_value=0.
        bs.inputs['Emission Color'].default_value=col
        bs.inputs['Emission Strength'].default_value=.65 if night else 1.26
        mesh=Batch([m])
        n=2048
        phase=rand.random()*tau
        for i in range(n):
            a=tau*i/n
            j=a+phase
            h=radius*(.103-.029*k+.023*sin(j*4)+.015*sin(j*9)+.009*sin(j*20)+.005*sin(j*39)
                      +.0024*cos(j*76)+.0013*cos(j*159)+.0008*sin(j*411)+rand.uniform(-.00068,.00071))
            x,y=radius*cos(a),radius*sin(a)
            mesh.verts.extend([(x,y,-130),(x,y,max(h,5))])
            t,l=2*i,2*((i+1)%n)
            mesh.faces.append((t,t+1,l+1,l));mesh.colors.append(0)
        ob=new_mesh('远山')
        mesh.replace(ob,'远山 · '+str(k+1),False)
        ob.visible_shadow=False
        ob.visible_diffuse=False
        ob.display_type='WIRE'
    belt=Batch([material('林缘 '+str(i+1),rgba(a)[:3],rgba(b)[:3],2.7) for i,(a,b) in enumerate(
        [('254633','608452'),('324f3a','95a865'),('354c3b','71904f'),('2d4838','658968')])])
    def group(x,z,r,h,ground=0):
        shade=rand.randrange(4)
        belt.cluster(rand,*world(x,z,h*.39+ground),r*1.65,h*1.21,shade)
        for k in range(3):
            a=k*tau/3+r
            belt.cluster(rand,*world(x+.73*r*cos(a),z+.73*r*sin(a),h*.53+ground),
                         r*1.05,h*rand.uniform(.62,.98),(shade+(k%2))%4)
    # Back of the road, without touching entrances or the parking places.
    for x0,x1,z0,z1,count in [(640,1060,758,765,295),(1097,1133,528,706,181),
                              (1107,1123,370,444,70),(875,1066,319,335,102)]:
        for i in range(count):
            x=rand.uniform(x0,x1)
            z=rand.uniform(z0,z1)
            group(x,z,rand.uniform(1.5,3.55),rand.uniform(3,7))
    # A few groups of low shrubs inside the reserved strips of the main avenue.
    for x in (880.94,891.06):
        for j in range(5):
            z=688+j*5.96
            for k in range(14):
                a=k*tau/14
                group(x+.84*cos(a),z+.85*sin(a),rand.uniform(.26,.46),rand.uniform(.22,.48),.36)
    belt.replace(new_mesh('林缘'),'林缘与树池 · 示意',True)

