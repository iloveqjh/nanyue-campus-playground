"""Read back campus + room templates, optionally render scene-prefix:frame images."""
import bpy as B,sys
from pathlib import Path
d=B.data;sc=B.context.scene
dest,*shots=sys.argv[sys.argv.index('--')+1:];dest=Path(dest);dest.mkdir(exist_ok=True,parents=True)
scene=lambda prefix:next(s for s in d.scenes if s.name.startswith(prefix))
for s in d.scenes:print('SCENE',s.name,len(s.objects),len(s.timeline_markers),s.camera.name,flush=True)
assert len(d.scenes)==8
assert len(sc.timeline_markers) in (97,99) and sc.frame_current==90
assert sum(o['房间数'] for o in scene('全校').objects if '房间数' in o)==1235
assert len([o for o in scene('四人').objects if o.name.startswith('铺板')])==4
assert len([o for o in scene('双人').objects if o.name.startswith('铺板')])==2
assert len([o for o in scene('单人').objects if o.name.startswith('单人 · 落地寝具')])==1
for prefix in ('12','19'):
    rooms=[o for o in scene(prefix).objects if '床位' in o]
    assert len(rooms)==int(prefix)
    assert sum(o['床位'] for o in rooms)==int(prefix)*4-5
    assert sum(o['镜像'] for o in rooms)==int(prefix)//2
assert not [i.name for i in d.images if i.source=='FILE' and not i.packed_file]
print('CHECK OK',flush=True)
if not shots:sys.exit(0)
pr=B.context.preferences.addons['cycles'].preferences
pr.compute_device_type='OPTIX';pr.refresh_devices()
for device in pr.devices:device.use=device.type=='OPTIX'
for key in shots:
    prefix,no=key.split(':')
    s=scene(prefix)
    B.context.window.scene=s
    s.cycles.device='GPU' if any(dd.use for dd in pr.devices) else 'CPU'
    s.frame_set(int(no))
    s.render.resolution_x=1280;s.render.resolution_y=840;s.render.resolution_percentage=100
    s.cycles.samples=8;s.cycles.max_bounces=6;s.cycles.use_denoising=True;s.cycles.sample_clamp_indirect=4
    s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=94
    s.render.filepath=str((dest/(prefix+no+'.jpg')).resolve())
    print('SHOT',s.camera.name,s.render.filepath,flush=True)
    B.ops.render.render(write_still=True)
