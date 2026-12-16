"""Derive interior slopes for the interactive version only, using the model's actual water outlines.
Depths are play-scale values, not surveyed depths. Land and the architectural Blend stay untouched.
"""
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates

class Beds:
 def __init__(self,meshes,files):
  self.areas=[]
  for mesh in meshes:
   if mesh['proto'] or '水面 · 细波' not in mesh['m']:continue
   key=mesh['key']
   triangles=files['p'+key][files['i'+key][files['m'+key]==mesh['m'].index('水面 · 细波')]]
   # Skip the narrow, already graded drainage channel and the undersides of solid water meshes.
   top=float(triangles[:,:,2].max())
   if top<-.5:continue
   triangles=triangles[np.all(triangles[:,:,2]>top-.009,axis=1)]
   xy=triangles[:,:,:2].astype('f8')
   lower=np.floor(xy.min((0,1)))-1;upper=np.ceil(xy.max((0,1)))+1
   # Split widely separated ponds before rasterisation to keep memory local.
   if max(upper-lower)>950:
    for component in self.parts(xy):self.grid(component,top,1.55)
   else:self.grid(xy,top,2.48 if top>1. else 1.8)
 @staticmethod
 def parts(xy):
  groups=[];used=set()
  vertices={}
  for j,tri in enumerate(xy):
   for pt in tri:vertices.setdefault(tuple(pt),[]).append(j)
  for i in range(len(xy)):
   if i in used:continue
   cluster=[];queue=[i]
   while queue:
    j=queue.pop()
    if j in used:continue
    used.add(j);cluster.append(j)
    for pt in xy[j]:queue.extend(vertices[tuple(pt)])
   groups.append(xy[cluster])
  return groups
 def grid(self,xy,top,depth):
  origin=np.floor(xy.min((0,1)))-11
  span=(np.ceil(xy.max((0,1)))-origin+11)*2
  cover=np.zeros(tuple(span.astype(int)+1),dtype=bool)
  for tri in (xy-origin)*2:
   a,b,c=tri
   left,down=np.floor(tri.min(0)).astype(int);right,up=np.ceil(tri.max(0)).astype(int)
   u=b-a;v=c-a;det=u[0]*v[1]-v[0]*u[1]
   if abs(det)<1e-8:continue
   x=np.arange(left,right+1)[:,None]-a[0];y=np.arange(down,up+1)[None,:]-a[1]
   r=(v[1]*x-v[0]*y)/det;t=(u[0]*y-u[1]*x)/det
   cover[left:right+1,down:up+1]|=(r>=-1.e-6)&(t>=-1.e-6)&(r+t<1.000001)
  inside=distance_transform_edt(cover)*.5
  shore=np.maximum(0,inside-.83)
  bed=np.where(cover,top-np.minimum(depth,shore*.51),1e4)
  close=(distance_transform_edt(~cover)<18)&(inside<depth/.51+10.)
  self.areas.append((origin,origin+span*.5,bed.astype('f4'),close))
 def lower(self,p,ix,mid):
  # Only split the seven-metre terrain grid near banks. All new vertices are midpoints.
  planar=p[:,[0,2]].copy();planar[:,1]*=-1
  ctr=planar[ix].mean(1)
  split=np.zeros(len(ix),dtype=bool)
  for lo,hi,bed,close in self.areas:
   within=np.flatnonzero((ctr[:,0]>lo[0])&(ctr[:,0]<hi[0])&(ctr[:,1]>lo[1])&(ctr[:,1]<hi[1]))
   x,y=np.rint((ctr[within]-lo)*2).astype(int).T
   split[within]|=close[x,y]
  if np.any(split):
   sel=ix[split];lng=np.ptp(planar[sel],axis=1).max(1)
   split[np.flatnonzero(split)[lng<2]]=False
  if np.any(split):
   sel=ix[split].astype('i');km=mid[split]
   for _ in range(3):
    a,b,c=sel.T
    edges=np.sort(np.vstack((np.stack((a,b),1),np.stack((b,c),1),np.stack((c,a),1))),axis=1)
    pairs,unique=np.unique(edges,axis=0,return_inverse=True)
    d,e,f=unique.reshape(3,-1)+len(p)
    p=np.concatenate([p,(p[pairs[:,0]]+p[pairs[:,1]])*.5])
    sel=np.vstack([np.stack(q,axis=1) for q in [(a,d,f),(d,b,e),(f,e,c),(d,e,f)]])
    km=np.tile(km,4)
   ix=np.vstack([ix[~split],sel]).astype('i')
   mid=np.r_[mid[~split],km]
   planar=p[:,[0,2]].copy();planar[:,1]*=-1
  for lo,hi,bed,close in self.areas:
   ids=np.flatnonzero((planar[:,0]>lo[0])&(planar[:,0]<hi[0])&(planar[:,1]>lo[1])&(planar[:,1]<hi[1]))
   depths=map_coordinates(bed,((planar[ids]-lo)*2).T,order=1,mode='nearest')
   p[ids,1]=np.minimum(p[ids,1],depths)
  return p,ix,mid
