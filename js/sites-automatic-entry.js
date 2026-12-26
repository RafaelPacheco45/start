(function(){
  let project={};try{project=JSON.parse(localStorage.getItem('autozap_start_platform_state_v2')||localStorage.getItem('autozap_start_store')||'{}');}catch{}
  window.AutoZapSitesAutomatic.mount(document.querySelector('#automatic-store'),project);
})();
