from repos import *
from urllib.parse import quote
from hashlib import sha1
import io,zipfile,time
def blob_hash(raw):
 return sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()
def save(dest,raw,s):
 if blob_hash(raw)!=s:raise ValueError('hash '+str(dest))
 dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(raw)
def fetch(repo,sub):
 name=repo.split('/')[-1]; meta=json.loads((base/(name+'.json')).read_bytes())
 directory=base/name
 files={i['path']:i for i in meta['tree'] if i['type']=='blob' and any(i['path'].startswith(p) for p in sub) and 'mediapipe-' not in i['path']}
 if len(files)>60 and sum(i['size'] for i in files.values() if not (directory/i['path']).is_file())>30000000:
  try:
   u='https://codeload.github.com/'+repo+'/zip/'+meta['sha']
   with urllib.request.urlopen(u,timeout=110) as fp:z=zipfile.ZipFile(io.BytesIO(fp.read()))
   for f,x in files.items():save(directory/f,z.read(z.namelist()[0]+f),x['sha'])
   print(repo,'downloaded',len(files),flush=True);return
  except Exception as e:print('zip failed',repr(e),flush=True)
 def fetchone(arg):
  key,x=arg
  out=directory/key
  if out.is_file() and out.stat().st_size==x['size'] and blob_hash(out.read_bytes())==x['sha']:return
  for i in range(3):
   try:
    ref=[meta['sha'],'HEAD',meta['sha']][i]
    u='https://raw.githubusercontent.com/'+repo+'/'+ref+'/'+quote(key)
    save(out,get(u),x['sha']);return
   except Exception as e:erp=str(e);time.sleep(.25)
  raise RuntimeError(f'Failed to fetch {key} at {meta["sha"]}: {erp}')
 with concurrent.futures.ThreadPoolExecutor(8) as pool:list(pool.map(fetchone,files.items()))
 print(repo,'got',sum((directory/k).exists() for k in files),'of',len(files),flush=True)
if __name__=='__main__':fetch(sys.argv[1],sys.argv[2:])
