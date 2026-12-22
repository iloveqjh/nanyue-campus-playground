"""Convert the reviewed Blender bridge export to the campus packet's delta planes.

Usage: python tools/zidu-pack.py path/to/bridge-06.json
Mesh entries use [name, XYZ vertices, material names, [a, b, c, material] faces].
The result preserves the five-decimal precision of the reviewed 16 original meshes.
"""
from pathlib import Path
from base64 import b64encode
import json,sys,zlib
import numpy as np

def planes(a):
    v=np.ascontiguousarray(a,dtype='<i4').flatten()
    v[1:]-=v[:-1]
    return ((v<<1)^(v>>31)).astype('<u4').view('u1').reshape(-1,4).T.tobytes()

def pack(src):
    meshes=json.loads(src.read_text(encoding='utf8'))
    assert len(meshes)==16
    points=[];materials=[];names=[];offset=0
    runs=[[] for _ in range(8)]
    for name,p,m,t in meshes:
        # One vertex per point/material. Leave metalwork and embossed signs for close views.
        ids=[]
        for full in m:
            mat=full.split(' · ')[-1]
            if mat not in names:names.append(mat)
            ids.append(names.index(mat))
        f=np.asarray(t,dtype=np.int32)
        pair=(f[:,:3]<<8)+np.asarray(ids)[f[:,3],None]
        unique,mapped=np.unique(pair.ravel(),return_inverse=True)
        vertices=np.asarray(p)[unique>>8]
        points.append(vertices)
        materials.append(unique&255)
        tri=mapped.reshape(-1,3)+offset
        offset+=len(vertices)
        for i,mat in enumerate(m):
            # The deck, frame, roof, rails and landing participate in Rapier.
            # Keep hardware out of the controller's floor contacts.
            if '立体金字' in name or '卷云金边' in name: band=5
            elif '螺栓' in name or mat.endswith('防滑条'):band=7
            elif '菱形' in name:band=6
            elif '横向木板' in name or '方管' in name:band=2
            else:band=0
            runs[band].append(tri[f[:,3]==i])
    p=np.rint(np.concatenate(points)*100000)
    i=np.concatenate([arr for group in runs for arr in group])
    assert len(i)==sum(len(t) for *_,t in meshes) and i.max()<len(p)
    stream=planes(p.T)+planes(i)+np.concatenate(materials).astype('u1').tobytes()
    return dict(v=len(p),i=i.size,runs=[sum(t.size for t in group) for group in runs],
        materials=names,data=b64encode(zlib.compress(stream,9)).decode('ascii'))

if __name__=='__main__':
    out=Path(__file__).resolve().parents[1]/'model/zidu-06.json'
    out.write_text(json.dumps(pack(Path(sys.argv[1])),ensure_ascii=False,separators=(',',':')),encoding='utf8')
    print(out,out.stat().st_size)
