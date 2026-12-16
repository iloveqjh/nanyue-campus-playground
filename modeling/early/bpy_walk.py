"""Walkway and entrance detail. All spacing and dimensions are visual estimates."""
from math import pi, sin,cos
from random import Random
import bpy
from bpy_garden import Batch,material
from bpy_trees import Batch as Trees

def streetscape(scene,night):
    rng=Random(516)
    dest=bpy.data.collections['02 · 道路、水系与地形']
    pale=bpy.data.materials['NY_c8c5bb']
    trim=material('暖灰路缘','ada592')
    metal=material('深灰铝条','525455')
    bulb=material('暖白灯管','fff0c8',3 if night else 0)
    edge=Batch('主入口与活动中心 · 步道和檐口',[pale,trim,metal,bulb])
    leaves=Trees([bpy.data.materials['绿植 · '+n] for n in ('苍绿','冬青','春梢','榄绿')])
    def hedge(x,z,h=.3,r=.33):
        a,b=(x-875)*1.65,(570-z)*1.65
        leaves.cluster(rng,a,b,h*1.32,r*1.66,h*1.72,rng.randrange(4),8)
    # The curved apron continues around the outside of the brick rotunda.
    for i in range(32):
        a=pi/2+i*pi/64
        b=a+pi/64
        def band(inner,outer,h,mat):
            edge.solid([(919.5+r*cos(t),654.5+r*sin(t)) for t,r in
                        [(a,inner),(a,outer),(b,outer),(b,inner)]],-.01,h,mat)
        band(10.75,13.55,.136,0)
        band(13.55,13.74,.15,1)
        if 12<=i<=18:continue
        for j in range(3):
            t=a+(b-a)*rng.random()
            r=rng.uniform(14.14,14.74)
            hedge(919.5+r*cos(t),654.5+r*sin(t),rng.uniform(.24,.42),.48)
    edge.box(922.95,666.67,6.91,2.99,-.015,.151,0)
    edge.box(907.35,650.25,2.82,8.53,-.018,.151,0)
    # Edge cap and fine joints. Radius follows the 28 chords of the source brick arc.
    def profile(i,r):
        a=i*pi/56
        return 919.5-r*cos(a),654.5+r*sin(a)
    for i in range(28):
        for r,w,y,h,m in [(9.53,.22,8.17,.054,1),(9.52,.21,3.562,.042,2),(9.48,.12,3.544,.019,3)]:
            edge.solid([profile(j,x) for j,x in [(i,r),(i,r-w),(i+1,r-w),(i+1,r)]],y,y+h,m)
        if i%4==0:
            edge.box(*profile(i,9.504),.016,.016,3.601,4.56,1)
    # Linear fittings in the beam grid above the raised court.
    for i in range(6):
        for z in (649.42,652.84):
            x=914.08+i*2.13
            edge.box(x,z,1.4,.126,3.483,.087,2)
            edge.box(x,z,1.315,.091,3.471,.014,3)
    # Trim, paired bearing caps and nail heads on the boarding of the covered bridge.
    # Fill the underside of the existing floating palm planter and edge of the forecourt.
    edge.disc(916,670,1.458,1.458,-.035,.186,1,40)
    edge.box(919,668,7.98,1.99,-.035,.119,1)
    edge.solid([(912.15,661.72),(915.33,664.70),(905.95,675.86),(900.42,675.86)],-.045,.175,0)
    for sign in (-1,1):
        edge.box(865.5,634+sign*1.66,18.97,.048,.856,.01,1)
        for j in range(76):
            edge.disc(856.125+.25*j,634+sign*1.54,.011,.011,.854,.859,2,7)
        for i in range(8):
            edge.box(857.19+i*2.375,634+sign*1.65,.34,.086,3.365,.032,1)
        for i in range(12):
            x=886+sign*7.82
            edge.box(x,686+i*4.57,.12,4.56,.165,.153,1)
        for i in range(80):
            z=686+i*.605
            hedge(886+sign*rng.uniform(16.15,16.75),z,rng.uniform(.24,.41),rng.uniform(.31,.55))
        # Light turf relief on the two islands. Do not introduce flowers in the centre lawn.
        for i in range(3850):
            x=886+sign*rng.uniform(.005,6.52)
            z=rng.uniform(727.57,740.44) if i%3==0 else rng.uniform(683.14,712.98)
            a=rng.random()*pi
            u,v=.007*cos(a),.007*sin(a)
            h=rng.uniform(.014,.032)
            tri=[((X-875)*1.65,(570-Z)*1.65,H*1.65) for X,Z,H in
                 [(x-u,z-v,.372),(x+u,z+v,.372),(x-1.3*v,z+1.3*u,.375+h)]]
            leaves.add(tri,[(0,1,2)],rng.choice((2,2,3)))
    edge.link(dest)
    pocket=bpy.data.objects.new('入口绿篱',bpy.data.meshes.new('绿篱'))
    dest.objects.link(pocket)
    leaves.replace(pocket,'广场与主轴绿篱 · 示意',True)

