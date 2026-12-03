#!/usr/bin/env python3
# Build Glyon: assembles src/ into dist/web (PWA, deployable) and dist/claude-artifact.html
import os,shutil
ROOT=os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)
src=open('src/app.html',encoding='utf-8').read()
shutil.rmtree('dist',ignore_errors=True);os.makedirs('dist/web')
art=src.replace('<!--HEADEXTRA-->','').replace('<!--BACKUP-->','').replace('//BACKUPJS','').replace('<!--SYNCCARD-->','').replace('//SYNCJS','').replace('<!--AUTH-->','')
open('dist/claude-artifact.html','w',encoding='utf-8',newline='\n').write(art)
head='''<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="favicon-32.png">\n<link rel="icon" type="image/png" sizes="192x192" href="icon-192.png">
<meta name="apple-mobile-web-app-title" content="Glyon">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="mobile-web-app-capable" content="yes">
<script src="config.js"></script>'''
card='''<div class="card"><h2 data-t="bk_t"></h2>
  <p class="mut" style="margin:0 0 10px;font-size:14px" data-t="bk_h"></p>
  <div class="row2"><button class="pri" type="button" id="bk" data-t="bk_b"></button><label class="ghost" for="rsf" tabindex="0" style="display:flex;align-items:center;justify-content:center;border-radius:12px;font-weight:800;min-height:44px;cursor:pointer" data-t="rs_b"></label></div>
  <input type="file" id="rsf" accept=".json,application/json" hidden>
 </div>'''
js='''$('bk').addEventListener('click',async()=>{
  const data=JSON.stringify({app:'carnet-insuline',v:1,date:new Date().toISOString(),reglages:S,journal:E});
  const name='carnet-insuline-'+new Date().toISOString().slice(0,10)+'.json';
  try{const f=new File([data],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f]});return}}catch(e){if(e&&e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);toast(t('bk_done'))});
$('rsf').addEventListener('change',async()=>{const f=$('rsf').files[0];$('rsf').value='';if(!f)return;
  try{const d=JSON.parse(await f.text());if(d.app!=='carnet-insuline'||!Array.isArray(d.journal))throw 0;
    const old={S:clone(S),E:E.slice()};const ids=new Set(E.map(x=>x.id));
    for(const x of d.journal)if(x&&x.id&&x.t&&!ids.has(x.id)){E.push(x);if(syncHook)syncHook('put',x)}E.sort((a,b)=>a.t<b.t?1:-1);
    S=mergeS(d.reglages);saveLocal();setLang();applyLang();renderStatic();applyTheme();
    toast(t('restored',{n:d.journal.length}),()=>{S=old.S;E=old.E;saveLocal();setLang();applyLang();renderStatic();applyTheme()})}
  catch(e){toast(t('bk_bad'))}});
if('serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});'''
sycard='''<div class="card" id="sycard"><h2 data-t="sy_t"></h2>
  <p class="mut" id="syoff" data-t="sy_off" hidden></p>
  <div id="syin" hidden><p style="margin:0;font-weight:800;overflow-wrap:anywhere" id="syas"></p><p class="mut" style="margin:2px 0 6px;font-size:14px" id="syst"></p>
  <p class="mut" style="margin:0 0 10px;font-size:14px" data-t="sy_h"></p>
  <div class="row2"><button class="pri" type="button" id="synow_b" data-t="sync_now"></button><button class="ghost" type="button" id="sypwd_b" data-t="chg_pwd"></button></div>
  <button class="ghost" type="button" id="syout_b" style="width:100%;margin-top:10px" data-t="logout"></button>
  <small class="mut" data-t="logout_h"></small>
  <div class="row2" style="margin-top:12px"><button class="ghost" type="button" id="sypv_b" data-t="pv_t"></button><button class="ghost" type="button" id="sydel_b" style="color:var(--red)" data-t="del_b"></button></div></div>
 </div>'''
syjs=open('src/sync.js',encoding='utf-8').read()
authhtml=open('src/auth.html',encoding='utf-8').read()
pwa=src.replace('<!--AUTH-->',authhtml).replace('<!--SYNCCARD-->',sycard).replace('//SYNCJS',syjs).replace('<!--HEADEXTRA-->',head).replace('<!--BACKUP-->',card).replace('//BACKUPJS',js)
open('dist/web/index.html','w',encoding='utf-8',newline='\n').write(pwa)
for f in os.listdir('public'):shutil.copy(os.path.join('public',f),'dist/web/'+f)
print('ok: dist/web/ (PWA) + dist/claude-artifact.html')
