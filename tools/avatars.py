"""Pack game-ready meshes and retarget CC0 clips to the shared T pose."""
from pathlib import Path
import json,struct,gzip,io,hashlib,subprocess,concurrent.futures
import numpy as np
from scipy.spatial.transform import Rotation as Rotation,Slerp
import imageio_ffmpeg
base=Path("sources")
out=Path("cache")/"actors.pack.gz"
class Document:
 def __init__(self,path):
  if path.suffix=='.vrm':
   raw=path.read_bytes()
   end=20+struct.unpack_from('<I',raw,12)[0]
   self.doc=json.loads(raw[20:end]);self.bin=raw[end+8:]
  else:
   self.doc=json.loads(path.read_bytes());self.bin=path.with_suffix('.bin').read_bytes()
  self.nodes=self.doc['nodes']
  self.parent={c:i for i,n in enumerate(self.nodes) for c in n.get('children',[])}
 def buf(self,b):
  v=self.doc['bufferViews'][b]
  assert 'byteStride' not in v
  k=v.get('byteOffset',0)
  return self.bin[k:k+v['byteLength']]
 def read(self,i):
  a=self.doc['accessors'][i]
  typ={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}
  dtype=typ[a['componentType']]
  if 'sparse' in a:
   s=a['sparse'];ids=np.frombuffer(self.buf(s['indices']['bufferView']),typ[s['indices']['componentType']])
   out=np.zeros((a['count'],3),'f')
   out[ids]=np.frombuffer(self.buf(s['values']['bufferView']),dtype).reshape(-1,3)
   return out
  return np.frombuffer(self.buf(a['bufferView']),dtype,offset=a.get('byteOffset',0)).reshape(a['count'],-1)
def sample(doc,clip):
 nodes=doc.nodes
 length=max(doc.doc['accessors'][s['input']]['max'][0] for s in clip['samplers'])
 count=round(length*30)+1; ts=np.linspace(0,length,count)
 loc=[np.tile(n.get('translation',[0,0,0]),(count,1)) for n in nodes]
 rot=[Rotation.from_quat(np.tile(n.get('rotation',[0,0,0,1]),(count,1))) for n in nodes]
 for c in clip['channels']:
  i,path=c['target']['node'],c['target']['path']
  sm=clip['samplers'][c['sampler']]
  t=doc.read(sm['input']).ravel();v=doc.read(sm['output'])
  if path=='rotation':rot[i]=Slerp(t,Rotation.from_quat(v))(ts.clip(t[0],t[-1]))
  if path=='translation':loc[i]=np.stack([np.interp(ts,t,row) for row in v.T],axis=-1)
 order=[]
 def visit(i):
  order.append(i)
  for j in nodes[i].get('children',[]):visit(j)
 for i in range(len(nodes)):
  if i not in doc.parent:visit(i)
 for i in order:
  if i in doc.parent:
   j=doc.parent[i]
   loc[i]=rot[j].apply(loc[i])+loc[j]
   rot[i]=rot[j]*rot[i]
 return length,{n['name']:[p,r] for n,p,r in zip(nodes,loc,rot)}
class Bank:
 def __init__(self):
  self.actor={};self.clip={};self.pixels={};self.bytes=bytearray()
 def write(self,a):
  raw=a if isinstance(a,bytes) else a.tobytes()
  self.bytes+=bytes(-len(self.bytes)%4);loc=[len(self.bytes),len(raw)]
  self.bytes+=raw;return loc
 def dump(self):
  raw=json.dumps(dict(actor=self.actor,clip=self.clip,pixels=self.pixels),separators=(',',':')).encode()
  raw+=b' '*(-len(raw)%4)
  out.write_bytes(gzip.compress(struct.pack('<I',len(raw))+raw+self.bytes,compresslevel=8,mtime=0))
  print(out,out.stat().st_size,flush=True)
if __name__=='__main__' and '--probe' in __import__('sys').argv:
 doc=Document(next(base.glob('gltf-*/glTF/*.gltf')))
 for c in doc.doc['animations']:
  if c['name'] not in ['A_TPose','Walk_Loop','Idle_Loop','Jog_Fwd_Loop','Pistol_Aim_Neutral']:continue
  t,data=sample(doc,c)
  print(c['name'],round(t,2),[data['DEF-'+k][0][0].round(3).tolist()for k in ['hips','foot.L','upper_arm.L','hand.L','hand.R','head']])
def clips(bank,skeleton):
 doc=Document(next(base.glob('gltf-*/glTF/*.gltf')))
 files={'Idle_Loop':'idle','Idle_Talking_Loop':'talk','Walk_Loop':'walk','Jog_Fwd_Loop':'jog','Sprint_Loop':'sprint','Jump_Loop':'air','Swim_Fwd_Loop':'swim','Swim_Idle_Loop':'float','Pistol_Aim_Neutral':'aim','Pistol_Idle_Loop':'carry','Spell_Simple_Shoot':'cast','Sword_Attack':'slash','Sword_Idle':'staff','Hit_Chest':'hurt','Punch_Cross':'hit','Dance_Loop':'dance','PickUp_Table':'hold','Crouch_Fwd_Loop':'stalk','Death01':'collapse','Interact':'wave'}
 mapping=dict(pelvis='hips',spine_01='spine.001',spine_02='spine.002',spine_03='spine.003',head='head',neck_01='neck')
 for side in ['l','r']:
  for a,b in dict(clavicle='shoulder',upperarm='upper_arm',lowerarm='forearm',thigh='thigh',calf='shin',foot='foot',hand='hand',ball='toe').items():mapping[a+'_'+side]=b+'.'+side.upper()
  for a,b in dict(index='f_index',middle='f_middle',pinky='f_pinky',thumb='thumb',ring='f_ring').items():
   for k in '123':mapping[a+'_0'+k+'_'+side]=b+'.0'+k+'.'+side.upper()
 ids={n['name']:i for i,n in enumerate(skeleton.nodes)}
 names={ids[k]:'DEF-'+v for k,v in mapping.items()}
 _,ref=sample(doc,next(c for c in doc.doc['animations'] if c['name']=='A_TPose'))
 for clip in doc.doc['animations']:
  if clip['name'] not in files:continue
  key=files[clip['name']]
  length,x=sample(doc,clip)
  absolute={i:x[n][1]*ref[n][1][0].inv() for i,n in names.items()}
  v=(x['DEF-hips'][0]-ref['DEF-hips'][0][0])/.917
  # The fitted VRM is already in a zero-rotation T pose. Transform the
  # animated world delta into the local space of its animated parent.
  curves=[];ids=[]
  for i in sorted(names):
   parent=absolute.get(skeleton.parent[i])
   diff=(parent.inv()*absolute[i] if parent is not None else absolute[i]).as_quat()
   if np.max(np.abs(diff[:,:3]))<.001:continue
   ids.append(i);curves.append(diff)
  curves=np.stack(curves,axis=1)
  q=np.rint(curves.clip(-1,1)*32767).astype('<i2')
  bank.clip[key]=dict(t=round(length,5),n=len(v),i=ids,q=bank.write(q),v=bank.write(v.astype('<f4')))
def encode(arg):
 k,data,size=arg
 out=base/'pixels'/(k+'.webp');out.parent.mkdir(exist_ok=True)
 if not out.is_file():
  cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-v','error','-threads','1','-i','pipe:0','-vf',f'scale={size}:{size}:flags=lanczos','-frames:v','1','-c:v','libwebp','-quality','87','-compression_level','5','-y',str(out)]
  subprocess.run(cmd,input=data,check=True)
 return (k,out.read_bytes())
def character(bank,texdata,path):
 d=Document(path)
 js=d.doc
 bones=js['skins'][0]['joints']
 assert bones==list(range(len(bones))) and all('rotation' not in d.nodes[i] for i in bones)
 body=dict(b=[[d.nodes[i]['name'],d.parent.get(i,-1),*np.array(d.nodes[i].get('translation',[0,0,0])).round(6).tolist()] for i in bones],parts=[])
 for obj in js['meshes']:
  name=obj['name'];pr=obj['primitives'][0]
  if name in ('teeth_front','tongue01'):continue
  a=pr['attributes']
  mat=js['materials'][pr['material']]
  tex=js['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]
  buf=d.buf(js['images'][tex['source']]['bufferView'])
  size=1024 if name=='body' else 512 if 'eye' in name else 512 if ('shoe' in name or 'hair' in name or len(d.read(a['POSITION']))<1300) else 1024
  if path.stem in ('guide','guest','reader','studio','walker','brute','rush'):size=min(size,256 if 'eye' in name else 512)
  key=hashlib.sha256(buf+str(size).encode()).hexdigest()[:16]
  texdata[key]=(key,buf,size)
  # Keep vertices used by the fitted clothes only. Quantization is sub-mm in metres.
  use,idx=np.unique(d.read(pr['indices']).ravel(),return_inverse=True)
  j=d.read(a['JOINTS_0'])[use]
  pos=d.read(a['POSITION'])[use];uv=d.read(a['TEXCOORD_0'])[use]
  assert abs(pos).max()<3.9 and abs(uv).max()<1.98
  weights=d.read(a['WEIGHTS_0'])[use]
  weights=np.rint(weights*255).astype('i4')
  weights[np.arange(len(use)),weights.argmax(axis=1)]+=255-weights.sum(axis=1)
  pn=np.rint(pos*8192).astype('<i2');uv=np.rint(uv*16384).astype('<i2')
  normal=np.rint(d.read(a['NORMAL'])[use]*127).astype('i1')
  blink=np.zeros_like(pos)
  # Rest expression is baked only into non-hostile actors. Subtract the opening
  # delta from the blink so each lid still closes at the original pose.
  living=path.stem not in ('walker','brute','rush')
  wide={'ji':.2,'yan':.175,'lin':.16,'xing':.132}.get(path.stem,.097)
  smile={'ji':.545,'lin':.716,'yan':.39,'xing':.411,'yao':.14}.get(path.stem,.283)
  for t,keyname in zip(pr.get('targets',[]),obj.get('extras',{}).get('targetNames',[])):
   if keyname.startswith('eyeBlink'):blink+=d.read(t['POSITION'])[use]
   if living and keyname.startswith(('mouthSmile','eyeWide','browOuterUp','browInnerUp')):
    factor=smile if keyname.startswith('mouth') else wide if keyname.startswith('eye') else .14
    delta=d.read(t['POSITION'])[use]*factor
    pn+=np.rint(delta*8192).astype('i2')
    if keyname.startswith('eye'):blink-=delta
  compact=np.concatenate([j.astype('u1'),weights.astype('u1')],axis=1)
  p=dict(n=len(use),name=name,tex=key,a=int(mat['alphaMode']=='MASK'),p=bank.write(pn),uv=bank.write(uv),norm=bank.write(normal),s=bank.write(compact),i=bank.write(idx.astype('<u2')))
  if abs(blink).max()>.0004:p['e']=bank.write(np.rint((blink*4800).clip(-127,127)).astype('i1'))
  body['parts'].append(p)
 bank.actor[path.stem]=body
 print(path.stem,sum(x['n'] for x in body['parts']),'verts',flush=True)
if __name__=='__main__' and '--probe' not in __import__('sys').argv:
 bank=Bank()
 clips(bank,Document(base/'actors'/'ji.vrm'))
 texdata={}
 for path in sorted((base/'actors').glob('*.vrm')):character(bank,texdata,path)
 with concurrent.futures.ThreadPoolExecutor(4) as pool:
  for k,buf in pool.map(encode,texdata.values()):bank.pixels[k]=bank.write(buf)
 bank.dump()
