/* ================= COMPTE + SYNCHRONISATION (Supabase, serveur personnel) ================= */
{
const CFG=window.SYNC_CONFIG||{},SY=!!(CFG.url&&CFG.key);
const APPURL=location.origin+location.pathname;
let sess=lsGet('ins-sess'),outbox=lsGet('ins-outbox')||[],lastPull=lsGet('ins-lastpull')||'',lastOk=lsGet('ins-lastok')||0,syErr='',syncing=false,again=false,preferRemote=false,tmr=null,auMode='login';
const api=p=>CFG.url.replace(/\/+$/,'')+p;
async function req(path,opt={},auth=true){
  const h={apikey:CFG.key,'Content-Type':'application/json'};
  if(auth){await ensureTok();h.Authorization='Bearer '+sess.access_token}else if(!/^sb_/.test(CFG.key))h.Authorization='Bearer '+CFG.key;/* nouvelles clés « sb_publishable_… » : seulement dans apikey */
  Object.assign(h,opt.headers||{});
  const r=await fetch(api(path),{method:opt.method||'GET',headers:h,body:opt.body?JSON.stringify(opt.body):undefined});
  const txt=await r.text();let j=null;try{j=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok){const e=new Error((j&&(j.msg||j.message||j.error_description||j.error))||('HTTP '+r.status));e.status=r.status;e.code=j&&(j.error_code||j.code);throw e}
  return j}
function setSess(j,user){const u=user||j.user;sess={access_token:j.access_token,refresh_token:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000,uid:u.id,email:u.email};lsSet('ins-sess',sess)}
async function ensureTok(){if(!sess)throw new Error('session');if(Date.now()<sess.exp-60000)return;
  try{const j=await req('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:sess.refresh_token}},false);setSess(j)}
  catch(e){if(e.status>=400&&e.status<500&&e.status!==429)expiredLogout();throw e}}
/* Session expirée : on garde le journal et la file d'envoi sur l'appareil ; ils seront envoyés à la reconnexion (même compte). */
function expiredLogout(){if(sess&&sess.uid)lsSet('ins-prev-uid',sess.uid);sess=null;
  try{localStorage.removeItem('ins-sess')}catch(e){}
  syStatus();auShow('login',true);auMsg(t('au_kept'),true)}
function schedule(ms){clearTimeout(tmr);tmr=setTimeout(syncNow,ms)}
syncHook=(op,x)=>{if(op==='lang'){syStatus();return}if(!SY||!sess)return;
  if(op==='put')outbox.push({id:x.id,data:x,deleted:false});
  else if(op==='del')outbox.push({id:x.id,data:{},deleted:true});
  lsSet('ins-outbox',outbox);syStatus();schedule(op==='set'?1500:400)};
async function syncNow(){
  if(!SY||!sess||!navigator.onLine){syStatus();return}
  if(syncing){again=true;return}
  syncing=true;syErr='';syStatus();
  try{
    if(outbox.length){const n=outbox.length,m=new Map();for(const o of outbox.slice(0,n))m.set(o.id,o);
      await req('/rest/v1/entries?on_conflict=user_id,id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:[...m.values()].map(o=>({user_id:sess.uid,id:o.id,data:o.data,deleted:o.deleted}))});
      outbox=outbox.slice(n);lsSet('ins-outbox',outbox)}
    let changed=false;
    for(let guard=0;guard<50;guard++){
      const rows=await req('/rest/v1/entries?select=id,data,deleted,updated_at&order=updated_at.asc&limit=1000'+(lastPull?'&updated_at=gt.'+encodeURIComponent(lastPull):''));
      for(const r of rows){const i=E.findIndex(x=>x.id===r.id);
        if(r.deleted){if(i>=0){E.splice(i,1);changed=true}}
        else if(r.data&&r.data.t){const d=Object.assign({},r.data,{id:r.id});if(i>=0){if(JSON.stringify(E[i])!==JSON.stringify(d)){E[i]=d;changed=true}}else{E.push(d);changed=true}}
        lastPull=r.updated_at}
      lsSet('ins-lastpull',lastPull);if(rows.length<1000)break}
    const st=await req('/rest/v1/settings?select=data');
    const remote=st&&st[0]&&st[0].data;
    if(remote&&(preferRemote||(+remote.ts||0)>(+S.ts||0))){const keep={name:S.name,lang:S.lang};S=mergeS(remote);if(!S.name&&keep.name)S.name=keep.name;if(!S.lang&&keep.lang)S.lang=keep.lang;S.skipName=true;lsSet('ins-fr-reglages',S);setLang();applyLang();renderStatic();applyTheme()}
    else if(!remote||(+S.ts||0)>(+remote.ts||0)){if(!S.ts)S.ts=Date.now();await req('/rest/v1/settings?on_conflict=user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:[{user_id:sess.uid,data:S}]})}
    preferRemote=false;
    if(changed){E.sort((a,b)=>a.t<b.t?1:-1);lsSet('ins-fr-journal',E);renderData()}
    lastOk=Date.now();lsSet('ins-lastok',lastOk)
  }catch(e){syErr=String(e.message||e)}
  finally{syncing=false;syStatus();if(again){again=false;schedule(300)}}}
function syStatus(){
  if(!$('sycard'))return;
  $('syoff').hidden=SY;$('syin').hidden=!SY||!sess;
  if(sess){$('syas').textContent=sess.email||'';
    $('syst').textContent=syErr?t('sy_err',{m:syErr}):outbox.length?t('sy_pending',{n:outbox.length}):lastOk?t('sy_last',{a:ago(lastOk)}):t('sy_never')}
  if(!SY||!sess){setSync('sync_local');$('sync').classList.remove('on')}
  else if(!navigator.onLine){setSync('sync_off');$('sync').classList.remove('on')}
  else if(syErr){setSync('sy_errh');$('sync').classList.remove('on')}
  else if(syncing){setSync('sync_load')}
  else{setSync('sync_ok');$('sync').classList.toggle('on',!outbox.length)}}

/* ----- écran de connexion ----- */
function auMsg(m,err){const el=$('aumsg');el.textContent=m||'';el.hidden=!m;el.classList.toggle('err',!!err)}
function auShow(mode,keepMsg){auMode=mode;$('auth').hidden=false;
  for(const [id,m] of [['f-login','login'],['f-signup','signup'],['f-forgot','forgot'],['f-reset','reset']])$(id).hidden=m!==mode;
  $('autabs').hidden=mode==='forgot'||mode==='reset';
  for(const b of $('autabs').children)b.setAttribute('aria-pressed',b.dataset.m===mode);
  if(!keepMsg)auMsg('');}
function auHide(){$('auth').hidden=true;auMsg('')}
const errText=e=>{const m=String(e.message||e);
  if(/invalid login|invalid_credentials|invalid grant/i.test(m))return t('au_bad');
  if(/not confirmed/i.test(m))return t('au_unconf');
  if(/already registered|already exists|user_already_exists/i.test(m))return t('au_exists');
  if(!navigator.onLine||/Failed to fetch|NetworkError/i.test(m))return t('au_offline');
  return t('sy_err',{m})};
const okMail=v=>/^\S+@\S+\.\S+$/.test(v);
function startSession(j,user,isNew){setSess(j,user);
  const prev=lsGet('ins-prev-uid');try{localStorage.removeItem('ins-prev-uid')}catch(e){}
  if(prev&&prev!==sess.uid){/* autre compte : ne pas envoyer les données de l'ancien compte dans le nouveau */
    const keep={lang:S.lang,theme:S.theme};E=[];S=Object.assign(clone(DEF),keep,{skipName:true});lsSet('ins-fr-reglages',S);lsSet('ins-fr-journal',E);renderStatic();applyTheme();isNew=false}
  const oldDel=prev&&prev===sess.uid?outbox.filter(o=>o.deleted):[];/* garder les suppressions pas encore envoyées */
  outbox=E.map(x=>({id:x.id,data:x,deleted:false})).concat(oldDel);lsSet('ins-outbox',outbox);lastPull='';lsSet('ins-lastpull','');preferRemote=!isNew;
  const pn=lsGet('ins-pending-name');if(pn&&!S.name){S.name=pn;saveSettings()}try{localStorage.removeItem('ins-pending-name')}catch(e){}
  S.skipName=true;auHide();renderHome();if(splashTitle)splashTitle();
  toast(S.name?t('au_hello',{n:S.name}):t('au_ok'));syStatus();syncNow()}
$('autabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)auShow(b.dataset.m)});
$('go-forgot').addEventListener('click',()=>{$('fo-e').value=$('li-e').value;auShow('forgot')});
$('f-forgot').querySelector('[data-back]').addEventListener('click',()=>auShow('login'));
$('aulang').addEventListener('click',e=>{const b=e.target.closest('button');if(b)changeLang(b.dataset.l)});
$('f-login').addEventListener('submit',async e=>{e.preventDefault();const em=$('li-e').value.trim(),pw=$('li-p').value;
  if(!okMail(em)||!pw){auMsg(t('sy_need'),true);return}
  try{const j=await req('/auth/v1/token?grant_type=password',{method:'POST',body:{email:em,password:pw}},false);$('li-p').value='';startSession(j,null,false)}
  catch(err){auMsg(errText(err),true)}});
$('f-signup').addEventListener('submit',async e=>{e.preventDefault();const nm=$('su-n').value.trim().slice(0,30),em=$('su-e').value.trim(),pw=$('su-p').value;
  if(!okMail(em)||pw.length<8){auMsg(t('sy_need'),true);return}
  if(pw!==$('su-p2').value){auMsg(t('au_mismatch'),true);return}
  if(!$('su-ok').checked){auMsg(t('pv_need'),true);return}
  try{const j=await req('/auth/v1/signup?redirect_to='+encodeURIComponent(APPURL),{method:'POST',body:{email:em,password:pw,data:{name:nm,consent:new Date().toISOString(),consent_v:PV_DATE}}},false);
    $('su-p').value='';$('su-p2').value='';$('su-ok').checked=false;
    if(nm)lsSet('ins-pending-name',nm);
    if(j&&j.access_token){if(nm){S.name=nm;saveSettings()}startSession(j,null,true)}
    else if(j&&j.identities&&j.identities.length===0){auMsg(t('au_exists'),true)}
    else{$('li-e').value=em;auShow('login',true);auMsg(t('au_confirm'))}}
  catch(err){auMsg(errText(err),true)}});
$('f-forgot').addEventListener('submit',async e=>{e.preventDefault();const em=$('fo-e').value.trim();if(!okMail(em)){auMsg(t('sy_need'),true);return}
  try{await req('/auth/v1/recover?redirect_to='+encodeURIComponent(APPURL),{method:'POST',body:{email:em}},false);$('li-e').value=em;auShow('login',true);auMsg(t('au_sent'))}
  catch(err){auMsg(errText(err),true)}});
$('f-reset').addEventListener('submit',async e=>{e.preventDefault();const pw=$('re-p').value;
  if(pw.length<8){auMsg(t('sy_need'),true);return}if(pw!==$('re-p2').value){auMsg(t('au_mismatch'),true);return}
  try{await req('/auth/v1/user',{method:'PUT',body:{password:pw}});$('re-p').value='';$('re-p2').value='';auHide();toast(t('au_saved'))}
  catch(err){auMsg(errText(err),true)}});
$('re-cancel').addEventListener('click',()=>auHide());
function localLogout(){sess=null;outbox=[];lastPull='';lastOk=0;
  ['ins-sess','ins-outbox','ins-lastpull','ins-lastok','ins-fr-journal','ins-prev-uid'].forEach(k=>{try{localStorage.removeItem(k)}catch(e){}});
  const keep={lang:S.lang,theme:S.theme};E=[];S=Object.assign(clone(DEF),keep,{skipName:true});lsSet('ins-fr-reglages',S);
  renderStatic();applyTheme();syStatus();auShow('login',true)}
$('syout_b').addEventListener('click',async()=>{
  if(outbox.length&&navigator.onLine){for(let i=0;i<40&&syncing;i++)await new Promise(r=>setTimeout(r,250));await syncNow()}
  if(outbox.length&&!confirm(t('logout_pend',{n:outbox.length})))return;
  if(sess)req('/auth/v1/logout',{method:'POST'}).catch(()=>{});localLogout()});
$('synow_b').addEventListener('click',()=>syncNow());
$('su-pv').addEventListener('click',privacyOpen);$('sypv_b').addEventListener('click',privacyOpen);
$('sydel_b').addEventListener('click',async()=>{if(!sess)return;if(!navigator.onLine){toast(t('del_off'));return}
  if(!confirm(t('del_q')))return;
  try{await req('/rest/v1/rpc/delete_my_account',{method:'POST',body:{}});localLogout();auMsg(t('del_done'))}
  catch(err){toast(t('sy_err',{m:String(err.message||err)}))}});
$('sypwd_b').addEventListener('click',()=>{$('re-cancel').hidden=false;auShow('reset')});

/* ----- retour depuis un e-mail (confirmation ou mot de passe oublié) ----- */
async function handleAuthHash(){
  const h=location.hash.slice(1);if(!/access_token=|error=/.test(h))return false;
  const q=new URLSearchParams(h);history.replaceState(null,'',location.pathname+'#accueil');route();
  if(q.get('error')){auShow('forgot',true);auMsg(t('au_expired'),true);return true}
  const j={access_token:q.get('access_token'),refresh_token:q.get('refresh_token'),expires_in:q.get('expires_in')};
  try{sess={access_token:j.access_token,refresh_token:j.refresh_token,exp:Date.now()+(+j.expires_in||3600)*1000};
    const u=await req('/auth/v1/user');
    if(q.get('type')==='recovery'){setSess(j,u);$('re-cancel').hidden=true;auShow('reset');syncNow()}
    else{const pn=lsGet('ins-pending-name')||(u.user_metadata&&u.user_metadata.name);if(pn)lsSet('ins-pending-name',pn);startSession(j,u,false)}}
  catch(err){sess=null;auShow('login',true);auMsg(errText(err),true)}
  return true}

if(SY){S.skipName=true;
  addEventListener('online',()=>syncNow());addEventListener('offline',syStatus);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncNow()});
  setInterval(()=>{if(document.visibilityState==='visible')syncNow()},60000);
  handleAuthHash().then(done=>{if(!done){if(sess)syncNow();else auShow('login')}});
  addEventListener('hashchange',()=>{if(/access_token=|error=/.test(location.hash))handleAuthHash()});
}
syStatus();
}
