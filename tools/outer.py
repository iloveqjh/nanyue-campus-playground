"""Distant terrain ring from the retained Copernicus GLO-30 tile.

Input: path to v0.5 working directory (dem.tif, src/land.npz and
src/district.json). Only the numeric coordinate transform is consumed.
The inner vertices weld to the original terrain edge. Not a playable zone.
"""
from pathlib import Path
import gzip
import json
import sys
import struct
import numpy as np
from scipy.ndimage import map_coordinates
import pyproj
import rasterio

def build(root):
    config=json.loads((root/'src/district.json').read_text('utf8'))
    a=np.radians(config['angle_deg'])
    dx,dy,scale=config['fit']
    ox,oy=config['reference']
    cx,cy=config['origin']
    to_geo=pyproj.Transformer.from_crs(config['projection'],4326,always_xy=True)
    with np.load(root/'src/land.npz') as primary:
        h=primary['height']
        ring=np.concatenate([h[0,:-1],h[:-1,-1],h[-1,:0:-1],h[:0:-1,0]])
        axis=primary['axis']
    size=len(axis)-1
    assert np.allclose(axis,-axis[::-1])
    x0,y0=axis[:-1],axis[0]*np.ones_like(axis[:-1])
    p=np.concatenate([x0,-y0,-x0,y0]).astype(float)
    q=np.concatenate([y0,x0,-y0,-x0]).astype(float)
    rings=31
    rmax=18900
    scale_r=np.linspace(0.,1.,rings+1)[:,None]*(rmax/np.hypot(p,q)-1.)+1.
    u,v=p*scale_r*scale+dx-ox,q*scale_r*scale+dy-oy
    east,north=cx+u*np.cos(a)-v*np.sin(a),cy+u*np.sin(a)+v*np.cos(a)
    lon,lat=to_geo.transform(east,north)
    with rasterio.open(root/'dem.tif') as raster:
        cols,rows=~raster.transform*(lon,lat)
        assert (cols.min()>.5 and rows.min()>.5 and cols.max()<raster.width-.5 and rows.max()<raster.height-.5)
        terrain=map_coordinates(raster.read(1),[rows-.5,cols-.5],order=1)
        h=np.maximum(-3.5,(terrain-29)/scale)
    print('inner seam original max error',float(np.max(np.abs(h[0]-ring))))
    assert np.max(np.abs(h[0]-ring))<.31
    h[0]=ring
    assert np.isfinite(h).all()
    data=(struct.pack('<HHI',size,rings,rmax)+axis.astype('<i2').tobytes()+
          np.rint(h*4.).astype('<i2').tobytes())
    dst=Path('cache/outer.gz')
    dst.write_bytes(gzip.compress(data,9,mtime=0))
    print(dst,dst.stat().st_size,'bytes',h.shape,round(h.min(),1),round(h.max(),1))
if __name__=='__main__':build(Path(sys.argv[1]))