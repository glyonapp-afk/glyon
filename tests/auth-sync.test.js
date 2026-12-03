const {chromium}=require('playwright');
const db={users:{},entries:[],settings:{}};let seq=0;const sent=[];
const ts=()=>new Date(Date.now()+(seq++)).toISOString();
async function handle(route){const req=route.request(),u=new URL(req.url()),m=req.method(),body=req.postData()?JSON.parse(req.postData()):null;
  const tok=(req.headers()['authorization']||'').replace('Bearer ','');const uid=tok.startsWith('tok-')?tok.slice(4):null;
  const J=(o,st=200)=>route.fulfill({status:st,contentType:'application/json',body:JSON.stringify(o)});
  const byId=id=>Object.entries(db.users).find(([e,x])=>x.id===id);
  if(u.pathname==='/auth/v1/signup'){if(db.users[body.email])return J({id:'x',identities:[]});const id='u'+Object.keys(db.users).length;db.users[body.email]={id,pw:body.password,conf:false,meta:body.data};sent.push({type:'signup',email:body.email,redirect:u.searchParams.get('redirect_to')});return J({id,email:body.email,identities:[{}]})}
  if(u.pathname==='/auth/v1/token'){if(u.searchParams.get('grant_type')==='refresh_token')return J({access_token:'tok-'+body.refresh_token.slice(2),refresh_token:body.refresh_token,expires_in:3600,user:{id:body.refresh_token.slice(2)}});
    const x=db.users[body.email];if(!x||x.pw!==body.password)return J({error_description:'Invalid login credentials'},400);if(!x.conf)return J({error_description:'Email not confirmed'},400);return J({access_token:'tok-'+x.id,refresh_token:'r-'+x.id,expires_in:3600,user:{id:x.id,email:body.email}})}
  if(u.pathname==='/auth/v1/recover'){sent.push({type:'recovery',email:body.email,redirect:u.searchParams.get('redirect_to')});return J({})}
  if(u.pathname==='/auth/v1/logout')return route.fulfill({status:204,body:''});
  if(!uid)return J({message:'JWT'},401);
  if(u.pathname==='/auth/v1/user'){const [em,x]=byId(uid);if(m==='PUT'){x.pw=body.password;}return J({id:uid,email:em,user_metadata:x.meta||{}})}
  if(u.pathname==='/rest/v1/entries'){
    if(m==='POST'){for(const r of body){const i=db.entries.findIndex(e=>e.user_id===uid&&e.id===r.id);const row={user_id:uid,id:r.id,data:r.data,deleted:r.deleted,updated_at:ts()};if(i>=0)db.entries[i]=row;else db.entries.push(row)}return route.fulfill({status:201,body:''})}
    const gt=u.searchParams.get('updated_at');const since=gt?gt.replace('gt.',''):'';
    return J(db.entries.filter(e=>e.user_id===uid&&(!since||e.updated_at>since)).sort((a,b)=>a.updated_at<b.updated_at?-1:1))}
  if(u.pathname==='/rest/v1/settings'){if(m==='POST'){db.settings[uid]={data:body[0].data};return route.fulfill({status:201,body:''})}return J(db.settings[uid]?[db.settings[uid]]:[])}
  return J({},404)}
const B='http://localhost:8769/';
(async()=>{const b=await chromium.launch();const errs=[];
 const mk=async(w,h,loc)=>{const c=await b.newContext({viewport:{width:w,height:h},locale:loc,serviceWorkers:'block'});
  await c.route('https://mock.supabase.co/**',handle);
  await c.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.SYNC_CONFIG={url:"https://mock.supabase.co",key:"anon"}'}));
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto(B);return p};
 const ph=await mk(390,844,'it-IT');
 await ph.waitForSelector('#splash',{state:'hidden'});console.log('auth visible',await ph.isVisible('#auth'),await ph.isVisible('#spf'));
 await ph.screenshot({path:'au-login.png'});
 await ph.click('#autabs button[data-m=signup]');await ph.fill('#su-n','Test');await ph.fill('#su-e','g@x.be');await ph.fill('#su-p','password1');await ph.fill('#su-p2','password1');await ph.click('#f-signup button.pri');await ph.waitForTimeout(400);
 console.log('after signup msg:',await ph.textContent('#aumsg'));await ph.screenshot({path:'au-signup-done.png'});
 // login before confirm
 await ph.fill('#li-p','password1');await ph.click('#f-login button.pri');await ph.waitForTimeout(300);console.log('unconfirmed:',await ph.textContent('#aumsg'));
 // simulate clicking confirmation email
 const s1=sent.find(x=>x.type==='signup');console.log('redirect',s1.redirect);db.users['g@x.be'].conf=true;
 await ph.goto(s1.redirect+'#access_token=tok-u0&refresh_token=r-u0&expires_in=3600&type=signup');await ph.waitForTimeout(2500);
 console.log('after confirm: auth hidden',await ph.isHidden('#auth'),'hello',await ph.textContent('#hello'),'hash',await ph.evaluate(()=>location.hash));
 await ph.fill('#qv','142');await ph.click('#qform button');await ph.waitForTimeout(1200);
 // PC login
 const pc=await mk(1366,860,'it-IT');await pc.waitForSelector('#splash',{state:'hidden'});
 await pc.fill('#li-e','g@x.be');await pc.fill('#li-p','wrong');await pc.click('#f-login button.pri');await pc.waitForTimeout(300);console.log('wrong pwd:',await pc.textContent('#aumsg'));
 // forgot
 await pc.click('#go-forgot');await pc.click('#f-forgot button.pri');await pc.waitForTimeout(300);console.log('forgot:',await pc.textContent('#aumsg'));
 const r1=sent.find(x=>x.type==='recovery');await pc.goto(r1.redirect+'#access_token=tok-u0&refresh_token=r-u0&expires_in=3600&type=recovery');await pc.waitForTimeout(1500);
 console.log('reset form visible',await pc.isVisible('#f-reset'));await pc.fill('#re-p','newpass12');await pc.fill('#re-p2','newpass12');await pc.click('#f-reset button.pri');await pc.waitForTimeout(1500);
 console.log('pw changed',db.users['g@x.be'].pw,'auth hidden',await pc.isHidden('#auth'),'pc glucose',await pc.textContent('#hgv'),await pc.textContent('#hello'));
 await pc.screenshot({path:'au-pc-home.png'});
 // logout on phone
 await ph.goto(B+'#reglages');await ph.waitForSelector('#splash',{state:'hidden'});await ph.click('#syout_b');await ph.waitForTimeout(500);
 console.log('after logout auth',await ph.isVisible('#auth'),'local journal',await ph.evaluate(()=>localStorage.getItem('ins-fr-journal')));
 await ph.fill('#li-e','g@x.be');await ph.fill('#li-p','newpass12');await ph.click('#f-login button.pri');await ph.waitForTimeout(2000);
 await ph.goto(B+'#accueil');await ph.waitForTimeout(2600);console.log('relogin glucose',await ph.textContent('#hgv'));
 console.log(errs);await b.close()})()
