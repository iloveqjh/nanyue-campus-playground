"""Night presentation variant of the same glTF geometry. All locations are in map units."""
import bpy
from mathutils import Vector

def local(p):
    return Vector((p[0]-875,570-p[2],p[1]))*1.65

def illuminate(scene,sun,ramp):
    scene.name='南粤学院 · 校园夜景 0.3'
    scene.view_settings.exposure=.8
    scene.render.filepath='//Nanyue-night.png'
    sun.energy=.19
    sun.color=(.47,.63,1)
    ramp.color_ramp.elements[0].color=(.045,.069,.139,1)
    ramp.color_ramp.elements[1].color=(.009,.022,.064,1)
    emission={
        'ffe3a6':((1,.68,.32,1),4.6),
        'ffcc78':((1,.55,.19,1),9.5),
        'ffedc9':((1,.799,.58,1),2.21),
        'effaff':((1,.933,.81,1),4.2),
        'e0d8be':((1,.881,.634,1),.62),
    }
    for m in bpy.data.materials:
        if m.node_tree is None:
            continue
        bs=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
        if not bs:
            continue
        key=m.name.split('.')[0].removeprefix('NY_')
        if key in emission:
            col,strength=emission[key]
            bs.inputs['Emission Color'].default_value=col
            bs.inputs['Emission Strength'].default_value=strength
        if m.name.startswith('窗玻璃'):
            bs.inputs['Emission Color'].default_value=(.095,.116,.152,1)
            bs.inputs['Emission Strength'].default_value=.24
    lights=bpy.data.collections.new('05 · 夜景照明')
    scene.collection.children.link(lights)
    amber=(1,.65,.324)
    warm=(1,.79,.54)
    neutral=(.895,.956,1)
    def lamp(name,location,energy,color,rad,target=None):
        kind='AREA' if target else 'POINT'
        data=bpy.data.lights.new(name,type=kind)
        data.energy=energy
        data.color=color
        ob=bpy.data.objects.new(name,data)
        ob.location=local(location)
        lights.objects.link(ob)
        if target:
            data.shape='DISK'
            data.size=rad
            ob.rotation_euler=(local(target)-ob.location).to_track_quat('-Z','Y').to_euler()
        else:
            data.shadow_soft_size=rad
    for x,z in [(960,526),(982,541),(997,535),(1007,517),(907,640),(904,661),(840,666),(854,654),(871,650),(877,569),(798,499)]:
        lamp('沿街灯',(x,3.75,z),460,neutral,1.14)
    for i in range(9):
        z=595+i*16.7
        for k in [-1,1]:
            x=886+k*(9.5 if z<680 else 14.2)
            lamp('主路灯',(x,3.7,z),530,neutral,1.2)
    for i in range(5):
        x=911+i*6.83
        lamp('回程路灯',(x,3.67,584-(x-911)*1.197),410,neutral,1)
    for x in [880.43,891.57]:
        lamp('门前树池',(x,1,718),240,warm,1.5,(x,4,722))
    lamp('校门',(886,5,711),1550,warm,8,(886,5,722))
    for x in [858,863.7,869.3,874]:
        lamp('自度桥',(x,3.02,634),99,warm,.81)
    for i in range(8):
        from math import sin,cos,pi
        a=pi*(i+.45)/16
        x=919.5-9.78*cos(a)
        z=654.5+9.78*sin(a)
        lamp('弧廊地灯',(x,.61,z),78,amber,.52,(x+cos(a)*.8,3.2,z-sin(a)*.8))
    for x in [915,919,923]:
        lamp('架空球场',(x,2.92,651.6),96,neutral,1.2)
    for i in range(9):
        x=929+i*3
        lamp('活动中心',(x,.74,665),112,amber,.68,(x,3.9,663))
    lamp('活动中心补光',(906,5,669),920,warm,7,(917,4,658))
    # Recessed entrance wash and the light from the open gallery.
    for x,z,dx,dz in [(967.6,541.58,.39,-.92),(1010.43,527.45,-.81,-.59),(973.9,544.8,.39,-.92)]:
        lamp('门厅漫射',(x+dx*2.2,2.2,z+dz*2.2),215,warm,2.55)
        lamp('门厅泛光',(x+dx*6.25,5.91,z+dz*6.25),820,neutral,5.4,(x,5,z))
    lamp('餐厅灯',(972,3,526),454,neutral,2)
    for x,z in [(839,528),(846,533),(854,539),(862,542),(870,546),(827,515)]:
        lamp('明德楼',(x,1.3,z),187,amber,1.88,(x-2,4.5,z+3))
    lamp('架空层',(829,4.9,525.8),296,warm,2)
    for x,z in [(827,529),(848,536),(872,540),(897,544),(876,513),(901,510),(913,508),(859,503),(841,495)]:
        lamp('湖滨路',(x,3.35,z),246,neutral,1.9)
    for x,z in [(838,663),(845,659),(854,649),(858.6,628),(858.7,612)]:
        lamp('行政楼',(x,4,z),412,warm,1.6)
    lamp('广场草坪字',(890,2.48,549),78,warm,3,(889,1.52,545))
    lamp('桥额',(879,3,634),152,warm,3,(875,3,634))
    lamp('球场内灯',(920,2.97,652),145,neutral,1)
    # Gentle lens glow limited to bright sources.
    nt=bpy.data.node_groups.new('夜间高光','CompositorNodeTree')
    scene.compositing_node_group=nt
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    src=nt.nodes.new('CompositorNodeRLayers')
    dst=nt.nodes.new('NodeGroupOutput')
    glare=nt.nodes.new('CompositorNodeGlare')
    glare.inputs['Type'].default_value='Fog Glow'
    glare.inputs['Quality'].default_value='High'
    for k,val in [('Threshold',1.5),('Strength',.29),('Size',.42)]:
        if glare.inputs.get(k):glare.inputs[k].default_value=val
    src.location=(-335,0)
    dst.location=(295,0)
    nt.links.new(src.outputs['Image'],glare.inputs['Image'])
    nt.links.new(glare.outputs['Image'],dst.inputs['Image'])
