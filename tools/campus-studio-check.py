"""Verify a saved day or night scene. Optional Cycles camera renders.
blender -b --factory-startup --disable-autoexec 'studio.blend' --python-exit-code 1 --python tools/campus-studio-check.py -- [--out dist/studio/proof --gpu --sample 12 --percent 40 --views 76,77]
"""
from collections import Counter
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector
import sys,argparse,json

opts=argparse.ArgumentParser()
opts.add_argument('--out',type=Path)
opts.add_argument('--views',default=','.join(str(n) for n in range(76,90)))
opts.add_argument('--gpu',action='store_true')
opts.add_argument('--book',action='store_true',help='Write 89 webp files and camera metadata per lighting setup')
opts.add_argument('--sample',type=int,default=12)
opts.add_argument('--percent',type=int,default=40)
a=opts.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
sc=bpy.context.scene
night='夜景' in sc.name
key='night' if night else 'day'
assert sc.name.endswith('0.7') and sc.frame_current==88
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
assert len(bpy.data.libraries)==0 and len(sc.timeline_markers)==89
assert sc.render.engine=='CYCLES'
assert next(t for t in bpy.data.texts if t.name.startswith('从这里开始')).name.endswith('0.7')
counts=Counter(o.get('类别') for o in sc.objects if o.get('类别'))
assert dict(counts)=={'阅览桌':96,'学生桌椅':132,'电脑工位':60,'单车':19,'球架':18}
assert sum(o.get('玻璃',False) for o in sc.objects)==5
assert sum(o.get('源网格') is not None for o in sc.objects)==20
trays=[o for o in sc.objects if o.get('桌面')]
assert len(trays)==259 and all(t.parent.name==t['桌面'] for t in trays)
prev=[t.matrix_world.translation.copy() for t in trays]
origins=[t.parent.location.copy() for t in trays]
d=Vector((.13,.18,-.03))
for t in trays:t.parent.location+=d
bpy.context.view_layer.update()
delta=max((t.matrix_world.translation-first-d).length for first,t in zip(prev,trays))
assert delta<.000037,delta
for t,pos in zip(trays,origins):t.parent.location=pos
bpy.context.view_layer.update()
hills=next(o for o in sc.objects if o.name.startswith('远景 · 恩平外围'))
old=next(o for o in sc.objects if o.name.startswith('地形 · 大观音山'))
n=int(np.sqrt(len(old.data.vertices)))
pts=np.empty(n*n*3,'f')
old.data.vertices.foreach_get('co',pts)
grid=pts.reshape(n,n,3)
b=np.concatenate([grid[0,:-1],grid[:-1,-1],grid[-1,:0:-1],grid[:0:-1,0]])
edge=np.array([p.co[:] for p in hills.data.vertices[:len(b)]])
err=np.abs(edge-b).max()
assert err<1.e-5
print('CHECK',key,len(sc.objects),'objects',dict(counts),'moved trays',len(trays),'peak translation error m',delta)
print('CHECK',len(b),'terrain joins max error m',err,'packed images',len(bpy.data.images))
markers=[]
for index,m in enumerate(sorted(sc.timeline_markers,key=lambda m:m.frame),1):
    sc.frame_set(index)
    assert index==m.frame and sc.camera==m.camera
    assert sc.camera.data.clip_end>=24000
    markers.append({'frame':index,'label':sc.camera.name.split(' · ',1)[-1],'eye':[round(v,4) for v in sc.camera.location],'lens':round(sc.camera.data.lens,2)})
if a.out:
    if a.gpu:
        prefs=bpy.context.preferences.addons['cycles'].preferences
        prefs.compute_device_type='OPTIX'
        prefs.refresh_devices()
        assert any(d.type=='OPTIX' for d in prefs.devices)
        for dev in prefs.devices:dev.use=dev.type=='OPTIX'
        sc.cycles.device='GPU'
        sc.cycles.denoiser='OPTIX'
    else:sc.cycles.device='CPU'
    a.out.mkdir(exist_ok=True,parents=True)
    sc.render.use_persistent_data=True
    sc.render.resolution_percentage=a.percent
    sc.cycles.samples=a.sample
    sc.render.image_settings.file_format='JPEG'
    sc.render.image_settings.color_mode='RGB'
    sc.render.image_settings.quality=96
    if a.book:
        sc.render.image_settings.file_format='WEBP'
        sc.render.image_settings.quality=90
        (a.out/(key+'.json')).write_text(json.dumps(markers,ensure_ascii=False),'utf8')
    for index in (range(1,90) if a.book and a.views=='all' else map(int,a.views.split(','))):
        sc.frame_set(index)
        print('VIEW',key,index,sc.camera.name,flush=True)
        file=a.out.resolve()/(key+str(index)+('.webp' if a.book else '.jpg'))
        sc.render.filepath=str(file)
        bpy.ops.render.render(write_still=True)
        assert file.stat().st_size>1500
print('PASS',key,'89 markers and cameras, 259 desks with contents, 5 glazing surfaces, 20 interior & storefront meshes, terrain seams and packed resources')
