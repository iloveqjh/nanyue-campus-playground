"""Classify an outer strip for the landscape shader, not an online map.
Run after district-samples.py. Scene ID S2A_49QFE_20261007_0_L2A.
"""
from pathlib import Path
from scipy.ndimage import map_coordinates, distance_transform_edt
import numpy as np
import gzip
root=Path('sources/terrain')
item='S2A_49QFE_20261007_0_L2A'
def band(label):
    return np.load(root/(item+'-'+label+'.npz'))['band'].astype('float32')
scl=band('SCL')
red,near,green=band('B04'),band('B08'),band('B03')
# Interpolate over invalid, cloud, cirrus, shadow and snow from the nearest
# usable sample. The original scene is clear across most of the window.
invalid=np.isin(scl,[0,1,3,8,9,10,11])
print('screened (pixels)',int(invalid.sum()),'of',scl.size)
ii,jj=distance_transform_edt(invalid,return_indices=True,return_distances=False)
water=(green-near)/np.maximum(1,green+near)
vegetation=(near-red)/np.maximum(1,near+red)
wet=np.maximum((scl==6)*.96,np.clip((water+.14)*2.6,0,1))
# Preserve dark forest and light bare or built ground independently.
colour=.21+.79*np.clip(vegetation,0,1)
colour=colour*(1.-wet)+.023*wet
tone=np.clip((red+green-400.)/2510.,0,1)
print('percentiles',np.percentile(vegetation,[5,25,50,90]),np.percentile(tone,[5,25,50,90]))
xx,zz=np.meshgrid((np.arange(1024)-511.5)*20,(np.arange(1024)-511.5)*20)
a=np.radians(36.3)
u=xx*1.065+54-72
v=-zz*1.065+28+221
east=u*np.cos(a)-v*np.sin(a)
north=u*np.sin(a)+v*np.cos(a)
grid=[899.5-north/20,899.5+east/20]
assert np.min(grid)>0 and np.max(grid)<1799
def at(x,steps):
    values=map_coordinates(x[ii,jj],grid,order=1)
    # Land class and albedo variations in the far field are deliberately broad.
    return (np.rint(values*steps)*255/steps).round().astype('uint8')
arr=np.stack([at(colour,31),at(tone,15)],axis=-1)
out=Path('cache/district.gz')
out.write_bytes(gzip.compress(arr.tobytes(),9,mtime=0))
print(out,out.stat().st_size)