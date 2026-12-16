"""Run in a fresh background Blender process. Rebuild a separate presentation scene from the GLB."""
from pathlib import Path
import json
import math
import sys

import bpy
from mathutils import Euler, Vector

if not bpy.app.background:
    raise RuntimeError("请用 Blender 后台进程生成新工程，避免替换正在编辑的场景")
repo = Path(__file__).resolve().parent
dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
if dest.exists():
    raise FileExistsError(dest)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = '南粤学院 · 一期灰模 0.3'
scene.unit_settings.system = 'METRIC'
scene['比例说明'] = '1280 × 909 校园图，暂用 1.65 米/像素。示意灰模，非测绘成果。'
scene['资料说明'] = '校园地图和 12 月 14 日夜间走拍，位置和尺寸估算见 V03.md。'
scene.render.engine = 'CYCLES'
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
scene.render.resolution_x = 2080
scene.render.resolution_y = 1280
scene.render.resolution_percentage = 100
scene.render.filepath = '//Nanyue-render.png'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .15
assert 'FINISHED' in bpy.ops.import_scene.gltf(filepath=str(repo/'Nanyue.glb'))
assets = {obj['id']: obj for obj in scene.objects if 'id' in obj}
assert len(assets) == 26

def collection(name, parent):
    c = bpy.data.collections.new(name)
    parent.children.link(c)
    return c

def relocate(obj, dest):
    for old in list(obj.users_collection):
        old.objects.unlink(obj)
    dest.objects.link(obj)

campus = collection('01 · 一期建筑', scene.collection)
zones = {k: collection(title, campus) for k,title in [
    ('T','教学与图书馆'),('G','公共建筑与校门'),('A','A 区生活组团'),('B','B 区生活组团'),('J','教师公寓')]}
site = collection('02 · 道路、水系与地形',scene.collection)
foliage = collection('03 · 示意植被',scene.collection)
cameras = collection('04 · 镜头与日光',scene.collection)
for obj in list(scene.objects):
    ancestry = [obj]
    while ancestry[-1].parent:
        ancestry.append(ancestry[-1].parent)
    key = next((o['id'] for o in ancestry if 'id' in o),None)
    if key:
        zone = 'T' if key in ('S','N','LAB','LIB') else 'G' if key in ('ACT','ADM') else key[0]
        target = zones[zone]
    elif any(o.name.startswith('示意植被') for o in ancestry):
        target = foliage
    elif any(o.name.startswith('一期建筑') for o in ancestry):
        target = zones['G']
    else:
        target = site
    relocate(obj,target)

# Node-based glazing and water can be changed independently of the geometry.
for m in bpy.data.materials:
    if m.node_tree is None:
        continue
    bs = next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bs is None:
        continue
    rgb = m.name.split('.')[0].removeprefix('NY_')
    col = bs.inputs['Base Color'].default_value
    m.diffuse_color = col
    if rgb in {'455d6c','62808c','759199','536e7d','506e78','546d7c','394c62'}:
        bs.inputs['Metallic'].default_value = .32
        bs.inputs['Roughness'].default_value = .21
        bs.inputs['IOR'].default_value = 1.6
        m.name = '光伏板' if rgb=='394c62' else '窗玻璃 · '+rgb
    elif rgb=='6da5ad':
        bs.inputs['Base Color'].default_value = (.045,.155,.17,1)
        bs.inputs['Metallic'].default_value = .35
        bs.inputs['Roughness'].default_value = .115
        nodes = m.node_tree.nodes
        noise = nodes.new('ShaderNodeTexNoise')
        noise.location = (-640,-210)
        noise.inputs['Scale'].default_value = 210
        noise.inputs['Detail'].default_value = 2.2
        bump = nodes.new('ShaderNodeBump')
        bump.location = (-355,-176)
        bump.inputs['Strength'].default_value = .18
        bump.inputs['Distance'].default_value = .028
        m.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        m.node_tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])
        m.name = '水面 · 细波'
    elif rgb in ('b6543d','cd6849','975444','c65c3a'):
        m.name = '陶砖 · '+rgb
    elif rgb=='f7f3e8':
        m.name = '浅色石材'

# Film and viewport use different lighting. Nothing here changes global preferences.
world = bpy.data.worlds.new('晴空')
if world.node_tree is None:
    world.use_nodes = True
scene.world = world
nodes = world.node_tree.nodes
bg = next(n for n in nodes if n.type=='BACKGROUND')
bg.inputs[1].default_value = .68
tex = nodes.new('ShaderNodeTexCoord')
split = nodes.new('ShaderNodeSeparateXYZ')
absolute = nodes.new('ShaderNodeMath')
absolute.operation='ABSOLUTE'
absolute.location=(-375,-170)
ramp = nodes.new('ShaderNodeValToRGB')
tex.location=(-730,40)
split.location=(-520,40)
ramp.location=(-310,40)
ramp.color_ramp.elements[0].color = (.84,.95,1.05,1)
ramp.color_ramp.elements[1].position = .36
ramp.color_ramp.elements[1].color = (.27,.56,.98,1)
for a,b in [(tex.outputs['Normal'],split.inputs[0]),(split.outputs[2],absolute.inputs[0]),(absolute.outputs[0],ramp.inputs[0]),(ramp.outputs[0],bg.inputs[0])]:
    world.node_tree.links.new(a,b)
sun = bpy.data.lights.new('西南日光',type='SUN')
sun.energy = 3.65
sun.angle = math.radians(6.5)
sun.color=(1,.89,.73)
light = bpy.data.objects.new('西南日光',sun)
cameras.objects.link(light)
light.location = (-350,-390,565)
light.rotation_euler = (-light.location).to_track_quat('-Z','Y').to_euler()

def camera(name,x,z,y,az,alt,width,ortho=False,fov=55):
    data = bpy.data.cameras.new(name)
    camera = bpy.data.objects.new(name,data)
    cameras.objects.link(camera)
    data.clip_start = .14
    data.clip_end = 5500
    data.type = 'ORTHO' if ortho else 'PERSP'
    data.ortho_scale = 1.65*width
    data.angle = math.radians(fov)
    target = Vector((x-875,570-z,y))*1.65
    camera.rotation_euler = Euler((math.radians(90-alt),0,az))
    dist = 1800 if ortho else 1.65*width/(2*math.tan(data.angle/2))
    camera.location = target + camera.rotation_euler.to_matrix() @ Vector((0,0,dist))
    return camera

overview = camera('01 · 一期鸟瞰',871,573,5,.16,47,529,True)
camera('02 · 教学湖区',861,509,5,.55,30,189,True)
camera('03 · 校门',886,722,3.95,.19,5,31,False,55)
camera('04 · 图书馆',890,497,5,.27,6,83,False,59)
camera('05 · 南教学楼',837,533,6,2.37,4,68,False,95)
camera('06 · 入口主轴',884,642,4,.18,23,220,False,57)
sys.path.insert(0,str(repo))
from evening import local,illuminate
stops = json.loads((repo/'stops.json').read_text(encoding='utf-8-sig'))
for j,(title,tc,origin,look,lens) in enumerate(stops,10):
    cam=camera(str(j)+' · '+title,875,570,4,0,0,60,False,lens)
    cam.location=local(origin)
    cam.rotation_euler=(local(look)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam['素材位置']=tc
scene.camera = overview
bpy.ops.object.select_all(action='DESELECT')
bpy.context.view_layer.objects.active=None
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':
            continue
        s=area.spaces.active
        s.clip_start=.15
        s.clip_end=10000
        s.overlay.show_overlays=False
        s.shading.type='SOLID'
        s.shading.color_type='MATERIAL'
        s.shading.light='STUDIO'
        s.shading.studio_light='paint.sl'
        s.shading.show_cavity=True
        s.shading.cavity_type='BOTH'
        s.shading.cavity_valley_factor=1.35
        s.shading.cavity_ridge_factor=.37
        s.shading.show_shadows=True
        s.shading.background_type='VIEWPORT'
        s.shading.background_color=(.24,.29,.31)
        view=s.region_3d
        view.view_perspective='ORTHO'
        view.view_location=(-7,-13,7)
        view.view_rotation=overview.rotation_euler.to_quaternion()
        view.view_distance=780
assert all(obj.children for obj in assets.values())
print('CAMPUS',len(assets),'BUILDINGS',len(scene.objects),'OBJECTS',len(bpy.data.cameras),'CAMERAS')
night_path=dest.with_name(dest.stem+'-night.blend')
if night_path.exists():
    raise FileExistsError(night_path)
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
illuminate(scene,sun,ramp)
scene.camera=next(o for o in cameras.objects if o.name.startswith('17 · '))
bpy.ops.wm.save_as_mainfile(filepath=str(night_path),compress=True)
