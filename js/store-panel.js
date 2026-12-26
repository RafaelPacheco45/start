(async function(){
  'use strict';
  const $=s=>document.querySelector(s), escape=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  const base=local?location.origin:(window.AUTOZAP_START_CONFIG||{}).apiBaseUrl;
  const sessionKey=local?'autozap_sites_local_session':'autozap_sites_session';
  const requested=new URLSearchParams(location.search).get('loja')||'';
  let auth='';try{auth=sessionStorage.getItem('autozap_sites_auth')||'';}catch{}
  function message(text){$('#panel-message').textContent=text;}
  function gate(text){$('#panel-loading').hidden=true;$('#panel-dashboard').hidden=true;$('#panel-access').hidden=false;$('#access-message').textContent=text||'';$('#panel-login').hidden=local;$('#local-access-help').hidden=!local;$('#logout').hidden=!auth;}
  function safeUrl(value){try{const u=new URL(value,location.href);return ['http:','https:'].includes(u.protocol)?u.href:'';}catch{return '';}}
  async function list(){
    let session='';try{session=localStorage.getItem(sessionKey)||'';}catch{}
    if(!auth&&!session)return null;
    const headers={};if(auth)headers.Authorization='Bearer '+auth;if(session)headers['x-start-session']=session;
    const response=await fetch(base+'/start/sites',{headers,cache:'no-store',signal:AbortSignal.timeout(20000)}),data=await response.json();
    if(!response.ok||!data.ok)throw Object.assign(new Error(data.error||'unavailable'),{status:response.status});
    return data.sites;
  }
  function dashboard(site){
    const shop=site.draft,products=shop.products||[],priced=products.filter(p=>!p.priceOnRequest).length,photos=products.filter(p=>p.image).length;
    const editor=tab=>'./sites.html?loja='+encodeURIComponent(site.id)+'&aba='+tab;
    const manage=safeUrl(site.managementUrl)||new URL('./painel.html?loja='+encodeURIComponent(site.id),location.href).href;
    const visit=site.published?safeUrl(site.url):'';
    const actions=[['products','◇','Produtos e preços','Organize seu catálogo, as fotos e os valores de venda.'],['orders','▤','Pedidos','Consulte os pedidos e a situação dos pagamentos.'],['brand','↗','Marca e atendimento','Ajuste nome, logo, cores e WhatsApp da sua loja.'],['payments','＋','Recebimentos','Conecte a conta da loja e acompanhe a integração.'],['publish','◎','Endereço e publicação','Revise as alterações e publique quando estiver pronto.']];
    $('#panel-dashboard').innerHTML='<div class="dashboard-intro"><div><span class="eyebrow">Tudo pronto para cuidar do seu negócio</span><h1>'+escape(shop.name)+'</h1><p><span class="status '+(site.published?'':'draft')+'">'+(site.published?'Loja publicada':'Rascunho')+'</span></p></div>'+(visit?'<a class="secondary" id="visit-store" href="'+escape(visit)+'" target="_blank" rel="noopener">Visitar minha loja <span>↗</span></a>':'')+'</div><div class="metrics"><article class="metric"><small>Produtos no catálogo</small><strong>'+products.length+'</strong><p>Seu mix de produtos, em um só lugar.</p></article><article class="metric"><small>Com preço de venda</small><strong>'+priced+'</strong><p>'+escape((products.length-priced)+' sob consulta.')+'</p></article><article class="metric"><small>Produtos com foto</small><strong>'+photos+'</strong><p>Imagens ajudam o cliente a escolher.</p></article></div><div class="management-grid"><section class="workspace-card"><h2>O que vamos cuidar hoje?</h2><p>As mudanças ficam em rascunho até você publicar novamente.</p>'+actions.map(([tab,icon,title,description])=>'<a class="management-action" href="'+editor(tab)+'"><span class="action-icon" aria-hidden="true">'+icon+'</span><div><strong>'+title+'</strong><small>'+description+'</small></div><b aria-hidden="true">↗</b></a>').join('')+'</section><aside class="link-card"><h2>Seu link de gestão.</h2><p>Guarde este endereço para voltar ao seu painel. Ele não aparece na vitrine dos seus clientes.</p><label>Endereço do seu espaço<input id="management-address" readonly value="'+escape(manage)+'"></label><button id="copy-management" class="primary">Copiar meu link <span>↗</span></button><p class="hint">O acesso continua vinculado à sessão de criação ou à conta AutoZap da loja.</p></aside></div>';
    $('#copy-management').onclick=async()=>{try{await navigator.clipboard.writeText(manage);message('Seu link de gestão foi copiado.');}catch{$('#management-address').focus();$('#management-address').select();message('Selecione e copie o endereço do seu painel.');}};
    $('#panel-loading').hidden=true;$('#panel-access').hidden=true;$('#panel-dashboard').hidden=false;$('#logout').hidden=!auth;
    document.title=shop.name+' · Espaço da loja';
  }
  async function load(){
    try{
      const sites=await list();
      if(!sites)return gate('Entre na conta vinculada à loja ou use o navegador em que ela foi criada.');
      const site=requested?sites.find(s=>s.id===requested):sites.length===1?sites[0]:null;
      if(site)return dashboard(site);
      if(requested||!sites.length)return gate('Esta sessão não tem acesso à loja deste link. Entre com a conta vinculada ou use o navegador original.');
      $('#panel-loading').hidden=true;$('#panel-access').hidden=true;$('#panel-dashboard').hidden=false;
      $('#panel-dashboard').innerHTML='<span class="eyebrow">Seu espaço</span><h1>Qual loja vamos cuidar?</h1>'+sites.map(s=>'<button class="shop-choice" data-shop="'+escape(s.id)+'"><strong>'+escape(s.draft.name)+'</strong><small>'+(s.published?'Publicada':'Rascunho')+'</small></button>').join('');
      $('#panel-dashboard').querySelectorAll('[data-shop]').forEach(button=>button.onclick=()=>dashboard(sites.find(s=>s.id===button.dataset.shop)));
    }catch(error){gate(error.status===401?'Seu acesso expirou. Entre novamente com a conta vinculada à loja.':'Não foi possível abrir seu painel agora. Confira o acesso e tente novamente.');}
  }
  $('#panel-login').onsubmit=async event=>{
    event.preventDefault();if(local)return;
    const form=event.currentTarget,button=form.querySelector('button');button.disabled=true;$('#access-message').textContent='Conferindo seu acesso…';
    try{
      const response=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.elements.email.value,password:form.elements.password.value}),signal:AbortSignal.timeout(20000)}),data=await response.json();
      form.elements.password.value='';if(!response.ok||!data.ok||!data.token)throw new Error('login_failed');
      auth=data.token;sessionStorage.setItem('autozap_sites_auth',auth);form.reset();await load();
    }catch{gate('Não foi possível entrar. Confira os dados da conta e tente novamente.');}
    finally{form.elements.password.value='';button.disabled=false;}
  };
  $('#logout').onclick=()=>{auth='';sessionStorage.removeItem('autozap_sites_auth');gate('Você saiu da conta. Entre novamente para cuidar da loja.');};
  await load();
})();
