const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const model=require('../js/sites-model');
const shop=model.normalize({name:'Loja Teste',slug:'loja-teste',color:'#2455dd',whatsapp:'5511999999999',products:[{name:'Celular',category:'Aparelhos',price:2000},{name:'Capa',category:'Acessórios',priceOnRequest:true,price:0}]});
function run(input=shop,saved=[]){
  const html=model.render(input),script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const nodes=new Map(),events={},opened=[],store=new Map([['az_cart_'+input.slug,JSON.stringify(saved)]]);
  const node=id=>{if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:id==='#sort'?'default':'',hidden:false,disabled:false,dataset:{},classList:{add(){},remove(){}},setAttribute(){},removeAttribute(){},scrollIntoView(){this.scrolled=true},showModal(){this.open=true},close(){this.open=false},addEventListener(){}});return nodes.get(id)};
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
  for(const layout of ['editorial','classic','bold']){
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
