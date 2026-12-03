const fs=require('fs');const {chromium}=require('playwright');
const r=f=>fs.readFileSync(f,'utf8');
const html=`<!DOCTYPE html><html><head><style>
@font-face{font-family:N;src:url(node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2) format('woff2');font-weight:900}
@font-face{font-family:N;src:url(node_modules/@fontsource/nunito/files/nunito-latin-700-normal.woff2) format('woff2');font-weight:700}
body{margin:0;width:1600px;height:1000px;background:#f6f1e6;font-family:N,sans-serif;color:#1d2b22;display:grid;grid-template-columns:560px 1fr;}
.l{background:#2e5a43;display:grid;place-items:center;position:relative}
.l .ic{width:300px;height:300px;filter:drop-shadow(0 30px 40px rgba(0,0,0,.35))}
.l .ic svg{width:100%;height:100%}
.l p{position:absolute;bottom:56px;color:#dfe9cf;font-weight:700;font-size:22px;letter-spacing:.02em;margin:0}
.r{padding:70px 70px;display:grid;gap:34px;align-content:start}
.lk{height:120px}.lk svg{height:100%;width:auto}
.dk{background:#16291e;border-radius:28px;padding:34px 40px;display:flex;align-items:center;gap:40px}
.dk .lk{height:96px}
.lt{background:#fffdf8;border-radius:28px;padding:34px 40px;display:flex;align-items:center;justify-content:space-between}
.sw{display:flex;gap:18px}.sw div{width:170px}.sw i{display:block;height:90px;border-radius:18px;box-shadow:inset 0 0 0 1px rgba(0,0,0,.08)}
.sw b{display:block;margin-top:10px;font-size:19px}.sw span{font-weight:700;color:#66705f;font-size:16px}
.ics{display:flex;gap:26px;align-items:flex-end}.ics div{display:grid;justify-items:center;gap:8px;font-weight:700;color:#66705f;font-size:15px}
h3{margin:0 0 -18px;font-size:16px;color:#66705f;font-weight:700;letter-spacing:.04em}
</style></head><body>
<div class="l"><div class="ic">${r('glyon-icon.svg')}</div><p>Glyon · carnet d’insuline</p></div>
<div class="r">
<h3>Logo</h3>
<div class="lt"><div class="lk">${r('glyon-logo-light.svg')}</div><div class="ics"><div><div style="width:96px;height:96px">${r('glyon-icon.svg').replace(/id="g/g,'id="h').replace(/#g/g,'#h')}</div>App</div><div><div style="width:48px;height:48px">${r('glyon-icon.svg').replace(/id="g/g,'id="k').replace(/#g/g,'#k')}</div>48 px</div><div><div style="width:24px;height:24px">${r('glyon-icon.svg').replace(/id="g/g,'id="q').replace(/#g/g,'#q')}</div>24 px</div></div></div>
<div class="dk"><div class="lk">${r('glyon-logo-dark.svg')}</div></div>
<h3>Couleurs</h3>
<div class="sw"><div><i style="background:#2e5a43"></i><b>Forêt</b><span>#2E5A43</span></div><div><i style="background:#a8d14a"></i><b>Tilleul</b><span>#A8D14A</span></div><div><i style="background:#f6f1e6"></i><b>Crème</b><span>#F6F1E6</span></div><div><i style="background:#fffdf8"></i><b>Blanc</b><span>#FFFDF8</span></div><div><i style="background:#1d2b22"></i><b>Encre</b><span>#1D2B22</span></div></div>
</div></body></html>`;
fs.writeFileSync('sheet.html',html);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});await p.goto('file://'+process.cwd()+'/sheet.html');await p.waitForTimeout(400);await p.screenshot({path:'glyon-brand.png'});
for(const [f,sz,src] of [['icon-512.png',512,'glyon-icon-square.svg'],['icon-192.png',192,'glyon-icon-square.svg'],['apple-touch-icon.png',180,'glyon-icon-square.svg'],['favicon-32.png',32,'glyon-icon.svg'],['glyon-icon-1024.png',1024,'glyon-icon.svg']]){
 const q=await b.newPage({viewport:{width:sz,height:sz}});await q.setContent('<style>html,body{margin:0;background:transparent}svg{width:'+sz+'px;height:'+sz+'px;display:block}</style>'+r(src));await q.screenshot({path:f,omitBackground:true});await q.close()}
for(const [f,src,w] of [['glyon-logo-light.png','glyon-logo-light.svg',1200],['glyon-logo-dark.png','glyon-logo-dark.svg',1200]]){const q=await b.newPage({viewport:{width:w,height:400}});await q.setContent('<style>html,body{margin:0;background:transparent}svg{width:'+w+'px;height:auto;display:block}</style>'+r(src));const el=await q.$('svg');await el.screenshot({path:f,omitBackground:true});await q.close()}
await b.close()})()
