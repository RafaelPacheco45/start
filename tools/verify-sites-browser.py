"""Local browser regression checks with disposable fixture data."""
import base64,json,time,uuid
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=root/'validation';out.mkdir(exist_ok=True)
base='http://127.0.0.1:4327'
logo='data:image/png;base64,'+base64.b64encode((root/'assets/demo/aurora-logo.png').read_bytes()).decode()
project={'brand':{'name':'Aurora Cell','slogan':'Seu próximo upgrade começa aqui.','colors':['#7c3aed','#172554','#fbbf24'],'city':'Campinas','uf':'SP'},'identity':{'name':'Aurora Cell','logoPngDataUrl':logo},'contact':{'whatsapp':'5519999998888','email':'contato@example.test'}}
selection=[{'name':'iPhone de demonstração','description':'Produto de demonstração do catálogo.','category':'Celulares','salePrice':2499,'image':'https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=700'},{'name':'Fone sem fio','description':'Som para acompanhar o seu dia.','category':'Acessórios','salePrice':149,'image':'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=500'}]
checks=[]
def check(name,condition):
 checks.append({'name':name,'passed':bool(condition)})
 if not condition:raise AssertionError(name)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,channel="msedge")
 context=browser.new_context(viewport={'width':1440,'height':1000});page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/automatic.html');page.evaluate('(v)=>{localStorage.clear();sessionStorage.clear();localStorage.setItem("autozap_start_platform_state_v2",JSON.stringify(v.project));localStorage.setItem("autozap_start_selection_v1",JSON.stringify(v.selection));}',{'project':project,'selection':selection});page.reload()
 page.locator('[data-auto-publish]').wait_for();check('automatic preview has exact brand',page.locator('.summary-panel h3').inner_text()=='Aurora Cell')
 check('three plans present',all(x in page.locator('.az-offer').inner_text() for x in ['R$ 220','R$ 60','R$ 120','Sem comissão']))
 check('all three plans offer direct subscription',page.locator('[data-sites-plan]').count()==3)
 page.frame_locator('iframe').locator('#products .card').first.wait_for()
 check('preview renders selected catalogue',page.frame_locator('iframe').locator('#products .card').count()==2)
 page.screenshot(path=str(out/'start-sites-desktop.png'),full_page=True)
 page.locator('[data-auto-publish]').click();page.locator('.az-account-dialog').wait_for();check('account requested before publication',page.locator('.az-account-dialog').is_visible())
 page.screenshot(path=str(out/'start-sites-account.png'))
 email='sites-'+uuid.uuid4().hex[:10]+'@example.test';form=page.locator('.az-account-dialog form');form.locator('[name=name]').fill('Loja de teste');form.locator('[name=email]').fill(email);form.locator('[name=password]').fill('Local-browser-test-only-4829');form.locator('[type=submit]').click()
 page.locator('[data-auto-link]').wait_for();url=page.locator('[data-auto-link]').get_attribute('href');check('public link returned after account',bool(url))
 # The local adapter intentionally returns production-shaped URLs; test the same public slug locally.
 slug=page.evaluate('JSON.parse(localStorage.getItem("autozap_sites_draft_v1")).shop.slug')
 page.goto(base+'/loja.html?loja='+slug);page.locator('#products .card').first.wait_for();check('selected products in storefront',page.locator('#products .card').count()==2)
 check('prepared brand logo preserved',page.locator('.header-brand img').get_attribute('src')==page.evaluate('JSON.parse(localStorage.getItem("autozap_sites_draft_v1")).shop.logo'))
 check('commercial email visible',page.locator('a[href="mailto:contato@example.test"]').count()==1)
 check('selected palette applied',page.evaluate('getComputedStyle(document.documentElement).getPropertyValue("--accent").trim()')=='#7c3aed')
 page.locator('[data-add]').first.click();page.locator('#cart-open').click();check('cart interactive',page.locator('#cart-items').inner_text().find('iPhone')>=0);page.locator('#cart-close').click()
 page.screenshot(path=str(out/'start-store-desktop.png'),full_page=True)
 for width in [390,768]:
  page.set_viewport_size({'width':width,'height':844});page.evaluate('document.activeElement.blur();scrollTo({top:0,behavior:"instant"});document.querySelector("#toast").classList.remove("visible")');page.wait_for_function('scrollY===0');page.screenshot(path=str(out/f'start-store-{width}.png'),full_page=True,animations='disabled')
  check('header remains at the top '+str(width),page.locator('.site-header').bounding_box()['y']<60)
  check('store has no horizontal overflow '+str(width),page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 page.goto(base+'/sites.html');page.locator('#extras-pricing').wait_for(state='attached');check('editor includes account and offer modules',page.evaluate('!!window.AutoZapSitesAccount&&!!window.AutoZapSitesOffer'))
 check('editor commercial email editable',page.locator('input[name=email]').first.count()==1)
 page.route('**/start/sites/subscription',lambda route:route.fulfill(status=503,content_type='application/json',body='{"ok":false,"error":"checkout_paused"}'))
 page.locator('[data-sites-plan=supreme]').click();page.locator('[data-checkout-message]').wait_for();check('checkout outage preserves free site with explanation','gratuito continua disponível' in page.locator('[data-checkout-message]').inner_text())
 page.set_viewport_size({'width':390,'height':844});page.screenshot(path=str(out/'start-editor-mobile.png'),full_page=True)
 check('editor mobile no horizontal overflow',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
 page.goto(base+'/painel.html');page.locator('#panel-dashboard h1').wait_for();check('owner panel recovers store',page.locator('#panel-dashboard h1').inner_text()=='Aurora Cell')
 desktop=context.new_page();desktop.on('pageerror',lambda e:errors.append(str(e)))
 desktop.route('https://aip.autozap.log.br/**',lambda route:route.abort())
 desktop.goto(base+'/automatic.html');desktop.evaluate('(project)=>localStorage.setItem("autozap_start_platform_state_v2",JSON.stringify({...project,state:"plans"}))',project)
 desktop.goto(base+'/desktop.html');desktop.locator('[data-action=start-project]').first.click();desktop.locator('[data-automatic-site] .az-offer').wait_for();check('main Start flow includes integrated publication and plans',desktop.locator('[data-automatic-site] [data-sites-plan]').count()==3)
 desktop.set_viewport_size({'width':390,'height':844});check('main Start mobile layout has no horizontal overflow',desktop.evaluate('document.documentElement.scrollWidth<=innerWidth'));desktop.screenshot(path=str(out/'start-integrated-mobile.png'),full_page=True)
 check('no browser javascript exceptions',not errors)
 browser.close()
(out/'sites-browser-results.json').write_text(json.dumps({'checks':checks,'errors':errors},ensure_ascii=False,indent=2))
print(json.dumps({'passed':len(checks),'errors':errors}))

