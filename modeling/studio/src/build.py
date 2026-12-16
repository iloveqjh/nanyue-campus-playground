"""Run inside Blender 5.3 in background with the corresponding original v0.4 file."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from kit import *
import land,grove
import time
def setup():
 layer('views','06 · 新增视角')
 layer('green','07 · 校内树阵与灌木')
 layer('campus','08 · 校内增补')
 layer('sport','田径场与场边球场','campus','场地参考 6868、6870、6871。铺面与色彩按实拍，数量、跨度和标高按图估算。')
 layer('close','湖区与门前细节','campus')
 layer('carea','09 · C 区与北侧施工地示意',note='对照校园导览图与卫星影像。建筑轮廓、完工状态、层数均需复核。')
 layer('district','10 · 恩平站与发展大道')
 layer('station','恩平站 · 站房与广场','district')
 layer('rail','铁路 · 站台与雨棚','district')
 layer('streets','发展大道与站前路网','district')
 layer('life','车辆与行人 · 示意','district')
 layer('edge','村落、园区与林边农田示意','district')
 layer('out','11 · 地貌与水系')
 layer('land','大观音山 · 相对高程','out')
 layer('woods','郊野树冠 · 卫星植被分布','out')
 layer('water','水库、河渠与塘群','out')
def visuals():
 for ob in SC.objects:
  if ob.type=='CAMERA':ob.data.clip_end=24000
 camera('07 · A 区生活组团',(258,-126,108),(172,61,2),34)
 camera('08 · B 区与山林',(-328,357,187),(-90,172,6),37)
 camera('09 · 北侧施工示意',(-435,391,244),(-171,342,-10),32)
 camera('49 · 恩平站背面',(-185,-1017,244),(-108,-677,5),37)
 camera('50 · 湖心与教学楼',(23,8,48),(-29,101,9),32)
 ob=camera('22 · 从站前看学校',(-422,-1486,847),(-35,-237,0),31)
 camera('23 · 恩平站房',(-89,-585,15),(-142,-741,12),38)
 camera('24 · 从站台回望校园',(124,-995,253),(-91,-399,0),31)
 camera('25 · 校园与大观音水库',(658,-1240,1055),(-184,55,15),42)
 camera('26 · 发展大道',(-202,-354,39),(61,-278,2),38)
 camera('27 · 运动场与图书馆',(378,456,267),(105,207,0),40)
 camera('28 · 一期与 C 区',(-636,917,694),(14,147,18),41)
 camera('29 · 恩平站广场',(-60,-681,3.9),(-135,-734,11.3),27)
 camera('30 · 大观音山的视野',(-915,305,402),(-20,131,52),35)
 camera('31 · 总平面',(-149,-84,2400),(-149,-84,0),40,2804)
 camera('32 · 站轨与列车',(15,-834,18.6),(-188,-805,11.9),53)
 camera('33 · 看台与蓝跑道',(85,150,9.2),(127,258,5),32)
 camera('34 · 立德树人正面',(23.1,18.1,2.54),(23.1,75,5.5),29)
 camera('35 · 隔溪看恩平站',(-3,-65,36),(-139.5,-727,10.1),119)
 cameras=sorted((o for o in SC.objects if o.type=='CAMERA'),key=lambda o:o.name)
 assert [int(o.name[:2]) for o in cameras]==list(range(1,len(cameras)+1))
 SC.timeline_markers.clear()
 for i,cam in enumerate(cameras,1):
  SC.timeline_markers.new(cam.name,frame=i).camera=cam
 SC.frame_start=1;SC.frame_end=len(cameras);SC.frame_set(22);SC.camera=ob
 SC.render.filepath='//Nanyue-05-'+('night' if NIGHT else 'day')+'.png'
 SC.cycles.preview_samples=8;SC.cycles.use_preview_denoising=True
 SC.cycles.samples=32;SC.cycles.use_denoising=True
 # Respect the local device selection without changing global Blender settings.
 cc=bpy.context.preferences.addons['cycles'].preferences
 cc.refresh_devices()
 if any(g.type==cc.compute_device_type and g.type!='CPU' and g.use for g in cc.devices):SC.cycles.device='GPU'
 for screen in bpy.data.screens:
  for area in screen.areas:
   if area.type!='VIEW_3D':continue
   space=area.spaces.active;space.overlay.show_overlays=False
   space.clip_end=26000;space.clip_start=.15
   space.use_local_camera=False;space.camera=SC.camera;space.lock_camera=False
   view=space.region_3d;view.view_perspective='ORTHO';view.view_location=(0,-80,18);view.view_rotation=ob.rotation_euler.to_quaternion();view.view_distance=1100
   space.shading.type='SOLID';space.shading.color_type='MATERIAL';space.shading.show_cavity=True;space.shading.cavity_type='WORLD'
   space.shading.show_shadows=True
 SC.name='南粤学院 · 校园与恩平站'+('夜景' if NIGHT else '日景')+' 0.5'
 SC['资料说明']='新校外参照按卫星影像、公开地物、实景航拍与原校图近似配准。原一期保留。按白天走拍重建场边、水渠和生活区。位置、标高、部分室内与未拍到的立面为估算。'
 SC['底图']='© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright'
 SC['卫星影像']='Contains modified Copernicus Sentinel data 2026'
 SC['高程']='produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.'
 note=bpy.data.texts.new('从这里开始 · 南粤学院 0.5')
 note.write('南粤学院 · 校园与恩平站 0.5\n\n用小键盘 0 切换相机和自由视图。时间线每一帧绑定一个独立机位，跳帧或按左右方向键切换。F12 渲染当前视角。\n22 为校园与站前全景，36 为图书馆，47 为站台，51 起是这次白天走拍。\n04 保留一期机位。06 新增全景和局部视角。树冠在编辑视图自动简化。\n09 为待核对的北侧区域。10 为站房、道路和周边建筑。11 为山林和水系。\n\n'+ '\n'.join(SC[k] for k in ['资料说明','底图','卫星影像','高程']))
def build(dest):
 assert bpy.app.background and SC.name.endswith(' 0.4'),SC.name
 assert dest.suffix=='.blend' and not dest.exists(),'请指定新的 blend 文件名'
 hosts={o.get('id'):o for o in SC.objects if 'id' in o}
 assert len(hosts)==26
 t=time.perf_counter()
 def log(label):print('STAGE',label,round(time.perf_counter()-t,2),flush=True)
 setup();base_materials();log('materials')
 grove.generate();log('tree templates')
 land.run();log('topography')
 import life,roads
 life.prepare();roads.run();log('roads')
 import station
 station.run();log('station')
 import rail
 rail.run();log('rail')
 import sport
 sport.run();log('sport')
 import periphery
 periphery.run();log('other structures')
 import lobby
 lobby.entrances();log('dorm lobbies')
 import plaza
 plaza.run();log('lake square')
 import library
 library.run();log('library')
 import entrance
 entrance.run();log('gate and lights')
 import rooms
 rooms.run();log('photo studies')
 import publicrealm
 publicrealm.run();log('station amenities')
 import promenade
 promenade.run();log('walk')
 import banks
 banks.run();log('sports approach')
 import precinct
 precinct.run();log('field walk A')
 # DISTRICT
 POOL.finish();log('instances')
 visuals();bpy.context.view_layer.update()
 # Lettering is real mesh; discard unreferenced font data left by text conversion.
 for font in list(bpy.data.fonts):
  if not any(c.font==font for c in bpy.data.curves if hasattr(c,'font')) and font.filepath not in ('','<builtin>'):
   bpy.data.fonts.remove(font,do_unlink=True)
 assert hosts=={o.get('id'):o for o in SC.objects if 'id' in o}
 print('SCENE',SC.name,'OBJECTS',len(SC.objects),'DIRECT TRI',sum(len(o.data.loop_triangles) for o in SC.objects if o.type=='MESH'))
 assert 'FINISHED' in bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
 log('saved')
if __name__=='__main__':
 build(Path(sys.argv[sys.argv.index('--')+1]).resolve())

