const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../js/checkout.js'),'utf8');
const buyer={buyerName:'Cliente Teste',email:'teste@example.com',phone:'11988887777',recipient:'Destinatário Teste',postalCode:'13000-000',street:'Rua Teste',number:'123',complement:'Apto 4',district:'Centro',city:'Campinas',state:'SP',consent:'on'};
function setup(items,data=buyer){
  const events={},content={innerHTML:''},status={textContent:''},opened=[];
  const dialog={innerHTML:'',querySelector:s=>s==='[data-checkout-content]'?content:status,addEventListener:(name,fn)=>events[name]=fn,showModal(){}};
  const window={open:(...args)=>opened.push(args)};
  vm.runInNewContext(source,{window,document:{createElement:()=>dialog,body:{appendChild(){}}},FormData:class{constructor(){return Object.entries(data);}},URLSearchParams});
  window.AutoZapCheckout.open({items});
  return {dialog,content,status,opened,submit:()=>events.submit({preventDefault(){},target:{reportValidity:()=>true}})};
}
const product=(id,supplierId,name)=>({id,name,quantity:2,cents:250000,supplier:{id:supplierId,name:'Fornecedor '+supplierId,phone:supplierId==='a'?'11999999999':'21999999999'}});
test('single supplier receives products, prices and every delivery/contact field',async()=>{
  const app=setup([product('1','a','Iphone 12')]);
  assert(!app.content.innerHTML.includes('checkout-steps'));
  assert(!app.content.innerHTML.includes('Se houver mais de um fornecedor'));
  assert(app.content.innerHTML.includes('checkout-consent'));
  await app.submit();assert.equal(app.opened.length,1);
  const url=new URL(app.opened[0][0]);assert.equal(url.pathname,'/5511999999999');
  const message=url.searchParams.get('text');
  for(const [key,value] of Object.entries(buyer))if(key!=='consent')assert(message.includes(value),key);
  assert(message.includes('2 × Iphone 12'));assert(message.includes('5.000,00'));assert(message.includes('prazo de entrega'));
});
test('multiple suppliers get separate links without leaking another supplier product',async()=>{
  const app=setup([product('1','a','Iphone 12'),product('2','b','Capa azul')]);await app.submit();
  assert.equal(app.opened.length,0);
  const links=[...app.content.innerHTML.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1].replaceAll('&amp;','&')));
  assert.equal(links.length,2);
  assert(links[0].searchParams.get('text').includes('Iphone 12'));
  assert(!links[0].searchParams.get('text').includes('Capa azul'));
  assert(links[1].searchParams.get('text').includes('Capa azul'));
  assert(!links[1].searchParams.get('text').includes('Iphone 12'));
});
test('missing consent or invalid supplier phone never opens WhatsApp',async()=>{
  for(const app of [setup([product('1','a','Iphone')],{...buyer,consent:''}),setup([{...product('1','a','Iphone'),supplier:{id:'a',name:'Sem telefone',phone:''}}])]){
    await app.submit();assert.equal(app.opened.length,0);assert(app.status.textContent);assert(app.content.innerHTML.includes('data-order-form'));
  }
});
