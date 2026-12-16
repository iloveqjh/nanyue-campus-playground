"""Pack the same georeferenced land samples as v0.5 for the real-time surface.
The game has a cached output. To recalculate, pass src/land.npz from the terrain build.
"""
from pathlib import Path
import sys
import numpy as np
import gzip
from scipy.ndimage import gaussian_filter
from scipy.interpolate import RegularGridInterpolator

def encode(path):
    with np.load(path) as land:
        axis=land['axis']
        # World X is survey X, and world Z is minus survey Y.
        x,z=np.meshgrid((np.arange(512)-255.5)*10,(np.arange(512)-255.5)*10)
        def sample(key):
            return RegularGridInterpolator((axis,axis),land[key])((-z,x))
        green=sample('tint')
        rel=sample('height')
        rows=land['trees']
    # Larger clusters were sampled on a wider grid outside the campus.
    dots=np.zeros_like(green)
    u=(rows[:,0]/10+256).astype(int)
    v=(-rows[:,1]/10+256).astype(int)
    np.add.at(dots,(v,u),np.minimum((rows[:,3]/6)**2,8))
    cover=np.clip(.85*gaussian_filter(dots,.85)+.28*gaussian_filter(dots,2.5),0,1)
    # The relief term biases light in ravines, but never overrides the real shadows.
    relief=np.clip((rel-gaussian_filter(rel,3.5))*.012,-.105,.105)
    canopy=np.clip(cover*.79-relief+.11,0,1)
    data=np.stack([green,255*canopy],axis=-1).round().astype('u1')
    dst=Path('cache/land.gz')
    dst.write_bytes(gzip.compress(data.tobytes(),compresslevel=9,mtime=0))
    print(dst,dst.stat().st_size,'bytes. Value range',data.min(axis=(0,1)),data.max(axis=(0,1)))
if __name__=='__main__': encode(sys.argv[1])