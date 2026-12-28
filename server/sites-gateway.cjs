'use strict';
const http=require('node:http');
const domain=process.env.START_SITES_DOMAIN||'autozap.log.br',port=Number(process.env.START_SITES_GATEWAY_PORT||3094);
const reserved=new Set(['www','start','aip','api','admin','adm','portal','suporte','autobook','representantes','partner','captacao-api','fornecedor','mail','smtp','ftp','ns1','ns2','autodiscover','localhost','cadeiras','declaracao','discord','equipe','fundador','gestao','investimentos','socio','status','xn--comunicao-s2a7b',...String(process.env.START_SITES_RESERVED_HOSTS||'').split(',').filter(Boolean)]);
function handler(req,res){
  const host=String(req.headers.host||'').split(':')[0].toLowerCase(),suffix='.'+domain;
  const slug=host.endsWith(suffix)?host.slice(0,-suffix.length):'';
  res.setHeader('X-AutoZap-Sites-Gateway','1');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');res.setHeader('X-Frame-Options','SAMEORIGIN');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'unsafe-inline' https://start.autozap.log.br; style-src 'unsafe-inline'; img-src https: data:; connect-src https://aip.autozap.log.br; base-uri 'none'; frame-ancestors 'self'; form-action 'none'");
  if(!/^[a-z0-9][a-z0-9-]{1,59}$/.test(slug)||reserved.has(slug)||!['GET','HEAD'].includes(req.method)||new URL(req.url,'http://localhost').pathname!=='/'){
    res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});return res.end('Loja não encontrada.');
  }
  const upstream=http.request({hostname:'127.0.0.1',port:Number(process.env.START_SITES_BACKEND_PORT||3000),method:req.method,path:'/start-sites-host/'+encodeURIComponent(slug),headers:{Host:'aip.autozap.log.br','X-Forwarded-Proto':'https'}},response=>{
    res.writeHead(response.statusCode,{'Content-Type':response.headers['content-type']||'text/html; charset=utf-8','Cache-Control':'no-store'});response.pipe(res);
  });
  upstream.setTimeout(15000,()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)res.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});res.end('A loja está temporariamente indisponível. Tente novamente em instantes.');});upstream.end();
}
if(require.main===module)http.createServer(handler).listen(port,'127.0.0.1',()=>console.log('Start tenant gateway listening on loopback:'+port));
module.exports={handler};
