const {test}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
test('tenant ingress limits hosts, methods and paths',async t=>{
 let incoming=[];const backend=http.createServer((req,res)=>{incoming.push(req.url);res.writeHead(200,{'Content-Type':'text/html'});res.end('<h1>Fixture store</h1>');}).listen(0,'127.0.0.1');await new Promise(r=>backend.once('listening',r));
 process.env.START_SITES_BACKEND_PORT=String(backend.address().port);
 const {handler}=require('./sites-gateway.cjs');const gateway=http.createServer(handler).listen(0,'127.0.0.1');await new Promise(r=>gateway.once('listening',r));t.after(()=>{gateway.close();backend.close();});
 const get=(host,path='/',method='GET')=>new Promise((resolve,reject)=>{const request=http.request({hostname:'127.0.0.1',port:gateway.address().port,path,method,headers:{Host:host}},response=>{response.resume();resolve({status:response.statusCode,headers:{get:name=>response.headers[name.toLowerCase()]}});});request.on('error',reject);request.end();});
 const r=await get('loja-123456789abc.autozap.log.br');assert.equal(r.status,200);assert.match(r.headers.get('Content-Security-Policy'),/frame-ancestors 'self'/);assert.deepEqual(incoming,['/start-sites-host/loja-123456789abc']);
 for(const host of ['aip.autozap.log.br','start.autozap.log.br','evil.example.test','nested.loja.autozap.log.br'])assert.equal((await get(host)).status,404);
 assert.equal((await get('loja-123456789abc.autozap.log.br','/auth/login')).status,404);assert.equal((await get('loja-123456789abc.autozap.log.br','/','POST')).status,404);assert.equal(incoming.length,1);
});
