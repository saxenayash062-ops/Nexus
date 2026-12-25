const { chromium } = require('/home/hatch/workspace/tools/screenshot/node_modules/playwright-core');
const fs=require('fs'),os=require('os'),http=require('http');
function findChrome(){const b=path.join(os.homedir(),'.cache/ms-playwright');for(const d of fs.readdirSync(b)){if(!d.startsWith('chromium'))continue;for(const s of ['chrome-linux64/chrome','chrome-linux/chrome','chrome-headless-shell-linux64/chrome-headless-shell']){const p=path.join(b,d,s);if(fs.existsSync(p))return p}}}
const path=require('path');
const html=fs.readFileSync('/home/hatch/workspace/flat-rota-site/rota/index.html');
const server=http.createServer((q,r)=>{if(q.url.includes('sw.js')){r.writeHead(200,{'Content-Type':'text/javascript'});r.end(fs.readFileSync('/home/hatch/workspace/flat-rota-site/rota/sw.js'));return}r.writeHead(200,{'Content-Type':'text/html'});r.end(html)});
const row=v=>({c:v.map(x=>x===null?null:{v:x})});
const msgs=[
 ['Yash',{id:'g1',type:'text',text:'Bhai bathroom duty aaj meri hai'}],
 ['Vishal',{id:'g2',type:'text',text:'Perfect bhai, groceries list bhej raha hu @Yash',mentions:['Yash']}],
 ['Yash',{id:'b1',type:'text',text:'@flatrota aaj ka menu batao',mentions:['flatrota']}],
 ['FlatRota Bot',{id:'b2',type:'bot',text:'Aaj ka khana hai: Egg curry aur roti'}],
 ['Vishal',{id:'b3',type:'text',text:'@flatrota meri duty kab hai',mentions:['flatrota']}],
 ['FlatRota Bot',{id:'b4',type:'bot',text:'Reminder time ho gaya sir @Vishal, groceries order karo',mentions:['Vishal']}],
 ['Nayanika',{id:'g3',type:'text',text:'Menu mein paneer paratha rakhte hain'}],
];
const chatRows={table:{rows:msgs.map(([n,p],i)=>row(['2026-12-25 09:0'+i,n,JSON.stringify(p)]))}};
const tracker={table:{rows:[row(['21 Dec','Vishal','Done','Mushroom and Paratha','Egg Curry and Roti','Soya Chilli and Paratha','Dal Chawal','Veg Biryani','','27 Dec','Yash','Pending','Date(2026,11,21)',''])]}};
const empty={table:{rows:[]}};
const UAs={ios:'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
android:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36'};
let pass=0,fail=0;const ok=(n,c,x)=>{console.log((c?'PASS ':'FAIL ')+n,x||'');c?pass++:fail++};
(async()=>{await new Promise(r=>server.listen(0,r));const port=server.address().port;
const browser=await chromium.launch({executablePath:findChrome(),args:['--no-sandbox']});
fs.mkdirSync('/tmp/sepshots',{recursive:true});
for(const [plat,ua] of Object.entries(UAs))for(const theme of ['light','dark']){
 const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Asia/Kolkata',userAgent:ua,colorScheme:theme});
 const page=await ctx.newPage();let errs=0;page.on('pageerror',e=>{errs++;console.log('PAGEERROR',String(e).slice(0,160))});
 await page.route('**docs.google.com/**',rt=>{const u=decodeURIComponent(rt.request().url());let d=empty;
  if(rt.request().method()==='POST'){rt.fulfill({status:200,body:'ok'});return}
  if(u.includes('sheet=Tracker'))d=tracker;else if(u.includes('sheet=Chat'))d=chatRows;
  else if(u.includes('Flat Rota'))d={table:{rows:[row(['Yash','','y@e.com']),row(['Nayanika','','n@e.com']),row(['Vishal','','v@e.com']),row(['Abhishek','','a@e.com'])]}};
  rt.fulfill({contentType:'text/javascript',body:(()=>{const m=u.match(/responseHandler:([A-Za-z0-9_]+)/);return (m?m[1]:'google.visualization.Query.setResponse')+'('+JSON.stringify(d)+');'})()})});
 await page.route('**fonts.googleapis.com/**',rt=>rt.abort());
 await page.route('**firestore.googleapis.com/**',rt=>rt.abort());
 await page.route('**gstatic.com/**',rt=>rt.abort());
 await page.addInitScript(t=>{localStorage.setItem('flatRotaName','Yash');localStorage.setItem('tourSeen_Yash','2');
  localStorage.setItem('prefs_Yash',JSON.stringify({theme:t}));localStorage.setItem('chatBotWelcomed_Yash','1');
  localStorage.setItem('pushPromptDismissed_Yash','1')},theme);
 await page.goto('http://127.0.0.1:'+port+'/');await page.waitForTimeout(1800);
 if(await page.locator('#tourOv:not([hidden])').count()){await page.locator('#tourSkip').click().catch(()=>{});await page.waitForTimeout(250)}
 await page.locator('[data-bn="chat"]').click();await page.waitForTimeout(900);
 const list=await page.evaluate(()=>{const cards=[...document.querySelectorAll('.nina-card')].map(c=>c.textContent);
  return {cards,version:document.querySelector('meta[name="app-version"]').content,
   overflow:document.documentElement.scrollWidth-innerWidth}});
 ok(`${plat} ${theme} list previews separate`,list.cards.length===2&&/paneer paratha/.test(list.cards[0])&&/Egg curry/.test(list.cards[1])&&/neu-depth-1/.test(list.version)&&list.overflow<=0,JSON.stringify(list));
 await page.screenshot({path:`/tmp/sepshots/${plat}-${theme}-list.png`});
 // group: no bot, no @flatrota question, no chips, members present
 await page.locator('[data-nina-open="group"]').click();await page.waitForTimeout(700);
 const g=await page.evaluate(()=>{const t=document.getElementById('profileBody').textContent;
  return {botRows:document.querySelectorAll('.chat-row.bot').length,rows:document.querySelectorAll('.chat-row').length,
   hasMenuQ:/aaj ka menu batao/.test(t),hasBotAns:/Egg curry aur roti/.test(t),
   chips:!!document.getElementById('chatChips'),members:document.querySelectorAll('.chat-member').length,
   memberNames:[...document.querySelectorAll('.chat-member .mname')].map(e=>e.textContent),
   placeholder:document.getElementById('chatInput').placeholder,
   sticker:!!document.getElementById('chatStickerBtn'),
   overflow:document.documentElement.scrollWidth-innerWidth}});
 ok(`${plat} ${theme} group flatmates only`,g.botRows===0&&g.rows===3&&!g.hasMenuQ&&!g.hasBotAns&&!g.chips&&g.members===4&&!g.memberNames.includes('Bot')&&/Message everyone/.test(g.placeholder)&&g.sticker&&g.overflow<=0,JSON.stringify(g));
 await page.screenshot({path:`/tmp/sepshots/${plat}-${theme}-group.png`});
 // @flatrota in group redirects to bot chat + bot answers there
 await page.locator('#chatInput').fill('@flatrota bathroom duty kiski hai');
 await page.locator('#chatFab').click();await page.waitForTimeout(2200);
 const redir=await page.evaluate(()=>{const t=document.getElementById('profileBody').textContent;
  return {head:document.querySelector('.nina-conv-name')?.textContent,hasQ:/bathroom duty kiski hai/.test(t),
   botRows:document.querySelectorAll('.chat-row.bot').length}});
 ok(`${plat} ${theme} group @flatrota redirects bot`,redir.head==='FlatRota Bot'&&redir.hasQ&&redir.botRows>=1,JSON.stringify(redir));
 // back, open bot: private (no Vishal question/reminder), chips, no sticker
 await page.locator('#ninaBack').click();await page.waitForTimeout(500);
 await page.locator('[data-nina-open="bot"]').click();await page.waitForTimeout(700);
 const b=await page.evaluate(()=>{const t=document.getElementById('profileBody').textContent;
  return {head:document.querySelector('.nina-conv-name')?.textContent,
   hasOwnQ:/aaj ka menu batao/.test(t),hasBotAns:/Egg curry/.test(t),
   hasVishalQ:/meri duty kab hai/.test(t),hasVishalRem:/groceries order karo/.test(t),
   hasGroup:/paneer paratha rakhte/.test(t),
   chips:!!document.getElementById('chatChips'),members:document.querySelectorAll('.chat-member').length,
   placeholder:document.getElementById('chatInput').placeholder,
   sticker:!!document.getElementById('chatStickerBtn'),attach:!!document.getElementById('chatAttachBtn'),
   overflow:document.documentElement.scrollWidth-innerWidth}});
 ok(`${plat} ${theme} bot private one-on-one`,b.head==='FlatRota Bot'&&b.hasOwnQ&&b.hasBotAns&&!b.hasVishalQ&&!b.hasVishalRem&&!b.hasGroup&&b.chips&&b.members===0&&/Ask FlatRota Bot/.test(b.placeholder)&&!b.sticker&&!b.attach&&b.overflow<=0,JSON.stringify(b));
 await page.screenshot({path:`/tmp/sepshots/${plat}-${theme}-bot.png`});
 // plain text in bot chat (no @) gets answer
 await page.locator('#chatInput').fill('aaj ka menu kya hai');
 await page.locator('#chatFab').click();await page.waitForTimeout(2200);
 const plain=await page.evaluate(()=>{const rows=[...document.querySelectorAll('.chat-row.bot .chat-text')].map(e=>e.textContent);
  return {botTexts:rows.slice(-2)}});
 ok(`${plat} ${theme} bot plain text answers`,plain.botTexts.length>=1,JSON.stringify(plain));
 ok(`${plat} ${theme} zero pageerrors`,errs===0,'errs='+errs);
 await ctx.close();
}
console.log(pass+' pass '+fail+' fail');
await browser.close();server.close();process.exit(fail?1:0);
})();
