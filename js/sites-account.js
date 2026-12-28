(function(){
  'use strict';
  const local=['localhost','127.0.0.1'].includes(location.hostname),base=local?location.origin:window.AUTOZAP_START_CONFIG.apiBaseUrl;
  const key=local?'autozap_sites_local_session':'autozap_sites_session';
  async function session(){let token=localStorage.getItem(key);if(token)return token;const r=await fetch(base+'/start/session',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(20000)}),d=await r.json();if(!r.ok||!d.sessionToken)throw Error('session_required');localStorage.setItem(key,d.sessionToken);return d.sessionToken;}
  async function account(payload){const token=await session(),r=await fetch(base+'/start/sites/account',{method:'POST',headers:{'Content-Type':'application/json','x-start-session':token},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)}),d=await r.json();if(!r.ok||!d.ok)throw Error(d.error||'account_failed');sessionStorage.setItem('autozap_sites_auth',d.token);return d;}
  let pending=null;
  function ensure(options={}) {
    if(sessionStorage.getItem('autozap_sites_auth')&&!options.force)return Promise.resolve(true);
    if(pending)return pending;
    pending=new Promise(resolve=>{
      const dialog=document.createElement('dialog');dialog.className='az-account-dialog';
      dialog.innerHTML='<form><span class="az-kicker">SUA LOJA, SEMPRE COM VOCÊ</span><h2>Salve seu acesso.<br>O site é seu.</h2><p>Crie uma conta gratuita para publicar e cuidar da loja em qualquer dispositivo. Você decide se quer assinar o AutoZap depois.</p><label data-name>Seu nome<input name="name" autocomplete="name" maxlength="100" required></label><label>E-mail de acesso<input name="email" type="email" autocomplete="username" required maxlength="254"></label><label>Senha<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><small>Use pelo menos 8 caracteres.</small></label><p class="az-account-note">O e-mail de acesso é privado. Só o contato comercial informado na loja aparece para os clientes.</p><p role="status" aria-live="polite" data-message></p><button class="az-main" type="submit">Criar conta grátis e continuar ↗</button><button class="az-text" type="button" data-switch>Já tenho conta AutoZap</button><button class="az-text" type="button" data-cancel>Continuar editando</button><small>Seus dados são usados para salvar e administrar a loja. <a href="https://aip.autozap.log.br/privacy" target="_blank" rel="noopener">Privacidade</a></small></form>';
      document.body.appendChild(dialog);let mode='register',finished=false;
      function finish(value){if(finished)return;finished=true;dialog.close();dialog.remove();pending=null;resolve(value);}
      dialog.addEventListener('cancel',event=>{event.preventDefault();finish(false);});
      dialog.querySelector('[data-cancel]').onclick=()=>finish(false);
      dialog.querySelector('[data-switch]').onclick=()=>{mode=mode==='register'?'login':'register';const login=mode==='login';dialog.querySelector('[data-name]').hidden=login;dialog.querySelector('[name=name]').required=!login;dialog.querySelector('[name=password]').minLength=login?1:8;dialog.querySelector('[name=password]').autocomplete=login?'current-password':'new-password';dialog.querySelector('[type=submit]').textContent=login?'Entrar e continuar ↗':'Criar conta grátis e continuar ↗';dialog.querySelector('[data-switch]').textContent=login?'Criar uma conta gratuita':'Já tenho conta AutoZap';dialog.querySelector('[data-message]').textContent='';};
      dialog.querySelector('form').onsubmit=async event=>{event.preventDefault();const form=event.currentTarget,button=form.querySelector('[type=submit]');button.disabled=true;try{await account({mode,name:form.elements.name.value,email:form.elements.email.value,password:form.elements.password.value,storeName:options.storeName||''});form.elements.password.value='';finish(true);}catch(error){const labels={email_already_exists:'Este e-mail já tem conta. Clique em “Já tenho conta AutoZap” para entrar.',invalid_login:'E-mail ou senha incorretos. Confira os dados e tente novamente.',valid_email_password_required:'Informe um e-mail válido e uma senha com pelo menos 8 caracteres.'};dialog.querySelector('[data-message]').textContent=labels[error.message]||'Não foi possível salvar seu acesso agora. Seu projeto continua salvo.';form.elements.password.value='';}finally{button.disabled=false;}};
      dialog.showModal();
    });return pending;
  }
  window.AutoZapSitesAccount={ensure,login:payload=>account({...payload,mode:'login'})};
})();
