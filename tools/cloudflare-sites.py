"""Use the user's existing Cloudflare origin certificate without exposing credentials."""
import base64,json,re,urllib.request,urllib.error
from pathlib import Path
certificate=Path.home()/'.cloudflared/cert.pem'
data=json.loads(base64.b64decode(''.join(line for line in certificate.read_text().splitlines() if not line.startswith('-----'))))
token=data.get('apiToken') or data.get('APIToken')
def api(path,method='GET',payload=None):
 req=urllib.request.Request('https://api.cloudflare.com/client/v4/'+path,method=method,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},data=json.dumps(payload).encode() if payload is not None else None)
 try:
  with urllib.request.urlopen(req,timeout=25) as response:return json.load(response)
 except urllib.error.HTTPError as error:return json.load(error)
if __name__=='__main__':
 result=api('zones?name=autozap.log.br')
 print(json.dumps({'success':result.get('success'), 'zones':[{k:z.get(k) for k in ['id','name','plan']} for z in result.get('result',[])]}))
