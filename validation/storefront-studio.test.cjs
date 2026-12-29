const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const model=require('../js/sites-model');
const shop=model.normalize({name:'Loja Teste',slug:'loja-teste',color:'#2455dd',whatsapp:'5511999999999',products:[{name:'Celular',category:'Aparelhos',price:2000},{name:'Capa',category:'Acessórios',priceOnRequest:true,price:0}]});
function run(input=shop,saved=[],settings={}){
  const html=model.render(input,settings),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const nodes=new Map(),events={},opened=[],store=new Map([['az_cart_'+input.slug,JSON.stringify(saved)]]);
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:id==='#sort'?'default':'',hidden:id==='#catalog-tools',disabled:false,dataset:{},classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){},focus(){this.focused=true},select(){},scrollIntoView(){this.scrolled=true},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(id)};
  const document={querySelector:node,querySelectorAll:()=>[],addEventListener:(type,fn)=>events[type]=fn,getElementById:id=>node('#'+id)};
  const window={open:(...args)=>opened.push(args),addEventListener(){}};
  vm.runInNewContext(script,{document,window,matchMedia:()=>({matches:true}),sessionStorage:{getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)},location:{href:'https://loja.example/',search:'',hostname:'loja.example',protocol:'https:'},URL,URLSearchParams,setTimeout:()=>1,clearTimeout(){},navigator:{},console});
  const click=attrs=>events.click({target:{closest:selector=>selector.startsWith('a[')?null:{dataset:attrs,hasAttribute:attr=>Object.hasOwn(attrs,attr.replace('data-','').replace(/-([a-z])/g,(_,c)=>c.toUpperCase()))}}});
  return {html,node,click,events,opened,store};
}
test('new catalog supports search, filters, cart quantities and inquiry totals',()=>{
  const app=run();assert.equal(app.node('#result-count').textContent,'2 produtos');
  app.node('#search').value='celular';app.node('#search').oninput();assert.equal(app.node('#result-count').textContent,'1 produto');
  app.click({add:'p0'});assert.equal(app.node('#count').textContent,1);
  app.click({add:'p1'});assert.match(app.node('#total').textContent,/confirmar/);
  app.click({minus:'p1'});assert.match(app.node('#total').textContent,/2.000,00/);
  app.node('#cart-open').onclick();assert.equal(app.node('#cart').open,true);
  app.node('#checkout').onclick();const url=new URL(app.opened[0][0]);assert.equal(url.pathname,'/5511999999999');assert.match(url.searchParams.get('text'),/1 × Celular/);
});
test('cart restoration discards missing IDs and invalid quantities',()=>{
  const app=run(shop,[['p0',2],['p1',-1],['absent',1]]);assert.equal(app.node('#count').textContent,2);assert.match(app.node('#total').textContent,/4.000,00/);
});
test('preview internal links scroll within the iframe instead of opening a nested editor',()=>{
  const app=run();let prevented=false;
  app.events.click({target:{closest:selector=>selector.startsWith('a[')?{getAttribute:()=> '#catalogo'}:null},preventDefault:()=>prevented=true});
  assert(prevented);assert.equal(app.node('#catalogo').scrolled,true);
});
test('all layouts retain palette, safe script serialization, dialogs and public-only controls',()=>{
  for(const layout of ['nexo','editorial','classic','bold']){
    const html=model.render({...shop,layout,name:'</script><script>alert(1)</script>'});
    assert(html.includes('--accent:#2455dd'));assert(html.includes('id="product-detail"'));assert(html.includes('id="mobile-cart"'));
    assert(!html.includes('</script><script>alert(1)</script>'));assert(!html.includes('managementUrl'));assert(!html.includes('Gerenciar minha loja'));
    new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
  }
});
test('paid stores remove branding and ad slots; empty stores still render',()=>{
  const paid=model.render(shop,{removeBranding:true,advertising:{enabled:true}});assert(!paid.split('<script>')[0].includes('data-ad-slot='));assert(!paid.includes('Criar minha loja grátis'));
  const empty=run(model.normalize({name:'Loja nova'}));assert.equal(empty.node('#checkout').disabled,true);assert(empty.node('#empty').innerHTML.includes('Novidades em breve'));
});

test('Nexo search controls open without changing catalog and focus the search field',()=>{
 const app=run();app.node('#search-toggle').onclick();assert.equal(app.node('#catalog-tools').hidden,false);assert.equal(app.node('#search').focused,true);assert.equal(app.node('#result-count').textContent,'2 produtos');
});
test('service quote uses the configured supplier phone and all submitted details',()=>{
 const input=model.normalize({...shop,servicesEnabled:true,services:['Troca de tela']});const app=run(input);
 app.click({repair:''});assert.equal(app.node('#repair-dialog').open,true);
 app.node('#repair-form').onsubmit({preventDefault(){},currentTarget:{reportValidity:()=>true,elements:{service:{value:'Troca de tela'},device:{value:'iPhone 12'},description:{value:'Tela quebrada'}}}});
 const url=new URL(app.opened[0][0]);assert.equal(url.pathname,'/5511999999999');
 for(const value of ['Troca de tela','iPhone 12','Tela quebrada'])assert(url.searchParams.get('text').includes(value));
});
test('demo prepares WhatsApp message locally without opening a contact',()=>{
 const app=run(model.normalize({...shop,whatsapp:''}),[],{demo:true});app.click({add:'p0'});app.node('#checkout').onclick();assert.equal(app.opened.length,0);assert.equal(app.node('#message-preview').open,true);assert(app.node('#preview-message').value.includes('1 × Celular'));
});
test('hero content, hours and service options survive normalization and escape unsafe values',()=>{
 const input=model.normalize({...shop,heroTitle:'Seu próximo',heroEmphasis:'iPhone.',heroSubtitle:'Escolha o seu.',heroImage:'javascript:alert(1)',openingHours:'<img src=x>',servicesEnabled:true,services:['Troca de tela']});
 const restored=model.normalize(JSON.parse(JSON.stringify(input)));assert.equal(restored.heroEmphasis,'iPhone.');assert.equal(restored.servicesEnabled,true);assert.deepEqual(restored.services,['Troca de tela']);assert.equal(restored.heroImage,'');
 const html=model.render(restored).split('<script>')[0];assert(html.includes('&lt;img src=x&gt;'));assert(html.includes('assets/nexo/hero.png'));assert(html.includes('class="assistance"'));
 assert(!model.render(shop).split('<script>')[0].includes('class="assistance"'));
});
