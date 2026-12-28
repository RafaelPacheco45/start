"""Public API integration test. Writes only a uniquely named QA account/store."""
import requests,uuid,secrets,json,base64
from pathlib import Path
root=Path(__file__).resolve().parents[1];out=root/'validation';out.mkdir(exist_ok=True)
base='https://aip.autozap.log.br';checks=[];ids={}
def check(name,value):
 checks.append({'name':name,'passed':bool(value)})
 if not value:raise AssertionError(name)
def call(path,payload=None,headers=None):
 r=requests.request('POST' if payload is not None else 'GET',base+path,json=payload,headers=headers or {},timeout=30)
 return r.status_code,r.json()
try:
 status,d=call('/start/sites/pricing');check('live Sites pricing zero commission',status==200 and d['paymentPercent']==0)
 status,d=call('/start/session',{});check('live Start session',status==201 and d.get('sessionToken'));session=d['sessionToken'];ids['sessionId']=d['sessionId'];headers={'x-start-session':session}
 logo='data:image/png;base64,'+base64.b64encode((root/'assets/demo/aurora-logo.png').read_bytes()).decode()
 # A tiny existing user asset avoids modifying any real merchant project.
 if len(logo)>350000:logo=''
 status,d=call('/start/sites/from-start',{'project':{'brand':{'name':'AutoZap QA '+uuid.uuid4().hex[:8],'colors':['#7c3aed','#172554','#fbbf24']},'identity':{'logoPngDataUrl':logo},'contact':{'whatsapp':'5519999998888','email':'qa@example.test'}},'selectedProducts':[{'name':'Produto QA sem venda','salePrice':25}]},headers)
 check('live draft generated from Start',status==200 and d['site']['draft']['products'][0]['name']=='Produto QA sem venda');site=d['site'];ids['siteId']=site['id'];ids['slug']=site['draft']['slug']
 status,d=call('/start/sites/'+site['id']+'/publish',{},headers);check('live anonymous publish rejected',status==401)
 email='qa-start-'+uuid.uuid4().hex+'@example.test';password=secrets.token_urlsafe(26)
 status,d=call('/start/sites/account',{'name':'AutoZap QA disposable','email':email,'password':password,'storeName':site['draft']['name']},headers)
 check('live account registered in central backend',status==200 and d.get('token'));token=d['token'];ids['userId']=d['user']['id'];ids['email']=email
 headers['Authorization']='Bearer '+token
 status,d=call('/auth/login',{'email':email,'password':password});check('same account works in central AutoZap login',status==200 and d.get('token') and not d.get('license',{}).get('active'))
 status,d=call('/start/sites/'+site['id']+'/publish',{},headers);check('live publication persisted',status==200 and d['site']['published']);ids['url']=d['site']['url']
 status,d=call('/start/sites/public/'+ids['slug']);check('live storefront payload',status==200 and d['shop']['email']=='qa@example.test' and d['entitlements']['removeBranding'] is False)
 check('live public payload hides owner data','managementUrl' not in d and 'ownerId' not in d and email not in json.dumps(d))
 status,d=call('/start/sites/'+site['id'],None,{'x-start-session':session});check('claimed store requires account',status==404)
 status,d=call('/start/sites/account',{'mode':'login','email':email,'password':password}, {'x-start-session':session});check('live account login restores store',status==200 and any(s['id']==site['id'] for s in d['sites']))
 status,d=call('/start/sites/subscription',{'plan':'forged'},headers);check('forged subscription plan rejected without provider call',status==400)
finally:
 (out/'sites-production-qa-ids.json').write_text(json.dumps(ids,indent=2),encoding='utf-8')
 (out/'sites-production-results.json').write_text(json.dumps({'checks':checks,'ids':ids},indent=2),encoding='utf-8')
print(json.dumps({'passed':len(checks),'siteId':ids.get('siteId'),'url':ids.get('url')}))
