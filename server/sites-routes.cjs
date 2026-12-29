'use strict';
const crypto = require('node:crypto');
const model = require('../js/sites-model.js');
const blocked = new Set(['www','start','aip','api','admin','adm','portal','suporte','autobook','representantes','partner','captacao-api','fornecedor','mail','smtp','ftp','ns1','ns2','autodiscover','localhost','cadeiras','declaracao','discord','equipe','fundador','gestao','investimentos','socio','status','xn--comunicao-s2a7b',...String(process.env.START_SITES_RESERVED_HOSTS||'').split(',').filter(Boolean)]);
const failed = (code, status = 400) => Object.assign(new Error(code), {status});
function registerSites(app, deps) {
  const {readCoreDB, saveCoreDB, startSessionFromRequest, verifyCoreToken, findUserById, normalizeEmail,
    hashPassword, verifyPassword, signCoreToken, licensePayload, makeId, nowIso, coreRateLimit, auditCore} = deps;
  const root = process.env.START_SITES_DOMAIN || 'autozap.log.br';
  const ui = process.env.START_SITES_UI_URL || 'https://start.autozap.log.br';
  const ready = process.env.START_SITES_WILDCARD_READY === 'true';
  const loginBuckets=new Map();
  function accountLimit(req,res,next){
    const key=String(deps.clientIp?deps.clientIp(req):req.ip||req.socket?.remoteAddress||'unknown');
    const now=Date.now(),old=loginBuckets.get(key),bucket=old&&old.until>now?old:{count:0,until:now+15*60*1000};
    bucket.count++;loginBuckets.set(key,bucket);
    if(loginBuckets.size>10000)for(const[k,v]of loginBuckets)if(v.until<now)loginBuckets.delete(k);
    if(bucket.count>30)return res.status(429).json({ok:false,error:'rate_limited'});
    next();
  }
  function database() {const db=readCoreDB();db.start_sites ||= [];return db;}
  function userFor(req, db) {
    const bearer=String(req.get('authorization')||'').replace(/^Bearer\s+/i,'');
    if(!bearer)return null;
    const payload=verifyCoreToken(bearer),user=payload?.sub&&findUserById(db,payload.sub);
    if(!user||['blocked','disabled','suspended','deleted'].includes(String(user.status).toLowerCase()))throw failed('unauthorized',401);
    return user;
  }
  function context(req, db) {
    const user=userFor(req,db),session=startSessionFromRequest(db,req);
    if(!user&&!session)throw failed('session_required',401);
    return {user,session};
  }
  const owns=(site,c)=>site.ownerId ? String(site.ownerId)===String(c.user?.id) : site.sessionId===c.session?.id;
  function owner(req, db) {const c=context(req,db),site=db.start_sites.find(s=>s.id===req.params.id);if(!site||!owns(site,c))throw failed('site_not_found',404);return {site,...c};}
  function entitlements(site, db) {
    const user=site.ownerId&&findUserById(db,site.ownerId),paid=!!(user&&(!user.role||user.role==='client')&&licensePayload(user,true).active);
    return {removeBranding:paid,customDomain:paid,payments:{enabled:false},advertising:{enabled:false,preview:!paid},licenseActive:paid};
  }
  function view(site, db) {const ent=entitlements(site,db);return {id:site.id,draft:site.draft,published:!!site.published,
    hasUnpublishedChanges:JSON.stringify(site.draft)!==JSON.stringify(site.published),hasSelectionChanges:!!site.selectionPending,
    accountRequired:!site.ownerId,entitlements:ent,pricing:model.pricing(ent.licenseActive),
    url:ready?'https://'+(ent.licenseActive?site.slug:site.freeSlug||site.slug)+'.'+root:ui+'/loja.html?loja='+(ent.licenseActive?site.slug:site.freeSlug||site.slug),
    managementUrl:ui+'/painel.html?loja='+encodeURIComponent(site.id),updatedAt:site.updatedAt};}
  function freshSlug(db) {let slug;do{slug='loja-'+crypto.randomBytes(6).toString('hex');}while(db.start_sites.some(s=>s.slug===slug));return slug;}
  function saveDraft(req, db, c, draft, existing) {
    if(!draft.name)throw failed('invalid_name_or_slug');
    const site=existing||{id:makeId('site'),sessionId:c.session?.id,ownerId:c.user?.id||null,slug:freshSlug(db),createdAt:nowIso()};
    site.freeSlug ||= site.slug;
    const paid=entitlements(site,db).licenseActive;
    const desired=paid?model.slugify(draft.slug||site.slug):site.freeSlug;
    if(blocked.has(desired)||!desired||desired.length>60)throw failed('slug_reserved');
    if(db.start_sites.some(s=>s.id!==site.id&&(s.slug===desired||s.freeSlug===desired||s.aliases?.includes(desired))))throw failed('slug_unavailable');
    // Keep the original free URL after a subscriber chooses a branded address.
    if(site.slug!==desired){site.aliases||=[];site.aliases.push(site.slug);}
    site.slug=desired;site.draft={...draft,slug:desired};site.updatedAt=nowIso();
    if(!existing)db.start_sites.push(site);
    saveCoreDB(db);return site;
  }
  const route=handler=>(req,res)=>{try{res.set('Cache-Control','no-store');return handler(req,res);}catch(error){return res.status(error.status||500).json({ok:false,error:error.status?error.message:'sites_error'});}};
  const limit=coreRateLimit({keyPrefix:'sites_write',max:30});
  app.get('/start/sites/pricing',route((req,res)=>res.json({ok:true,...model.pricing(false),wildcardReady:ready,domain:root})));
  app.post('/start/sites/account',accountLimit,coreRateLimit({keyPrefix:'sites_account',max:8}),route((req,res)=>{
    const db=database(),c=context(req,db),email=normalizeEmail(req.body.email),password=String(req.body.password||'').trim();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<(req.body.mode==='login'?1:8)||password.length>128)throw failed('valid_email_password_required');
    let user=db.users.find(u=>normalizeEmail(u.email)===email);
    if(req.body.mode==='login') {
      if(!user||!verifyPassword(password,user.passwordHash||'')||['blocked','disabled','suspended','deleted'].includes(user.status))throw failed('invalid_login',401);
    } else {
      if(user)throw failed('email_already_exists',409);
      const name=String(req.body.name||'').trim().slice(0,100);if(!name)throw failed('name_required');
      const draft=db.start_sites.find(s=>!s.ownerId&&s.sessionId===c.session?.id)?.draft;
      user={id:makeId('user'),name,email,passwordHash:hashPassword(password),role:'client',source:'start',clientOrigin:'start',
        storeName:String(req.body.storeName||draft?.name||'').slice(0,80),phone:draft?.whatsapp||'',whatsapp:draft?.whatsapp||'',status:'pending_payment',accountStatus:'inactive',
        licenseActive:false,active:false,appAccess:false,paymentStatus:'pending',plan:'essential',createdAt:nowIso(),updatedAt:nowIso()};
      db.users.push(user);
    }
    // A session can claim its own drafts only; existing owner assignments cannot be overwritten.
    for(const site of db.start_sites)if(!site.ownerId&&c.session&&site.sessionId===c.session.id)site.ownerId=user.id;
    auditCore(db,req,'start.sites_account',{userId:user.id,mode:req.body.mode==='login'?'login':'register'});saveCoreDB(db);
    const token=signCoreToken({sub:user.id,email:user.email,role:user.role||'client'});
    res.json({ok:true,token,user:{id:user.id,name:user.name,email:user.email},sites:db.start_sites.filter(s=>s.ownerId===user.id).map(s=>view(s,db))});
  }));
  app.get('/start/sites',route((req,res)=>{const db=database(),c=context(req,db);res.json({ok:true,sites:db.start_sites.filter(s=>owns(s,c)).map(s=>view(s,db))});}));
  app.post('/start/sites/subscription',limit,async(req,res)=>{
    try{
      const db=database(),{user}=context(req,db),planKey=String(req.body.plan||'');
      if(!user)throw failed('account_login_required',401);
      if(!['essential','marketing','supreme'].includes(planKey))throw failed('invalid_plan');
      if(!deps.subscriptionsEnabled?.()||!deps.createSubscriptionCheckout)throw failed('checkout_paused',503);
      const plan=deps.getPlan(planKey);
      const result=await deps.createSubscriptionCheckout({userId:user.id,email:user.email,plan,externalReference:'autozap-'+crypto.randomUUID()});
      // Provider I/O yields control. Reload so concurrent user/site edits are preserved.
      const latest=database(),current=findUserById(latest,user.id);
      if(!current)throw failed('account_changed',409);
      current.payment={...(current.payment||{}),provider:'mercadopago',preferenceId:result.data.id,externalReference:result.externalReference,amount:plan.price,plan:planKey,createdAt:nowIso()};
      saveCoreDB(latest);
      res.json({ok:true,checkoutUrl:result.data.init_point,amount:plan.price,plan:planKey});
    }catch(error){res.status(error.status||503).json({ok:false,error:error.status?error.message:'checkout_failed'});}
  });
  app.post('/start/sites/from-start',limit,route((req,res)=>{
    const db=database(),c=context(req,db),draft=model.fromStart(req.body.project||{},req.body.selectedProducts||[]);
    if(!draft.name)throw failed('start_identity_required');
    let site=db.start_sites.find(s=>owns(s,c));
    const signature=crypto.createHash('sha256').update(JSON.stringify(draft.products)).digest('hex');
    if(site){
      const products=site.draft.products;
      const contentKeys=['heroTitle','heroEmphasis','heroSubtitle','heroImage','openingHours','servicesEnabled','services'];
      const customizedContent=Object.fromEntries(contentKeys.filter(key=>site.draft[key]!==undefined).map(key=>[key,site.draft[key]]));
      site.selectionPending=site.selectionSignature!==signature;
      if(req.body.syncSelection===true){site.selectionSignature=signature;site.selectionPending=false;}
      site=saveDraft(req,db,c,{...site.draft,...draft,...customizedContent,slug:site.slug,whatsapp:site.draft.whatsapp||draft.whatsapp,email:site.draft.email||draft.email,
        logo:draft.logo||site.draft.logo,products:req.body.syncSelection===true?draft.products:products},site);
    }else{site=saveDraft(req,db,c,draft);site.selectionSignature=signature;saveCoreDB(db);}
    res.json({ok:true,site:view(site,db)});
  }));
  app.post('/start/sites',limit,route((req,res)=>{const db=database(),c=context(req,db);let site;
    if(req.body.id){req.params.id=req.body.id;site=owner(req,db).site;}
    else if(db.start_sites.some(s=>owns(s,c)))throw failed('site_limit_reached');
    site=saveDraft(req,db,c,model.normalize(req.body.draft||{}),site);res.json({ok:true,site:view(site,db)});
  }));
  app.post('/start/sites/:id/claim',limit,route((req,res)=>{const db=database(),c=context(req,db),site=db.start_sites.find(s=>s.id===req.params.id);
    if(!c.user)throw failed('account_login_required',401);
    if(!site||site.ownerId&&site.ownerId!==c.user.id||!site.ownerId&&site.sessionId!==c.session?.id)throw failed('site_not_found',404);
    site.ownerId=c.user.id;saveCoreDB(db);res.json({ok:true,site:view(site,db)});
  }));
  app.post('/start/sites/:id/publish',limit,route((req,res)=>{const db=database(),{site,user}=owner(req,db);
    if(!user||!site.ownerId)throw failed('account_login_required',401);
    if(!/^55\d{10,11}$/.test(site.draft.whatsapp))throw failed('valid_whatsapp_required');
    site.published=structuredClone(site.draft);site.publishedAt=site.updatedAt=nowIso();saveCoreDB(db);res.json({ok:true,site:view(site,db)});
  }));
  function publicSite(slug,db){return db.start_sites.find(s=>s.published&&(s.freeSlug===slug||(!s.freeSlug&&s.slug===slug)||entitlements(s,db).licenseActive&&(s.slug===slug||s.aliases?.includes(slug))));}
  app.get('/start/sites/public/:slug',route((req,res)=>{const db=database(),site=publicSite(req.params.slug,db);if(!site)throw failed('site_not_found',404);
    res.json({ok:true,shop:site.published,entitlements:entitlements(site,db)});
  }));
  app.get('/start/sites/:id/payments',route((req,res)=>{owner(req,database());res.json({ok:true,configured:false,connected:false,feePercent:0});}));
  app.get('/start/sites/:id/orders',route((req,res)=>{owner(req,database());res.json({ok:true,orders:[]});}));
  app.get('/start/sites/:id',route((req,res)=>{const db=database(),{site}=owner(req,db);res.json({ok:true,site:view(site,db)});}));
  // This route receives only tenant traffic from the dedicated ingress proxy.
  app.get('/start-sites-host/:slug',route((req,res)=>{const db=database(),site=publicSite(req.params.slug,db);if(!site)return res.status(404).type('html').send('<!doctype html><html lang="pt-BR"><meta name="viewport" content="width=device-width"><title>Loja não encontrada</title><h1>Esta loja ainda não foi publicada.</h1><a href="https://start.autozap.log.br">Crie sua loja grátis</a></html>');
    res.type('html').send(model.render(site.published,entitlements(site,db)));
  }));
  return {view,entitlements};
}
module.exports={registerSites};
