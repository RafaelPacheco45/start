(async function(){
  'use strict';
  const model=window.AutoZapSitesModel,form=document.querySelector('#shop-form'),preview=document.querySelector('#preview');
  const local=['localhost','127.0.0.1'].includes(location.hostname),base=local?location.origin:(window.AUTOZAP_START_CONFIG||{}).apiBaseUrl;
  const requestedSiteId=new URLSearchParams(location.search).get('loja')||'';
  const key='autozap_sites_draft_v1',sessionKey=local?'autozap_sites_local_session':'autozap_sites_session';
  let logoPreparationFailed=false;
  let shop=model.normalize({}),siteId='',siteInfo=null,timer,statusTimer,dirty=false,authToken=sessionStorage.getItem('autozap_sites_auth')||'';
  const status=message=>{clearTimeout(statusTimer);document.querySelector('#status').textContent=message;statusTimer=setTimeout(()=>document.querySelector('#status').textContent='',9000);};
  function read(key){try{return JSON.parse(localStorage.getItem(key)||'null');}catch{return null;}}
  function showTab(name){document.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name);document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===name);b.setAttribute('aria-current',b.dataset.tab===name?'step':'false');});if(name==='orders')loadBusiness(name);}
  function prices(p=model.pricing(false)){
    const values=[['Loja + catálogo + WhatsApp','Grátis'],['Comissão AutoZap sobre vendas','Zero'],['Plano gratuito','Publicidade + endereço aleatório'],['Assinantes AutoZap','Sem anúncios + endereço personalizado']];
    document.querySelector('#extras-pricing').innerHTML=values.map(([label,value])=>'<div class="extra-row"><span>'+model.escape(label)+'</span><b>'+model.escape(value)+'</b></div>').join('');
  }
  async function loadBusiness(section){
    if(section!=='orders')return;
    const box=document.querySelector('#merchant-orders');
    if(!siteId){box.textContent='Crie ou salve sua loja primeiro.';return;}
    try{
        const d=await request('/start/sites/'+encodeURIComponent(siteId)+'/orders'),labels={pending:'Aguardando pagamento',approved:'Pagamento aprovado',preparing:'Preparando pagamento',checkout_failed:'Checkout não concluído',in_process:'Em análise',authorized:'Autorizado',rejected:'Não aprovado',cancelled:'Cancelado',refunded:'Reembolsado',charged_back:'Em contestação'};
        document.querySelector('#merchant-orders').innerHTML=d.orders.length?d.orders.map(o=>'<article class="merchant-order"><span class="eyebrow">'+model.escape(labels[o.status]||o.status)+'</span><h3>Pedido '+model.escape(o.id.slice(0,8))+'</h3><p>'+model.escape(o.customer.name)+'<br>'+model.escape(o.customer.email)+'</p><p>'+o.items.map(p=>model.escape(p.quantity+' × '+p.name)).join('<br>')+'</p><strong>'+model.money(o.total)+'</strong><p>Tarifa AutoZap: '+model.money(o.fee)+'</p>'+(o.additionalApprovedPayment?'<p>Este pedido recebeu mais de um pagamento aprovado. Confira no Mercado Pago antes de atender.</p>':'')+'</article>').join(''):'<p class="hint">Nenhum pedido online antigo registrado nesta loja.</p>';
    }catch(err){box.textContent='Não foi possível consultar o histórico de pedidos antigos. Tente novamente.';}
  }
  document.querySelector('[data-tab=payments]')?.remove();document.querySelector('[data-panel=payments]')?.remove();
  document.querySelector('#refresh-orders').onclick=()=>loadBusiness('orders');
  function persist(){try{localStorage.setItem(key,JSON.stringify({shop,siteId}));document.querySelector('#save-state').textContent=dirty?'Alterações salvas neste navegador':'Rascunho salvo neste navegador';}catch{status('O navegador não conseguiu salvar o rascunho. Reduza o tamanho das imagens.');}}
  function showManagementLink(site){const link=document.querySelector('#management-link');link.href=site.managementUrl||'./painel.html?loja='+encodeURIComponent(site.id);link.hidden=false;}
  function previewSettings(){const ent=siteInfo?.entitlements||{};return {...ent,assetBaseUrl:new URL('/assets/nexo/',location.origin).href,advertising:{...(ent.advertising||{}),enabled:false,preview:ent.removeBranding!==true}};}
  function draw(){preview.srcdoc=model.render(shop,previewSettings());document.querySelector('#preview-address').textContent=(shop.name||'Sua loja')+' · prévia';document.querySelector('#address').textContent=shop.slug?(siteInfo?.url||'Endereço aleatório reservado ao salvar'):'Escolha o nome da sua loja.';}
  function changed(){dirty=true;document.querySelector('#published-link').hidden=true;persist();clearTimeout(timer);timer=setTimeout(draw,250);}
  function fields(){['name','email','slogan','description','city','whatsapp','color','slug','heroTitle','heroEmphasis','heroSubtitle','heroImage','openingHours'].forEach(name=>form.elements[name].value=shop[name]);form.elements.layout.value='nexo';shop.layout='nexo';form.elements.servicesEnabled.checked=shop.servicesEnabled;form.elements.services.value=shop.services.join('\n');products();draw();}
  function products(openIndex=0){document.querySelector('#product-list').innerHTML=shop.products.map((p,i)=>'<details class="product-editor" '+(i===openIndex?'open':'')+'><summary>'+(p.image?'<img src="'+model.escape(p.image)+'" alt="">':'')+'<span><b>'+model.escape(p.name||'Novo produto')+'</b><small>'+(p.priceOnRequest?'Sob consulta':model.money(p.price))+'</small></span><i aria-hidden="true">⌄</i></summary><div class="product-fields"><label>Nome<input data-product="'+i+'" data-key="name" value="'+model.escape(p.name)+'" maxlength="120"></label><div class="fields"><label>Preço de venda (R$)<input type="number" min="0" max="10000000" step="0.01" data-product="'+i+'" data-key="price" value="'+(p.priceOnRequest?'':p.price)+'"></label><label>Categoria<input data-product="'+i+'" data-key="category" value="'+model.escape(p.category)+'" maxlength="50"></label></div><label>Descrição<textarea data-product="'+i+'" data-key="description" rows="2" maxlength="400">'+model.escape(p.description)+'</textarea></label><label>Link da foto (HTTPS)<input type="url" data-product="'+i+'" data-key="image" value="'+model.escape(p.image)+'" placeholder="https://…"></label><button type="button" data-remove="'+i+'">Remover produto</button></div></details>').join('')||'<div class="notice"><strong>Seu catálogo começa aqui.</strong><p>Adicione seu primeiro produto. Você também pode publicar agora e completar depois.</p></div>';}
  form.addEventListener('input',ev=>{
    const input=ev.target;if(input.dataset.product!==undefined){const p=shop.products[Number(input.dataset.product)];p[input.dataset.key]=input.dataset.key==='price'?Number(input.value):input.value;if(input.dataset.key==='price')p.priceOnRequest=input.value==='';const summary=input.closest('.product-editor').querySelector('summary');summary.querySelector('b').textContent=p.name||'Novo produto';summary.querySelector('small').textContent=p.priceOnRequest?'Sob consulta':model.money(p.price);changed();return;}
    if(['name','email','slogan','description','city','whatsapp','color','slug','layout','heroTitle','heroEmphasis','heroSubtitle','heroImage','openingHours','servicesEnabled','services'].includes(input.name)){
      shop[input.name]=input.name==='servicesEnabled'?input.checked:input.name==='services'?input.value.split('\n').map(v=>v.trim()).filter(Boolean).slice(0,12):input.value;if(input.name==='color')shop.colors[0]=input.value;
      if(input.name==='whatsapp'){const digits=input.value.replace(/\D/g,'');shop.whatsapp=digits.length===10||digits.length===11?'55'+digits:digits;}
      if(input.name==='slug')shop.slug=model.slugify(input.value);
      if(input.name==='name'&&!siteInfo?.published){shop.slug=model.slugify(input.value);form.elements.slug.value=shop.slug;}
      changed();
    }
  });
  document.addEventListener('click',ev=>{const tab=ev.target.closest('[data-tab],[data-next]');if(tab)showTab(tab.dataset.tab||tab.dataset.next);const remove=ev.target.closest('[data-remove]');if(remove){shop.products.splice(Number(remove.dataset.remove),1);products();changed();}});
  document.querySelector('#add-product').onclick=()=>{if(shop.products.length>=100)return status('O catálogo aceita até 100 produtos.');shop.products.push({id:'p'+shop.products.length,name:'',description:'',category:'',price:0,image:''});products(shop.products.length-1);changed();document.querySelector('#product-list .product-editor:last-child input').focus();};
  document.querySelector('#clear-logo').onclick=()=>{logoPreparationFailed=false;shop.logo='';document.querySelector('#logo-file').value='';changed();};
  document.querySelector('#logo-file').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>280000){status('Escolha PNG, JPG ou WebP de até 280 KB.');ev.target.value='';return;}const reader=new FileReader();reader.onload=()=>{logoPreparationFailed=false;shop.logo=model.normalize({logo:reader.result}).logo;changed();};reader.readAsDataURL(f);};
  document.querySelector('#open-preview').onclick=()=>{const url=URL.createObjectURL(new Blob([model.render(shop,previewSettings())],{type:'text/html'}));window.open(url,'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(url),60000);};
  ['desktop','mobile'].forEach(size=>document.querySelector('#view-'+size).onclick=()=>{preview.classList.toggle('mobile',size==='mobile');['desktop','mobile'].forEach(s=>{const b=document.querySelector('#view-'+s);b.classList.toggle('selected',s===size);b.setAttribute('aria-pressed',String(s===size));});});
  async function session(){let token=localStorage.getItem(sessionKey);if(token)return token;const r=await fetch(base+'/start/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),d=await r.json();if(!r.ok||!d.sessionToken)throw new Error('session_required');localStorage.setItem(sessionKey,d.sessionToken);return d.sessionToken;}
  async function request(route,method='GET',body){const token=await session();const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);try{const headers={'Content-Type':'application/json','x-start-session':token};if(authToken)headers.Authorization='Bearer '+authToken;const r=await fetch(base+route,{method,signal:controller.signal,headers,body:body?JSON.stringify(body):undefined}),d=await r.json();if(!r.ok||!d.ok)throw new Error(d.error||'server_error');return d;}finally{clearTimeout(timeout);}}
  const errors={slug_unavailable:'Este endereço já está em uso. Escolha outro.',slug_reserved:'Este endereço é reservado. Escolha outro.',valid_whatsapp_required:'Informe um WhatsApp válido com DDD para receber pedidos.',invalid_name_or_slug:'Informe um nome e um endereço válido para sua loja.',session_required:'Sua sessão expirou. Recarregue a página para entrar novamente.',site_limit_reached:'Você já possui uma loja nesta sessão.',site_not_found:'Esta sessão não tem acesso à loja. Use o navegador em que ela foi criada.'};
  form.onsubmit=async ev=>{ev.preventDefault();if(logoPreparationFailed)return status('A logo não foi preparada. Importe novamente ou escolha remover a logo antes de publicar.');if(shop.products.some(p=>!p.name.trim()||!Number.isFinite(Number(p.price))||Number(p.price)<0))return status('Revise o nome e o preço dos produtos antes de publicar.');const button=document.querySelector('#publish-button');button.disabled=true;button.textContent='Publicando…';try{if(!await window.AutoZapSitesAccount.ensure({storeName:shop.name}))return;authToken=sessionStorage.getItem('autozap_sites_auth')||'';const saved=await request('/start/sites','POST',{id:siteId||undefined,draft:shop});siteId=saved.site.id;persist();const published=await request('/start/sites/'+encodeURIComponent(siteId)+'/publish','POST',{});siteInfo=published.site;showManagementLink(siteInfo);shop=siteInfo.draft;dirty=false;persist();const link=document.querySelector('#published-link');link.href=siteInfo.url;link.hidden=false;prices(siteInfo.pricing);draw();status('Sua loja foi publicada. O link está pronto para compartilhar.');document.querySelector('#save-state').textContent='Loja publicada · alterações salvas';}catch(err){status(errors[err.message]||'Não foi possível publicar agora. Seu rascunho está salvo; tente novamente.');}finally{button.disabled=false;button.textContent='Publicar minha loja grátis ↗';}};
  const accountDialog=document.querySelector('#account-dialog'),accountForm=document.querySelector('#account-form');
  function accountState(){document.querySelector('#account-label').textContent=authToken?'Conta AutoZap conectada':'Já tem uma conta AutoZap?';document.querySelector('#connect-account').hidden=!!authToken;document.querySelector('#disconnect-account').hidden=!authToken;}
  document.querySelector('#connect-account').onclick=async()=>{if(await window.AutoZapSitesAccount.ensure({force:true,storeName:shop.name}))location.reload();};
  document.querySelector('#close-account').onclick=()=>{accountForm.reset();accountDialog.close();};
  document.querySelector('#disconnect-account').onclick=()=>{sessionStorage.removeItem('autozap_sites_auth');localStorage.removeItem(key);localStorage.removeItem(sessionKey);location.reload();};
  accountForm.onsubmit=async ev=>{
    ev.preventDefault();const message=document.querySelector('#login-status'),button=accountForm.querySelector('[type=submit]');button.disabled=true;message.textContent='Conferindo sua conta…';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),20000);
    try {
      const r=await fetch(base+'/auth/login',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({email:accountForm.elements.email.value,password:accountForm.elements.password.value})}),d=await r.json();accountForm.elements.password.value='';
      if(!r.ok||!d.ok||!d.token)throw new Error('invalid_login');
      authToken=d.token;
      if(siteId){const linked=await request('/start/sites/'+encodeURIComponent(siteId)+'/claim','POST',{});siteInfo=linked.site;}
      else {const owned=await request('/start/sites');const existing=owned.sites.find(s=>s.id);if(existing){siteId=existing.id;siteInfo=existing;shop=model.normalize(existing.draft);fields();}}
      sessionStorage.setItem('autozap_sites_auth',authToken);accountForm.reset();accountDialog.close();accountState();persist();prices(siteInfo?.pricing||model.pricing(d.license?.active===true));draw();status('Conta vinculada. Os benefícios serão aplicados conforme sua licença.');
    } catch(err){authToken='';sessionStorage.removeItem('autozap_sites_auth');message.textContent=err.message==='site_limit_reached'?'Esta conta já possui outra loja. Entre na sessão usada para administrá-la.':'Não foi possível vincular. Confira o acesso da conta e tente novamente.';accountForm.elements.password.value='';}
    finally{clearTimeout(timeout);button.disabled=false;}
  };
  accountState();
  const cachedDraft=read(key);
  const saved=requestedSiteId&&cachedDraft?.siteId!==requestedSiteId?null:cachedDraft;
  if(saved?.shop){shop=model.normalize(saved.shop);siteId=saved.siteId||'';}
  else {
    const project=read('autozap_start_platform_state_v2');
    if(project){
      const identity=project.identity||{};
      let logo=identity.logoPngDataUrl||identity.imageDataUrl||'';
      if(window.AutoZapBrandStorage){try{
        const assets=await window.AutoZapBrandStorage.get('autozap_start_platform_state_v2');
        if(assets&&assets.name===(identity.name||project.brand?.name)&&(!identity.cacheKey||assets.cacheKey===identity.cacheKey))logo=assets.logoPngDataUrl||assets.imageDataUrl||logo;
      }catch{}}
      try{logo=await model.prepareLogo(logo);}catch{logoPreparationFailed=true;logo='';status('Não foi possível preparar a logo salva. A imagem original foi preservada na Start; tente novamente ou importe o arquivo.');}
      shop=model.fromStart({...project,identity:{...identity,logoPngDataUrl:logo,imageDataUrl:''}});

    } else {
      const mobile=read('autozap_start_store');
      if(mobile){
        let logo=mobile.logoImageDataUrl||mobile.imageDataUrl||mobile.logoImageUrl||'';
        try{logo=await model.prepareLogo(logo);}catch{logoPreparationFailed=true;logo='';status('Não foi possível preparar a logo salva. Tente novamente ou importe o arquivo.');}
        shop=model.fromStart({...mobile,logoImageDataUrl:logo,imageDataUrl:''});
      }
    }
  }
  fields();prices();window.AutoZapSitesOffer.mount(document.querySelector('#sites-offer'));
  // Restore the server draft only when no newer local edits exist.
  try {const data=await request('/start/sites'),remote=requestedSiteId?data.sites.find(s=>s.id===requestedSiteId):(data.sites.find(s=>s.id===siteId)||(!siteId&&data.sites[0]));if(requestedSiteId&&!remote){location.replace('./painel.html?loja='+encodeURIComponent(requestedSiteId));return;}if(remote){siteInfo=remote;siteId=remote.id;if(!saved&&!dirty){shop=model.normalize(remote.draft);logoPreparationFailed=false;fields();}prices(remote.pricing);showManagementLink(remote);if(remote.published&&!dirty){const link=document.querySelector('#published-link');link.href=remote.url;link.hidden=false;}persist();draw();}}
  catch{document.querySelector('#save-state').textContent='Editor disponível · publicação ainda não conectada';}
  const tab=new URLSearchParams(location.search).get('aba');
  if(['brand','products','publish','orders'].includes(tab))showTab(tab);
  if(requestedSiteId){const back=document.querySelector('.back');back.href='./painel.html?loja='+encodeURIComponent(requestedSiteId);back.textContent='← Voltar ao painel';}
})();
