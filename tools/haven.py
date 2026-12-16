"""Fetch and verify Poly Haven's CC0 source material for the local renderer.
The executable game never accesses this API. Build inputs are archived separately.
"""
import json, hashlib, sys, time, concurrent.futures, urllib.request
from pathlib import Path
root=Path('sources/haven')
root.mkdir(parents=True,exist_ok=True)
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'NanyueCampusInteractive/0.7'})
    for i in range(3):
        try:
            with urllib.request.urlopen(req,timeout=48) as r:return r.read()
        except Exception:
            if i==2:raise
            time.sleep(.6*(i+1))
def files(name):
    meta=root/(name+'.json')
    if not meta.exists():meta.write_bytes(get('https://api.polyhaven.com/files/'+name))
    return json.loads(meta.read_bytes())
def fetch(name,key,resolution='1k',kind='jpg'):
    item=files(name)[key][resolution][kind]
    p=root/item['url'].rsplit('/',1)[-1]
    check=lambda data:hashlib.md5(data).hexdigest()==item['md5']
    if not p.is_file() or not check(p.read_bytes()):
        data=get(item['url'])
        if not check(data):raise ValueError('hash mismatch for '+p.name)
        p.write_bytes(data)
    return p
def run(q):
    p=q.split(':')
    try:
        if len(p)==1:
            data=files(p[0]);k='hdri' if 'hdri' in data else 'Diffuse' if 'Diffuse' in data else 'glTF'
            print(q,list(data)[:13],{k:list(data.get(k,{}).get('1k',{}))},flush=True)
        else:print(fetch(*p),flush=True)
    except Exception as e:
        print('error',q,str(e)[:104],flush=True)
        return False
    return True
if __name__=='__main__':
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        if False in list(pool.map(run,sys.argv[1:])):sys.exit(1)

