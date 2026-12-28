"""Install the reviewed Sites adapter on the existing AutoZap backend."""
from pathlib import Path
import shutil,subprocess,tarfile,hashlib,json,datetime,urllib.request
root=Path('/DATA/autozap-backend');stage=Path('/DATA/autozap-start-sites-release-20261228');bundle=stage/'sites.tar.gz'
backup=root/'backups'/('start-sites-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
backup.mkdir(parents=True,exist_ok=False);backup.chmod(0o700)
for file in ['backend.js','.env','db.json']:
 shutil.copy2(root/file,backup/file);(backup/file).chmod(0o600)
destination=root/'services/start-sites';destination.mkdir(parents=True,exist_ok=True)
if any(destination.iterdir()):shutil.copytree(destination,backup/'module')
with tarfile.open(bundle) as archive:archive.extractall(destination,filter='data')
code=(root/'backend.js').read_text();hook="require('./services/start-sites/server/sites-routes.cjs').registerSites(app, {...authModuleDeps(), startSessionFromRequest, clientIp: trustedClientIp, subscriptionsEnabled: () => fs.existsSync(path.join(__dirname, 'data/subscriptions-enabled')), createSubscriptionCheckout: payload => recurring.createCheckout(payload)});"
oldhook="require('./services/start-sites/server/sites-routes.cjs').registerSites(app, {...authModuleDeps(), startSessionFromRequest});"
if oldhook in code:code=code.replace(oldhook,hook)
oldhook2="require('./services/start-sites/server/sites-routes.cjs').registerSites(app, {...authModuleDeps(), startSessionFromRequest, clientIp: trustedClientIp});"
if oldhook2 in code:code=code.replace(oldhook2,hook)
if hook not in code:
 anchor='registerStartRoutes(app, {'
 assert code.count(anchor)==1,'Backend anchor changed; installation stopped'
 code=code.replace(anchor,hook+'\n\n'+anchor)
(root/'backend.js').write_text(code)
for file in [root/'backend.js',destination/'server/sites-routes.cjs',destination/'js/sites-model.js',destination/'js/storefront-renderer.js']:
 subprocess.run(['node','--check',str(file)],check=True,capture_output=True)
result=subprocess.run(['node','--test',str(destination/'server/sites.test.cjs'),str(destination/'server/sites-gateway.test.cjs')],cwd=root,capture_output=True,text=True)
print(result.stdout)
if result.returncode:
 shutil.copy2(backup/'backend.js',root/'backend.js');raise RuntimeError('Isolated Sites tests failed; original backend restored')
env=(root/'.env').read_text()
if 'START_SITES_UI_URL=' not in env:env+='\nSTART_SITES_UI_URL=https://start.autozap.log.br\nSTART_SITES_DOMAIN=autozap.log.br\n'
(root/'.env').write_text(env);(root/'.env').chmod(0o600)
subprocess.run(['pm2','restart','autozap-backend','--update-env'],check=True,capture_output=True)
import time
healthy=False
for attempt in range(10):
 try:
  with urllib.request.urlopen('http://127.0.0.1:3000/start/sites/pricing',timeout=5) as response:
   data=json.load(response);assert data['ok'] and data['paymentPercent']==0;healthy=True;break
 except Exception:time.sleep(1)
if not healthy:
 shutil.copy2(backup/'backend.js',root/'backend.js');shutil.copy2(backup/'.env',root/'.env')
 subprocess.run(['pm2','restart','autozap-backend','--update-env'],capture_output=True)
 raise RuntimeError('Sites health failed. Original backend and environment restored; database preserved.')
processes=json.loads(subprocess.run(['pm2','jlist'],capture_output=True,text=True,check=True).stdout)
if any(p.get('name')=='autozap-start-sites' for p in processes):
 subprocess.run(['pm2','restart','autozap-start-sites','--update-env'],check=True,capture_output=True)
else:
 subprocess.run(['pm2','start',str(destination/'server/sites-gateway.cjs'),'--name','autozap-start-sites'],check=True,capture_output=True)
subprocess.run(['pm2','save'],check=True,capture_output=True)
print(json.dumps({'installed':True,'backup':str(backup),'pricing':data}))
