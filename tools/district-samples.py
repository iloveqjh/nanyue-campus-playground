"""Cache public Copernicus L2A bands in a cropped window for distant colours.
Uses HTTP byte ranges into the level 2A COG, never the full tile. No uploads.
"""
import os, sys
from pathlib import Path
import numpy as np
import rasterio
from rasterio.windows import from_bounds
from rasterio.enums import Resampling
import io
import requests
from urllib3.util.retry import Retry
class RangeFile(io.RawIOBase):
    """A small seekable range reader for cloud optimized raster windows."""
    def __init__(self,url):
        super().__init__()
        self.url=url
        self.offset=0
        self.cache={}
        self.size=None
        self.s=requests.Session()
        retry=Retry(total=3,backoff_factor=.5,status_forcelist=[429,500,502,503,504])
        self.s.mount('https://',requests.adapters.HTTPAdapter(max_retries=retry))
        self.load(0,65536)
    def load(self,at,count):
        with self.s.get(self.url,headers={'Range':f'bytes={at}-{at+count-1}'},stream=True,timeout=20) as resp:
            if resp.status_code!=206: raise IOError('The COG server did not return a partial response')
            self.size=int(resp.headers['Content-Range'].split('/')[-1])
            self.cache[at]=resp.content
    def seekable(self): return True
    def readable(self): return True
    def seek(self,where,whence=0):
        self.offset=where+(0,self.offset,self.size)[whence]
        return self.offset
    def tell(self):return self.offset
    def read(self,n=-1):
        pos=self.offset
        if pos>=self.size or n==0:return b''
        n=self.size-pos if n<0 else min(n,self.size-pos)
        self.offset+=n
        for a,buf in self.cache.items():
            if a<=pos and pos+n<=a+len(buf):
                return buf[pos-a:pos-a+n]
        self.load(pos,max(n,786432))
        return self.cache[pos][:n]
    def readinto(self,target):
        result=self.read(len(target))
        target[:len(result)]=result
        return len(result)
    def close(self):
        self.s.close()
        super().close()
from concurrent.futures import ThreadPoolExecutor

root=Path('sources/terrain')
root.mkdir(parents=True,exist_ok=True)
cx,cy=643190,2454850
def crop(code):
    item,band=code
    target=root/(item+'-'+band+'.npz')
    if target.exists():
        return
    dt=item[10:18]
    href=f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/49/Q/FE/{dt[:4]}/{int(dt[4:6])}/{item}/{band}.tif'
    print('read',item,band,flush=True)
    def open_remote(path,mode='rb'):
        return RangeFile(href)
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'):
        with rasterio.open(band+dt+'.tif',opener=open_remote) as d:
            assert d.crs.to_epsg()==32649
            width=18000.
            window=from_bounds(cx-width,cy-width,cx+width,cy+width,transform=d.transform)
            print(item,band,'grid',d.shape,'overviews',d.overviews(1),flush=True)
            x=d.read(1,window=window,out_shape=(1800,1800),resampling=Resampling.nearest if band=='SCL' else Resampling.bilinear)
            print(item,band,x.dtype,x.shape,int(x.min()),int(x.max()),'valid','%.2f'%np.mean(x>0),flush=True)
            np.savez_compressed(target,band=x)
if __name__=='__main__':
    codes=sys.argv[1:] or ['S2A_49QFE_20261007_0_L2A']
    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(crop,[(item,b) for item in codes for b in ['SCL','B04','B08','B03']]))