"""Apply native detail to one original v0.3 campus .blend in a background process."""
from pathlib import Path
import sys
import bpy

sys.path.insert(0,str(Path(__file__).resolve().parent))
from bpy_finishes import refine_materials,sky
from bpy_trees import enhance_trees
from bpy_garden import enhance_garden
from bpy_facade import enhance_facades
from bpy_context import context
from bpy_creek import enhance_creek
from bpy_entries import enhance_entries
from bpy_walk import streetscape
from bpy_admin import enhance_admin

def build(scene,dest):
    if not bpy.app.background:
        raise RuntimeError('请在 Blender 后台打开一份 0.3 工程并指定新的输出文件名')
    if dest.exists() or dest.suffix.lower()!='.blend':
        raise ValueError(f'需要新的 .blend 文件名，已停止写入 {dest}')
    cameras=[o for o in scene.objects if o.type=='CAMERA']
    hosts={o['id']:o for o in scene.objects if 'id' in o}
    if not scene.name.endswith(' 0.3') or len(hosts)!=26 or len(cameras)!=18:
        raise ValueError('请使用未改动的 0.3 原生工程')
    night=any(c.name.startswith('05 · 夜景照明') for c in scene.collection.children)
    enhance_trees(scene)
    refine_materials(scene,night)
    sky(scene,night)
    enhance_facades(scene)
    enhance_entries(scene)
    enhance_admin(scene)
    garden=enhance_garden(scene)
    enhance_creek(scene)
    streetscape(scene,night)
    context(scene,night)
    for o in list(scene.collection.objects):
        if o.name.startswith('南溪 ·'):
            garden.objects.link(o)
            scene.collection.objects.unlink(o)
    garden.name='湖滨与南溪 · 景观细部'
    scene.name='南粤学院 · 一期'+('夜景' if night else '日景')+' 0.4'
    scene['资料说明']='总图、学校公开照片和夜间走拍。植栽与构件细节估算，远山是独立示意背景。见 V04.md。'
    scene.render.filepath='//Nanyue-04-'+('night' if night else 'day')+'.png'
    scene.cycles.preview_samples=12
    scene.cycles.use_preview_denoising=True
    # Start in a navigable overview. The actual rendering view is available with F12.
    camera=next(o for o in cameras if o.name.startswith('01 ·'))
    scene.camera=camera
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.lock_camera=False
            space.camera=camera
            view=space.region_3d
            view.view_perspective='ORTHO'
            view.view_location=(-6.6,-7.,7.)
            view.view_rotation=camera.rotation_euler.to_quaternion()
            view.view_distance=770
    bpy.context.view_layer.update()
    assert {o['id']:o for o in scene.objects if 'id' in o}==hosts
    assert len(cameras)==len([o for o in scene.objects if o.type=='CAMERA'])
    print('SCENE',scene.name,len(scene.objects),'OBJECTS',sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH'),'TRIANGLES')
    result=bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
    if 'FINISHED' not in result: raise RuntimeError(str(result))

if __name__=='__main__':
    build(bpy.context.scene,Path(sys.argv[sys.argv.index('--')+1]).resolve())

