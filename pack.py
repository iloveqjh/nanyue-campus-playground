"""Pack the Blender meshes into spatial cells with independent visibility and collision ranges.
Positions are in metres, X up-campus-right, Y height, Z down the guide map.
The four detail bands of each cell share vertices and one draw call.
"""
from analyse import *
from beds import Beds
from collections import defaultdict,Counter
import re,struct,math,zlib,time
tic=time.perf_counter()
files=np.load(base/'geometry.npz')
basins=Beds(M,files)
matIDs={}
palette=[]
groups=defaultdict(list)
vertices=[]
offset=0
def colorKind(k):
 def has(r):return re.search(r,k)
 if has('水面 · 细波'):return 1
 if has('反射玻璃|窗玻璃|冷调玻璃|玻璃幕墙|侧窗|厅窗|蓝玻|落地窗|夹胶玻璃|中空玻璃|玻璃栏板'):return 2
 if has('陶砖|混拼饰砖|食堂米色面砖|红色面砖|红砖墙|校门红砖|陶板'):return 3
 if has('山林与近郊|草坪|草坡|草皮|NY_92ab79|草色|绿地|草场'):return 4
 if has('绿植|植被|叶片|绿篱|树冠|新枝|远山混色|麦冬|灌木|棕榈叶|枝叶'):return 5
 if has('NY_818b8b|沥青|道路$|柏油|车行道'):return 6
 if has('铺装|花岗岩|铺面|地砖|地石|广场砖|水磨石|NY_e6e2d6|NY_c8c6b9|NY_e6dfd1|NY_c8c5bb|NY_d3ccb8|浅灰石|浅灰铺地|地坪'):return 7
 if has('木纹|木地板|木饰面|木質|木质|原木|柚木|胡桃木'):return 8
 if has('透光膜'):return 9
 if has('混凝土|铝板|石材|水泥|墙身|墙面|米白'):return 10
 if has('跑道|球场地|蓝场|紫场|网球场|缓冲|网球区'):return 11
 return 0
def mid(k):
 if k not in matIDs:
  a=D['materials'].get(k,{'diff':'bacaca','base':'bacaca'})
  b=N['materials'].get(k,a);t=colorKind(k)
  key=len(palette)
  glow=b.get('glow',0.)
  if k in ['NY_ffe3a6','NY_ffcc78'] and glow>0:t=12
  material=[k,a['diff'],t,round(a.get('glow',0),3),b.get('em',b['diff']) if glow else b['diff'],round(glow,3),a.get('metal',0),a.get('rough',.9)]
  matIDs[k]=key;palette.append(material)
 return matIDs[k]
for k in D['materials']:mid(k)
assert len(palette)<1024
kinds=np.asarray([p[2] for p in palette],dtype='i')
def coords(p):return np.column_stack((p[:,0],p[:,2],-p[:,1]))
def xyz(p):return [round(p[0],5),round(p[2],5),-round(p[1],5)]
blobs=bytearray()
def push(ar):
 pos=len(blobs);assert pos%4==0
 blobs.extend(ar.tobytes())
 if len(blobs)%4:blobs.extend(b'\0'*(4-len(blobs)%4))
 return pos
def rawmesh(pos,ix,mat):
 # One vertex per (point, material) pair. Retain sharp edges in the fragment normals.
 pair=(ix.astype(np.int64)<<10)+mat[:,None]
 unique,remap=np.unique(pair.ravel(),return_inverse=True)
 p=pos[unique>>10];attrs=(unique&1023).astype('<u2')
 q=np.rint(p*2048).astype('<i4')
 index=remap.astype('<i4')
 # Axis deltas followed by byte separation reduce the offline download size.
 def delta(v):
  z=v.ravel().copy();z[1:]-=z[:-1]
  bits=((z<<1)^(z>>31)).astype('<u4')
  return bits.view('u1').reshape(-1,4).T.copy().ravel()
 start=push(delta(q.T))
 push(delta(index));push(attrs)
 return dict(o=start,v=len(p),i=len(index),bb=[*np.round(p.min(0),4).tolist(),*np.round(p.max(0),4).tolist()])
templates={}
summary=Counter()
for o in M:
 key=o['key'];name=o['n']
 p=coords(files['p'+key]);ix=files['i'+key]
 midx=np.array([mid(k) for k in o['m']],'i')[files['m'+key]]
 if o['proto']:
  templates[key]=rawmesh(p,ix,midx);continue
 if name.startswith(('地形 ·','食堂、田径场与球馆')):p,ix,midx=basins.lower(p,ix,midx)
 vertices.append(p)
 v=p[ix]
 a=v[:,1]-v[:,0];b=v[:,2]-v[:,0]
 area=np.linalg.norm(np.cross(a,b),axis=1)*.5
 extent=v.max(1)-v.min(1);length=np.max(extent,1)
 m=kinds[midx]
 ctr=np.mean(v,axis=1)
 r=np.maximum(np.abs(ctr[:,0]),np.abs(ctr[:,2]))
 terrain=name.startswith(('地形 ·','食堂、田径场与球馆','校园内丘陵'))
 safe=terrain or name.startswith(('道路及广场','运动场 · 蓝色环道','场地 · 两级篮球场','场边下坡 · 路面','发展大道 ·','湖岸 · 麦冬','水际 ·','南溪 · 自度桥驳岸','校园地块','河道 ·','沿线水塘','大观音水库','站场路基','深湛线 ·','标线、','车道分线','棕榈 ·')) or o['c'].startswith(('水库、河渠','动车 ·','03 · 一期棕榈','02 · 道路、水系')) and '桥' not in name
 typ=np.where(m==1,2,np.where((m==5)|safe,0,1))
 # Preserve relevant walking surfaces, inclines, stairs, posts and both sides of glass.
 solid=(area>.012)|((area>.003)&(extent[:,1]>.165))|((area>.00065)&(extent[:,1]>.58))
 solid&=(m!=5)&(m!=1)
 if name.startswith(('字牌','水际 ·','棕榈 · 羽叶','湖岸 · 麦冬','车道分线','标线、','广场与主轴绿篱')):solid[:]=False
 if name.startswith('南溪 · 自度桥驳岸'):solid&=(area>.08)
 if terrain:solid[:]=True
 # Keep distant silhouettes. Hardware and flowers appear only close to the observer.
 layer=np.where((area>.55)|((length>5.5)&(area>.125))|((m==2)&(area>.16)),0,np.where((area>.035)|((length>1.7)&(area>.011)),1,np.where((area>.0028)|(length>.42),2,3)))
 if terrain:layer[:]=0
 layer[m==1]=0
 step=np.where(r<520,56,np.where(r<1270,126,np.where(r<2750,350,1400)))
 if terrain:step=np.maximum(step,112)
 if name.startswith('食堂、田径场与球馆'):step[:]=56
 # Include an independent permanent ground sector so destruction never deletes terrain.
 sector=typ+4*(np.floor(ctr[:,0]/step).astype('i')+256+512*(np.floor(ctr[:,2]/step).astype('i')+256+512*step))
 score=layer*2+(~solid).astype('i')
 ordered=np.argsort(sector,kind='stable')
 runs=np.r_[0,np.flatnonzero(np.diff(sector[ordered]))+1,len(ordered)]
 for l,h in zip(runs[:-1],runs[1:]):
  ii=ordered[l:h]
  groups[int(sector[ii[0]])].append((ix[ii]+offset,midx[ii],score[ii]))
 offset+=len(p)
 summary['total']+=len(ix);summary['physics']+=int(solid.sum())
 for j,num in enumerate(np.bincount(layer)):summary['tier'+str(j)]+=int(num)
cells=[]
P=np.concatenate(vertices)
del vertices
for sector,parts in sorted(groups.items()):
 tri=np.concatenate([a for a,b,c in parts]);m=np.concatenate([b for a,b,c in parts]);s=np.concatenate([c for a,b,c in parts])
 ii=np.argsort(s,kind='stable')
 g=rawmesh(P,tri[ii],m[ii]);g['type']=sector%4
 g['runs']=(np.bincount(s,minlength=8)*3).tolist()
 cells.append(g)
print('STATIC',len(cells),len(P),len(blobs),summary,round(time.perf_counter()-tic,2),flush=True)
del groups,P
def pose(p):return np.column_stack((p[:,0],p[:,2],-p[:,1],p[:,3],p[:,4],p[:,6],p[:,5])).astype('<f4')
def species(name):
 for k in ['远坡林冠','山林','林冠','山树','庭树','细叶','花篱','花丛','拱棚单元','黄色长椅','黄色茶几','菱形围网','拱形围网','广场棕榈','单车','球架','书柜','阅览桌','阅览椅','路灯','报告厅座椅','学生桌椅','电脑工位','通勤车','公交车','步行','衣物']:
  if name.startswith(k):return k
 return name.split(' ×')[0]
plants=defaultdict(list)
for a in D['places']:
 cat=species(a['n'])
 plants[(cat,*a['protos'])].append(pose(files[a['key']]))
batches=[]
for k,rows in plants.items():
 poses=np.concatenate(rows); key,*pr=k
 batches.append(dict(type=key,forms=pr,o=push(poses),n=len(poses)))
print('DYNAMIC',len(templates),len(batches),sum(x['n'] for x in batches),sorted(set(x['type'] for x in batches)))
cams={k:[c[0],xyz(c[1]),xyz(c[2]),round(c[3],3)] for k,c in D['cams'].items()}
lights=[]
for name,p,col,power,shape,d,width in N['lights']:
 if shape not in ['AREA','POINT','SPOT'] or power<4:continue
 lights.append([name,xyz(p),col,round(power,3),shape,round(width,2),xyz(d)])
def detailMap():
 # 2D map drawn locally from the same campus layout.
 model=Path('model') if Path('model/core.json').exists() else Path('../src')
 core=json.loads((model/'core.json').read_text('utf-8-sig'))
 layout=json.loads((model/'layout.json').read_text('utf-8-sig'))
 bld={k:v['points'] for k,v in core['buildings'].items()}
 bld.update({v['id']:v['points'] for v in layout['phaseC']})
 return dict(bld=bld,water=core['ponds']+[row[1] for row in layout['ponds']],walks=core['walks'],streets=layout['streets'],roads=[[row[1],row[2]] for row in layout['roads']],rails=layout['outertracks'],hills=layout['hills'],canal=layout['canal'])
header=dict(v=5,cells=cells,templates=templates,batches=batches,materials=palette,cams=cams,lights=lights,passthrough=[xyz(p) for p in D['walk']],map=detailMap())
info=json.dumps(header,separators=(',',':'),ensure_ascii=False).encode()
info+=b' '*((-len(info))%4)
with open(base/'campus.packet','wb') as f:
 f.write(struct.pack('<I',len(info)));f.write(info);f.write(blobs)
print('READY',len(blobs),len(info),round(time.perf_counter()-tic,3))
