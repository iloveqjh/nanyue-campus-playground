from pathlib import Path
import json,collections as C
import numpy as np,sys
base=Path('cache')
D=json.loads((base/'scene.json').read_text('utf8'))
N=json.loads((base/'night.json').read_text('utf8'))
M=D['meshes']
if __name__=='__main__':
 z=np.load(base/'geometry.npz')
 g=C.Counter();m=C.Counter()
 for o in M:
  if o['proto']:continue
  g[o['c']]+=o['t']
  for k,num in zip(o['m'],np.bincount(z['m'+o['key']])):m[k]+=num
 print('groups',' '.join('%s:%d'%(k,v) for k,v in g.most_common()))
 print('large',' '.join('%s:%d'%(o['n'],o['t']) for o in sorted(M,key=lambda o:-o['t'])[:32]))
 print('modifiers',C.Counter(str(o['mods']) for o in M))
 print('templates',' '.join('%s %s'%(a['n'],[M[int(k)]['t'] for k in a['protos']]) for a in D['places']))
 a=D['materials'];n=N['materials']
 with open('cache/materials.txt','w',encoding='utf8') as out:
  for k in sorted(a,key=lambda k:-m[k]):
   p=a[k];q=n.get(k,{})
   print(k,m[k],p['diff'],p['base'],p.get('mod','-'),round(p.get('glow',0),2),q.get('base'),round(q.get('glow',0),2),q.get('dynamic','-'),file=out)
 with open('cache/meshes.txt','w',encoding='utf8') as out:
  for o in M:
   print(o['key'],o['n'],o['t'],np.round(o['bb'],1).ravel().tolist(),','.join(o['m'][:3]),file=out)
 with open('cache/places.txt','w',encoding='utf8') as out:
  for i,(n,p,f,l,sy) in D['cams'].items():print(i,n,np.round(p,2),np.round(f,2),l,sy,file=out)
