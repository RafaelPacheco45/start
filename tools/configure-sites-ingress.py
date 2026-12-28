"""Add the tenant gateway without changing any existing hostname ingress."""
import importlib,json,datetime
from pathlib import Path
cf=importlib.import_module('cloudflare-sites')
account=cf.data['accountID'];tunnel='efd8caa1-e896-4b16-a2b5-6b1fc37b7dfa'
path='accounts/'+account+'/cfd_tunnel/'+tunnel+'/configurations'
before=cf.api(path);assert before.get('success'), 'Cannot read tunnel configuration'
folder=Path(__file__).resolve().parents[1]/'validation';folder.mkdir(exist_ok=True)
(folder/('tunnel-before-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json')).write_text(json.dumps(before,indent=2))
config=before['result']['config'];ingress=config['ingress'];hostname='*.autozap.log.br'
existing=next((i for i in ingress if i.get('hostname')==hostname),None)
if existing:assert existing['service']=='http://localhost:3094','Conflicting wildcard ingress exists; stopped'
else:
 assert 'hostname' not in ingress[-1],'Expected terminal catch-all route'
 ingress.insert(len(ingress)-1,{'hostname':hostname,'service':'http://localhost:3094'})
 result=cf.api(path,'PUT',{'config':config});assert result.get('success'),str(result.get('errors'))
after=cf.api(path);assert after.get('success')
assert any(i.get('hostname')==hostname and i.get('service')=='http://localhost:3094' for i in after['result']['config']['ingress'])
print(json.dumps({'ingressReady':True,'version':after['result']['version'],'dnsStillRequired':True}))
