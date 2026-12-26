(async function(){
  'use strict';
  const local=['localhost','127.0.0.1'].includes(location.hostname);
  const base=local?location.origin:(window.AUTOZAP_START_CONFIG||{}).apiBaseUrl;
  const slug=new URLSearchParams(location.search).get('loja')||'';
  try {
    if(!/^[a-z0-9][a-z0-9-]{1,59}$/.test(slug))throw new Error('invalid_slug');
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    let response;try{response=await fetch(base+'/start/sites/public/'+encodeURIComponent(slug),{signal:controller.signal,cache:'no-store'});}finally{clearTimeout(timeout);}
    const data=await response.json();if(!response.ok||!data.ok)throw new Error(data.error);
    const html=window.AutoZapSitesModel.render(data.shop,data.entitlements);
    document.open();document.write(html);document.close();
  } catch(err){document.querySelector('#loading').innerHTML='<h1>Esta loja não está disponível.</h1><p>Confira o endereço ou tente novamente em instantes.</p><a href="./desktop.html">Conhecer o AutoZap Start ↗</a>';}
})();
