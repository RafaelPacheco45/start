"""Create exactly one AutoZap wildcard record with existing authorized credentials.

Optional CLOUDFLARE_API_TOKEN must grant Zone Read and DNS Edit for autozap.log.br.
Never supply a token on the command line or commit it to the repository.
"""
from pathlib import Path
import os,importlib,json,urllib.request,urllib.error,datetime
cf=importlib.import_module('cloudflare-sites')
if os.environ.get('CLOUDFLARE_API_TOKEN'):cf.token=os.environ['CLOUDFLARE_API_TOKEN']
domain='autozap.log.br';target='efd8caa1-e896-4b16-a2b5-6b1fc37b7dfa.cfargotunnel.com'
zones=cf.api('zones?name='+domain)
if not zones.get('success') or not zones.get('result'):
 raise SystemExit('Sem acesso ao DNS de autozap.log.br. Autorize essa zona na Cloudflare ou use um token restrito a Zone Read e DNS Edit.')
zone=zones['result'][0];zone_id=zone['id']
records=cf.api('zones/'+zone_id+'/dns_records?per_page=5000')
assert records.get('success'),'DNS inventory could not be read'
before=Path(__file__).resolve().parents[1]/'validation';before.mkdir(exist_ok=True)
(before/('dns-before-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.json')).write_text(json.dumps(records,indent=2),encoding='utf-8')
existing=next((r for r in records['result'] if r['name']=='*.'+domain),None)
if existing:
 assert existing['type']=='CNAME' and existing['content']==target and existing['proxied'],'Conflicting wildcard DNS record exists. No record was changed.'
else:
 result=cf.api('zones/'+zone_id+'/dns_records','POST',{'type':'CNAME','name':'*.'+domain,'content':target,'proxied':True,'ttl':1,'comment':'AutoZap Start tenant sites - one wildcard, no per-store DNS records'})
 assert result.get('success'),str(result.get('errors'))
 existing=result['result']
reserved=sorted({r['name'][:-len(domain)-1] for r in records['result'] if r['name'].endswith('.'+domain) and '.' not in r['name'][:-len(domain)-1] and r['name']!='*.'+domain})
(before/'sites-reserved-hosts.json').write_text(json.dumps(reserved),encoding='utf-8')
print(json.dumps({'zone':domain,'plan':zone.get('plan',{}).get('name'),'recordsBefore':records.get('result_info',{}).get('total_count'),'wildcard':existing['name'],'recordId':existing['id'],'tenantRecordGrowth':0,'reservedHosts':reserved}))
