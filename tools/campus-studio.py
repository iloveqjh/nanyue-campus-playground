"""Apply the 0.7 geometry to a new, self-contained .blend, preserving the 0.5 source.
blender -b --factory-startup --disable-autoexec /path/to/Nanyue-v0.5.blend --python-exit-code 1 --python tools/campus-studio.py -- dist/studio
"""
import bpy,sys,math,json,gzip
import numpy as np
from mathutils import Vector
from pathlib import Path
from collections import Counter

base=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[sys.argv.index('--')+1]).resolve()
spec=json.loads((folder/'additions.json').read_text('utf8'))
binary=(folder/'additions.bin').read_bytes()
sc=bpy.context.scene
night='夜景' in sc.name
kind='夜景' if night else '日景'
dest=folder/('南粤校园-0.7-'+kind+'.blend')
assert sc.name.endswith('0.5') and dest!=Path(bpy.data.filepath).resolve()
assert len(sc.timeline_markers)==75
sc.name='南粤校园 · '+kind+' 0.7'
sc.render.filepath='//预览/'+kind+'-'
sc.render.use_file_extension=True
def col(name,parent=None):
    c=bpy.data.collections.new(name)
    (parent or sc.collection).children.link(c)
    return c
def obj(name,mesh,collection):
    o=bpy.data.objects.new(name,mesh)
    collection.objects.link(o)
    return o
def linear(rgb):
    raw=np.array(list(bytes.fromhex(rgb)))/255.
    return tuple(np.where(raw<=.04045,raw/12.92,((raw+.055)/1.055)**2.4))
def material(label,rgb,rough,metal=0,light=0,tx=0):
    m=bpy.data.materials.new(label)
    if not m.node_tree:m.use_nodes=True
    nt=m.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    color=(*linear(rgb),1.)
    m.diffuse_color=color
    bs.inputs['Base Color'].default_value=color
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    if light>0:
        bs.inputs['Emission Color'].default_value=color
        bs.inputs['Emission Strength'].default_value=light
    if tx in (8,10,20):
        geom=nt.nodes.new('ShaderNodeNewGeometry');geom.location=(-1170,295)
        mul=nt.nodes.new('ShaderNodeVectorMath');mul.operation='MULTIPLY';mul.location=(-950,315)
        mul.inputs[1].default_value=(2.2,21,28) if tx==8 else (27,27,27)
        tex=nt.nodes.new('ShaderNodeTexNoise');tex.location=(-727,313)
        tex.inputs['Scale'].default_value=1.59
        tex.inputs['Detail'].default_value=3.25
        tex.inputs['Roughness'].default_value=.661
        ramp=nt.nodes.new('ShaderNodeValToRGB');ramp.location=(-482,443)
        for e,w in zip(ramp.color_ramp.elements,(.64,1.27) if tx==8 else (.822,1.103)):
            e.color=(*(min(1,x*w) for x in color[:3]),1)
        bump=nt.nodes.new('ShaderNodeBump');bump.location=(-437,146)
        bump.inputs['Strength'].default_value=.19
        bump.inputs['Distance'].default_value=.0013 if tx==8 else .00285
        for a,b in [(geom.outputs['Position'],mul.inputs[0]),(mul.outputs[0],tex.inputs[0]),(tex.outputs['Fac'],ramp.inputs['Fac']),(tex.outputs['Fac'],bump.inputs['Height']),(ramp.outputs[0],bs.inputs['Base Color']),(bump.outputs[0],bs.inputs['Normal'])]:
            nt.links.new(a,b)
    return m
def glazing():
    m=material('07 · 单面橱窗玻璃','b8dce1',.094,.58)
    nt=m.node_tree
    glass=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    out=next(n for n in nt.nodes if n.type=='OUTPUT_MATERIAL')
    clear=nt.nodes.new('ShaderNodeBsdfTransparent')
    clear.inputs[0].default_value=(.961,.988,.995,1.)
    clear.location=(-272,385)
    blend=nt.nodes.new('ShaderNodeMixShader');blend.location=(115,260)
    f=nt.nodes.new('ShaderNodeFresnel');f.location=(-462,624)
    f.inputs['IOR'].default_value=1.48
    plus=nt.nodes.new('ShaderNodeMath');plus.operation='ADD';plus.location=(-54,602)
    plus.inputs[1].default_value=.036
    plus.use_clamp=True
    out.location=(379,260)
    nt.links.new(f.outputs[0],plus.inputs[0])
    nt.links.new(plus.outputs[0],blend.inputs[0])
    nt.links.new(clear.outputs[0],blend.inputs[1])
    nt.links.new(glass.outputs[0],blend.inputs[2])
    nt.links.new(blend.outputs[0],out.inputs[0])
    m.diffuse_color=(.31,.541,.618,.165)
    return m
memo={}
glass=glazing()
def shade(index):
    name,rgb,tx,day,after,lit,metal,rough=spec['materials'][index]
    if name!='互动' and name in bpy.data.materials:return bpy.data.materials[name]
    emit=lit if night else day
    key=(name,rgb,tx,emit,metal,rough)
    if key not in memo:
        label={8:'木饰面',10:'墙漆',14:'镜面',20:'地面',22:'金属'}.get(tx,'灯光' if emit else '细部')
        metal,rough={22:(.71,.281),14:(.981,.063),8:(.016,.471),20:(.02,.581)}.get(tx,(metal,rough))
        memo[key]=material('07 · '+label+' '+rgb,rgb,rough,metal,emit,tx)
    return memo[key]
street=col('12 · 生活街 · 橱窗与商业')
rooms=col('13 · 宿舍与中庭')
classrooms=col('14 · 教学与阅览')
sport=col('15 · 球架与单车')
hills=col('16 · 外围地貌')
cameras=col('17 · 新增机位')
lights=col('18 · 新增照明')
legacy=col('19 · 旧实例 · 默认关闭')
legacy.hide_viewport=True
legacy.hide_render=True

# Three uses +Y for up. A rigid 90 degree rotation around X converts points,
# normals and instance origins back to the campus Blender convention.
def xyz(v):
    return (v[0],-v[2],v[1])
def read(start,n,kind):
    return np.frombuffer(binary,kind,count=n,offset=start)
def coords(start,n):
    p=read(start,n*3,'<f4').reshape(-1,3)
    return np.ascontiguousarray(np.column_stack((p[:,0],-p[:,2],p[:,1])),dtype='f')
def model(key,label,glazed=False,global_origin=False,terrain=False):
    g=spec['geometry'][key]
    p=coords(g['p'],g['n'])
    ix=read(g['i'],g['t']*3,'<u4').reshape(-1,3)
    mat=read(g['m'],g['t'],'<u4')
    origin=(np.min(p,0)+np.max(p,0))*.5 if global_origin else np.zeros(3,'f')
    p-=origin
    assert np.isfinite(p).all() and ix.max()<len(p)
    custom=None
    if not terrain:
        # Weld seams for editing while retaining the original split normals.
        a,b,c=p[ix[:,0]],p[ix[:,1]],p[ix[:,2]]
        keep=np.sum(np.cross(b-a,c-a)**2,axis=1)>1.e-21
        ix=ix[keep];mat=mat[keep]
        if 'norm' in g:custom=coords(g['norm'],g['n'])[ix.reshape(-1)]
        _,tags,reverse=np.unique(p.round(6),axis=0,return_index=True,return_inverse=True)
        p=p[tags];ix=reverse.reshape(-1)[ix]
    mesh=bpy.data.meshes.new(label)
    # Using foreach_set keeps the large reading tables and terrain in native arrays.
    faces=np.ascontiguousarray(ix.ravel(),dtype='i')
    mesh.vertices.add(len(p));mesh.vertices.foreach_set('co',p.ravel())
    mesh.loops.add(len(faces));mesh.loops.foreach_set('vertex_index',faces)
    mesh.polygons.add(len(ix));mesh.polygons.foreach_set('loop_start',np.arange(len(ix),dtype='i')*3)
    if glazed:mesh.materials.append(glass)
    elif not terrain:
        slots,indices=np.unique(mat,return_inverse=True)
        for slot in slots:mesh.materials.append(shade(int(slot)))
        mesh.polygons.foreach_set('material_index',indices.ravel().astype('i'))
    mesh.update(calc_edges=True)
    if custom is not None or terrain:
        mesh.polygons.foreach_set('use_smooth',np.ones(len(ix),dtype=bool))
        if custom is not None:mesh.normals_split_custom_set(custom.tolist())
    if mesh.validate(verbose=False,clean_customdata=False):
        print('Cleaned overlapping faces',label)
    return mesh,origin

# The old shop windows are opaque scenic flats. Trim only the apron recesses
# and glass, with the same dimensions as dressArcade. Keep each wall's material
# slots and local frame intact. No boolean changes are applied to the original file.
def frame_matrix(name):
    x,y,theta=spec['front'][name]
    co,si=math.cos(theta),math.sin(theta)
    return np.array([[co,si,0,-co*x-si*y],[0,0,1,0],[si,-co,0,-si*x+co*y],[0,0,0,1.]])
def split(points,axis,sign,limit):
    keep=[];other=[]
    prev=points[-1]
    last=prev[axis]*sign-limit
    for pt in points:
        val=pt[axis]*sign-limit
        if (last<0)!=(val<0):
            new=prev+(pt-prev)*(last/(last-val))
            keep.append(new);other.append(new)
        (keep if val<0 else other).append(pt)
        prev=pt;last=val
    return keep,other
def recess(o,site,center,bounds,only=None):
    mesh=o.data
    assert len(mesh.uv_layers)==0 and mesh.users==1 and not o.modifiers
    m=frame_matrix(site)@np.array(o.matrix_world)
    m[:3,3]-=center
    world=np.linalg.inv(m)
    verts=np.empty(len(mesh.vertices)*3,'f')
    mesh.vertices.foreach_get('co',verts)
    p=verts.reshape(-1,3)
    local=p@m[:3,:3].T+m[:3,3]
    if (local.min(0)>=bounds).any() or (local.max(0)<=-np.array(bounds)).any():return 0
    faces=[];ids=[];hit=0
    bounds=np.asarray(bounds)
    slots=list(mesh.materials)
    vertices=p.tolist()
    visited={tuple(np.round(v,6)):i for i,v in enumerate(local)}
    def put(poly,idx):
        corners=[]
        for v in poly:
            k=tuple(np.round(v,6))
            if k not in visited:
                visited[k]=len(vertices)
                vertices.append((world[:3,:3]@v+world[:3,3]).tolist())
            if not corners or corners[-1]!=visited[k]:corners.append(visited[k])
        if len(corners)>1 and corners[-1]==corners[0]:corners.pop()
        if len(set(corners))<3:return
        if len(set(corners))<len(corners):corners=list(dict.fromkeys(corners))
        faces.append(corners);ids.append(idx)
    mesh.calc_loop_triangles()
    tris={}
    for tri in mesh.loop_triangles:tris.setdefault(tri.polygon_index,[]).append(list(tri.vertices))
    for f in mesh.polygons:
        idx=f.material_index
        v=list(f.vertices)
        tests=local[v]
        if (only and slots[idx].name not in only) or (tests.min(0)>=bounds).any() or (tests.max(0)<=-bounds).any():
            faces.append(v);ids.append(idx)
            continue
        if only:
            hit+=1
            continue
        # Clip each triangle separately, including ngons which may be concave.
        for t in tris[f.index]:
            inside=list(local[t]);parts=[]
            for axis in (1,0,2):
                for sign in (1,-1):
                    if len(inside)<3:break
                    inside,outside=split(inside,axis,sign,bounds[axis])
                    if len(outside)>=3:parts.append(outside)
            if len(inside)<3:
                faces.append(t);ids.append(idx)
            else:
                hit+=1
                for part in parts:put(part,idx)
    if not hit:return 0
    used=np.unique(np.fromiter((i for row in faces for i in row),dtype='i'))
    remap=np.zeros(len(vertices),'i');remap[used]=np.arange(len(used))
    mesh.clear_geometry()
    mesh.from_pydata([vertices[i] for i in used],[],[[int(remap[k]) for k in f] for f in faces])
    assert len(slots)==len(mesh.materials)
    mesh.polygons.foreach_set('material_index',np.array(ids,'i'))
    mesh.validate(verbose=False)
    mesh.update()
    return hit
def shops():
    a5=[o for o in sc.objects if o.type=='MESH' and (o.name.startswith('A5 A5 宿舍') or o.name.startswith('A5 · 穿廊、'))]
    for x,width in [(-2.848,6.7),(12.251,8.01)]:
        altered=sum(recess(o,'A5',[x,2.02,-1.55],[width*.5,1.389,2.322]) for o in a5)
        assert altered>40
        print('Recess',x,altered)
    count=sum(recess(o,'A5',[12.251,1.241,1.52],[.411,.482,.237]) for o in a5)
    assert count>0
    for site,u,w,d,shop in [('A1',-.396,8.45,.492,True),('A1',11.686,6.835,.292,False),('A5',-11.284,7.92,.292,False)]:
        mask={'公寓细部 · 磨砂膜'} if shop else {'公寓细部 · 玻璃','公寓细部 · 侧窗'}
        o=next(o for o in sc.objects if o.name.startswith(site+' '+site+' 宿舍 · 窗框与收口'))
        changed=recess(o,site,[u,2.27,d],[w*.5+.051,1.544,.041],mask)
        print('Storefront',site,u,changed)
        assert changed>0
shops()
for piece in spec['pieces']:
    key,label=piece['key'],piece['name']
    destcol=street if label.startswith('A') else classrooms if label.startswith(('阶梯','机房')) else rooms
    mesh,offset=model(key,label,piece['glass'],True)
    o=obj(label,mesh,destcol)
    o.location=offset
    o['源网格']=key
    if piece['glass']:
        o.visible_shadow=False
        o.display_type='WIRE'
        o['玻璃']=True
    if '店' in label or '四人间' in label:o['说明']='店内和四人间为比例样板，陈设含推测。'
print('Interiors and shops',len(spec['pieces']),flush=True)

# Replace the old instancers only in the output copy. Retain the full collection
# for reference, hidden from viewport and render. Editing one table's origin
# moves its books without copying the mesh for the shared base.
counts=Counter()
old=[o for o in sc.objects if o.type=='MESH' and o.get('实例数量') and o.name.startswith(tuple(spec['counts']))]
templates={}
for o in old:
    name=next(k for k in spec['counts'] if o.name.startswith(k))
    if name in ('阅览桌','学生桌椅','电脑工位'):
        opt=[n.inputs['Object'].default_value for n in o.modifiers[0].node_group.nodes if n.bl_idname=='GeometryNodeObjectInfo']
        templates[name]=max(opt,key=lambda p:len(p.data.polygons)).data
    for c in list(o.users_collection):c.objects.unlink(o)
    legacy.objects.link(o)
assert len(old)==8
deskcols={k:col(k+' · 可单独移动',classrooms) for k in templates}
for row in spec['batches']:
    name=row['name']
    if name in templates:mesh=templates[name]
    else:mesh=model(row['model'],'07 · '+name)[0]
    for i,pose in enumerate(row['poses']):
        counts[name]+=1
        tag=f"{name} {counts[name]:03d}"
        o=obj(tag,mesh,deskcols.get(name,sport))
        o.location=xyz(pose)
        o.rotation_euler.z=pose[3]
        o.scale=pose[4],pose[6],pose[5]
        o['类别']=name
        if row['trays'] and row['trays'][i] is not None:
            trays=model(row['trays'][i],tag+' · 用品')[0]
            tray=obj(tag+' · 用品',trays,deskcols[name])
            tray.parent=o
            tray['桌面']=tag
assert dict(counts)==spec['counts']
print('Placed',dict(counts),flush=True)

def focus(o,p):
    o.rotation_euler=(Vector(p)-o.location).to_track_quat('-Z','Y').to_euler()
def area(name,where,target,color,power,width,depth=None):
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=power
    lamp.color=linear(color)
    lamp.shape='DISK' if depth is None else 'RECTANGLE'
    lamp.size=width
    if depth is not None:lamp.size_y=depth
    o=obj(name,lamp,lights)
    o.location=where
    focus(o,target)
    return o
for label,pos,color,power,t,w,d in spec['lights']:
    xyz0=xyz(pos)
    target=Vector(xyz0)+Vector(xyz(d))
    if label.startswith('四人间'):
        area(label,xyz0,target,color,1.72 if night else 2.36,.139)
    else:
        area(label+' · 内灯',xyz0,target,color,49 if night else 114,w,1.7)
# Terrain uses the same derived two-channel survey as the offline game. The
# coloured raster is generated here, stored in the blend and never fetched at run time.
def soft(lo,hi,data):
    k=np.clip((data-lo)/(hi-lo),0,1)
    return k*k*(3-2*k)
def mix(x,y,k):return x+(y-x)*k[...,None]
def surface():
    a=np.frombuffer(gzip.decompress((base/'cache/district.gz').read_bytes()),'u1').reshape(1024,1024,2).astype('f')/255
    r,b=a[:,:,0],a[:,:,1]
    c=lambda x,y,z:np.array((x,y,z),dtype='f')
    land=mix(c(.223,.199,.141),c(.405,.383,.344),soft(.45,.89,b))
    land=mix(land,c(.077,.143,.048),soft(.22,.85,r))
    land=mix(land,c(.031,.079,.038),soft(.71,.936,r))
    land=mix(land,c(.049,.107,.11),1-soft(.072,.211,r))
    land*=.87+.34*b[:,:,None]
    dist=np.abs(np.arange(1024,dtype='f')-511.5)/1024
    rgb=mix(land,c(.042,.086,.047),soft(.409,.494,np.maximum(dist[None,:],dist[:,None])))
    rgba=np.ones((1024,1024,4),'f')
    rgba[:,:,:3]=rgb[::-1]
    img=bpy.data.images.new('恩平周边 · 地表分区 2026',width=1024,height=1024,alpha=False)
    img.colorspace_settings.name='Non-Color'
    img.pixels.foreach_set(rgba.ravel())
    img.update();img.pack()
    img['说明']='Contains modified Copernicus Sentinel data 2026. 由植被和水体指标衍生。非原色影像。'
    assert img.packed_file
    return img
def terrain():
    mesh,_=model(spec['ridges'],'07 · 外围山脊',terrain=True)
    terrain=obj('远景 · 恩平外围山脊',mesh,hills)
    terrain['来源']='Copernicus DEM GLO-30。仅用于表现远景轮廓。'
    terrain.display_type='SOLID'
    old=next(o for o in sc.objects if o.name.startswith('地形 · 大观音山'))
    m=old.data.materials[0]
    mesh.materials.append(m)
    nt=m.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    basepin=bs.inputs['Base Color']
    src=basepin.links[0].from_socket
    def node(k,x,y):
        n=nt.nodes.new(k);n.location=(x,y)
        return n
    def link(out,pin):nt.links.new(out,pin)
    at=node('ShaderNodeNewGeometry',-1620,903)
    position=at.outputs['Position']
    radius=node('ShaderNodeVectorMath',-1392,1010);radius.operation='LENGTH'
    link(position,radius.inputs[0])
    fade=node('ShaderNodeMapRange',-946,1040);fade.interpolation_type='SMOOTHSTEP';fade.clamp=True
    link(radius.outputs['Value'],fade.inputs[0])
    fade.inputs[1].default_value=964;fade.inputs[2].default_value=1739
    coords=node('ShaderNodeVectorMath',-1393,717);coords.operation='MULTIPLY_ADD'
    link(position,coords.inputs[0])
    coords.inputs[1].default_value=(1/20480,1/20480,0)
    coords.inputs[2].default_value=(.5,.5,0)
    tex=node('ShaderNodeTexImage',-1102,720)
    tex.image=surface();tex.extension='EXTEND';tex.interpolation='Linear'
    tex.label='按地表分区着色'
    link(coords.outputs[0],tex.inputs[0])
    noise=node('ShaderNodeTexNoise',-1390,453)
    link(position,noise.inputs[0])
    noise.inputs['Scale'].default_value=.083
    noise.inputs['Detail'].default_value=4.01
    tint=node('ShaderNodeMixRGB',-700,689);tint.blend_type='MULTIPLY'
    tint.inputs[0].default_value=.48
    link(tex.outputs['Color'],tint.inputs[1]);link(noise.outputs['Fac'],tint.inputs[2])
    mnode=node('ShaderNodeMixRGB',-383,624)
    link(fade.outputs['Result'],mnode.inputs[0])
    link(src,mnode.inputs[1]);link(tint.outputs[0],mnode.inputs[2])
    link(mnode.outputs[0],basepin)
    # Keep the inside ring welded to the actual full-precision boundary.
    inner=np.empty(3*len(old.data.vertices),'f')
    old.data.vertices.foreach_get('co',inner)
    inner=inner.reshape(-1,3)
    count=len(mesh.vertices)//32
    assert count==4*(int(math.sqrt(len(inner)))-1)
    k=count//4+1
    xyzgrid=inner.reshape(k,k,3)
    full=np.concatenate((xyzgrid[0,:-1],xyzgrid[:-1,-1],xyzgrid[-1,:0:-1],xyzgrid[:0:-1,0]))
    edge=np.array([v.co[:] for v in mesh.vertices[:count]])
    delta=np.abs(edge-full).max(0)
    print('Boundary differences before seating',np.round(delta,4))
    assert delta[:2].max()<1.1 and delta[2]<.51
    for i,x in enumerate(full):mesh.vertices[i].co=x
    mesh.update()
    print('Terrain',len(mesh.polygons),'tris',count,'aligned points')
terrain()
for i,cam in enumerate(spec['mark'],76):
    name=f"{i:02d} · {cam['name']}"
    data=bpy.data.cameras.new(name)
    camob=obj(name,data,cameras)
    camob.location=cam['pt']
    focus(camob,cam['aim'])
    data.lens=cam['lens']
    data.clip_start=.034 if i<88 else 1
    data.clip_end=27600.
    data.display_size=.27 if i<88 else 15
    data.passepartout_alpha=.92
    sc.timeline_markers.new(name,frame=i).camera=camob
sc.frame_end=len(sc.timeline_markers)
sc.frame_set(88)
for cam in bpy.data.cameras:cam.clip_end=max(cam.clip_end,26500.)
for screen in bpy.data.screens:
    for area_ in screen.areas:
        if area_.type!='VIEW_3D':continue
        sp=area_.spaces.active
        sp.clip_end=30000.
        sp.clip_start=.15
        sp.overlay.show_overlays=False
        sp.shading.type='SOLID'
        sp.shading.color_type='MATERIAL'
        sp.shading.light='STUDIO'
        sp.shading.show_cavity=True
        sp.shading.cavity_type='WORLD'
        sp.shading.show_shadows=True
        rv=sp.region_3d
        rv.view_location=(0,-21.,5.)
        rv.view_rotation=sc.camera.rotation_euler.to_quaternion()
        rv.view_distance=935
        rv.view_perspective='PERSP'
        rv.view_camera_zoom=6
        sp.camera=sc.camera
sc.render.resolution_percentage=100
sc.cycles.samples=40
sc.cycles.use_denoising=True
sc.cycles.max_bounces=5
# Make the output portable. Render-time GPU choice belongs to the user's preferences.
sc.render.image_settings.file_format='PNG'
print('Cameras',sc.frame_current,sc.camera.name,sc.frame_end,len(sc.objects))
guide=next(t for t in bpy.data.texts if '从这里开始' in t.name)
guide.name='历史说明 · 0.5'
text=bpy.data.texts.new('从这里开始 · 南粤校园 0.7')
text.write('南粤学院 · 校园与恩平站 0.7   /   '+kind+'\n\n'
           '打开为可以旋转的校园概览。数字小键盘 0 切到相机，时间线逐帧选机位。F12 渲染当前帧。\n'
           '1 至 75 保留原工程机位。76 起为本次新增。实体模式看布局，渲染后才会显示日夜光照与玻璃反射。\n'
           '集合 12 至 18 放置新增模型、灯光和相机。集合 19 保留已替换的旧实例，默认关闭。\n'
           '在集合 14 选择桌子移动，书本与屏幕附件会随桌子一起移动。同类桌子的主体共用网格。\n'
           '与网页共用生活街、教学与生活空间、球架、单车与地表分区数据。保留原版渲染材质和植物。\n'
           '网页中的游戏规则、人物、实时反射与动态物理效果需运行游戏。室内陈设及未实测部分按样板处理。\n'
           '供学校项目学习与内部展示，地理数据不可用于导航或测量。\n\n')
for d in sorted(sc.timeline_markers,key=lambda a:a.frame):text.write(d.name+'\n')
text.write('\n'+(base/'licenses/REGION.txt').read_text('utf8'))
for screen in bpy.data.screens:
    for a in screen.areas:
        if a.type=='TEXT_EDITOR':a.spaces.active.text=text
bpy.context.view_layer.update()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
print('PASS',dest.name,len(sc.objects),'objects',len(sc.timeline_markers),'views')
