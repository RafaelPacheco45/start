"""Exercise the deployed UI with one disposable QA merchant; no payment or message is sent."""
from pathlib import Path
import json,uuid,secrets,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=root/'validation';base='https://start.autozap.log.br';ids={};checks=[];errors=[]
email='qa-start-'+uuid.uuid4().hex+'@example.test';password=secrets.token_urlsafe(24)
logo='data:image/png;base64,'+base64.b64encode((root/'assets/demo/aurora-logo.png').read_bytes()).decode()
project={'brand':{'name':'AutoZap QA Web '+uuid.uuid4().hex[:6],'colors':['#7c3aed','#172554','#fbbf24'],'city':'Demonstração'},'identity':{'logoPngDataUrl':logo},'contact':{'whatsapp':'5500000000000','email':'qa@example.test'}}
def check(name,value):
 checks.append({'name':name,'passed':bool(value)})
 if not value:raise AssertionError(name)
def response_event(response):
 if response.request.method!='POST':return
 try:
  data=response.json()
  if response.url.endswith('/start/session') and data.get('sessionId') and 'sessionId' not in ids:ids['sessionId']=data['sessionId']
  if response.url.endswith('/start/sites/account') and data.get('user'):ids.update(userId=data['user']['id'],email=data['user']['email'])
 except Exception:pass
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,channel='msedge');context=browser.new_context(viewport={'width':1440,'height':1000});page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('response',response_event)
  context.add_init_script('if(window.top===window){localStorage.setItem("autozap_start_platform_state_v2",'+json.dumps(json.dumps(project))+');localStorage.setItem("autozap_start_selection_v1",JSON.stringify([{name:"Produto QA sem venda",category:"Demonstração",salePrice:25}]));}')
  page.goto(base+'/automatic.html?v=sites-20261228');page.locator('[data-auto-publish]').wait_for();draft=page.evaluate('JSON.parse(localStorage.getItem("autozap_sites_draft_v1"))');ids.update(siteId=draft['siteId'],slug=draft['shop']['slug']);check('deployed automatic generation returns owner draft',bool(ids['siteId']))
  check('deployed plans direct subscription buttons',page.locator('[data-sites-plan]').count()==3)
  page.locator('[data-auto-publish]').click();form=page.locator('.az-account-dialog form');form.locator('[name=name]').fill('AutoZap QA disposable');form.locator('[name=email]').fill(email);form.locator('[name=password]').fill(password);form.locator('[type=submit]').click();page.locator('[data-auto-link]').wait_for();ids['url']=page.locator('[data-auto-link]').get_attribute('href');check('deployed UI publishes after account signup',bool(ids['userId']))
  page.goto(ids['url']);page.locator('#products .card').wait_for();check('live published storefront renders catalogue',page.locator('#products .card').count()==1);check('live Motion library loads',page.evaluate('!!window.Motion'));check('live same prepared logo',page.locator('.header-brand img').count()==1)
  page.locator('[data-add]').first.click();page.locator('#cart-open').click();check('live cart works',page.locator('#cart-items').inner_text().find('Produto QA')>=0);page.locator('#cart-close').click()
  other=browser.new_context(viewport={'width':390,'height':844});panel=other.new_page();panel.on('pageerror',lambda e:errors.append(str(e)));panel.goto(base+'/painel.html?loja='+ids['siteId']);panel.locator('#panel-login').wait_for();panel.locator('#panel-login [name=email]').fill(email);panel.locator('#panel-login [name=password]').fill(password);panel.locator('#panel-login button').click();panel.locator('#panel-dashboard h1').wait_for();check('live second-device login restores owner panel',panel.locator('#panel-dashboard h1').inner_text()==project['brand']['name']);check('live mobile owner panel no horizontal overflow',panel.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  page.goto(base+'/assets/demo-aurora.html?v=sites-20261228');page.locator('#products .card').first.wait_for();check('public demo has illustrative products',page.locator('#products .card').count()==2)
  page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(out/'public-store-mobile.png'),full_page=True,animations='disabled');check('live mobile storefront no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
  check('no deployed JavaScript exceptions',not errors);browser.close()
finally:
 (out/'sites-public-browser-qa-ids.json').write_text(json.dumps(ids,indent=2),encoding='utf-8');(out/'sites-public-browser-results.json').write_text(json.dumps({'checks':checks,'errors':errors},indent=2),encoding='utf-8')
print(json.dumps({'passed':len(checks),'siteId':ids.get('siteId'),'errors':errors}))
