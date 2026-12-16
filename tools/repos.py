from pathlib import Path
import urllib.request,json,sys,concurrent.futures
base=Path('sources')
def get(url):
 req=urllib.request.Request(url,headers={'User-Agent':'NanyueCampus-dev'})
 with urllib.request.urlopen(req,timeout=25) as fp:return fp.read()
def readrepo(repo):
 try:
  name=repo.split('/')[-1]; path=base/(name+'.json')
  if not path.is_file():
   d=get('https://api.github.com/repos/'+repo+'/git/trees/HEAD?recursive=1')
   path.write_bytes(d)
  data=json.loads(path.read_bytes())
  files=[x for x in data['tree'] if x['type']=='blob']
  print(name,len(files),data['sha'],round(sum(i['size'] for i in files)/1e6,1),'MB',str([x['path'] for x in files if x['path'].lower().endswith(('.vrm','.glb','.gltf'))][:5])[:285],flush=True)
 except Exception as e:print(repo,type(e).__name__,str(e)[:204])
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(6) as pool:list(pool.map(readrepo,sys.argv[1:]))
