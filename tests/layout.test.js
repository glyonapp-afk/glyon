const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const now=Date.now(),iso=m=>new Date(now-m*6e4).toISOString();
const seed=[{id:'a',t:iso(70),ty:'b',m:'dej',gly:150,glu:60,calc:6,inj:6,note:'Pasta 200 g'},{id:'g0',t:iso(20),ty:'g',gly:165,note:''},{id:'l1',t:iso(600),ty:'l',inj:18,note:''}];
for(let d=1;d<=4;d++){seed.push({id:'p'+d,t:iso(d*1440+60),ty:'b',m:'dej',gly:130,glu:70,calc:7,inj:7,note:''},{id:'q'+d,t:iso(d*1440-60),ty:'g',gly:220,note:''})}
for(const [w,h,tag] of [[1366,860,'pc'],[390,844,'gsm']]){
const p=await b.newPage({viewport:{width:w,height:h},locale:'it-IT'});p.on('pageerror',e=>errs.push(tag+': '+e.message));
await p.goto('file://'+process.cwd()+'/dist/claude-artifact.html');
await p.evaluate(s=>{localStorage.setItem('ins-fr-journal',JSON.stringify(s));localStorage.setItem('ins-fr-reglages',JSON.stringify({v:2,name:'Test',lang:'it'}))},seed);await p.reload();
await p.waitForTimeout(700);await p.screenshot({path:`r-splash-${tag}.png`});
await p.waitForSelector('#splash',{state:'hidden',timeout:6000});await p.waitForTimeout(300);
await p.screenshot({path:`r-home-${tag}.png`});
await p.click('nav.tabs a.plus');await p.fill('#gly','200');await p.dispatchEvent('#gly','input');
await p.click('#chips button >> nth=1');const r=p.locator('#frs .fr').first().locator('input');await r.nth(1).fill('100');await r.nth(1).dispatchEvent('input');
await p.waitForTimeout(800);
if(tag==='gsm')await p.evaluate(()=>document.querySelector('#res').scrollIntoView());
await p.screenshot({path:`r-dose-${tag}.png`});
await p.goto('file://'+process.cwd()+'/out-artifact.html#analyse');await p.waitForSelector('#splash',{state:'hidden',timeout:6000});await p.waitForTimeout(400);await p.screenshot({path:`r-ana-${tag}.png`});
await p.goto('file://'+process.cwd()+'/out-artifact.html#reglages');await p.waitForSelector('#splash',{state:'hidden',timeout:6000});await p.waitForTimeout(400);await p.screenshot({path:`r-set-${tag}.png`});
await p.close()}
console.log(errs);await b.close()})()
