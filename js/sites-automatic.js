(function(){
  'use strict';
  const model=window.AutoZapSitesModel;
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
  window.AutoZapSitesAutomatic={
    async mount(root,project){
      const local=['localhost','127.0.0.1'].includes(location.hostname),base=local?location.origin:(window.AUTOZAP_START_CONFIG||{}).apiBaseUrl;
      const sessionKey=local?'autozap_sites_local_session':'autozap_sites_session';
      let site=null,pending=false,preparedPayload=null;
      root.innerHTML='<div class="site-studio studio-loading" role="status"><div>Preparando sua prévia…<br>Sua marca e seus produtos estão chegando.</div><div>Organizando os detalhes da loja.</div></div>';
      async function request(route,body){
        let token=localStorage.getItem(sessionKey);
        const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
        try{
          if(!token){const r=await fetch(base+'/start/session',{method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},body:'{}'}),d=await r.json();if(!r.ok||!d.sessionToken)throw Error('session_required');token=d.sessionToken;localStorage.setItem(sessionKey,token);}
          const headers={'Content-Type':'application/json','x-start-session':token},auth=sessionStorage.getItem('autozap_sites_auth');if(auth)headers.Authorization='Bearer '+auth;
          const r=await fetch(base+route,{method:'POST',signal:controller.signal,headers,body:JSON.stringify(body)}),d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'sites_error');return d.site;
        }finally{clearTimeout(timeout);}
      }
      function remember(){localStorage.setItem('autozap_sites_draft_v1',JSON.stringify({shop:site.draft,siteId:site.id}));}
      function show(message=''){
        const esc=model.escape,manage=site.managementUrl||new URL('./painel.html?loja='+encodeURIComponent(site.id),location.href).href;
        const edit=new URL('./sites.html?loja='+encodeURIComponent(site.id),location.href).href;
        const total=site.draft.products.length;
        const selectionNotice=site.hasSelectionChanges?'<div class="studio-notice"><div><strong>Sua seleção de produtos mudou.</strong><p>Você pode atualizar o rascunho com a seleção atual. Isso substitui os produtos e preços editados; o site publicado só muda ao republicar.</p></div><button type="button" class="studio-secondary" data-auto-sync-selection>Atualizar catálogo</button></div>':'';
        root.innerHTML='<div class="site-studio">'+selectionNotice+'<div class="studio-layout"><section class="studio-preview" aria-label="Prévia da loja"><div class="studio-preview-bar"><span class="studio-preview-title">Sua loja, em tempo real</span><div class="studio-device-switch"><button type="button" data-auto-view="desktop" aria-pressed="true">Desktop</button><button type="button" data-auto-view="mobile" aria-pressed="false">Celular</button></div></div><div class="studio-preview-address">'+esc(site.published?site.url:site.draft.name+' · prévia não publicada')+'</div><div class="studio-preview-stage"><iframe class="automatic-site-preview" title="Prévia da sua loja" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe></div></section><aside class="studio-controls"><section class="studio-control-card"><span class="studio-status '+(site.published?'is-live':'')+'">'+(site.published?(site.hasUnpublishedChanges?'Alterações no rascunho':'Loja publicada'):'Seu rascunho')+'</span><h3>'+esc(site.draft.name)+'</h3><p>Confira o catálogo, ajuste seus contatos e publique quando estiver pronto.</p><div class="studio-facts"><div><b>'+total+'</b><small>'+(total===1?'produto no catálogo':'produtos no catálogo')+'</small></div><div><b>Grátis</b><small>para começar</small></div></div><a class="studio-secondary" href="'+esc(edit)+'">Editar marca e produtos ↗</a><label>WhatsApp da loja<input data-auto-phone type="tel" autocomplete="tel" placeholder="(19) 99999-9999" value="'+esc(site.draft.whatsapp||'')+'"></label><label>E-mail comercial (opcional)<input data-auto-email type="email" maxlength="254" value="'+esc(site.draft.email||'')+'" placeholder="contato@sualoja.com.br"></label><p role="status" class="studio-message" data-auto-message>'+esc(message)+'</p><button type="button" class="studio-primary" data-auto-publish>'+(site.published?'Publicar alterações ↗':'Publicar minha loja grátis ↗')+'</button><p class="studio-disclosure">Ao publicar, o catálogo e seus contatos comerciais ficam visíveis para os visitantes.</p>'+(site.published?'<div class="studio-link-box"><a data-auto-link target="_blank" rel="noopener" href="'+esc(site.url)+'">'+esc(site.url)+' ↗</a></div>':'')+'<details class="studio-management"><summary>Acesso e gestão da loja</summary><p>Use seu painel para acompanhar e editar a loja. Guarde o link para voltar depois.</p><a class="studio-secondary" href="'+esc(manage)+'">Abrir meu painel ↗</a><input data-auto-management-link aria-label="Link de gestão da loja" readonly value="'+esc(manage)+'"><button type="button" class="studio-secondary" data-auto-copy-management>Copiar link do painel</button></details></section><p class="studio-preview-note">Os produtos selecionados podem aparecer sob consulta até você definir os preços de venda no editor.</p></aside></div><details class="studio-plans"><summary>Recursos e planos para o próximo passo</summary>'+window.AutoZapSitesOffer.html()+'</details></div>';
        root.querySelector('[data-auto-copy-management]').onclick=async()=>{try{await navigator.clipboard.writeText(manage);root.querySelector('[data-auto-message]').textContent='Link do painel copiado.';}catch{const field=root.querySelector('[data-auto-management-link]');field.focus();field.select();}};
        const iframe=root.querySelector('iframe'),ent=site.entitlements||{};
        iframe.srcdoc=model.render(site.draft,{...ent,assetBaseUrl:new URL('/assets/nexo/',location.origin).href,advertising:{...(ent.advertising||{}),enabled:false,preview:ent.removeBranding!==true}});
        root.querySelectorAll('[data-auto-view]').forEach(button=>button.onclick=()=>{iframe.classList.toggle('studio-mobile',button.dataset.autoView==='mobile');root.querySelectorAll('[data-auto-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));});
        root.querySelector('[data-auto-publish]').onclick=publish;
        const syncButton=root.querySelector('[data-auto-sync-selection]');if(syncButton)syncButton.onclick=syncSelection;
      }
      async function syncSelection(){
        if(pending||!preparedPayload)return;pending=true;
        root.querySelectorAll('[data-auto-sync-selection],[data-auto-publish]').forEach(button=>button.disabled=true);
        try{
          site=await request('/start/sites/from-start',{...preparedPayload,syncSelection:true});
          remember();show('Catálogo atualizado no rascunho. Revise a prévia e os preços antes de publicar.');
        }catch(err){const el=root.querySelector('[data-auto-message]');if(el)el.textContent='Não foi possível atualizar o catálogo. Seu rascunho foi preservado; tente novamente.';}
        finally{pending=false;root.querySelectorAll('[data-auto-sync-selection],[data-auto-publish]').forEach(button=>button.disabled=false);}
      }
      async function publish(){
        if(pending)return;pending=true;const button=root.querySelector('[data-auto-publish]');if(button)button.disabled=true;
        try{
          if(!await window.AutoZapSitesAccount.ensure({storeName:site.draft.name}))return;
          const emailInput=root.querySelector('[data-auto-email]');if(emailInput){if(!emailInput.checkValidity()){emailInput.reportValidity();return;}site.draft.email=emailInput.value.trim();}const input=root.querySelector('[data-auto-phone]');if(input){let phone=input.value.replace(/\D/g,'');if(/^\d{10,11}$/.test(phone))phone='55'+phone;if(!/^55\d{10,11}$/.test(phone))throw Error('valid_whatsapp_required');site.draft.whatsapp=phone;}site=await request('/start/sites',{id:site.id,draft:site.draft});
          site=await request('/start/sites/'+encodeURIComponent(site.id)+'/publish',{});remember();show();
        }catch(err){const el=root.querySelector('[data-auto-message]');if(el)el.textContent=err.message==='valid_whatsapp_required'?'Informe um WhatsApp válido com DDD.':'Sua loja está montada, mas a publicação não foi concluída. Tente novamente.';}
        finally{pending=false;const current=root.querySelector('[data-auto-publish]');if(current)current.disabled=false;}
      }
      try{
        const snapshot=JSON.parse(JSON.stringify(project)),selection=read('autozap_start_selection_v1')||snapshot.selectedProducts||[];
        if(window.AutoZapBrandStorage){const asset=await window.AutoZapBrandStorage.get('autozap_start_platform_state_v2').catch(()=>null);if(asset&&asset.name===(snapshot.identity?.name||snapshot.brand?.name)&&(!snapshot.identity?.cacheKey||asset.cacheKey===snapshot.identity.cacheKey))snapshot.identity={...(snapshot.identity||{}),logoPngDataUrl:asset.logoPngDataUrl||asset.imageDataUrl};}
        if(snapshot.identity){snapshot.identity.logoPngDataUrl=await model.prepareLogo(snapshot.identity.logoPngDataUrl||snapshot.identity.imageDataUrl);delete snapshot.identity.imageDataUrl;delete snapshot.identity.mockups;delete snapshot.identity.apiRaw;delete snapshot.identity.pendingArtwork;delete snapshot.identity.logoSvg;}
        preparedPayload={project:snapshot,selectedProducts:selection};
        site=await request('/start/sites/from-start',preparedPayload);remember();show();
        // Publication is always an explicit action after the owner reviews the preview.
      }catch(err){
        root.innerHTML='<article class="site-studio studio-error"><strong>Vamos preparar sua loja.</strong><p role="alert">'+(err.message==='start_identity_required'?'Conclua a identidade visual para continuar.':/^site_logo_/.test(err.message)?'Não foi possível preparar a sua logo. A imagem original foi preservada; tente novamente.':'A criação automática está indisponível neste momento. Seu projeto permanece salvo; tente novamente em instantes.')+'</p><button type="button" class="studio-secondary" data-auto-retry>Tentar novamente</button></article>';
        root.querySelector('[data-auto-retry]').onclick=()=>window.AutoZapSitesAutomatic.mount(root,project);
      }
    }
  };
})();
