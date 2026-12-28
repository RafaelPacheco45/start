// Isolated test/development adapter. Production uses authModuleDeps() from AutoZap.
const crypto=require('node:crypto');
function createDeps(initial={users:[],start_sessions:[]},persist=()=>{}) {
  let db=structuredClone(initial);const tokens=new Map();
  const hashPassword=password=>{const salt=crypto.randomBytes(16).toString('hex');return salt+':'+crypto.scryptSync(password,salt,32).toString('hex');};
  const verifyPassword=(password,hash)=>{try{const [salt,value]=hash.split(':');return crypto.timingSafeEqual(Buffer.from(value,'hex'),crypto.scryptSync(password,salt,32));}catch{return false;}};
  return {readCoreDB:()=>structuredClone(db),saveCoreDB:value=>{db=structuredClone(value);persist(db);},
    startSessionFromRequest:(db,req)=>db.start_sessions.find(s=>s.token===req.get('x-start-session')&&s.status!=='blocked'),
    verifyCoreToken:token=>tokens.get(token),findUserById:(db,id)=>db.users.find(u=>u.id===id),normalizeEmail:e=>String(e||'').trim().toLowerCase(),
    hashPassword,verifyPassword,signCoreToken:payload=>{const token=crypto.randomBytes(32).toString('hex');tokens.set(token,payload);return token;},
    licensePayload:user=>({active:user.licenseActive===true&&user.status==='active'&&(!user.licenseExpiresAt||Date.parse(user.licenseExpiresAt)>Date.now())}),
    makeId:prefix=>prefix+'_'+crypto.randomUUID(),nowIso:()=>new Date().toISOString(),coreRateLimit:()=>((req,res,next)=>next()),auditCore:()=>{}};
}
module.exports={createDeps};
