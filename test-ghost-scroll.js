const { chromium } = require('/home/hatch/workspace/tools/screenshot/node_modules/playwright-core');
const fs=require('fs'),os=require('os'),http=require('http'),path=require('path');
function findChrome(){const b=path.join(os.homedir(),'.cache/ms-playwright');for(const d of fs.readdirSync(b)){if(!d.startsWith('chromium'))continue;for(const s of ['chrome-linux64/chrome','chrome-linux/chrome','chrome-headless-shell-linux64/chrome-headless-shell']){const p=path.join(b,d,s);if(fs.existsSync(p))return p}}}
const html=fs.readFileSync('/home/hatch/workspace/flat-rota-site/rota/index.html');
const server=http.createServer((q,r)=>{if(q.url.includes('sw.js')){r.end('');return}r.writeHead(200,{'Content-Type':'text/html'});r.end(html)});
const row=v=>({c:v.map(x=>x===null?null:{v:x})});
const names=['Yash','Vishal','Nayanika','Abhishek'];
const msgs=[];for(let i=0;i<60;i++)msgs.push([names[i%4],{id:'g'+i,type:'text',text:'Message number '+i+' flat chat scroll check',at:Date.now()- (60-i)*60000}]);
msgs.push(['Yash',{id:'t1',type:'text',text:'test',at:Date.now()}]);
msgs.push(['Yash',{id:'t2',type:'text',text:' TEST instant check ZXQ123',at:Date.now()}]);
const chatRows={table:{rows:msgs.map(([n,p],i)=>row(['2026-12-25 09:'+String(i%60).padStart(2,'0'),n,JSON.stringify(p)]))}};
const tracker={table:{rows:[row(['21 Dec','Vishal','Done','A','B','C','D','E','','27 Dec','Yash','Pending','Date(2026,11,21)',''])]}};
const empty={table:{rows:[]}};
let pass=0,fail=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,x||'');c?pass++:fail++};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;
const browser=await chromium.launch({executablePath:findChrome(),args:['--no-sandbox']});
for(const [plat,ua] of [['ios','Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1'],['android','Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0 Mobile Safari/537.36']])
for(const theme of ['light','dark']){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Kolkata',userAgent:ua,colorScheme:theme});
 const page=await ctx.newPage();let errs=0;page.on('pageerror',e=>{errs++;console.log('ERR',String(e).slice(0,140))});
 await page.route('**docs.google.com/**',rt=>{const u=decodeURIComponent(rt.request().url());let d=empty;
  if(rt.request().method()==='POST'){rt.fulfill({status:200,body:'ok'});return}
  if(u.includes('sheet=Tracker'))d=tracker;else if(u.includes('sheet=Chat'))d=chatRows;
  else if(u.includes('Flat Rota'))d={table:{rows:[row(['Yash','','y@e.com']),row(['Nayanika','','n@e.com']),row(['Vishal','','v@e.com']),row(['Abhishek','','a@e.com'])]}};
  rt.fulfill({contentType:'text/javascript',body:(()=>{const m=u.match(/responseHandler:([A-Za-z0-9_]+)/);return (m?m[1]:'google.visualization.Query.setResponse')+'('+JSON.stringify(d)+');'})()})});
 await page.route('**fonts.googleapis.com/**',r=>r.abort());await page.route('**firestore.googleapis.com/**',r=>r.abort());await page.route('**gstatic.com/**',r=>r.abort());
 await page.addInitScript(t=>{localStorage.setItem('flatRotaName','Yash');localStorage.setItem('tourSeen_Yash','2');localStorage.setItem('prefs_Yash',JSON.stringify({theme:t}));localStorage.setItem('chatBotWelcomed_Yash','1');localStorage.setItem('pushPromptDismissed_Yash','1')},theme);
 await page.goto('http://127.0.0.1:'+port+'/');await page.waitForTimeout(1600);
 if(await page.locator('#tourOv:not([hidden])').count()){await page.locator('#tourSkip').click().catch(()=>{});await page.waitForTimeout(200)}
 await page.locator('[data-bn="chat"]').click();await page.waitForTimeout(800);
 let st=await page.evaluate(()=>{const nav=document.getElementById('bottomNav');const r=nav.getBoundingClientRect();
  return {navVisible:getComputedStyle(nav).display!=='none'&&r.bottom<=innerHeight+2&&r.top<innerHeight,navTop:r.top,
   testVisible:/\btest\b|ZXQ/.test(document.getElementById('profileBody').textContent),
   version:document.querySelector('meta[name="app-version"]').content}});
 ok(`${plat} ${theme} list nav+no-test`,st.navVisible&&!st.testVisible&&/ghost-root-1/.test(st.version),JSON.stringify(st));
 await page.locator('[data-nina-open="group"]').click();await page.waitForTimeout(700);
 // scroll simulation up/down repeatedly, trigger poll renders mid-scroll
 const scrollRes=await page.evaluate(async()=>{
   const pv=document.getElementById('profileView');const before=document.querySelectorAll('.chat-row').length;
   let maxComp=0;
   for(let i=0;i<24;i++){pv.scrollTop=(i%2?0:pv.scrollHeight);pv.dispatchEvent(new Event('scroll'));
     if(window.renderChat)renderChat(false);
     maxComp=Math.max(maxComp,document.querySelectorAll('.chat-composer').length);
     await new Promise(r=>setTimeout(r,60));}
   pv.scrollTop=pv.scrollHeight/2;await new Promise(r=>setTimeout(r,400));
   const nav=document.getElementById('bottomNav'),nr=nav.getBoundingClientRect();
   const head=document.querySelector('.nina-conv-head'),hr=head.getBoundingClientRect();
   const comp=document.querySelector('.chat-composer'),cr=comp.getBoundingClientRect();
   return {rows:before,rowsAfter:document.querySelectorAll('.chat-row').length,maxComp,
     composers:document.querySelectorAll('.chat-composer').length,
     heads:document.querySelectorAll('.nina-conv-head').length,
     heroSubs:document.querySelectorAll('#chatHeroSub').length,
     navVisible:getComputedStyle(nav).display!=='none'&&nr.top<innerHeight,
     backText:document.getElementById('ninaBack').textContent.trim(),
     headTop:hr.top,compBottom:cr.bottom,navTop:nr.top,
     compAboveNav:cr.bottom<=nr.top+2,
     contain:getComputedStyle(pv).contain,
     anim:getComputedStyle(document.querySelector('.chat-row')).animationName,
     testVisible:/ZXQ|instant check/.test(document.getElementById('profileBody').textContent),
     overflow:document.documentElement.scrollWidth-innerWidth};
 });
 ok(`${plat} ${theme} scroll single-dom`,scrollRes.rows===60&&scrollRes.rowsAfter===60&&scrollRes.maxComp===1&&scrollRes.composers===1&&scrollRes.heads===1&&scrollRes.heroSubs===1&&scrollRes.navVisible&&/Chats/.test(scrollRes.backText)&&scrollRes.compAboveNav&&scrollRes.contain==='none'&&!scrollRes.testVisible&&scrollRes.overflow<=0&&errs===0,JSON.stringify(scrollRes));
 await page.screenshot({path:`/tmp/ghost-${plat}-${theme}.png`});
 await ctx.close();
}
console.log(`TOTAL ${pass}/${pass+fail}`);await browser.close();server.close();process.exit(fail?1:0)})();
