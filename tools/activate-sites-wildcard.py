"""Run on Axion only after creating the wildcard. TLS verification stays enabled."""
from pathlib import Path
import urllib.request,urllib.error,uuid,subprocess,re
host='loja-probe-'+uuid.uuid4().hex[:10]+'.autozap.log.br'
request=urllib.request.Request('https://'+host+'/',headers={'User-Agent':'AutoZap-Start-Healthcheck/1.0'})
try:response=urllib.request.urlopen(request,timeout=20)
except urllib.error.HTTPError as error:response=error
assert response.status==404 and response.headers.get('X-AutoZap-Sites-Gateway')=='1','Wildcard DNS, HTTPS or tenant ingress has not been confirmed; activation stopped'
p=Path('/DATA/autozap-backend/.env');s=p.read_text()
if re.search(r'^START_SITES_WILDCARD_READY=',s,re.M):s=re.sub(r'^START_SITES_WILDCARD_READY=.*$', 'START_SITES_WILDCARD_READY=true',s,flags=re.M)
else:s+='\nSTART_SITES_WILDCARD_READY=true\n'
p.write_text(s);p.chmod(0o600)
subprocess.run(['pm2','restart','autozap-backend','--update-env'],check=True,capture_output=True)
print('Wildcard DNS and HTTPS verified. New published links now use tenant subdomains.')
