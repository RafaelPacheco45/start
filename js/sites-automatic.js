(function(){
  'use strict';
  const model=window.AutoZapSitesModel;
  const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch{return null;}};
  window.AutoZapSitesAutomatic={
    async mount(root,project){
      const local=['localhost','127.0.0.1'].includes(location.hostname),base=local?location.origin:(window.AUTOZAP_START_CONFIG||{}).apiBaseUrl;
      const sessionKey=local?'autozap_sites_local_session':'autozap_sites_session';
      let site=null,pending=false,preparedPayload=null;
      root.innerHTML='<div class="summary-panel"><strong>Estamos montando sua loja.</strong><p>Aplicando sua identidade, organizando as mercadorias e preparando seu endereço…</p></div>';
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
        const manage=site.managementUrl||new URL('./painel.html?loja='+encodeURIComponent(site.id),location.href).href;
        const phoneReady=/^55\d{10,11}$/.test(site.draft.whatsapp);
        const selectionNotice=site.hasSelectionChanges?'<section class="summary-panel"><strong>Sua seleção de mercadorias mudou.</strong><p>Atualizar o catálogo substituirá os produtos e preços do rascunho pela seleção atual. Revise os valores antes de publicar. O site publicado permanece como está até você republicar.</p><button type="button" class="builder-secondary" data-auto-sync-selection>Atualizar catálogo com esta seleção</button></section>':'';
        root.innerHTML=selectionNotice+'<article class="summary-panel"><span class="status-pill">'+(site.published&&site.hasUnpublishedChanges?'Alterações prontas para publicar':site.published?'Sua loja está no ar':'Sua loja já está montada')+'</span><h3>'+model.escape(site.draft.name)+'</h3><p>Sua identidade e '+site.draft.products.length+' produtos já foram organizados automaticamente.</p><p role="status" data-auto-message>'+model.escape(message)+'</p>'+(site.published?'<p><strong>Seu endereço gratuito</strong><br><a data-auto-link target="_blank" rel="noopener" href="'+model.escape(site.url)+'">'+model.escape(site.url)+'</a></p>'+ (site.hasUnpublishedChanges?'<p>A prévia mostra sua identidade atualizada. Publique para aplicá-la ao site dos seus clientes.</p><button type="button" class="builder-primary" data-auto-publish>Atualizar site publicado</button>':''):'<p>Endereço reservado: <strong>'+model.escape(site.draft.slug)+'</strong></p>'+(phoneReady?'':'<label>Qual WhatsApp receberá os pedidos?<input data-auto-phone type="tel" autocomplete="tel" placeholder="(19) 99999-9999"></label>')+'<p>Ao concluir, o site e seu WhatsApp de atendimento ficarão públicos.</p><button type="button" class="builder-primary" data-auto-publish>'+(phoneReady?'Publicar minha loja':'Concluir e publicar minha loja')+'</button>')+'<div class="builder-actions">'+(site.published?'<a class="builder-primary" target="_blank" rel="noopener" href="'+model.escape(site.url)+'">Visitar minha loja ↗</a>':'')+'<a class="builder-secondary" href="'+model.escape(manage)+'">Gerenciar minha loja</a></div><div class="management-handoff"><strong>Guarde seu link de gestão</strong><p>Este endereço é para cuidar da loja. Ele não aparece no site dos seus clientes.</p><input data-auto-management-link aria-label="Link de gestão da loja" readonly value="'+model.escape(manage)+'"><button type="button" class="builder-secondary" data-auto-copy-management>Copiar link do meu painel</button></div><small>As mercadorias escolhidas já estão no catálogo. Produtos sem preço de venda definido aparecem sob consulta; a seleção de compra não confirma estoque próprio.</small></article><iframe class="automatic-site-preview" title="Sua loja criada automaticamente" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>';
        root.querySelector('[data-auto-copy-management]').onclick=async()=>{try{await navigator.clipboard.writeText(manage);root.querySelector('[data-auto-message]').textContent='Seu link de gestão foi copiado.';}catch{const field=root.querySelector('[data-auto-management-link]');field.focus();field.select();}};
        root.insertAdjacentHTML('beforeend',window.AutoZapSitesOffer.html());
        root.querySelector('iframe').srcdoc=model.render(site.draft,site.entitlements);
        const button=root.querySelector('[data-auto-publish]');if(button){button.onclick=publish;if(!site.published)button.insertAdjacentHTML('beforebegin','<label>E-mail comercial (opcional, ficará público)<input data-auto-email type="email" maxlength="254" value="'+model.escape(site.draft.email||'')+'" placeholder="contato@sualoja.com.br"></label>');}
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
        root.innerHTML='<article class="summary-panel"><strong>Sua loja será montada com os dados da Start.</strong><p role="alert">'+(err.message==='start_identity_required'?'Conclua a identidade visual para continuar.':/^site_logo_/.test(err.message)?'Não foi possível preparar a sua logo. A imagem original foi preservada; tente novamente.':'A criação automática está indisponível neste momento. Seu projeto permanece salvo; tente novamente em instantes.')+'</p><button type="button" class="builder-secondary" data-auto-retry>Tentar novamente</button></article>';
        root.querySelector('[data-auto-retry]').onclick=()=>window.AutoZapSitesAutomatic.mount(root,project);
      }
    }
  };
})();
