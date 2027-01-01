
(function(){
"use strict";
var PEOPLE=["Yash","Nayanika","Vishal","Abhishek"];
var GROC_CYCLE=["Yash","Nayanika","Vishal","Abhishek"];
var BATH_CYCLE=["Yash","Abhishek","Vishal"];
var DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
var SHORT=["Mon","Tue","Wed","Thu","Fri","Sat"];
var SHEET_ID="1j_v7xvirHNBPAeEcCOVTAy3wUkxhpjspdD4ofGn2sS4";
var FORM_URL="https://docs.google.com/forms/d/e/1FAIpQLSeYiPR69NaBSOmgW_NbDe9Ua_agQFNYLP0gue77Mlv8y6O-AA/formResponse";
var ENTRY={name:"entry.1736632367",action:"entry.1464999599",task:"entry.517100398",value:"entry.770893752"};
var MENU_FIRST_WEEK=["Pav Bhaji","Soya Sabji","Dahi Tadka and Sabzi","Paneer and Paratha","Egg Curry","Aloo Poori and Kheer"];
function cls(n){return "p-"+String(n==null?"":n).toLowerCase().replace(/[^a-z0-9-]/g,"")}
function safeUrl(u){u=String(u==null?"":u).trim();return /^(https?:|blob:|data:image\/|data:audio\/|data:video\/)/i.test(u)?u:""}
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
/* Production helpers (25 Dec 2026, reel checklist): debounce/throttle,
   input sanitising, client rate-limit, error log + latency monitor. */
function debounce(fn,ms){var t=null;return function(){var a=arguments,c=this;clearTimeout(t);t=setTimeout(function(){fn.apply(c,a)},ms||180)}}
function throttle(fn,ms){var last=0,t=null;return function(){var a=arguments,c=this,now=Date.now();if(now-last>=ms){last=now;fn.apply(c,a)}else{clearTimeout(t);t=setTimeout(function(){last=Date.now();fn.apply(c,a)},ms-(now-last))}}}
function cleanText(v,max){return String(v==null?"":v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,"").trim().slice(0,max||500)}
var _rateLog={};
function rateOk(key,max,windowMs){var now=Date.now();var arr=(_rateLog[key]||[]).filter(function(t){return now-t<windowMs});if(arr.length>=max){_rateLog[key]=arr;return false}arr.push(now);_rateLog[key]=arr;return true}
var diag={loadMs:null,errors:[]};
try{diag.errors=JSON.parse(localStorage.getItem("rotaDiagErrors")||"[]")}catch(e){diag.errors=[]}
function logError(msg){try{diag.errors.push({at:new Date().toISOString(),msg:String(msg).slice(0,200)});diag.errors=diag.errors.slice(-20);localStorage.setItem("rotaDiagErrors",JSON.stringify(diag.errors))}catch(e){}}
window.addEventListener("error",function(e){logError(e.message||"error")});
window.addEventListener("unhandledrejection",function(e){logError((e.reason&&e.reason.message)||e.reason||"rejection")});
function personHTML(name){name=String(name==null?"":name);return '<span class="person '+cls(name)+'"><i>'+esc(name.charAt(0))+'</i>'+esc(name)+'</span>'}
function kolkataNow(){var parts=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit",weekday:"short",hour:"2-digit",hour12:false}).formatToParts(new Date());var o={};parts.forEach(function(p){o[p.type]=p.value});var d=new Date(Date.UTC(+o.year,+o.month-1,+o.day));var m={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};return{date:d,dow:m[o.weekday],hour:(+o.hour)%24}}
function mondayOf(d,dow){var diff=(dow+6)%7;var x=new Date(d.getTime());x.setUTCDate(x.getUTCDate()-diff);return x}
function addDays(d,n){var x=new Date(d.getTime());x.setUTCDate(x.getUTCDate()+n);return x}
function fmt(d){return new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",day:"numeric",month:"short"}).format(d)}
function fmtDay(d){return new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",weekday:"short",day:"numeric"}).format(d)}
function monthShort(d){return new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"short"}).format(d)}
function weekRangeLbl(mon){var sun=addDays(mon,6);return mon.getUTCMonth()===sun.getUTCMonth()?mon.getUTCDate()+"\u2013"+sun.getUTCDate()+" "+monthShort(sun):fmt(mon)+"\u2013"+fmt(sun)}
function daysUntil(d){return Math.round((d.getTime()-now.date.getTime())/DAYMS)}
var DAYMS=86400000, ANCHOR_GROC_MON=new Date(Date.UTC(2026,11,7)), ANCHOR_BATH_MON=new Date(Date.UTC(2026,10,30));
function weeksBetween(a,b){return Math.round((b.getTime()-a.getTime())/(7*DAYMS))}
function mod(n,m){return((n%m)+m)%m}
function grocFor(mon){return GROC_CYCLE[mod(weeksBetween(ANCHOR_GROC_MON,mon),4)]}
function bathFor(mon){return BATH_CYCLE[mod(weeksBetween(ANCHOR_BATH_MON,mon),3)]}
var now=kolkataNow(), curMon=mondayOf(now.date,now.dow), todayIdx=(now.dow+6)%7;
function computedWeek(mon){var first=weeksBetween(ANCHOR_GROC_MON,mon)===0;return{monday:mon,groc:grocFor(mon),menu:first?MENU_FIRST_WEEK.slice():null,bath:bathFor(mon)}}
var weeks=[];for(var i=-1;i<10;i++)weeks.push(computedWeek(addDays(curMon,i*7)));
function currentWeekData(){return weeks[1]}

var liveByMonday={}, sheetEmails={}, liveLoaded=false, liveError=false, scoresData=null;
/* Pending-save shield: a save reaches the sheet only when the processor runs
   (every few minutes), but the page re-reads the sheet every 45 seconds.
   Without this, a just-saved menu/Done/email vanishes on the next refresh.
   Every save is kept on this phone for 30 minutes and shown over the sheet
   until the sheet itself shows the same value. */
var pendingStore={};try{pendingStore=JSON.parse(localStorage.getItem("rotaPending")||"{}")}catch(e){pendingStore={}}
function pendingSave(){try{localStorage.setItem("rotaPending",JSON.stringify(pendingStore))}catch(e){}}
function pendingSet(key,value){pendingStore[key]={v:value,at:Date.now()};pendingSave()}
function pendingGet(key){var p=pendingStore[key];if(!p)return null;if(Date.now()-p.at>30*60*1000){delete pendingStore[key];pendingSave();return null}return p.v}
function pendingClear(key){if(key in pendingStore){delete pendingStore[key];pendingSave()}}
function pendingMenu(mondayTime,sheetMenu){
  var key="menu:"+mondayTime,p=pendingGet(key);
  if(!p)return sheetMenu;
  var same=sheetMenu&&p.every(function(d,i){return String(d||"").trim()===String(sheetMenu[i]||"").trim()});
  if(same){pendingClear(key);return sheetMenu}
  return p;
}

var ratingsRows=[], ratingsLoaded=false, rateSending={}, memRates={}, rateThanks={};
var notesRows=[];var activityRows=[];
var _gvizSeq=0,lastUpdatedAt=null,_gvizPending=[];
function gvizLoad(sheetName,noHeaders){return new Promise(function(resolve){
  var done=false,cb="__gvizCb"+(++_gvizSeq)+"_"+Date.now();
  function finish(v){if(done)return;done=true;var ix=_gvizPending.indexOf(finish);if(ix!==-1)_gvizPending.splice(ix,1);try{delete window[cb]}catch(e){window[cb]=undefined}
    if(v){lastUpdatedAt=new Date();try{localStorage.setItem("rotaSheetCache:"+sheetName,JSON.stringify({at:Date.now(),v:v}))}catch(e){}}
    resolve(v)}
  window[cb]=function(r){finish(r)};_gvizPending.push(finish);
  window.google=window.google||{};window.google.visualization=window.google.visualization||{};window.google.visualization.Query=window.google.visualization.Query||{};
  window.google.visualization.Query.setResponse=function(r){var f=_gvizPending[0];if(f)f(r)};
  var s=document.createElement("script");
  s.src="https://docs.google.com/spreadsheets/d/"+SHEET_ID+"/gviz/tq?tqx=out:json;responseHandler:"+cb+"&sheet="+encodeURIComponent(sheetName)+(noHeaders?"&headers=0":"");
  s.onerror=function(){finish(null)};document.head.appendChild(s);
  setTimeout(function(){finish(null)},9000);
})}
function sheetCache(sheetName){try{var o=JSON.parse(localStorage.getItem("rotaSheetCache:"+sheetName)||"null");return o&&o.v?o.v:null}catch(e){return null}}
function paintUpdatedStamp(){var el=document.getElementById("updatedStamp");if(!el)return;
  if(!lastUpdatedAt){var pend0=Object.keys(pendingStore).length;
    el.innerHTML=!navigator.onLine?'<span class="sync-chip offline" role="status">'+(pend0?"Pending sync \u2014 offline":"Offline")+'</span>':"";return}
  var t=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"2-digit",minute:"2-digit",hour12:false}).format(lastUpdatedAt);
  var pend=Object.keys(pendingStore).length,off=!navigator.onLine;
  el.innerHTML="Updated "+t+(off?' <span class="sync-chip offline" role="status">'+(pend?"Pending sync \u2014 offline":"Offline")+'</span>':(pend?' <span class="sync-chip" role="status">Saving\u2026</span>':""));}
window.addEventListener("offline",paintUpdatedStamp);window.addEventListener("online",paintUpdatedStamp);
function cellVal(row,i){if(!row||!row.c||!row.c[i])return"";var c=row.c[i];return c.v==null?"":String(c.v)}
function parseGvizDate(v){
  var iso=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(v||""));
  if(iso)return new Date(Date.UTC(+iso[1],+iso[2]-1,+iso[3]));var m=/Date\((\d+),(\d+),(\d+)/.exec(String(v||""));if(m)return new Date(Date.UTC(+m[1],+m[2],+m[3]));var d=new Date(v);return isNaN(d.getTime())?null:new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()))}
function normStatus(s){s=String(s||"").trim().toLowerCase();if(s==="done")return"Done";if(s==="passed")return"Passed";if(s==="missed")return"Missed";return"Pending"}
function loadLive(){liveError=false;return gvizLoad("Tracker").then(function(resp){if(resp&&resp.table&&resp.table.rows){resp.table.rows.forEach(function(row,idx){var mon=parseGvizDate(cellVal(row,12));if(!mon&&idx<12)mon=addDays(ANCHOR_GROC_MON,idx*7);if(!mon)return;var menu=[];for(var d=0;d<6;d++){menu.push(normDish(cellVal(row,3+d)))}var gp=cellVal(row,1).trim(),bp=cellVal(row,10).trim();if(PEOPLE.indexOf(gp)===-1&&BATH_CYCLE.indexOf(bp)===-1)return;var sheetMenu=menu.some(function(x){return x})?menu:null;var pendBathDate=pendingGet("bathDate:"+mon.getTime());var sheetBathDate=parseGvizDate(cellVal(row,13));if(pendBathDate&&sheetBathDate&&isoDay(sheetBathDate)===pendBathDate)pendingClear("bathDate:"+mon.getTime());liveByMonday[mon.getTime()]={groc:PEOPLE.indexOf(gp)!==-1?gp:"",grocStatus:normStatus(cellVal(row,2)),menu:pendingMenu(mon.getTime(),sheetMenu),bath:BATH_CYCLE.indexOf(bp)!==-1?bp:"",bathStatus:normStatus(cellVal(row,11)),bathDate:pendBathDate?parseGvizDate(pendBathDate):sheetBathDate}})}else{liveError=true}return gvizLoad("🏠 Flat Rota")}).then(function(resp){if(resp&&resp.table&&resp.table.rows){resp.table.rows.forEach(function(row){var n=cellVal(row,0).trim(),e=cellVal(row,2).trim();if(PEOPLE.indexOf(n)!==-1){var pe=pendingGet("email:"+n);if(pe&&e===pe)pendingClear("email:"+n);if(pe)sheetEmails[n]=pe;else if(e.indexOf("@")!==-1)sheetEmails[n]=e}})}liveLoaded=true}).catch(function(){liveError=true;liveLoaded=true})}
function rawMergedWeek(wk){var live=liveByMonday[wk.monday.getTime()];if(!live)return{monday:wk.monday,groc:wk.groc,grocStatus:wk.grocStatus,menu:wk.menu,bath:wk.bath,bathStatus:wk.bathStatus,bathDate:wk.bathDate||null};return{monday:wk.monday,groc:live.groc||wk.groc,grocStatus:live.grocStatus,menu:live.menu||wk.menu,bath:live.bath||wk.bath,bathStatus:live.bathStatus,bathDate:live.bathDate||null}}
/* ===== Away makeup rule (Yash, 17 Dec 2026) =====
   If the scheduled person is away on the duty date and has not swapped,
   the duty goes to the next available person in the cycle. The away
   person keeps their place at the front of the queue, so when they are
   back their duty is put back the next week (makeup turn) and everyone
   else shifts one week later. Nobody loses a turn. If they are still
   away, the duty goes to the next person again, until they return.
   Only away dates entered in the app/Admin count; announcements do not.
   Past weeks and Done/Missed weeks are never changed. */
var _effCache={sig:null,map:{}};
function _effSig(){
  var parts=[curMon.getTime()];
  try{parts.push(JSON.stringify(typeof awayMap!=="undefined"?awayMap:{}))}catch(e){}
  weeks.forEach(function(w){var r=rawMergedWeek(w);parts.push(r.groc+"/"+(r.grocStatus||"")+"/"+r.bath+"/"+(r.bathStatus||"")+"/"+(r.bathDate?r.bathDate.getTime():""))});
  return parts.join("|");
}
function _queueFrom(cycle,person){
  var i=cycle.indexOf(person);if(i===-1)i=0;
  var q=[];for(var k=0;k<cycle.length;k++)q.push(cycle[mod(i+k,cycle.length)]);
  return q;
}
function _effDuty(cycle,personKey,statusKey,dateOf,taskWord,map,noteKey){
  var startIdx=-1;
  for(var i=0;i<weeks.length;i++){if(weeks[i].monday.getTime()===curMon.getTime()){startIdx=i;break}}
  if(startIdx===-1)return;
  var first=rawMergedWeek(weeks[startIdx]);
  var queue=_queueFrom(cycle,first[personKey]);
  var skipped={}; /* people waiting for their makeup turn */
  var shiftReason=null; /* first away person who caused the cascade */
  for(var wi=startIdx;wi<weeks.length;wi++){
    var wk=rawMergedWeek(weeks[wi]);
    var base=wk[personKey], status=wk[statusKey]||"Pending";
    var key=wk.monday.getTime();
    if(!map[key])map[key]={};
    if(cycle.indexOf(base)===-1){continue}
    if(status==="Done"||status==="Missed"){
      /* Finished weeks stay exactly as recorded; queue resyncs after them. */
      map[key][personKey]=base;map[key][noteKey]="";
      delete skipped[base];
      queue=_queueFrom(cycle,cycle[mod(cycle.indexOf(base)+1,cycle.length)]);
      continue;
    }
    if(status==="Passed"){
      /* Already passed on: next person in cycle takes it (existing rule). */
      var passedTo=cycle[mod(cycle.indexOf(base)+1,cycle.length)];
      map[key][personKey]=passedTo;map[key][noteKey]="";
      queue=_queueFrom(cycle,cycle[mod(cycle.indexOf(passedTo)+1,cycle.length)]);
      continue;
    }
    /* Pending: first person in the queue who is not away on the duty date. */
    var dutyDate=dateOf(wk);
    var assigned=null,awaySkipped=[];
    for(var qi=0;qi<queue.length;qi++){
      if(isAwayOn(queue[qi],dutyDate)){awaySkipped.push(queue[qi])}
      else{assigned=queue[qi];break}
    }
    var note="";
    if(assigned===null){
      /* Everyone is away: keep the scheduled person, never crash. */
      assigned=queue[0];
      note="Everyone is away that week, so "+dn(assigned)+"'s "+taskWord+" duty stays as it is.";
    }else if(awaySkipped.length){
      awaySkipped.forEach(function(p){skipped[p]=1});
      if(!shiftReason)shiftReason=awaySkipped[0];
      var names=awaySkipped.map(function(p){return dn(p)}).join(" and ");
      var _verb=taskWord==="groceries"?"order groceries":"clean the bathroom";
      note=names+(awaySkipped.length===1?" is":" are")+" away from the flat that week, so "+dn(assigned)+" will "+_verb+" on "+fmtDay(dutyDate)+" "+monthShort(dutyDate)+" instead."
      /* Only promise the makeup week if they are back by then. */
      var nextWk=weeks[wi+1]?rawMergedWeek(weeks[wi+1]):null;
      var backNext=nextWk&&awaySkipped.every(function(p){return !isAwayOn(p,dateOf(nextWk))});
      if(backNext)note+=" "+names+" will "+_verb+" on "+fmtDay(dateOf(nextWk))+" "+monthShort(dateOf(nextWk))+" when back, and everyone else's turn moves one week later.";
      else note+=" "+names+" will "+_verb+" on the first duty date after returning, and everyone else's turn moves later.";
    }else if(skipped[assigned]&&assigned!==base){
      note=dn(assigned)+" is back, so "+dn(assigned)+" will "+(taskWord==="groceries"?"order groceries":"clean the bathroom")+" on "+fmtDay(dutyDate)+" "+monthShort(dutyDate)+" (the makeup turn). Everyone else's turn moves one week later.";
    }else if(assigned!==base&&shiftReason){
      note="Turns moved later because "+dn(shiftReason)+" was away, so "+dn(assigned)+" will "+(taskWord==="groceries"?"order groceries":"clean the bathroom")+" on "+fmtDay(dutyDate)+" "+monthShort(dutyDate)+"."
    }
    if(skipped[assigned]&&!awaySkipped.length)delete skipped[assigned];
    map[key][personKey]=assigned;
    map[key][noteKey]=note;
    /* Assigned person goes to the back; away people stay at the front. */
    queue=queue.filter(function(p){return p!==assigned});
    queue.push(assigned);
  }
}
function effectiveMap(){
  var sig=_effSig();
  if(_effCache.sig===sig)return _effCache.map;
  var map={};
  _effDuty(BATH_CYCLE,"bath","bathStatus",function(wk){return wk.bathDate||addDays(wk.monday,6)},"bathroom",map,"bathNote");
  _effDuty(GROC_CYCLE,"groc","grocStatus",function(wk){return addDays(wk.monday,-1)},"groceries",map,"grocNote");
  _effCache={sig:sig,map:map};
  return map;
}
function mergedWeek(wk){
  var r=rawMergedWeek(wk);
  var eff=effectiveMap()[wk.monday.getTime()];
  var out={monday:r.monday,groc:r.groc,grocStatus:r.grocStatus,menu:r.menu,bath:r.bath,bathStatus:r.bathStatus,bathDate:r.bathDate,
    grocBase:r.groc,bathBase:r.bath,grocNote:"",bathNote:""};
  if(eff){
    if(eff.groc)out.groc=eff.groc;
    if(eff.bath)out.bath=eff.bath;
    out.grocNote=eff.grocNote||"";
    out.bathNote=eff.bathNote||"";
  }
  return out;
}
/* Reliability scores — sheet tab "Scores": Person | score | streak. Quiet no-op if it can't load. */
function loadScores(){return gvizLoad("Scores").then(function(resp){var found=null;if(resp&&resp.table&&resp.table.rows){resp.table.rows.forEach(function(row){var n=cellVal(row,0).trim();if(PEOPLE.indexOf(n)===-1)return;var sc=parseFloat(cellVal(row,1));if(isNaN(sc))return;var st=parseInt(cellVal(row,2),10);if(!found)found={};found[n]={score:Math.round(sc),streak:isNaN(st)?0:st}})}if(found)scoresData=found}).catch(function(){})}
/* Ratings — sheet tab "Ratings": Date | Type (Bathroom/Menu) | Person rated | Rated by | Stars | Week Monday.
   Only averages are ever shown — never who rated whom. */
function loadRatings(){return gvizLoad("Ratings").then(function(resp){ratingsRows=[];if(resp&&resp.table&&resp.table.rows){resp.table.rows.forEach(function(row){var type=cellVal(row,1).trim().toLowerCase();var person=cellVal(row,2).trim();var stars=parseFloat(cellVal(row,4));var mon=parseGvizDate(cellVal(row,5));if(PEOPLE.indexOf(person)===-1||isNaN(stars))return;if(type!=="bathroom"&&type!=="menu"&&type!=="kitchen")return;ratingsRows.push({type:type,person:person,rater:cellVal(row,3).trim(),stars:stars,monday:mon?mon.getTime():null})})}ratingsLoaded=true}).catch(function(){ratingsLoaded=true})}
function ratingAgg(person,type,mondayTime){var sum=0,c=0;for(var i=0;i<ratingsRows.length;i++){var r=ratingsRows[i];if(r.person!==person)continue;if(type&&r.type!==type)continue;if(mondayTime!=null&&r.monday!==mondayTime)continue;sum+=r.stars;c++}return c?{avg:sum/c,count:c}:null}
function isoDay(d){return d.toISOString().slice(0,10)}
function getMyRate(kind,monday){var k="rate-"+kind+"-"+isoDay(monday),v=null;try{v=localStorage.getItem(k)}catch(e){v=memRates[k]||null}if(!v)return null;try{var o=JSON.parse(v);if(o&&o.by===selected)return o.stars}catch(e){}return null}
function hasRated(kind,person,type,monday){if(getMyRate(kind,monday))return true;for(var i=0;i<ratingsRows.length;i++){var r=ratingsRows[i];if(r.rater===selected&&r.person===person&&r.type===type&&r.monday===monday.getTime())return true}return false}
function setMyRate(kind,monday,stars){var k="rate-"+kind+"-"+isoDay(monday),v=JSON.stringify({by:selected,stars:stars});memRates[k]=v;try{localStorage.setItem(k,v)}catch(e){}}
/* Personal notes — sheet tab "Notes": Person | Message | Date (A1:C50).
   Only the latest note for the viewer is shown, as one small line in the turns card. */
function noteHash(s){var h=5381;for(var i=0;i<s.length;i++){h=((h<<5)+h+s.charCodeAt(i))|0}return (h>>>0).toString(36)}
function noteDismissKey(note){var d=note.dateObj?isoDay(note.dateObj):(note.dateRaw||"");return "note-dismissed-"+d+"-"+noteHash(note.message)}
function loadNotes(){return gvizLoad("Notes").then(function(resp){var rows=[],acts=[];if(resp&&resp.table&&resp.table.rows){resp.table.rows.forEach(function(row,idx){var person=cellVal(row,0).trim();var msg=cellVal(row,1).trim();if(!msg)return;var rawDate=cellVal(row,2).trim();var dObj=parseGvizDate(rawDate);if(person==="All"){acts.push({message:msg,dateRaw:rawDate,dateObj:dObj,idx:idx});return}if(PEOPLE.indexOf(person)===-1)return;rows.push({person:person,message:msg,dateRaw:rawDate,dateObj:dObj,time:dObj?dObj.getTime():idx})})}notesRows=rows;acts.sort(function(a,b){var ta=a.dateObj?a.dateObj.getTime():0,tb=b.dateObj?b.dateObj.getTime():0;return tb!==ta?tb-ta:b.idx-a.idx});activityRows=acts.slice(0,50)}).catch(function(){})}
function renderPersonalNote(){
  var holder=document.getElementById("personalNote");
  if(!holder)return;
  holder.innerHTML="";holder.hidden=true;
  if(!selected||!notesRows.length)return;
  var mine=notesRows.filter(function(r){return r.person===selected});
  if(!mine.length)return;
  mine.sort(function(a,b){return b.time-a.time});
  var note=mine[0];
  if(note.time&&now.date.getTime()-note.time>7*DAYMS)return;
  if(!note.message||String(note.message).trim().length<12)return;
  var dm=/\b(\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.exec(String(note.message||""));
  if(dm){var mi=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(dm[2]);
    var nd=new Date(Date.UTC(now.date.getUTCFullYear(),mi,+dm[1]));
    if(nd.getTime()<now.date.getTime()-DAYMS)return;}

  if(/menu|grocer/i.test(note.message)){var _cw=mergedWeek(currentWeekData());var _filled=_cw.menu&&_cw.menu.some(function(x){return x&&String(x).trim()});if(_filled&&note.time&&note.time<curMon.getTime())return;if(_cw.groc!==selected&&/your|tum|aap/i.test(note.message))return;}
  var key=noteDismissKey(note);
  var dismissed=false;try{dismissed=localStorage.getItem(key)==="1"}catch(e){}
  if(dismissed)return;
  var msg=String(note.message||"");
  var label="Note",main="",sub=msg;
  var awayM=/([A-Z][a-z]+) is away from the flat/.exec(msg);
  if(/^turn shifted/i.test(msg)){
    label="Turn shifted";
    var task=/grocer/i.test(msg)?"Groceries":(/bathroom/i.test(msg)?"Bathroom":"A duty");
    var away=awayM?awayM[1]:"";
    var dutyDate=null,makeupDate=null;
    /* Find this shifted duty in the effective rotation so the message
       itself carries the real dates, not a vague "this time/next week". */
    for(var wi=1;wi<weeks.length&&!dutyDate;wi++){
      var mw=mergedWeek(weeks[wi]);
      var eff=task==="Groceries"?mw.groc:mw.bath;
      var base=task==="Groceries"?mw.grocBase:mw.bathBase;
      var st=task==="Groceries"?mw.grocStatus:mw.bathStatus;
      var dd=task==="Groceries"?addDays(mw.monday,-1):bathDutyDate(mw);
      if(eff===selected&&base!==selected&&(st||"Pending")==="Pending"&&dd.getTime()>=now.date.getTime()-DAYMS){
        dutyDate=dd;if(!away)away=base;
        for(var wj=wi+1;wj<weeks.length;wj++){
          var mw2=mergedWeek(weeks[wj]);
          var eff2=task==="Groceries"?mw2.groc:mw2.bath;
          if(eff2===away){makeupDate=task==="Groceries"?addDays(mw2.monday,-1):bathDutyDate(mw2);break}
        }
      }
    }
    if(!dutyDate){var dm2=/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/.exec(msg);
      if(dm2){var mi2=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"].indexOf(dm2[3]);
        dutyDate=new Date(Date.UTC(now.date.getUTCFullYear(),mi2,+dm2[2]));
        if(dutyDate.getTime()<now.date.getTime()-30*DAYMS)dutyDate=new Date(Date.UTC(now.date.getUTCFullYear()+1,mi2,+dm2[2]));
        if(/next week when back/i.test(msg))makeupDate=addDays(dutyDate,7);}}
    var verb=task==="Groceries"?"order":"clean";
    var verb3=task==="Groceries"?"orders":"cleans";
    var dlbl=function(d){return fmtDay(d)+" "+monthShort(d)};
    main=dutyDate?(task+" on "+dlbl(dutyDate)+" is yours"):(task+" is yours");
    sub=(away?away+" is away from the flat that week, so this turn shifts.":"This turn shifts.");
    if(away&&makeupDate)sub+=" "+away+" "+verb3+" on "+dlbl(makeupDate)+" when back.";
    else if(away)sub+=" "+away+" will "+verb+" on the first duty date after returning.";
  }
  var line;
  if(main){line='<b>'+esc(main)+'.</b> '+esc(sub)}
  else{line='<b>'+esc(label)+'.</b> '+esc(sub)}
  holder.innerHTML='<div class="compact-note"><span class="cn-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg></span><p>'+line+'</p></div>';
  var btn=document.createElement("button");btn.type="button";btn.className="note-dismiss";btn.textContent="×";btn.setAttribute("aria-label","Dismiss note");
  btn.addEventListener("click",function(){try{localStorage.setItem(key,"1")}catch(e){}holder.hidden=true;holder.innerHTML=""});
  holder.querySelector(".compact-note").appendChild(btn);
  holder.hidden=false;
}
setInterval(function(){if(!document.hidden&&typeof refreshLive==="function")refreshLive()},45000);
var _refreshInFlight=null;
var _lastScrollAt=0,_deferTimer=null;document.addEventListener("scroll",function(){_lastScrollAt=Date.now()},{passive:true,capture:true});
function refreshLive(){if(_refreshInFlight)return _refreshInFlight;if(Date.now()-_lastScrollAt<1200){if(!_deferTimer)_deferTimer=setTimeout(function(){_deferTimer=null;refreshLive()},1300);return}var t0=(window.performance?performance.now():Date.now());
  _refreshInFlight=Promise.all([loadChat(),loadLive(),loadScores(),loadRatings(),loadNotes(),loadAdmin(),loadMoney()]).then(function(){diag.loadMs=Math.round((window.performance?performance.now():Date.now())-t0);paintUpdatedStamp();if(Date.now()-_lastScrollAt<900){setTimeout(render,1000)}else render()}).catch(function(e){logError(e&&e.message||e)}).then(function(){_refreshInFlight=null});
  return _refreshInFlight}

/* Money — sheet tab "Money": Item | Amount | Split among (comma names) | Due day | Note.
   Sheet tab "Payments": Person | Item | Month (YYYY-MM) | Paid date.
   Falls back to the flat's known amounts when the Money tab is missing or empty. */
var MONEY_SEED=[
  {item:"Rent",amount:15000,split:["Yash","Abhishek","Vishal"],dueDay:1,note:""},
  {item:"Electricity",amount:0,split:["Yash","Abhishek","Vishal"],dueDay:10,note:"Update amount when bill comes"},
  {item:"Cook",amount:3000,split:["Yash","Nayanika","Vishal","Abhishek"],dueDay:5,note:""},
  {item:"House maid",amount:800,split:["Yash","Nayanika","Vishal","Abhishek"],dueDay:5,note:""},
  {item:"RO water purifier",amount:500,split:["Yash","Nayanika","Vishal","Abhishek"],dueDay:5,note:""},
  {item:"Washing machine rent",amount:550,split:["Yash","Nayanika","Vishal","Abhishek"],dueDay:5,note:""},
  {item:"WiFi",amount:800,split:["Yash"],dueDay:1,note:"Paid by Yash, reimbursed by his office"},
  {item:"Deposit",amount:0,split:["Yash","Abhishek","Vishal"],dueDay:0,note:""}
];
var moneyItems=null, paymentsRows=[], moneyLoaded=false, paidOptimistic={}, billConfirmKey=null, profileMonthKey="", profileOpen=false, drawerOpen=false;
function loadMoney(){
  return gvizLoad("Money").then(function(resp){
    var items=[];
    if(resp&&resp.table&&resp.table.rows){
      resp.table.rows.forEach(function(row){
        var name=cellVal(row,0).trim();if(!name)return;
        var amt=parseFloat(String(cellVal(row,1)).replace(/[^0-9.\-]/g,""));if(isNaN(amt))amt=0;
        var split=cellVal(row,2).split(",").map(function(s){return s.trim()}).filter(function(s){return PEOPLE.indexOf(s)!==-1});
        var due=parseInt(cellVal(row,3),10);
        items.push({item:name,amount:amt,split:split.length?split:PEOPLE.slice(),dueDay:isNaN(due)?0:due,note:cellVal(row,4).trim()});
      });
    }
    moneyItems=items.length?items:MONEY_SEED.slice();
    return gvizLoad("Payments");
  }).then(function(resp){
    paymentsRows=[];
    if(resp&&resp.table&&resp.table.rows){
      resp.table.rows.forEach(function(row){
        var p=cellVal(row,0).trim(),it=cellVal(row,1).trim(),mo=cellVal(row,2).trim();
        if(PEOPLE.indexOf(p)===-1||!it||!/^\d{4}-\d{2}$/.test(mo))return;
        paymentsRows.push({person:p,item:it,month:mo});
      });
    }
    moneyLoaded=true;
  }).catch(function(){if(!moneyItems)moneyItems=MONEY_SEED.slice();moneyLoaded=true});
}
function inr(n){var neg=n<0;var a=Math.abs(n);var s=a.toLocaleString("en-IN",{minimumFractionDigits:(a%1!==0)?2:0,maximumFractionDigits:2});return(neg?"-₹":"₹")+s}
function isDepositItem(it){return /deposit/i.test(it.item)}
function monthKeyOf(d){return d.getUTCFullYear()+"-"+("0"+(d.getUTCMonth()+1)).slice(-2)}
function dueDateIn(item,ref){var y=ref.getUTCFullYear(),m=ref.getUTCMonth();var last=new Date(Date.UTC(y,m+1,0)).getUTCDate();var day=Math.min(Math.max(item.dueDay||1,1),last);return new Date(Date.UTC(y,m,day))}
function billPaid(person,itemName,mk){if(paidOptimistic[person+"|"+itemName+"|"+mk])return true;for(var i=0;i<paymentsRows.length;i++){var r=paymentsRows[i];if(r.person===person&&r.item===itemName&&r.month===mk)return true}return false}
function shareOf(it){return it.split.length?it.amount/it.split.length:0}

/* Drawer */
var drawerEl=document.getElementById("drawer"), scrimEl=document.getElementById("drawerScrim");
function setDrawer(open){
  if(open){var tb=document.getElementById("tellBox");if(tb)tb.hidden=true}
  drawerOpen=open;
  drawerEl.classList.toggle("open",open);
  scrimEl.classList.toggle("open",open);
  drawerEl.setAttribute("aria-hidden",open?"false":"true");
  document.getElementById("menuBtn").setAttribute("aria-expanded",open?"true":"false");
  if(open){
    document.getElementById("drawerName").textContent=selected||"Hi";
    var av=document.getElementById("drawerAvatar");av.textContent=selected?selected.charAt(0):"?";av.style.background=selected?("var(--"+selected.toLowerCase()+"-dot)"):"var(--teal)";
    document.getElementById("miEmailSub").textContent=(selected&&sheetEmails[selected])?sheetEmails[selected]:"Not set";
  }
}
document.getElementById("menuBtn").addEventListener("click",function(){setDrawer(true)});
document.getElementById("drawerClose").addEventListener("click",function(){setDrawer(false)});
scrimEl.addEventListener("click",function(){setDrawer(false)});
document.getElementById("miProfile").addEventListener("click",function(){setDrawer(false);openProfile()});
document.getElementById("fvAdmin").addEventListener("click",function(){openAdmin()});
document.getElementById("miHistory").addEventListener("click",function(){setDrawer(false);openHistory()});
document.getElementById("miSwapShift").addEventListener("click",function(){setDrawer(false);openSwapShift()});
document.getElementById("miChat").addEventListener("click",function(){setDrawer(false);openChat()});
document.getElementById("tryBack").addEventListener("click",function(){tryTheme=null;document.getElementById("tryBar").hidden=true;render();toast("Back to original \u2713")});
document.getElementById("miEmail").addEventListener("click",function(){setDrawer(false);emailEditing=true;render();var row=document.getElementById("emailRow");if(row)row.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){try{emailInput.focus({preventScroll:true})}catch(e){}},400)});
document.getElementById("miContacts").addEventListener("click",function(){setDrawer(false);openContacts()});
document.getElementById("miSettings").addEventListener("click",function(){setDrawer(false);openSettings()});
document.getElementById("miGuide").addEventListener("click",function(){setDrawer(false);showTour("full")});
document.getElementById("miSwitch").addEventListener("click",function(){setDrawer(false);closeProfile();showFirst=true;render();window.scrollTo(0,0)});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){if(!document.getElementById("tourOv").hidden){endTour()}else if(typeof chatReactFor!=="undefined"&&chatReactFor){chatCloseMenu()}else if(!document.getElementById("tellBox").hidden){document.getElementById("tellBox").hidden=true}else if(drawerOpen)setDrawer(false);else if(profileOpen)closeProfile()}});

/* Profile view */
var viewMode="profile";
function setNavState(k){
  document.querySelectorAll("#bottomNav button").forEach(function(b){
    var on=b.dataset.bn===k;b.classList.toggle("on",on);
    if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
}
function pushView(hash,title){
  document.title=title+" · Flat Rota";
  if(location.hash!==hash){try{history.pushState({rotaView:hash},"",hash)}catch(e){}}
}
function openProfile(){if(!selected)return;if(!profileOpen)homeScrollY=window.scrollY;if(typeof closeChatExtras==="function")closeChatExtras();viewMode="profile";profileOpen=true;document.body.classList.add("profile-open");var pv=document.getElementById("profileView");pv.hidden=false;document.getElementById("pvTitle").textContent="Profile";renderProfile();window.scrollTo(0,0);setNavState("profile");pushView("#profile","Profile")}
function openHistory(){if(!selected)return;if(!profileOpen)homeScrollY=window.scrollY;if(typeof closeChatExtras==="function")closeChatExtras();viewMode="history";profileOpen=true;document.body.classList.add("profile-open");var pv=document.getElementById("profileView");pv.hidden=false;document.getElementById("pvTitle").textContent="History";renderHistory();window.scrollTo(0,0);setNavState("history");pushView("#history","History")}
var homeScrollY=0;
function closeProfile(){profileOpen=false;if(typeof closeChatExtras==="function")closeChatExtras();document.body.classList.remove("profile-open");document.getElementById("profileView").hidden=true;window.scrollTo(0,homeScrollY||0);document.title="Flat Rota";setNavState("home");
  if(location.hash&&location.hash.indexOf("#hatch")!==0){try{history.pushState({rotaView:""},"",location.pathname+location.search)}catch(e){}}}
document.getElementById("pvBack").addEventListener("click",closeProfile);
function billRowHTML(it,mk){
  var share=shareOf(it), due=dueDateIn(it,now.date), paid=billPaid(selected,it.item,mk);
  var key=it.item+"|"+mk, tappable=!paid&&it.amount>0;
  var h='<div class="bill-row'+(tappable?" tappable":"")+'"'+(tappable?' data-bill-row="'+esc(it.item)+'"':"")+'>';
  h+='<div class="bill-main"><div class="bill-name">'+esc(it.item)+'</div><div class="bill-meta">'+inr(it.amount)+' ÷ '+it.split.length+' · Due '+fmt(due)+'</div>';
  if(it.note)h+='<div class="bill-meta">'+esc(it.note)+'</div>';
  h+='</div><div class="bill-side">';
  if(it.amount>0)h+='<span class="bill-share">'+inr(share)+'</span><span class="status-pill '+(paid?"done":"pending")+'">'+(paid?"Paid":"Pending")+'</span>';
  else h+='<span class="bill-share pending-amt">Bill pending</span>';
  h+='</div>';
  if(billConfirmKey===key&&tappable){
    h+='<div class="bill-confirm"><p>Mark '+esc(it.item)+' paid?</p><button class="btn-small yes" type="button" data-bill-yes="'+esc(it.item)+'">Yes, paid</button><button class="btn-small no" type="button" data-bill-no="1">Cancel</button></div>';
  }
  h+='</div>';
  return h;
}

/* ===== Admin master control (password checked by hash) ===== */
var contactEditIdx=-1;
var adminUnlocked=false, tryTheme=null, adminTheme=null, displayNames={}, announcement="", flatLabel="";
function dn(name){return displayNames[name]||name}

/* ===== Batch: contacts, away, rewards, attendance, announcements ===== */
var contactsList=[], userAnnouncement="", userAnnouncements={}, annLocal={}, annUndo=null, annHideUndo=null, cookAbsent="", maidAbsent="", awayMap={}, leftMap={};
function isLeft(person){return !!leftMap[person]}
function activePeople(){return PEOPLE.filter(function(x){return !isLeft(x)})}
var annHiddenMem={};
function annNormDate(d){var pd=d?parseGvizDate(d):null;return pd?isoDay(pd):String(d||"").trim()}
function annSignature(x){return (x.poster||"Flat update")+"|"+annNormDate(x.date)+"|"+String(x.text||"").trim().replace(/\s+/g," ").toLowerCase()}
function annHiddenKeys(viewer){
  viewer=viewer||"guest";var out=(annHiddenMem[viewer]||[]).slice();
  [localStorage,sessionStorage].forEach(function(store){
    try{var v=JSON.parse(store.getItem("flatRotaHiddenAnnouncements_"+viewer)||"[]");
      if(Array.isArray(v))v.forEach(function(k){if(out.indexOf(k)===-1)out.push(k)})}catch(e){}
  });
  return out;
}
function annSetHidden(viewer,keys){
  viewer=viewer||"guest";keys=keys.slice(-50);annHiddenMem[viewer]=keys.slice();
  var raw=JSON.stringify(keys),ok=false;
  try{localStorage.setItem("flatRotaHiddenAnnouncements_"+viewer,raw);
      ok=localStorage.getItem("flatRotaHiddenAnnouncements_"+viewer)===raw}catch(e){}
  if(!ok){try{sessionStorage.setItem("flatRotaHiddenAnnouncements_"+viewer,raw)}catch(e){}}
  return ok;
}
var adminSection="force", emailGatePassed=false, lateCb=null;
function settingSend(key,value,msg){pendingSet("setting:"+key,value);return sendToSheet(selected||"Admin","Admin","Setting",JSON.stringify({key:key,value:value})).then(function(){if(msg)toast(msg+" \u2713")}).catch(function(){toast("Couldn't send \u2014 check connection")})}
function awayRange(person){var v=awayMap[person];if(!v)return null;var p=String(v).split("|");if(p.length<2)return null;var a=parseGvizDate(p[0]),b=parseGvizDate(p[1]);return(a&&b)?{from:a,to:b}:null}
function isAwayOn(person,date){var r=awayRange(person);return!!(r&&date.getTime()>=r.from.getTime()&&date.getTime()<=r.to.getTime())}
/* ===== My shift and week off (Yash, 14 Dec 2026) =====
   Everyone's shift can differ. Weekly duties like kitchen organising are
   planned around the person's week off. Bathroom duty stays on Sunday. */
var shiftMap={}, shiftDraft=null;
var WEEKDAY_NAMES=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function shiftOf(person){
  var v=shiftMap[person];if(!v)return null;
  if(typeof v==="string"){try{v=JSON.parse(v)}catch(e){return null}}
  if(!v||typeof v!=="object")return null;
  var off=Array.isArray(v.off)?v.off.filter(function(d){return d>=0&&d<=6}):[];
  if(!v.type&&!off.length)return null;
  return{type:v.type||"",start:v.start||"",end:v.end||"",off:off};
}
function fmtTime12(t){
  var m=/^(\d{1,2}):(\d{2})$/.exec(String(t||""));if(!m)return "";
  var h=+m[1],ap=h>=12?"PM":"AM";h=h%12;if(h===0)h=12;
  return h+":"+m[2]+" "+ap;
}
function weekOffNames(person){
  var s=shiftOf(person);if(!s||!s.off.length)return "";
  var order=[1,2,3,4,5,6,0];
  return order.filter(function(d){return s.off.indexOf(d)!==-1})
    .map(function(d){return WEEKDAY_NAMES[d]}).join(" and ");
}
function shiftSentence(person,own){
  var s=shiftOf(person);if(!s)return "";
  var who=dn(person)+"'s", parts=[];
  if(s.type){
    var t=who+" shift is "+s.type.toLowerCase();
    if(s.start&&s.end)t+=", "+fmtTime12(s.start)+" to "+fmtTime12(s.end);
    parts.push(t+".");
  }
  if(s.off.length)parts.push(who+" week off is "+weekOffNames(person)+".");
  return parts.join(" ");
}
function isWeekOff(person,date){
  var s=shiftOf(person);
  return!!(s&&s.off.indexOf(date.getUTCDay())!==-1);
}
/* Suggested kitchen day: the duty person's week-off day in the duty week. */
function suggestedKitchenDate(person,dutyDate){
  var s=shiftOf(person);if(!s||!s.off.length)return null;
  var mon=addDays(dutyDate,-((dutyDate.getUTCDay()+6)%7));
  var order=[1,2,3,4,5,6,0],best=null;
  order.forEach(function(d){
    if(s.off.indexOf(d)===-1||best)return;
    var cand=addDays(mon,(d+6)%7);
    if(cand.getTime()>=now.date.getTime())best=cand;
  });
  if(!best){var d0=order.filter(function(d){return s.off.indexOf(d)!==-1})[0];
    best=addDays(mon,7+((d0+6)%7));}
  return best;
}

function swapTarget(cycle,person,date){
  var i=cycle.indexOf(person);
  for(var k=1;k<=cycle.length;k++){var cand=cycle[mod(i+k,cycle.length)];if(cand!==person&&!isAwayOn(cand,date))return cand}
  return cycle[mod(i+1,cycle.length)];
}
function awayNext(cycle,person,date){
  if(!isAwayOn(person,date))return{person:person,away:null};
  var i=cycle.indexOf(person);
  for(var k=1;k<=cycle.length;k++){var cand=cycle[mod(i+k,cycle.length)];if(!isAwayOn(cand,date))return{person:cand,away:person}}
  return{person:person,away:null};
}
function rewardPoints(person){
  var groups={};
  ratingsRows.forEach(function(r){if(r.person!==person||r.monday==null)return;var k=r.type+"|"+r.monday;if(!groups[k])groups[k]=[];groups[k].push(r.stars)});
  var pts=0;Object.keys(groups).forEach(function(k){var a=groups[k],s=0;a.forEach(function(x){s+=x});if(s/a.length>=4)pts++});
  return pts;
}
function rewardProgress(person){return rewardPoints(person)%3}
function rewardClaimKey(person,monday){return "reward-claimed-"+person+"-"+isoDay(monday)}
function rewardClaimed(person,monday){try{return localStorage.getItem(rewardClaimKey(person,monday))==="1"}catch(e){return false}}
function markRewardClaimed(person,monday){try{localStorage.setItem(rewardClaimKey(person,monday),"1")}catch(e){}}
function pendingRatingCount(person){
  var seen={},count=0;
  ratingsRows.forEach(function(r){if(r.rater===person)seen[r.type+"|"+r.person+"|"+r.monday]=1});
  var duties={};
  weeks.forEach(function(wk0){var wk=mergedWeek(wk0);if((wk.bathStatus||"")==="Done")duties["bathroom|"+wk.bath+"|"+wk.monday.getTime()]=1});
  Object.keys(duties).forEach(function(k){var p=k.split("|");if(p[1]!==person&&!seen[k])count++});
  return count;
}
function absentDates(str){
  var out={};if(!str)return out;
  String(str).split(",").forEach(function(part){part=part.trim();if(!part)return;
    if(part.indexOf("..")!==-1){var p=part.split(".."),a=parseGvizDate(p[0]),b=parseGvizDate(p[1]);if(a&&b){var d=a;var guard=0;while(d.getTime()<=b.getTime()&&guard++<62){out[isoDay(d)]=1;d=addDays(d,1)}}}
    else{var d2=parseGvizDate(part);if(d2)out[isoDay(d2)]=1}
  });return out;
}
function isAbsentToday(which){return!!absentDates(which==="cook"?cookAbsent:maidAbsent)[isoDay(now.date)]}
function absentCountMonth(which){
  var set=absentDates(which==="cook"?cookAbsent:maidAbsent),c=0;
  Object.keys(set).forEach(function(k){var d=parseGvizDate(k);if(d&&d.getUTCFullYear()===now.date.getUTCFullYear()&&d.getUTCMonth()===now.date.getUTCMonth())c++});
  return c;
}
function addAbsent(which,from,to){
  var cur=which==="cook"?cookAbsent:maidAbsent;
  var entry=(from===to)?from:(from+".."+to);
  var next=cur?(cur+","+entry):entry;
  if(which==="cook")cookAbsent=next;else maidAbsent=next;
  return settingSend(which+"_absent",next,(which==="cook"?"Cook":"Maid")+" absence saved");
}
function attendanceHTML(){
  var note='<p class="set-hint">Attendance is recorded from when the flat started using Flat Rota. Days before that are not shown as absent.</p>';
  function block(which,label){
    var today=isAbsentToday(which);
    var absentN=absentCountMonth(which);
    return '<div class="adm-row"><div class="a-main"><div class="a-title">'+label+'</div><div class="a-sub">'+(today?"Marked not coming today":"Not marked absent today — assumed present")+' \u00b7 '+absentN+(absentN===1?" absent day":" absent days")+' this month</div></div>'
      +(today?'<button class="adm-btn" data-absent-undo="'+which+'" type="button">Undo — coming today</button>':'<button class="adm-btn" data-absent-today="'+which+'" type="button">Not coming today</button>')+'</div>'
      +'<div class="date-pair"><label>From<input type="date" id="'+which+'From" aria-label="'+label+' away from"></label><label>To<input type="date" id="'+which+'To" aria-label="'+label+' away to"></label>'
      +'<button class="adm-btn primary" data-absent-range="'+which+'" type="button">Save '+label.toLowerCase()+' away dates</button></div>';
  }
  return note+block("cook","Cook");
}
function bindAttendance(body,rerender){
  body.querySelectorAll("[data-absent-undo]").forEach(function(b){b.addEventListener("click",function(){var w=b.dataset.absentUndo;var cur=w==="cook"?cookAbsent:maidAbsent;var today=isoDay(now.date);var next=String(cur||"").split(",").map(function(x){return x.trim()}).filter(function(x){return x&&x!==today}).join(",");if(w==="cook")cookAbsent=next;else maidAbsent=next;settingSend(w+"_absent",next,"Absence removed");closeProfile();render()})});
  body.querySelectorAll("[data-absent-today]").forEach(function(b){b.addEventListener("click",function(){var p=addAbsent(b.dataset.absentToday,isoDay(now.date),isoDay(now.date));closeProfile();render()})});
  body.querySelectorAll("[data-absent-range]").forEach(function(b){b.addEventListener("click",function(){
    var w=b.dataset.absentRange,f=document.getElementById(w+"From").value,t=document.getElementById(w+"To").value||f;
    if(!f){toast("Pick away dates first");return}if(t<f){toast("End date is before start date");return}
    addAbsent(w,f,t);closeProfile();render();
  })});
}
function lateConfirm(cb){
  lateCb=cb;document.getElementById("lateOv").hidden=false;
}
function fmtPhone(ph){var d=String(ph||"").replace(/[^0-9]/g,"");if(d.length===12&&d.indexOf("91")===0)d=d.slice(2);if(d.length===10)return "+91 "+d.slice(0,5)+" "+d.slice(5);return String(ph||"")}
function openContacts(){
  viewMode="contacts";setNavState("profile");pushView("#contacts","Important contacts");document.title="Important contacts · Flat Rota";profileOpen=true;document.body.classList.add("profile-open");
  var pv=document.getElementById("profileView");pv.hidden=false;
  document.getElementById("pvTitle").textContent="Important contacts";
  var body=document.getElementById("profileBody");
  var html='<section class="card"><div class="hist-hero"><p>One tap to call. Check the number before tapping. To add or remove a contact, ask the flat manager (Admin).</p></div><div style="padding:4px 18px 14px">';
  if(!contactsList.length)html+='<p class="hist-empty">No contacts saved yet. Admin can add them in Admin \u2192 Contacts.</p>';
  contactsList.slice().sort(function(a,b){return String(a.role||a.name||"").localeCompare(String(b.role||b.name||""))||String(a.name||"").localeCompare(String(b.name||""))}).forEach(function(c){
    var roleTxt=(c.role&&String(c.name||"").toLowerCase().indexOf(String(c.role).toLowerCase())===-1)?c.role:"";
    html+='<div class="contact-row"><span class="contact-av">'+esc(String(c.name||"?").charAt(0))+'</span>'
      +'<div class="a-main"><div class="a-title">'+esc(c.name||"")+'</div><div class="a-sub">'+esc(roleTxt)+(roleTxt?" · ":"")+esc(fmtPhone(c.phone))+'</div></div>'
      +'<a class="call-btn" aria-label="Call '+esc(c.name||"contact")+'" href="tel:'+esc(String(c.phone||"").replace(/[^+0-9]/g,""))+'">Call</a></div>';
  });
  html+='</div></section>';body.innerHTML=html;window.scrollTo(0,0);
}

/* ===== Flat chat — one group chat for all flatmates (24 Dec 2026) =====
   Send: same Google Form bridge, Action=Chat, Task=Group, Value=JSON payload
   {type:text|sticker|gif|photo|video|file|reaction|bot, ...}.
   The processor appends it to the sheet "Chat" tab (Sent at | Name | Message)
   within a few minutes; the page reads that tab via gviz. The sender sees
   their message at once from a pending shield kept on this phone until the
   sheet itself shows it. No emails are sent for chat messages.
   GIF search: GifSnap public API (no key, best-effort) — gifsnap.com/docs.
   Photo/video/file upload: tmpfiles.org (no account, unguessable link;
   files may expire after some weeks — chat text itself is permanent). */
var chatRows=[], chatReactions=[], chatReminderRows=[], chatLoaded=false, chatPollTimer=null, chatDraft="", chatReplyTo=null, chatSeenMax=0, chatAudioCtx=null, chatAudioReady=false;
var chatBotTyping=false;
var chatSearchFilter="all";
var chatPanel="", chatGifTab="stickers", chatGifResults=[], chatGifBusy=false, chatSearch="", chatReactFor=null, chatPendingMedia=[], chatReactPop=null;
var CHAT_BOT="FlatRota Bot";
var CHAT_STICKERS=[
 {id:"done",label:"Done",icon:"✓",bg:"linear-gradient(135deg,#15803D,#0B3D2E)"},
 {id:"cooking",label:"Cooking",icon:"🍳",bg:"linear-gradient(135deg,#D97706,#92400E)"},
 {id:"bathroom",label:"Bathroom",icon:"🚿",bg:"linear-gradient(135deg,#0E7490,#164E63)"},
 {id:"groceries",label:"Groceries",icon:"🛒",bg:"linear-gradient(135deg,#65A30D,#365314)"},
 {id:"sleep",label:"Sleeping",icon:"🌙",bg:"linear-gradient(135deg,#334155,#0F172A)"},
 {id:"party",label:"Party",icon:"🎉",bg:"linear-gradient(135deg,#B8860B,#7C4A03)"},
 {id:"thanks",label:"Thank you",icon:"🙏",bg:"linear-gradient(135deg,#A85D7E,#6D28D9)"},
 {id:"sorry",label:"Sorry",icon:"😅",bg:"linear-gradient(135deg,#B06A3B,#7C2D12)"},
 {id:"tea",label:"Chai time",icon:"☕",bg:"linear-gradient(135deg,#92400E,#451A03)"},
 {id:"cleaning",label:"Cleaning",icon:"🧹",bg:"linear-gradient(135deg,#0F766E,#134E4A)"},
 {id:"money",label:"Money",icon:"💸",bg:"linear-gradient(135deg,#3E6B8E,#1E3A5F)"},
 {id:"home",label:"Home",icon:"🏠",bg:"linear-gradient(135deg,#14532D,#052E16)"}
];
function chatSticker(id){for(var i=0;i<CHAT_STICKERS.length;i++)if(CHAT_STICKERS[i].id===id)return CHAT_STICKERS[i];return null}
function chatPending(){try{var v=JSON.parse(localStorage.getItem("flatRotaChatPending")||"[]");return Array.isArray(v)?v:[]}catch(e){return[]}}
function chatPendingSave(list){try{localStorage.setItem("flatRotaChatPending",JSON.stringify(list.slice(-20)))}catch(e){}}

/* ===== Realtime chat transport (Yash 24 Dec: messages must be instant) =====
   Primary: Firebase Firestore listener (project flat-rota-ac441, Spark free)
   — other phones see a message in under ~2 seconds. Backup: every payload
   still goes to the Google Sheet bridge, so history survives even if
   Firestore is off; both sources merge with id dedupe. If Firestore is
   unavailable (database/rules not set up yet), chat falls back to a fast
   3-second sheet poll while the chat screen is open.
   Security: Firestore rules (rota/backend/firestore.rules) allow only
   small, well-shaped chat documents in one collection; no other data.
   Anyone with the public web config could post a chat-shaped document —
   same trust level as the current sheet form bridge; identity/PIN is a
   separate owner decision. */
var rtLive=false,rtInitStarted=false,rtDb=null,rtDocs=[],rtPollTick=0;
function chatTransportSend(name,payload){
  if(!payload.at)payload.at=Date.now();
  if(!payload.id)payload.id="m"+payload.at.toString(36)+Math.random().toString(36).slice(2,8);
  chatRtWrite(name,payload);
  return sendToSheet(name,"Chat","Group",JSON.stringify(payload));
}
function chatRtWrite(name,payload){
  try{
    if(!rtDb){chatRtInit();return}
    rtDb.collection("flatRotaChat").doc(payload.id).set({
      id:payload.id,name:name,at:payload.at||Date.now(),payload:JSON.stringify(payload)
    }).catch(function(){});
  }catch(e){}
}
/* Presence (25 Dec, Yash: active user green dot): heartbeat doc in the
   same Firestore collection every 45s while the app is in front
   (Firestore only, never the Sheet). Green if seen <2 min ago, else
   grey + last seen; last chat message is the fallback last-seen. */
var presenceMap={},presenceTimer=null;
function presenceBeat(){
  if(!selected||PEOPLE.indexOf(selected)===-1||document.hidden)return;
  presenceMap[selected]=Date.now();
  chatRtWrite(selected,{id:"p"+Date.now().toString(36)+Math.random().toString(36).slice(2,8),type:"presence",at:Date.now()});
}
function presenceLastAt(name){
  var at=presenceMap[name]||0;
  for(var i=chatRows.length-1;i>=0;i--){if(chatRows[i].name===name){at=Math.max(at,chatRows[i].at||0);break}}
  return at;
}
function presenceActive(name){return name===selected||(presenceLastAt(name)>0&&Date.now()-presenceLastAt(name)<120000)}
function presenceLabel(name){
  if(presenceActive(name))return "Active now";
  var at=presenceLastAt(name);if(!at)return "Not seen yet";
  var m=Math.floor((Date.now()-at)/60000);
  if(m<60)return m+"m ago";
  var h=Math.floor(m/60);if(h<24)return h+"h ago";
  return new Date(at).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
}
function presenceHeaderText(){
  var act=PEOPLE.filter(function(x){return x!==selected&&presenceActive(x)}).map(function(x){return dn(x)});
  if(act.length)return act.join(", ")+" active";
  return "Tap a face to @mention";
}
function presencePaint(){
  document.querySelectorAll("[data-presence-dot]").forEach(function(d){
    d.classList.toggle("on",presenceActive(d.getAttribute("data-presence-dot")))});
  document.querySelectorAll("[data-presence-label]").forEach(function(d){
    d.textContent=presenceLabel(d.getAttribute("data-presence-label"))});
  var sub=document.getElementById("chatHeroSub");
  if(sub)sub.innerHTML="<b>"+esc(presenceHeaderText())+"</b>";
  document.querySelectorAll("[data-group-dot]").forEach(function(d){d.classList.toggle("on",PEOPLE.some(function(x){return presenceActive(x)}))});
  var dot=document.getElementById("chatHeroDot");
  if(dot)dot.classList.toggle("on",PEOPLE.some(function(x){return presenceActive(x)}));
}
function presenceStart(){
  presenceBeat();
  if(presenceTimer)return;
  presenceTimer=setInterval(function(){presenceBeat();presencePaint()},45000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden){presenceBeat();presencePaint()}});
}
window.__presence={map:presenceMap,paint:presencePaint,beat:presenceBeat};
setTimeout(presenceStart,2500);
["gesturestart","gesturechange"].forEach(function(ev){document.addEventListener(ev,function(e){e.preventDefault()},{passive:false})});
function chatRtInit(){
  if(rtInitStarted)return;rtInitStarted=true;
  try{
    if(typeof PUSH_CONFIG==="undefined"||!PUSH_CONFIG.firebase)return;
    var load=function(src){return new Promise(function(res,rej){
      var sc=document.createElement("script");sc.src=src;sc.onload=res;sc.onerror=rej;document.head.appendChild(sc)})};
    var base="https://www.gstatic.com/firebasejs/10.14.1/";
    load(base+"firebase-app-compat.js").then(function(){
      return load(base+"firebase-firestore-compat.js");
    }).then(function(){
      if(!firebase.apps.length)firebase.initializeApp(PUSH_CONFIG.firebase);
      rtDb=firebase.firestore();
      try{rtDb.enablePersistence({synchronizeTabs:true}).catch(function(){})}catch(e){}
      rtDb.collection("flatRotaChat").orderBy("at","desc").limit(300)
        .onSnapshot(function(snap){
          rtLive=true;rtDocs=[];
          snap.forEach(function(doc){var d=doc.data();if(d&&d.payload)rtDocs.push(d)});
          rtDocs.sort(function(a,b){return a.at-b.at});
          chatMergeRealtime();
        },function(){rtLive=false});
      /* Flush offline queue: pending payloads not yet in Firestore. */
      chatPending().forEach(function(p){if(p.payload)chatRtWrite(p.name,p.payload)});
    }).catch(function(){rtLive=false});
  }catch(e){rtLive=false}
}
function chatMergeRealtime(){
  if(!rtDocs.length)return;
  var base=window.__sheetChat||{rows:[],reactions:[],reminders:[]};
  var rows=base.rows.slice(),reactions=base.reactions.slice(),reminders=base.reminders.slice(),deletes=[];
  var seen={};rows.concat(reactions,reminders).forEach(function(r){if(r.id)seen[r.id]=1});
  rtDocs.forEach(function(d){
    if(PEOPLE.indexOf(d.name)===-1&&d.name!==CHAT_BOT)return;
    var parsed=chatParsePayload(d.payload);
    if(parsed.type==="presence"){if(d.at>(presenceMap[d.name]||0))presenceMap[d.name]=d.at;return}
    if(parsed.id&&seen[parsed.id])return;
    if(parsed.type!=="reaction"&&parsed.type!=="delete"&&!parsed.text&&!parsed.url&&!parsed.sticker
       &&parsed.type!=="reminder"&&parsed.type!=="reminder-cancel"&&parsed.type!=="reminder-fired")return;
    var rec={id:parsed.id||d.id,name:d.name,at:parsed.at||d.at||0,type:parsed.type,text:parsed.text,mentions:parsed.mentions,
      replyTo:parsed.replyTo,url:parsed.url,sticker:parsed.sticker,actions:parsed.actions,target:parsed.target,
      emoji:parsed.emoji,fileName:parsed.fileName,fileSize:parsed.fileSize,reminder:parsed.reminder,
      duration:parsed.duration,card:parsed.card,thread:parsed.thread,botFor:parsed.botFor};
    if(parsed.type==="delete")deletes.push(rec);
    else if(parsed.type==="reaction")reactions.push(rec);
    else if(parsed.type==="reminder"||parsed.type==="reminder-cancel"||parsed.type==="reminder-fired")reminders.push(rec);
    else rows.push(rec);
  });
  var delKeys=Object.assign({},window.__chatDelKeys||{});
  deletes.forEach(function(x){if(x.target)delKeys[x.target.id||(x.target.name+"|"+x.target.at+"|"+String(x.target.text||"").slice(0,40))]=1});
  window.__chatDelKeys=delKeys;
  rows=rows.filter(function(r){return !delKeys[r.id]&&!delKeys[chatMsgKey(r)]});
  rows.sort(function(a,b){return a.at-b.at});
  var prevMax=chatSeenMax,wasLoaded=chatLoaded;
  chatRows=rows.slice(-200);chatReactions=reactions;chatReminderRows=reminders;chatLoaded=true;
  chatSeenMax=chatRows.length?chatRows[chatRows.length-1].at:0;
  if(wasLoaded&&chatRows.some(function(r){return r.at>prevMax&&r.name!==selected&&(r.mentions||[]).indexOf(selected)!==-1}))notifSoundPlay();
  else if(wasLoaded&&chatRows.some(function(r){return r.at>prevMax&&r.name!==selected&&r.name!==CHAT_BOT}))chatSound("receive");
  chatCheckReminders();chatUpdateBadge();
  if(profileOpen&&viewMode==="chat"){chatMarkRead();renderChat(false);presencePaint()}
}
function chatMentionsIn(text){
  var out=[];
  PEOPLE.forEach(function(p){if(new RegExp("@"+p+"\\b","i").test(text))out.push(p)});
  if(/@flatrota\b/i.test(text))out.push("flatrota");
  return out;
}
function chatParsePayload(msg){
  if(msg.charAt(0)==="{"){
    try{var o=JSON.parse(msg);if(o&&(typeof o.text==="string"||o.type))
      return{id:o.id||"",type:o.type||"text",text:(o.text||"").trim(),mentions:Array.isArray(o.mentions)?o.mentions:chatMentionsIn(o.text||""),
        replyTo:o.replyTo||null,url:o.url||"",sticker:o.sticker||"",actions:Array.isArray(o.actions)?o.actions:[],
        target:o.target||null,emoji:o.emoji||"",fileName:o.fileName||"",fileSize:o.fileSize||0,reminder:o.reminder||null,duration:o.duration||0,card:(o.card&&typeof o.card==="object")?o.card:null,
        thread:o.thread||"",botFor:o.botFor||"",at:+o.at||0};}catch(e){}
  }
  return{id:"",type:"text",text:msg,mentions:chatMentionsIn(msg),replyTo:null,url:"",sticker:"",actions:[],target:null,emoji:"",fileName:"",fileSize:0,reminder:null,duration:0,card:null,thread:"",botFor:"",at:0};
}
function loadChat(){
  return gvizLoad("Chat").then(function(resp){
    var rows=[],reactions=[],reminders=[],deletes=[];
    if(resp&&resp.table&&resp.table.rows){
      resp.table.rows.forEach(function(row){
        var name=cellVal(row,1).trim(),msg=cellVal(row,2).trim();
        if(!msg||(PEOPLE.indexOf(name)===-1&&name!==CHAT_BOT))return;
        var parsed=chatParsePayload(msg);
        if(parsed.type!=="reaction"&&parsed.type!=="delete"&&!parsed.text&&!parsed.url&&!parsed.sticker)return;
        var raw=cellVal(row,0).trim();
        /* Sheet "Sent at" is Asia/Kolkata wall time. Gviz returns those
           components as-is; treating them as UTC pushed messages 5.5h
           into the future, so new pending messages sorted ABOVE them. */
        var d=null,m=/Date\((\d+),(\d+),(\d+),(\d+),(\d+)/.exec(raw);
        if(m)d=new Date(Date.UTC(+m[1],+m[2],+m[3],+m[4],+m[5])-330*60000);
        else{var nm=/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(raw);
          if(nm)d=new Date(Date.UTC(+nm[1],+nm[2]-1,+nm[3],+nm[4],+nm[5])-330*60000);
          else{var pd=new Date(raw);if(!isNaN(pd.getTime()))d=pd}}
        var rec={id:parsed.id||"",name:name,at:parsed.at||(d?d.getTime():0),type:parsed.type,text:parsed.text,mentions:parsed.mentions,
          replyTo:parsed.replyTo,url:parsed.url,sticker:parsed.sticker,actions:parsed.actions,
          target:parsed.target,emoji:parsed.emoji,fileName:parsed.fileName,fileSize:parsed.fileSize,reminder:parsed.reminder,duration:parsed.duration,card:parsed.card,thread:parsed.thread,botFor:parsed.botFor};
        if(parsed.type==="delete")deletes.push(rec);
        else if(parsed.type==="reaction")reactions.push(rec);
        else if(parsed.type==="reminder"||parsed.type==="reminder-cancel"||parsed.type==="reminder-fired")reminders.push(rec);
        else rows.push(rec);
      });
    }
    var delKeys={};deletes.forEach(function(x){if(x.target)delKeys[x.target.id||(x.target.name+"|"+x.target.at+"|"+String(x.target.text||"").slice(0,40))]=1});
    rows=rows.filter(function(r){return !delKeys[r.id]&&!delKeys[chatMsgKey(r)]});
    var _seenRow={};rows=rows.filter(function(r){var k=r.id||(r.name+"|"+Math.floor(r.at/60000)+"|"+String(r.text||r.url||r.sticker||""));if(_seenRow[k])return false;_seenRow[k]=1;return true});
    window.__chatDelKeys=delKeys;
    rows.sort(function(a,b){return a.at-b.at});
    var wasLoaded=chatLoaded,prevMax=chatSeenMax;
    chatRows=rows.slice(-200);
    /* Pending-reaction shield: keep a just-tapped reaction visible until
       the processor lands it in the sheet (poll must not wipe it). */
    var _localRx=(chatReactions||[]).filter(function(r){
      return Date.now()-(r.at||0)<10*60*1000&&!reactions.some(function(x){
        return x.name===r.name&&x.emoji===r.emoji&&x.target&&r.target&&
          (r.target.uid?x.target.uid===r.target.uid:(x.target.name===r.target.name&&x.target.at===r.target.at))});
    });
    chatReactions=reactions.concat(_localRx);chatReminderRows=reminders;chatLoaded=true;chatCheckReminders();checkSwapPopup();
    window.__sheetChat={rows:chatRows.slice(),reactions:chatReactions.slice(),reminders:reminders.slice()};
    if(rtDocs.length)chatMergeRealtime();
    chatSeenMax=chatRows.length?chatRows[chatRows.length-1].at:0;
    if(wasLoaded&&chatRows.some(function(r){return r.at>prevMax&&r.name!==selected&&(r.mentions||[]).indexOf(selected)!==-1}))notifSoundPlay();
    else if(wasLoaded&&chatRows.some(function(r){return r.at>prevMax&&r.name!==selected&&r.name!==CHAT_BOT}))chatSound("receive");
    if(profileOpen&&viewMode==="chat")chatMarkRead();
    chatUpdateBadge();
    var pend=chatPending(),kept=[];
    pend.forEach(function(p){
      var found=chatRows.some(function(r){return r.name===p.name&&r.type===(p.type||"text")&&
        (p.url?r.url===p.url:p.sticker?r.sticker===p.sticker&&Math.abs(r.at-p.at)<15*60*1000:r.text===p.text&&Math.abs(r.at-p.at)<15*60*1000)});
      if(!found&&Date.now()-p.at<60*60*1000)kept.push(p);
    });
    if(kept.length!==pend.length)chatPendingSave(kept);
    if(profileOpen&&viewMode==="chat")renderChat(false);
  }).catch(function(){chatLoaded=true});
}
function chatIsTestMsg(r){var t=String(r.text||"").trim();return /^test[\s:._-]*\d*$/i.test(t)||/^test\s+(message|msg|check)\b/i.test(t)||/instant[\s-]*check/i.test(t)||/ZXQ\d/i.test(t)||/^(TEST|test)\b/.test(t)}
function chatAllMessages(){
  var delKeys=window.__chatDelKeys||{};
  var localDel={};try{localDel=JSON.parse(localStorage.getItem("chatDeletedLocal")||"{}")}catch(e){}
  var all=chatRows.map(function(r){var o=Object.assign({},r);o.pending=false;return o});
  var seenIds={};all.forEach(function(r){if(r.id)seenIds[r.id]=1});
  chatPending().forEach(function(p){if(p.id&&seenIds[p.id])return;
    all.push({id:p.id||"",name:p.name,type:p.type||"text",text:p.text||"",mentions:p.mentions||chatMentionsIn(p.text||""),
    replyTo:p.replyTo||null,url:p.url||"",sticker:p.sticker||"",actions:p.actions||[],card:p.card||null,fileName:p.fileName||"",fileSize:p.fileSize||0,at:p.at,pending:true,
    thread:p.thread||(p.payload&&p.payload.thread)||"",botFor:p.botFor||(p.payload&&p.payload.botFor)||""})});
  all=all.filter(function(r){return !chatIsTestMsg(r)&&!delKeys[r.id]&&!delKeys[chatMsgKey(r)]&&!localDel[r.id]&&!localDel[chatMsgKey(r)]});
  var _seenAll={};all=all.filter(function(r){if(!r.id)return true;if(_seenAll[r.id])return false;_seenAll[r.id]=1;return true});
  chatPendingMedia.forEach(function(p){all.push(p)});
  all.sort(function(a,b){return a.at-b.at||String(a.id||"").localeCompare(String(b.id||""))});
  return all;
}
function chatMsgKey(m){return m.name+"|"+m.at+"|"+String(m.text||m.url||m.sticker||"").slice(0,40)}
function chatReactionsFor(m){
  var key=chatMsgKey(m),latest={};
  chatReactions.forEach(function(r){
    if(!r.target)return;
    var tk=r.target.name+"|"+r.target.at+"|"+String(r.target.text||"").slice(0,40);
    if(r.target.uid?(m.__uid&&r.target.uid===m.__uid):tk===key)latest[r.name]=r.emoji;
  });
  var counts={};
  Object.keys(latest).forEach(function(n){if(latest[n])counts[latest[n]]=(counts[latest[n]]||0)+1});
  return counts;
}
function chatMyReaction(m){
  var key=chatMsgKey(m),mine="";
  chatReactions.forEach(function(r){
    if(r.name===selected&&r.target&&(r.target.uid?(m.__uid&&r.target.uid===m.__uid):(r.target.name+"|"+r.target.at+"|"+String(r.target.text||"").slice(0,40))===key))mine=r.emoji||"";
  });
  return mine;
}
function chatTimeLbl(at){
  if(!at)return"";
  return new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",hour:"numeric",minute:"2-digit",hour12:true}).format(new Date(at)).toUpperCase();
}
function chatDayLbl(at){
  if(!at)return"";
  var fmtDay=function(d){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).format(d)};
  var that=fmtDay(new Date(at));
  if(that===fmtDay(new Date()))return"Today";
  if(that===fmtDay(new Date(Date.now()-86400000)))return"Yesterday";
  return new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"short",day:"numeric",month:"short"}).format(new Date(at));
}
function chatTextHTML(text){
  var html=esc(text);
  PEOPLE.concat(["flatrota"]).forEach(function(p){
    html=html.replace(new RegExp("@"+p+"\\b","gi"),'<span class="chat-mention">@'+p+'</span>');
  });
  return html;
}
function chatLastRead(thread){
  thread=thread||"group";
  try{return +localStorage.getItem("chatLastRead_"+selected+"_"+thread)||
    (thread==="group"?+localStorage.getItem("chatLastRead_"+selected):0)||0}catch(e){return 0}
}
function chatMarkRead(thread){
  if(!selected)return;
  thread=thread||(chatScreen==="conv"?chatThread:null);
  if(!thread)return;
  try{localStorage.setItem("chatLastRead_"+selected+"_"+thread,String(Date.now()))}catch(e){}
  chatUpdateBadge();
}
function chatThreadUnread(thread){
  var since=chatLastRead(thread);
  return chatAllMessages().filter(function(m){
    return m.at>since&&m.name!==selected&&chatInThread(m,thread)&&!m.pending});
}
function chatUpdateBadge(){
  var badge=document.getElementById("chatBadge");if(!badge)return;
  if(!selected||(profileOpen&&viewMode==="chat")){badge.hidden=true;return}
  var unread=chatThreadUnread("group").concat(chatThreadUnread("bot"));
  if(!unread.length){badge.hidden=true;return}
  var mentioned=getPrefs().chatMentionBadge&&unread.some(function(r){return (r.mentions||[]).indexOf(selected)!==-1});
  badge.hidden=false;
  badge.textContent=mentioned?"@":String(Math.min(unread.length,99));
  badge.classList.toggle("mention",!!mentioned);
}
function chatSound(kind){
  try{
    if(!getPrefs().chatSounds)return;if(!chatAudioCtx)chatAudioUnlock();if(!chatAudioCtx)return;
    var ctx=chatAudioCtx;if(ctx.state==="suspended")ctx.resume();
    (kind==="send"?[740,988]:[587,784]).forEach(function(freq,i){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type="sine";o.frequency.value=freq;
      var t=ctx.currentTime+i*0.09;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.14,t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.22);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+0.25);
    });
  }catch(e){}
}
function chatAudioUnlock(){
  try{
    var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
    if(!chatAudioCtx)chatAudioCtx=new AC();
    if(chatAudioCtx.state==="suspended")chatAudioCtx.resume();
    var buf=chatAudioCtx.createBuffer(1,1,22050),src=chatAudioCtx.createBufferSource();
    src.buffer=buf;src.connect(chatAudioCtx.destination);src.start(0);
    chatAudioReady=chatAudioCtx.state==="running";
  }catch(e){}
}
["pointerdown","touchend","click"].forEach(function(ev){
  document.addEventListener(ev,function(){if(!chatAudioCtx||chatAudioCtx.state!=="running")chatAudioUnlock()},{passive:true});
});
document.addEventListener("visibilitychange",function(){
  if(!document.hidden&&chatAudioCtx&&chatAudioCtx.state==="suspended")chatAudioCtx.resume();
});
function chatApplyLook(){
  var p=getPrefs();
  document.body.classList.toggle("chat-wall-pine",p.chatWallpaper==="pine");
  document.body.classList.toggle("chat-wall-cream",p.chatWallpaper==="cream");
  document.body.classList.toggle("chat-wall-dots",p.chatWallpaper==="dots");
  document.body.classList.toggle("chat-font-small",p.chatFont==="small");
  document.body.classList.toggle("chat-font-large",p.chatFont==="large");
}
var chatScreen="list",chatListSearch="",chatThread="group";
/* Separate threads (Yash 25 Dec): Flat chat = flatmates only, bot never
   posts there. FlatRota Bot = private one-on-one chat per person.
   Legacy messages classify by sender/mention, so old bot messages and
   old @flatrota questions move out of the group into the bot chat. */
function chatMsgThread(m){
  if(m.thread==="bot"||m.thread==="group")return m.thread;
  if(m.name===CHAT_BOT||m.type==="bot")return "bot";
  if((m.mentions||[]).indexOf("flatrota")!==-1)return "bot";
  if(/@flatrota\b/i.test(m.text||""))return "bot";
  return "group";
}
function chatInThread(m,thread){
  if(chatMsgThread(m)!==thread)return false;
  if(thread==="group")return m.name!==CHAT_BOT;
  /* Bot chat is private: my questions + bot replies meant for me.
     Legacy bot replies (no botFor) stay visible as shared history;
     a legacy reminder naming someone else does not. */
  if(m.name===CHAT_BOT){
    if(m.botFor)return m.botFor===selected;
    var named=PEOPLE.filter(function(x){return x!==selected&&(m.mentions||[]).indexOf(x)!==-1});
    if(named.length&&(m.mentions||[]).indexOf(selected)===-1&&/reminder/i.test(m.text||""))return false;
    return true;
  }
  return m.name===selected;
}
function chatThreadMessages(thread){return chatAllMessages().filter(function(m){return chatInThread(m,thread)})}
function chatOpenThread(thread){
  chatThread=thread;chatScreen="conv";chatSearch="";chatSearchFilter="all";chatReplyTo=null;chatPanel="";
  window.__chatSig="";chatMarkRead(thread);renderChat(true);
}
function openChat(){
  if(!selected)return;
  chatScreen="list";window.__chatListEntered=0;chatListSearch="";chatSearch="";
  viewMode="chat";profileOpen=true;document.body.classList.add("profile-open");document.body.classList.add("chat-open");
  chatApplyLook();
  var pv=document.getElementById("profileView");pv.hidden=false;
  document.getElementById("pvTitle").textContent="Flat chat";
  setNavState("chat");pushView("#chat","Flat chat");
  window.__chatUnreadSince=chatLastRead();renderChat(true);loadChat();
  clearInterval(chatPollTimer);
  chatRtInit();presenceStart();
  chatPollTimer=setInterval(function(){
    if(!(profileOpen&&viewMode==="chat"&&!document.hidden))return;
    rtPollTick++;
    /* Firestore live: sheet sync only every ~30s. Fallback: 3s poll. */
    if(!rtLive||rtPollTick%10===0)loadChat();
  },3000);
}
var chatMenuOpenY=0,chatMenuOpenAt=0;
function chatOpenMenu(uid){chatReactFor=uid;chatMenuOpenY=window.scrollY;chatMenuOpenAt=Date.now();window.__chatSig="";renderChat(false);
  requestAnimationFrame(function(){var r=document.querySelector(".chat-row.menu-open .chat-react-row");
    if(r&&r.getBoundingClientRect().top<140)r.classList.add("flip")});
  setTimeout(function(){if(chatReactFor===uid)chatMenuOpenY=window.scrollY},420);}
function chatCloseMenu(){if(!chatReactFor)return;chatReactFor=null;window.__chatSig="";renderChat(false)}
window.chatCloseMenu=chatCloseMenu;
if(!window.__chatMenuGuards){window.__chatMenuGuards=1;
  document.addEventListener("pointerdown",function(e){
    if(typeof chatReactFor==="undefined"||!chatReactFor)return;
    if(e.target.closest&&e.target.closest(".chat-react-row,.chat-action-menu,[data-chat-reactopen],.chat-del-modal"))return;
    chatCloseMenu();
  },true);
  window.addEventListener("scroll",function(){
    if(typeof chatReactFor!=="undefined"&&chatReactFor&&Date.now()-chatMenuOpenAt>900&&Math.abs(window.scrollY-chatMenuOpenY)>36)chatCloseMenu();
  },{passive:true});
  document.addEventListener("keydown",function(e){if(e.key==="Escape")chatCloseMenu()});
  var __fullH=0,__vvRaf=0;
  function chatViewportSync(){
    if(__vvRaf)return;
    __vvRaf=requestAnimationFrame(function(){__vvRaf=0;
      var vv=window.visualViewport;
      var vh=vv?vv.height:window.innerHeight, vt=vv?vv.offsetTop:0;
      var focused=document.activeElement&&/chatInput|chatSearch/.test(document.activeElement.id||"");
      /* Android resizes-content shrinks innerHeight with keyboard, iOS
         keeps layout height and pans visual viewport: baseline full
         height (only learned unfocused) detects keyboard on both. */
      if(!focused)__fullH=Math.max(__fullH,window.innerHeight,vh+vt);
      if(!__fullH)__fullH=Math.max(window.innerHeight,vh);
      var kb=!!focused&&(__fullH-vh)>120;
      var root=document.documentElement.style;
      root.setProperty("--vvh",vh+"px");
      root.setProperty("--vv-top",vt+"px");
      root.setProperty("--kb-bottom",Math.min(420,Math.max(0,__fullH-vh-vt))+"px");
      document.body.classList.toggle("kb-open",kb);
      if(kb&&document.body.classList.contains("chat-open")){
        chatCloseMenu();
        var pv=document.getElementById("profileView");
        if(pv&&pv.scrollTop+pv.clientHeight>pv.scrollHeight-520)pv.scrollTop=pv.scrollHeight;
      }
      if(document.body.classList.contains("chat-open")&&window.scrollY)window.scrollTo(0,0);
    });
  }
  window.__chatViewportSync=chatViewportSync;
  if(window.visualViewport){window.visualViewport.addEventListener("resize",chatViewportSync);
    window.visualViewport.addEventListener("scroll",chatViewportSync)}
  window.addEventListener("resize",chatViewportSync);
  window.addEventListener("orientationchange",function(){__fullH=0;setTimeout(chatViewportSync,120);setTimeout(chatViewportSync,450)});
  document.addEventListener("focusin",function(e){
    if(e.target&&/chatInput|chatSearch/.test(e.target.id||"")){
      setTimeout(chatViewportSync,60);setTimeout(chatViewportSync,320);setTimeout(chatViewportSync,650)}});
  document.addEventListener("focusout",function(e){
    if(e.target&&/chatInput|chatSearch/.test(e.target.id||"")){
      setTimeout(chatViewportSync,60);setTimeout(chatViewportSync,320)}});
  chatViewportSync();
}
function closeChatExtras(){
  document.body.classList.remove("chat-conv");document.body.classList.remove("chat-open","chat-wall-pine","chat-wall-cream","chat-wall-dots","chat-font-small","chat-font-large");
  clearInterval(chatPollTimer);chatPollTimer=null;chatPanel="";chatReactFor=null;
  var ov=document.getElementById("chatSetOverlay");if(ov)ov.remove();
}
function botCardHTML(card,actions){
  if(!card||typeof card!=="object")return "";
  var rows=Array.isArray(card.rows)?card.rows.slice(0,8):[];
  var h='<div class="bot-card"><div class="bot-card-kicker">'+esc(card.kicker||"Flat Rota")+'</div>'
    +'<div class="bot-card-title">'+esc(card.title||"")+'</div>'
    +'<div class="bot-card-rows">'+rows.map(function(r){
        return '<div class="bot-card-row'+(r.today?" today":"")+'"><span>'+esc(r.label||"")+'</span><b>'+esc(r.value||"")+'</b></div>'}).join("")+'</div>';
  if(actions&&actions.length){
    h+='<div class="chat-actions">'+actions.map(function(a,i){
      return '<button type="button" class="'+(i===0?"":"ghost")+'" data-bot-action="'+esc(a.id)+'">'+esc(a.label)+'</button>'}).join("")+'</div>';
  }
  return h+'</div>';
}
function chatBotWelcomeHTML(){
  if(!getPrefs().chatBotWelcome)return"";
  var seen=false;try{seen=localStorage.getItem("chatBotWelcomed_"+selected)==="1"}catch(e){}
  if(seen)return"";
  return '<div class="chat-row bot"><span class="chat-av" style="background:#0B3D2E" aria-hidden="true">F</span>'
    +'<div class="chat-col"><div class="chat-bubble">'
    +'<div class="chat-head"><span class="chat-who" style="color:#0B3D2E">FlatRota Bot</span><span class="chat-bot-badge">Bot</span></div>'
    +'<div class="chat-text">Welcome, '+esc(dn(selected))+'. '
    +'Ye hamari private chat hai — group me main nahi aata. Duty, menu, groceries, reminder, kuch bhi poochho, jaise who has bathroom duty or what is today\'s menu. '
    +'Tap a question below to try.</div></div></div></div>';
}

/* Useful-first chat (Yash 24 Dec): pinned today/next strip atop chat so
   the chat is a useful area, not a gossip area. */
function chatPinnedHTML(){
  try{
    var w=mergedWeek(currentWeekData()),nw=mergedWeek(weeks[2]);
    var menu=w.menu||[],today=todayIdx<6?menu[todayIdx]:"";
    var bd=bathDutyDate(w);
    function cell(label,value,ask){
      return '<button type="button" class="chat-pin-cell" data-bot-chip="'+esc(ask)+'"><span>'+esc(label)+'</span><b>'+esc(value)+'</b></button>';
    }
    return '<div class="chat-pinned" aria-label="Today and next duties">'
      +cell("Today's menu",todayIdx===6?"Sunday — cook off":(today||"Not set"),"What is today's menu?")
      +cell("Bathroom",dn(w.bath)+" · "+chatBotDateLbl(bd),"Who has bathroom duty?")
      +cell("Groceries",dn(w.groc)+" · "+chatBotDateLbl(addDays(w.monday,-1)),"Who orders groceries?")
      +cell("Next bathroom",dn(nw.bath)+" · "+chatBotDateLbl(bathDutyDate(nw)),"Next bathroom duty kab hai?")
      +'</div>';
  }catch(e){return""}
}
function chatPinnedMsgHTML(){
  try{
    var list=JSON.parse(localStorage.getItem("chatPinned_"+selected)||"[]");
    if(!list.length)return"";
    var last=list[list.length-1];
    return '<div class="chat-pinned-msg"><span>📌 Pinned</span><b>'+esc(dn(last.name))+': '+esc(last.text)+'</b></div>';
  }catch(e){return""}
}

function chatPreviewText(m){
  if(!m)return "Say hello to everyone";
  var who=m.name===selected?dn(m.name):(m.name===CHAT_BOT?"Bot":dn(m.name));
  var t=m.text||(m.type==="photo"?"Photo":m.type==="gif"?"GIF":m.type==="video"?"Video":m.type==="voice"?"Voice message":m.type==="sticker"?"Sticker":"Message");
  return who+": "+String(t).slice(0,70);
}
function renderChatList(body,msgs){
  document.body.classList.remove("chat-conv");
  var groupMsgs=msgs.filter(function(m){return chatInThread(m,"group")});
  var botMsgs=msgs.filter(function(m){return chatInThread(m,"bot")});
  var last=groupMsgs.length?groupMsgs[groupMsgs.length-1]:null;
  var lastBot=botMsgs.length?botMsgs[botMsgs.length-1]:null;
  var unread=chatThreadUnread("group").length;
  var unreadBot=chatThreadUnread("bot").length;
  var q=chatListSearch.toLowerCase();
  var cards=[
    {id:"group",name:"Flat chat",prev:chatPreviewText(last),time:last?chatTimeLbl(last.at):"",badge:unread,bot:false},
    {id:"bot",name:"FlatRota Bot",prev:lastBot?chatPreviewText(lastBot):"Private chat — duty, menu, reminder poochho",time:lastBot?chatTimeLbl(lastBot.at):"",badge:unreadBot,bot:true}
  ].filter(function(c){return !q||c.name.toLowerCase().indexOf(q)!==-1||c.prev.toLowerCase().indexOf(q)!==-1});
  var anyActive=PEOPLE.some(function(p){return presenceActive(p)&&p!==selected});
  var html='<div class="nina-home">'
    +'<div class="nina-top"><div><p class="nina-hello">Hello, '+esc(dn(selected))+'</p>'
    +'<h2 class="nina-title">Let\'s Stay <em>Connected</em></h2></div>'
    +'<button type="button" class="nina-me" id="ninaMe" aria-label="Active now"><i>'+esc(dn(selected).charAt(0))+'</i><span class="presence-dot on"></span></button></div>'
    +'<div class="nina-search"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>'
    +'<input id="ninaSearch" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Search" aria-label="Search chats" value="'+esc(chatListSearch)+'">'
    +(chatListSearch?'<button type="button" id="ninaSearchClear" aria-label="Clear search">×</button>':"")+'</div>'
    +'<div class="nina-stories" aria-label="Flat members">'
    +PEOPLE.map(function(p){
        return '<button type="button" class="nina-story'+(isLeft(p)?" left":"")+'" data-nina-member="'+esc(p)+'"'+(isLeft(p)?' disabled':"")+' style="--mc:var(--'+p.toLowerCase()+'-dot)" aria-label="'+esc(dn(p))+', '+esc(presenceLabel(p))+'"><span class="mring"><span class="mav">'+esc(dn(p).charAt(0))+'</span><span class="presence-dot'+(presenceActive(p)?" on":"")+'" data-presence-dot="'+esc(p)+'"></span></span><span class="mname">'+esc(dn(p))+'</span><span class="mstatus" data-presence-label="'+esc(p)+'">'+esc(isLeft(p)?"Left":presenceLabel(p))+'</span></button>'}).join("")
    +'<button type="button" class="nina-story" data-nina-member="flatrota" style="--mc:#0B3D2E" aria-label="FlatRota Bot, active"><span class="mring"><span class="mav">F</span><span class="presence-dot on"></span></span><span class="mname">Bot</span><span class="mstatus">@flatrota</span></button>'
    +'</div>'
    +'<div class="nina-sec"><b>Chats</b><span>'+esc(anyActive?"Flatmates active now":presenceHeaderText())+'</span></div>'
    +'<div class="nina-cards">'
    +(cards.length?cards.map(function(c){
        return '<button type="button" class="nina-card'+(c.bot?" bot":"")+'" data-nina-open="'+c.id+'" aria-label="Open '+esc(c.name)+'"><span class="cav"><i>'+(c.bot?"F":"⌂")+'</i><span class="presence-dot'+(c.bot||anyActive?" on":"")+'"'+(c.bot?"":' data-group-dot="1"')+'></span></span><span class="cmain"><span class="cname">'+esc(c.name)+'</span><span class="cprev" style="display:block">'+esc(c.prev)+'</span></span><span class="cmeta">'+(c.time?'<span class="ctime">'+esc(c.time)+'</span>':"")+(c.badge?'<span class="cbadge">'+c.badge+'</span>':"")+'</span></button>'}).join("")
      :'<div class="nina-empty">No chat matches the search.</div>')
    +'</div></div>';
  var old=document.getElementById("ninaSearch");var hadFocus=old&&document.activeElement===old;
  body.innerHTML=html;
  if(hadFocus){var sb=document.getElementById("ninaSearch");sb.focus();sb.setSelectionRange(sb.value.length,sb.value.length)}
  var search=document.getElementById("ninaSearch");
  if(search)search.addEventListener("input",debounce(function(){chatListSearch=cleanText(search.value,80);window.__chatSig="";renderChat(false)},160));
  var clear=document.getElementById("ninaSearchClear");
  if(clear)clear.addEventListener("click",function(){chatListSearch="";window.__chatSig="";renderChat(false)});
  body.querySelectorAll("[data-nina-open]").forEach(function(b){
    b.addEventListener("click",function(){
      chatOpenThread(b.getAttribute("data-nina-open")==="bot"?"bot":"group");
    });
  });
  body.querySelectorAll("[data-nina-member]").forEach(function(b){
    b.addEventListener("click",function(){
      var name=b.getAttribute("data-nina-member");
      if(name==="flatrota"){chatOpenThread("bot");return}
      chatOpenThread("group");
      var inp=document.getElementById("chatInput");
      if(inp&&name!==selected){inp.value="@"+name+" ";chatDraft=inp.value;inp.focus()}
    });
  });
  var pv=document.getElementById("profileView");if(pv)pv.scrollTop=0;
}
var __chatScrolling=false,__chatRenderQueued=null;
(function(){var pv=document.getElementById("profileView");if(!pv||pv.__ghostGuard)return;pv.__ghostGuard=1;var t=null;
 pv.addEventListener("scroll",function(){__chatScrolling=true;clearTimeout(t);t=setTimeout(function(){__chatScrolling=false;
  if(__chatRenderQueued!==null){var q=__chatRenderQueued;__chatRenderQueued=null;renderChat(q)}},180)},{passive:true})})();
function renderChat(scrollBottom){
  var body=document.getElementById("profileBody");
  if(!profileOpen||viewMode!=="chat"||!body)return;
  /* Never replace chat DOM mid-scroll: that is the double-paint ghost.
     Queue poll renders until scroll settles; user actions pass true. */
  if(__chatScrolling&&scrollBottom===false){__chatRenderQueued=false;return}
  document.querySelectorAll("body>.chat-composer").forEach(function(el){el.remove()});
  var msgs=chatAllMessages();
  var sig=chatScreen+"|"+chatThread+"|"+chatListSearch+"|"+msgs.length+"|"+(msgs.length?chatMsgKey(msgs[msgs.length-1]):"")+"|"+chatReactions.length+"|"+chatSearch+"|"+chatSearchFilter+"|"+chatReactFor+"|"+chatBotTyping+"|"+selected;
  if(scrollBottom===false&&window.__chatSig===sig&&document.getElementById("chatInput"))return;
  window.__chatSig=sig;
  if(chatScreen==="list"){renderChatList(body,msgs);return}
  document.body.classList.add("chat-conv");
  var isBotThread=chatThread==="bot";
  msgs=msgs.filter(function(m){return chatInThread(m,chatThread)});
  var _pv=document.getElementById("profileView");var nearBottom=_pv?(_pv.scrollTop+_pv.clientHeight>_pv.scrollHeight-420):true;
  var keepY=_pv?_pv.scrollTop:0;
  if(chatSearch){
    var q=chatSearch.toLowerCase();
    msgs=msgs.filter(function(m){return (m.text||"").toLowerCase().indexOf(q)!==-1||m.name.toLowerCase().indexOf(q)!==-1});
  }
  if(chatSearchFilter!=="all"){
    var fk={duties:/(bathroom|grocer|kitchen|duty|swap|away)/i,menu:/(menu|khana|dish|cook|food)/i,reminders:/(remind|yaad)/i}[chatSearchFilter];
    if(fk)msgs=msgs.filter(function(m){return fk.test(m.text||"")||(m.card&&fk.test(m.card.kicker||""))});
    if(chatSearchFilter==="media")msgs=msgs.filter(function(m){return m.url||m.type==="photo"||m.type==="gif"||m.type==="video"});
    if(chatSearchFilter==="saved"){
      var savedIds={};try{JSON.parse(localStorage.getItem("chatSaved_"+selected)||"[]").forEach(function(x){savedIds[x.uid]=1})}catch(e){}
      msgs=msgs.filter(function(m){return savedIds["id:"+m.id]||savedIds[chatMsgKey(m)]});
    }
  }
  var gearSvg='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var html='<div class="nina-conv-head"><button type="button" class="nina-back" id="ninaBack" aria-label="Back to chats">‹ Chats</button><span class="nina-conv-av"><i>'+(isBotThread?"F":"⌂")+'</i><span class="presence-dot on"></span></span><span class="nina-conv-main"><span class="nina-conv-name" style="display:block">'+(isBotThread?"FlatRota Bot":"Flat chat")+'</span><span class="nina-conv-sub" id="chatHeroSub" style="display:block"><b>'+esc(isBotThread?"Private chat · sirf aap aur Bot":presenceHeaderText())+'</b></span></span><span class="chat-hero-actions">'
    +'<button type="button" class="chat-tool-btn" id="chatRemindBtn" aria-label="Set a reminder"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></button>'
    +'<button type="button" class="chat-tool-btn" id="chatSettingsBtn" aria-label="Chat settings">'+gearSvg+'</button></span></div>'
    +'<div class="chat-searchwrap open'+((chatSearch||chatSearchFilter!=="all")?" has-q":"")+'" id="chatSearchWrap"><div class="chat-searchbar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input class="chat-search" id="chatSearch" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Search messages or people" aria-label="Search messages" value="'+esc(chatSearch)+'">'
    +(chatSearch?'<button type="button" class="chat-search-clear" id="chatSearchClear" aria-label="Clear search">×</button>':"")+'</div>'
    +'<div class="chat-search-filters" role="group" aria-label="Filter messages">'
    +[["all","All"],["duties","Duties"],["menu","Menu"],["reminders","Reminders"],["media","Media"],["saved","Saved"]].map(function(f){
        return '<button type="button" data-chat-filter="'+f[0]+'" class="'+(chatSearchFilter===f[0]?"on":"")+'" aria-pressed="'+(chatSearchFilter===f[0])+'">'+f[1]+'</button>'}).join("")
    +'</div></div>'
    +(isBotThread?"":'<div class="chat-members" aria-label="Flat members">'+PEOPLE.map(function(p){
        return '<button type="button" class="chat-member'+(isLeft(p)?" left":"")+'" data-chat-member="'+esc(p)+'"'+(isLeft(p)?' disabled aria-disabled="true"':"")+' style="--mc:var(--'+p.toLowerCase()+'-dot)" aria-label="'+(isLeft(p)?esc(dn(p))+" has left the flat":"Mention "+esc(dn(p))+" in a message, "+presenceLabel(p))+'"><span class="mring"><span class="mav">'+esc(dn(p).charAt(0))+'</span><span class="presence-dot'+(presenceActive(p)?" on":"")+'" data-presence-dot="'+esc(p)+'"></span></span><span class="mname">'+esc(dn(p))+(isLeft(p)?" · Left":"")+'</span><span class="mstatus" data-presence-label="'+esc(p)+'">'+esc(isLeft(p)?"Left the flat":presenceLabel(p))+'</span></button>'}).join("")
      +'</div>')
    +(isBotThread?chatPinnedHTML():"")+chatPinnedMsgHTML()
    +pushPromptHTML()
    +'<div class="chat-list" style="padding-bottom:0"><div class="chat-system">'+(isBotThread?"Private chat with FlatRota Bot — group me ye nahi dikhega.":"Flat chat is on — everyone in the flat can read and write here. Tap @ to mention someone.")+'</div>'
    +(isBotThread?chatBotWelcomeHTML():"")+'</div>';
  if(chatSearch&&!msgs.length){
    html+='<div class="chat-empty"><b>No message matches the search.</b>Try a different word, or clear the search box to see all messages again.</div>';
  }else if(!msgs.length){
    html+=isBotThread
      ?'<div class="chat-empty"><span class="ce-av">F</span><b>Bot se private baat karo.</b>Duty, menu, groceries, swap, away, reminder — sab yahi hoga, group me nahi dikhega. Try karo: <b>bathroom duty kiski hai</b> · <b>aaj ka menu</b>. Neeche wale chips se ek tap mein bhi chalega.</div>'
      :'<div class="chat-empty"><span class="ce-av">⌂</span><b>Flatmates ki chat hai ye.</b>Pehla message bhejo — sab flatmates yahi padhenge. Bot se baat karni ho toh peeche jaakar FlatRota Bot chat kholo.</div>';
  }else{
    html+='<div class="chat-list" id="chatList">';
    var lastDay="",uidSeen={};window.__chatUnreadShown=0;
    msgs.forEach(function(m){var k=chatMsgKey(m);uidSeen[k]=(uidSeen[k]||0)+1;m.__uid=m.id?("id:"+m.id):(k+"#"+uidSeen[k])});
    if(chatReactFor&&!msgs.some(function(m){return m.__uid===chatReactFor}))chatReactFor=null;
    msgs.forEach(function(m,mi){
      if(window.__chatUnreadSince&&m.at>window.__chatUnreadSince&&m.name!==selected&&!window.__chatUnreadShown){
        html+='<div class="chat-unread-divider">New messages</div>';window.__chatUnreadShown=1;
      }
      var day=chatDayLbl(m.at);
      var newDay=!!(day&&day!==lastDay);
      if(newDay){html+='<div class="chat-day">'+esc(day)+'</div>';lastDay=day}
      var isBot=m.name===CHAT_BOT;
      var mine=m.name===selected;
      var dot=isBot?"#0B3D2E":"var(--"+m.name.toLowerCase()+"-dot)";
      var mentionsMe=!mine&&(m.mentions||[]).indexOf(selected)!==-1;
      var showMedia=getPrefs().chatShowMedia||m.localUrl;
      var prev=msgs[mi-1],next=msgs[mi+1];
      var groupStart=newDay||!prev||prev.name!==m.name||(m.at-prev.at)>10*60*1000;
      var groupEnd=!next||next.name!==m.name||(next.at-m.at)>10*60*1000||chatDayLbl(next.at)!==day;
      var stamp='<span class="chat-stamp">'+esc(chatTimeLbl(m.at))
        +(mine?(m.pending?'<span class="chat-ticks sending" aria-label="Sending">◷</span>':'<span class="chat-ticks" aria-label="Sent">✓✓</span>'):"")+'</span>';
      var inner=(groupStart&&!mine?'<div class="chat-head"><span class="chat-who" style="color:'+dot+'">'+esc(isBot?"FlatRota Bot":dn(m.name))+'</span>'
        +(isBot?'<span class="chat-bot-badge">Bot</span>':"")+'</div>':"");
      if(m.replyTo)inner+='<div class="chat-quote"><b>'+esc(dn(m.replyTo.name||""))+'</b>'+esc(String(m.replyTo.text||"").slice(0,120))+'</div>';
      if(m.type==="sticker"&&chatSticker(m.sticker)){
        var st=chatSticker(m.sticker);
        inner+='<div class="chat-sticker" style="background:'+st.bg+'"><span class="st-ic">'+st.icon+'</span><span class="st-lb">'+esc(st.label)+'</span></div>';
      }else if((m.type==="gif"||m.type==="photo")&&(m.url||m.localUrl)){
        inner+=showMedia
          ?'<div class="chat-media"><a href="'+esc(safeUrl(m.url||m.localUrl))+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(safeUrl(m.localUrl||m.url))+'" alt="'+(m.type==="gif"?"GIF":"Photo")+' sent by '+esc(dn(m.name))+'"></a></div>'
          :'<button type="button" class="chat-file-card" data-chat-showmedia="1">🖼<span>Photo or GIF<small>Tap to load it</small></span></button>';
        if(m.text)inner+='<div class="chat-text">'+chatTextHTML(m.text)+'</div>';
      }else if(m.type==="video"&&(m.url||m.localUrl)){
        inner+=showMedia
          ?'<div class="chat-media"><video controls preload="metadata" src="'+esc(safeUrl(m.localUrl||m.url))+'"></video></div>'
          :'<button type="button" class="chat-file-card" data-chat-showmedia="1">🎬<span>Video<small>Tap to load it</small></span></button>';
        if(m.text)inner+='<div class="chat-text">'+chatTextHTML(m.text)+'</div>';
      }else if(m.type==="voice"&&(m.url||m.localUrl)){
        inner+='<div class="chat-voice"><button type="button" class="chat-voice-btn" data-voice-play="'+esc(safeUrl(m.localUrl||m.url))+'" aria-label="Play voice message">▶</button>'
          +'<div class="chat-voice-wave" aria-hidden="true">'+[8,14,20,12,18,9,16,22,11,15,8,13].map(function(h){return '<i style="height:'+h+'px"></i>'}).join("")+'</div><div class="chat-voice-track"><div class="chat-voice-fill"></div></div>'
          +'<span class="chat-voice-dur">'+esc(chatDurLbl(m.duration))+'</span></div>';
        if(m.text)inner+='<div class="chat-text">'+chatTextHTML(m.text)+'</div>';
      }else if(m.type==="file"&&m.url){
        inner+='<a class="chat-file-card" href="'+esc(m.url)+'" target="_blank" rel="noopener">📎<span>'+esc(m.fileName||"File")+'<small>Tap to download'+(m.fileSize?" · "+Math.max(1,Math.round(m.fileSize/1024))+" KB":"")+'</small></span></a>';
        if(m.text)inner+='<div class="chat-text">'+chatTextHTML(m.text)+'</div>';
      }else{
        inner+='<div class="chat-text">'+chatTextHTML(m.text)+'</div>';
        var lm=/https?:\/\/([^\s/]+)([^\s]*)/.exec(m.text||"");
        if(lm)inner+='<a class="chat-link-card" href="'+esc(lm[0])+'" target="_blank" rel="noopener"><b>'+esc(lm[1])+'</b><span>Tap to open link</span></a>';
      }
      if(m.card)inner+=botCardHTML(m.card,m.actions);
      inner+=stamp;
      if(!m.card&&m.actions&&m.actions.length){
        inner+='<div class="chat-actions">'+m.actions.map(function(a){
          return '<button type="button" data-bot-action="'+esc(a.id)+'">'+esc(a.label)+'</button>'}).join("")+'</div>';
      }
      var counts=chatReactionsFor(m);
      var myReact=chatMyReaction(m);
      var reactHtml=Object.keys(counts).length
        ?'<div class="chat-reactions">'+Object.keys(counts).map(function(e){
            var pop=chatReactPop&&chatReactPop.key===chatMsgKey(m)&&chatReactPop.emoji===e&&Date.now()-chatReactPop.at<900;
            return '<span class="'+(e===myReact?"mine-pill":"")+(pop?" pop":"")+'" data-react-pill="'+esc(e)+'">'+e+' '+counts[e]+'</span>'}).join("")+'</div>':"";
      var key=chatMsgKey(m),uid=m.__uid,menuOpen=chatReactFor===uid;
      html+='<div class="chat-row'+(mine?" mine":"")+(isBot?" bot":"")+(groupStart?" group-start":"")+(groupEnd?" group-end":"")+(m.pending?" chat-new":"")+(menuOpen?" menu-open":"")+'" data-chat-key="'+esc(uid)+'" data-chat-msgkey="'+esc(key)+'" data-chat-id="'+esc(m.id||"")+'" data-chat-name="'+esc(m.name)+'">'
        +(mine?"":(groupEnd?'<span class="chat-av" style="background:'+dot+'" aria-hidden="true">'+esc(isBot?"F":dn(m.name).charAt(0))+'</span>':'<span class="chat-av-spacer" aria-hidden="true"></span>'))
        +'<div class="chat-col"><div class="chat-bubble'+(mentionsMe?" mentions-me":"")+'">'+inner+'</div>'
        +reactHtml
        +(menuOpen?'<div class="chat-react-row" role="group" aria-label="Pick a reaction">'+["❤️","👍","😂","😮","😢","🙏","🔥"].map(function(e){
            return '<button type="button" class="'+(e===myReact?"picked":"")+'" data-chat-react="'+e+'" data-chat-target="'+esc(key)+'" data-chat-targetuid="'+esc(uid)+'" aria-label="React '+e+(e===myReact?' (tap again to remove)':'')+'" aria-pressed="'+(e===myReact)+'">'+e+'</button>'}).join("")+'</div>':"")
        +(menuOpen?'<div class="chat-action-menu" role="menu" aria-label="Message actions">'
          +'<button type="button" data-chat-reply="'+esc(m.name)+'|'+esc(String(m.text||m.type).slice(0,80))+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 17l-5-5 5-5"/><path d="M4 12h10a6 6 0 0 1 6 6v1"/></svg>Reply</button>'
          +(m.text?'<button type="button" data-chat-copy="'+esc(m.text)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</button>':"")
          +((mine||selected==="Admin")&&!isBot?'<button type="button" class="danger" data-chat-delete="'+esc(key)+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>Delete</button>':"")
          +'</div>':"")
        +'<div class="chat-msg-tools"><button type="button" class="chat-reply-btn" data-chat-reply="'+esc(m.name)+'|'+esc(String(m.text||m.type).slice(0,80))+'">Reply</button>'
        +'<button type="button" class="chat-reply-btn" data-chat-reactopen="'+esc(uid)+'">React</button></div>'
        +'</div></div>';
    });
    if(chatBotTyping)html+='<div class="chat-row bot group-start group-end"><span class="chat-av" style="background:#0B3D2E" aria-hidden="true">F</span><div class="chat-col"><div class="chat-bubble"><div class="chat-typing" aria-label="FlatRota Bot is typing"><i></i><i></i><i></i></div></div></div></div>';
    html+='</div>';
  }
  if(chatReactFor)html+='<div class="chat-menu-backdrop" id="chatMenuBackdrop" aria-hidden="true"></div>';
  html+='<button type="button" class="chat-jump" id="chatJump" aria-label="Jump to latest message" hidden>↓</button>';
  html+='<div class="chat-composer">'
    +(isBotThread?'<div class="chat-chips" id="chatChips">'
    +[["Duty","Who has bathroom duty?"],["Menu","What is today's menu?"],["Groceries","Who orders groceries?"],
       ["Swap","swap my bathroom duty"],["Away","mark me away"],["Reminder","my reminders dikhao"],
       ["Pichli duty","Mujhse pehle kisne bathroom saaf kia tha"]].map(function(q){
      return '<button type="button" data-bot-chip="'+esc(q[1])+'">'+esc(q[0])+'</button>'}).join("")
    +'</div>':"")
    +'<div id="chatPickerWrap"></div><div id="chatReplyWrap"></div><div id="chatPanelWrap"></div><div id="chatRecWrap"></div>'
    +'<div class="chat-composer-in"><div class="chat-input-wrap">'
    +(isBotThread?"":'<button type="button" class="chat-in-btn" id="chatStickerBtn" aria-label="Send a sticker or GIF"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></svg></button>')
    +'<textarea class="chat-input" id="chatInput" rows="1" maxlength="500" enterkeyhint="send" autocomplete="off" autocapitalize="sentences" spellcheck="true" placeholder="'+(isBotThread?"Ask FlatRota Bot…":"Message everyone…")+'" aria-label="'+(isBotThread?"Ask FlatRota Bot privately":"Write a message to everyone in the flat")+'">'+esc(chatDraft)+'</textarea>'
    +(isBotThread?"":'<button type="button" class="chat-in-btn" id="chatAttachBtn" aria-label="Send a photo, video or file"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></button>')
    +'</div>'
    +'<button type="button" class="chat-fab" id="chatFab" aria-label="Send message">'
    +'<svg class="ic-send" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M3.4 20.4 21.8 12 3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>'
    +'<svg class="ic-mic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>'
    +'</button>'
    +(getPrefs().chatVoice?'<button type="button" id="chatMicBtn" hidden aria-hidden="true" tabindex="-1"></button>':"")
    +'</div>'
    +'<input type="file" id="chatFileInput" accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" hidden>'
    +'</div>';
  var oldInput=document.getElementById("chatInput");
  var hadFocus=oldInput&&document.activeElement===oldInput;
  if(oldInput)chatDraft=oldInput.value;
  var oldSearch=document.getElementById("chatSearch");
  var searchFocus=oldSearch&&document.activeElement===oldSearch;
  body.innerHTML=html;
  var _comps=body.querySelectorAll('.chat-composer');for(var _ci=1;_ci<_comps.length;_ci++)_comps[_ci].remove();
  chatBindComposer(body);
  var input=document.getElementById("chatInput");
  if(hadFocus&&input){input.focus();input.setSelectionRange(input.value.length,input.value.length)}
  if(searchFocus){var sb=document.getElementById("chatSearch");sb.focus();sb.setSelectionRange(sb.value.length,sb.value.length)}
  requestAnimationFrame(function(){var pv=document.getElementById("profileView");if(scrollBottom!==false||nearBottom){if(pv)pv.scrollTop=pv.scrollHeight}else if(pv)pv.scrollTop=keepY});
  chatPaintPanel();
}
function chatBindComposer(body){
  var input=document.getElementById("chatInput"),sendBtn=document.getElementById("chatFab");
  if(!input)return;
  input.value=chatDraft;
  function grow(){input.style.height="auto";input.style.height=Math.min(input.scrollHeight,120)+"px";
    var has=!!input.value.trim();
    if(sendBtn){sendBtn.classList.toggle("has-text",has);
      sendBtn.setAttribute("aria-label",has?"Send message":(getPrefs().chatVoice?"Record a voice message":"Send message"))}}
  input.addEventListener("input",function(){chatDraft=input.value;grow();paintPicker()});
  input.addEventListener("click",paintPicker);
  input.addEventListener("keydown",function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendChat()}});
  if(sendBtn)sendBtn.addEventListener("click",function(){
    if(input.value.trim())sendChat();
    else if(getPrefs().chatVoice)chatStartRecording();
    else input.focus();
  });
  pushBindPrompt(body);
  var bd=document.getElementById("chatMenuBackdrop");
  if(bd)bd.addEventListener("click",chatCloseMenu);
  input.addEventListener("pointerdown",chatCloseMenu);
  var searchClear=document.getElementById("chatSearchClear");
  if(searchClear)searchClear.addEventListener("click",function(){chatSearch="";window.__chatSig="";renderChat(false)});
  body.querySelectorAll("[data-chat-member]").forEach(function(b){
    b.addEventListener("click",function(){
      var name=b.getAttribute("data-chat-member");
      if(name==="flatrota"){chatOpenThread("bot");return}
      if(name===selected){input.focus();return}
      input.value=(input.value?input.value.replace(/\s+$/,"")+" ":"")+"@"+name+" ";
      chatDraft=input.value;grow();input.focus();
      input.dispatchEvent(new Event("input",{bubbles:true}));
    });
  });
  grow();
  (function(){var comp=body.querySelector(".chat-composer");if(!comp)return;
    function measure(){document.documentElement.style.setProperty("--composer-h",comp.offsetHeight+"px");
      if(window.__chatViewportSync)window.__chatViewportSync()}
    measure();
    if(window.ResizeObserver){if(window.__compRO)window.__compRO.disconnect();
      window.__compRO=new ResizeObserver(measure);window.__compRO.observe(comp)}
  })();
  body.querySelectorAll("[data-chat-filter]").forEach(function(b){
    b.addEventListener("click",function(){chatSearchFilter=b.getAttribute("data-chat-filter");window.__chatSig="";renderChat(false)});
  });
  var search=document.getElementById("chatSearch");
  if(search)search.addEventListener("input",debounce(function(){chatSearch=cleanText(search.value,80);renderChat(false)},160));
  var backBtn=document.getElementById("ninaBack");
  if(backBtn)backBtn.addEventListener("click",function(){chatScreen="list";window.__chatListEntered=0;window.__chatSig="";renderChat(true)});
  var setBtn=document.getElementById("chatSettingsBtn");
  if(setBtn)setBtn.addEventListener("click",openChatSettings);
  var remBtn=document.getElementById("chatRemindBtn");
  if(remBtn)remBtn.addEventListener("click",function(){chatPanel=chatPanel==="reminder"?"":"reminder";chatPaintPanel()});
  var micBtn=document.getElementById("chatMicBtn");
  if(micBtn)micBtn.addEventListener("click",chatStartRecording);
  body.querySelectorAll("[data-voice-play]").forEach(function(b){
    b.addEventListener("click",function(){chatPlayVoice(b)});
  });
  body.querySelectorAll("[data-bot-chip]").forEach(function(b){
    b.addEventListener("click",function(){chatAskBot(b.getAttribute("data-bot-chip"))});
  });
  body.querySelectorAll("[data-bot-action]").forEach(function(b){
    b.addEventListener("click",function(){chatBotAction(b.getAttribute("data-bot-action"))});
  });
  body.querySelectorAll("[data-chat-showmedia]").forEach(function(b){
    b.addEventListener("click",function(){setPref("chatShowMedia",true);renderChat(false)});
  });
  body.querySelectorAll("[data-chat-reply]").forEach(function(b){
    b.addEventListener("click",function(){
      var parts=b.getAttribute("data-chat-reply").split("|");
      chatReplyTo={name:parts[0],text:parts.slice(1).join("|")};
      chatReactFor=null;window.__chatSig="";renderChat(false);
      var inp2=document.getElementById("chatInput");if(inp2)inp2.focus();
    });
  });
  body.querySelectorAll("[data-chat-reactopen]").forEach(function(b){
    b.addEventListener("click",function(){
      var k=b.getAttribute("data-chat-reactopen");
      if(chatReactFor===k)chatCloseMenu();else chatOpenMenu(k);
    });
  });
  body.querySelectorAll("[data-chat-copy]").forEach(function(b){
    b.addEventListener("click",function(){
      var t=b.getAttribute("data-chat-copy");
      function done(){toast("Message copied ✓");chatReactFor=null;renderChat(false)}
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(t).then(done).catch(done);
      else{var ta=document.createElement("textarea");ta.value=t;document.body.appendChild(ta);ta.select();
        try{document.execCommand("copy")}catch(e){}ta.remove();done()}
    });
  });
  function chatStoredList(key){try{return JSON.parse(localStorage.getItem(key)||"[]")}catch(e){return[]}}
  function chatToggleStored(key,uid,label){
    var msg=chatAllMessages().filter(function(m){return m.__uid===uid||("id:"+m.id)===uid})[0];
    var list=chatStoredList(key),ix=-1;
    list.forEach(function(x,i){if(x.uid===uid)ix=i});
    if(ix!==-1){list.splice(ix,1);toast(label+" hataya")}
    else if(msg){list.push({uid:uid,name:msg.name,text:String(msg.text||msg.type||"").slice(0,140),at:msg.at});toast(label+" ho gaya ✓")}
    try{localStorage.setItem(key,JSON.stringify(list.slice(-20)))}catch(e){}
    chatReactFor=null;window.__chatSig="";renderChat(false);
  }
  body.querySelectorAll("[data-chat-pin]").forEach(function(b){
    b.addEventListener("click",function(){chatToggleStored("chatPinned_"+selected,b.getAttribute("data-chat-pin"),"Pin")});
  });
  body.querySelectorAll("[data-chat-save]").forEach(function(b){
    b.addEventListener("click",function(){chatToggleStored("chatSaved_"+selected,b.getAttribute("data-chat-save"),"Save")});
  });
  body.querySelectorAll("[data-chat-info]").forEach(function(b){
    b.addEventListener("click",function(){
      var parts=b.getAttribute("data-chat-info").split("|");
      toast(parts[0]+" · "+chatDayLbl(+parts[1])+" "+chatTimeLbl(+parts[1]));
      chatReactFor=null;renderChat(false);
    });
  });
  body.querySelectorAll("[data-chat-askbot]").forEach(function(b){
    b.addEventListener("click",function(){chatReactFor=null;chatAskBot(b.getAttribute("data-chat-askbot"))});
  });
  body.querySelectorAll("[data-chat-delete]").forEach(function(b){
    b.addEventListener("click",function(){chatDeleteFlow(b.getAttribute("data-chat-delete"))});
  });
  body.querySelectorAll(".chat-row").forEach(function(row){
    var timer=null,sx0=0,sy0=0;
    row.addEventListener("touchstart",function(e){
      sx0=e.touches[0].clientX;sy0=e.touches[0].clientY;
      timer=setTimeout(function(){chatOpenMenu(row.getAttribute("data-chat-key"));if(navigator.vibrate)navigator.vibrate(12)},450);
    },{passive:true});
    row.addEventListener("touchmove",function(e){
      if(Math.abs(e.touches[0].clientX-sx0)>10||Math.abs(e.touches[0].clientY-sy0)>10)clearTimeout(timer);
    },{passive:true});
    ["touchend","touchcancel"].forEach(function(ev){row.addEventListener(ev,function(){clearTimeout(timer)},{passive:true})});
    row.addEventListener("contextmenu",function(e){e.preventDefault();chatOpenMenu(row.getAttribute("data-chat-key"))});
  });
  body.querySelectorAll("[data-chat-react]").forEach(function(b){
    b.addEventListener("click",function(){chatSendReaction(b.getAttribute("data-chat-target"),b.getAttribute("data-chat-react"),b.getAttribute("data-chat-targetuid"))});
  });
  function paintReplyBar(){
    var wrap=document.getElementById("chatReplyWrap");if(!wrap)return;
    if(!chatReplyTo){wrap.innerHTML="";return}
    wrap.innerHTML='<div class="chat-replybar"><span>Replying to <b>'+esc(dn(chatReplyTo.name))+'</b>: '+esc(chatReplyTo.text)+'</span><button type="button" id="chatReplyCancel" aria-label="Cancel reply">×</button></div>';
    document.getElementById("chatReplyCancel").addEventListener("click",function(){chatReplyTo=null;paintReplyBar();input.focus()});
  }
  paintReplyBar();
  function paintPicker(){
    var wrap=document.getElementById("chatPickerWrap");if(!wrap)return;
    var upto=input.value.slice(0,input.selectionStart||input.value.length);
    var m=/@([A-Za-z]*)$/.exec(upto);
    if(!m){wrap.innerHTML="";return}
    var q=m[1].toLowerCase();
    var names=PEOPLE.filter(function(p){return p!==selected&&!isLeft(p)&&p.toLowerCase().indexOf(q)===0})
      .map(function(p){return{name:p,label:dn(p),initial:dn(p).charAt(0),dot:"var(--"+p.toLowerCase()+"-dot)"}});
    if(chatThread!=="group"&&"flatrota".indexOf(q)===0)names.push({name:"flatrota",label:"FlatRota Bot — ask about duties",initial:"F",dot:"#0B3D2E"});
    if(!names.length){wrap.innerHTML="";return}
    wrap.innerHTML='<div class="chat-picker" role="listbox" aria-label="Mention a flatmate">'
      +names.map(function(n){return '<button type="button" data-mention="'+esc(n.name)+'"><span class="chat-av" style="background:'+n.dot+'">'+esc(n.initial)+'</span>'+esc(n.label)+'</button>'}).join("")
      +'</div>';
    wrap.querySelectorAll("[data-mention]").forEach(function(b){
      b.addEventListener("click",function(){
        var name=b.getAttribute("data-mention");
        var pos=input.selectionStart||input.value.length;
        var before=input.value.slice(0,pos).replace(/@([A-Za-z]*)$/,"@"+name+" ");
        input.value=before+input.value.slice(pos);
        chatDraft=input.value;wrap.innerHTML="";grow();input.focus();
        input.setSelectionRange(before.length,before.length);
      });
    });
  }
  var stickerBtn=document.getElementById("chatStickerBtn");
  if(stickerBtn)stickerBtn.addEventListener("click",function(){
    chatPanel=chatPanel==="stickers"?"":"stickers";chatPaintPanel();
    if(chatPanel==="stickers"&&chatGifTab==="gifs"&&!chatGifResults.length)chatLoadGifs("");
  });
  var attachBtn=document.getElementById("chatAttachBtn"),fileInput=document.getElementById("chatFileInput");
  if(attachBtn&&fileInput){
    attachBtn.addEventListener("click",function(){fileInput.click()});
    fileInput.addEventListener("change",function(){
      if(fileInput.files&&fileInput.files[0])chatUploadFile(fileInput.files[0]);
      fileInput.value="";
    });
  }
  var jump=document.getElementById("chatJump"),pvJ=document.getElementById("profileView");
  if(jump&&pvJ){
    jump.addEventListener("click",function(){pvJ.scrollTo({top:pvJ.scrollHeight,behavior:"smooth"})});
    var onScroll=function(){
      var j=document.getElementById("chatJump");if(!j)return;
      j.hidden=!(profileOpen&&viewMode==="chat")||(pvJ.scrollTop+pvJ.clientHeight>pvJ.scrollHeight-500);
    };
    if(!pvJ.__jumpBound){pvJ.__jumpBound=1;pvJ.addEventListener("scroll",onScroll,{passive:true})}
    onScroll();
  }
}
function chatPaintPanel(){
  var wrap=document.getElementById("chatPanelWrap");if(!wrap)return;
  if(chatPanel==="reminder"){chatPaintReminderPanel(wrap);return}
  if(chatPanel!=="stickers"){wrap.innerHTML="";return}
  var html='<div class="chat-panel"><div class="chat-tabs">'
    +'<button type="button" data-giftab="stickers" class="'+(chatGifTab==="stickers"?"on":"")+'">Stickers</button>'
    +'<button type="button" data-giftab="gifs" class="'+(chatGifTab==="gifs"?"on":"")+'">GIFs</button>'
    +'<button type="button" data-giftab="link" class="'+(chatGifTab==="link"?"on":"")+'">GIF link</button></div>';
  if(chatGifTab==="stickers"){
    html+='<div class="sticker-grid">'+CHAT_STICKERS.map(function(st){
      return '<button type="button" class="sticker-cell" data-sticker="'+st.id+'" style="background:'+st.bg+'" aria-label="Send '+esc(st.label)+' sticker"><span class="st-ic">'+st.icon+'</span><span class="st-lb">'+esc(st.label)+'</span></button>'}).join("")+'</div>';
  }else if(chatGifTab==="gifs"){
    html+='<div class="gif-search-row"><input id="gifSearchInput" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="Search GIFs, like happy or party…" aria-label="Search GIFs"><button type="button" id="gifSearchBtn">Search</button></div>';
    if(chatGifBusy)html+='<p style="color:var(--muted);font-weight:650;font-size:13.5px">Loading GIFs…</p>';
    else if(!chatGifResults.length)html+='<p style="color:var(--muted);font-weight:650;font-size:13.5px">No GIFs loaded. Check internet connection and tap Search again.</p>';
    else html+='<div class="gif-grid">'+chatGifResults.map(function(g,i){
      return '<button type="button" data-gif="'+i+'" aria-label="Send this GIF"><img loading="lazy" src="'+esc(g.preview)+'" alt=""></button>'}).join("")+'</div>'
      +'<p style="color:var(--muted);font-size:11.5px;font-weight:650;margin:8px 2px 0">GIFs by GifSnap.</p>';
  }else{
    html+='<p style="color:var(--ink2);font-weight:650;font-size:13.5px;line-height:1.5">Paste a GIF link from any app and it will show here as a GIF.</p>'
      +'<div class="gif-search-row"><input id="gifLinkInput" type="url" placeholder="Paste GIF link here…" aria-label="Paste GIF link"><button type="button" id="gifLinkBtn">Send GIF</button></div>';
  }
  html+='</div>';
  wrap.innerHTML=html;
  wrap.querySelectorAll("[data-giftab]").forEach(function(b){
    b.addEventListener("click",function(){
      chatGifTab=b.getAttribute("data-giftab");chatPaintPanel();
      if(chatGifTab==="gifs"&&!chatGifResults.length)chatLoadGifs("");
    });
  });
  wrap.querySelectorAll("[data-sticker]").forEach(function(b){
    b.addEventListener("click",function(){chatSendPayload({type:"sticker",sticker:b.getAttribute("data-sticker"),text:""});chatPanel="";chatPaintPanel()});
  });
  wrap.querySelectorAll("[data-gif]").forEach(function(b){
    b.addEventListener("click",function(){
      var g=chatGifResults[+b.getAttribute("data-gif")];if(!g)return;
      chatSendPayload({type:"gif",url:g.url,text:""});chatPanel="";chatPaintPanel();
    });
  });
  var gs=document.getElementById("gifSearchBtn"),gi=document.getElementById("gifSearchInput");
  if(gs&&gi){
    gs.addEventListener("click",function(){chatLoadGifs(gi.value.trim())});
    gi.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();chatLoadGifs(gi.value.trim())}});
  }
  var gl=document.getElementById("gifLinkBtn"),gli=document.getElementById("gifLinkInput");
  if(gl&&gli)gl.addEventListener("click",function(){
    var url=gli.value.trim();
    if(!/^https:\/\/[^\s]+$/i.test(url)){toast("That link does not look right — paste the full GIF link");return}
    chatSendPayload({type:"gif",url:url,text:""});chatPanel="";chatPaintPanel();
  });
}
function chatLoadGifs(q){
  chatGifBusy=true;chatPaintPanel();
  var url=q?"https://gifsnap.com/api/v1/gifs/search?q="+encodeURIComponent(q)+"&page=1&limit=18"
           :"https://gifsnap.com/api/v1/gifs/trending?page=1&limit=18";
  fetch(url).then(function(r){return r.json()}).then(function(j){
    chatGifResults=((j&&j.data)||[]).map(function(g){
      return{url:g.url,preview:g.preview_url||(g.animated_preview&&g.animated_preview.url)||g.url};
    }).filter(function(g){return g.url});
    chatGifBusy=false;chatPaintPanel();
  }).catch(function(){chatGifBusy=false;chatGifResults=[];chatPaintPanel();toast("GIFs could not load — check internet")});
}
function chatDeleteFlow(key){
  var parts=key.split("|");
  var target={name:parts[0],at:+parts[1],text:parts.slice(2).join("|")};
  var row=document.querySelector('[data-chat-msgkey="'+(window.CSS&&CSS.escape?CSS.escape:function(x){return String(x).replace(/[^a-zA-Z0-9_-]/g,"\\$&")})(key)+'"]');
  if(row&&row.getAttribute("data-chat-id"))target.id=row.getAttribute("data-chat-id");
  var modal=document.createElement("div");modal.className="chat-del-modal";
  modal.innerHTML='<div class="chat-del-card" role="alertdialog" aria-label="Delete message"><b>Delete this message?</b>'
    +'<p>It will be removed for everyone in the flat. Undo is available for a few seconds.</p>'
    +'<div class="row"><button type="button" data-del-cancel>Cancel</button><button type="button" class="danger" data-del-yes>Delete</button></div></div>';
  document.body.appendChild(modal);
  modal.querySelector("[data-del-cancel]").addEventListener("click",function(){modal.remove()});
  modal.addEventListener("click",function(e){if(e.target===modal)modal.remove()});
  modal.querySelector("[data-del-yes]").addEventListener("click",function(){
    modal.remove();chatReactFor=null;
    var localDel={};try{localDel=JSON.parse(localStorage.getItem("chatDeletedLocal")||"{}")}catch(e){}
    localDel[target.id||key]=1;
    try{localStorage.setItem("chatDeletedLocal",JSON.stringify(localDel))}catch(e){}
    window.__chatSig="";renderChat(false);
    var undone=false;
    var t=document.getElementById("toast");
    if(t){t.innerHTML='Message deleted &nbsp;<button type="button" id="chatDelUndo" style="background:none;border:0;color:#7DD3C8;font:inherit;font-weight:900;padding:4px">Undo</button>';
      t.classList.add("show");
      var ub=document.getElementById("chatDelUndo");
      if(ub)ub.addEventListener("click",function(){undone=true;
        delete localDel[target.id||key];
        try{localStorage.setItem("chatDeletedLocal",JSON.stringify(localDel))}catch(e){}
        t.classList.remove("show");window.__chatSig="";renderChat(false);toast("Message restored ✓")});
      clearTimeout(toastTimer);toastTimer=setTimeout(function(){if(!undone)t.classList.remove("show")},6000);}
    setTimeout(function(){
      if(undone)return;
      chatTransportSend(selected,{type:"delete",target:target,text:""})
        .then(function(){setTimeout(loadChat,4000)})
        .catch(function(){toast("Couldn't delete for everyone — check connection")});
    },6000);
  });
}
function chatSendPayload(payload){
  if(!selected)return;
  if(!payload.id)payload.id="m"+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
  payload.mentions=payload.mentions||chatMentionsIn(payload.text||"");
  /* Bot never enters the group: @flatrota typed in Flat chat moves the
     question to the private Bot chat instead. */
  if(!payload.thread){
    if(chatThread==="bot")payload.thread="bot";
    else if(payload.type==="text"&&payload.mentions.indexOf("flatrota")!==-1){
      payload.thread="bot";chatThread="bot";chatScreen="conv";
      toast("Bot group me nahi aata — Bot chat me bhej diya");
    }else payload.thread="group";
  }
  if(payload.thread==="bot"&&payload.type==="text"&&payload.mentions.indexOf("flatrota")===-1)
    payload.mentions.push("flatrota");
  payload.replyTo=payload.replyTo||chatReplyTo;chatReplyTo=null;
  var pend=chatPending();
  pend.push({id:payload.id,name:selected,type:payload.type,text:payload.text||"",mentions:payload.mentions,replyTo:payload.replyTo,
    url:payload.url||"",sticker:payload.sticker||"",actions:payload.actions||[],fileName:payload.fileName||"",fileSize:payload.fileSize||0,at:Date.now(),payload:payload,
    thread:payload.thread,botFor:payload.botFor||""});
  chatPendingSave(pend);
  chatSound("send");
  renderChat(true);
  chatTransportSend(selected,payload).then(function(){setTimeout(loadChat,4000)})
    .catch(function(){toast("Couldn't send — check connection")});
  if(payload.type==="text"&&payload.thread==="bot"){
    chatBotTyping=true;renderChat(true);
    setTimeout(function(){chatBotReply(payload.text)},900);
  }
  /* Group text: bot stays out completely, even if join pref is on. */
}
function sendChat(){
  var input=document.getElementById("chatInput");
  if(!input||!selected)return;
  var text=cleanText(input.value,500);
  if(text&&!rateOk("chatSend",12,10000)){toast("Thoda slow — ek saath bahut messages ja rahe hain");return}
  if(!text){input.focus();return}
  chatDraft="";input.value="";
  try{localStorage.setItem("chatBotWelcomed_"+selected,"1")}catch(e){}
  chatSendPayload({type:"text",text:text});
}
function chatAskBot(question){
  if(!selected)return;
  chatThread="bot";chatScreen="conv";
  try{localStorage.setItem("chatBotWelcomed_"+selected,"1")}catch(e){}
  chatSendPayload({type:"text",text:"@flatrota "+question,thread:"bot"});
}
function chatSendReaction(targetKey,emoji,targetUid){
  var parts=targetKey.split("|");
  var target={name:parts[0],at:+parts[1],text:parts.slice(2).join("|"),uid:targetUid||""};
  var counts=chatReactionsFor({name:target.name,at:target.at,text:target.text});
  chatReactFor=null;
  /* Tapping the same reaction again removes yours. */
  var mine=null;
  chatReactions.forEach(function(r){
    if(r.name===selected&&r.target&&(target.uid?r.target.uid===target.uid:(r.target.name===target.name&&r.target.at===target.at)))mine=r.emoji;
  });
  var sendEmoji=mine===emoji?"":emoji;
  chatReactions.push({name:selected,type:"reaction",target:target,emoji:sendEmoji,at:Date.now(),text:""});
  chatReactPop=sendEmoji?{key:targetKey,emoji:sendEmoji,at:Date.now()}:null;
  renderChat(false);
  if(sendEmoji&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
    var pill=document.querySelector('[data-chat-msgkey="'+(window.CSS&&CSS.escape?CSS.escape:function(x){return String(x).replace(/[^a-zA-Z0-9_-]/g,"\\$&")})(targetKey)+'"] [data-react-pill="'+sendEmoji+'"]');
    if(pill){var cols=["#C79A3B","#0B3D2E","#E4572E","#2E86AB","#F2C14E"];
      for(var i=0;i<10;i++){var d=document.createElement("i");d.className="react-burst";
        var ang=(i/10)*Math.PI*2,dist=26+Math.random()*16;
        d.style.setProperty("--bx",Math.cos(ang)*dist+"px");
        d.style.setProperty("--by",Math.sin(ang)*dist-8+"px");
        d.style.background=cols[i%cols.length];pill.appendChild(d);
        (function(el){setTimeout(function(){el.remove()},600)})(d);}}
  }
  chatTransportSend(selected,{type:"reaction",target:target,emoji:sendEmoji,text:""})
    .catch(function(){toast("Couldn't send reaction — check connection")});
}
function chatUploadFile(file){
  if(!selected||!file)return;
  var isImage=/^image\//.test(file.type),isVideo=/^video\//.test(file.type);
  if(file.size>25*1024*1024){toast("That file is too big. Please send a file under 25 MB.");return}
  var localUrl=URL.createObjectURL(file);
  var temp={name:selected,type:isImage?"photo":isVideo?"video":"file",text:"",mentions:[],replyTo:null,thread:chatThread,
    url:"",localUrl:isImage||isVideo?localUrl:"",sticker:"",actions:[],fileName:file.name,fileSize:file.size,at:Date.now(),pending:true};
  chatPendingMedia.push(temp);renderChat(true);
  function done(url){
    chatPendingMedia=chatPendingMedia.filter(function(p){return p!==temp});
    chatSendPayload({type:temp.type,url:url,text:"",fileName:file.name,fileSize:file.size});
  }
  function fail(){
    chatPendingMedia=chatPendingMedia.filter(function(p){return p!==temp});
    renderChat(false);
    toast("Upload failed — check internet and try again");
  }
  function upload(blob,name){
    var fd=new FormData();fd.append("file",blob,name);
    fetch("https://tmpfiles.org/api/v1/upload",{method:"POST",body:fd})
      .then(function(r){return r.json()})
      .then(function(j){
        var page=j&&j.data&&j.data.url;
        if(!page)throw new Error("no url");
        done(page.replace("tmpfiles.org/","tmpfiles.org/dl/"));
      }).catch(fail);
  }
  if(isImage){
    var q=getPrefs().chatPhotoQuality;
    var maxDim=q==="saver"?800:q==="high"?1920:1280;
    var quality=q==="saver"?0.7:q==="high"?0.9:0.82;
    var img=new Image();
    img.onload=function(){
      var scale=Math.min(1,maxDim/Math.max(img.width,img.height));
      var c=document.createElement("canvas");
      c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      c.toBlob(function(blob){
        if(blob&&blob.type==="image/webp"){upload(blob,"photo.webp")}
        else c.toBlob(function(b2){if(b2)upload(b2,"photo.jpg");else fail()},"image/jpeg",quality);
      },"image/webp",quality);
    };
    img.onerror=fail;
    img.src=localUrl;
  }else{
    upload(file,file.name);
  }
}
/* ===== FlatRota Bot — rule-based, answers from live app data ===== */
function chatBotDateLbl(d){return fmtDay(d)+" "+monthShort(d)}
var BOT_LINES={
 join:["Duty ki baat ho rahi hai, sahi jaankari ye hai:",
       "Is par sahi jaankari ye hai:"],
 pending:["","","Duty abhi pending hai, bathroom khud saaf nahi hoga 😄"],
 done:["Duty Done, dhanyavaad ✓","","Done ho gaya, shabash ✓"],
 menuMissing:["Menu abhi set nahi hai.","","Menu missing hai, cook ko bhi confusion hoga 😄"],
 away:["Away dates mein duty apne aap shift ho jayegi."],
 swap:["Dusre ki approval ke bina duty change nahi hogi."],
 praise:["Shabash ✓"],
 roast:["Duty late hai, par main gussa nahi hu… bas thoda sa disappointed hu 😄"]
};
function botLine(kind){
  var arr=BOT_LINES[kind]||[""];if(!arr.length)return"";
  var seed=new Date().getDate()+(selected?selected.length:0)+chatRows.length;
  return arr[seed%arr.length];
}
function chatMyNextDuty(task){
  for(var k=1;k<weeks.length;k++){
    var wk=mergedWeek(weeks[k]);
    if(task==="Bathroom"&&wk.bath===selected&&(wk.bathStatus||"Pending")==="Pending")
      return{task:"Bathroom",date:bathDutyDate(wk),monday:wk.monday};
    if(task==="Groceries"&&wk.groc===selected&&(wk.grocStatus||"Pending")==="Pending")
      return{task:"Groceries",date:addDays(wk.monday,-1),monday:wk.monday};
  }
  if(task==="Kitchen"){var kd=kitchenDuty();if(kd&&kd.person===selected&&!kd.done)return{task:"Kitchen",date:kd.date,monday:curMon}}
  return null;
}
function chatParseDateWords(q){
  var months={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
  var dates=[];
  var re=/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g,m;
  while((m=re.exec(q))!==null){
    var d=new Date(Date.UTC(now.date.getUTCFullYear(),months[m[2]],+m[1]));
    if(d.getTime()<now.date.getTime()-30*86400000)d=new Date(Date.UTC(now.date.getUTCFullYear()+1,months[m[2]],+m[1]));
    dates.push(d);
  }
  if(/tomorrow|kal/.test(q))dates.push(addDays(now.date,1));
  else if(/today|aaj/.test(q))dates.push(now.date);
  var days={sunday:0,monday:1,tuesday:2,wednesday:3,thursday:4,friday:5,saturday:6};
  Object.keys(days).forEach(function(dn2){
    if(new RegExp("\\b"+dn2+"\\b").test(q)&&!dates.length){
      var diff=(days[dn2]-now.dow+7)%7;if(diff===0)diff=7;
      dates.push(addDays(now.date,diff));
    }
  });
  return dates;
}

/* Bot history intent (Yash 24 Dec: "Mujhse pehle kisne bathroom saaf kia
   tha" must answer the PREVIOUS Done duty, not the upcoming one).
   Past words win over duty keywords; card shows previous + next. */
function chatBotPastIntent(q){
  return /(pehle|pichl|last time|last baar|previous|history|kisne|who did|who cleaned|who ordered|who cooked|hua tha|kiya tha|kia tha|kara tha|kar diya tha|banaya tha|layi thi|laya tha|tha\?|thi\?|guzr|beeta|purana|purani|earlier|before me|before this)/.test(q);
}
function chatBotNextIntent(q){
  return /(next|agli|agla|agle|kab|baari|bari|turn|upcoming|aane|who has|whose|kis ki|kiski|kaun karega|kaun layega|will do|will clean)/.test(q);
}
function chatBotWeekCandidates(){
  var seen={},out=[];
  weeks.forEach(function(wk){seen[wk.monday.getTime()]=1;out.push(mergedWeek(wk))});
  Object.keys(liveByMonday).forEach(function(k){
    if(seen[k])return;seen[k]=1;
    var mon=new Date(+k);var live=liveByMonday[k];
    out.push({monday:mon,groc:live.groc||grocFor(mon),grocStatus:live.grocStatus,menu:live.menu,
      bath:live.bath||bathFor(mon),bathStatus:live.bathStatus,bathDate:live.bathDate||null});
  });
  return out.sort(function(a,b){return a.monday-b.monday});
}
function chatBotPrevDuty(task){
  var cands=chatBotWeekCandidates(),best=null,bestAny=null;
  cands.forEach(function(wk){
    var person,date,status;
    if(task==="Bathroom"){person=wk.bath;date=bathDutyDate(wk);status=wk.bathStatus||"Pending"}
    else{person=wk.groc;date=addDays(wk.monday,-1);status=wk.grocStatus||"Pending"}
    if(!person||date.getTime()>now.date.getTime())return;
    var rec={person:person,date:date,status:status,monday:wk.monday};
    if(!bestAny||date>bestAny.date)bestAny=rec;
    if(status==="Done"&&(!best||date>best.date))best=rec;
  });
  return best||bestAny;
}
function chatBotPrevMenu(){
  var cands=chatBotWeekCandidates(),best=null;
  cands.forEach(function(wk){
    if(wk.monday.getTime()>=curMon.getTime())return;
    if(wk.menu&&wk.menu.some(function(x){return x}))best=wk;
  });
  return best;
}
function chatBotKitchenForMonth(y,m){
  var people=kitchenPeople.filter(function(x){return PEOPLE.indexOf(x)!==-1});
  if(!kitchenEnabled||!people.length)return null;
  var d=new Date(Date.UTC(y,m+1,0));while(d.getUTCDay()!==0)d=addDays(d,-1);
  var idx=((y-2026)*12+(m-11))%people.length;if(idx<0)idx+=people.length;
  var key=y+"-"+(m+1);
  return{person:people[idx],date:d,monthKey:key,done:kitchenDoneMonth===key};
}
function chatBotHistoryAnswer(q,who,w,nw){
  var askNext=chatBotNextIntent(q);
  if(/bathroom|clean|saaf/.test(q)){
    var prev=chatBotPrevDuty("Bathroom"),bd=bathDutyDate(w);
    if(!prev)return{text:"Pichli bathroom duty ka record abhi data mein nahi hai sir, jhooth nahi bolunga 😄",actions:[{id:"open-history",label:"Open History"}]};
    return{text:"Tumse pehle "+dn(prev.person)+" ne bathroom saaf kiya tha "+chatBotDateLbl(prev.date)+" ko"+(prev.status==="Done"?" — Done ✓":" — status "+prev.status+" tha")+". "+(askNext?"Aur agli baari "+dn(w.bath)+" ki hai "+chatBotDateLbl(bd)+" ko.":"Ab agli baari "+dn(w.bath)+" ki hai "+chatBotDateLbl(bd)+" ko, taiyaar raho 😄"),
      card:{kicker:"Bathroom duty — previous",title:dn(prev.person)+" — "+chatBotDateLbl(prev.date),rows:[
        {label:"Previous",value:dn(prev.person)+" · "+chatBotDateLbl(prev.date)+" · "+prev.status},
        {label:"Next",value:dn(w.bath)+" · "+chatBotDateLbl(bd)+" · "+(w.bathStatus||"Pending")},
        {label:"After that",value:dn(nw.bath)+" · "+chatBotDateLbl(bathDutyDate(nw))}]},
      actions:[{id:"open-history",label:"Open History"},{id:"open-home",label:"Open Home"}]};
  }
  if(/grocer|order|sabzi|rashan/.test(q)){
    var gp=chatBotPrevDuty("Groceries");
    if(!gp)return{text:"Pichli groceries ka record abhi data mein nahi hai sir 😄",actions:[{id:"open-history",label:"Open History"}]};
    return{text:"Pichli baar groceries "+dn(gp.person)+" laya tha "+chatBotDateLbl(gp.date)+" ko"+(gp.status==="Done"?" — Done ✓":" — status "+gp.status+" tha")+". Agli baari "+dn(nw.groc)+" ki hai "+chatBotDateLbl(addDays(nw.monday,-1))+" ko.",
      card:{kicker:"Groceries duty — previous",title:dn(gp.person)+" — "+chatBotDateLbl(gp.date),rows:[
        {label:"Previous",value:dn(gp.person)+" · "+chatBotDateLbl(gp.date)+" · "+gp.status},
        {label:"This week",value:dn(w.groc)+" · "+chatBotDateLbl(addDays(w.monday,-1))+" · "+(w.grocStatus||"Pending")},
        {label:"Next",value:dn(nw.groc)+" · "+chatBotDateLbl(addDays(nw.monday,-1))}]},
      actions:[{id:"open-history",label:"Open History"},{id:"open-menu",label:"Open Food"}]};
  }
  if(/kitchen/.test(q)){
    var kd=kitchenDuty();
    if(!kd)return{text:"Kitchen duty is flat mein off hai sir.",actions:[{id:"open-home",label:"Open Home"}]};
    var y=kd.date.getUTCFullYear(),m=kd.date.getUTCMonth()-1;if(m<0){m=11;y--}
    var pk=chatBotKitchenForMonth(y,m);
    if(!pk)return{text:"Pichli kitchen duty ka record nahi mila sir 😄",actions:[{id:"open-history",label:"Open History"}]};
    return{text:"Pichli baar kitchen "+dn(pk.person)+" ne organise kiya tha "+chatBotDateLbl(pk.date)+" ko. Agli baari "+dn(kd.person)+" ki hai "+chatBotDateLbl(kd.date)+" ko.",
      card:{kicker:"Kitchen duty — previous",title:dn(pk.person)+" — "+chatBotDateLbl(pk.date),rows:[
        {label:"Previous",value:dn(pk.person)+" · "+chatBotDateLbl(pk.date)},
        {label:"Next",value:dn(kd.person)+" · "+chatBotDateLbl(kd.date)+" · "+(kd.done?"Done":"Pending")}]},
      actions:[{id:"open-history",label:"Open History"},{id:"open-home",label:"Open Home"}]};
  }
  if(/menu|food|khana|dish|cook/.test(q)){
    var pm=chatBotPrevMenu();
    if(!pm)return{text:"Pichle hafte ka menu record mein nahi hai sir, andaza nahi lagaunga 😄",actions:[{id:"open-menu",label:"Open Food"}]};
    var dishes=pm.menu.filter(function(x){return x}).join(" · ");
    return{text:"Pichle hafte menu "+dn(pm.groc)+" ne banaya tha (week of "+chatBotDateLbl(pm.monday)+"): "+dishes+". Is hafte menu "+dn(w.groc)+" ka hai.",
      card:{kicker:"Menu — previous week",title:dn(pm.groc)+" — week of "+chatBotDateLbl(pm.monday),
        rows:DAYS.map(function(d,i){return{label:d.slice(0,3),value:pm.menu[i]||"not set"}})
          .concat([{label:"This week",value:dn(w.groc)}])},
      actions:[{id:"open-menu",label:"Open Food"},{id:"open-history",label:"Open History"}]};
  }
  return null;
}
/* ===== Bot general understanding (24 Dec 2026) =====
   Approach adapted from NLP.js (axa-group/nlp.js, MIT): intent
   classification trained on example utterances + entity extraction.
   The actual library was not bundled: its minimal browser bundle is
   ~111KB plus an English model that does not know Hinglish, which
   would slow this single-file premium app. This local engine does
   the same job customized for Flat Rota in a few KB: synonym
   canonicalisation, fuzzy (edit-distance) typo tolerance, Naive
   Bayes intent scoring, entity extraction (duty/person), and a
   confidence threshold below which the bot asks with chips instead
   of guessing. See rota/backend/BOT-NLP.md. */
var BOT_SYNONYMS={
  washroom:"bathroom",toilet:"bathroom",latrine:"bathroom",nahana:"bathroom",
  ration:"groceries",kirana:"groceries",saman:"groceries",saaman:"groceries",sabzi:"groceries",
  khana:"menu",bhojan:"menu",dish:"menu",food:"menu",dinner:"menu",lunch:"menu",
  bartan:"kitchen",rasoi:"kitchen",
  baari:"turn",bari:"turn",turn:"turn",chance:"turn",
  kiski:"who",kiska:"who",kaun:"who",kon:"who",kisne:"who",
  kab:"when",kahan:"where",kaha:"where",kaise:"how",kyu:"why",
  badalna:"change",badalni:"change",badlo:"change",badal:"change",change:"change",edit:"change",theek:"change",sahi:"change",
  hatao:"delete",hata:"delete",remove:"delete",mitao:"delete",
  chhodna:"leave",chodna:"leave",nikalna:"leave",quit:"leave",
  awaz:"sound",awaaz:"sound",ghanti:"notification",naam:"name",
  tasveer:"wallpaper",background:"wallpaper",
  pichli:"past",pichla:"past",pehle:"past",purani:"past",purana:"past",
  agli:"next",agla:"next",aane:"next",upcoming:"next",
  saaf:"clean",safai:"clean",cleaning:"clean",
  layega:"bring",laya:"bring",lane:"bring",order:"bring",
  setting:"setting",setiing:"setting",seeting:"setting",seting:"setting",
  menue:"menu",bathrom:"bathroom",groceris:"groceries",profil:"profile",
  acount:"account",delet:"delete",notifcation:"notification",wallpapr:"wallpaper",
  kithen:"kitchen",remider:"reminder",optoin:"option"
};
function botCanon(q){
  return q.toLowerCase().replace(/@flatrota/g,"").replace(/[^a-z0-9\s]/g," ")
    .split(/\s+/).filter(Boolean).map(function(w){return BOT_SYNONYMS[w]||w});
}
function botEdit(a,b){
  if(Math.abs(a.length-b.length)>2)return 99;
  var dp=[];for(var i=0;i<=a.length;i++){dp[i]=[i]}
  for(var j=0;j<=b.length;j++)dp[0][j]=j;
  for(i=1;i<=a.length;i++)for(j=1;j<=b.length;j++)
    dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
  return dp[a.length][b.length];
}
var BOT_TRAIN=[
 ["duty.next",["bathroom turn who","bathroom clean when","who clean bathroom","bathroom duty who hai","washroom saaf turn kiski","toilet cleaning next who"]],
 ["duty.past",["past bathroom who clean","last bathroom who","previous turn who clean bathroom","bathroom past who kiya tha"]],
 ["groceries.next",["groceries who bring","ration who layega","groceries turn who","kirana who bring this week"]],
 ["groceries.past",["past groceries who bring","last ration who laya","previous groceries who"]],
 ["menu.today",["menu today what","aaj menu kya hai","khana today","food today what hai","dinner plan today"]],
 ["menu.edit",["menu change","menu setting option","menu edit where","khana change karna","menu badalna hai"]],
 ["kitchen.next",["kitchen turn when","rasoi duty who","kitchen organise who","bartan duty kab"]],
 ["delete.account",["delete profile","profile delete how","account delete karna","leave flat","flat leave how","app leave mujhe","profile hatao"]],
 ["settings.name",["name change","naam change karna","display name change","my name edit"]],
 ["settings.sound",["sound setting","awaz band karna","sound change option","chat sound off"]],
 ["settings.notification",["notification setting","alert band karna","notification on karna","ghanti setting"]],
 ["settings.wallpaper",["wallpaper change","chat background change","tasveer change chat"]],
 ["settings.theme",["dark theme","light theme change","theme setting"]],
 ["help",["help","how use app","option feature batao","guide dikhao","kya kar sakte ho"]],
 ["greeting",["hi","hello","namaste","hey bot"]],
 ["week",["week overview","saari duty batao","poora week hisaab","all duties this week"]]
];
var BOT_MODEL=null;
function botTrain(){
  if(BOT_MODEL)return BOT_MODEL;
  var vocab={},docs=[],counts={};
  BOT_TRAIN.forEach(function(t){
    counts[t[0]]={n:0,words:{},total:0};
    t[1].forEach(function(u){
      var toks=botCanon(u);docs.push(t[0]);counts[t[0]].n++;
      toks.forEach(function(w){vocab[w]=1;counts[t[0]].words[w]=(counts[t[0]].words[w]||0)+1;counts[t[0]].total++});
    });
  });
  BOT_MODEL={vocab:Object.keys(vocab),counts:counts,docs:docs.length};
  return BOT_MODEL;
}
function botClassify(question){
  var m=botTrain();
  var toks=botCanon(question).map(function(w){
    if(m.vocab.indexOf(w)!==-1)return w;
    /* fuzzy typo tolerance against known vocabulary */
    var best=null,bd=99;
    m.vocab.forEach(function(v){
      if(v.length<5)return;
      var d=botEdit(w,v);if(d<bd){bd=d;best=v}
    });
    var lim=w.length>=8?2:1;
    return (best&&bd<=lim)?best:w;
  });
  var scores=[];
  Object.keys(m.counts).forEach(function(intent){
    var c=m.counts[intent];
    var s=Math.log(c.n/m.docs);
    toks.forEach(function(w){
      if(m.vocab.indexOf(w)===-1)return;
      s+=Math.log(((c.words[w]||0)+1)/(c.total+m.vocab.length));
    });
    scores.push({intent:intent,score:s});
  });
  scores.sort(function(a,b){return b.score-a.score});
  var max=scores[0].score,sum=0;
  scores.forEach(function(x){sum+=Math.exp(x.score-max)});
  var conf=1/sum;
  /* entities */
  var joined=toks.join(" ");
  var entity={
    duty:/bathroom/.test(joined)?"Bathroom":/groceries/.test(joined)?"Groceries":/kitchen/.test(joined)?"Kitchen":/menu/.test(joined)?"Menu":null,
    past:/\bpast\b|last|previous|tha|thi/.test(joined),
    person:null
  };
  PEOPLE.forEach(function(p){if(joined.indexOf(p.toLowerCase())!==-1)entity.person=p});
  return{intent:scores[0].intent,confidence:conf,second:scores[1]?scores[1].intent:null,tokens:toks,entity:entity};
}
function chatBotNormalize(q){
  /* Real-user typo tolerance: fix common misspellings before intent
     matching so "setiing option for menu" works like "setting". */
  var map={setiing:"setting",seeting:"setting",seting:"setting",setings:"setting",
    optoin:"option",opiton:"option",delet:"delete",deleat:"delete",delte:"delete",
    profil:"profile",acount:"account",accout:"account",menue:"menu",mneu:"menu",
    bathrom:"bathroom",bathrooom:"bathroom",groceris:"groceries",grocerys:"groceries",grocry:"groceries",
    notifcation:"notification",notificaton:"notification",
    wallpapr:"wallpaper",walpaper:"wallpaper",badlna:"badalna",badl:"badal",
    kithen:"kitchen",kitchn:"kitchen",remider:"reminder",
    chhodna:"chhodna",chodna:"chhodna",chhod:"chhod",washroom:"bathroom",toilet:"bathroom",ration:"groceries",kirana:"groceries",saman:"groceries",saaman:"groceries",bartan:"kitchen",rasoi:"kitchen"};
  return q.replace(/[a-z]+/g,function(w){return map[w]||w});
}
function chatBotAnswer(question){
  var q=chatBotNormalize(question.toLowerCase().replace(/@flatrota/g,"").trim());
  var help={text:"Main FlatRota Bot hu. Mujhse pucho: bathroom duty kiski hai, mujhse pehle kisne saaf kia tha, groceries kaun layega, aaj ka menu kya hai, kitchen duty kab hai. Main kaam bhi kar sakta hu — swap request bhejna, away dates lagana, menu add karna, duty Done mark karna, reminder lagana. Bas @flatrota likh ke bolo. Main sirf tabhi jawab dunga jab @flatrota mention hoga.",
    actions:[{id:"open-menu",label:"Open Food"},{id:"open-swap",label:"Open Swap"},{id:"open-guide",label:"Show app guide"},{id:"open-chat-settings",label:"Chat settings"}]};
  if(!liveLoaded)return{text:"Ek second sir, latest flat data load ho raha hai. Thodi der mein phir puchna, galat jawab main deta nahi hu 😄",actions:[]};
  var w=mergedWeek(currentWeekData());
  var nw=mergedWeek(weeks[2]);
  function who(person){return person===selected?"Tum":dn(person)}
  var otherPerson=null;
  PEOPLE.forEach(function(p){if(p!==selected&&new RegExp("\\b"+p.toLowerCase()+"\\b").test(q))otherPerson=p});

  /* --- Direct-action intents first (real failures 24 Dec): never
     answer these with steps text or the generic intro. --- */
  if(/(delete|remove|hatao|hata do|mitana|mita do)/.test(q)&&/(profile|account|mera|my|me|mujhe)/.test(q)
     ||/(leave|quit|chhod|chod)/.test(q)&&/(flat|profile|account|app)/.test(q)
     ||/flat (chhod|chod)/.test(q)){
    return{text:"Profile delete karna hai sir? Button dabao, delete wala confirm seedha khul jayega. Wahan saaf likha hoga kya hoga — bina confirm kiye kuch delete nahi hoga, pakka.",
      actions:[{id:"open-delete-account",label:"Delete my account"}]};
  }
  if(/(menu|khana|bhojan)/.test(q)&&/(setting|option|edit|change|badal|kahan|kaha|where|open|kholo|\bset\b|\badd\b)/.test(q)
     &&!/(monday|tuesday|wednesday|thursday|friday|saturday)\s*[:\-]/.test(q)){
    return{text:"Menu yahi se badlo sir 👇 Button dabao, menu editor seedha khul jayega.",
      actions:[{id:"open-menu-editor",label:"Open menu editor"}]};
  }
  if(/(setting|option)/.test(q)&&/(name|naam)/.test(q)){
    return{text:"Naam editor seedha khol deta hu sir 👇",actions:[{id:"open-name-editor",label:"Change my name"}]};
  }

  /* Past/history questions first — "kisne kia tha" is a question,
     never a Done command, and never answered with upcoming duty. */
  if(chatBotPastIntent(q)&&/(bathroom|clean|saaf|grocer|order|sabzi|rashan|kitchen|menu|food|khana|dish|cook|duty)/.test(q)
     &&!/(swap|shift|exchange|mark me|remind)/.test(q)){
    var hist=chatBotHistoryAnswer(q,who,w,nw);
    if(hist)return hist;
  }
  /* Jokes / sarcasm context: play along, then offer real help. */
  if(/(joke|mazak|mazaak|funny|hasao|comedy)/.test(q)){
    return{text:"Ek joke suno sir 😄 Bathroom duty wala bola: main Sunday ko saaf karunga. Bot bola: ye line main har hafte sunta hu, recording laga du? 😄 Aur kuch puchna hai toh duty/menu bol do, sahi jawab dunga.",
      actions:[{id:"ask:"+encodeURIComponent("Who has bathroom duty?"),label:"Bathroom duty kiski hai?"},
               {id:"ask:"+encodeURIComponent("Mujhse pehle kisne bathroom saaf kia tha"),label:"Pichli bathroom duty"}]};
  }
  if(/(smart|bewakoof|galat|wrong|pagal|faltu|bakwaas|bekar)/.test(q)&&!/(bathroom|grocer|menu|kitchen|duty|setting|name|naam)/.test(q)){
    return{text:"Sorry sir, galti ho gayi ho toh maaf karna. Neeche se choose karo ya apna sawal dobara bolo, sahi jawab dunga.",
      actions:[{id:"ask:"+encodeURIComponent("Who has bathroom duty?"),label:"Bathroom duty"},
               {id:"ask:"+encodeURIComponent("Mujhse pehle kisne bathroom saaf kia tha"),label:"Pichli duty"},
               {id:"ask:"+encodeURIComponent("What is today's menu?"),label:"Aaj ka menu"}]};
  }

  /* --- Commands that change things (confirmation first, always) --- */
  if(/remind/.test(q)&&(/(remind me|remind @|reminder)/.test(q))){
    var rem=chatParseReminder(q,otherPerson);
    if(rem)return rem;
  }
  if(/my reminders?|mere reminders?|reminders? dikhao|list reminders?|reminders? list/.test(q)){
    var mine=chatActiveReminders().filter(function(r){return r.who===selected||r.by===selected});
    return{text:mine.length?"Tumhare reminders ye rahe, sir. Cancel karna hai toh chat settings mein My reminders se kar sakte ho."
      :"Abhi tumhara koi reminder nahi hai. Bolna ho toh aise bolo: @flatrota remind me tomorrow 10am to order groceries.",
      card:mine.length?{kicker:"My reminders",title:mine.length+" reminder"+(mine.length>1?"s":"")+" set",
        rows:mine.slice(0,6).map(function(r){return{label:dn(r.who),value:chatReminderLbl(r)}})}:null,
      actions:[{id:"open-chat-settings",label:"Chat settings"}]};
  }
  if(/poll/.test(q)){
    var pm=/poll[:\s]+(.+)/.exec(question.replace(/@flatrota/i,"").trim());
    var opts=pm?pm[1].split(/\/|\bvs\b|,/).map(function(x){return x.trim()}).filter(Boolean).slice(0,4):[];
    if(opts.length<2)return{text:"Poll aise banao sir: @flatrota poll: Aloo paratha / Poha / Upma — phir sab vote karenge 😄",
      actions:[{id:"ask:"+encodeURIComponent("poll: Aloo paratha / Poha / Upma"),label:"Dinner poll banao"}]};
    var pollId="poll"+Date.now().toString(36);
    return{text:"Poll shuru sir 🗳️ "+opts.join(" vs ")+" — apna vote tap karo, sabke vote live dikhenge.",
      card:{kicker:"Poll",title:opts.join("  vs  "),rows:opts.map(function(o,i){return{label:"Option "+(i+1),value:o}})},
      actions:opts.map(function(o,i){return{id:"exec:pollvote:"+pollId+":"+i+":"+selected,label:"Vote: "+o}})};
  }
  if(/grocery list|groceries list|rashan list/.test(q)){
    var gm=/(?:list)[:\s]+(.+)/.exec(question.replace(/@flatrota/i,"").trim());
    var items=gm?gm[1].split(/,|\n/).map(function(x){return x.trim()}).filter(Boolean).slice(0,20):[];
    if(!items.length)return{text:"Grocery list aise bhejo sir: @flatrota grocery list: doodh, ande, bread, tamatar — main card bana dunga, groceries wale ko saaf dikhega 🛒",
      actions:[{id:"ask:"+encodeURIComponent("Who orders groceries?"),label:"Groceries kiski duty hai?"}]};
    return{text:"Grocery list taiyaar sir 🛒 "+dn(w.groc)+" is hafte groceries layega, list uske saamne hai.",
      card:{kicker:"Grocery list",title:items.length+" items · "+dn(w.groc)+" layega",
        rows:items.map(function(it,i){return{label:String(i+1),value:it}})},
      actions:[{id:"open-menu",label:"Open Food"}]};
  }
  if(/(swap|shift|exchange)/.test(q)&&/(my|meri|mera|duty|bathroom|groceries|kitchen)/.test(q)){
    var task=/bathroom/.test(q)?"Bathroom":/groceries|grocery/.test(q)?"Groceries":/kitchen/.test(q)?"Kitchen":null;
    if(!task){
      return{text:"Kaunsi duty swap karni hai, sir? Ek choose karo, phir main request bhej dunga. Dusre ki approval ke bina kuch change nahi hoga, pakka.",
        actions:["Bathroom","Groceries","Kitchen"].map(function(t){
          return{id:"exec:swapask:"+t+":"+selected,label:"Swap my "+t.toLowerCase()+" duty"}})};
    }
    return chatBotSwapAsk(task,otherPerson);
  }
  if(/(away|bahar|ghar ja|travel|leave)/.test(q)&&/(mark|set|lagao|kar do|i am|main|me)/.test(q)){
    var dates=chatParseDateWords(q);
    if(!dates.length)return{text:"Away dates bata do sir, jaise: @flatrota mark me away from 27 Dec to 30 Dec. Phir main confirm karke laga dunga.",
      actions:[{id:"open-swap",label:"Open Swap"}]};
    var from=dates[0],to=dates[1]||dates[0];
    if(to.getTime()<from.getTime()){var tmp=from;from=to;to=tmp}
    return{text:"Confirm karo sir: tum "+chatBotDateLbl(from)+" se "+chatBotDateLbl(to)+" tak away rahoge. In dates mein tumhari duties next person ko shift ho jayengi, aur wapas aane par tumhari turn back milegi. "+botLine("away"),
      actions:[{id:"exec:away:"+isoDay(from)+":"+isoDay(to)+":"+selected,label:"Yes, mark me away"},{id:"exec:cancel",label:"Cancel"}]};
  }
  if(/menu/.test(q)&&/(add|set|change|lagao|banao|update)/.test(q)){
    var dishes=(w.menu||["","","","","",""]).slice();
    var found=false;
    DAYS.forEach(function(day,i){
      var re=new RegExp(day.slice(0,3)+"[a-z]*\\s*[:\\-]\\s*([^,;]+)","i");
      var mm=re.exec(question);
      if(mm){dishes[i]=mm[1].trim();found=true}
    });
    if(!found)return{text:"Menu aise bolo sir: @flatrota add menu Monday: dal roti, Tuesday: aloo gobhi. Main confirm karke save kar dunga.",
      actions:[{id:"open-menu",label:"Open Food"}]};
    return{text:"Confirm karo sir, is week ka menu ye set kar du?\n"+DAYS.map(function(d,i){return d.slice(0,3)+": "+(dishes[i]||"not set")}).join(" · "),
      actions:[{id:"exec:menu:"+encodeURIComponent(JSON.stringify(dishes))+":"+selected,label:"Yes, save this menu"},{id:"exec:cancel",label:"Cancel"}]};
  }
  if(/(done|ho gaya|kar diya|complete)/.test(q)&&/(bathroom|groceries|kitchen|duty)/.test(q)
     &&!/(kisne|kaun|who|kya|\?)/.test(q)){
    var dtask=/bathroom/.test(q)?"Bathroom":/groceries/.test(q)?"Groceries":"Kitchen";
    return{text:"Confirm karo sir: tumhari "+dtask.toLowerCase()+" duty Done mark kar du? "+botLine("praise"),
      actions:[{id:"exec:done:"+dtask+":"+selected,label:"Yes, mark Done"},{id:"exec:cancel",label:"Cancel"}]};
  }
  if(/remind/.test(q)&&otherPerson){
    return{text:"Confirm karo sir: "+dn(otherPerson)+" ko duty reminder bhej du? Ek din mein ek hi reminder jata hai, spam nahi hoga.",
      actions:[{id:"exec:remindduty:"+otherPerson+":"+selected,label:"Yes, remind "+dn(otherPerson)},{id:"exec:cancel",label:"Cancel"}]};
  }

  if(/week|overview|summary|poora|saari duty|all duties/.test(q)){
    return{text:"Ye raha is week ka pura hisaab, sir. Koi duty miss hui toh main yaad dila dunga 😄",
      card:{kicker:"Week overview",title:"Week of "+chatBotDateLbl(w.monday),rows:[
        {label:"Bathroom",value:dn(w.bath)+" · "+chatBotDateLbl(bathDutyDate(w))+" · "+(w.bathStatus||"Pending")},
        {label:"Groceries",value:dn(w.groc)+" · "+chatBotDateLbl(addDays(w.monday,-1))+" · "+(w.grocStatus||"Pending")},
        {label:"Menu by",value:dn(w.groc)},
        {label:"Next bathroom",value:dn(nw.bath)+" · "+chatBotDateLbl(bathDutyDate(nw))},
        {label:"Next groceries",value:dn(nw.groc)+" · "+chatBotDateLbl(addDays(nw.monday,-1))}]},
      actions:[{id:"open-home",label:"Open Home"},{id:"open-menu",label:"Open Food"}]};
  }
  /* --- Information questions (live data only) --- */
  if(/bathroom|clean/.test(q)){
    var bd=bathDutyDate(w);
    var line=(w.bathStatus||"Pending")==="Done"?botLine("done"):botLine("pending");
    return{text:who(w.bath)+" ko bathroom clean karna hai "+chatBotDateLbl(bd)+" ko. "+line,
      card:{kicker:"Bathroom duty",title:dn(w.bath)+" — "+chatBotDateLbl(bd),rows:[
        {label:"Person",value:dn(w.bath)},{label:"Date",value:chatBotDateLbl(bd)},
        {label:"Status",value:(w.bathStatus||"Pending")},
        {label:"Next turn",value:dn(nw.bath)+" · "+chatBotDateLbl(bathDutyDate(nw))}]},
      actions:(w.bath===selected?[{id:"exec:done:Bathroom:"+selected,label:"Mark done"}]
        :[{id:"exec:remindduty:"+w.bath+":"+selected,label:"Remind "+dn(w.bath)}])
        .concat([{id:"open-swap",label:"Swap or shift"},{id:"open-home",label:"Open Home"}])};
  }
  if(/grocer|order|sabzi|rashan/.test(q)){
    return{text:who(w.groc)+" groceries order karega "+chatBotDateLbl(addDays(w.monday,-1))+" ko.",
      card:{kicker:"Groceries duty",title:dn(w.groc)+" — "+chatBotDateLbl(addDays(w.monday,-1)),rows:[
        {label:"Person",value:dn(w.groc)},{label:"Order by",value:chatBotDateLbl(addDays(w.monday,-1))},
        {label:"For week of",value:chatBotDateLbl(w.monday)},{label:"Status",value:(w.grocStatus||"Pending")},
        {label:"Next turn",value:dn(nw.groc)+" · "+chatBotDateLbl(addDays(nw.monday,-1))}]},
      actions:(w.groc===selected?[{id:"exec:done:Groceries:"+selected,label:"Mark done"}]
        :[{id:"exec:remindduty:"+w.groc+":"+selected,label:"Remind "+dn(w.groc)}])
        .concat([{id:"open-menu",label:"Open Food"},{id:"open-swap",label:"Swap or shift"}])};
  }
  if(/menu|food|eat|dish|cook|khana/.test(q)){
    var menu=w.menu||[];
    var today=todayIdx<6?menu[todayIdx]:"";
    var weekTxt=DAYS.map(function(d,i){return d.slice(0,3)+": "+(menu[i]||"not set")}).join(" · ");
    var missing=!menu.some(function(x){return x});
    return{text:(todayIdx===6?"Aaj Sunday hai, cook ki chhutti hai.":today?"Aaj ka khana hai: "+today+".":"Aaj ka dish abhi set nahi hai. "+dn(w.groc)+" is week ka menu add karega. "+(missing?botLine("menuMissing"):"")),
      card:{kicker:"This week's menu",title:todayIdx<6&&today?DAYS[todayIdx]+": "+today:"Menu — week of "+chatBotDateLbl(w.monday),
        rows:DAYS.map(function(d,i){return{label:d.slice(0,3),value:menu[i]||"not set",today:i===todayIdx}})},
      actions:[{id:"open-menu",label:"Open Food"}]};
  }
  if(/kitchen/.test(q)){
    var kd=kitchenDuty();
    if(!kd)return{text:"Kitchen organising duty abhi is flat mein off hai sir.",actions:[{id:"open-home",label:"Open Home"}]};
    return{text:who(kd.person)+" kitchen organise karega "+chatBotDateLbl(kd.date)+" ko.",
      card:{kicker:"Kitchen duty",title:dn(kd.person)+" — "+chatBotDateLbl(kd.date),rows:[
        {label:"Person",value:dn(kd.person)},{label:"Date",value:chatBotDateLbl(kd.date)},
        {label:"Status",value:kd.done?"Done":"Pending"}]},
      actions:[{id:"open-home",label:"Open Home"}]};
  }
  if(/swap|shift|away|leave|travel/.test(q)){
    return{text:"Swap karna hai? Mujhe bolo: @flatrota swap my bathroom duty with Vishal. Main request bhej dunga, dusra Approve karega tabhi duty change hogi. Away ja rahe ho toh bolo: @flatrota mark me away from 27 Dec to 30 Dec. "+botLine("swap"),
      actions:[{id:"open-swap",label:"Open Swap"}]};
  }
  if(/(change|edit|update|badlo|badal\w*).*(name|naam)|(name|naam).*(badal\w*|change)|display name|my name/.test(q)){
    return{text:"Naam badalna hai? Button dabao sir, naam wala editor seedha khul jayega — steps ki tension nahi 😄",
      actions:[{id:"open-name-editor",label:"Change my name"}]};
  }
  if(/wallpaper/.test(q))return{text:"Wallpaper yahi se badlo sir 👇",actions:[{id:"open-chat-settings:appearance",label:"Open wallpaper settings"}]};
  if(/sound|awaaz|awaz/.test(q))return{text:"Sound settings seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:sound",label:"Open sound settings"}]};
  if(/notification|alert/.test(q))return{text:"Notification settings seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:notifications",label:"Open notification settings"}]};
  if(/dark|light|theme/.test(q))return{text:"Theme yahi se badlo sir 👇",actions:[{id:"open-settings-theme",label:"Change theme"}]};
  if(/font|message size|text size/.test(q))return{text:"Message size yahi se badlo sir 👇",actions:[{id:"open-chat-settings:appearance",label:"Open message size"}]};
  if(/photo quality|media|voice|sticker|gif/.test(q))return{text:"Media settings seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:media",label:"Open media settings"}]};
  if(/reminder/.test(q)&&/setting|cancel|band/.test(q))return{text:"Reminders seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:reminders",label:"Open my reminders"}]};
  if(/setting/.test(q)){
    return{text:"Kaunsi setting badalni hai sir? Ek choose karo, seedha wahi khol dunga 😄",
      actions:[{id:"open-name-editor",label:"Change my name"},{id:"open-chat-settings:sound",label:"Sound"},{id:"open-chat-settings:notifications",label:"Notifications"},{id:"open-chat-settings:appearance",label:"Wallpaper and size"}]};
  }
  if(/sticker|gif|photo|voice/.test(q)){
    return{text:"Chat settings isi chat screen mein hain sir. Upar gear button dabao — sounds, wallpaper, message size, photo quality, bot welcome sab wahi milega. Stickers/GIF smile button se, photo/file paperclip se, voice message mic button se jata hai.",
      actions:[{id:"open-chat-settings",label:"Chat settings"}]};
  }
  if(/guide|how|help|option|feature|use|kaise/.test(q))return help;
  if(/^(hi|hello|hey|namaste|hii+|yo)\b/.test(q)){
    return{text:"Namaste "+dn(selected)+" sir. Duty, menu, groceries — jo puchna hai pucho, jawab live data se dunga.",
      actions:[{id:"open-guide",label:"Show app guide"}]};
  }
  /* General understanding fallback: intent classifier (NLP.js
     approach, local) for paraphrases the exact branches missed.
     Below confidence threshold, ask with chips — never guess. */
  var cls=botClassify(question);
  if(cls.confidence>=0.45){
    if(cls.intent==="delete.account")return{text:"Profile delete karna hai sir? Button dabao, delete wala confirm seedha khul jayega. Bina confirm kiye kuch delete nahi hoga.",actions:[{id:"open-delete-account",label:"Delete my account"}]};
    if(cls.intent==="menu.edit")return{text:"Menu yahi se badlo sir 👇",actions:[{id:"open-menu-editor",label:"Open menu editor"}]};
    if(cls.intent==="settings.name")return{text:"Naam editor seedha khol deta hu sir 👇",actions:[{id:"open-name-editor",label:"Change my name"}]};
    if(cls.intent==="settings.sound")return{text:"Sound settings seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:sound",label:"Open sound settings"}]};
    if(cls.intent==="settings.notification")return{text:"Notification settings seedha khol deta hu sir 👇",actions:[{id:"open-chat-settings:notifications",label:"Open notification settings"}]};
    if(cls.intent==="settings.wallpaper")return{text:"Wallpaper yahi se badlo sir 👇",actions:[{id:"open-chat-settings:appearance",label:"Open wallpaper settings"}]};
    if(cls.intent==="settings.theme")return{text:"Theme yahi se badlo sir 👇",actions:[{id:"open-settings-theme",label:"Change theme"}]};
    if(cls.intent==="help")return help;
    if(cls.intent==="greeting")return{text:"Namaste "+dn(selected)+" sir. Duty, menu, groceries — jo puchna hai pucho.",actions:[{id:"open-guide",label:"Show app guide"}]};
    if(cls.intent.indexOf("duty.")===0||cls.intent.indexOf("groceries.")===0||cls.intent==="kitchen.next"||cls.intent==="menu.today"||cls.intent==="week"){
      var task=cls.entity.duty||(cls.intent.indexOf("groceries")===0?"Groceries":cls.intent==="kitchen.next"?"Kitchen":cls.intent==="menu.today"?"Menu":"Bathroom");
      if(cls.intent==="week")return chatBotAnswer("@flatrota week overview");
      if(cls.entity.past||/\.past$/.test(cls.intent)){
        var hist2=chatBotHistoryAnswer(task.toLowerCase()+" pehle kisne kiya tha",who,w,nw);
        if(hist2)return hist2;
      }
      return chatBotAnswer("@flatrota "+(task==="Menu"?"aaj ka menu kya hai":task.toLowerCase()+" duty kiski hai"));
    }
  }
  /* Unknown: ask, never guess a wrong answer. */
  return{text:"Ye wala main samajh nahi paya sir 😅 Galat jawab dene se accha hai puch lu — tum ye puchna chahte the?",
    actions:[{id:"ask:"+encodeURIComponent("Who has bathroom duty?"),label:"Bathroom duty kiski hai?"},
             {id:"ask:"+encodeURIComponent("Mujhse pehle kisne bathroom saaf kia tha"),label:"Pichli duty kisne ki?"},
             {id:"ask:"+encodeURIComponent("What is today's menu?"),label:"Aaj ka menu kya hai?"},
             {id:"open-guide",label:"Show app guide"}]};
}
function chatBotSwapAsk(task,otherPerson){
  var duty=chatMyNextDuty(task);
  if(!duty)return{text:"Sir, tumhari upcoming "+task.toLowerCase()+" duty mujhe nahi mili, isliye swap request nahi bhej sakta. Home screen par apni turns dekh lo.",
    actions:[{id:"open-home",label:"Open Home"}]};
  if(!otherPerson){
    var others=PEOPLE.filter(function(p){return p!==selected&&(task!=="Bathroom"||BATH_CYCLE.indexOf(p)!==-1)});
    return{text:"Tumhari "+task.toLowerCase()+" duty "+chatBotDateLbl(duty.date)+" ko hai. Kiske saath swap karna hai? Choose karo, main request bhej dunga — unki approval ke bina kuch change nahi hoga.",
      actions:others.map(function(p){return{id:"exec:swapreq:"+task+":"+p+":"+selected,label:"Swap with "+dn(p)}})};
  }
  return{text:"Confirm karo sir — "+dn(otherPerson)+" Approve karega tabhi duty change hogi, Reject kiya toh kuch nahi badlega.",
    card:{kicker:"Swap approval request",title:task+" duty — "+chatBotDateLbl(duty.date),rows:[
      {label:"From",value:dn(selected)},{label:"To",value:dn(otherPerson)},
      {label:"Duty date",value:chatBotDateLbl(duty.date)},{label:"Approval",value:dn(otherPerson)+" decides"}]},
    actions:[{id:"exec:swapreq:"+task+":"+otherPerson+":"+selected,label:"Yes, send swap request"},{id:"exec:cancel",label:"Cancel"}]};
}
function chatBotExec(spec){
  var parts=spec.split(":");
  var kind=parts[0];
  if(kind==="cancel"){toast("Cancelled — kuch change nahi hua");return}
  var requester=parts[parts.length-1];
  if(requester!==selected){toast("Ye button sirf "+dn(requester)+" ke liye hai");return}
  if(kind==="pollvote"){
    var pollTarget={name:CHAT_BOT,at:0,text:"poll",uid:parts[1]};
    chatReactions.push({name:selected,type:"reaction",target:pollTarget,emoji:"vote"+parts[2],at:Date.now(),text:""});
    chatTransportSend(selected,{type:"reaction",target:pollTarget,emoji:"vote"+parts[2],text:""});
    toast("Vote mil gaya ✓");window.__chatSig="";renderChat(false);return;
  }
  if(kind==="swapask"){
    var ans=chatBotSwapAsk(parts[1],null);
    chatBotPost(ans.text,ans.actions);return;
  }
  if(kind==="swapreq"){
    var task=parts[1],to=parts[2];
    var duty=chatMyNextDuty(task);
    if(!duty){toast("Duty nahi mili — swap request nahi gayi");return}
    requestSwap(task,selected,to,isoDay(duty.date),ssDateLbl(duty.date),isoDay(duty.monday));
    chatBotPost("Swap request bhej di hai sir 📨 "+dn(selected)+" ki "+task.toLowerCase()+" duty ("+chatBotDateLbl(duty.date)+") ke liye @"+to+" ko bola hai. "+dn(to)+", app khologe toh Approve / Reject ka popup milega. Approval ke bina duty change nahi hogi, ye mera vaada hai 😄",[]);
    return;
  }
  if(kind==="away"){
    awayMap[selected]=parts[1]+"|"+parts[2];render();
    settingSend("away_"+selected,parts[1]+"|"+parts[2],"Away dates saved");
    chatBotPost("Ho gaya sir ✈️ "+dn(selected)+" "+parts[1]+" se "+parts[2]+" tak away marked hai. Us beech ki duties next person ko shift ho jayengi, wapas aane par turn back milegi.",[]);
    return;
  }
  if(kind==="menu"){
    var dishes;try{dishes=JSON.parse(decodeURIComponent(parts.slice(1,-1).join(":")))}catch(e){toast("Ye purana button ab kaam nahi karega — dobara @flatrota se bolo");return}
    var wk=mergedWeek(currentWeekData());
    pendingSet("menu:"+wk.monday.getTime(),dishes);
    if(!liveByMonday[wk.monday.getTime()])liveByMonday[wk.monday.getTime()]={};
    liveByMonday[wk.monday.getTime()].menu=dishes;render();
    sendToSheet(selected,"Menu","Current",JSON.stringify(dishes)).catch(function(){toast("Menu save nahi hua — connection check karo")});
    chatBotPost("Menu save ho gaya sir 🍽️ "+DAYS.map(function(d,i){return d.slice(0,3)+": "+(dishes[i]||"not set")}).join(" · ")+". Sabko kuch minutes mein dikh jayega.",[]);
    return;
  }
  if(kind==="done"){
    var dtask=parts[1];
    if(dtask==="Bathroom"){
      var bw=mergedWeek(currentWeekData());
      sendToSheet(selected,"Done","Bathroom",JSON.stringify({person:selected,monday:isoDay(bw.monday)}));
    }else if(dtask==="Groceries"){
      sendToSheet(selected,"Done","Groceries","");
    }else{
      var kd=kitchenDuty();
      if(kd)sendToSheet(selected,"Done","Kitchen",JSON.stringify({person:selected,month:kd.monthKey}));
    }
    chatBotPost(botLine("done")+" "+dn(selected)+" ki "+dtask.toLowerCase()+" duty Done mark kar di hai sir ✓",[]);
    setTimeout(refreshLive,3000);
    return;
  }
  if(kind==="remindduty"){
    var person=parts[1],cw=mergedWeek(currentWeekData());
    if(cw.bath===person&&(cw.bathStatus||"Pending")==="Pending")
      sendToSheet(selected,"Remind","Bathroom",JSON.stringify({person:person,monday:isoDay(cw.monday)}));
    else
      sendToSheet(selected,"Remind","MenuCurrent",person);
    chatBotPost("Reminder bhej diya sir 🔔 @"+person+", duty yaad hai na? Main toh bas pyaar se yaad dila raha hu 😄",[]);
    return;
  }
  if(kind==="reminder"){
    var rem;try{rem=JSON.parse(decodeURIComponent(parts.slice(1,-1).join(":")))}catch(e){toast("Ye purana button ab kaam nahi karega — dobara @flatrota se bolo");return}
    chatStoreReminder(rem);
    return;
  }
}
function chatBotPost(text,actions,card,botFor){
  chatBotTyping=false;
  var payload={type:"bot",text:text,mentions:chatMentionsIn(text),replyTo:null,actions:actions||[],card:card||null,
    thread:"bot",botFor:botFor||selected};
  var pend=chatPending();
  pend.push({name:CHAT_BOT,type:"bot",text:text,mentions:payload.mentions,replyTo:null,url:"",sticker:"",actions:actions||[],card:card||null,fileName:"",fileSize:0,at:Date.now(),
    thread:"bot",botFor:payload.botFor,payload:payload});
  chatPendingSave(pend);
  if(profileOpen&&viewMode==="chat")renderChat(true);
  chatTransportSend(CHAT_BOT,payload).then(function(){setTimeout(loadChat,4000)}).catch(function(){});
}
function chatBotMaybeJoin(text){
  return; /* Yash 25 Dec: bot group me kabhi nahi, sirf private Bot chat. */
  if(!/(bathroom|groceries|grocery|menu|kitchen|swap|away|duty|khana|cook)/i.test(text)){
    /* Useful-first: gentle, funny redirect for gossip/off-topic, 30-min
       cooldown, never rude, never on every message. */
    if(!/(cricket|match|movie|film|politics|election|gossip|celebrity|actor|actress|viral|meme|reel|stock|crypto|bitcoin)/i.test(text))return;
    var lastG=0;try{lastG=+localStorage.getItem("chatBotLastGossip")||0}catch(e){}
    if(Date.now()-lastG<30*60*1000)return;
    try{localStorage.setItem("chatBotLastGossip",String(Date.now()))}catch(e){}
    chatBotPost("Ye chat flat ke kaam ke liye hai — duty, menu, groceries, reminder. Ek tap mein kaam ki baat karte hain 👇",
      [{id:"ask:"+encodeURIComponent("Who has bathroom duty?"),label:"Duty kiski hai?"},
       {id:"ask:"+encodeURIComponent("What is today's menu?"),label:"Aaj ka menu"},
       {id:"ask:"+encodeURIComponent("Who orders groceries?"),label:"Groceries kaun layega?"}],null);
    return;
  }
  var lastJoin=0;try{lastJoin=+localStorage.getItem("chatBotLastJoin")||0}catch(e){}
  if(Date.now()-lastJoin<10*60*1000)return;
  var lastBot=0;chatRows.forEach(function(r){if(r.name===CHAT_BOT&&r.at>lastBot)lastBot=r.at});
  if(Date.now()-lastBot<3*60*1000)return;
  try{localStorage.setItem("chatBotLastJoin",String(Date.now()))}catch(e){}
  var ans=chatBotAnswer(text);
  chatBotPost(botLine("join")+"\n"+ans.text,ans.actions,ans.card);
}
/* Approval popup for swap requests (affected user decides) */
function checkSwapPopup(){
  if(!selected||typeof swapRequest==="undefined"||!swapRequest)return;
  var r=swapRequest;
  var sig=r.from+"|"+r.to+"|"+r.task+"|"+r.date;
  var dutyDate=new Date(r.date+"T00:00:00Z");
  if(!isNaN(dutyDate)&&dutyDate.getTime()<now.date.getTime()){
    if(r.to===selected){
      var expKey="chatSwapExpired_"+sig;
      var seen=false;try{seen=localStorage.getItem(expKey)==="1"}catch(e){}
      if(!seen){
        try{localStorage.setItem(expKey,"1")}catch(e){}
        swapRequest=null;settingSend("swap_request","",null);
        chatBotPost("Swap request expire ho gayi sir ⏰ "+dn(r.from)+" ki "+String(r.task).toLowerCase()+" duty ki date ("+chatBotDateLbl(dutyDate)+") nikal gayi, isliye request band kar di. Kuch change nahi hua.",[]);
      }
    }
    return;
  }
  if(r.to!==selected)return;
  if(document.getElementById("chatSwapModal"))return;
  var dismissKey="chatSwapLater_"+sig;
  var later=0;try{later=+localStorage.getItem(dismissKey)||0}catch(e){}
  if(Date.now()-later<30*60*1000)return;
  var ov=document.createElement("div");
  ov.id="chatSwapModal";ov.className="chat-modal-overlay";
  ov.innerHTML='<div class="chat-modal" role="alertdialog" aria-label="Swap request">'
    +'<h3>Swap request</h3>'
    +'<p><b>'+esc(dn(r.from))+'</b> wants to shift their <b>'+esc(String(r.task).toLowerCase())+' duty</b> on <b>'+esc(r.dateLabel||r.date)+'</b> to you. '
    +'Please take action: Approve only if the duty can be done on that date. Reject changes nothing.</p>'
    +'<div class="ov-btns"><button type="button" class="danger" id="chatSwapReject">Reject</button>'
    +'<button type="button" id="chatSwapLater">Later</button>'
    +'<button type="button" class="primary" id="chatSwapApprove">Approve</button></div></div>';
  document.body.appendChild(ov);notifSoundPlay();
  document.getElementById("chatSwapLater").addEventListener("click",function(){
    try{localStorage.setItem(dismissKey,String(Date.now()))}catch(e){}
    ov.remove();
  });
  document.getElementById("chatSwapApprove").addEventListener("click",function(){
    ov.remove();acceptSwap();
    chatBotPost("Swap approve ho gaya sir 🎉 @"+r.from+" ki "+String(r.task).toLowerCase()+" duty ("+esc(r.dateLabel||r.date)+") ab @"+r.to+" karega. History mein update mil jayega. "+botLine("praise"),[]);
    setTimeout(refreshLive,3000);
  });
  document.getElementById("chatSwapReject").addEventListener("click",function(){
    ov.remove();declineSwap();
    chatBotPost("Swap request reject ho gayi sir 😅 @"+r.to+" ne mana kar diya, isliye @"+r.from+" ki "+String(r.task).toLowerCase()+" duty ("+esc(r.dateLabel||r.date)+") unhi ke paas rahegi. Koi baat nahi, dosti bani rahe 😄",[]);
  });
}
/* ===== Reminders ===== */
function chatActiveReminders(){
  var cancelled={},fired={};
  chatReminderRows.forEach(function(r){
    if(!r.reminder)return;
    if(r.type==="reminder-cancel")cancelled[r.reminder.id]=true;
    if(r.type==="reminder-fired")fired[r.reminder.id]=true;
  });
  var out=[];
  chatReminderRows.forEach(function(r){
    if(r.type!=="reminder"||!r.reminder)return;
    if(cancelled[r.reminder.id]||fired[r.reminder.id])return;
    out.push(r.reminder);
  });
  out.sort(function(a,b){return a.at-b.at});
  return out;
}
function chatReminderLbl(r){
  var d=new Date(r.at);
  var when=new Intl.DateTimeFormat("en-IN",{timeZone:"Asia/Kolkata",weekday:"short",day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true}).format(d);
  return dn(r.who)+" — "+r.what+" ("+when+")";
}
function chatReminderListHTML(){
  var mine=chatActiveReminders().filter(function(r){return r.who===selected||r.by===selected});
  if(!mine.length)return '<p style="color:var(--muted);font-size:13px;font-weight:650">No reminders yet. Use the bell button in chat, or ask @flatrota for a reminder.</p>';
  return mine.map(function(r){
    return '<div class="rem-list-row"><span>'+esc(chatReminderLbl(r))+'</span><button type="button" data-rem-cancel="'+esc(r.id)+'">Cancel</button></div>';
  }).join("");
}
function chatStoreReminder(rem){
  rem.id="rem"+Date.now()+Math.floor(Math.random()*9999);
  rem.by=selected;
  chatTransportSend(selected,{type:"reminder",text:"",reminder:rem})
    .then(function(){setTimeout(loadChat,3000)}).catch(function(){toast("Reminder save nahi hua — connection check karo")});
  chatReminderRows.push({name:selected,type:"reminder",reminder:rem,at:Date.now(),text:""});
  chatBotPost("Reminder set ho gaya sir 🔔 "+chatReminderLbl(rem)+". Reminder uski private Bot chat mein usi time ke aas-paas aayega, aur phone notification bhi jayega agar notifications on hain.",[]);
}
function chatCancelReminder(id){
  chatTransportSend(selected,{type:"reminder-cancel",text:"",reminder:{id:id}})
    .then(function(){setTimeout(loadChat,3000)}).catch(function(){});
  chatReminderRows.push({name:selected,type:"reminder-cancel",reminder:{id:id},at:Date.now(),text:""});
  toast("Reminder cancelled ✓");
}
function chatCheckReminders(){
  if(!selected)return;
  chatActiveReminders().forEach(function(r){
    /* Processor fires first (every 5 min). App fires as backup
       6 minutes after due time, only from setter/target phone. */
    if(Date.now()<r.at+6*60*1000)return;
    if(r.by!==selected&&r.who!==selected)return;
    var key="chatRemFired_"+r.id;
    try{if(localStorage.getItem(key)==="1")return;localStorage.setItem(key,"1")}catch(e){}
    chatTransportSend(CHAT_BOT,{type:"reminder-fired",text:"",reminder:{id:r.id}}).catch(function(){});
    chatReminderRows.push({name:CHAT_BOT,type:"reminder-fired",reminder:{id:r.id},at:Date.now(),text:""});
    if(r.who===selected)notifSoundPlay();
    chatBotPost("Reminder time ho gaya sir 🔔 @"+r.who+", "+r.what+". Der mat karna, main dekh raha hu 😄",[],null,r.who);
  });
}
function chatParseReminder(q,otherPerson){
  var who=/remind me/.test(q)?selected:otherPerson;
  if(!who)return null;
  var dates=chatParseDateWords(q);
  var timeM=/(\d{1,2})(?::(\d{2}))?\s*(am|pm)/.exec(q)||/(\d{1,2}):(\d{2})/.exec(q);
  if(!dates.length&&!timeM)return{text:"Reminder kab bheju sir? Aise bolo: @flatrota remind me tomorrow 10am to order groceries.",actions:[]};
  var base=dates.length?dates[0]:now.date;
  var hour=10,min=0;
  if(timeM){hour=+timeM[1];min=+(timeM[2]||0);if(timeM[3]==="pm"&&hour<12)hour+=12;if(timeM[3]==="am"&&hour===12)hour=0}
  /* base is a UTC-midnight Kolkata date; build IST instant */
  var at=Date.UTC(base.getUTCFullYear(),base.getUTCMonth(),base.getUTCDate(),hour-5,min-30);
  if(at<Date.now()&&!dates.length)at+=86400000;
  var whatM=/(?:to|for)\s+(.+)$/.exec(q);
  var what=whatM?whatM[1].replace(/\?+$/,"").trim():"flat duty";
  var rem={who:who,what:what,at:at};
  return{text:"Confirm karo sir — reminder private Bot chat mein usi time ke aas-paas aayega, phone notification bhi jayega agar notifications on hain. Set kar du?",
    card:{kicker:"Reminder",title:rem.what,rows:[
      {label:"Who",value:dn(rem.who)},{label:"When",value:chatReminderLbl(rem)}]},
    actions:[{id:"exec:reminder:"+encodeURIComponent(JSON.stringify(rem))+":"+selected,label:"Yes, set reminder"},{id:"exec:cancel",label:"Cancel"}]};
}
function chatPaintReminderPanel(wrap){
  var today=isoDay(now.date);
  wrap.innerHTML='<div class="chat-panel"><h4>Set a reminder</h4>'
    +'<p style="color:var(--muted);font-size:13px;font-weight:650;line-height:1.5;margin:0 0 10px">FlatRota Bot will post the reminder in this chat around that time, and send a phone notification if notifications are on.</p>'
    +'<div class="rem-form">'
    +'<label>Who should be reminded?<select id="remWho">'+PEOPLE.map(function(p){
        return '<option value="'+p+'"'+(p===selected?" selected":"")+'>'+esc(dn(p))+""+'</option>'}).join("")+'</select></label>'
    +'<label>What should the reminder say?<input id="remWhat" type="text" maxlength="120" placeholder="e.g. Order groceries"></label>'
    +'<label>Date<input id="remDate" type="date" value="'+today+'"></label>'
    +'<label>Time<input id="remTime" type="time" value="10:00"></label>'
    +'<button type="button" class="chat-send" id="remSetBtn" style="width:100%">Set reminder</button>'
    +'</div></div>';
  document.getElementById("remSetBtn").addEventListener("click",function(){
    var who=document.getElementById("remWho").value;
    var what=document.getElementById("remWhat").value.trim();
    var date=document.getElementById("remDate").value;
    var time=document.getElementById("remTime").value||"10:00";
    if(!what){toast("Pehle likho reminder mein kya bolna hai");return}
    if(!date){toast("Date choose karo sir");return}
    var dp=date.split("-"),tp=time.split(":");
    var at=Date.UTC(+dp[0],+dp[1]-1,+dp[2],+tp[0]-5,+tp[1]-30);
    chatPanel="";chatPaintPanel();
    chatStoreReminder({who:who,what:what,at:at});
  });
}
/* ===== Voice messages ===== */
function chatDurLbl(sec){
  sec=Math.round(sec||0);
  return Math.floor(sec/60)+":"+("0"+(sec%60)).slice(-2);
}
var chatRecorder=null,chatRecChunks=[],chatRecStart=0,chatRecTimer=null,chatRecStream=null;
function chatStartRecording(){
  if(!navigator.mediaDevices||!window.MediaRecorder){
    toast("Voice recording is not supported in this browser. Text, stickers and photos still work.");
    return;
  }
  navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
    chatRecStream=stream;chatRecChunks=[];
    var mime="";
    ["audio/mp4","audio/webm;codecs=opus","audio/webm","audio/ogg"].forEach(function(m){
      if(!mime&&window.MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))mime=m;
    });
    chatRecorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);
    chatRecorder.ondataavailable=function(e){if(e.data&&e.data.size)chatRecChunks.push(e.data)};
    chatRecorder.onstop=function(){chatFinishRecording(mime)};
    chatRecStart=Date.now();
    chatRecorder.start();
    var wrap=document.getElementById("chatRecWrap");
    if(wrap){
      wrap.innerHTML='<div class="chat-recbar"><span class="chat-rec-dot"></span><span>Recording… <span id="chatRecTime">0:00</span> / 2:00</span>'
        +'<button type="button" class="chat-rec-cancel" id="chatRecCancel">Cancel</button>'
        +'<button type="button" class="chat-rec-send" id="chatRecSend">Send voice</button></div>';
      document.getElementById("chatRecCancel").addEventListener("click",function(){chatCancelRecording()});
      document.getElementById("chatRecSend").addEventListener("click",function(){if(chatRecorder&&chatRecorder.state!=="inactive")chatRecorder.stop()});
    }
    clearInterval(chatRecTimer);
    chatRecTimer=setInterval(function(){
      var sec=(Date.now()-chatRecStart)/1000;
      var el=document.getElementById("chatRecTime");
      if(el)el.textContent=chatDurLbl(sec);
      if(sec>=120&&chatRecorder&&chatRecorder.state!=="inactive"){
        toast("Voice message limit is 2 minutes — sending the recording.");
        chatRecorder.stop();
      }
    },250);
  }).catch(function(){
    toast("Mic permission nahi mili sir. Browser settings mein microphone allow karo, phir voice message jayega. Text chat abhi bhi chalega.");
  });
}
var chatRecCancelled=false;
function chatCancelRecording(){
  chatRecCancelled=true;
  if(chatRecorder&&chatRecorder.state!=="inactive")chatRecorder.stop();
  else chatCleanupRecording();
}
function chatCleanupRecording(){
  clearInterval(chatRecTimer);
  if(chatRecStream)chatRecStream.getTracks().forEach(function(t){t.stop()});
  chatRecStream=null;chatRecorder=null;
  var wrap=document.getElementById("chatRecWrap");if(wrap)wrap.innerHTML="";
}
function chatFinishRecording(mime){
  var duration=(Date.now()-chatRecStart)/1000;
  var chunks=chatRecChunks.slice();
  var cancelled=chatRecCancelled;chatRecCancelled=false;
  chatCleanupRecording();
  if(cancelled){toast("Voice message cancelled");return}
  if(duration<0.5||!chunks.length){toast("Recording bahut chhoti thi sir — phir se try karo");return}
  var type=(mime||"audio/webm").split(";")[0];
  var ext=type.indexOf("mp4")!==-1?"m4a":type.indexOf("ogg")!==-1?"ogg":"webm";
  var blob=new Blob(chunks,{type:type});
  var localUrl=URL.createObjectURL(blob);
  var temp={name:selected,type:"voice",text:"",mentions:[],replyTo:null,thread:chatThread,url:"",localUrl:localUrl,
    sticker:"",actions:[],fileName:"voice."+ext,fileSize:blob.size,duration:duration,at:Date.now(),pending:true};
  chatPendingMedia.push(temp);renderChat(true);
  var fd=new FormData();fd.append("file",blob,"voice."+ext);
  fetch("https://tmpfiles.org/api/v1/upload",{method:"POST",body:fd})
    .then(function(r){return r.json()})
    .then(function(j){
      var page=j&&j.data&&j.data.url;
      if(!page)throw new Error("no url");
      chatPendingMedia=chatPendingMedia.filter(function(p){return p!==temp});
      chatSendPayload({type:"voice",url:page.replace("tmpfiles.org/","tmpfiles.org/dl/"),text:"",duration:Math.round(duration)});
    }).catch(function(){
      chatPendingMedia=chatPendingMedia.filter(function(p){return p!==temp});
      renderChat(false);
      toast("Voice upload failed — check internet and try again");
    });
}
var chatAudioEl=null,chatAudioBtn=null;
function chatPlayVoice(btn){
  var url=btn.getAttribute("data-voice-play");
  if(chatAudioEl&&chatAudioBtn===btn&&!chatAudioEl.paused){
    chatAudioEl.pause();btn.textContent="▶";return;
  }
  if(chatAudioEl){chatAudioEl.pause();if(chatAudioBtn)chatAudioBtn.textContent="▶"}
  chatAudioEl=new Audio(url);chatAudioBtn=btn;
  btn.textContent="⏸";
  var fill=btn.parentElement.querySelector(".chat-voice-fill");
  chatAudioEl.addEventListener("timeupdate",function(){
    if(fill&&chatAudioEl.duration)fill.style.width=(chatAudioEl.currentTime/chatAudioEl.duration*100)+"%";
  });
  chatAudioEl.addEventListener("ended",function(){btn.textContent="▶";if(fill)fill.style.width="0%"});
  chatAudioEl.play().catch(function(){btn.textContent="▶";toast("Voice message play nahi hua — internet check karo")});
}
function chatBotReply(question){
  var ans=chatBotAnswer(question);
  chatBotPost(ans.text,ans.actions,ans.card);
}
function chatBotAction(id){
  if(id.indexOf("ask:")===0){chatBotReply(decodeURIComponent(id.slice(4)));return}
  if(id.indexOf("exec:")===0){chatBotExec(id.slice(5));return}
  if(id==="open-menu"){closeProfile();setTimeout(function(){var m=document.getElementById("menuCard");if(m)m.scrollIntoView({behavior:"smooth",block:"start"})},80)}
  else if(id==="open-menu-editor"){closeProfile();goTab("menu");setTimeout(function(){var b=document.getElementById("menuEditBtn");if(b&&b.getAttribute("aria-expanded")!=="true")b.click();var m=document.getElementById("menuCard");if(m)m.scrollIntoView({behavior:"smooth",block:"start"});var inp=document.querySelector("#menuEditorHolder input,#nextEditorHolder input");if(inp)inp.focus()},160)}
  else if(id==="open-delete-account"){deleteAccountFlow()}
  else if(id==="open-swap")openSwapShift();
  else if(id==="open-home")closeProfile();
  else if(id==="open-history")openHistory();
  else if(id==="open-profile")openProfile();
  else if(id==="open-guide")showTour("full");
  else if(id.indexOf("open-chat-settings")===0)openChatSettings(id.split(":")[1]||"");
  else if(id==="open-name-editor"){openSettings();setTimeout(function(){var i=document.getElementById("setName");if(i){i.scrollIntoView({behavior:"smooth",block:"center"});i.focus();i.select()}},120)}
  else if(id==="open-settings-theme"){openSettings();setTimeout(function(){var e=document.getElementById("setSecDash");if(e)e.scrollIntoView({behavior:"smooth",block:"start"})},120)}
}
/* ===== Chat settings panel (inside chat screen) ===== */

/* ===== Push notifications module (24 Dec 2026) =====
   Attachment module "notifications": standard Web Push service worker
   (sw.js) + Firebase Cloud Messaging delivery (free). Until the owner
   pastes Firebase config below (one-time, see backend/SETUP.md), the UI
   explains setup honestly and no notification is faked. Subscriptions are
   captured per device and sent through the existing sheet bridge
   (Action=PushSubscribe) for the backend Notifications module. */
var PUSH_CONFIG={
  enabled:true,
  /* Public Firebase web config (project flat-rota-ac441, 24 Dec 2026).
     Safe to ship in the page; the service-account secret lives only in
     Apps Script Script Properties, never here. */
  firebase:{
    apiKey:"AIzaSyDtVOLkk5jWn3BEFBRNkupBJQEpSce31LA",
    authDomain:"flat-rota-ac441.firebaseapp.com",
    projectId:"flat-rota-ac441",
    storageBucket:"flat-rota-ac441.firebasestorage.app",
    messagingSenderId:"811579477849",
    appId:"1:811579477849:web:12dde4c945aa867b9c0648"
  },
  vapidPublicKey:"BDmbOBcraCdV954h1P7mPT3Pw9W6Re9FFv985T_12IIrGQ7pjpKiwOSQeHWygGi8ohIrcTUvbtGsEWLfK76mokE"
};
function pushSupported(){return "serviceWorker" in navigator&&"PushManager" in window&&"Notification" in window}
function pushIsIOS(){return /iPhone|iPad|iPod/.test(navigator.userAgent)}
function pushIsStandalone(){return window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}
function pushPermission(){return ("Notification" in window)?Notification.permission:"unsupported"}
function pushRegisterSW(){
  if(!("serviceWorker" in navigator))return Promise.resolve(null);
  return navigator.serviceWorker.register("sw.js").catch(function(){return null});
}
function notifSoundPlay(choice){
  try{
    var p=getPrefs();
    if(!p.chatSounds||!p.notifSound)return;
    choice=choice||p.notifSoundChoice;
    if(choice==="silent")return;if(!chatAudioCtx)chatAudioUnlock();if(!chatAudioCtx)return;
    var ctx=chatAudioCtx;if(ctx.state==="suspended")ctx.resume();
    var notes=choice==="pop"?[520,780]:choice==="bell"?[1318,1760,1318]:[880,1174,1568];
    notes.forEach(function(freq,i){
      var o=ctx.createOscillator(),g=ctx.createGain();
      o.type=choice==="pop"?"triangle":"sine";o.frequency.value=freq;
      var t=ctx.currentTime+i*0.11;
      g.gain.setValueAtTime(0.0001,t);
      g.gain.exponentialRampToValueAtTime(0.16,t+0.02);
      g.gain.exponentialRampToValueAtTime(0.0001,t+0.32);
      o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+0.36);
    });
  }catch(e){}
}
function pushPromptHTML(){
  if(!getPrefs().notifications)return"";
  if(pushPermission()==="granted")return"";
  var dismissed=false;try{dismissed=localStorage.getItem("pushPromptDismissed_"+selected)==="1"}catch(e){}
  if(dismissed)return"";
  var iosNote=(pushIsIOS()&&!pushIsStandalone())
    ?"On iPhone, first add Flat Rota to the Home Screen (Share button, then Add to Home Screen), open it from that icon, then turn notifications on here.":"";
  return '<div class="chat-push-card" id="pushPrompt"><b>Notifications are not on</b>'
    +'<p>'+(iosNote?esc(iosNote):"Notifications are off. Allow notifications for all app alerts — mentions, reminders, duties and swap approvals.")+'</p>'
    +'<div class="ov-btns"><button type="button" id="pushPromptNo">Not now</button>'
    +'<button type="button" class="primary" id="pushPromptYes">Allow notifications</button></div></div>';
}
function pushBindPrompt(body){
  var yes=body.querySelector("#pushPromptYes"),no=body.querySelector("#pushPromptNo");
  if(no)no.addEventListener("click",function(){
    try{localStorage.setItem("pushPromptDismissed_"+selected,"1")}catch(e){}
    var card=document.getElementById("pushPrompt");if(card)card.remove();
  });
  if(yes)yes.addEventListener("click",function(){pushEnable()});
}
function pushPrefsPayload(){
  var p=getPrefs();
  return {pushMention:p.pushMention!==false,pushReminder:p.pushReminder!==false,
    pushDuty:p.pushDuty!==false,pushSwap:p.pushSwap!==false};
}
function pushSendSubscription(perm,token,subscription){
  return sendToSheet(selected,"PushSubscribe","Device",JSON.stringify({
    person:selected,permission:perm,platform:pushIsIOS()?"ios":"web",
    standalone:pushIsStandalone(),at:Date.now(),
    token:token||"",endpoint:token||(subscription&&subscription.endpoint)||"",
    subscription:subscription||null,prefs:pushPrefsPayload()
  })).catch(function(){});
}
/* Firebase Messaging token: the backend sends via FCM HTTP v1, which
   needs an FCM registration token, not a raw Web Push endpoint.
   SDK loads lazily only when notifications are turned on. */
var pushSdkPromise=null;
function pushLoadFirebase(){
  if(window.firebase&&window.firebase.messaging)return Promise.resolve(window.firebase);
  if(pushSdkPromise)return pushSdkPromise;
  function load(src){return new Promise(function(res,rej){
    var el=document.createElement("script");el.src=src;el.onload=res;el.onerror=rej;
    document.head.appendChild(el);});}
  var base="https://www.gstatic.com/firebasejs/10.14.1/";
  pushSdkPromise=load(base+"firebase-app-compat.js")
    .then(function(){return load(base+"firebase-messaging-compat.js")})
    .then(function(){
      if(!window.firebase.apps.length)window.firebase.initializeApp(PUSH_CONFIG.firebase);
      try{window.firebase.messaging().onMessage(function(payload){
        var n=(payload&&payload.notification)||{};
        if(n.title)toast(n.title+(n.body?": "+n.body:""));
        notifSoundPlay();
      });}catch(e){}
      return window.firebase;
    });
  return pushSdkPromise;
}
function pushFcmToken(reg){
  return pushLoadFirebase().then(function(fb){
    return fb.messaging().getToken({vapidKey:PUSH_CONFIG.vapidPublicKey,serviceWorkerRegistration:reg});
  });
}
function pushEnable(){
  if(pushIsIOS()&&!pushIsStandalone()){
    toast("On iPhone: Share → Add to Home Screen, open Flat Rota from that icon, then turn notifications on");
    return;
  }
  if(!pushSupported()){toast("This browser does not support notifications. Chrome on Android works best.");return}
  Notification.requestPermission().then(function(perm){
    if(perm!=="granted"){pushShowSteps();return}
    return pushRegisterSW().then(function(reg){
      if(!reg){toast("Notifications could not start on this device.");return}
      if(!PUSH_CONFIG.vapidPublicKey){
        toast("Permission saved ✓ One-time owner setup is pending, then notifications will start.");
        sendToSheet(selected,"PushSubscribe","Device",JSON.stringify({
          person:selected,permission:perm,platform:pushIsIOS()?"ios":"web",
          standalone:pushIsStandalone(),at:Date.now(),subscription:null,pendingSetup:true
        })).catch(function(){});
        renderChat(false);return;
      }
      return pushFcmToken(reg).then(function(token){
        if(!token)throw new Error("no-token");
        return pushSendSubscription(perm,token,null);
      }).catch(function(){
        /* Fallback: raw Web Push subscription endpoint. */
        var key=pushUrlB64ToUint8(PUSH_CONFIG.vapidPublicKey);
        return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
          .then(function(sub){return pushSendSubscription(perm,"",sub.toJSON());});
      }).then(function(){
        toast("Notifications on ✓ Mentions, reminders and duty alerts.");
        renderChat(false);
      });
    });
  }).catch(function(){toast("Notifications could not start — please try again.")});
}

function pushStepsText(){
  if(pushIsIOS()&&!pushIsStandalone())return "Add Flat Rota to the Home Screen to turn on notifications: tap the Share button, then Add to Home Screen, then open Flat Rota from that icon.";
  if(pushIsIOS())return "Notifications are blocked for Flat Rota. Please allow them: open iPhone Settings, then Notifications, then Flat Rota, and turn on Allow Notifications.";
  return "Notifications are blocked for this site. Please allow them: tap the lock icon in the address bar, then Permissions, then Notifications, and choose Allow.";
}
function pushShowSteps(){
  var b=document.getElementById("pushHomeBanner");
  if(b){var t=b.querySelector(".push-banner-text");if(t)t.textContent=pushStepsText();
    var btn=b.querySelector(".push-banner-yes");if(btn)btn.textContent="Allow notifications";}
  else pushHomeBanner(true);
  /* notifications card already explains this; no overlapping toast */
}
function pushBannerDismissedToday(){
  try{return localStorage.getItem("pushBannerDay_"+selected)===new Date().toDateString()}catch(e){return false}
}
function pushHomeBanner(force){
  if(!selected||!getPrefs().notifications)return;
  if(pushPermission()==="granted"){var old=document.getElementById("pushHomeBanner");if(old)old.remove();return;}
  if(!force&&pushBannerDismissedToday())return;
  if(document.getElementById("pushHomeBanner"))return;
  var iosTab=pushIsIOS()&&!pushIsStandalone();
  var b=document.createElement("div");b.id="pushHomeBanner";b.className="chat-push-card";
  b.style.cssText="margin:12px 0";
  b.innerHTML="<b>Notifications</b><p class=\"push-banner-text\">"
    +(iosTab?esc(pushStepsText()):"Notifications are off. Allow notifications for all app alerts — mentions, reminders, duties and swap approvals.")
    +"</p><div class=\"ov-btns\"><button type=\"button\" class=\"push-banner-no\">Not now</button>"
    +"<button type=\"button\" class=\"primary push-banner-yes\">"+(iosTab?"Got it":"Allow notifications")+"</button></div>";
  var app=document.getElementById("appView"),head=app?app.querySelector("header.greet"):null;
  if(head&&head.parentNode)head.parentNode.insertBefore(b,head.nextSibling);else if(app)app.insertBefore(b,app.firstChild);
  b.querySelector(".push-banner-no").addEventListener("click",function(){
    try{localStorage.setItem("pushBannerDay_"+selected,new Date().toDateString())}catch(e){}
    b.remove();});
  b.querySelector(".push-banner-yes").addEventListener("click",function(){
    if(iosTab){try{localStorage.setItem("pushBannerDay_"+selected,new Date().toDateString())}catch(e){}b.remove();return;}
    pushEnable();});
}
/* First open: browser asks permission directly (no in-app card first).
   Android/Chrome and iPhone Home-Screen app. Chrome may suppress the
   prompt without a tap; then the polite banner below is the single
   tap target that triggers it. iPhone Safari tab cannot ask, so it
   gets the Add to Home Screen guidance banner instead. */
function pushFirstOpen(){
  if(!selected||!getPrefs().notifications)return;
  if(pushPermission()==="granted"){pushRegisterSW();return;}
  if(pushIsIOS()&&!pushIsStandalone()){pushHomeBanner();return;}
  if(!pushSupported())return;
  var asked=false;try{asked=localStorage.getItem("pushAsked_"+selected)==="1"}catch(e){}
  if(!asked){
    try{localStorage.setItem("pushAsked_"+selected,"1")}catch(e){}
    pushEnable();
    setTimeout(function(){if(pushPermission()!=="granted")pushHomeBanner()},1600);
  }else{
    pushHomeBanner();
  }
}
function pushUrlB64ToUint8(b64){
  var pad="=".repeat((4-b64.length%4)%4);
  var raw=atob((b64+pad).replace(/-/g,"+").replace(/_/g,"/"));
  var out=new Uint8Array(raw.length);
  for(var i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
  return out;
}

var pushSubsCache=null;
function loadPushMemberStates(){
  var el=document.getElementById("pushMemberStates");if(!el)return;
  function paint(subs){
    el.innerHTML=PEOPLE.map(function(p){
      var on=subs.indexOf(p)!==-1||(p===selected&&pushPermission()==="granted");
      return esc(dn(p))+": "+(on?"notifications on":"notifications off — alerts show in app/chat only");
    }).join("<br>");
  }
  if(pushSubsCache){paint(pushSubsCache);return}
  gvizLoad("PushSubscriptions").then(function(resp){
    var subs=[];
    if(resp&&resp.table&&resp.table.rows)resp.table.rows.forEach(function(row){
      var n=cellVal(row,0).trim();if(PEOPLE.indexOf(n)!==-1&&subs.indexOf(n)===-1)subs.push(n);
    });
    pushSubsCache=subs;paint(subs);
  }).catch(function(){paint([])});
}
function openChatSettings(section){
  var old=document.getElementById("chatSetOverlay");if(old)old.remove();
  var p=getPrefs();
  function toggleRow(key,title,sub){
    return '<div class="chat-set-row"><div class="cs-main"><div class="cs-title">'+title+'</div><div class="cs-sub">'+sub+'</div></div>'
      +'<button type="button" class="switch'+(p[key]?" on":"")+'" data-chat-pref="'+key+'" role="switch" aria-checked="'+(p[key]?"true":"false")+'" aria-label="'+title+'"><i></i></button></div>';
  }
  function segRow(key,title,sub,options){
    return '<div class="chat-set-row" style="flex-direction:column;align-items:stretch"><div class="cs-main"><div class="cs-title">'+title+'</div><div class="cs-sub">'+sub+'</div></div>'
      +'<div class="chat-seg">'+options.map(function(o){
        return '<button type="button" data-chat-seg="'+key+':'+o[0]+'" class="'+(p[key]===o[0]?"on":"")+'">'+o[1]+'</button>'}).join("")+'</div></div>';
  }
  var ov=document.createElement("div");
  ov.id="chatSetOverlay";ov.className="chat-set-overlay";
  function grp(id,icon,title,sub){return '<div class="set-group" id="csGrp-'+id+'"><div class="set-group-head"><span class="set-group-ic">'+icon+'</span><div><h4>'+title+'</h4><span>'+sub+'</span></div></div>'}
  var IC={sound:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>',
  bot:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="4" y="8" width="16" height="11" rx="3"/><path d="M12 8V4M8 4h8"/><circle cx="9" cy="13.5" r="1" fill="currentColor"/><circle cx="15" cy="13.5" r="1" fill="currentColor"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15z"/><path d="M10 21a2.2 2.2 0 0 0 4 0"/></svg>',
  media:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="m5 17 4.5-4.5 3 3L16 12l3 3"/></svg>',
  look:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="10" r="1" fill="currentColor"/><circle cx="15" cy="10" r="1" fill="currentColor"/><path d="M12 3.5v17"/></svg>',
  clock:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'};
  ov.innerHTML='<div class="chat-set-card" role="dialog" aria-label="Chat settings">'
    +'<div class="set-head"><div><h3>Chat settings</h3><p>Only on this phone. Main Settings stays in sync.</p></div><button type="button" class="set-close" id="chatSetX" aria-label="Close chat settings">✕</button></div>'
    +grp("sound",IC.sound,"Sound","Message and alert sounds")
    +toggleRow("chatSounds","Chat sounds","A clear sound when a message is sent, and when a new message arrives while the app is open. On iPhone the silent switch on the side of the phone also silences these sounds.")
    +'<div class="chat-set-row"><div class="cs-main"><div class="cs-title">Test sound</div><div class="cs-sub">Tap to hear the message sound on this phone.</div></div><button type="button" class="adm-btn primary" id="chatSoundTest" style="padding:10px 18px">Play</button></div>'
    +'</div>'+grp("bot",IC.bot,"FlatRota Bot","Welcome and joining chats")
    +toggleRow("chatMentionBadge","Mention badge","When a mention with @ arrives, the Message button shows a gold @ badge. Turn off for a plain count.")
    +toggleRow("chatBotWelcome","Bot welcome message","FlatRota Bot sends a welcome message when the private Bot chat opens first time.")
    +toggleRow("chatBotJoin","Bot stays out of the group","FlatRota Bot never posts in Flat chat. It only talks in the private Bot chat.")
    +'</div>'+grp("media",IC.media,"Media","Voice, photos and GIFs")
    +toggleRow("chatVoice","Voice messages","Show the mic button beside the message box for recording voice messages.")
    +toggleRow("chatShowMedia","Show photos and GIFs automatically","Turn off to save data — photos, GIFs and videos then load only after a tap.")
    +'</div>'+grp("notifications",IC.bell,"Notifications","Phone alerts, even when closed")
    +'<div class="chat-set-row" style="flex-direction:column;align-items:stretch"><div class="cs-main"><div class="cs-title">Phone notifications</div><div class="cs-sub">'
      +(pushPermission()==="granted"?"Notifications are allowed on this device."
        :pushIsIOS()&&!pushIsStandalone()?"On iPhone, notifications work only after adding Flat Rota to the Home Screen (Share button, then Add to Home Screen) and open it from that icon."
        :"Get a phone notification for mentions, reminders, duties and swap approvals, even when the app is closed.")
      +'</div></div>'
      +(pushPermission()==="granted"?"":'<button type="button" class="adm-btn primary" id="pushEnableBtn" style="width:100%;padding:12px;margin-top:8px">Turn on notifications on this device</button>')
      +'</div>'
    +'<div class="chat-set-row" style="flex-direction:column;align-items:stretch"><div class="cs-main"><div class="cs-title">Who gets notifications</div><div class="cs-sub" id="pushMemberStates">Checking each flatmate…</div></div></div>'
    +toggleRow("notifSound","Notification sound","A distinct sound for mentions, reminders and swap approvals inside the app. Phone notification sound is controlled by phone settings.")
    +segRow("notifSoundChoice","Notification sound style","Tap a style to hear it. Silent means no in-app alert sound.",[["chime","Chime"],["pop","Pop"],["bell","Bell"],["silent","Silent"]])
    +toggleRow("pushMention","Notify when mentioned","Someone mentions the selected profile in flat chat.")
    +toggleRow("pushReminder","Notify for my reminders","A reminder set with @flatrota or the bell button is due.")
    +toggleRow("pushDuty","Notify for my duties","Bathroom, groceries or kitchen duty is near, or a turn shifted.")
    +toggleRow("pushSwap","Notify for swap approvals","A duty shift request needs Approve or Reject.")
    +'</div>'+grp("appearance",IC.look,"Appearance","Wallpaper, size and photo quality")
    +segRow("chatWallpaper","Chat wallpaper","The background colour of this chat screen.",[["plain","Plain"],["pine","Pine"],["cream","Cream"],["dots","Dots"]])
    +segRow("chatFont","Message size","How big message text looks in chat.",[["small","Small"],["medium","Medium"],["large","Large"]])
    +segRow("chatPhotoQuality","Photo quality","Photos are made smaller before sending, so they upload fast. Data saver uses the least internet.",[["saver","Data saver"],["balanced","Balanced"],["high","High"]])
    +'<div class="chat-set-row"><div class="cs-main"><div class="cs-title">Photos, videos and voice</div><div class="cs-sub">These files use a free link and may stop opening after some weeks. Save anything important on the phone. Chat text, stickers and GIF links stay in the chat record.</div></div></div>'
    +'</div>'+grp("reminders",IC.clock,"Reminders","Chat reminders")
    +'<div class="chat-set-row" style="flex-direction:column;align-items:stretch"><div class="cs-main"><div class="cs-title">My reminders</div><div class="cs-sub">Reminders appear in chat around the set time. Reminders can be cancelled here.</div></div><div id="chatRemList">'+chatReminderListHTML()+'</div></div>'
    +'</div><div class="ov-btns" style="margin-top:16px"><button type="button" class="primary" id="chatSetClose">Done</button></div>'
    +'</div>';
  document.body.appendChild(ov);
  ov.addEventListener("click",function(e){if(e.target===ov)ov.remove()});
  document.getElementById("chatSetClose").addEventListener("click",function(){ov.remove()});
  loadPushMemberStates();
  var stBtn=document.getElementById("chatSoundTest");if(stBtn)stBtn.addEventListener("click",function(){chatAudioUnlock();setTimeout(function(){chatSound("send");setTimeout(function(){chatSound("receive")},350)},60)});
  var pushBtn=document.getElementById("pushEnableBtn");
  if(pushBtn)pushBtn.addEventListener("click",function(){pushEnable()});
  ov.querySelectorAll("[data-rem-cancel]").forEach(function(b){
    b.addEventListener("click",function(){chatCancelReminder(b.getAttribute("data-rem-cancel"));var rl=document.getElementById("chatRemList");if(rl)rl.innerHTML=chatReminderListHTML()});
  });
  var xBtn=document.getElementById("chatSetX");if(xBtn)xBtn.addEventListener("click",function(){ov.remove()});
  if(section){var g=document.getElementById("csGrp-"+section);if(g){g.classList.add("flash");setTimeout(function(){g.scrollIntoView({behavior:"smooth",block:"start"})},80);setTimeout(function(){g.classList.remove("flash")},1800)}}
  ov.querySelectorAll("[data-chat-pref]").forEach(function(b){
    b.addEventListener("click",function(){
      var k=b.getAttribute("data-chat-pref");var v=!getPrefs()[k];
      setPref(k,v);b.classList.toggle("on",v);b.setAttribute("aria-checked",v?"true":"false");chatApplyLook();
    });
  });
  ov.querySelectorAll("[data-chat-seg]").forEach(function(b){
    b.addEventListener("click",function(){
      var parts=b.getAttribute("data-chat-seg").split(":");
      setPref(parts[0],parts[1]);chatApplyLook();
      if(parts[0]==="notifSoundChoice")notifSoundPlay(parts[1]);
      ov.querySelectorAll('[data-chat-seg^="'+parts[0]+':"]').forEach(function(x){x.classList.toggle("on",x.getAttribute("data-chat-seg")===parts[0]+":"+parts[1])});
    });
  });
}

/* Guide tour */
var TOUR_STEPS=[
 {t:"Upcoming turns",x:"The first card shows this Sunday's bathroom duty, this week's groceries and the monthly kitchen duty. Every card says who does it and on which date, in a full sentence."},
 {t:"Today's food",x:"The Food button at the bottom shows today's dish and the full week menu. The person whose groceries week it is adds the menu; if they are busy, anyone can help edit it."},
 {t:"Ratings and rewards",x:"After a duty is done, flatmates rate it from 1 to 5. Tap a number, then tap again to send. Good ratings earn reward points; at 3 points a bathroom turn moves ahead."},
 {t:"Flat chat",x:"Tap Message at the bottom to talk with all flatmates in one group chat. Send stickers, GIFs and photos, mention someone with @, Bot se private baat ke liye FlatRota Bot chat kholo — bot group me nahi aata. Chat settings are behind the gear button inside chat."},
 {t:"Swap or shift a duty",x:"Tap the menu button at the top right, then Swap or shift a duty. Away from the flat? Mark away dates and duties shift by themselves, with the turn back after returning. Some other work that day? Request a swap — nothing changes until the other person accepts."},
 {t:"More options and settings",x:"The button at the top right opens Swap or shift a duty, contacts and Settings. The bottom buttons are Home, Food, Message, History and Profile."}
];
var tourStep=0,tourMode="full";
function showTour(mode){
  tourMode=mode;tourStep=0;
  document.getElementById("tourOv").hidden=false;document.body.style.overflow="hidden";paintTour();var tn=document.getElementById("tourNext");if(tn)tn.focus();
}
if(!window.__shareBound){window.__shareBound=1;document.addEventListener("click",function(e){
  if(e.target&&e.target.id==="shareApp"){
    var url=location.origin+location.pathname;
    if(navigator.share)navigator.share({title:"Flat Rota",text:"Our flat duties, menu and turns — Flat Rota",url:url}).catch(function(){});
    else if(navigator.clipboard)navigator.clipboard.writeText(url).then(function(){toast("Link copied \u2713")});
  }});}
function paintTour(){
  var steps=tourMode==="new"?[{t:"What's new",x:"New: tap Message at the bottom for one group chat with all flatmates. The bottom buttons are now Home, Food, Message, History and Profile. Swap or shift a duty has moved to the menu button at the top right — nothing is removed."}]:TOUR_STEPS;
  var s=steps[tourStep];
  document.getElementById("tourTitle").textContent=s.t+"  ("+(tourStep+1)+" of "+steps.length+")";
  document.getElementById("tourText").textContent=s.x;
  document.getElementById("tourNext").textContent=tourStep>=steps.length-1?"Done":"Next";document.getElementById("tourSkip").textContent="Skip \u2014 don't show again";
  var dots="";steps.forEach(function(_,i){dots+='<i class="'+(i===tourStep?"on":"")+'"></i>'});
  document.getElementById("tourDots").innerHTML=dots;
}
function endTour(){
  document.getElementById("tourOv").hidden=true;document.body.style.overflow="";
  if(selected){try{localStorage.setItem("tourSeen_"+selected,"5")}catch(e){}}
}
function paintFirstView(){document.querySelectorAll("#fvGrid .fv-btn").forEach(function(b){
  var p=b.dataset.person,left=isLeft(p);b.disabled=left;
  b.innerHTML="<i>"+p.charAt(0)+"</i><span>"+p+(left?" · Left the flat":"")+"</span>";});}
function maybeTour(){
  try{if(typeof missingCase==="function"&&missingCase())return}catch(e){}
  if(!selected||showFirst)return;
  var seen=null;try{seen=localStorage.getItem("tourSeen_"+selected)}catch(e){}
  if(seen==="5")return;
  if(!document.getElementById("emailGate").hidden)return;
  /* Never stack popups: wait while an approval modal is open. */
  if(document.getElementById("chatSwapModal")||profileOpen){setTimeout(maybeTour,4000);return}
  showTour(seen?"new":"full");
}

/* ===== Per-user preferences (Settings & features) =====
   Stored on this phone per person: prefs_<name>. Nothing is hard-coded
   for one flat — every user turns features/widgets on or off for
   themselves only. */
var PREF_DEFAULTS={bath:true,groc:true,kitchen:true,ratings:true,announceBtn:true,cookmaid:true,festival:true,chat:true,chatSounds:true,chatWallpaper:"plain",chatFont:"medium",chatBotWelcome:true,chatMentionBadge:true,chatShowMedia:true,chatPhotoQuality:"balanced",chatBotJoin:false,chatVoice:true,notifications:true,pushMention:true,pushReminder:true,pushDuty:true,pushSwap:true,notifSound:true,notifSoundChoice:"chime",navPill:true,
  theme:"auto",order:"turns",wDish:true,wMonth:true,wAnnounce:true};
var prefsCache={};
function getPrefs(){
  if(!selected)return Object.assign({},PREF_DEFAULTS);
  if(prefsCache[selected])return prefsCache[selected];
  var p=Object.assign({},PREF_DEFAULTS);
  try{var raw=localStorage.getItem("prefs_"+selected);if(raw){var o=JSON.parse(raw);Object.keys(PREF_DEFAULTS).forEach(function(k){if(k in o)p[k]=o[k]})}
  /* Yash 24 Dec: bot only when @flatrota called. One-time reset of the
     old auto-join default; user can re-enable in chat settings. */
  if(localStorage.getItem("botJoinOffV1_"+selected)!=="1"){p.chatBotJoin=false;localStorage.setItem("botJoinOffV1_"+selected,"1");localStorage.setItem("prefs_"+selected,JSON.stringify(p))}}catch(e){}
  prefsCache[selected]=p;return p;
}
function savePrefs(){if(!selected)return;try{localStorage.setItem("prefs_"+selected,JSON.stringify(getPrefs()))}catch(e){}}
function setPref(key,value){getPrefs()[key]=value;savePrefs();render();toast("Saved \u2713")}
function applyThemePref(){
  var t=getPrefs().theme;
  if(t==="light"||t==="dark")document.documentElement.dataset.themePref=t;
  else document.documentElement.removeAttribute("data-theme-pref");
}
function applyPrefs(){
  applyThemePref();
  var p=getPrefs();
  function show(id,on){var el=document.getElementById(id);if(el&&!on)el.hidden=true;return el}
  function showAlways(id,on){var el=document.getElementById(id);if(el)el.hidden=!on}
  showAlways("bathTile",p.bath);
  showAlways("grocTile",p.groc);
  if(!p.kitchen)show("kitchenTile",false);
  if(!p.ratings)show("ratingsCard",false);
  showAlways("tellBtn",p.announceBtn&&p.wAnnounce);
  if(!p.announceBtn||!p.wAnnounce)show("tellBox",false);
  if(!p.wAnnounce)show("annStack",false);
  if(!p.cookmaid)show("absentLine",false);
  showAlways("menuCard",p.wDish);
  var bnChat=document.getElementById("bnChat");if(bnChat)bnChat.hidden=!p.chat;
  showAlways("weeksToggle",p.wMonth);
  if(!p.wMonth)show("weeksList",false);
  /* Home order: turns card vs menu card */
  var main=document.querySelector("main"),bath=document.getElementById("bathCard"),menu=document.getElementById("menuCard");
  var app=document.getElementById("appView"),header=app?app.querySelector("header.greet"):null;
  if(main&&bath&&menu&&app&&header){
    if(p.order==="menu"){if(menu.parentNode!==app||menu.nextElementSibling!==header)app.insertBefore(menu,header)}
    else if(menu.parentNode!==main||bath.nextElementSibling!==menu)main.insertBefore(menu,bath.nextElementSibling);
  }
  if(!p.bath){var mn=document.getElementById("myNext");if(mn)mn.hidden=true}
  if(!p.festival){
    document.documentElement.removeAttribute("data-festival");
    ["festBanner","festLayer","festLights","santaFly","xmasCorner"].forEach(function(id){var el=document.getElementById(id);if(el){el.hidden=true;if(id==="festLayer"){el.innerHTML="";el.dataset.done=""}}});
  }
}
var deleteStep=0;
function deleteAccountFlow(){
  deleteStep=1;
  document.getElementById("deleteTitle").textContent="Delete account?";
  document.getElementById("deleteText").textContent="Profile will be marked as left the flat. Upcoming duties go to the next person, announcement and reminders are removed, and flatmates cannot send mentions for new duties. Past duties, ratings and old chat messages stay in the flat record. Admin can restore the profile later.";
  document.getElementById("deleteContinue").textContent="Continue — delete account";
  document.getElementById("deleteOv").hidden=false;
}
function openSettings(){
  if(!selected)return;
  viewMode="settings";setNavState("profile");document.title="Settings · Flat Rota";pushView("#settings","Settings & features");profileOpen=true;document.body.classList.add("profile-open");
  var pv=document.getElementById("profileView");pv.hidden=false;
  document.getElementById("pvTitle").textContent="Settings & features";
  var _sh=shiftOf(selected);shiftDraft=_sh?{type:_sh.type,start:_sh.start,end:_sh.end,off:_sh.off.slice()}:{type:"",start:"",end:"",off:[]};
  renderSettings();window.scrollTo(0,0);
}
function enhanceInputs(root){
  if(!root)return;
  var today=isoDay(now.date),max=isoDay(addDays(now.date,366)),minPast=isoDay(addDays(now.date,-366));
  root.querySelectorAll('input[type="date"]').forEach(function(inp){
    if(!inp.min)inp.min=/cook|maid/i.test(inp.id)?minPast:today;
    if(!inp.max)inp.max=max;
  });
  root.querySelectorAll('input[id*="Name"],input[data-name-input]').forEach(function(inp){
    inp.maxLength=30;inp.autocomplete="name";inp.autocapitalize="words";inp.spellcheck=false;
  });
  root.querySelectorAll('input[type="tel"]').forEach(function(inp){inp.autocomplete="tel";inp.inputMode="tel";inp.maxLength=15});
}
function renderSettings(){
  var body=document.getElementById("profileBody");
  if(!profileOpen||!selected||!body)return;
  var p=getPrefs(),away=awayRange(selected);
  function toggleRow(key,title,sub){
    return '<div class="set-row"><div class="set-main"><div class="set-title">'+title+'</div><div class="set-sub">'+sub+'</div></div>'
      +'<button type="button" class="switch'+(p[key]?" on":"")+'" data-pref="'+key+'" role="switch" aria-checked="'+(p[key]?"true":"false")+'" aria-label="'+title+'"><i></i></button></div>';
  }
  function segRow(key,title,sub,options){
    return '<div class="set-row" style="flex-direction:column;align-items:stretch"><div class="set-main"><div class="set-title">'+title+'</div><div class="set-sub">'+sub+'</div></div>'
      +'<div class="seg" role="group" aria-label="'+title+'">'
      +options.map(function(o){return '<button type="button" data-seg="'+key+':'+o[0]+'" class="'+(p[key]===o[0]?"on":"")+'" aria-pressed="'+(p[key]===o[0]?"true":"false")+'">'+o[1]+'</button>'}).join("")
      +'</div></div>';
  }
  var html='<section class="card"><div class="hist-hero"><p>Some choices apply only on this phone. A few — name, away dates and cook — are for the whole flat and are marked so.</p></div>'+'<div class="set-nav"><button type="button" data-setnav="setSecProfile">My profile</button><button type="button" data-setnav="setSecShift">Shift</button><button type="button" data-setnav="setSecFeatures">Features</button><button type="button" data-setnav="setSecDash">Home page</button><button type="button" data-setnav="setSecCook">Cook</button></div>';
  /* My profile */
  html+='<div class="prof-sec" id="setSecProfile"><h3>My profile — for the whole flat</h3><p>Display name is seen by everyone. Away dates shift duties for everyone.</p>'
    +'<div class="set-row" style="flex-direction:column;align-items:stretch"><div class="set-main"><div class="set-title">Display name</div><div class="set-sub">The name everyone sees in the app.</div></div>'
    +'<div class="set-input-row"><input id="setName" maxlength="30" autocomplete="name" autocapitalize="words" spellcheck="false" value="'+esc(dn(selected))+'" aria-label="Display name"><button class="adm-btn primary" id="setNameSave" type="button">Save name</button></div><p class="set-hint" id="setNameHint">Change the name to enable Save name. Everyone will see the new name.</p></div>'
    +'<div class="set-row" style="flex-direction:column;align-items:stretch"><div class="set-main"><div class="set-title">I am away</div><div class="set-sub">Add travel dates. Duties in between go to the next person automatically.</div></div>'
    +(away?'<p style="color:var(--ink);font-weight:750">Away: '+fmtDay(away.from)+' '+monthShort(away.from)+' \u2013 '+fmtDay(away.to)+' '+monthShort(away.to)+'</p>':"")
    +'<div class="date-pair"><label>From<input type="date" id="setAwayFrom" value="'+(away?isoDay(away.from):"")+'" aria-label="Away from"></label><label>To<input type="date" id="setAwayTo" value="'+(away?isoDay(away.to):"")+'" aria-label="Away to"></label></div>'
    +'<div class="ov-btns">' +(away?'<button type="button" id="setAwayClear">Clear saved away dates</button>':'<button type="button" id="setAwayClear" disabled>No away dates saved</button>') + '<button type="button" class="primary" id="setAwaySave">Save away dates</button></div></div>'
    +'</div>';

  /* My shift and week off */
  var shD=shiftDraft||{type:"",start:"",end:"",off:[]};
  var dayOrder=[[1,"Mon"],[2,"Tue"],[3,"Wed"],[4,"Thu"],[5,"Fri"],[6,"Sat"],[0,"Sun"]];
  html+='<div class="prof-sec" id="setSecShift"><h3>My shift and week off</h3><p>Add work timings. The monthly kitchen duty is planned around the week off. Bathroom duty stays on Sunday.</p>'
    +(shiftSentence(selected,true)?'<p style="color:var(--ink);font-weight:750">'+esc(shiftSentence(selected,true))+'</p>':"")
    +'<div class="set-row" style="flex-direction:column;align-items:stretch"><div class="set-main"><div class="set-title">My shift</div><div class="set-sub">Day, night or rotating shift. Timings are optional.</div></div>'
    +'<select class="shift-select" id="setShiftType" aria-label="My shift">'
    +[["","Not set"],["Day","Day shift"],["Night","Night shift"],["Rotating","Rotating shift"]].map(function(o){return '<option value="'+o[0]+'"'+(shD.type===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")
    +'</select>'
    +'<div class="date-pair" style="margin-top:8px"><label>Shift starts<input type="time" id="setShiftStart" value="'+esc(shD.start||"")+'" aria-label="Shift start time"></label>'
    +'<label>Shift ends<input type="time" id="setShiftEnd" value="'+esc(shD.end||"")+'" aria-label="Shift end time"></label></div></div>'
    +'<div class="set-row" style="flex-direction:column;align-items:stretch"><div class="set-main"><div class="set-title">My week off</div><div class="set-sub">Tap weekly off day or days. Kitchen duty will be suggested on the week off.</div></div>'
    +'<div class="day-chips" role="group" aria-label="My week off days">'
    +dayOrder.map(function(d){var on=shD.off.indexOf(d[0])!==-1;return '<button type="button" data-offday="'+d[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+(on?"true":"false")+'">'+d[1]+'</button>'}).join("")
    +'</div>'
    +'<div class="ov-btns"><button type="button" id="setShiftClear">Clear</button><button type="button" class="primary" id="setShiftSave">Save shift and week off</button></div></div>'
    +'</div>';
  /* Features */
  html+='<div class="prof-sec" id="setSecFeatures"><h3>Features — only on my home page</h3><p>These switches only show or hide cards on the home page. They never switch a duty off for the flat.</p>'
    +toggleRow("bath","Show bathroom duty card","Whose turn it is to clean the bathroom, on the home page.")
    +toggleRow("groc","Show groceries card","Whose week it is to order groceries and set the menu, on the home page.")
    +toggleRow("kitchen","Kitchen organise","The once-a-month kitchen organising duty.")
    +toggleRow("ratings","Ratings","Rate a duty after it is done. Averages are in My profile.")
    +toggleRow("announceBtn","Make an announcement button","The button to post a message for everyone. It stays until removed.")
    +toggleRow("cookmaid","Cook line","Shows on home only on days the cook is not coming.")
    +toggleRow("festival","Festival themes","Colours and decorations around festivals, like Christmas and Diwali.")
    +toggleRow("navPill","Floating pill navigation","The bottom bar floats as a pill and shrinks on scroll. Tap a tab to change screen. Turn off for the old flat bar.")
    +toggleRow("chat","Flat chat (Message button)","One group chat for all flatmates, from the Message button at the bottom. Turning this off hides the button in this profile only.")
    +toggleRow("chatSounds","Chat sounds","A soft sound when a message is sent, and when a new message from someone else arrives while the app is open.")
    +toggleRow("pushMention","Phone notification when mentioned","A mention with @ arrives in flat chat. Turn notifications on inside chat settings (gear button).")
    +toggleRow("pushReminder","Phone notification for reminders","A reminder set in chat is due.")
    +toggleRow("pushDuty","Phone notification for my duties","Duty is near, or a turn shifted.")
    +toggleRow("pushSwap","Phone notification for swap approvals","A duty shift request needs Approve or Reject.")
    +'</div>';
  /* Dashboard */
  html+='<div class="prof-sec" id="setSecDash"><h3>My home page</h3><p>How the home page looks. Changes apply straight away.</p>'
    +segRow("theme","Theme","Light, dark, or follow the phone.",[["auto","Auto"],["light","Light"],["dark","Dark"]])
    +segRow("order","Home order","What shows first when the app opens.",[["turns","Turns first"],["menu","Menu before duties"]])
    +toggleRow("wDish","Today's dish card","Today's food and the week menu on the home page.")
    +toggleRow("wMonth","Month view","Duties for this month, below the cards.")
    +toggleRow("wAnnounce","Announcements","Messages posted for everyone, at the top of home.")
    +'</div>';
  /* Cook and maid — controls live only here */
  html+='<div class="prof-sec" id="setSecCook"><h3>Cook — for the whole flat</h3><p>Marking the cook absent tells everyone. The cook is assumed present unless marked absent. A mark for today can be undone.</p>'
    +attendanceHTML()+'</div>';
  /* Data, backup/export, diagnostics */
  html+='<div class="prof-sec" id="setSecData"><h3>Data and app health</h3><p>App health shows how fast the last update loaded on this phone. Privacy note: flat data lives in a Google Sheet that anyone with the sheet link can read, so never put passwords, bank details or secrets in chat, menu or notes. Bot chat is private in the app, but its messages are stored in that same sheet.</p>'
    +'<div class="set-row"><div class="set-main"><div class="set-title">App health</div><div class="set-sub" id="setDiag">Version ghost-6 · last load '+(diag.loadMs==null?"—":diag.loadMs+" ms")+' · errors: '+diag.errors.length+'</div></div><button class="adm-btn" id="setDiagClear" type="button">Clear log</button></div>'
    +'</div>';
  /* Guide + delete */
  html+='<div class="prof-sec"><h3>App guide</h3><p>New here, or want a refresher? Take the quick tour.</p>'
    +'<button class="adm-btn primary" id="setGuide" type="button" style="width:100%;padding:13px">Start the app guide</button></div>'
    +'<div class="prof-sec"><h3>Account</h3><p>Leaving the flat? This removes the profile. Duty history stays for the flat record.</p>'
    +'<button class="delete-btn" id="setDelete" type="button">Delete my account</button></div>'
    +'</section>';
  body.innerHTML=html;
  body.querySelectorAll("[data-setnav]").forEach(function(b){b.addEventListener("click",function(){var el=document.getElementById(b.dataset.setnav);if(el)el.scrollIntoView({behavior:"smooth",block:"start"})})});
  [["setName","setNameSave"],["setEmail","setEmailSave"]].forEach(function(pair){var inp=document.getElementById(pair[0]),btn=document.getElementById(pair[1]);if(!inp||!btn)return;var orig=inp.value;btn.disabled=true;inp.addEventListener("input",function(){btn.disabled=!inp.value.trim()||inp.value.trim()===orig.trim()})});
  var pathLeave=document.getElementById("ssPathLeave");
  if(pathLeave)pathLeave.addEventListener("click",function(){
    ssAwayOpen=true;ssSwapDuty=null;ssSwapTo=null;
    if(!ssAwayFrom&&away){ssAwayFrom=isoDay(away.from);ssAwayTo=isoDay(away.to)}
    renderSwapShift();
    var lh=document.getElementById("ssLeaveHead");if(lh)lh.scrollIntoView({behavior:"smooth",block:"start"});
  });
  var pathSwap=document.getElementById("ssPathSwap");
  if(pathSwap)pathSwap.addEventListener("click",function(){
    var first=body.querySelector("[data-ss-swap]");
    if(first)first.scrollIntoView({behavior:"smooth",block:"center"});
  });
  body.querySelectorAll("[data-pref]").forEach(function(b){b.addEventListener("click",function(){
    var k=b.dataset.pref;var v=!getPrefs()[k];setPref(k,v);b.classList.toggle("on",v);b.setAttribute("aria-checked",v?"true":"false");
    if(k==="chat"||k==="navPill"||k==="festival")render();
  })});
  body.querySelectorAll("[data-seg]").forEach(function(b){b.addEventListener("click",function(){
    var parts=b.dataset.seg.split(":");setPref(parts[0],parts[1]);
    body.querySelectorAll('[data-seg^="'+parts[0]+':"]').forEach(function(x){var on=x.dataset.seg===parts[0]+":"+parts[1];x.classList.toggle("on",on);x.setAttribute("aria-pressed",on?"true":"false")});
    if(parts[0]==="order")render();
  })});
  document.getElementById("setNameSave").addEventListener("click",function(){
    var v=document.getElementById("setName").value.trim();
    if(!v){toast("Name cannot be blank");return}
    displayNames[selected]=v;closeProfile();render();
    adminSend("Name",{person:selected,name:v},"Name changed");
  });
  var _ses=document.getElementById("setEmailSave");if(_ses)_ses.addEventListener("click",function(){
    var v=document.getElementById("setEmail").value.trim();
    if(v.indexOf("@")===-1||v.indexOf(".")===-1){toast("That email doesn't look right");return}
    var b=this;b.disabled=true;b.textContent="Saving\u2026";
    pendingSet("email:"+selected,v);sheetEmails[selected]=v;closeProfile();render();toast("Reminder email saved \u2713");
    sendToSheet(selected,"Email","",v).then(function(){})
    .catch(function(){b.disabled=false;b.textContent="Save email";toast("Couldn't send \u2014 check connection")});
  });
  document.getElementById("setAwaySave").addEventListener("click",function(){
    var f=document.getElementById("setAwayFrom").value,t=document.getElementById("setAwayTo").value||f;
    if(!f){toast("Pick away dates first");return}if(t<f){toast("End date is before start date");return}
    awayMap[selected]=f+"|"+t;closeProfile();render();
    settingSend("away_"+selected,f+"|"+t,"Away dates saved");
  });
  document.getElementById("setAwayClear").addEventListener("click",function(){
    if(!awayRange(selected)){toast("No away dates saved");return}
    awayMap[selected]="";closeProfile();render();
    settingSend("away_"+selected,"","Away dates cleared");
  });

  function readShiftDraft(){
    if(!shiftDraft)shiftDraft={type:"",start:"",end:"",off:[]};
    var t=document.getElementById("setShiftType"),a=document.getElementById("setShiftStart"),b=document.getElementById("setShiftEnd");
    if(t)shiftDraft.type=t.value;if(a)shiftDraft.start=a.value;if(b)shiftDraft.end=b.value;
    return shiftDraft;
  }
  body.querySelectorAll("[data-offday]").forEach(function(b){b.addEventListener("click",function(){
    var d=readShiftDraft(),day=+b.dataset.offday,i=d.off.indexOf(day);
    if(i===-1)d.off.push(day);else d.off.splice(i,1);
    renderSettings();
  })});
  document.getElementById("setShiftSave").addEventListener("click",function(){
    var d=readShiftDraft();
    if(!d.type&&!d.off.length){toast("Pick a shift or week off first");return}
    var val=JSON.stringify({type:d.type,start:d.start,end:d.end,off:d.off});
    shiftMap[selected]=JSON.parse(val);closeProfile();render();
    settingSend("shift_"+selected,val,"Shift and week off saved");
  });
  document.getElementById("setShiftClear").addEventListener("click",function(){
    shiftMap[selected]=null;shiftDraft={type:"",start:"",end:"",off:[]};closeProfile();render();
    settingSend("shift_"+selected,"","Shift and week off cleared");
  });
  bindAttendance(body,renderSettings);enhanceInputs(body);
  document.getElementById("setGuide").addEventListener("click",function(){showTour("full")});
  var dc=document.getElementById("setDiagClear");
  if(dc)dc.addEventListener("click",function(){diag.errors=[];try{localStorage.removeItem("rotaDiagErrors")}catch(e){}renderSettings();toast("Error log cleared ✓")});
  document.getElementById("setDelete").addEventListener("click",deleteAccountFlow);
}

function loadAdmin(){
  return gvizLoad("Admin",true).then(function(resp){
    if(resp&&resp.table&&resp.table.rows)resp.table.rows.forEach(function(row){
      var k=cellVal(row,0).trim(),v=cellVal(row,1).trim();
      var ps=pendingGet("setting:"+k);if(ps!==null){if(ps===v)pendingClear("setting:"+k);else v=ps}
      if(k==="announcement")announcement=v;
      if(k==="flat_label")flatLabel=v;
      if(k==="kitchen_enabled")kitchenEnabled=(v!=="no");
      if(k==="kitchen_people"&&v)kitchenPeople=v.split(",").map(function(x){return x.trim()});
      if(k==="kitchen_done"){var pk=pendingGet("kitchenDone");if(pk&&v===pk)pendingClear("kitchenDone");kitchenDoneMonth=pk||v}
      if(k==="kitchen_override_person")kitchenOverridePerson=v;
      if(k==="kitchen_override_date"){var kd2=parseGvizDate(v);kitchenOverrideDate=kd2?isoDay(kd2):v}
      if(k==="theme"&&v)adminTheme={id:v,from:cellVal(row,2).trim(),to:cellVal(row,3).trim()};
      if(k.indexOf("name_")===0&&v)displayNames[k.slice(5)]=v;
      if(k==="contacts"&&v){try{var cl=JSON.parse(v);if(Array.isArray(cl))contactsList=cl}catch(e){}}
      if(k==="user_announcement")userAnnouncement=v;
      if(k.indexOf("announcement_")===0){var ap=k.slice(13),av=v,ai=av.indexOf("|");if(!(ap in annLocal)){if(av&&ai>0)userAnnouncements[ap]={date:av.slice(0,ai),text:av.slice(ai+1)};else delete userAnnouncements[ap]}else if((annLocal[ap]||"")===av)delete annLocal[ap]}
      if(k==="cook_absent")cookAbsent=v;
      if(k==="maid_absent")maidAbsent=v;
      if(k.indexOf("away_")===0)awayMap[k.slice(5)]=v;
      if(k.indexOf("left_")===0){if(v)leftMap[k.slice(5)]=v;else delete leftMap[k.slice(5)]}
      if(k.indexOf("shift_")===0){try{shiftMap[k.slice(6)]=v?JSON.parse(v):null}catch(e){shiftMap[k.slice(6)]=null}}
      if(k==="swap_request"){try{swapRequest=v?JSON.parse(v):null}catch(e){swapRequest=null}}
      if(k==="dish_requests"){try{var dr=JSON.parse(v||"[]");if(Array.isArray(dr))dishRequests=dr}catch(e){}}
    });
    if(typeof checkSwapPopup==="function")checkSwapPopup();
    if(typeof paintFirstView==="function")paintFirstView();
  var fvc=document.getElementById("fvCancel");
  if(fvc){fvc.hidden=!selected;fvc.onclick=function(){showFirst=false;render()};}
  }).catch(function(){});
}
function openAdmin(){
  viewMode="admin";setNavState("profile");document.title="Admin · Flat Rota";pushView("#admin","Admin");profileOpen=true;document.body.classList.add("profile-open");
  var pv=document.getElementById("profileView");pv.hidden=false;
  document.getElementById("pvTitle").textContent="Admin";
  renderAdmin();window.scrollTo(0,0);
}
function adminSend(task,value,msg){
  return sendToSheet("Admin","Admin",task,JSON.stringify(value)).then(function(){toast(msg+" \u2713")}).catch(function(){toast("Couldn't send \u2014 check connection")});
}
function leftPeopleAdminHTML(){
  var left=PEOPLE.filter(isLeft);if(!left.length||!adminUnlocked)return "";
  return '<div class="adm-sec"><h3>People who left the flat</h3><p>Restore brings them back into rotations and mentions. Past history stays either way.</p>'
    +left.map(function(p){return '<div class="ss-saved"><span><b>'+esc(dn(p))+'</b> left on '+esc(leftMap[p])+'. Past history stays.</span>'
      +'<button type="button" data-restore-person="'+esc(p)+'">Restore</button></div>'}).join("")+'</div>';
}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-restore-person]");if(!b)return;
  var p=b.getAttribute("data-restore-person");
  delete leftMap[p];paintFirstView();renderAdmin();
  settingSend("left_"+p,"",dn(p)+" restored");
});
function renderAdmin(){
  var body=document.getElementById("profileBody");
  if(!profileOpen||!body)return;
  if(!adminUnlocked){
    body.innerHTML='<section class="card"><div class="hist-hero"><p>Admin is only for the flat manager. It can change duties, names, reminder emails and contacts for everyone. Without the manager role, go back.</p><p style="margin-top:8px">Note: this password is a convenience lock on this phone, not real security. Real login/PIN comes before selling the app.</p></div>'
      +'<div class="adm-pass"><input class="adm-input" id="admPass" type="password" inputmode="numeric" placeholder="Password" aria-label="Admin password"/><button class="adm-btn primary" id="admUnlock" type="button">Unlock</button></div>'
      +'<p class="adm-error" id="admError" role="alert" hidden style="text-align:center;padding:0 20px 10px">Wrong password. Try again.</p><div style="text-align:center;padding:0 20px 22px"><button class="adm-btn" type="button" id="admBack">Go back</button></div></section>';
    document.getElementById("admBack").addEventListener("click",function(){closeProfile();if(!selected){showFirst=true;render()}});
    var inp=document.getElementById("admPass");
    function tryUnlock(){
      var v=inp.value;
      function fail(){inp.value="";inp.placeholder="Password";document.getElementById("admError").hidden=false;inp.focus()}
      if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
        crypto.subtle.digest("SHA-256",new TextEncoder().encode(v)).then(function(buf){
          var hex=Array.from(new Uint8Array(buf)).map(function(b){return b.toString(16).padStart(2,"0")}).join("");
          if(hex==="158a323a7ba44870f23d96f1516dd70aa48e9a72db4ebb026b0a89e212a208ab"){adminUnlocked=true;renderAdmin();toast("Welcome, boss \u2713")}else fail();
        }).catch(fail);
      }else fail();
    }
    document.getElementById("admUnlock").addEventListener("click",tryUnlock);
    inp.addEventListener("keydown",function(e){if(e.key==="Enter")tryUnlock()});
    setTimeout(function(){try{inp.focus()}catch(e){}},300);
    return;
  }
  var cur=rawMergedWeek(currentWeekData()), prev=rawMergedWeek(weeks[0]);
  var curEff=mergedWeek(currentWeekData());
  var html='<section class="card"><div class="hist-hero"><h2>Master control</h2><p>Pick a tile. Changes apply for everyone within minutes.</p></div>';
  var ADM_TILES=[["force","Force update","Push changes live for everyone"],["themes","Themes","Try or set festival themes"],["duties","Duties","Change person, done, reset"],["flat","Flat settings","Duties on/off, who is included"],["contacts","Contacts","Important numbers, one-tap call"],["announce","Announcement","Message for everyone"],["people","People","Away dates, names, rewards"],["emails","Reminder emails","Who gets email reminders"]];
  html+='<div class="adm-tiles">'+ADM_TILES.map(function(t){return '<button type="button" class="adm-tile'+(adminSection===t[0]?" on":"")+'" data-adm-tile="'+t[0]+'">'+t[1]+'<small>'+t[2]+'</small></button>'}).join("")+'</div>';

  html+=leftPeopleAdminHTML();html+='<div class="adm-sec"><h3>Force update now</h3><p>Push every change live for all users right now. No waiting.</p>'
    +'<button class="adm-btn primary" id="forceUpdate" type="button" style="width:100%;padding:14px;font-size:15px">Force update now</button></div>';
  /* Themes */
  html+='<div class="adm-sec"><h3>Themes</h3><p>Try shows a theme once, only on this phone. Set applies it for everyone between the selected dates. Auto themes still work on their own.</p>';
  FESTIVALS.forEach(function(f){
    html+='<div class="adm-row"><span class="fb-ic" style="color:'+f.colors[0]+'">'+f.icon+'</span><div class="a-main"><div class="a-title">'+f.name+'</div></div>'
      +'<button class="adm-btn" data-try="'+f.id+'" type="button">Try</button>'
      +'<button class="adm-btn primary" data-settheme="'+f.id+'" type="button">Set</button></div>';
  });
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Manual theme dates</div><div class="a-sub">Used after tapping Set above</div></div>'
    +'<input class="adm-input" type="date" id="themeFrom" value="'+isoDay(now.date)+'"/><input class="adm-input" type="date" id="themeTo" value="'+isoDay(addDays(now.date,7))+'"/></div>';
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Remove manual theme</div><div class="a-sub">Back to automatic festival themes</div></div>'
    +'<button class="adm-btn danger" id="themeRemove" type="button">Remove</button></div></div>';
  /* Duties */
  function dutyRow(title,person,status,monday,task,people,effPerson,effNote){
    var opts=people.map(function(p){return '<option value="'+p+'"'+(p===person?" selected":"")+'>'+esc(dn(p))+'</option>'}).join("");
    var shiftLine=(effPerson&&effPerson!==person)?'<div class="a-sub">Away shift: '+esc(dn(effPerson))+' will do it. '+(effNote?esc(effNote):"")+'</div>':"";
    return '<div class="adm-row"><div class="a-main"><div class="a-title">'+title+'</div><div class="a-sub">Now: '+esc(dn(person))+' \u00b7 '+esc(status)+'</div>'+shiftLine+'</div>'
      +'<label class="duty-change">Change to:<select class="adm-input" data-duty-person="'+task+'|'+isoDay(monday)+'" aria-label="Change duty person">'+opts+'</select></label>'
      +'<button class="adm-btn" data-duty-done="'+task+'|'+isoDay(monday)+'" type="button">Mark done</button>'
      +'<button class="adm-btn danger" data-duty-reset="'+task+'|'+isoDay(monday)+'" type="button" title="Back to Pending and clear any extended date">Reset</button></div>';
  }
  html+='<div class="adm-sec"><h3>Duties</h3><p>Pick a name under Change to: and it applies straight away. Reset puts the duty back to Pending and clears any extended date.</p>';
  html+=dutyRow("Bathroom \u00b7 "+fmtDay(bathDutyDate(prev))+" "+monthShort(bathDutyDate(prev)),prev.bath,prev.bathStatus||"Pending",prev.monday,"Bathroom",BATH_CYCLE);
  html+=dutyRow("Bathroom \u00b7 "+fmtDay(bathDutyDate(cur))+" "+monthShort(bathDutyDate(cur)),cur.bath,cur.bathStatus||"Pending",cur.monday,"Bathroom",BATH_CYCLE,curEff.bath,curEff.bathNote);
  html+=dutyRow("Groceries + menu \u00b7 order "+fmtDay(addDays(cur.monday,-1))+" "+monthShort(addDays(cur.monday,-1)),cur.groc,cur.grocStatus||"Pending",cur.monday,"Groceries",PEOPLE,curEff.groc,curEff.grocNote);
  var nxt=rawMergedWeek(weeks[2]||cur);
  var nxtEff=mergedWeek(weeks[2]||cur);
  html+=dutyRow("Groceries next \u00b7 order "+fmtDay(addDays(nxt.monday,-1))+" "+monthShort(addDays(nxt.monday,-1)),nxt.groc,nxt.grocStatus||"Pending",nxt.monday,"Groceries",PEOPLE,nxtEff.groc,nxtEff.grocNote);
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Reset menu for '+weekRangeLbl(cur.monday)+'</div><div class="a-sub">The menu becomes blank again</div></div>'
    +'<button class="adm-btn danger" id="menuReset" type="button">Reset menu</button></div></div>';
  html+='<div class="adm-sec"><h3>Flat settings</h3><p>Every flat is different. Turn duties on or off and choose who is included \u2014 set it as needed.</p>'
    +'<div class="adm-row"><div class="a-main"><div class="a-title">Kitchen organise</div><div class="a-sub">Once a month, last Sunday</div></div>'
    +'<button class="adm-btn '+(kitchenEnabled?"primary":"")+'" id="kitchenToggle" type="button">'+(kitchenEnabled?"On":"Off")+'</button></div>'
    +'<p style="margin:8px 2px 2px">Kitchen duty is not random. It goes in this fixed order, one person each month. Use the arrows to set who is 1st, 2nd and 3rd.</p>';
  var kOrd=["1st","2nd","3rd","4th","5th","6th"];
  kitchenPeople.forEach(function(p,i){
    html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+kOrd[i]+" \u00b7 "+esc(dn(p))+'</div><div class="a-sub">Kitchen rotation order</div></div>'
      +'<button class="adm-btn" data-kitchen-move="'+p+'|-1" type="button" aria-label="Move '+esc(dn(p))+' earlier"'+(i===0?" disabled":"")+'>\u2191</button>'
      +'<button class="adm-btn" data-kitchen-move="'+p+'|1" type="button" aria-label="Move '+esc(dn(p))+' later"'+(i===kitchenPeople.length-1?" disabled":"")+'>\u2193</button>'
      +'<button class="adm-btn primary" data-kitchen-person="'+p+'" type="button">Included</button></div>';
  });
  PEOPLE.forEach(function(p){
    if(kitchenPeople.indexOf(p)!==-1)return;
    html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+esc(dn(p))+'</div><div class="a-sub">Not in kitchen rotation</div></div>'
      +'<button class="adm-btn" data-kitchen-person="'+p+'" type="button">Not included</button></div>';
  });
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Flat name</div><div class="a-sub">Shown at the bottom of the app</div></div></div>'
    +'<div class="adm-dates"><input class="adm-input" id="flatLabelInput" value="'+esc(flatLabel)+'" placeholder="e.g. Flat name" aria-label="Flat name"></div>'
    +'<button class="adm-btn primary" id="flatLabelSave" type="button">Save flat name</button>';
  var kdAdm=(typeof kitchenDuty==="function")?kitchenDuty():null;
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Kitchen duty \u2014 manual change</div><div class="a-sub">Change the person or date for this month only. Everyone sees the new date.'
    +(kdAdm&&shiftOf(kdAdm.person)&&shiftOf(kdAdm.person).off.length?(" "+esc(dn(kdAdm.person))+"'s week off is "+weekOffNames(kdAdm.person)+"."):"")
    +'</div></div></div>'
    +'<div class="adm-dates"><select id="kitchenOvPerson" aria-label="Kitchen person this month">'
    +PEOPLE.map(function(p){return '<option'+((kitchenOverridePerson||"")===p?" selected":"")+'>'+p+'</option>'}).join("")
    +'</select><input type="date" id="kitchenOvDate" value="'+esc(kitchenOverrideDate)+'" aria-label="Kitchen date this month"></div>'
    +'<button class="adm-btn primary" id="kitchenOvSave" type="button">Save this month</button>';
  html+='</div>';
  html+='<div class="adm-sec"><h3>Announcement</h3><p>One message shown to everyone on the home page. It stays until removed. Each member has their own announcement from Make an announcement. It stays until that member removes it, and nobody can overwrite another member\u2019s announcement.</p>'
    +'<div class="adm-row"><input class="adm-input" id="annInput" style="flex:1 1 180px;max-width:none" placeholder="e.g. Cook will not come tomorrow" value="'+esc(announcement)+'"/>'
    +'<button class="adm-btn primary" id="annSave" type="button">Show announcement</button><button class="adm-btn danger" id="annClear" type="button">Remove</button></div></div>';
  html+='<div class="adm-sec"><h3>Reminder emails</h3><p>Who can receive reminder emails. Blank means no email reminders for them.</p>';
  PEOPLE.forEach(function(p){
    html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+esc(dn(p))+'</div><div class="a-sub">'+esc(sheetEmails[p]||"No email saved")+'</div></div>'
      +'<input class="adm-input" type="email" data-adm-email="'+p+'" value="'+esc(sheetEmails[p]||"")+'" placeholder="email" aria-label="Reminder email for '+esc(p)+'"/>'
      +'<button class="adm-btn primary" data-adm-email-save="'+p+'" type="button">Save</button></div>';
  });
  html+='</div>';

  /* Contacts */
  html+='<div class="adm-sec"><h3>Contacts</h3><p>Important numbers shown in the menu with a Call button. Set them for the flat.</p>';
  contactsList.forEach(function(c,i){
    if(contactEditIdx===i){
      html+='<div class="adm-dates"><input class="adm-input" id="ceName" value="'+esc(c.name||"")+'" aria-label="Contact name"><input class="adm-input" id="ceRole" value="'+esc(c.role||"")+'" aria-label="Contact role"><input class="adm-input" id="cePhone" value="'+esc(c.phone||"")+'" aria-label="Contact phone"></div>'
        +'<div class="adm-row"><button class="adm-btn primary" data-contact-save="'+i+'" type="button">Save</button><button class="adm-btn" data-contact-cancel="1" type="button">Cancel</button></div>';
    }else{
      html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+esc(c.name||"")+'</div><div class="a-sub">'+esc(c.role||"")+' \u00b7 '+esc(fmtPhone(c.phone))+'</div></div>'
        +'<button class="adm-btn" data-contact-edit="'+i+'" type="button" aria-label="Edit contact">\u270e Edit</button>'
        +'<button class="adm-btn danger" data-contact-del="'+i+'" type="button">Remove</button></div>';
    }
  });
  html+='<div class="adm-dates"><input class="adm-input" id="contactName" placeholder="Name" aria-label="Contact name"><input class="adm-input" id="contactRole" placeholder="Role" aria-label="Contact role"><input class="adm-input" id="contactPhone" placeholder="Phone" aria-label="Contact phone"></div>'
    +'<button class="adm-btn primary" id="contactAdd" type="button">Add contact</button></div>';
  /* People & rewards */
  html+='<div class="adm-sec"><h3>People</h3><p>Away dates, reward points and pending ratings. Manual changes, no need to ask anyone.</p>';
  PEOPLE.forEach(function(p){
    var aw=awayRange(p);
    html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+esc(dn(p))+'</div><div class="a-sub">'
      +(aw?("Away "+fmtDay(aw.from)+" "+monthShort(aw.from)+" \u2013 "+fmtDay(aw.to)+" "+monthShort(aw.to)):"Not away")
      +' \u00b7 Reward points '+rewardProgress(p)+'/3 \u00b7 Pending ratings '+pendingRatingCount(p)+'</div></div></div>';
  });
  html+='<p style="margin-top:10px">Manual controls: pick a person, change anything, tap Save. It applies for everyone. Each person can also set their own away dates in Settings &amp; features.</p>';
  var admP=window.__admPerson||PEOPLE[0];
  var admSh=shiftOf(admP)||{type:"",start:"",end:"",off:[]};
  var admDraft=window.__admShiftDraft;
  if(!admDraft||admDraft.person!==admP){admDraft={person:admP,type:admSh.type,start:admSh.start,end:admSh.end,off:admSh.off.slice()};window.__admShiftDraft=admDraft}
  html+='<div class="adm-row"><div class="a-main"><div class="a-title">Person</div><div class="a-sub">Whose details are being changed</div></div>'
    +'<select class="adm-input" id="admPersonSel" aria-label="Person to edit">'
    +PEOPLE.map(function(p){return '<option value="'+p+'"'+(p===admP?" selected":"")+'>'+esc(dn(p))+'</option>'}).join("")
    +'</select></div>'
    +(shiftSentence(admP,false)?'<p style="color:var(--ink);font-weight:750">'+esc(shiftSentence(admP,false))+'</p>':"")
    +'<div class="adm-row"><div class="a-main"><div class="a-title">Shift</div><div class="a-sub">Day, night or rotating. Timings optional.</div></div>'
    +'<select class="adm-input" id="admShiftType" aria-label="Shift type">'
    +[["","Not set"],["Day","Day shift"],["Night","Night shift"],["Rotating","Rotating shift"]].map(function(o){return '<option value="'+o[0]+'"'+(admDraft.type===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")
    +'</select></div>'
    +'<div class="date-pair"><label>Shift starts<input type="time" id="admShiftStart" value="'+esc(admDraft.start||"")+'" aria-label="Shift start"></label>'
    +'<label>Shift ends<input type="time" id="admShiftEnd" value="'+esc(admDraft.end||"")+'" aria-label="Shift end"></label></div>'
    +'<div class="a-title" style="display:none">Week off</div><div class="a-sub" style="display:none">Tap the weekly off day or days. Kitchen duty is suggested on the week off. Bathroom stays Sunday.</div>'
    +'<div class="day-chips" style="display:none" role="group" aria-label="Week off days">'
    +[[1,"Mon"],[2,"Tue"],[3,"Wed"],[4,"Thu"],[5,"Fri"],[6,"Sat"],[0,"Sun"]].map(function(d){var on=admDraft.off.indexOf(d[0])!==-1;return '<button type="button" data-adm-offday="'+d[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+(on?"true":"false")+'">'+d[1]+'</button>'}).join("")
    +'</div>'
    +'<div class="ov-btns"><button type="button" id="admShiftClear">Clear shift</button><button type="button" class="primary" id="admShiftSave">Save shift and week off</button></div>'
    +'<div class="a-title" style="margin-top:10px">Away dates</div><div class="a-sub">Duties in between go to the next person.</div>'
    +'<div class="date-pair"><label>From<input type="date" id="admAwayFrom" aria-label="Away from"></label><label>To<input type="date" id="admAwayTo" aria-label="Away to"></label></div>'
    +'<div class="ov-btns"><button type="button" id="admAwayClear">Clear away dates</button><button type="button" class="primary" id="admAwaySave">Save away dates</button></div>'
    +'</div>';
  /* Names */
  html+='<div class="adm-sec"><h3>Names</h3><p>Change how a name shows in the app.</p>';
  PEOPLE.forEach(function(p){
    html+='<div class="adm-row"><div class="a-main"><div class="a-title">'+esc(p)+'</div></div>'
      +'<input class="adm-input" data-name-input="'+p+'" value="'+esc(dn(p))+'" aria-label="New name for '+esc(p)+'"/>'
      +'<button class="adm-btn primary" data-name-save="'+p+'" type="button">Save</button></div>';
  });
  html+='</div></section>';
  body.innerHTML=html;

  body.querySelectorAll("[data-adm-tile]").forEach(function(b){b.addEventListener("click",function(){adminSection=b.dataset.admTile;renderAdmin()})});
  enhanceInputs(body);
  body.querySelectorAll("[data-name-save]").forEach(function(b){var inp=body.querySelector('[data-name-input="'+b.dataset.nameSave+'"]');if(!inp)return;var orig=inp.value;b.disabled=true;inp.addEventListener("input",function(){b.disabled=!inp.value.trim()||inp.value.trim()===orig.trim()})});
  var ADM_ORDER=["force","themes","duties","flat","announce","emails","contacts","people","people"];
  body.querySelectorAll(".adm-sec").forEach(function(sec,i){sec.hidden=ADM_ORDER[i]!==adminSection});
  body.querySelectorAll("[data-contact-edit]").forEach(function(b){b.addEventListener("click",function(){contactEditIdx=+b.dataset.contactEdit;renderAdmin()})});
  body.querySelectorAll("[data-contact-cancel]").forEach(function(b){b.addEventListener("click",function(){contactEditIdx=-1;renderAdmin()})});
  body.querySelectorAll("[data-contact-save]").forEach(function(b){b.addEventListener("click",function(){
    var i=+b.dataset.contactSave;
    var n=document.getElementById("ceName").value.trim(),r=document.getElementById("ceRole").value.trim(),ph=document.getElementById("cePhone").value.trim();
    if(!n||!ph){toast("Name and phone are needed");return}
    contactsList[i]={name:n,role:r,phone:ph};contactEditIdx=-1;renderAdmin();
    adminSend("Setting",{key:"contacts",value:JSON.stringify(contactsList)},"Contact updated");
  })});
  body.querySelectorAll("[data-contact-del]").forEach(function(b){b.addEventListener("click",function(){
    contactsList.splice(+b.dataset.contactDel,1);renderAdmin();
    adminSend("Setting",{key:"contacts",value:JSON.stringify(contactsList)},"Contact removed");
  })});
  document.getElementById("contactAdd").addEventListener("click",function(){
    var n=document.getElementById("contactName").value.trim(),r=document.getElementById("contactRole").value.trim(),ph=document.getElementById("contactPhone").value.trim();
    if(!n||!ph){toast("Name and phone are needed");return}
    contactsList.push({name:n,role:r,phone:ph});closeProfile();render();
    adminSend("Setting",{key:"contacts",value:JSON.stringify(contactsList)},"Contact added");
  });
  document.getElementById("forceUpdate").addEventListener("click",function(){
    var b=this;b.disabled=true;b.textContent="Updating everyone\u2026";
    adminSend("ForceUpdate",{at:new Date().toISOString()},"Force update sent").then(function(){
      setTimeout(function(){location.href=location.pathname+"?v="+Date.now()},1200);
    });
  });
  body.querySelectorAll("[data-try]").forEach(function(b){b.addEventListener("click",function(){
    tryTheme=b.dataset.try;closeProfile();render();
    var bar=document.getElementById("tryBar");bar.hidden=false;
    document.getElementById("tryLabel").textContent="Trying "+b.dataset.try+" theme";
    window.scrollTo(0,0);
  })});
  body.querySelectorAll("[data-settheme]").forEach(function(b){b.addEventListener("click",function(){
    var from=document.getElementById("themeFrom").value,to=document.getElementById("themeTo").value;
    if(!from||!to||to<from){toast("Pick correct dates first");return}
    adminTheme={id:b.dataset.settheme,from:from,to:to};render();
    adminSend("Theme",{id:b.dataset.settheme,from:from,to:to},"Theme set for everyone");
  })});
  document.getElementById("themeRemove").addEventListener("click",function(){
    adminTheme=null;tryTheme=null;render();adminSend("Theme",{id:""},"Manual theme removed");
  });
  body.querySelectorAll("[data-duty-person]").forEach(function(sel){sel.addEventListener("change",function(){
    var parts=sel.dataset.dutyPerson.split("|");
    adminSend("DutyPerson",{task:parts[0],monday:parts[1],person:sel.value},"Duty person changed");
  })});
  body.querySelectorAll("[data-duty-done]").forEach(function(b){b.addEventListener("click",function(){
    var parts=b.dataset.dutyDone.split("|");
    adminSend("DutyStatus",{task:parts[0],monday:parts[1],status:"Done"},"Marked done");
  })});
  body.querySelectorAll("[data-duty-reset]").forEach(function(b){b.addEventListener("click",function(){
    var parts=b.dataset.dutyReset.split("|");
    adminSend("DutyStatus",{task:parts[0],monday:parts[1],status:"Pending",clearDate:true},"Duty reset");
  })});
  document.getElementById("menuReset").addEventListener("click",function(){
    adminSend("MenuReset",{monday:isoDay(cur.monday)},"Menu reset");
  });
  document.getElementById("kitchenToggle").addEventListener("click",function(){
    kitchenEnabled=!kitchenEnabled;renderAdmin();render();
    adminSend("Setting",{key:"kitchen_enabled",value:kitchenEnabled?"yes":"no"},"Kitchen duty "+(kitchenEnabled?"on":"off"));
  });
  body.querySelectorAll("[data-kitchen-person]").forEach(function(b){b.addEventListener("click",function(){
    var p=b.dataset.kitchenPerson,i=kitchenPeople.indexOf(p);
    if(i===-1)kitchenPeople.push(p);else kitchenPeople.splice(i,1);
    renderAdmin();render();
    adminSend("Setting",{key:"kitchen_people",value:kitchenPeople.join(",")},"Kitchen people updated");
  })});
  body.querySelectorAll("[data-kitchen-move]").forEach(function(b){b.addEventListener("click",function(){
    var parts=b.dataset.kitchenMove.split("|"),p=parts[0],d=+parts[1],i=kitchenPeople.indexOf(p),j=i+d;
    if(i===-1||j<0||j>=kitchenPeople.length)return;
    kitchenPeople.splice(i,1);kitchenPeople.splice(j,0,p);
    renderAdmin();render();
    adminSend("Setting",{key:"kitchen_people",value:kitchenPeople.join(",")},"Kitchen order: "+kitchenPeople.join(", "));
  })});
  document.getElementById("flatLabelSave").addEventListener("click",function(){
    flatLabel=document.getElementById("flatLabelInput").value.trim();closeProfile();render();
    adminSend("Setting",{key:"flat_label",value:flatLabel},"Flat name saved");
  });
  document.getElementById("kitchenOvSave").addEventListener("click",function(){
    kitchenOverridePerson=document.getElementById("kitchenOvPerson").value;
    kitchenOverrideDate=document.getElementById("kitchenOvDate").value;
    closeProfile();render();
    adminSend("Setting",{key:"kitchen_override_person",value:kitchenOverridePerson},"Kitchen this month: "+kitchenOverridePerson);
    setTimeout(function(){adminSend("Setting",{key:"kitchen_override_date",value:kitchenOverrideDate},"Kitchen date saved")},400);
  });
  document.getElementById("annSave").addEventListener("click",function(){
    announcement=document.getElementById("annInput").value.trim();closeProfile();render();
    adminSend("Announcement",{text:announcement},"Announcement live");
  });
  document.getElementById("annClear").addEventListener("click",function(){
    announcement="";closeProfile();render();adminSend("Announcement",{text:""},"Announcement removed");
  });

  var admSel=document.getElementById("admPersonSel");
  if(admSel)admSel.addEventListener("change",function(){window.__admPerson=admSel.value;window.__admShiftDraft=null;renderAdmin()});
  function readAdmDraft(){
    var d=window.__admShiftDraft;if(!d)return null;
    var t=document.getElementById("admShiftType"),a=document.getElementById("admShiftStart"),b=document.getElementById("admShiftEnd");
    if(t)d.type=t.value;if(a)d.start=a.value;if(b)d.end=b.value;return d;
  }
  body.querySelectorAll("[data-adm-offday]").forEach(function(b){b.addEventListener("click",function(){
    var d=readAdmDraft();if(!d)return;var day=+b.dataset.admOffday,i=d.off.indexOf(day);
    if(i===-1)d.off.push(day);else d.off.splice(i,1);renderAdmin();
  })});
  var admShiftSave=document.getElementById("admShiftSave");
  if(admShiftSave)admShiftSave.addEventListener("click",function(){
    var d=readAdmDraft();if(!d)return;
    if(!d.type&&!d.off.length){toast("Pick a shift or week off first");return}
    var val=JSON.stringify({type:d.type,start:d.start,end:d.end,off:d.off});
    shiftMap[d.person]=JSON.parse(val);window.__admShiftDraft=null;closeProfile();render();
    adminSend("Setting",{key:"shift_"+d.person,value:val},"Shift saved for "+dn(d.person));
  });
  var admShiftClear=document.getElementById("admShiftClear");
  if(admShiftClear)admShiftClear.addEventListener("click",function(){
    var p=window.__admPerson||PEOPLE[0];shiftMap[p]=null;window.__admShiftDraft=null;closeProfile();render();
    adminSend("Setting",{key:"shift_"+p,value:""},"Shift cleared for "+dn(p));
  });
  var admAwaySave=document.getElementById("admAwaySave");
  if(admAwaySave)admAwaySave.addEventListener("click",function(){
    var p=window.__admPerson||PEOPLE[0];
    var f=document.getElementById("admAwayFrom").value,t=document.getElementById("admAwayTo").value||f;
    if(!f){toast("Pick away dates first");return}if(t<f){toast("End date is before start date");return}
    awayMap[p]=f+"|"+t;closeProfile();render();
    adminSend("Setting",{key:"away_"+p,value:f+"|"+t},"Away dates saved for "+dn(p));
  });
  var admAwayClear=document.getElementById("admAwayClear");
  if(admAwayClear)admAwayClear.addEventListener("click",function(){
    var p=window.__admPerson||PEOPLE[0];awayMap[p]="";closeProfile();render();
    adminSend("Setting",{key:"away_"+p,value:""},"Away dates cleared for "+dn(p));
  });
  body.querySelectorAll("[data-adm-email-save]").forEach(function(b){b.addEventListener("click",function(){
    var p=b.dataset.admEmailSave,inp=body.querySelector('[data-adm-email="'+p+'"]');
    var v=inp.value.trim();
    if(v&&(v.indexOf("@")===-1||v.indexOf(".")===-1)){toast("That email doesn't look right");return}
    sheetEmails[p]=v;pendingSet("email:"+p,v);closeProfile();render();
    sendToSheet(p,"Email","",v).then(function(){toast("Reminder email saved for "+dn(p)+" \u2713")}).catch(function(){toast("Couldn't send \u2014 check connection")});
  })});
  body.querySelectorAll("[data-name-save]").forEach(function(b){b.addEventListener("click",function(){
    var p=b.dataset.nameSave,inp=body.querySelector('[data-name-input="'+p+'"]');
    var v=inp.value.trim();if(!v){toast("Name cannot be blank");return}
    displayNames[p]=v;closeProfile();render();adminSend("Name",{person:p,name:v},"Name changed");
  })});
}


function renderProfile(){
  var body=document.getElementById("profileBody");
  if(!profileOpen||!selected||!body)return;
  var pts=rewardPoints(selected),prog=rewardProgress(selected);
  var cur=mergedWeek(currentWeekData());
  var avail=BATH_CYCLE.filter(function(p){return!isAwayOn(p,bathDutyDate(cur))}).length;
  var claimed=rewardClaimed(selected,cur.monday);
  var canClaim=!claimed&&pts>=3&&cur.bath===selected&&(cur.bathStatus||"Pending")==="Pending"&&avail>=3;
  var away=awayRange(selected);
  var welcome="";
  if(away){var diff=Math.round((now.date.getTime()-away.to.getTime())/DAYMS);
    if(diff>=1&&diff<=2)welcome='<p class="cs-sub" style="margin-top:8px">Welcome back. Next duty is shown on the home page.</p>';}
  var html='<section class="card"><div class="cs-wrap" style="padding:26px 20px 20px">'
    +'<span class="cs-avatar" style="background:var(--'+selected.toLowerCase()+'-dot)">'+esc(selected.charAt(0))+'</span>'
    +'<h2 class="cs-name">'+esc(dn(selected))+'</h2>'
    +'<p class="cs-sub">Rewards, averages and account.</p>'+welcome+'<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:12px"><button class="adm-btn" type="button" id="profEmail">Reminder email'+(sheetEmails[selected]?": "+esc(sheetEmails[selected]):"")+'</button><button class="adm-btn" type="button" id="profTheme">Theme: '+esc(getPrefs().theme)+' · Settings</button></div>'
    +'</div>'
    +'<div class="prof-sec"><h3>Reward points: '+prog+'/3</h3>'
    +'<div class="reward-bar"><i style="width:'+(prog*33.34)+'%"></i></div>'
    +(BATH_CYCLE.indexOf(selected)===-1?'<p>Good ratings (4 or 5) earn reward points for groceries and menu weeks. No bathroom duty applies, so points are a thank-you score.</p>':'<p>Good ratings (4 or 5) earn points. At 3 points, the bathroom turn moves ahead \u2014 only when at least 3 people are available, so nobody carries extra load.</p>')
    +'<p style="margin-top:6px">'+(pts>=3?'Reward ready — use it on the next bathroom turn when at least 3 people are available.':'One point is earned per duty whose average rating is 4 or 5, not per rating.')+'</p>'
    +(claimed?'<button class="adm-btn" type="button" disabled style="width:100%;padding:13px">Reward claimed — turn will move ahead</button>'
      :(canClaim?'<button class="adm-btn primary" id="claimReward" type="button" style="width:100%;padding:13px">Use reward \u2014 move my bathroom turn ahead</button>'
      :(pts>=3?'<p style="margin-top:8px">Reward ready. Use it when the bathroom turn comes and at least 3 people are available.</p>':"")))
    +'</div>'
    +'<div class="prof-sec"><h3>Averages</h3><p>How flatmates have rated completed duties so far.</p><div class="avg-grid">'
    +(BATH_CYCLE.indexOf(selected)===-1?[["menu","Menu"],["kitchen","Kitchen"]]:[["bathroom","Bathroom"],["menu","Menu"],["kitchen","Kitchen"]]).map(function(pair){var a=ratingAgg(selected,pair[0],null);return '<div class="avg-chip"><b>'+(a?a.avg.toFixed(1):"\u2014")+'</b><span>'+pair[1]+(a?" average":" · no ratings yet")+'</span></div>'}).join("")
    +'</div></div>'

    +'<div class="prof-sec"><h3>My shift and week off</h3>'
    +(shiftSentence(selected,true)
      ?'<p>'+esc(shiftSentence(selected,true))+' The monthly kitchen duty is planned around the week off. Bathroom duty stays on Sunday.</p>'
      :'<p>Shift is not set yet. Add it in Settings &amp; features, so the monthly kitchen duty is planned around the off day.</p>')
    +["Yash","Abhishek","Vishal","Nayanika"].filter(function(p){return p!==selected}).map(function(p){
        return '<p style="margin-top:6px">'+esc(shiftSentence(p,false)||(dn(p)+"'s shift is not set yet."))+'</p>'}).join("")
    +'</div>'
    +'<div class="prof-sec"><h3>Account</h3><p>Leaving the flat? This removes the profile. Duty history stays for the flat record.</p>'
    +'<button class="delete-btn" id="shareApp" type="button">Share Flat Rota</button></div><div class="prof-row"><button class="delete-btn" id="deleteAccount" type="button">Delete my account</button></div>'
    +'</section>';
  body.innerHTML=html;
  var claim=document.getElementById("claimReward");
  if(claim)claim.addEventListener("click",function(){
    claim.disabled=true;claim.textContent="Sending\u2026";
    sendToSheet(selected,"Reward","Bathroom",JSON.stringify({person:selected,monday:isoDay(cur.monday)})).then(function(){markRewardClaimed(selected,cur.monday);renderProfile();toast("Reward claimed — turn will move ahead \u2713")}).catch(function(){claim.disabled=false;toast("Couldn't send \u2014 check connection")});
  });
  document.getElementById("deleteAccount").addEventListener("click",deleteAccountFlow);
  var pe=document.getElementById("profEmail");if(pe)pe.addEventListener("click",function(){openSettings()});
  var pt=document.getElementById("profTheme");if(pt)pt.addEventListener("click",function(){openSettings()});
}
function histAvatar(name){return '<span class="h-av" style="background:var(--'+name.toLowerCase()+'-dot)">'+esc(name.charAt(0))+'</span>'}
function histItem(name,title,sub,right){
  return '<div class="hist-item">'+histAvatar(name)+'<div class="h-main"><div class="h-title">'+title+'</div><div class="h-sub">'+sub+'</div></div>'+(right||"")+'</div>';
}

/* Kitchen organise — monthly duty, customisable per flat in Admin settings.
   Default: last Sunday of month, rotation among chosen people. */
var swapRequest=null, swapOpen=false, dishRequests=[], dishReqOpen=false;
var kitchenEnabled=true, kitchenPeople=["Yash","Abhishek","Vishal"], kitchenDoneMonth="", kitchenOverridePerson="", kitchenOverrideDate="";
function kitchenDuty(){
  var people=kitchenPeople.filter(function(p){return PEOPLE.indexOf(p)!==-1});
  if(!kitchenEnabled||!people.length)return null;
  var y=now.date.getUTCFullYear(),m=now.date.getUTCMonth();
  function lastSunday(yy,mm){var d=new Date(Date.UTC(yy,mm+1,0));while(d.getUTCDay()!==0)d=addDays(d,-1);return d}
  var date=lastSunday(y,m);
  var monthKey=y+"-"+(m+1);
  if(now.date.getTime()>date.getTime()&&kitchenDoneMonth===monthKey){
    m++;if(m>11){m=0;y++}date=lastSunday(y,m);monthKey=y+"-"+(m+1);
  }
  var idx=((y-2026)*12+(m-11))%people.length;if(idx<0)idx+=people.length;
  var person=people[idx];
  if(kitchenOverridePerson&&kitchenOverrideDate){
    var od=new Date(kitchenOverrideDate+"T00:00:00Z");
    if(!isNaN(od)&&od.getUTCFullYear()===y&&od.getUTCMonth()===m){person=kitchenOverridePerson;date=od}
  }
  return{person:person,date:date,monthKey:monthKey,done:kitchenDoneMonth===monthKey};
}
function renderKitchen(){
  var tile=document.getElementById("kitchenTile");if(!tile)return;
  var kd=kitchenDuty();
  if(!kd||!selected){tile.hidden=true;return}
  var kDays=Math.round((kd.date.getTime()-now.date.getTime())/86400000);
  if(kd.done&&kDays<-2){
    /* Show next month's kitchen duty instead of hiding the tile. */
    var _people=kitchenPeople.filter(function(p){return PEOPLE.indexOf(p)!==-1});
    var _y=kd.date.getUTCFullYear(),_m=kd.date.getUTCMonth()+1;if(_m>11){_m=0;_y++}
    var _d=new Date(Date.UTC(_y,_m+1,0));while(_d.getUTCDay()!==0)_d=addDays(_d,-1);
    var _idx=((_y-2026)*12+(_m-11))%_people.length;if(_idx<0)_idx+=_people.length;
    kd={person:_people[_idx],date:_d,monthKey:_y+"-"+(_m+1),done:false};
    kDays=Math.round((kd.date.getTime()-now.date.getTime())/86400000);
  }
  var _kSwapIn=swapRequest&&swapRequest.task==="Kitchen"&&selected===swapRequest.to&&!kd.done;
  /* kitchen is monthly: always show next turn (finding 170) */
  if(!_kSwapIn&&kd.done&&kDays<-7){tile.hidden=true;return}
  tile.hidden=false;
  var lbl=fmtDay(kd.date)+" "+monthShort(kd.date);
  document.getElementById("kitchenMain").textContent=dn(kd.person)+" · "+lbl;
  var kWhen=kDays===0?"today":(kDays===1?"tomorrow":(kDays>1?"in "+kDays+" days":(-kDays===1?"yesterday":(-kDays)+" days ago")));
  document.getElementById("kitchenSub").textContent=kd.done?((selected===kd.person?dn(kd.person)+" organised":dn(kd.person)+" organised")+" the kitchen on "+lbl+". Done \u2713"):(selected===kd.person?"Kitchen duty "+kWhen:dn(kd.person)+" will organise the kitchen "+kWhen);
  document.getElementById("kitchenPill").innerHTML=statusPill(kd.done?"Done":(kDays>0?"Upcoming":"Pending"));
  var kDet=document.getElementById("kitchenDetail");
  if(kDet){
    var kTxt=kd.done?"Done for this month. Flatmates can rate the kitchen organising below.":"Once a month, the kitchen is organised fully \u2014 shelves, fridge and storage. It is not due before "+lbl+".";
    if(!kd.done&&shiftOf(kd.person)&&shiftOf(kd.person).off.length){
      var woName=weekOffNames(kd.person);
      if(isWeekOff(kd.person,kd.date)){
        kTxt+=" "+woName+" is "+(selected===kd.person?"the":dn(kd.person)+"'s")+" week off, so kitchen duty is set for "+lbl+".";
      }else{
        var sug=suggestedKitchenDate(kd.person,kd.date);
        if(sug)kTxt+=" "+dn(kd.person)+"'s"+" week off is "+woName+". Suggested kitchen day: "+fmtDay(sug)+" "+monthShort(sug)+".";
      }
    }
    kDet.textContent=kTxt;
  }
  setTileAvatar(document.getElementById("kitchenAvatar"),kd.person);
  var act=document.getElementById("kitchenAction");act.innerHTML="";
  if(swapRequest&&swapRequest.task==="Kitchen"&&selected===swapRequest.to&&!kd.done){
    var sr=document.createElement("div");sr.className="resched-box";
    sr.innerHTML="<p>"+esc(dn(swapRequest.from))+" asked to swap the kitchen duty on "+esc(swapRequest.dateLabel||"")+". Accept only if the duty can be done that day.</p>";
    var acc=document.createElement("button");acc.type="button";acc.className="btn-small yes";acc.textContent="Accept swap";
    acc.addEventListener("click",function(){acceptSwap()});
    var dec=document.createElement("button");dec.type="button";dec.className="btn-small no";dec.textContent="Decline";
    dec.addEventListener("click",function(){declineSwap()});
    sr.appendChild(acc);sr.appendChild(dec);act.appendChild(sr);
  }
  if(!kd.done&&selected===kd.person){
    var tools=document.createElement("div");tools.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px";
    var cd=document.createElement("button");cd.type="button";cd.className="btn-small away";cd.textContent="Change date";
    cd.addEventListener("click",function(){swapOpen=swapOpen==="date"?false:"date";render()});
    var sw=document.createElement("button");sw.type="button";sw.className="btn-small away";sw.textContent="Request swap";
    sw.addEventListener("click",function(){swapOpen=swapOpen==="swap"?false:"swap";render()});
    tools.appendChild(cd);if(kDays<=31)tools.appendChild(sw);act.appendChild(tools);
    if(swapOpen==="date"){
      var box=document.createElement("div");box.className="resched-box";
      box.innerHTML="<p>Pick a new date for the kitchen duty \u2014 any date from today up to two months ahead. Everyone will see the new date.</p>";
      var inp=document.createElement("input");inp.type="date";inp.value=isoDay(kd.date);inp.min=isoDay(now.date);inp.max=isoDay(addDays(now.date,62));inp.setAttribute("aria-label","Kitchen duty date");
      var sugD=suggestedKitchenDate(kd.person,kd.date);
      if(sugD&&isoDay(sugD)!==isoDay(kd.date)){
        var sugP=document.createElement("p");sugP.className="tile-sub";
        sugP.textContent="Week off is "+weekOffNames(kd.person)+" \u2014 suggested day: "+fmtDay(sugD)+" "+monthShort(sugD)+".";
        var sugB=document.createElement("button");sugB.type="button";sugB.className="btn-small away";
        sugB.textContent="Use my week off ("+fmtDay(sugD)+" "+monthShort(sugD)+")";
        sugB.addEventListener("click",function(){inp.value=isoDay(sugD);toast("Date set to week off — tap Save date")});
        box.appendChild(sugP);box.appendChild(sugB);
      }
      var sv=document.createElement("button");sv.type="button";sv.className="btn-small yes";sv.textContent="Save date";sv.disabled=true;
      inp.addEventListener("change",function(){sv.disabled=!inp.value||inp.value===isoDay(kd.date);if(inp.value){var pd=parseGvizDate(inp.value);if(pd)toast("New date: "+fmtDay(pd)+" "+monthShort(pd))}});
      var cx=document.createElement("button");cx.type="button";cx.className="btn-small no";cx.textContent="Cancel";
      cx.addEventListener("click",function(){swapOpen=false;render()});
      sv.addEventListener("click",function(){if(!inp.value){toast("Pick a date first");return}kitchenOverridePerson=kd.person;kitchenOverrideDate=inp.value;swapOpen=false;render();settingSend("kitchen_override_person",kd.person,null);setTimeout(function(){settingSend("kitchen_override_date",inp.value,"Kitchen duty moved")},400)});
      box.appendChild(inp);box.appendChild(sv);box.appendChild(cx);act.appendChild(box);
    }
    if(swapOpen==="swap"){
      var box2=document.createElement("div");box2.className="resched-box";
      box2.innerHTML="<p>Ask another member to take the kitchen duty on "+lbl+". They can accept or decline on their home page.</p>";
      var sel=document.createElement("select");sel.setAttribute("aria-label","Swap with");
      kitchenPeople.filter(function(p){return p!==kd.person}).forEach(function(p){var o=document.createElement("option");o.value=p;o.textContent=dn(p);sel.appendChild(o)});
      var snd=document.createElement("button");snd.type="button";snd.className="btn-small yes";snd.textContent="Send swap request";
      snd.addEventListener("click",function(){requestSwap("Kitchen",kd.person,sel.value,isoDay(kd.date),lbl,"")});
      box2.appendChild(sel);box2.appendChild(snd);act.appendChild(box2);
    }
    if(swapRequest&&swapRequest.task==="Kitchen"&&swapRequest.from===kd.person){
      var pend=document.createElement("p");pend.className="tile-sub";pend.textContent="Swap request sent to "+dn(swapRequest.to)+" \u2014 waiting for their answer.";
      act.appendChild(pend);
    }
  }
  if(!kd.done&&selected===kd.person&&kDays<=2){
    var b=document.createElement("button");b.type="button";b.className="btn-small done";b.textContent="Mark done";
    b.addEventListener("click",function(){
      if(now.date.getTime()>kd.date.getTime()&&!b.dataset.lateOk){lateConfirm(function(){b.dataset.lateOk="1";b.click()});return}
      b.disabled=true;b.textContent="Sending\u2026";
      sendToSheet(selected,"Done","Kitchen",JSON.stringify({person:kd.person,month:kd.monthKey})).then(function(){
        pendingSet("kitchenDone",kd.monthKey);kitchenDoneMonth=kd.monthKey;render();toast("Kitchen organised \u2713");
      }).catch(function(){b.disabled=false;b.textContent="Mark done";toast("Couldn't send")});
    });
    act.appendChild(b);
  }
}


function requestSwap(task,from,to,date,dateLabel,monday){
  swapRequest={task:task,from:from,to:to,date:date,dateLabel:dateLabel,monday:monday||""};
  swapOpen=false;render();
  settingSend("swap_request",JSON.stringify(swapRequest),"Swap request sent to "+dn(to));
}
function declineSwap(){
  var r=swapRequest;if(!r)return;swapRequest=null;render();
  settingSend("swap_request","","Swap declined");
}
function acceptSwap(){
  var r=swapRequest;if(!r)return;
  swapRequest=null;
  if(r.task==="Kitchen"){
    kitchenOverridePerson=r.to;kitchenOverrideDate=r.date;render();
    settingSend("kitchen_override_person",r.to,null);
    setTimeout(function(){settingSend("kitchen_override_date",r.date,"Swap accepted \u2014 kitchen duty is yours")},400);
    setTimeout(function(){settingSend("swap_request","",null)},800);
  }else{
    render();
    sendToSheet(selected,"Admin","DutyPerson",JSON.stringify({task:r.task,monday:r.monday,person:r.to})).then(function(){toast("Swap accepted \u2014 duty is yours \u2713")});
    setTimeout(function(){settingSend("swap_request","",null)},400);
  }
}

/* ===== Swap or shift a duty (Yash, 17 Dec 2026) =====
   One hamburger page that removes all confusion:
   Swap  = ask one person to take your turn. Nothing changes until
           they accept (existing swap_request flow).
   Shift = you are away from the flat. Your duty goes to the next person
           automatically and you do it next week when back
           (away-makeup engine). Save closes the editor at once. */
var ssSwapDuty=null, ssSwapTo=null, ssAwayOpen=false, ssAwayFrom="", ssAwayTo="", ssSavedNote="", ssUndoAway=null;
function openSwapFor(task,monday){
  openSwapShift();
  var list=ssDutyList();
  for(var i=0;i<list.length;i++){if(list[i].task===task&&monday&&list[i].monday.getTime()===monday.getTime()){ssSwapDuty=list[i];ssSwapTo=null;ssAwayOpen=false;break}}
  renderSwapShift();
  var box=document.querySelector(".ss-box");if(box)box.scrollIntoView({behavior:"smooth",block:"center"});
}
function openSwapShift(){
  if(!selected)return;
  viewMode="swapshift";setNavState("profile");pushView("#swap","Swap or shift a duty");profileOpen=true;document.body.classList.add("profile-open");
  var pv=document.getElementById("profileView");pv.hidden=false;
  document.getElementById("pvTitle").textContent="Swap or shift a duty";
  renderSwapShift();window.scrollTo(0,0);
}
function ssDateLbl(d){return fmtDay(d)+" "+monthShort(d)}
function ssDutyList(){
  /* Viewer's next two effective duties of each kind, soonest first. */
  var out=[],counts={Bathroom:0,Groceries:0};
  for(var k=1;k<weeks.length;k++){
    var wk=mergedWeek(weeks[k]);
    if(wk.monday.getTime()<curMon.getTime())continue;
    if(counts.Bathroom<2&&wk.bath===selected&&(wk.bathStatus||"Pending")==="Pending"){
      out.push({task:"Bathroom",word:"bathroom",cycle:BATH_CYCLE,monday:wk.monday,date:wk.bathDate||addDays(wk.monday,6),note:wk.bathNote||""});
      counts.Bathroom++;
    }
    if(counts.Groceries<2&&wk.groc===selected&&(wk.grocStatus||"Pending")==="Pending"){
      out.push({task:"Groceries",word:"groceries",cycle:GROC_CYCLE,monday:wk.monday,date:addDays(wk.monday,-1),note:wk.grocNote||""});
      counts.Groceries++;
    }
  }
  var kd=(typeof kitchenDuty==="function")?kitchenDuty():null;
  if(kd&&kd.person===selected&&!kd.done&&kd.date.getTime()>=addDays(now.date,-2).getTime())
    out.push({task:"Kitchen",word:"kitchen",cycle:kitchenPeople.filter(function(p){return PEOPLE.indexOf(p)!==-1}),monday:mondayOf(kd.date,kd.date.getUTCDay()),date:kd.date,note:""});
  out.sort(function(a,b){return a.date.getTime()-b.date.getTime()||a.task.localeCompare(b.task)});
  return out;
}
function ssNextTurnOf(person,task){
  if(task==="Kitchen"){var kd=kitchenDuty();return kd&&kd.person===person?kd.date:null}
  for(var k=1;k<weeks.length;k++){
    var wk=mergedWeek(weeks[k]);
    if(wk.monday.getTime()<curMon.getTime())continue;
    if(task==="Bathroom"&&wk.bath===person&&(wk.bathStatus||"Pending")==="Pending")return wk.bathDate||addDays(wk.monday,6);
    if(task==="Groceries"&&wk.groc===person&&(wk.grocStatus||"Pending")==="Pending")return addDays(wk.monday,-1);
  }
  return null;
}
function ssAwayPreview(fromStr,toStr){
  /* Run the away-makeup engine with the draft dates and describe
     exactly what moves, then restore the saved dates. */
  var before={};
  weeks.forEach(function(w){var m=mergedWeek(w);before[w.monday.getTime()]={bath:m.bath,groc:m.groc}});
  var saved=awayMap[selected];
  awayMap[selected]=fromStr+"|"+toStr;
  var lines=[];
  var previewUntil=parseGvizDate(toStr).getTime()+21*86400000;
  weeks.forEach(function(w){
    if(w.monday.getTime()<curMon.getTime())return;
    if(w.monday.getTime()>previewUntil)return;
    var m=mergedWeek(w),b=before[w.monday.getTime()];
    if(!b)return;
    if(m.bath!==b.bath){
      if(b.bath===selected)lines.push("Bathroom duty on "+ssDateLbl(m.bathDate||addDays(w.monday,6))+" will go to "+dn(m.bath)+".");
      else if(m.bath===selected)lines.push(dn(selected)+" will do the bathroom duty on "+ssDateLbl(m.bathDate||addDays(w.monday,6))+" after returning. Everyone else's turn moves one week later.");
      else lines.push("The bathroom duty on "+ssDateLbl(m.bathDate||addDays(w.monday,6))+" moves from "+dn(b.bath)+" to "+dn(m.bath)+".");
    }
    if(m.groc!==b.groc){
      var od=addDays(w.monday,-1);
      if(b.groc===selected)lines.push("Groceries duty (order by "+ssDateLbl(od)+") will go to "+dn(m.groc)+".");
      else if(m.groc===selected)lines.push(dn(selected)+" will do the groceries duty (order by "+ssDateLbl(od)+") after returning. Everyone else's turn moves one week later.");
      else lines.push("The groceries duty (order by "+ssDateLbl(od)+") moves from "+dn(b.groc)+" to "+dn(m.groc)+".");
    }
  });
  if(saved===undefined)delete awayMap[selected];else awayMap[selected]=saved;
  return lines;
}
function renderSwapShift(){
  var body=document.getElementById("profileBody");
  if(!profileOpen||!selected||!body)return;
  var duties=ssDutyList();
  var away=awayRange(selected);
  var html="";
  html+='<div class="ss-hero"><h2>Cannot do a duty?</h2><p>Pick the situation — they work in completely different ways.</p></div>';
  html+='<div class="ss-choices">'
    +'<button type="button" class="ss-choice" id="ssPathLeave"><span class="ss-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg></span><span class="ss-main"><h3>Away from the flat</h3><p>Mark away dates — duties shift by themselves, and the turn returns after returning. No swap needed.</p></span><span class="ss-go" aria-hidden="true">›</span></button>'
    +'<button type="button" class="ss-choice" id="ssPathSwap"><span class="ss-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m17 1 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 23-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg></span><span class="ss-main"><h3>I have some other work that day</h3><p>Ask one person to take the turn. Nothing changes until they accept.</p></span><span class="ss-go" aria-hidden="true">›</span></button>'
    +'</div>';

  /* Pending requests first when they need the viewer */
  if(swapRequest&&(swapRequest.to===selected||swapRequest.from===selected)){
    html+='<section class="ss-sec"><h3>Swap request</h3>';
    if(swapRequest.to===selected){
      html+='<div class="ss-req"><p>'+esc(dn(swapRequest.from))+' is requesting a swap for the '+esc(String(swapRequest.task||"").toLowerCase())+' duty on '+esc(swapRequest.dateLabel||"")+'. Accept only if the duty can be done that day.</p>'
        +'<div class="ss-btns"><button type="button" class="ss-btn primary" id="ssAccept">Accept swap</button><button type="button" class="ss-btn quiet" id="ssDecline">Decline</button></div></div>';
    }else{
      html+='<div class="ss-req"><p>Swap request sent to '+esc(dn(swapRequest.to))+' for the '+esc(String(swapRequest.task||"").toLowerCase())+' duty on '+esc(swapRequest.dateLabel||"")+'. Nothing has changed yet — waiting for the answer.</p>'
        +'<div class="ss-btns"><button type="button" class="ss-btn quiet" id="ssCancelReq">Cancel my request</button></div></div>';
    }
    html+='</section>';
  }

  /* Step 1: your duties */
  html+='<section class="ss-sec"><h3>Upcoming duties</h3>'
    +'<p class="ss-sub">Next two turns of each duty. Duties rotate in a fixed cycle, so there can be a few weeks between turns. Other work that day? Request a swap. Away from the flat? Do not swap — mark away dates below.</p>';
  if(ssSavedNote){
    html+='<div class="ss-saved"><span>'+esc(ssSavedNote)+'</span>'+(ssUndoAway?'<button type="button" id="ssUndo">Undo</button>':"")+'</div>';
  }
  if(!duties.length){
    html+='<div class="ss-empty">No upcoming duty right now, so there is nothing to swap. If away from the flat, add away dates below and future duties will shift by themselves.</div>';
  }
  var _byDate={};duties.forEach(function(d){var k=isoDay(d.date);(_byDate[k]=_byDate[k]||[]).push(d)});
  Object.keys(_byDate).forEach(function(k){if(_byDate[k].length>1)html+='<div class="ss-req"><p><b>'+ssDateLbl(_byDate[k][0].date)+':</b> duties include '+_byDate[k].map(function(d){return d.word}).join(" and ")+' duties the same day.</p></div>'});
  duties.forEach(function(d,i){
    var title=d.task==="Bathroom"?"Bathroom duty":(d.task==="Kitchen"?"Kitchen organise duty":"Groceries duty");
    var dDays=Math.round((d.date.getTime()-now.date.getTime())/86400000);
    var dWhen=dDays===0?"today":(dDays===1?"tomorrow":(dDays>1?"in "+dDays+" days":(-dDays)+" days ago"));
    var sub=d.task==="Bathroom"?("Clean the bathroom on "+ssDateLbl(d.date)+" ("+dWhen+")."):(d.task==="Kitchen"?("Organise the kitchen on "+ssDateLbl(d.date)+" ("+dWhen+"). Away dates do not shift kitchen duty — request a swap if needed."):("Order groceries and set the menu by "+ssDateLbl(d.date)+" ("+dWhen+")."));
    if(d.note)sub+=" "+d.note.split(dn(selected)+" will").join("the turn will").split(dn(selected)+" is back").join("Back").split("because "+dn(selected)+" was away").join("because of away dates");
    html+='<div class="ss-duty"><div class="ss-duty-top"><span class="h-av" style="background:var(--'+selected.toLowerCase()+'-dot)">'+esc(selected.charAt(0))+'</span>'
      +'<div><div class="ss-duty-title">'+title+' · '+ssDateLbl(d.date)+'</div><div class="ss-duty-sub">'+esc(sub)+'</div></div></div>'
      +'<div class="ss-btns"><button type="button" class="ss-btn '+(dDays<=14?"primary":"quiet")+'" data-ss-swap="'+i+'">Request swap</button>'
      +'<button type="button" class="ss-btn quiet" data-ss-away="'+i+'">Mark away dates</button></div></div>';
    if(ssSwapDuty&&ssSwapDuty.task===d.task&&ssSwapDuty.monday.getTime()===d.monday.getTime()){
      html+='<div class="ss-box"><h4>Who should take it?</h4>'
        +'<p class="ss-note">Pick one person. We will ask them — they can accept or decline.</p><div class="ss-people">';
      d.cycle.filter(function(p){return p!==selected}).forEach(function(p){
        var awayThatDay=isAwayOn(p,d.date);
        var nxt=ssNextTurnOf(p,d.task);
        var small=awayThatDay?"Away that day — cannot take it":(nxt?("Their next turn: "+ssDateLbl(nxt)):"No turn coming up");
        html+='<button type="button" class="ss-person" data-ss-person="'+esc(p)+'" aria-pressed="'+(ssSwapTo===p?"true":"false")+'"'+(awayThatDay?" disabled":"")+'>'+esc(dn(p))+'<small>'+esc(small)+'</small></button>';
      });
      html+='</div>';
      var _cands=d.cycle.filter(function(p){return p!==selected&&!isAwayOn(p,d.date)});
      if(_cands.length===1)html+='<p class="ss-note">Only '+esc(dn(_cands[0]))+' can take this duty. If they decline, the duty stays assigned — mark away dates instead if away.</p>';
      if(ssSwapTo){
        var exch=ssNextTurnOf(ssSwapTo,d.task);
        html+='<div class="ss-preview"><p>Swap request: '+esc(dn(ssSwapTo))+' to take the '+d.word+' duty on '+ssDateLbl(d.date)+'.</p>'
          +(exch?'<p>'+esc(dn(ssSwapTo))+'\u2019s own next turn on '+ssDateLbl(exch)+' stays theirs.'+(Math.abs(exch.getTime()-d.date.getTime())<=7*86400000?' That means two '+d.word+' duties close together for '+esc(dn(ssSwapTo))+'.':'')+'</p>':'')
          +'<p>If '+esc(dn(ssSwapTo))+' declines, nothing changes and the duty stays yours.</p>' 
          +'<p>'+esc(dn(ssSwapTo))+' can accept or decline. Nothing changes until '+esc(dn(ssSwapTo))+' accepts.</p></div>'
          +'<div class="ss-btns"><button type="button" class="ss-btn primary" id="ssSendSwap">Send request to '+esc(dn(ssSwapTo))+'</button>'
          +'<button type="button" class="ss-btn quiet" id="ssCloseSwap">Cancel</button></div>';
      }else{
        html+='<div class="ss-btns"><button type="button" class="ss-btn quiet" id="ssCloseSwap">Cancel</button></div>';
      }
      html+='</div>';
    }
  });
  html+='</section>';

  /* Step: leave / shift */
  html+='<section class="ss-sec"><h3 id="ssLeaveHead">Away from the flat</h3>'
    +'<p class="ss-sub">Mark away dates once. Duties in between shift by themselves, and the turn returns after returning. Nobody loses a turn.</p>';
  if(away&&!ssAwayOpen){
    html+='<div class="ss-req"><p>Away dates: '+ssDateLbl(away.from)+' to '+ssDateLbl(away.to)+'. Duties in between shift to the next person, and the turn comes back after returning.</p>'
      +'<div class="ss-btns"><button type="button" class="ss-btn quiet" id="ssChangeAway">Change dates</button>'
      +'<button type="button" class="ss-btn quiet" id="ssClearAway">Clear away dates</button></div></div>';
  }
  if(ssAwayOpen){
    var pv=(ssAwayFrom&&ssAwayTo&&ssAwayTo>=ssAwayFrom)?ssAwayPreview(ssAwayFrom,ssAwayTo):null;
    html+='<div class="ss-box"><h4>Away dates</h4>'
      +'<p class="ss-note">Pick the first and last day away. Exact shifts will show before saving.</p>'
      +'<div class="ss-dates"><label>First day away<input type="date" id="ssFrom" value="'+esc(ssAwayFrom)+'"></label>'
      +'<label>Last day away<input type="date" id="ssTo" value="'+esc(ssAwayTo)+'"></label></div>';
    if(ssAwayFrom&&ssAwayTo&&ssAwayTo<ssAwayFrom){
      html+='<div class="ss-preview"><p>The last day is before the first day. Please fix the dates.</p></div>';
    }else if(pv){
      html+='<div class="ss-preview">';
      if(pv.length){pv.slice(0,5).forEach(function(l){html+='<p>'+esc(l)+'</p>'});if(pv.length>5)html+='<p>Later turns also move one week later, so nobody loses a turn.</p>'}
      else html+='<p>No duty falls in these dates, so nothing moves. Away dates will still be saved.</p>';
      html+='<p>No swap and nobody\'s permission is needed for this. No reminders will be sent for duties that shift during away dates.</p></div>';
    }
    html+='<div class="ss-btns"><button type="button" class="ss-btn primary" id="ssSaveAway">Save away dates</button>'
      +'<button type="button" class="ss-btn quiet" id="ssCloseAway">Cancel</button></div></div>';
  }else if(!away){
    html+='<div class="ss-btns" style="grid-template-columns:1fr"><button type="button" class="ss-btn primary" id="ssOpenAway">Mark my away dates</button></div>';
  }
  html+='</section>';

  body.innerHTML=html;
  var _pl=document.getElementById("ssPathLeave");
  if(_pl)_pl.addEventListener("click",function(){ssAwayOpen=true;ssSwapDuty=null;ssSwapTo=null;if(!ssAwayFrom&&away){ssAwayFrom=isoDay(away.from);ssAwayTo=isoDay(away.to)}renderSwapShift();var h=document.getElementById("ssLeaveHead");if(h)h.scrollIntoView({behavior:"smooth",block:"start"})});
  var _ps=document.getElementById("ssPathSwap");
  if(_ps)_ps.addEventListener("click",function(){var f=body.querySelector("[data-ss-swap]");if(f){f.scrollIntoView({behavior:"smooth",block:"center"});f.focus()}else toast("No upcoming duty to swap")});

  body.querySelectorAll("[data-ss-swap]").forEach(function(b){
    b.addEventListener("click",function(){
      var d=duties[+b.dataset.ssSwap];
      if(ssSwapDuty&&ssSwapDuty.task===d.task&&ssSwapDuty.monday.getTime()===d.monday.getTime()){ssSwapDuty=null;ssSwapTo=null}
      else{ssSwapDuty=d;ssSwapTo=null;ssAwayOpen=false}
      renderSwapShift();
    });
  });
  body.querySelectorAll("[data-ss-away]").forEach(function(b){
    b.addEventListener("click",function(){
      ssAwayOpen=true;ssSwapDuty=null;ssSwapTo=null;
      if(!ssAwayFrom&&away){ssAwayFrom=isoDay(away.from);ssAwayTo=isoDay(away.to)}
      renderSwapShift();
      var box=document.getElementById("ssFrom");if(box)box.scrollIntoView({behavior:"smooth",block:"center"});
    });
  });
  body.querySelectorAll("[data-ss-person]").forEach(function(b){
    b.addEventListener("click",function(){ssSwapTo=b.dataset.ssPerson;renderSwapShift()});
  });
  var closeSwap=document.getElementById("ssCloseSwap");
  if(closeSwap)closeSwap.addEventListener("click",function(){ssSwapDuty=null;ssSwapTo=null;renderSwapShift()});
  var sendSwap=document.getElementById("ssSendSwap");
  if(sendSwap)sendSwap.addEventListener("click",function(){
    var d=ssSwapDuty,to=ssSwapTo;
    ssSwapDuty=null;ssSwapTo=null;
    requestSwap(d.task,selected,to,isoDay(d.date),ssDateLbl(d.date),isoDay(d.monday));
    renderSwapShift();
  });
  var acc=document.getElementById("ssAccept");
  if(acc)acc.addEventListener("click",function(){acceptSwap();renderSwapShift()});
  var dec=document.getElementById("ssDecline");
  if(dec)dec.addEventListener("click",function(){declineSwap();renderSwapShift()});
  var cancelReq=document.getElementById("ssCancelReq");
  if(cancelReq)cancelReq.addEventListener("click",function(){
    swapRequest=null;render();
    settingSend("swap_request","","Swap request cancelled");
    renderSwapShift();
  });
  var openAway=document.getElementById("ssOpenAway");
  if(openAway)openAway.addEventListener("click",function(){ssAwayOpen=true;renderSwapShift()});
  var changeAway=document.getElementById("ssChangeAway");
  if(changeAway)changeAway.addEventListener("click",function(){
    ssAwayOpen=true;if(away){ssAwayFrom=isoDay(away.from);ssAwayTo=isoDay(away.to)}renderSwapShift();
  });
  var clearAway=document.getElementById("ssClearAway");
  if(clearAway)clearAway.addEventListener("click",function(){
    ssUndoAway=awayMap[selected]||"";
    awayMap[selected]="";ssSavedNote="Away dates cleared. Duties are back to the normal turns.";
    render();settingSend("away_"+selected,"","Away dates cleared");
    renderSwapShift();
  });
  var closeAway=document.getElementById("ssCloseAway");
  if(closeAway)closeAway.addEventListener("click",function(){ssAwayOpen=false;renderSwapShift()});
  var fromIn=document.getElementById("ssFrom"),toIn=document.getElementById("ssTo");
  if(fromIn)fromIn.addEventListener("change",function(){ssAwayFrom=fromIn.value;renderSwapShift()});
  if(toIn)toIn.addEventListener("change",function(){ssAwayTo=toIn.value;renderSwapShift()});
  var saveAway=document.getElementById("ssSaveAway");
  if(saveAway)saveAway.addEventListener("click",function(){
    if(!ssAwayFrom||!ssAwayTo){toast("Pick both away dates first");return}
    if(ssAwayTo<ssAwayFrom){toast("Last day is before first day");return}
    ssUndoAway=awayMap[selected]||"";
    awayMap[selected]=ssAwayFrom+"|"+ssAwayTo;
    ssAwayOpen=false; /* editor closes at once, result stays visible */
    var _pv=ssAwayPreview(ssAwayFrom,ssAwayTo);ssSavedNote="Away dates saved ("+ssAwayFrom+" to "+ssAwayTo+"). "+(_pv.length?_pv.join(" "):"No duty of yours falls in these dates.")+" No swap was needed.";
    render();
    settingSend("away_"+selected,ssAwayFrom+"|"+ssAwayTo,"Away dates saved");
    renderSwapShift();
  });
  var undo=document.getElementById("ssUndo");
  if(undo)undo.addEventListener("click",function(){
    var prev=ssUndoAway||"";
    awayMap[selected]=prev;ssUndoAway=null;ssSavedNote="";
    render();settingSend("away_"+selected,prev,"Undone");
    renderSwapShift();
  });
}
var histMonthOffset=0;
var histTab="duties";
function renderHistory(){
  var body=document.getElementById("profileBody");
  if(!profileOpen||!selected||!body)return;
  var ref=new Date(Date.UTC(now.date.getUTCFullYear(),now.date.getUTCMonth()+histMonthOffset,1));
  var mY=ref.getUTCFullYear(),mM=ref.getUTCMonth();
  function inMonth(d){return d&&d.getUTCFullYear()===mY&&d.getUTCMonth()===mM}
  function when(d){return fmtDay(d)+" "+monthShort(d)}
  function sentence(text,sub){return '<div class="hist-sentence">'+text+(sub?'<span class="hs-when">'+sub+'</span>':"")+'</div>'}
  var monthName=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}).format(ref);

  /* Collect duties */
  var bath=[{person:"Yash",date:new Date(Date.UTC(2026,11,6)),monday:new Date(Date.UTC(2026,10,30)),status:"Done"}];
  var groc=[];
  for(var k=0;k<weeks.length;k++){
    var wk=mergedWeek(weeks[k]);
    if(!liveByMonday[wk.monday.getTime()])continue;
    if(BATH_CYCLE.indexOf(wk.bath)!==-1)bath.push({person:wk.bath,date:bathDutyDate(wk),monday:wk.monday,status:wk.bathStatus||"Pending"});
    if(PEOPLE.indexOf(wk.groc)!==-1)groc.push({person:wk.groc,date:addDays(wk.monday,-1),monday:wk.monday,status:wk.grocStatus||"Pending",menu:(wk.menu||[]).map(function(x,i){return x?SHORT[i]+": "+x:""}).filter(Boolean)});
  }
  var _seenBath={};bath=bath.filter(function(e){var k=e.person+"|"+isoDay(e.date);if(_seenBath[k])return false;_seenBath[k]=1;return true});
  bath=bath.filter(function(e){return inMonth(e.date)&&e.date.getTime()<=now.date.getTime()}).sort(function(a,b){return a.date-b.date});
  groc=groc.filter(function(e){return inMonth(e.date)&&e.date.getTime()<=now.date.getTime()}).sort(function(a,b){return a.date-b.date});

  /* Changes for the selected month; undated rows are kept, never lost */
  var monthChanges=activityRows.filter(function(a){return inMonth(a.dateObj)});
  var undatedChanges=activityRows.filter(function(a){return !a.dateObj});
  function changeCard(a){
    var msg=String(a.message||"").trim();
    if(msg&&!/[.!?]$/.test(msg))msg+=".";
    var person=null;
    var personAt=1e9;for(var pi=0;pi<PEOPLE.length;pi++){var pm=new RegExp("\\b"+PEOPLE[pi]+"\\b","i").exec(msg);if(pm&&pm.index<personAt){personAt=pm.index;person=PEOPLE[pi]}}
    var duty=/bathroom/i.test(msg)?"Bathroom duty":(/grocer/i.test(msg)?"Groceries duty":(/kitchen/i.test(msg)?"Kitchen duty":(/menu/i.test(msg)?"Menu duty":"Duty change")));
    var actor=/\badmin\b/i.test(msg)?"Changed by Admin":"Changed by: not saved in this record";
    var tag=duty+" \u00b7 "+actor;
    var avatar='<span class="hc-av hc-ic" aria-hidden="true">'+ICON_CLOCK+'</span>';
    var dateTxt=a.dateObj?("Changed on "+fmtDay(a.dateObj)+" "+monthShort(a.dateObj)+" "+a.dateObj.getUTCFullYear()):"Date not saved";
    return '<article class="hist-change">'+avatar+'<div class="hc-main">'
      +'<div class="hc-top"><span class="hc-date">'+esc(dateTxt)+'</span><span class="hc-tag">'+tag+'</span></div>'
      +'<div class="hc-text">'+esc(msg)+'</div></div></article>';
  }

  var html='<section class="card">';
  html+='<div class="hist-hero"><p>'
    +(histTab==="changes"?"Why a duty changed, and when.":"What happened in the flat, in plain words.")
    +'</p></div>';
  html+='<div class="hist-tabs" role="tablist" aria-label="History sections">'
    +'<button type="button" class="hist-tab" id="histTabDuties" role="tab" aria-selected="'+(histTab==="duties")+'" aria-pressed="'+(histTab==="duties")+'">Duties</button>'
    +'<button type="button" class="hist-tab" id="histTabChanges" role="tab" aria-selected="'+(histTab==="changes")+'" aria-pressed="'+(histTab==="changes")+'">Changes'
    +(monthChanges.length?'<span class="hist-tab-count">'+monthChanges.length+(monthChanges.length===1?" change":" changes")+'</span>':"")
    +'</button></div>';
  html+='<div class="month-nav"><button type="button" id="histPrev" aria-label="Previous month">\u2039</button><b>'+monthName+'</b>'
    +'<button type="button" id="histNext" aria-label="Next month"'+(histMonthOffset>=0?' disabled title="Future months have nothing yet"':"")+'>\u203a</button></div>'
    +(histMonthOffset>=0?'<p class="hist-earlier-note" style="text-align:center">Current month. Future months have nothing yet.</p>':"");

  if(histTab==="changes"){
    html+='<div class="hist-sec" role="tabpanel" aria-label="Duty changes in '+monthName+'">';
    if(monthChanges.length){
      html+='<p class="hist-summary"><b>'+monthChanges.length+(monthChanges.length===1?" change":" changes")+' in '+monthName+'.</b> Newest first, showing what changed and why.</p>';
      monthChanges.forEach(function(a){html+=changeCard(a)});
    }else{
      html+='<div class="hist-empty-card"><span class="he-ic" aria-hidden="true">'+ICON_CLOCK+'</span>'
        +'<h4>No duty changes in '+monthName+'.</h4>'
        +'<p>When a duty is changed, the reason and the date will appear here.</p></div>';
    }
    if(histMonthOffset===0&&undatedChanges.length){
      html+='<div class="hist-next">Earlier changes</div>'
        +'<p class="hist-earlier-note">These changes were saved without a date, so they are shown here instead of being hidden.</p>';
      undatedChanges.forEach(function(a){html+=changeCard(a)});
    }
    html+='</div></section>';
    body.innerHTML=html;
    bindHistoryNav();
    return;
  }

  /* Bathroom */
  html+='<div class="hist-sec"><div class="hist-sec-head"><span class="hs-ic">'+ICON_BATH+'</span><div><h3>Bathroom cleaning</h3><p>Who cleaned, and when</p></div></div>';
  if(!bath.length)html+='<p class="hist-empty">No bathroom duty in '+monthName+'.</p>';
  bath.forEach(function(e){
    var name=esc(dn(e.person)),txt;
    if(e.status==="Done"){
      txt=name+" cleaned the bathroom on "+when(e.date)+".";
      var agg=ratingAgg(e.person,"bathroom",e.monday.getTime());
      if(agg)txt+=" Rated "+agg.avg.toFixed(1)+" out of 5 so far ("+agg.count+(agg.count===1?" rating":" ratings")+").";
    }else if(e.status==="Passed")txt=name+" was away, so the bathroom duty on "+when(e.date)+" passed to the next person.";
    else if(e.status==="Missed")txt=name+" missed the bathroom duty on "+when(e.date)+".";
    else txt=name+" was to clean the bathroom on "+when(e.date)+". It is still pending.";
    html+=sentence(txt);
  });
  html+='</div>';

  /* Groceries + menu */
  html+='<div class="hist-sec"><div class="hist-sec-head"><span class="hs-ic">'+ICON_GROC+'</span><div><h3>Groceries and menu</h3><p>Who ordered, and what was planned</p></div></div>';
  if(!groc.length)html+='<p class="hist-empty">No groceries order in '+monthName+'.</p>';
  groc.forEach(function(e){
    var name=esc(dn(e.person)),txt;
    if(e.status==="Done")txt=name+" ordered the groceries on "+when(e.date)+".";
    else if(e.status==="Passed")txt=name+" was away, so the groceries order on "+when(e.date)+" passed to the next person.";
    else txt=name+" was to order the groceries on "+when(e.date)+". It is still pending.";
    var sub=e.menu.length?("Menu for "+weekRangeLbl(e.monday)+": "+esc(DAYS.map(function(d,i){return d.slice(0,3)+": "+String(e.menu[i]||"nothing planned").replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)(day)?\s*[:\-]\s*/i,"")}).join(", "))+"."):"No menu was added for "+weekRangeLbl(e.monday)+".";
    var agg=ratingAgg(e.person,"menu",e.monday.getTime());
    if(agg)sub+=" Rated "+agg.avg.toFixed(1)+" out of 5 so far ("+agg.count+(agg.count===1?" rating":" ratings")+").";
    html+=sentence(txt,sub);
  });
  html+='</div>';

  /* Kitchen */
  html+='<div class="hist-sec"><div class="hist-sec-head"><span class="hs-ic">'+ICON_KITCHEN+'</span><div><h3>Kitchen organising</h3><p>The once-a-month kitchen clean-up</p></div></div>';
  var kd=(typeof kitchenDuty==="function")?kitchenDuty():null;
  if((!kd||!inMonth(kd.date))&&kitchenDoneMonth){
    var _kp=String(kitchenDoneMonth).split("-"),_ky=+_kp[0],_km=+_kp[1]-1;
    if(_ky===mY&&_km===mM){
      var _kd2=new Date(Date.UTC(_ky,_km+1,0));while(_kd2.getUTCDay()!==0)_kd2=addDays(_kd2,-1);
      kd={person:kitchenOverridePerson||(kd?kd.person:selected),date:_kd2,monthKey:kitchenDoneMonth,done:true};
    }
  }
  if(kd&&inMonth(kd.date)&&kd.date.getTime()<=now.date.getTime()){
    var kMon=mondayOf(kd.date,kd.date.getUTCDay());
    var kAgg=ratingAgg(kd.person,"kitchen",kMon.getTime());
    var kTxt=kd.done?(esc(dn(kd.person))+" organised the kitchen on "+when(kd.date)+"."+(kAgg?" Rated "+kAgg.avg.toFixed(1)+" out of 5 so far ("+kAgg.count+(kAgg.count===1?" rating":" ratings")+").":""))
      :esc(dn(kd.person))+" was to organise the kitchen on "+when(kd.date)+". It is still pending.";
    html+=sentence(kTxt);
  }else html+='<p class="hist-empty">No kitchen organising in '+monthName+'.</p>';
  html+='</div>';

  /* Ratings given */
  function ratingDutyDate(r){var mon=new Date(r.monday);return r.type==="bathroom"?addDays(mon,6):(r.type==="groceries"||r.type==="menu"?addDays(mon,-1):mon)}
  var rates=ratingsRows.filter(function(r){return r.monday!=null&&ratingDutyDate(r).getTime()<=now.date.getTime()&&inMonth(ratingDutyDate(r))})
    .sort(function(a,b){return a.monday-b.monday});
  html+='<div class="hist-sec"><div class="hist-sec-head"><span class="hs-ic">'+ICON_STAR+'</span><div><h3>Ratings for duties in '+monthName+'</h3><p>Averages only — rater names are never shown</p></div></div>';
  if(!rates.length)html+='<p class="hist-empty">No ratings yet for duties in '+monthName+'.</p>';
  var rGroups={};rates.forEach(function(r){var k=r.person+"|"+r.type+"|"+r.monday;if(!rGroups[k])rGroups[k]={person:r.person,type:r.type,monday:r.monday,sum:0,n:0};rGroups[k].sum+=r.stars;rGroups[k].n++});
  Object.keys(rGroups).sort(function(a,b){return rGroups[a].monday-rGroups[b].monday}).forEach(function(k){var g=rGroups[k];
    var what=g.type==="bathroom"?"bathroom cleaning":(g.type==="kitchen"?"kitchen organising":"menu");
    var mon=new Date(g.monday);
    var dutyLbl=g.type==="bathroom"?("Bathroom duty on "+when(addDays(mon,6))):(g.type==="kitchen"?("Kitchen duty in the week of "+when(mon)):("Menu for the week of "+when(mon)));
    html+=sentence(esc(dn(g.person))+"'s "+what+" was rated "+(g.sum/g.n).toFixed(1)+" out of 5 on average.",
      dutyLbl+" \u00b7 "+g.n+(g.n===1?" rating":" ratings")+".");
  });
  html+='</div>';

  /* Cook and maid */
  html+='<div class="hist-sec"><div class="hist-sec-head"><span class="hs-ic">'+ICON_HOME+'</span><div><h3>Cook</h3><p>Days the cook did not come. Every other day, the cook was present.</p></div></div>';
  var anyAbsent=false;
  [["cook","Cook"]].forEach(function(pair){
    var set=absentDates(pair[0]==="cook"?cookAbsent:maidAbsent);
    var days=Object.keys(set).map(function(kk){return parseGvizDate(kk)}).filter(function(d){return inMonth(d)&&d.getTime()<=now.date.getTime()}).sort(function(a,b){return a-b});
    if(!days.length){var curM=(mY===now.date.getUTCFullYear()&&mM===now.date.getUTCMonth());html+=sentence(curM?("So far in "+monthName+", the "+pair[1].toLowerCase()+" has not been marked absent."):("No absence was recorded for the "+pair[1].toLowerCase()+" in "+monthName+". Days before the flat started using Flat Rota are not counted."));return}
    anyAbsent=true;
    html+=sentence("The "+pair[1].toLowerCase()+" did not come on "+days.map(when).join(", ")+".",
      days.length+(days.length===1?" absent day":" absent days")+" in "+monthName+".");
  });
  html+='</div></section>';
  body.innerHTML=html;
  bindHistoryNav();
}
function bindHistoryNav(){
  document.getElementById("histPrev").addEventListener("click",function(){histMonthOffset--;renderHistory()});
  var nx=document.getElementById("histNext");
  if(nx)nx.addEventListener("click",function(){if(histMonthOffset<0){histMonthOffset++;renderHistory()}});
  document.getElementById("histTabDuties").addEventListener("click",function(){if(histTab!=="duties"){histTab="duties";renderHistory()}});
  document.getElementById("histTabChanges").addEventListener("click",function(){if(histTab!=="changes"){histTab="changes";renderHistory()}});
}

var selected=null;try{selected=localStorage.getItem("flatRotaName")||null}catch(e){}
if(selected&&PEOPLE.indexOf(selected)===-1)selected=null;
var showFirst=!selected;
var selectedDay=todayIdx<6?todayIdx:-1;
var weeksOpen=false, menuOpen=false, nextMenuOpen=false, nextForceOpen=false, fullMenuOpen=false, emailEditing=false, emailDirty=false, scoresOpen=false;
var bannerConfirm=false, bannerSending=false, remindSending=false, bannerPassedInfo=null;
var forgotConfirm=false, forgotSending=false, forgotSentKey=null;
var reschedOpen=false, reschedSending=false, reschedTarget=null;
var behalfConfirm=false, behalfSending=false, behalfSentKey=pendingGet("behalfBath");
var bathRemindSentKey=null, bathPassConfirm=false, bathPassSending=false, bathPassSentKey=pendingGet("bathPass");
var lastDishDay=-1;
var taskState={groc:{confirm:false,sending:false,sent:null,undone:false},bath:{confirm:false,sending:false,sent:null,undone:false},grocNext:{confirm:false,sending:false,sent:null,undone:false}};
["groc","bath","grocNext"].forEach(function(p){var pt=pendingGet("task:"+p);if(pt&&pt.monday===isoDay(currentWeekData().monday)){taskState[p].sent=pt.sent;taskState[p].undone=!!pt.undone}});

var toastTimer=null;function toast(msg){var t=document.getElementById("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove("show")},3400)}
/* Remind feedback (Yash, 20 Dec 2026): a tap must visibly work. Pill drops
   from the top, button stays "Reminded ✓" for the rest of that day on this
   phone, so an accidental second tap cannot send a second email or cut
   score again. Next day the button is live again. */
var remindPillTimer=null;
function remindPill(who,what){var el=document.getElementById("remindPill");if(!el)return;
  el.innerHTML="<b>\u2713 Reminder Sent Successfully</b>"+(who?"<span>"+esc(who)+(what?" \u00b7 "+esc(what):"")+"</span>":"");
  el.classList.remove("show");void el.offsetWidth;el.classList.add("show");
  clearTimeout(remindPillTimer);remindPillTimer=setTimeout(function(){el.classList.remove("show")},3800)}
function _remindedMap(){try{return JSON.parse(localStorage.getItem("flatRotaReminded")||"{}")}catch(e){return{}}}
/* One reminder per sender, per duty, per calendar day (Asia/Kolkata) —
   Yash, 20 Dec 2026. Key carries the sender so another flatmate can still
   remind the same day; the date is read fresh so a page left open past
   midnight frees the button next day. Legacy sender-less keys from earlier
   today still count, so nobody gets a second reminder after this update. */
function remindKey(parts){return (selected||"")+":"+parts}
function _todayIST(){return isoDay(kolkataNow().date)}
function wasReminded(key){var m=_remindedMap(),t=_todayIST();
  if(m[key]===t)return true;
  var legacy=key.slice(key.indexOf(":")+1);
  if(legacy!==key&&m[legacy]===t)return true;
  return m[legacy.replace(/:\d{4}-\d{2}-\d{2}$/,"")]===t}
function markReminded(key){var m=_remindedMap(),t=_todayIST();m[key]=t;
  Object.keys(m).forEach(function(k){if(m[k]!==t)delete m[k]});
  try{localStorage.setItem("flatRotaReminded",JSON.stringify(m))}catch(e){}}
function sendToSheet(name,action,task,value){var b=new URLSearchParams();b.append(ENTRY.name,name||"");b.append(ENTRY.action,action);b.append(ENTRY.task,task||"");b.append(ENTRY.value,value||"");return fetch(FORM_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:b.toString()})}

/* First visit grid */
var fvGrid=document.getElementById("fvGrid");
PEOPLE.forEach(function(p){var b=document.createElement("button");b.type="button";b.className="fv-btn fv-"+p.toLowerCase();b.dataset.person=p;b.innerHTML="<i>"+p.charAt(0)+"</i><span>"+p+"</span>";b.addEventListener("click",function(){selected=p;showFirst=false;try{localStorage.setItem("flatRotaName",p)}catch(e){}render();window.scrollTo(0,0);toast("Hi "+p)});fvGrid.appendChild(b)});
document.getElementById("nameChip").addEventListener("click",function(){showFirst=true;render();window.scrollTo(0,0)});

/* Task helpers */
function taskInfo(prefix){if(prefix==="grocNext"){var nw=mergedWeek(weeks[2]);var oSun=addDays(nw.monday,-1);return{taskName:"GroceriesNext",displayName:"Groceries",assignee:nw.groc,sheetStatus:nw.grocStatus||"Pending",dueDate:oSun,orderDate:oSun,orderLabel:fmtDay(oSun)+" "+monthShort(oSun)}}var w=mergedWeek(currentWeekData());if(prefix==="groc")return{taskName:"Groceries",displayName:"Groceries",assignee:w.groc,sheetStatus:w.grocStatus||"Pending",dueDate:addDays(w.monday,-1)};return{taskName:"Bathroom",displayName:"Bathroom",assignee:w.bath,sheetStatus:w.bathStatus||"Pending",dueDate:bathDutyDate(w)}}
function effectiveStatus(prefix){var st=taskState[prefix];var sheet=taskInfo(prefix).sheetStatus;if(st.sent&&sheet===st.sent){st.sent=null;pendingClear("task:"+prefix)}if(st.undone&&sheet==="Pending"){st.undone=false;pendingClear("task:"+prefix)}if(st.sent)return st.sent;if(st.undone)return"Pending";return sheet}
function nextAfter(taskName,assignee){if(taskName==="Bathroom")return BATH_CYCLE[mod(BATH_CYCLE.indexOf(assignee)+1,3)];return GROC_CYCLE[mod(GROC_CYCLE.indexOf(assignee)+1,4)]}
function doSend(prefix,action){
  if(prefix==="bath"&&action==="Done"){var cw=mergedWeek(currentWeekData());
    if(now.date.getTime()>bathDutyDate(cw).getTime()&&!doSend._lateOk){lateConfirm(function(){doSend._lateOk=true;doSend(prefix,action);doSend._lateOk=false});return}}
  var st=taskState[prefix],info=taskInfo(prefix);st.confirm=false;st.undone=false;st.sending=true;render();sendToSheet(selected,action,info.taskName,"").then(function(){st.sending=false;st.sent=action;pendingSet("task:"+prefix,{sent:action,undone:false,monday:isoDay(mergedWeek(currentWeekData()).monday)});render();if(action==="Done")toast("✓ "+(info.displayName||info.taskName)+" done");else{var nx=nextAfter(info.taskName,info.assignee);toast("Turn shifted to "+nx+" — a reminder will be sent")}}).catch(function(){st.sending=false;render();toast("Couldn't send — check connection")})}
function doUndo(prefix){var st=taskState[prefix],info=taskInfo(prefix);st.sending=true;render();sendToSheet(selected,"Undo",info.taskName,"").then(function(){st.sending=false;st.sent=null;st.undone=true;pendingSet("task:"+prefix,{sent:null,undone:true,monday:isoDay(mergedWeek(currentWeekData()).monday)});render();toast("Undone ✓")}).catch(function(){st.sending=false;render();toast("Couldn't send")})}

/* Menu editors — built once, anyone can edit on behalf of the week's person */
function buildEditor(holder,taskLabel,saveLabel){var edRef={};var wrap=document.createElement("div");wrap.className="menu-editor";wrap.hidden=true;var grid=document.createElement("div");grid.className="menu-inputs";var inputs=[],spans=[];DAYS.forEach(function(d,i){var lab=document.createElement("label");var sp=document.createElement("span");sp.textContent=i===5?"Sat (optional — cook holiday)":SHORT[i];lab.appendChild(sp);var inp=document.createElement("input");inp.type="text";inp.placeholder="Dish for "+d;inp.setAttribute("aria-label",d+" dish");
inp.maxLength=60;inp.autocapitalize="sentences";inp.spellcheck=true;inp.autocomplete="off";
inp.setAttribute("enterkeyhint",i===5?"done":"next");
inp.addEventListener("input",function(){inp.dataset.dirty="1";if(edRef.save){var orig=edRef.orig||[];edRef.save.disabled=!inputs.some(function(x){return x.value.trim()})||inputs.every(function(x,j){return normDish(x.value)===normDish(orig[j]||"")})}});
inp.addEventListener("keydown",function(e){if(e.key==="Enter"){e.preventDefault();if(i<5)inputs[i+1].focus();else if(edRef.save&&!edRef.save.disabled)edRef.save.click()}});lab.appendChild(inp);grid.appendChild(lab);inputs.push(inp);spans.push(sp)});wrap.appendChild(grid);var save=document.createElement("button");save.type="button";save.className="btn-save";save.textContent=saveLabel;wrap.appendChild(save);
var cancel=document.createElement("button");cancel.type="button";cancel.className="btn-save";cancel.textContent="Cancel";cancel.style.marginLeft="8px";
cancel.addEventListener("click",function(){wrap.hidden=true;inputs.forEach(function(x){delete x.dataset.dirty});if(taskLabel==="Next"){nextMenuOpen=false;nextForceOpen=false}else menuOpen=false;render()});wrap.appendChild(cancel);var note=document.createElement("div");note.className="form-note";wrap.appendChild(note);holder.appendChild(wrap);var ed={wrap:wrap,inputs:inputs,spans:spans,save:save,note:note,taskLabel:taskLabel,saveLabel:saveLabel};edRef.save=save;ed.edRef=edRef;save.addEventListener("click",function(){saveMenu(ed)});return ed}
function festivalOn(date){var iso=isoDay(date);for(var i=0;i<FESTIVALS.length;i++){if(FESTIVALS[i].dates.indexOf(iso)!==-1)return FESTIVALS[i]}return null}
function fillEditor(ed,wk){
  var head=ed.wrap.querySelector(".ed-head");
  if(!head){head=document.createElement("p");head.className="tile-sub ed-head";ed.wrap.insertBefore(head,ed.wrap.firstChild)}
  head.textContent=((wk.menu&&wk.menu.some(function(x){return x}))?"Editing ":"Add ")+(selected===wk.groc?"the":dn(wk.groc)+"\u2019s")+" menu for "+weekRangeLbl(wk.monday)+". Fill Monday to Friday; Saturday is optional."+(wk.monday.getTime()===curMon.getTime()&&todayIdx>0?" Past days cannot be changed here.":"");
  if(ed.edRef)ed.edRef.orig=ed.inputs.map(function(inp,i){return (wk.menu&&wk.menu[i])||""});
  ed._orig=ed.inputs.map(function(inp){return inp.dataset.dirty?inp.value:((wk.menu&&wk.menu[ed.inputs.indexOf(inp)])||"")});
  ed.inputs.forEach(function(inp,i){
    var past=ed.taskLabel!=="Next"&&wk.monday.getTime()===curMon.getTime()&&i<todayIdx;
    inp.disabled=past;inp.title=past?"This day has passed":"";
    if(!inp.dataset.dirty)inp.value=(wk.menu&&wk.menu[i])?wk.menu[i]:"";
    var _fd=addDays(wk.monday,i),_fest=festivalOn(_fd);
    ed.spans[i].textContent=SHORT[i]+" \u2022 "+fmt(_fd)+(i===5?" \u00b7 cook off, optional":(i<5?" \u00b7 cook comes":""))+(_fest?" \u00b7 "+_fest.name:"")+(past?" \u00b7 passed":"");
  });
}
function editorWeek(ed){return ed.taskLabel==="Next"?mergedWeek(weeks[2]):mergedWeek(currentWeekData())}
function normDish(t){return String(t||"").replace(/\s+/g," ").trim().replace(/^./,function(c){return c.toUpperCase()})}
function saveMenu(ed){var wk=editorWeek(ed);var dishes=ed.inputs.map(function(i){return normDish(i.value)});if(!dishes.some(function(x){return x})){toast("Type at least one dish first");return}var k=wk.monday.getTime();pendingSet("menu:"+k,dishes);if(!liveByMonday[k])liveByMonday[k]={};liveByMonday[k].menu=dishes;ed.inputs.forEach(function(i){delete i.dataset.dirty});ed.note.textContent="Saved \u2713 \u2014 everyone will see it in a few minutes.";if(ed.taskLabel==="Next"){nextMenuOpen=false}else{menuOpen=false;fullMenuOpen=true}toast("Menu saved \u2713");render();sendToSheet(selected,"Menu",ed.taskLabel,JSON.stringify(dishes)).catch(function(){if(ed.taskLabel==="Next"){nextMenuOpen=true}else{menuOpen=true}toast("Couldn\u2019t send \u2014 check connection and save again");render()})}
var menuEd=buildEditor(document.getElementById("menuEditorHolder"),"Current","Save menu");
var nextMenuEd=buildEditor(document.getElementById("nextEditorHolder"),"Next","Save menu for "+weekRangeLbl(mergedWeek(weeks[2]).monday));
document.getElementById("dishReqBtn").addEventListener("click",function(){dishReqOpen=!dishReqOpen;render()});
document.getElementById("menuEditBtn").addEventListener("click",function(){if(todayIdx===6){nextMenuOpen=!nextMenuOpen;nextForceOpen=nextMenuOpen;menuOpen=false;if(nextMenuOpen)fillEditor(nextMenuEd,mergedWeek(weeks[2]))}else{menuOpen=!menuOpen;nextMenuOpen=false;nextForceOpen=false;if(menuOpen)fillEditor(menuEd,mergedWeek(currentWeekData()))}render()});
document.getElementById("fullMenuBtn").addEventListener("click",function(){fullMenuOpen=!fullMenuOpen;render()});
document.getElementById("nextMenuBtn").addEventListener("click",function(){nextMenuOpen=!nextMenuOpen;menuOpen=false;if(nextMenuOpen)fillEditor(nextMenuEd,mergedWeek(weeks[2]));render()});

/* Weeks toggle */
document.getElementById("weeksToggle").addEventListener("click",function(){weeksOpen=!weeksOpen;document.getElementById("weeksList").hidden=!weeksOpen;this.setAttribute("aria-expanded",weeksOpen?"true":"false")});
/* Turn tiles — tap (or Enter/Space) expands the full-sentence detail */
/* Duty cards are plain cards now: the full sentence is always visible. */
document.getElementById("retryBtn").addEventListener("click",function(){liveLoaded=false;render();refreshLive()});

/* Email */
var emailInput=document.getElementById("emailInput");
emailInput.addEventListener("input",function(){emailDirty=true});
document.getElementById("emailEditBtn").addEventListener("click",function(){emailEditing=true;render();emailInput.focus()});
document.getElementById("emailCancel").addEventListener("click",function(){emailEditing=false;emailDirty=false;render()});
document.getElementById("emailSave").addEventListener("click",function(){if(!selected){toast("Pick a name first");return}var v=emailInput.value.trim();if(v.indexOf("@")===-1||v.indexOf(".")===-1){toast("That email doesn't look right");return}var btn=this;btn.disabled=true;btn.textContent="Sending…";sendToSheet(selected,"Email","",v).then(function(){pendingSet("email:"+selected,v);sheetEmails[selected]=v;emailDirty=false;emailEditing=false;btn.disabled=false;btn.textContent="Save";document.getElementById("emailNote").hidden=false;document.getElementById("emailNote").textContent="Sent ✓ — sheet updates within the hour.";toast("Reminder email saved ✓");render()}).catch(function(){btn.disabled=false;btn.textContent="Save";toast("Couldn't send")})});

/* Auto re-check on focus */
document.addEventListener("visibilitychange",function(){if(!document.hidden)refreshLive()});
window.addEventListener("focus",function(){refreshLive()});

/* Menu status: Mon–Fri dishes filled? */
function menuStatus(w){if(!liveLoaded)return{cls:"",text:"Checking…"};if(liveError)return{cls:"missing",text:"Live data not loaded"};var isNext=w.monday.getTime()>curMon.getTime();var filled=0,futureMissing=[];for(var i=0;i<5;i++){if(w.menu&&w.menu[i]&&String(w.menu[i]).trim())filled++;else if(isNext||i>=todayIdx)futureMissing.push(SHORT[i])}var rng=weekRangeLbl(w.monday);if(isNext){if(filled===5)return{cls:"set",text:"Menu set for "+rng};if(filled>0)return{cls:"set",text:"Menu for "+rng+" partly set — "+futureMissing.join(", ")+" still missing"};return{cls:"missing",text:"Menu for "+rng+" is still missing"}}if(filled===5)return{cls:"set",text:"Menu set"};if(filled>0&&!futureMissing.length)return{cls:"set",text:todayIdx>=5?"This week\u2019s menu is set":"Menu set for the rest of the week"};if(filled>0)return{cls:"set",text:"Menu partly set — "+futureMissing.join(", ")+" still missing"};return{cls:"missing",text:"Menu not added yet"}}

/* Menu-missing banner: shows only while a week's menu is completely blank.
   Case A: current week's menu blank → current groceries person.
   Case B: next week's menu blank and today is Fri/Sat/Sun (reminder window) → next groceries person. A wins if both. */
function menuAllBlank(w){if(!w||!w.menu)return true;return !w.menu.some(function(x){return x&&String(x).trim()})}
function missingCase(){
  if(liveError)return null;
  var cur=mergedWeek(currentWeekData());
  if(menuAllBlank(cur)&&(cur.grocStatus||"Pending")==="Pending")return{which:"A",person:cur.groc,task:"Groceries",menuTask:"MenuCurrent"};
  if(now.dow===6||now.dow===0){
    var nw=mergedWeek(weeks[2]);
    if(menuAllBlank(nw)&&(nw.grocStatus||"Pending")==="Pending")return{which:"B",person:nw.groc,task:"GroceriesNext",menuTask:"MenuNext"};
  }
  return null;
}
function renderMissingBanner(){
  var holder=document.getElementById("menuMissingTop")||document.getElementById("menuMissingHolder");
  holder.innerHTML="";
  var mc=missingCase();
  if(!mc){bannerConfirm=false;return}
  var key=mc.which+":"+mc.person;
  var box=document.createElement("div");box.className="miss-banner";
  if(bannerPassedInfo&&bannerPassedInfo.key===key){
    var doneP=document.createElement("p");doneP.textContent="✓ "+mc.person+" marked away — the turn passes to the next person.";box.appendChild(doneP);
    var db=document.createElement("div");db.className="miss-btns";
    var undo=document.createElement("button");undo.type="button";undo.className="miss-btn ghost";undo.textContent="Undo";
    undo.addEventListener("click",function(){undo.disabled=true;sendToSheet(mc.person,"Undo",mc.task,"").then(function(){bannerPassedInfo=null;render();toast("Undone ✓")}).catch(function(){undo.disabled=false;toast("Couldn't send — check connection")})});
    db.appendChild(undo);box.appendChild(db);holder.appendChild(box);return;
  }
  var isMe=!!selected&&selected===mc.person;
  var p=document.createElement("p");
  var hd=document.createElement("p");hd.style.cssText="font-size:11px;font-weight:850;letter-spacing:.09em;text-transform:uppercase;opacity:.75;margin-bottom:4px";hd.textContent="Reminder";box.appendChild(hd);
  if(mc.which==="B"){var nw2=mergedWeek(weeks[2]);var od=addDays(nw2.monday,-1);
    var odToday=od.getTime()===now.date.getTime();
    var menuRange=weekRangeLbl(nw2.monday);
    p.textContent=isMe?((odToday?"Order groceries today":"Order groceries on "+fmtDay(od)+" "+monthShort(od))+" and add the menu for "+menuRange+". The menu is still missing.")
      :((odToday?mc.person+" orders groceries today":mc.person+" orders groceries on "+fmtDay(od)+" "+monthShort(od))+" and adds the menu for "+menuRange+". The menu is still missing.");
  }else{
    var curRange=weekRangeLbl(mergedWeek(currentWeekData()).monday);
    p.textContent=isMe?"Groceries turn this week ("+curRange+"). Menu is still missing.":"This week ("+curRange+") is "+mc.person+"\u2019s groceries turn. The menu is still missing.";
  }
  box.appendChild(p);
  var btns=document.createElement("div");btns.className="miss-btns";
  if(bannerSending){
    var sp=document.createElement("p");sp.textContent="Sending…";btns.appendChild(sp);
  } else if(bannerConfirm){
    var cp=document.createElement("p");cp.className="miss-confirm-text";cp.textContent=mc.person+" away? Turn passes to next person.";box.appendChild(cp);
    var yes=document.createElement("button");yes.type="button";yes.className="miss-btn primary";yes.textContent="Yes, pass it";
    yes.addEventListener("click",function(){bannerSending=true;render();sendToSheet(mc.person,"Passed",mc.task,"").then(function(){bannerSending=false;bannerConfirm=false;bannerPassedInfo={key:key};render();var nx=nextAfter(mc.task,mc.person);toast("Turn shifted to "+nx+" — reminder will be sent to "+nx)}).catch(function(){bannerSending=false;render();toast("Couldn't send — check connection")})});
    var no=document.createElement("button");no.type="button";no.className="miss-btn ghost";no.textContent="Cancel";
    no.addEventListener("click",function(){bannerConfirm=false;render()});
    btns.appendChild(yes);btns.appendChild(no);
  } else {
    var up=document.createElement("button");up.type="button";up.className="miss-btn primary";up.textContent="Add menu";
    if(!isMe)up.style.display="none";
    up.addEventListener("click",function(){
      if(mc.which==="A"){menuOpen=true;fillEditor(menuEd,mergedWeek(currentWeekData()));render();menuEd.wrap.scrollIntoView({block:"nearest"})}
      else{nextMenuOpen=true;nextForceOpen=true;fillEditor(nextMenuEd,mergedWeek(weeks[2]));render();nextMenuEd.wrap.scrollIntoView({block:"nearest"})}
    });
    btns.appendChild(up);
    if(!isMe){
      var rem=document.createElement("button");rem.type="button";rem.className="miss-btn";
      var remKey=remindKey("menu:"+mc.person+":"+mc.menuTask+":"+(mc.which==="B"?isoDay(mergedWeek(weeks[2]).monday):isoDay(mergedWeek(currentWeekData()).monday)));
      var remDone=wasReminded(remKey);
      rem.textContent=remindSending?"Sending…":(remDone?"Reminded \u2713":"Remind "+mc.person);
      rem.disabled=remindSending||remDone;if(remDone)rem.classList.add("reminded");
      rem.setAttribute("aria-label",remDone?("Reminder already sent to "+mc.person+" today"):("Remind "+mc.person+" about groceries and the menu"));
      rem.addEventListener("click",function(){if(wasReminded(remKey))return;remindSending=true;rem.disabled=true;rem.textContent="Sending…";
        sendToSheet(selected,"Remind",mc.menuTask,mc.person).then(function(){remindSending=false;markReminded(remKey);render();remindPill(mc.person,"groceries and menu")})
        .catch(function(){remindSending=false;render();toast("Couldn't send — check connection")})});
      btns.appendChild(rem);
    }
    var away=document.createElement("button");away.type="button";away.className="miss-btn";away.textContent="Pass this turn";
    if(!isMe)away.style.display="none";
    away.addEventListener("click",function(){bannerConfirm=true;render()});
    btns.appendChild(away);
  }
  box.appendChild(btns);
  holder.appendChild(box);
}

/* Dish photo by keyword — specific matches first */
var DISH_IMGS=[
["biryani","__DISHIMG_9da274ee4948__"],
  ["pav bhaji","__DISHIMG_53f79e0b39fb__"],
  ["paneer paratha","__DISHIMG_63b154037fea__"],
  ["paneer and paratha","__DISHIMG_63b154037fea__"],
  ["soya","__DISHIMG_849f22a0c9b9__"],
  ["dahi","__DISHIMG_5231e0f2ba99__"],
  ["palak paneer","__DISHIMG_3a99d1665878__"],
  ["paneer","__DISHIMG_3a99d1665878__"],
  ["egg","__DISHIMG_5a93e8d78803__"],
  ["poori","__DISHIMG_1a7be0a729a1__"],
  ["puri","__DISHIMG_1a7be0a729a1__"],
  ["kheer","__DISHIMG_2669dc806a37__"],
  ["chole","__DISHIMG_c88c057f9493__"],
  ["chana","__DISHIMG_c88c057f9493__"],
  ["dal","__DISHIMG_a1bd6f819fb0__"],
  ["khichdi","__DISHIMG_086e46d8e6ae__"]
];
var DISH_IMG_FALLBACK="__DISHIMG_3e1cf0d60ad2__";
var __dishLoading=null;function dishImg(name){var n=String(name||"").toLowerCase();for(var i=0;i<DISH_IMGS.length;i++){if(n.indexOf(DISH_IMGS[i][0])!==-1)return DISH_IMGS[i][1]}return DISH_IMG_FALLBACK}
function resolveDishImg(src,img){if(!src||src.indexOf("__DISHIMG_")!==0){img.src=src;return}var key=src.slice(10,-2);if(window.__DISH_IMGS&&window.__DISH_IMGS[key]){img.src=window.__DISH_IMGS[key];if(img.complete&&img.naturalWidth)img.classList.add("loaded");return}var sc=document.createElement("script");sc.src="assets/dishes/"+key+".js?v=2026-12-28-soft-bento-4";sc.onload=function(){if(window.__DISH_IMGS&&window.__DISH_IMGS[key]){img.src=window.__DISH_IMGS[key];if(img.complete&&img.naturalWidth)img.classList.add("loaded")}else img.remove()};sc.onerror=function(){img.remove()};document.head.appendChild(sc)}
function renderFullMenu(w){
  var holder=document.getElementById("fullMenuHolder");
  var btn=document.getElementById("fullMenuBtn");
  document.getElementById("fullMenuBtnLabel").textContent=(fullMenuOpen?"Hide menu":"View full menu")+(w.monday.getTime()>curMon.getTime()?" for "+weekRangeLbl(w.monday):"");
  btn.setAttribute("aria-expanded",fullMenuOpen?"true":"false");
  holder.innerHTML="";
  if(!fullMenuOpen)return;
  var list=document.createElement("div");list.className="full-menu";
  DAYS.forEach(function(d,i){
    var dish=(w.menu&&w.menu[i])?String(w.menu[i]).trim():"";
    var isToday=i===todayIdx;
    var row=document.createElement("div");row.className="fm-row"+(isToday?" is-today":"");
    var pic=document.createElement("span");pic.className="fm-pic";
    if(!dish){pic.className="fm-pic empty-pic";pic.textContent=SHORT[i]}else{var img=document.createElement("img");resolveDishImg(dishImg(dish),img);img.alt="";img.loading="lazy";img.addEventListener("load",function(){img.classList.add("loaded")});img.addEventListener("error",function(){img.remove()});pic.appendChild(img)}
    row.appendChild(pic);
    var text=document.createElement("div");text.className="fm-text";
    var day=document.createElement("div");day.className="fm-day";day.textContent=SHORT[i]+" "+fmt(addDays(w.monday,i));
    if(isToday){var tag=document.createElement("span");tag.className="fm-tag today-tag";tag.textContent="Today";day.appendChild(tag)}
    else if(i<todayIdx&&w.monday.getTime()===curMon.getTime()){var tag2=document.createElement("span");tag2.className="fm-tag passed-tag";tag2.textContent="Passed";day.appendChild(tag2);row.classList.add("past")}
    if(i===5){var tag3=document.createElement("span");tag3.className="fm-tag optional-tag";tag3.textContent="Optional — cook holiday";day.appendChild(tag3)}
    text.appendChild(day);
    var dishEl=document.createElement("div");
    if(dish){dishEl.className="fm-dish";dishEl.textContent=dish}
    else{dishEl.className="fm-dish empty";dishEl.textContent=(w.menu&&w.menu.some(function(x){return x}))?"Nothing planned":"Not added yet"}
    text.appendChild(dishEl);
    row.appendChild(text);
    list.appendChild(row);
  });
  var sunIsToday=todayIdx===6&&w.monday.getTime()===curMon.getTime();var sunRow=document.createElement("div");sunRow.className="fm-row"+(sunIsToday?" is-today":"");
  sunRow.innerHTML='<span class="fm-pic"></span><div class="fm-text"><div class="fm-day">Sun '+fmt(addDays(w.monday,6))+(sunIsToday?'<span class="fm-tag">Today</span>':"")+'</div><div class="fm-dish empty">Cook is off on Sunday — no menu needed.</div></div>';
  list.appendChild(sunRow);
  holder.appendChild(list);
}

function saveDishRequests(msg){settingSend("dish_requests",JSON.stringify(dishRequests),msg)}
function dishReqWeeks(){
  var cur=mergedWeek(currentWeekData()),nxt=mergedWeek(weeks[2]),out=[];
  if(todayIdx!==6&&selected!==cur.groc)out.push({key:"current",label:"This week ("+weekRangeLbl(cur.monday)+") — "+dn(cur.groc)+" adds it",week:cur});
  if(selected!==nxt.groc)out.push({key:"next",label:"Next week ("+weekRangeLbl(nxt.monday)+") — "+dn(nxt.groc)+" adds it",week:nxt});
  return out;
}
function renderDishRequests(){
  var line=document.getElementById("dishReqLine");if(!line)return;
  var curMon=isoDay(mergedWeek(currentWeekData()).monday),nxtMon=isoDay(mergedWeek(weeks[2]).monday);
  var rel=dishRequests.filter(function(r){return r.from!==r.to&&(r.monday===nxtMon||(todayIdx!==6&&r.monday===curMon))});
  line.innerHTML=rel.map(function(r){
    var mon=new Date(r.monday+"T00:00:00Z");
    var dayTxt=(r.day!=null&&r.day>=0&&r.day<6)?(" for "+DAYS[r.day]+" "+fmt(addDays(mon,r.day))):"";
    return '<p class="tile-sub" style="margin:8px 2px 0">Dish request: '+esc(dn(r.from))+' wants '+esc(r.dish)+dayTxt+' ('+weekRangeLbl(mon)+').</p>';
  }).join("");
  var elig=dishReqWeeks();
  var btn=document.getElementById("dishReqBtn");
  if(btn){btn.hidden=!elig.length;btn.setAttribute("aria-expanded",dishReqOpen&&elig.length?"true":"false")}
  if(!elig.length)dishReqOpen=false;
  var box=document.getElementById("dishReqBox");box.hidden=!dishReqOpen;
  if(dishReqOpen&&elig.length){
    box.innerHTML='<div class="resched-box"><p>Want something special? The request goes to the person who adds that week’s menu.</p>'
      +'<input id="dishReqInput" placeholder="e.g. Veg Biryani" aria-label="Dish requested" maxlength="60" autocapitalize="sentences" spellcheck="true" autocomplete="off" enterkeyhint="send" style="width:100%;margin:6px 0">'
      +'<select id="dishReqWeek" aria-label="Which week">'+elig.map(function(e){return '<option value="'+e.key+'">'+esc(e.label)+'</option>'}).join("")+'</select> '
      +'<select id="dishReqDay" aria-label="Which day"></select> '
      +'<button class="btn-small yes" type="button" id="dishReqSend" disabled>Send request</button> '
      +'<button class="btn-small no" type="button" id="dishReqCancel">Cancel</button>'
      +'<p class="tile-sub" id="dishReqEcho" aria-live="polite"></p></div>';
    var weekSel=document.getElementById("dishReqWeek"),daySel=document.getElementById("dishReqDay");
    function chosen(){return elig.filter(function(e){return e.key===weekSel.value})[0]||elig[0]}
    function paintDays(){
      var wk=chosen().week,isCur=chosen().key==="current";
      daySel.innerHTML='<option value="">Any day</option>'+SHORT.map(function(d,i){
        var past=isCur&&i<todayIdx;
        return '<option value="'+i+'"'+(past?" disabled":"")+'>'+d+" "+fmt(addDays(wk.monday,i))+(past?" · passed":"")+'</option>';
      }).join("");
      paintEcho();
    }
    function paintEcho(){
      var dish=document.getElementById("dishReqInput").value.trim(),wk=chosen().week;
      var dayTxt=daySel.value===""?"any day":DAYS[+daySel.value]+" "+fmt(addDays(wk.monday,+daySel.value));
      document.getElementById("dishReqEcho").textContent=dish?("Dish request: "+dish+" for "+dayTxt+" ("+weekRangeLbl(wk.monday)+")."):"";
    }
    weekSel.addEventListener("change",paintDays);
    daySel.addEventListener("change",paintEcho);
    document.getElementById("dishReqCancel").addEventListener("click",function(){dishReqOpen=false;render()});
    var _dri=document.getElementById("dishReqInput"),_drs=document.getElementById("dishReqSend");
    _dri.addEventListener("input",function(){_drs.disabled=!_dri.value.trim();paintEcho()});
    _dri.addEventListener("keydown",function(e){if(e.key==="Enter"&&!_drs.disabled)_drs.click()});
    paintDays();
    document.getElementById("dishReqSend").addEventListener("click",function(){
      var dish=normDish(document.getElementById("dishReqInput").value);
      if(!dish){toast("Type a dish first");return}
      var ch=chosen(),mon=isoDay(ch.week.monday);
      var _day=daySel.value;
      dishRequests.push({id:Date.now()+"",from:selected,to:ch.week.groc,dish:dish,monday:mon,day:_day===""?null:+_day});
      dishReqOpen=false;render();
      saveDishRequests("Dish request sent — "+dish+(_day===""?"":" for "+DAYS[+_day]));
    });
  }
  [["menuEditorHolder",curMon,menuEd],["nextEditorHolder",nxtMon,nextMenuEd]].forEach(function(cfg){
    var holder=document.getElementById(cfg[0]);if(!holder)return;
    var old=holder.querySelector(".dish-req-editor");if(old)old.remove();
    var reqs=dishRequests.filter(function(r){return r.monday===cfg[1]&&r.from!==selected});
    if(!reqs.length)return;
    var div=document.createElement("div");div.className="dish-req-editor resched-box";
    div.innerHTML="<p>Dish requests for this menu:</p>";
    reqs.forEach(function(r){
      var row=document.createElement("p");row.className="tile-sub";
      var mon=new Date(r.monday+"T00:00:00Z");
      row.textContent=dn(r.from)+" wants "+r.dish+((r.day!=null&&r.day>=0&&r.day<6)?(" for "+DAYS[r.day]+" "+fmt(addDays(mon,r.day))):"")+". ";
      var daySel=document.createElement("select");daySel.setAttribute("aria-label","Add on which day");
      ["Mon","Tue","Wed","Thu","Fri","Sat"].forEach(function(d,i){var o=document.createElement("option");o.value=i;o.textContent=d;daySel.appendChild(o)});
      if(r.day!=null&&r.day>=0&&r.day<6)daySel.value=r.day;else for(var di=0;di<5;di++){if(!cfg[2].inputs[di].value.trim()){daySel.value=di;break}}
      row.appendChild(daySel);
      var add=document.createElement("button");add.type="button";add.className="btn-small yes";add.textContent="Add to menu";
      add.addEventListener("click",function(){
        var ed=cfg[2],i=+daySel.value;
        ed.inputs[i].value=r.dish;ed.inputs[i].dataset.dirty="1";
        dishRequests=dishRequests.filter(function(x){return x.id!==r.id});
        render();saveDishRequests("Added "+r.dish+" \u2014 save the menu");
      });
      var dis=document.createElement("button");dis.type="button";dis.className="btn-small no";dis.textContent="Reject";
      dis.addEventListener("click",function(){dishRequests=dishRequests.filter(function(x){return x.id!==r.id});render();saveDishRequests("Request rejected")});
      row.appendChild(add);row.appendChild(dis);div.appendChild(row);
    });
    holder.insertBefore(div,holder.firstChild);
  });
}
function renderMenuCard(){
  renderDishRequests();
  var isSun=todayIdx===6;
  if(!isSun&&(selectedDay<0||selectedDay>5))selectedDay=todayIdx;
  var w=isSun?mergedWeek(weeks[2]):mergedWeek(currentWeekData());
  document.getElementById("menuCardTitle").textContent=isSun?(selectedDay<0?"Sunday \u00b7 rest day":"Next week\u2019s food \u00b7 "+SHORT[selectedDay]+" "+fmt(addDays(w.monday,selectedDay))):(selectedDay===todayIdx?"Today\u2019s food":"Food \u00b7 "+SHORT[selectedDay]+" "+fmt(addDays(w.monday,selectedDay)));
  var btBtn=document.getElementById("backTodayBtn");
  if(btBtn){btBtn.hidden=isSun?selectedDay<0:selectedDay===todayIdx;btBtn.textContent=isSun?"Back to Sunday":"Back to today";btBtn.onclick=function(){selectedDay=isSun?-1:todayIdx;renderMenuCard()}}
  document.getElementById("menuLoading").hidden=liveLoaded;
  document.getElementById("menuContent").hidden=!liveLoaded;
  var st=menuStatus(w);
  var dot=document.getElementById("menuDot");dot.className="live-dot"+(st.cls?" "+st.cls:"");
  document.getElementById("menuStatusText").textContent=st.text;
  if(!liveLoaded)return;
  if(selectedDay!==lastDishDay){lastDishDay=selectedDay;var dr=document.getElementById("dishRow");if(dr&&dr.animate&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)dr.animate([{opacity:.3,transform:"translateY(3px)"},{opacity:1,transform:"none"}],{duration:220,easing:"ease-out"})}
  var chips=document.getElementById("dayChips");var html="";
  DAYS.forEach(function(d,i){html+='<button type="button" role="tab" class="chip'+(!isSun&&i===todayIdx?" today":"")+(selectedDay===i?" selected":"")+'" data-day="'+i+'" aria-label="'+d+" "+fmt(addDays(w.monday,i))+(!isSun&&i===todayIdx?" (today)":"")+'" aria-selected="'+(selectedDay===i?"true":"false")+'"><small>'+SHORT[i]+'</small><strong>'+addDays(w.monday,i).getUTCDate()+'</strong></button>'});
  chips.innerHTML=html;
  chips.querySelectorAll("[data-day]").forEach(function(b){b.addEventListener("click",function(){selectedDay=+b.dataset.day;renderMenuCard()})});
  var dish=(selectedDay>=0&&w.menu&&w.menu[selectedDay])?w.menu[selectedDay]:"";
  if(isSun&&selectedDay<0){document.getElementById("dishName").textContent="Sunday — rest day";var _rng=weekRangeLbl(w.monday);document.getElementById("dishSub").textContent=menuAllBlank(w)?("No dish today. "+(selected===w.groc?"Menu to be added":dn(w.groc)+" adds")+" the menu for "+_rng+". The menu is still missing."):("No dish today. The menu for "+_rng+" is below — tap a day to see it.")}
  else if(dish){document.getElementById("dishName").textContent=dish;document.getElementById("dishSub").textContent=DAYS[selectedDay]+" · "+fmt(addDays(w.monday,selectedDay))+(selectedDay===todayIdx?" · today":"")+(selectedDay===5?" · Saturday is optional — cook will not come, arrange this dish yourself":"")}
  else if(w.menu&&w.menu.some(function(x){return x})){document.getElementById("dishName").textContent="Nothing planned for "+DAYS[selectedDay];var nd=-1;for(var di2=selectedDay+1;di2<6;di2++){if(w.menu[di2]){nd=di2;break}}document.getElementById("dishSub").textContent=nd===-1?"No later day is planned in this menu.":DAYS[nd]+": "+w.menu[nd]}
  else{document.getElementById("dishName").textContent="No dish added yet";document.getElementById("dishSub").textContent=DAYS[selectedDay]+" · "+fmt(addDays(w.monday,selectedDay))+" · "+(selected===w.groc?"Menu to be added for "+weekRangeLbl(w.monday)+".":dn(w.groc)+" adds the menu for "+weekRangeLbl(w.monday)+".")}
  var pic=document.getElementById("dishPic");
  if(dish){pic.hidden=false;pic.className="dish-pic";pic.innerHTML="";var pim=document.createElement("img");resolveDishImg(dishImg(dish),pim);pim.alt="";pim.loading="lazy";pim.addEventListener("load",function(){pim.classList.add("loaded")});pim.addEventListener("error",function(){pim.remove()});pic.appendChild(pim)}
  else{pic.hidden=false;pic.className="dish-pic empty-pic";pic.textContent=selectedDay<0?"Sun":SHORT[selectedDay]}
  renderFullMenu(w);
  var eb=document.getElementById("menuEditBtn");document.getElementById("menuEditBtnLabel").textContent=isSun?(nextMenuOpen?"Cancel":((menuAllBlank(w)?"Add ":"Edit ")+(selected===w.groc?"menu":dn(w.groc)+"\u2019s menu")+" · "+weekRangeLbl(w.monday))):(menuOpen?"Cancel":(menuAllBlank(w)?"Add menu":"Edit menu ("+(selected===w.groc?"this week":dn(w.groc)+"\u2019s week")+")"));eb.setAttribute("aria-expanded",(isSun?nextMenuOpen:menuOpen)?"true":"false");
  menuEd.wrap.hidden=!menuOpen;
  var next=mergedWeek(weeks[2]);
  var showNext=selected&&selected===next.groc;
  var nb=document.getElementById("nextMenuBtn");var _mc=missingCase();nb.hidden=isSun||!showNext||(todayIdx<5&&!nextMenuOpen)||(_mc&&_mc.which==="B"&&!nextMenuOpen);nb.textContent=nextMenuOpen?"Cancel":(menuAllBlank(next)?"Add menu for "+weekRangeLbl(next.monday):"Edit menu for "+weekRangeLbl(next.monday));nb.setAttribute("aria-expanded",nextMenuOpen?"true":"false");
  nextMenuEd.wrap.hidden=!(nextMenuOpen&&(showNext||nextForceOpen));
  renderMissingBanner();
}

function bathDutyDate(wk){return wk.bathDate||addDays(wk.monday,6)}
function weekendLabel(wk){var d=bathDutyDate(wk);return fmtDay(d)+" "+monthShort(d)}

function statusPill(status){
  if(status==="Done")return '<span class="status-pill done">Done</span>';
  if(status==="Passed")return '<span class="status-pill passed">Passed</span>';
  if(status==="Missed")return '<span class="status-pill passed">Missed</span>';
  if(status==="Upcoming")return '<span class="status-pill upcoming">Upcoming</span>';
  return '<span class="status-pill pending">Pending</span>';
}
function setTileAvatar(el,name){if(!el)return;el.textContent=name?name.charAt(0):"";el.style.background=name?("var(--"+name.toLowerCase()+"-dot)"):"transparent";el.style.display=name?"grid":"none"}
function renderBathCard(){
  var cur=mergedWeek(currentWeekData());
  /* Bathroom tile — this weekend's duty (after any pass) drives the pill and
     avatar on the right; the main line is the viewer's own next turn. */
  var myBath=effectiveStatus("bath");
  var bathPerson=cur.bath, bathStatus=cur.bathStatus||"Pending";
  var bathAwayNote=cur.bathNote||"";
  if(selected&&cur.bath===selected)bathStatus=myBath;
  if(bathStatus==="Passed")bathStatus="Pending";
  var sunLbl=weekendLabel(cur);
  document.getElementById("bathPill").innerHTML=statusPill(bathStatus==="Pending"&&bathDutyDate(cur).getTime()>now.date.getTime()?"Upcoming":bathStatus);
  setTileAvatar(document.getElementById("bathAvatar"),bathPerson);
  var bMain=document.getElementById("bathMain"),bSub=document.getElementById("bathSub"),bDet=document.getElementById("bathDetail");
  if(selected&&BATH_CYCLE.indexOf(selected)===-1){
    bMain.textContent=dn(bathPerson)+" · "+sunLbl;
    bSub.textContent=dn(bathPerson)+" cleans the bathroom this Sunday.";
    bDet.textContent="";
  } else if(selected&&bathPerson===selected){
    bMain.textContent=dn(bathPerson)+" · "+sunLbl;
    bSub.textContent="Bathroom cleaning this Sunday.";
    bDet.textContent="";
  } else if(selected){
    var found=null;
    for(var k=1;k<weeks.length;k++){
      var mw=mergedWeek(weeks[k]);if(mw.bath!==selected)continue;
      if(k===1&&myBath==="Passed")continue;
      found=mw;break;
    }
    if(found){
      var d=daysUntil(addDays(found.monday,6));
      var when=d<=0?"this weekend":(d===1?"tomorrow":"in "+d+" days");
      bMain.textContent=dn(bathPerson)+" · "+sunLbl;
      bSub.textContent=dn(bathPerson)+" cleans the bathroom this Sunday.";
      bDet.textContent=""; /* your date lives in Your next duties row */
    } else {
      bMain.textContent=dn(bathPerson)+" · "+sunLbl;
      bSub.textContent=dn(bathPerson)+" cleans the bathroom this Sunday.";
      bDet.textContent="";
    }
  } else {
    bMain.textContent=dn(bathPerson)+" · "+sunLbl;
    bSub.textContent=dn(bathPerson)+" cleans the bathroom this Sunday.";
    bDet.textContent="";
  }
  if(bathStatus==="Done")bSub.textContent=(dn(bathPerson)+" has cleaned")+" the bathroom on "+sunLbl+". Done \u2713";
  else if(bathStatus==="Missed")bSub.textContent=(dn(bathPerson)+" did not clean")+" the bathroom on "+sunLbl+". Missed.";
  if(bathStatus==="Done"&&now.date.getTime()!==bathDutyDate(cur).getTime()){
    for(var bk=2;bk<weeks.length;bk++){var bw=mergedWeek(weeks[bk]);if((bw.bathStatus||"Pending")!=="Pending")continue;
      var bl=weekendLabel(bw);bathPerson=bw.bath;
      bMain.textContent=dn(bw.bath)+" \u00b7 "+bl;
      bSub.textContent=(dn(bw.bath)+" cleans")+" the bathroom on "+bl+".";
      document.getElementById("bathPill").innerHTML=statusPill("Upcoming");
      setTileAvatar(document.getElementById("bathAvatar"),bw.bath);break}
  }
  if(bathAwayNote&&bathStatus!=="Done")bDet.textContent+=" "+bathAwayNote;

  var mdTile=(typeof missedBathDuty==="function")?missedBathDuty():null;
  if(mdTile){
    var mdLbl=fmtDay(mdTile.sun)+" "+monthShort(mdTile.sun);
    document.getElementById("bathPill").innerHTML=statusPill("Pending");
    setTileAvatar(document.getElementById("bathAvatar"),mdTile.person);
    bMain.textContent=dn(mdTile.person)+" · "+mdLbl;
    bSub.textContent=(dn(mdTile.person)+"'s bathroom duty from "+mdLbl+" is still pending.");
    bDet.textContent=("If it stays missed, "+dn(mdTile.person)+" will do it again next Sunday.");
  }
  /* Groceries tile — plain words, small status pill */
  var gStatus=effectiveStatus("groc"), gPerson=cur.groc;
  var grocAwayNote=cur.grocNote||"";
  if(gStatus==="Passed")gStatus="Pending";
  var filled=0;for(var fi=0;fi<5;fi++){if(cur.menu&&cur.menu[fi]&&String(cur.menu[fi]).trim())filled++}
  var menuDone=filled>=4, ordered=gStatus==="Done", gMine=!!selected&&gPerson===selected;
  var orderDate=addDays(cur.monday,-1);
  var orderLbl="Sun "+fmt(orderDate);
  var orderPast=orderDate.getTime()<now.date.getTime();
  var tail;
  if(ordered&&menuDone)tail="ordered, menu done";
  else if(ordered)tail="ordered, menu not added yet";
  else if(menuDone)tail=orderPast?("menu added, order was due "+orderLbl+" — still pending"):("menu added, order by "+orderLbl);
  else tail=orderPast?("order was due "+orderLbl+" — still pending"):(gMine?("please order by "+orderLbl+" and add the menu"):("order by "+orderLbl));
  var nw=mergedWeek(weeks[2]);
  var _nwOrder=addDays(nw.monday,-1);
  var showNext=ordered&&(daysUntil(_nwOrder)<=1||orderDate.getTime()<now.date.getTime());
  if(showNext){
    /* One row, one duty: next order only. Last week's Done lives in History. */
    var nwMine=!!selected&&nw.groc===selected;
    var nwMenuBlank=menuAllBlank(nw);
    document.getElementById("grocMain").textContent=dn(nw.groc)+" · order "+fmtDay(_nwOrder)+" "+monthShort(_nwOrder);
    document.getElementById("grocSub").textContent=((nw.grocStatus||"Pending")!=="Done"&&daysUntil(_nwOrder)>1?((dn(nw.groc)+" orders")+" groceries on "+fmtDay(_nwOrder)+" "+monthShort(_nwOrder)+" and adds the menu for "+weekRangeLbl(nw.monday)+"."):((nw.grocStatus||"Pending")==="Done"?((dn(nw.groc)+" has ordered")+" groceries on "+fmtDay(_nwOrder)+" "+monthShort(_nwOrder)+". Done \u2713 "):(daysUntil(_nwOrder)===0?"Order today. ":"Order tomorrow. "))+(nwMenuBlank?"Menu for "+weekRangeLbl(nw.monday)+" is still missing.":"Menu for "+weekRangeLbl(nw.monday)+" is set."));
    document.getElementById("grocSub2").textContent="";
    document.getElementById("grocPill").innerHTML=statusPill((nw.grocStatus||"Pending")==="Done"?"Done":(daysUntil(_nwOrder)>0?"Upcoming":"Pending"));
    setTileAvatar(document.getElementById("grocAvatar"),nw.groc);
  }else{
    document.getElementById("grocMain").textContent=dn(gPerson)+" · order "+orderLbl;
    document.getElementById("grocSub").textContent=ordered?((dn(gPerson)+" has ordered")+" groceries on "+orderLbl+". Done \u2713 "+(menuDone?"Menu for "+weekRangeLbl(cur.monday)+" is set.":"Menu for "+weekRangeLbl(cur.monday)+" is still missing.")):(tail.charAt(0).toUpperCase()+tail.slice(1)+".");
    document.getElementById("grocSub2").textContent="";
    document.getElementById("grocPill").innerHTML=statusPill(ordered?"Done":(orderDate.getTime()>now.date.getTime()?"Upcoming":"Pending"));
    setTileAvatar(document.getElementById("grocAvatar"),gPerson);
  }
  var gDetStatus;
  var gDetWho=dn(gPerson);
  var gDetTxt;
  if(ordered&&menuDone)gDetTxt=gDetWho+" has"+" ordered the groceries and added the menu for "+weekRangeLbl(cur.monday)+".";
  else if(ordered)gDetTxt=gDetWho+" has"+" ordered the groceries. The menu for "+weekRangeLbl(cur.monday)+" is still missing.";
  else if(menuDone)gDetTxt="The menu for "+weekRangeLbl(cur.monday)+" is added. "+gDetWho+" still needs"+" to order the groceries by "+orderLbl+".";
  else gDetTxt=gDetWho+" needs"+" to order the groceries by "+orderLbl+" and add the menu for "+weekRangeLbl(cur.monday)+".";
  if(showNext){
    gDetTxt=(selected===nw.groc)?"":(nw.grocNote||"");
  }
  document.getElementById("grocDetail").textContent=(ordered!==menuDone&&!showNext)?gDetTxt:(showNext?gDetTxt:"");
  /* Heading: Your turns only when a shown duty is the viewer's. */
  var prefsNow=getPrefs();
  var kdHead=(typeof kitchenDuty==="function")?kitchenDuty():null;
  var kitchenShown=!!(kdHead&&prefsNow.kitchen&&!(!kdHead.done&&Math.round((kdHead.date.getTime()-now.date.getTime())/86400000)>14)&&!(kdHead.done&&Math.round((kdHead.date.getTime()-now.date.getTime())/86400000)<-2));
  var bathShownPerson=mdTile?mdTile.person:bathPerson;
  var mineShown=!!selected&&((prefsNow.bath&&bathShownPerson===selected)||(prefsNow.groc&&gPerson===selected)||(kitchenShown&&kdHead.person===selected));
  var turnsTitle=document.getElementById("turnsTitle");
  if(turnsTitle)turnsTitle.textContent="Upcoming turns";
  var bathCardEl=document.getElementById("bathCard");
  if(bathCardEl)bathCardEl.setAttribute("aria-label","This week in the flat");
  if(bathAwayNote&&cur.bathBase&&cur.bathBase!==bathPerson)bSub.textContent+=" \u00b7 "+dn(cur.bathBase)+" is away";
  if(!showNext&&grocAwayNote&&cur.grocBase&&cur.grocBase!==gPerson)document.getElementById("grocSub2").textContent+=" "+dn(cur.grocBase)+" is away.";
  var gShift=showNext?null:shiftOf(gPerson);
  if(gShift&&gShift.off.length&&gShift.off.indexOf(0)===-1)
    document.getElementById("grocDetail").textContent+=" "+dn(gPerson)+"'s"+" week off is "+weekOffNames(gPerson)+". Groceries order day stays Sunday.";
}


/* Bathroom forgot rule: if last Sunday's duty is still Pending, anyone can
   mark "he forgot" — that person repeats the duty next Sunday and later
   bathroom turns shift by one week (applied by the hourly processor). */
function missedBathDuty(){
  if(!selected||!liveLoaded)return null;
  var prev=mergedWeek(weeks[0]), cur=mergedWeek(currentWeekData());
  if(!prev||!liveByMonday[prev.monday.getTime()])return null;
  if(BATH_CYCLE.indexOf(prev.bath)===-1)return null;
  if((prev.bathStatus||"Pending")!=="Pending")return null;
  var dd=bathDutyDate(prev);if(now.date.getTime()<=dd.getTime())return null;
  return{person:prev.bath,monday:prev.monday,sun:dd,nextSun:addDays(cur.monday,6)};
}
function renderForgotBanner(){
  var holder=document.getElementById("bathForgotHolder");
  if(liveError){holder.innerHTML="";return}
  if(!holder)return;
  holder.innerHTML="";
  var md=missedBathDuty();
  if(!md){forgotConfirm=false;return}
  var key=md.person+"|"+isoDay(md.monday);
  var sunLbl=fmtDay(md.sun)+" "+monthShort(md.sun);
  var nextLbl=fmtDay(md.nextSun)+" "+monthShort(md.nextSun);
  var box=document.createElement("div");box.className="miss-banner";
  var p=document.createElement("p");
  if(forgotSentKey===key){
    p.textContent="\u2713 Marked forgot \u2014 "+md.person+"'s bathroom duty is again on "+nextLbl+". Sheet updates within the hour.";
    box.appendChild(p);
    var btns0=document.createElement("div");btns0.className="miss-btns";
    var undo=document.createElement("button");undo.type="button";undo.className="miss-btn ghost";undo.textContent="Undo";
    undo.addEventListener("click",function(){undo.disabled=true;sendToSheet(selected,"Undo","BathroomForgot",JSON.stringify({person:md.person,monday:isoDay(md.monday)})).then(function(){forgotSentKey=null;render();toast("Undone \u2713")}).catch(function(){undo.disabled=false;toast("Couldn't send \u2014 check connection")})});
    btns0.appendChild(undo);box.appendChild(btns0);holder.appendChild(box);return;
  }
  if(selected===md.person){return}
  p.textContent=md.person+" has not cleaned the bathroom yet \u2014 it was due "+sunLbl+".";
  box.appendChild(p);
  var btns=document.createElement("div");btns.className="miss-btns";
  if(bathPassSentKey===key){
    p.textContent="\u2713 Passed \u2014 bathroom duty goes to the next person. Sheet updates within the hour.";
  } else if(bathPassConfirm){
    var cp=document.createElement("p");cp.className="miss-confirm-text";
    cp.textContent="Pass "+md.person+"'s bathroom duty to the next person? Only do this if "+md.person+" is away.";
    box.appendChild(cp);
    var yes=document.createElement("button");yes.type="button";yes.className="miss-btn primary";yes.textContent=bathPassSending?"Sending\u2026":"Yes, pass to next";
    yes.addEventListener("click",function(){bathPassSending=true;render();sendToSheet(selected,"Passed","Bathroom",JSON.stringify({person:md.person,monday:isoDay(md.monday)})).then(function(){bathPassSending=false;bathPassConfirm=false;bathPassSentKey=key;pendingSet("bathPass",key);render();toast("Duty passed to next person ✓")}).catch(function(){bathPassSending=false;render();toast("Couldn't send \u2014 check connection")})});
    var no=document.createElement("button");no.type="button";no.className="miss-btn ghost";no.textContent="Cancel";
    no.addEventListener("click",function(){bathPassConfirm=false;render()});
    btns.appendChild(yes);btns.appendChild(no);
  } else {
    var rb=document.createElement("button");rb.type="button";rb.className="miss-btn primary";
    var rbKey=remindKey("bathroom:"+md.person+":"+isoDay(md.monday));
    var rbDone=bathRemindSentKey===key||wasReminded(rbKey);
    rb.textContent=rbDone?"Reminded \u2713":"Remind "+md.person;
    rb.disabled=rbDone;if(rbDone)rb.classList.add("reminded");
    rb.setAttribute("aria-label",rbDone?("Reminder already sent to "+md.person+" today"):("Remind "+md.person+" about the bathroom"));
    rb.addEventListener("click",function(){if(wasReminded(rbKey))return;rb.disabled=true;rb.textContent="Sending\u2026";
      sendToSheet(selected,"Remind","Bathroom",JSON.stringify({person:md.person,monday:isoDay(md.monday)}))
      .then(function(){bathRemindSentKey=key;markReminded(rbKey);render();remindPill(md.person,"bathroom")})
      .catch(function(){render();toast("Couldn't send \u2014 check connection")})});
    var pb=document.createElement("button");pb.type="button";pb.className="miss-btn ghost";
    pb.textContent="Pass this turn";
    pb.addEventListener("click",function(){bathPassConfirm=true;render()});
    btns.appendChild(rb);btns.appendChild(pb);
  }
  box.appendChild(btns);
  holder.appendChild(box);
}

/* Ratings — one small plain card. Bathroom: most recent Done duty, with a
   cycle fallback so last Sunday's cleaning is rateable even when that week
   has no Tracker row. Menu: this week's menu. Averages only, never who
   rated. "Last turn" line = that person's average on their previous
   duty/week, so they can see it on their next turn. */
function lastTurnAgg(person,type,beforeTime){
  var best=null;
  for(var i=0;i<ratingsRows.length;i++){var r=ratingsRows[i];if(r.person!==person||r.type!==type||r.monday==null)continue;if(beforeTime!=null&&r.monday>=beforeTime)continue;if(best===null||r.monday>best)best=r.monday}
  return best===null?null:ratingAgg(person,type,best);
}
function bathDutyToRate(){
  /* Only a duty marked Done can be rated. */
  var best=null;
  for(var k=0;k<weeks.length;k++){
    var wk=mergedWeek(weeks[k]);
    if(!liveByMonday[wk.monday.getTime()])continue;
    if((wk.bathStatus||"Pending")==="Done"&&BATH_CYCLE.indexOf(wk.bath)!==-1)best={person:wk.bath,monday:wk.monday};
  }
  if(best)return best;
  return{person:"Yash",monday:new Date(Date.UTC(2026,10,30))};
}
var RATE_LABELS={1:"Poor",2:"Okay",3:"Good",4:"Very good",5:"Excellent"};
var ICON_BATH='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.7 3 4 3.7 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/><path d="M2 12h20"/><path d="M10 5 8 7"/><path d="M7 19v2"/><path d="M17 19v2"/></svg>';
var ICON_GROC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>';
var ICON_KITCHEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v3M8 5.5 9.5 8M16 5.5 14.5 8"/><path d="M5 11h14l-1.2 8.2A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-2-1.8Z"/><path d="M3 11h18"/></svg>';
var ICON_STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 2.7 5.5 6 .9-4.3 4.2 1 6-5.4-2.8-5.4 2.8 1-6L3.3 9.4l6-.9Z"/></svg>';
var ICON_CLOCK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>';
var ICON_HOME='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 22v-8h6v8"/></svg>';
var ICON_MENU='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></svg>';
function rateRow(cfg){
  var row=document.createElement("div");row.className="rate-row";
  /* Head: icon + full-sentence question + avatar */
  var head=document.createElement("div");head.className="rate-head";
  var ic=document.createElement("span");ic.className="rate-ic";ic.setAttribute("aria-hidden","true");ic.innerHTML=cfg.icon;head.appendChild(ic);
  var qw=document.createElement("div");qw.className="rate-q-wrap";
  var q=document.createElement("p");q.className="rate-question";q.textContent=cfg.question;qw.appendChild(q);head.appendChild(qw);
  var av=document.createElement("i");av.className="rate-avatar";av.textContent=cfg.person.charAt(0);av.style.background="var(--"+cfg.person.toLowerCase()+"-dot)";head.appendChild(av);
  row.appendChild(head);
  var key=cfg.kind+cfg.monday.getTime();
  var agg=ratingAgg(cfg.person,cfg.type,cfg.monday.getTime());
  if(selected===cfg.person){
    var box=document.createElement("div");box.className="rate-self-box";
    var self=document.createElement("p");self.className="rate-self";
    if(agg){self.innerHTML="Average rating: <strong>"+agg.avg.toFixed(1)+" out of 5</strong> "}
    else{self.innerHTML="Average rating: <strong>No ratings yet</strong>"}
    box.appendChild(self);row.appendChild(box);
  } else {
    var mine=getMyRate(cfg.kind,cfg.monday);
    var btns=document.createElement("div");btns.className="num-btns";btns.setAttribute("role","group");btns.setAttribute("aria-label","Rate "+cfg.person+" out of 5");
    var selLabel=document.createElement("p");selLabel.className="rate-selected-label";selLabel.setAttribute("aria-live","polite");
    if(mine)selLabel.textContent=RATE_LABELS[mine];
    for(var n=1;n<=5;n++){
      (function(num){
        var b=document.createElement("button");b.type="button";b.className="num-btn"+(mine===num?" on":"");b.textContent=num;b.setAttribute("aria-label",num+" — "+RATE_LABELS[num]);b.setAttribute("aria-pressed",mine===num?"true":"false");
        b.addEventListener("mouseenter",function(){btns.querySelectorAll(".num-btn").forEach(function(x){x.classList.toggle("fill",+x.textContent<=num)})});
        b.addEventListener("mouseleave",function(){btns.querySelectorAll(".num-btn").forEach(function(x){x.classList.remove("fill")})});
        b.addEventListener("click",function(){
          if(rateSending[key])return;
          if(b.dataset.armed!=="1"){
            btns.querySelectorAll(".num-btn").forEach(function(x){x.dataset.armed="";x.classList.toggle("on",+x.textContent===num);x.classList.toggle("fill",+x.textContent<num)});
            b.dataset.armed="1";
            selLabel.textContent=num+" — "+RATE_LABELS[num]+". Tap "+num+" again to send this rating.";
            return;
          }
          rateSending[key]=true;
          btns.querySelectorAll(".num-btn").forEach(function(x){var on=+x.textContent===num;x.classList.toggle("on",on);x.classList.toggle("fill",+x.textContent<num);x.setAttribute("aria-pressed",on?"true":"false")});
          selLabel.textContent=RATE_LABELS[num];
          sendToSheet(selected,"Rate",cfg.task,JSON.stringify({person:cfg.person,stars:num,monday:isoDay(cfg.monday)})).then(function(){rateSending[key]=false;setMyRate(cfg.kind,cfg.monday,num);rateThanks[cfg.kind]=cfg.person;render()}).catch(function(){rateSending[key]=false;render();toast("Couldn't send — check connection")});
        });
        btns.appendChild(b);
      })(n);
    }
    row.appendChild(btns);
    row.appendChild(selLabel);
    var rw=document.createElement("p");rw.className="rate-reward";
    rw.innerHTML=BATH_CYCLE.indexOf(cfg.person)===-1
      ?"A rating of 4 or 5 earns "+esc(dn(cfg.person))+" a <b>reward point</b> as a thank-you."
      :"A rating of 4 or 5 earns "+esc(dn(cfg.person))+" a <b>reward point</b>. At 3 points, their next bathroom turn moves ahead by one week.";
    row.appendChild(rw);
    if(mine){var note=document.createElement("p");note.className="rate-note";note.textContent="Tap a number to change the rating";row.appendChild(note)}
    if(mine){var avg=document.createElement("p");avg.className="avg-line";
      avg.innerHTML=agg?("Average rating: <strong>"+agg.avg.toFixed(1)+" out of 5</strong>"):"No ratings yet";
      row.appendChild(avg);}
  }
  return row;
}

function renderRatings(){
  var card=document.getElementById("ratingsCard"),holder=document.getElementById("rateBlocks");
  holder.innerHTML="";
  var rows=[];
  if(selected&&liveLoaded){
    /* Bathroom: every Done duty not yet rated stays until rated (oldest first). */
    weeks.forEach(function(wk0){
      var wk=mergedWeek(wk0);
      if(!liveByMonday[wk.monday.getTime()])return;
      if((wk.bathStatus||"Pending")!=="Done"||BATH_CYCLE.indexOf(wk.bath)===-1)return;
      if(selected!==wk.bath&&!hasRated("bath",wk.bath,"bathroom",wk.monday))
        rows.push({kind:"bath",type:"bathroom",person:wk.bath,monday:wk.monday,task:"Bathroom",icon:ICON_BATH,
          question:"How was "+wk.bath+"'s bathroom cleaning on "+fmtDay(bathDutyDate(wk))+" "+monthShort(bathDutyDate(wk))+"?"});
    });
    if(!rows.length){var bd=bathDutyToRate();
      if(bd&&selected!==bd.person&&!hasRated("bath",bd.person,"bathroom",bd.monday))
        rows.push({kind:"bath",type:"bathroom",person:bd.person,monday:bd.monday,task:"Bathroom",icon:ICON_BATH,
          question:"How was "+bd.person+"'s bathroom cleaning on "+fmtDay(addDays(bd.monday,6))+" "+monthShort(addDays(bd.monday,6))+"?"});}
    var cur=mergedWeek(currentWeekData());
    if(PEOPLE.indexOf(cur.groc)!==-1&&!menuAllBlank(cur)&&selected!==cur.groc&&!hasRated("menu",cur.groc,"menu",cur.monday))
      rows.push({kind:"menu",type:"menu",person:cur.groc,monday:cur.monday,task:"Menu",icon:ICON_MENU,
        question:"How was "+cur.groc+"'s menu for "+weekRangeLbl(cur.monday)+"?"});
    var kd=(typeof kitchenDuty==="function")?kitchenDuty():null;
    if(kd&&kd.done){
      var kMon=mondayOf(kd.date,(kd.date.getUTCDay()));
      if(selected!==kd.person&&!hasRated("kitchen",kd.person,"kitchen",kMon))
        rows.push({kind:"kitchen",type:"kitchen",person:kd.person,monday:kMon,task:"Kitchen",icon:ICON_MENU,
          question:"How was "+kd.person+"'s kitchen organising on "+fmtDay(kd.date)+" "+monthShort(kd.date)+"?"});
    }
  }
  rows.sort(function(a,b){return a.monday.getTime()-b.monday.getTime()});
  /* Own average rows don't count against the pending cap. */
  var show=rows.filter(function(r){return r.person!==selected}).slice(0,3);
  var any=false;
  ["bath","menu","kitchen"].forEach(function(kind){
    if(rateThanks[kind]){any=true;var th=document.createElement("p");th.className="avg-line";th.style.padding="6px 2px";
      th.textContent="Rating saved — it will be shared with "+rateThanks[kind]+".";holder.appendChild(th)}
  });
  show.forEach(function(cfg){
    if(rateThanks[cfg.kind])return;
    any=true;holder.appendChild(rateRow(cfg));
  });
  if(!any){holder.innerHTML='<p class="tile-sub" style="padding:4px 0 8px">Nothing to rate right now. When a duty is done, it will appear here for rating.</p>'}card.hidden=false;var _ri=document.getElementById("ratingsIntro");if(_ri)_ri.hidden=!any;
}

function bathActionTarget(){
  var prev=mergedWeek(weeks[0]);
  if(prev&&liveByMonday[prev.monday.getTime()]&&(prev.bathStatus||"Pending")==="Pending"&&BATH_CYCLE.indexOf(prev.bath)!==-1)
    return{person:prev.bath,monday:prev.monday,date:bathDutyDate(prev)};
  var cur=mergedWeek(currentWeekData());
  if(cur&&(cur.bathStatus||"Pending")==="Pending"&&BATH_CYCLE.indexOf(cur.bath)!==-1)
    return{person:cur.bath,monday:cur.monday,date:bathDutyDate(cur)};
  return null;
}
function renderActions(){
  var wrap=document.getElementById("actionRows");var html="";var any=false;
  if(liveError){wrap.innerHTML='<div class="action-row"><span class="a-label">Actions are paused until live status loads.<small>Use Retry at the top of the page.</small></span></div>';document.getElementById("calmLine").hidden=true;return}
  if(swapRequest&&swapRequest.task!=="Kitchen"&&selected===swapRequest.to){
    any=true;
    html+='<div class="action-row"><p class="a-confirm">'+esc(dn(swapRequest.from))+' asked to swap their '+esc(swapRequest.task.toLowerCase())+' duty ('+esc(swapRequest.dateLabel||"")+') in return.</p><button class="btn-small yes" data-swap-accept="1">Accept swap</button><button class="btn-small no" data-swap-decline="1">Decline</button></div>';
  }
  ["groc","bath","grocNext"].forEach(function(prefix){
    var info=taskInfo(prefix);if(!selected||info.assignee!==selected)return;
    if(info.dueDate&&info.dueDate.getTime()>now.date.getTime()+2*DAYMS&&!taskState[prefix].sent)return;
    var st=taskState[prefix],status=effectiveStatus(prefix);
    var isNext=prefix==="grocNext";
    var displayName=info.displayName||info.taskName;
    var when=prefix==="groc"?"this week":(isNext?"next week":"this weekend");
    var dueLbl=fmtDay(info.dueDate)+" "+monthShort(info.dueDate);
    var labelHTML=displayName+'<small>Turn · '+dueLbl+(daysUntil(info.dueDate)>(prefix==="bath"?1:0)?" · Done opens on the day. Bathroom can be marked done a day early; groceries Done opens on order day":"")+'</small>';
    var labelSending=isNext?"Groceries · order by "+esc(info.orderLabel):displayName;
    if(st.sending){any=true;html+='<div class="action-row"><span class="a-label">'+labelSending+'<small>Sending…</small></span></div>'}
    else if(st.sent){any=true;html+='<div class="action-row"><span class="a-sent">✓ '+(st.sent==="Done"?"Done — sent":"Passed — sent")+'</span><button class="btn-small undo" data-undo="'+prefix+'">Undo</button></div>'}
    else if(status!=="Pending"){
      if(isNext){any=true;html+='<div class="action-row"><span class="a-sent">✓ '+(status==="Done"?"Groceries done · order by "+esc(info.orderLabel):"Passed · order by "+esc(info.orderLabel))+'</span><button class="btn-small undo" data-undo="'+prefix+'">Undo</button></div>'}
      /* other tasks already recorded on sheet — nothing pending */
    }
    else if(st.confirm){any=true;var cyc2=prefix==="bath"?BATH_CYCLE:GROC_CYCLE;var nxt2=awayNext(cyc2,selected,info.dueDate);var confirmText="Away on "+dueLbl+"? The "+displayName.toLowerCase()+" duty passes to "+esc(dn(nxt2))+". This passes only this turn. To keep the makeup turn after returning, mark away dates on the Swap page instead.";html+='<div class="action-row"><p class="a-confirm">'+confirmText+'</p><button class="btn-small yes" data-yes="'+prefix+'">Yes, pass it to '+esc(dn(nxt2))+'</button><button class="btn-small no" data-cancel="'+prefix+'">Cancel</button></div>'}
    else{any=true;var canDone=prefix==="bath"?daysUntil(info.dueDate)<=1:daysUntil(info.dueDate)<=0;html+='<div class="action-row"><span class="a-label">'+labelHTML+'</span>'+(canDone?'<button class="btn-small done" data-done="'+prefix+'" aria-label="Mark '+displayName.toLowerCase()+' duty done on '+dueLbl+'">Mark done</button>':"")+' <button class="btn-small away" data-pass="'+prefix+'" aria-label="Pass the '+displayName.toLowerCase()+' duty on '+dueLbl+' to the next person">Pass this turn</button>'+(prefix==="bath"?'<button class="btn-small away" data-resched="1">Change date</button>':"")+'</div>';
      if(swapOpen===prefix){var cyc=prefix==="bath"?BATH_CYCLE:GROC_CYCLE;var nxtP=swapTarget(cyc,selected,taskInfo(prefix).dueDate);html+='<div class="action-row"><div class="resched-box"><p>Ask '+esc(dn(nxtP))+' to take the '+displayName.toLowerCase()+' duty on '+dueLbl+'. Their own next turn stays theirs. They can accept or decline on their home page. Nothing changes until they accept.</p><button class="btn-small yes" data-swap-send="'+prefix+'">Send swap request to '+esc(dn(nxtP))+'</button><button class="btn-small no" data-swap-cancel="1">Cancel</button></div></div>'}
      if(prefix==="bath"&&reschedOpen&&reschedTarget&&reschedTarget.monday.getTime()===mergedWeek(currentWeekData()).monday.getTime()){var curW=mergedWeek(currentWeekData());var curD=bathDutyDate(curW);html+='<div class="action-row"><div class="resched-box"><p>Need a different day? Pick the new bathroom date (up to 3 days before or after Sunday). The next person\u2019s Sunday stays the same. Groceries order day is fixed to Sunday — use Pass this turn or Request swap for that.</p><input type="date" id="reschedDate" value="'+isoDay(curD)+'" min="'+isoDay(addDays(curW.monday,3))+'" max="'+isoDay(addDays(curW.monday,9))+'" aria-label="Bathroom duty date"/><button class="btn-small yes" data-resched-save="1">'+(reschedSending?"Sending\u2026":"Save date")+'</button><button class="btn-small no" data-resched-cancel="1">Cancel</button></div></div>'}}
  });
  /* Duty person's own pending duty (incl. last Sunday still pending):
     only they see Mark duty done / I'm away / Extend date. Extending
     moves only their date; the next person's Sunday stays the same. */
  var bt=bathActionTarget();
  var curMon=mergedWeek(currentWeekData()).monday.getTime();
  if(selected&&bt&&bt.person===selected&&bt.monday.getTime()!==curMon){
    any=true;
    var bkey=bt.person+"|"+isoDay(bt.monday);
    var blbl=fmtDay(bt.date)+" "+monthShort(bt.date);
    if(behalfSentKey===bkey){
      html+='<div class="action-row"><span class="a-sent">\u2713 Bathroom duty done \u2014 sent</span><button class="btn-small undo" data-ownbath-undo="1">Undo</button></div>';
    } else if(behalfConfirm){
      html+='<div class="action-row"><p class="a-confirm">Away? The bathroom duty ('+blbl+') passes to the next person.</p><button class="btn-small yes" data-ownbath-pass-yes="1">'+(behalfSending?"Sending\u2026":"Yes, pass it")+'</button><button class="btn-small no" data-ownbath-cancel="1">Cancel</button></div>';
    } else {
      html+='<div class="action-row"><span class="a-label">Bathroom<small>Duty \u00b7 '+blbl+'</small></span><button class="btn-small done" data-ownbath-done="1" aria-label="Mark bathroom duty done on '+blbl+'">Mark done</button><button class="btn-small away" data-ownbath-pass="1" aria-label="Pass the bathroom duty on '+blbl+' to the next person">Pass this turn</button><button class="btn-small away" data-ownbath-resched="1">Change date</button></div>';
      if(reschedOpen&&reschedTarget&&reschedTarget.monday.getTime()===bt.monday.getTime()){
        html+='<div class="action-row"><div class="resched-box"><p>Extend the bathroom duty \u2014 pick the new date, like Monday (up to 3 days after Sunday). The next person\'s Sunday stays the same.</p><input type="date" id="reschedDate" value="'+isoDay(bt.date)+'" min="'+isoDay(addDays(bt.monday,3))+'" max="'+isoDay(addDays(bt.monday,9))+'" aria-label="Bathroom duty date"/><button class="btn-small yes" data-resched-save="1">'+(reschedSending?"Sending\u2026":"Save date")+'</button><button class="btn-small no" data-resched-cancel="1">Cancel</button></div></div>';
      }
    }
  }
  wrap.innerHTML=html;
  var warningShown=!!document.querySelector("#bathForgotHolder .miss-banner, #menuMissingTop .miss-banner")||liveError;
  var ratingsShown=!document.getElementById("ratingsCard").hidden;
  var remindShown=!!document.querySelector(".tile-quick button.primary");
  var noteShown=!document.getElementById("personalNote").hidden;
  document.getElementById("calmLine").hidden=any||warningShown||ratingsShown||remindShown||noteShown;
  wrap.querySelectorAll("[data-swapreq]").forEach(function(b){b.addEventListener("click",function(){swapOpen=swapOpen===b.dataset.swapreq?false:b.dataset.swapreq;render()})});
  wrap.querySelectorAll("[data-swap-cancel]").forEach(function(b){b.addEventListener("click",function(){swapOpen=false;render()})});
  wrap.querySelectorAll("[data-swap-send]").forEach(function(b){b.addEventListener("click",function(){var prefix=b.dataset.swapSend;var info=taskInfo(prefix);var cyc=prefix==="bath"?BATH_CYCLE:GROC_CYCLE;var nxtP=swapTarget(cyc,selected,info.dueDate);var mon=prefix==="grocNext"?isoDay(mergedWeek(weeks[2]).monday):isoDay(mergedWeek(currentWeekData()).monday);requestSwap(info.taskName==="GroceriesNext"?"Groceries":info.taskName,selected,nxtP,isoDay(info.dueDate),fmtDay(info.dueDate)+" "+monthShort(info.dueDate),mon)})});
  wrap.querySelectorAll("[data-swap-accept]").forEach(function(b){b.addEventListener("click",function(){acceptSwap()})});
  wrap.querySelectorAll("[data-swap-decline]").forEach(function(b){b.addEventListener("click",function(){declineSwap()})});
  wrap.querySelectorAll("[data-done]").forEach(function(b){b.addEventListener("click",function(){doSend(b.dataset.done,"Done")})});
  wrap.querySelectorAll("[data-pass]").forEach(function(b){b.addEventListener("click",function(){taskState[b.dataset.pass].confirm=true;render()})});
  wrap.querySelectorAll("[data-cancel]").forEach(function(b){b.addEventListener("click",function(){taskState[b.dataset.cancel].confirm=false;render()})});
  wrap.querySelectorAll("[data-yes]").forEach(function(b){b.addEventListener("click",function(){doSend(b.dataset.yes,"Passed")})});
  wrap.querySelectorAll("[data-undo]").forEach(function(b){b.addEventListener("click",function(){doUndo(b.dataset.undo)})});
  wrap.querySelectorAll("[data-resched]").forEach(function(b){b.addEventListener("click",function(){var cw=mergedWeek(currentWeekData());reschedTarget={person:selected,monday:cw.monday};reschedOpen=!reschedOpen;render()})});
  wrap.querySelectorAll("[data-ownbath-done]").forEach(function(b){b.addEventListener("click",function(){var t=bathActionTarget();if(!t)return;
    if(now.date.getTime()>t.date.getTime()&&!b.dataset.lateOk){lateConfirm(function(){b.dataset.lateOk="1";b.click()});return}behalfSending=true;render();sendToSheet(selected,"Done","Bathroom",JSON.stringify({person:t.person,monday:isoDay(t.monday)})).then(function(){behalfSending=false;behalfSentKey=t.person+"|"+isoDay(t.monday);pendingSet("behalfBath",behalfSentKey);render();toast("\u2713 Bathroom duty done")}).catch(function(){behalfSending=false;render();toast("Couldn't send \u2014 check connection")})})});
  wrap.querySelectorAll("[data-ownbath-pass]").forEach(function(b){b.addEventListener("click",function(){behalfConfirm=true;render()})});
  wrap.querySelectorAll("[data-ownbath-cancel]").forEach(function(b){b.addEventListener("click",function(){behalfConfirm=false;render()})});
  wrap.querySelectorAll("[data-ownbath-pass-yes]").forEach(function(b){b.addEventListener("click",function(){var t=bathActionTarget();if(!t)return;behalfSending=true;render();sendToSheet(selected,"Passed","Bathroom",JSON.stringify({person:t.person,monday:isoDay(t.monday)})).then(function(){behalfSending=false;behalfConfirm=false;behalfSentKey=t.person+"|"+isoDay(t.monday);pendingSet("behalfBath",behalfSentKey);render();toast("Passed to next person \u2713")}).catch(function(){behalfSending=false;render();toast("Couldn't send \u2014 check connection")})})});
  wrap.querySelectorAll("[data-ownbath-resched]").forEach(function(b){b.addEventListener("click",function(){var t=bathActionTarget();if(t)reschedTarget={person:t.person,monday:t.monday};reschedOpen=!reschedOpen;render()})});
  wrap.querySelectorAll("[data-ownbath-undo]").forEach(function(b){b.addEventListener("click",function(){var t=bathActionTarget();if(!t)return;b.disabled=true;sendToSheet(selected,"Undo","Bathroom",JSON.stringify({person:t.person,monday:isoDay(t.monday)})).then(function(){behalfSentKey=null;pendingClear("behalfBath");render();toast("Undone ✓")}).catch(function(){b.disabled=false;toast("Couldn't send")})})});
  wrap.querySelectorAll("[data-resched-cancel]").forEach(function(b){b.addEventListener("click",function(){reschedOpen=false;render()})});
  wrap.querySelectorAll("[data-resched-save]").forEach(function(b){b.addEventListener("click",function(){if(reschedSending)return;var inp=b.closest(".resched-box")?b.closest(".resched-box").querySelector("input[type=date]"):document.getElementById("reschedDate");if(!inp||!inp.value){toast("Pick a date first");return}var curW=mergedWeek(currentWeekData());var rt=reschedTarget||{person:selected,monday:curW.monday};reschedSending=true;b.disabled=true;b.textContent="Sending\u2026";reschedOpen=false;var k0=rt.monday.getTime();if(!liveByMonday[k0])liveByMonday[k0]={};pendingSet("bathDate:"+k0,inp.value);liveByMonday[k0].bathDate=parseGvizDate(inp.value);render();toast("Bathroom duty moved \u2713");sendToSheet(selected,"Reschedule","Bathroom",JSON.stringify({person:rt.person,monday:isoDay(rt.monday),date:inp.value})).then(function(){reschedSending=false;reschedOpen=false;var k=rt.monday.getTime();if(!liveByMonday[k])liveByMonday[k]={};pendingSet("bathDate:"+k,inp.value);liveByMonday[k].bathDate=parseGvizDate(inp.value);render();toast("Bathroom duty moved to "+inp.value+" \u2713")}).catch(function(){reschedSending=false;render();toast("Couldn't send \u2014 check connection")})})});
}


/* Festival themes — apply 7 days before each festival, remove after festival day.
   Preview any theme with ?festival=christmas (diwali, holi, newyear, eid,
   rakhi, dussehra, janmashtami, sankranti, republic). */
var FESTIVALS=[
 {id:"newyear",name:"New Year",greet:"Happy New Year",icon:"\u2726",glyphs:["\u2726","\u2605","\u00b7"],colors:["#F59E0B","#7C3AED","#EC4899"],dates:["2027-01-01","2028-01-01","2029-01-01"]},
 {id:"sankranti",name:"Makar Sankranti",greet:"Happy Makar Sankranti",icon:"\u2600",glyphs:["\u25c6","\u00b7","\u2726"],colors:["#EA580C","#EAB308","#DB2777"],dates:["2027-01-14","2028-01-15","2029-01-14"]},
 {id:"republic",name:"Republic Day",greet:"Happy Republic Day",icon:"\u2605",glyphs:["\u2605","\u00b7"],colors:["#F97316","#15803D","#2563EB"],dates:["2027-01-26","2028-01-26","2029-01-26"]},
 {id:"eid",name:"Eid",greet:"Eid Mubarak",icon:"\u263e",glyphs:["\u263e","\u2605","\u00b7"],colors:["#047857","#D4AF37"],dates:["2027-03-10","2028-02-27","2027-05-17"]},
 {id:"holi",name:"Holi",greet:"Happy Holi",icon:"\u25cf",glyphs:["\u25cf","\u25cf","\u25cf"],colors:["#DB2777","#7C3AED","#F59E0B","#16A34A","#2563EB"],dates:["2027-03-22","2028-03-11","2029-03-01"]},
 {id:"rakhi",name:"Raksha Bandhan",greet:"Happy Raksha Bandhan",icon:"\u2766",glyphs:["\u2766","\u00b7","\u2726"],colors:["#DB2777","#C2410C","#F59E0B"],dates:["2027-08-17","2028-08-05"]},
 {id:"janmashtami",name:"Janmashtami",greet:"Happy Janmashtami",icon:"\u2605",glyphs:["\u2605","\u00b7","\u2726"],colors:["#1D4ED8","#F59E0B"],dates:["2027-08-25","2028-08-13"]},
 {id:"dussehra",name:"Dussehra",greet:"Happy Dussehra",icon:"\u2726",glyphs:["\u2726","\u00b7"],colors:["#B91C1C","#F59E0B"],dates:["2027-10-09","2028-09-27"]},
 {id:"diwali",name:"Diwali",greet:"Happy Diwali",icon:"\u2726",glyphs:["\u2726","\u00b7","\u2605"],colors:["#F59E0B","#D97706","#DC2626","#FACC15"],dates:["2027-10-29","2028-10-17","2029-11-05"]},
 {id:"christmas",name:"Christmas",greet:"Merry Christmas",icon:"\u2744",glyphs:["\u2744","\u00b7","\u2605"],colors:["#DC2626","#15803D","#FFFFFF","#F59E0B"],dates:["2026-12-25","2027-12-25","2028-12-25"]}
];
function applyFestival(){
  if(!getPrefs().festival){
    document.documentElement.removeAttribute("data-festival");
    var fl=document.getElementById("festLayer"),fb=document.getElementById("festBanner");
    if(fl){fl.innerHTML="";fl.dataset.done=""}if(fb)fb.hidden=true;
    ["festLights","santaFly","xmasCorner"].forEach(function(id){var el=document.getElementById(id);if(el)el.hidden=true});
    return;
  }
  ["festLights","santaFly","xmasCorner"].forEach(function(id){var el=document.getElementById(id);if(el)el.hidden=false});
  var today=now.date.getTime(),best=null;
  var preview=null;try{preview=new URLSearchParams(location.search).get("festival")}catch(e){}
  var manualId=tryTheme||preview;
  if(!manualId&&adminTheme&&adminTheme.id){
    var af=adminTheme.from?parseGvizDate(adminTheme.from).getTime():0;
    var at=adminTheme.to?parseGvizDate(adminTheme.to).getTime():Infinity;
    if(today>=af&&today<=at)manualId=adminTheme.id;
  }
  FESTIVALS.forEach(function(f){
    if(manualId&&f.id===manualId){best={f:f,date:today};return}
    f.dates.forEach(function(ds){
      var d=parseGvizDate(ds).getTime();
      if(today>=d-7*DAYMS&&today<d+DAYMS){
        /* A festival that is today or just passed wins over the next one. */
        var score=(d<=today&&today<d+DAYMS)?-1:Math.abs(d-today);
        if(!best||score<best.score)best={f:f,date:d,score:score};
      }
    });
  });
  var layer=document.getElementById("festLayer"),banner=document.getElementById("festBanner");
  if(!best){document.documentElement.removeAttribute("data-festival");if(layer)layer.innerHTML="";if(banner)banner.hidden=true;return}
  var f=best.f;
  document.documentElement.dataset.festival=f.id;
  if(banner){
    banner.hidden=false;
    var d=new Date(best.date);
    var _fd=Math.round((best.date-today)/DAYMS);var _fw=_fd===0?"today":(_fd===1?"tomorrow":(_fd>1?"in "+_fd+" days":""));
    banner.innerHTML='<span class="fb-ic">'+f.icon+'</span><b>'+f.greet+'</b><span>'+fmtDay(d)+' '+monthShort(d)+(_fw?' · '+_fw:'')+'</span>';
  }
  if(layer&&layer.dataset.done!==f.id){
    layer.dataset.done=f.id;var html="";
    for(var i=0;i<14;i++){
      var g=f.glyphs[i%f.glyphs.length],c=f.colors[i%f.colors.length];
      var left=(i*37)%100,size=8+(i%4)*3,dur=13+(i%6)*2.4,delay=-(i*2.1);
      html+='<span style="left:'+left+'%;color:'+c+';font-size:'+size+'px;animation-duration:'+dur+'s;animation-delay:'+delay+'s">'+g+'</span>';
    }
    layer.innerHTML=html;
  }
}


/* Sticky smart bar: viewer's next turn + reward progress, always at thumb */
var smartConfirm=false;
function renderSmartBar(){
  var bar=document.getElementById("smartBar");if(!bar)return;
  if(!selected||showFirst||selected==="Admin"){bar.hidden=true;return}
  var best=null;
  for(var k=1;k<weeks.length;k++){var mw=mergedWeek(weeks[k]);
    if(mw.bath===selected&&(mw.bathStatus||"Pending")==="Pending"){var bd=bathDutyDate(mw);if(!best||bd<best.date)best={kind:"bath",label:"Bathroom turn",date:bd,prefix:"bath",cur:(k===1)}}
    if(mw.groc===selected&&(mw.grocStatus||"Pending")==="Pending"){var gd=addDays(mw.monday,-1);if(!best||gd<best.date)best={kind:"groc",label:"Groceries order",date:gd,prefix:(k===1?"groc":"grocNext"),cur:(k<=2)}}
  }
  var prog=(typeof rewardProgress==="function")?rewardProgress(selected):0;
  var title,sub;
  if(best){var d=daysUntil(best.date);var when=d<0?"overdue":(d===0?"today":(d===1?"tomorrow":"in "+d+" days"));
    title=best.label+" \u00b7 "+when;
    sub=fmtDay(best.date)+" "+monthShort(best.date)+" \u00b7 Reward points "+prog+"/3";
  }else{title="No upcoming turn";sub="Reward points "+prog+"/3 \u00b7 3 points move the bathroom turn ahead"}
  var dueSoon=best&&daysUntil(best.date)<=1&&best.cur;
  bar.hidden=false;
  bar.innerHTML='<div class="sb-main"><div class="sb-title">'+title+'</div><div class="sb-sub">'+sub+'</div></div>'
    +'<button type="button" class="sb-btn" id="smartBtn">'+(dueSoon?(smartConfirm?"Tap again to confirm":"Mark done"):"View turns")+'</button>';
  document.getElementById("smartBtn").addEventListener("click",function(){
    if(dueSoon){if(!smartConfirm){smartConfirm=true;renderSmartBar();setTimeout(function(){smartConfirm=false;renderSmartBar()},3500);return}
      smartConfirm=false;doSend(best.prefix,"Done");return}
    var el=document.getElementById("bathCard");if(el)el.scrollIntoView({behavior:"smooth",block:"start"});
  });
}

function render(){
  var isWidget=document.documentElement.dataset.hatchView==="widget";
  document.getElementById("firstView").hidden=!showFirst||isWidget;document.body.classList.toggle("first-open",showFirst);
  document.getElementById("appView").hidden=showFirst||isWidget;
  document.body.classList.toggle("rota-loading",!liveLoaded&&!showFirst);var _lln=document.getElementById("liveLoadingNote");if(_lln)_lln.hidden=liveLoaded||showFirst;
  if(showFirst){applyThemePref();return;}
  var w=mergedWeek(currentWeekData());
  /* Greeting */
  var word=now.hour<5?"Hello":(now.hour<12?"Good morning":(now.hour<17?"Good afternoon":"Good evening"));
  document.getElementById("greetTitle").textContent=selected?word+", "+selected:word;
  document.getElementById("greetDate").textContent=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",weekday:"long",day:"numeric",month:"long"}).format(now.date);
  document.getElementById("chipName").textContent=selected||"Hi";
  var av=document.getElementById("chipAvatar");av.textContent=selected?selected.charAt(0):"?";av.style.background=selected?getComputedStyle(document.documentElement).getPropertyValue("--"+selected.toLowerCase()+"-dot"):"var(--teal)";
  applyFestival();var ff=document.getElementById("flatFooter");if(ff)ff.textContent=(flatLabel?flatLabel+" · ":"")+"Flat Rota — bathroom, groceries, menu and kitchen turns";
  var ab=document.getElementById("annStack");
  var annText="";
  if(ab){var annItems=[];
    var bell='<span class="ann-bell" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg></span>';
    if(announcement)annItems.push({poster:"",label:"Flat update",text:announcement,date:""});
    var annMap={};Object.keys(userAnnouncements).forEach(function(p){annMap[p]=userAnnouncements[p]});
    if(userAnnouncement){var ua=userAnnouncement.split("|");if(ua.length>=3&&ua[0]&&!annMap[ua[0]]&&!(ua[0] in annLocal))annMap[ua[0]]={date:ua[1],text:ua.slice(2).join("|")}}
    PEOPLE.forEach(function(p){if(!isLeft(p)&&annMap[p]&&annMap[p].text)annItems.push({poster:p,label:dn(p),text:annMap[p].text,date:annMap[p].date})});
    var hiddenAnn=annHiddenKeys(selected);
    function annExpired(x){
      var m=/to\s+(\d{1,2})(?:st|nd|rd|th)?\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i.exec(x.text||"");
      if(m){var mi=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"].indexOf(m[2].toLowerCase());
        var end=new Date(Date.UTC(now.date.getUTCFullYear(),mi,+m[1]));
        if(end.getTime()<now.date.getTime()-7*DAYMS)end=new Date(Date.UTC(now.date.getUTCFullYear()+1,mi,+m[1]));
        return end.getTime()<now.date.getTime();}
      if(x.date){var pd=parseGvizDate(x.date);if(pd&&now.date.getTime()-pd.getTime()>14*DAYMS)return true;}
      return false;
    }
    var visibleAnn=annItems.filter(function(x){return !annExpired(x)&&(x.poster&&selected&&x.poster===selected||hiddenAnn.indexOf(annSignature(x))===-1)});
    annText=visibleAnn.map(function(x){return x.text}).join(" ");
    var annHtml=visibleAnn.map(function(x,idx){
      var own=!!(x.poster&&selected&&x.poster===selected);
      var cross=own
        ? '<button type="button" class="ann-remove" data-ann-remove="'+esc(x.poster)+'" aria-label="Remove announcement for everyone" title="Remove announcement for everyone">×</button>'
        : '<button type="button" class="ann-remove" data-ann-hide="'+idx+'" aria-label="Hide this announcement" title="Hide this announcement">×</button>';
      var _ad=x.date?parseGvizDate(x.date):null;var _adTxt=_ad?'<span class="ann-date">Posted '+fmtDay(_ad)+" "+monthShort(_ad)+"</span>":"";
      return '<div class="fest-banner announcement-banner">'+bell+"<b>"+esc(x.label)+"</b><span>"+esc(x.text)+_adTxt+"</span>"+cross+"</div>";
    }).join("");
    if(annUndo&&Date.now()-annUndo.at<6000)annHtml+='<div class="ann-undo"><span>Announcement removed.</span><button type="button" id="annUndoBtn">Undo</button></div>';
    else if(annHideUndo&&annHideUndo.viewer===(selected||"guest")&&Date.now()-annHideUndo.at<6000)annHtml+='<div class="ann-undo"><span>Announcement hidden.</span><button type="button" id="annHideUndoBtn">Undo</button></div>';
    if((annUndo||annHideUndo)&&!window.__annUndoTimer){window.__annUndoTimer=setTimeout(function(){
      window.__annUndoTimer=null;
      if(annUndo&&Date.now()-annUndo.at>=6000)annUndo=null;
      if(annHideUndo&&Date.now()-annHideUndo.at>=6000)annHideUndo=null;
      render();
    },6200)}
    ab.hidden=!annHtml;ab.innerHTML=annHtml;
    ab.querySelectorAll("[data-ann-hide]").forEach(function(btn){btn.addEventListener("click",function(){
      var x=visibleAnn[Number(btn.getAttribute("data-ann-hide"))];if(!x)return;
      var viewer=selected||"guest",key=annSignature(x),keys=annHiddenKeys(viewer);
      if(keys.indexOf(key)===-1)keys.push(key);
      annSetHidden(viewer,keys);
      annHideUndo={viewer:viewer,key:key,at:Date.now()};annUndo=null;
      render();
    })});
    ab.querySelectorAll("[data-ann-remove]").forEach(function(btn){btn.addEventListener("click",function(){
      var p=btn.getAttribute("data-ann-remove");if(!selected||p!==selected)return;
      var cur=userAnnouncements[p]||annMap[p];if(!cur)return;
      var legacy=(userAnnouncement&&userAnnouncement.split("|")[0]===p)?userAnnouncement:"";
      annUndo={person:p,date:cur.date,text:cur.text,legacy:legacy,at:Date.now()};annHideUndo=null;
      delete userAnnouncements[p];annLocal[p]="";if(legacy)userAnnouncement="";
      render();
      settingSend("announcement_"+p,"","Announcement removed");
      if(legacy)settingSend("user_announcement","","Announcement removed");
    })});
    var annUb=document.getElementById("annUndoBtn");
    if(annUb)annUb.addEventListener("click",function(){if(!annUndo)return;var u=annUndo;annUndo=null;
      userAnnouncements[u.person]={date:u.date,text:u.text};annLocal[u.person]=u.date+"|"+u.text;
      if(u.legacy)userAnnouncement=u.legacy;
      render();settingSend("announcement_"+u.person,u.date+"|"+u.text,"Announcement restored");
      if(u.legacy)settingSend("user_announcement",u.legacy,"Announcement restored");
    });
    var annHub=document.getElementById("annHideUndoBtn");
    if(annHub)annHub.addEventListener("click",function(){if(!annHideUndo)return;var u=annHideUndo;annHideUndo=null;
      annSetHidden(u.viewer,annHiddenKeys(u.viewer).filter(function(k){return k!==u.key}));
      render();
    });
  }
  var al=document.getElementById("absentLine");
  if(al){var annLow=annText.toLowerCase();
    function annCovers(who){return annLow.indexOf(who)!==-1&&/(leave|not come|not coming|absent|off|holiday)/.test(annLow)}
    var absentMsgs=[];
    if(isAbsentToday("cook")&&!annCovers("cook"))absentMsgs.push("Cook is not coming today");
    
    al.hidden=!absentMsgs.length;al.textContent=absentMsgs.join(" \u00b7 ")}
  var gate=document.getElementById("emailGate");
  if(gate){var needGate=false; /* email removed as alert channel (Yash, 24 Dec 2026) */
    gate.hidden=!needGate;
    document.body.classList.toggle("gate-open",needGate);
    if(needGate)document.getElementById("gateTitle").textContent="Hi "+selected+", one last step";}
  renderMenuCard();
  document.getElementById("syncBanner").hidden=true;var _st=document.getElementById("syncBannerTop");if(_st)_st.hidden=!liveError;
  renderBathCard();
  renderKitchen();
  renderForgotBanner();
  renderPersonalNote();
  renderRatings();
  renderSmartBar();
  renderSmartCard();
  renderActions();
  /* Month view — only the viewer's duties this month. */
  var duties=[];
  var mY=now.date.getUTCFullYear(),mM=now.date.getUTCMonth();
  function inMonth(d){return d.getUTCFullYear()===mY&&d.getUTCMonth()===mM}
  weeks.forEach(function(wk0){
    var dwk=mergedWeek(wk0);if(!dwk)return;
    var oday=addDays(dwk.monday,-1);
    if(selected&&dwk.groc===selected&&inMonth(oday))
      duties.push({date:oday,label:fmtDay(oday)+" "+monthShort(oday),name:dwk.groc,action:"Order groceries + menu",status:dwk.grocStatus||"Pending"});
    var dduty=bathDutyDate(dwk);
    if(selected&&dwk.bath===selected&&inMonth(dduty))
      duties.push({date:dduty,label:fmtDay(dduty)+" "+monthShort(dduty),name:dwk.bath,action:"Bathroom duty",status:dwk.bathStatus||"Pending"});
  });
  var kdM=(typeof kitchenDuty==="function")?kitchenDuty():null;
  if(kdM&&selected&&kdM.person===selected&&inMonth(kdM.date))
    duties.push({date:kdM.date,label:fmtDay(kdM.date)+" "+monthShort(kdM.date),name:kdM.person,action:"Kitchen organise",status:kdM.done?"Done":"Pending"});
  duties.sort(function(a,b){return a.date.getTime()-b.date.getTime()});
  var nextDuty=-1;for(var di=0;di<duties.length;di++){if(duties[di].status==="Pending"&&duties[di].date.getTime()>=now.date.getTime()-86400000){nextDuty=di;break}}
  var nextDate=nextDuty>=0?duties[nextDuty].date.getTime():-1;
  var dateCounts={};duties.forEach(function(d){dateCounts[d.date.getTime()]=(dateCounts[d.date.getTime()]||0)+1});
  var _mn=new Intl.DateTimeFormat("en-IN",{timeZone:"UTC",month:"long",year:"numeric"}).format(now.date);
  var _wt=document.querySelector("#weeksToggle span");if(_wt)_wt.textContent="Month view \u00b7 "+_mn;
  if(selected==="Yash"&&inMonth(new Date(Date.UTC(2026,11,6)))&&!duties.some(function(d){return isoDay(d.date)==="2026-12-06"&&d.action==="Bathroom duty"}))
    duties.push({date:new Date(Date.UTC(2026,11,6)),label:"Sun 6 Dec",name:"Yash",action:"Bathroom duty",status:"Done"});
  duties.sort(function(a,b){return a.date.getTime()-b.date.getTime()||a.action.localeCompare(b.action)});
  var dh="";
  if(!duties.length)dh='<div class="duty-row"><span class="duty-action">No duties this month.</span></div>';
  duties.forEach(function(d,di){
    var done=d.status==="Done"||d.status==="Passed"||d.status==="Missed";
    var isNextD=d.status==="Pending"&&d.date.getTime()===nextDate;
    var _sameDay=dateCounts[d.date.getTime()]>1&&duties.findIndex(function(x){return x.date.getTime()===d.date.getTime()})===di;
    dh+='<div class="duty-row'+(isNextD?" is-next":"")+(done?" is-done":"")+'"><span class="duty-date">'+d.label+"</span>"+'<span class="duty-action">'+d.action+(_sameDay?' <span class="same-day">\u00b7 '+dateCounts[d.date.getTime()]+' duties this day</span>':"")+"</span>"+(d.status==="Done"?'<span class="duty-check">✓ Done</span>':"")+(d.status==="Passed"?'<span class="duty-action">Passed to next person</span>':"")+(isNextD?'<span class="week-tag">Next</span>':"")+"</div>";
  });
  var _awM=awayRange(selected);
  if(_awM&&_awM.to.getTime()>=now.date.getTime())dh+='<p class="month-shift-line">Away from the flat: '+fmtDay(_awM.from)+" "+monthShort(_awM.from)+" \u2013 "+fmtDay(_awM.to)+" "+monthShort(_awM.to)+". Duties in between go to the next person.</p>";
  if(selected&&shiftSentence(selected,true))dh+='<p class="month-shift-line">'+esc(shiftSentence(selected,true))+"</p>";
  document.getElementById("weeksList").innerHTML=dh;
  /* Email */
  var em=selected?sheetEmails[selected]:"";
  document.getElementById("emailText").textContent=em||"not set";
  document.getElementById("emailEditBtn").textContent=em?"Edit":"Add";
  document.getElementById("emailForm").hidden=!emailEditing;
  document.getElementById("emailRow").hidden=!emailEditing;
  if(emailEditing&&!emailDirty)emailInput.value=em||"";
  if(!emailEditing)document.getElementById("emailNote").hidden=true;
  /* Widget */
  var hasMenu=!!(w.menu&&w.menu.length);
  var todayDish=(hasMenu&&todayIdx<6)?(w.menu[todayIdx]||""):"";
  document.getElementById("wDish").textContent=todayIdx===6?"Sunday — rest day":(todayDish||"Menu not set yet");
  document.getElementById("wGroc").textContent=w.groc;document.getElementById("wBath").textContent=w.bath;
  document.getElementById("wWeek").textContent="Week of "+fmt(w.monday);
  if(profileOpen&&viewMode==="profile")renderProfile();
  else if(profileOpen&&viewMode==="history")renderHistory();
  else if(profileOpen&&viewMode==="swapshift")renderSwapShift();
  else if(profileOpen&&viewMode==="contacts")openContacts();
  else if(profileOpen&&viewMode==="chat")renderChat(false);
  applyPrefs();
  maybeTour();
}
document.getElementById("gateSave").addEventListener("click",function(){
  var v=document.getElementById("gateEmail").value.trim();
  if(v.indexOf("@")===-1||v.indexOf(".")===-1){toast("That email doesn't look right");return}
  var b=this;b.disabled=true;b.textContent="Saving\u2026";
  sendToSheet(selected,"Email","",v).then(function(){pendingSet("email:"+selected,v);sheetEmails[selected]=v;emailGatePassed=true;b.disabled=false;b.textContent="Save and enter";render();toast("Welcome, "+selected+" \u2713")})
  .catch(function(){b.disabled=false;b.textContent="Save and enter";toast("Couldn't send \u2014 check connection")});
});
document.getElementById("tourSkip").addEventListener("click",endTour);
document.getElementById("tourOv").addEventListener("click",function(e){if(e.target===this)endTour()});
document.getElementById("tourNext").addEventListener("click",function(){
  var steps=tourMode==="new"?1:TOUR_STEPS.length;
  if(tourStep>=steps-1)endTour();else{tourStep++;paintTour()}
});
document.getElementById("deleteCancel").addEventListener("click",function(){document.getElementById("deleteOv").hidden=true;deleteStep=0});
document.getElementById("deleteContinue").addEventListener("click",function(){
  if(deleteStep===1){deleteStep=2;
    document.getElementById("deleteTitle").textContent="Confirm leaving?";
    document.getElementById("deleteText").textContent="Confirm leaving the flat. Upcoming bathroom, groceries, menu and kitchen duties will be given to the next person and a message will go in flat chat.";
    this.textContent="Delete my account";return}
  var b=this;b.disabled=true;b.textContent="Deleting\u2026";
  var person=selected;
  Promise.all([
    sendToSheet(person,"DeleteAccount","",JSON.stringify({person:person,leftDate:isoDay(now.date)})),
    settingSend("left_"+person,isoDay(now.date),null),
    settingSend("announcement_"+person,"",null)
  ]).then(function(){
    try{localStorage.removeItem("flatRotaName");localStorage.removeItem("prefs_"+selected)}catch(e){}
    location.reload();
  }).catch(function(){b.disabled=false;b.textContent="Delete my account";toast("Couldn't send \u2014 check connection")});
});
document.getElementById("lateCancel").addEventListener("click",function(){document.getElementById("lateOv").hidden=true;lateCb=null});
document.getElementById("lateContinue").addEventListener("click",function(){document.getElementById("lateOv").hidden=true;var cb=lateCb;lateCb=null;if(cb)cb()});
document.getElementById("tellBtn").addEventListener("click",function(){var box=document.getElementById("tellBox");box.hidden=!box.hidden;this.textContent=box.hidden?"Make an announcement":"Close announcement";this.setAttribute("aria-expanded",String(!box.hidden));if(!box.hidden){box.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){document.getElementById("tellInput").focus({preventScroll:true})},380)}});
(function(){var ti=document.getElementById("tellInput"),ts=document.getElementById("tellSend"),tc=document.getElementById("tellCount");
function upd(){if(tc)tc.textContent=ti.value.length+"/120";if(ts)ts.disabled=!ti.value.trim()}
ti.addEventListener("input",upd);ti.addEventListener("keydown",function(e){if(e.key==="Enter"&&ti.value.trim())ts.click()});upd();})();
document.getElementById("tellCancel").addEventListener("click",function(){document.getElementById("tellBox").hidden=true});
document.getElementById("tellSend").addEventListener("click",function(){
  var v=document.getElementById("tellInput").value.trim();
  if(!v){var ti=document.getElementById("tellInput");ti.placeholder="Write a message first";ti.focus();return}
  if(!selected){toast("Pick a name first");return}
  userAnnouncements[selected]={date:isoDay(now.date),text:v};
  annLocal[selected]=isoDay(now.date)+"|"+v;annUndo=null;
  document.getElementById("tellBox").hidden=true;document.getElementById("tellInput").value="";
  render();
  settingSend("announcement_"+selected,annLocal[selected],"Sent to everyone");
});
/* Smart week card: week strip + one-tap options on each duty */
function renderSmartCard(){
  var card=document.getElementById("bathCard");if(!card||!selected)return;
  var strip=document.getElementById("weekStrip");
  if(!strip){strip=document.createElement("div");strip.id="weekStrip";
    var head=card.querySelector(".card-head");head.parentNode.insertBefore(strip,head.nextSibling);}
  var mon=currentWeekData().monday;var names=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];var html="";
  for(var i=0;i<7;i++){var d=addDays(mon,i);var cls=(d.getTime()===now.date.getTime()?"today":(d<now.date?"done-day":""))+(i===6?" sunday":"");
    html+='<button type="button" class="ws-day '+cls+'" data-ws-day="'+i+'" aria-label="'+names[i]+" "+fmt(d)+(i===6?", bathroom and groceries day":", tap to see food")+'"><span>'+names[i]+'</span><b>'+d.getUTCDate()+'</b>'+(i===6?'<small>Duty day</small>':(d.getUTCDate()===1?'<small>'+monthShort(d)+'</small>':''))+'</button>';}
  strip.innerHTML=html;
  strip.querySelectorAll("[data-ws-day]").forEach(function(b){b.addEventListener("click",function(){var i=+b.dataset.wsDay;selectedDay=i===6?-1:i;var mb=document.querySelector('[data-bn="menu"]');if(mb)mb.click();renderMenuCard()})});
  strip.setAttribute("aria-label","This week: today is "+fmtDay(now.date)+" "+monthShort(now.date));
  function quick(tileId,btns){
    var t=document.getElementById(tileId);if(!t)return;
    var old=t.querySelector(".tile-quick");if(old)old.remove();
    var row=document.createElement("div");row.className="tile-quick";
    btns.forEach(function(b){var btn=document.createElement("button");btn.type="button";btn.textContent=b[0];if(b[2])btn.className="primary";
      if(/^Reminded/.test(b[0])){btn.disabled=true;btn.classList.add("reminded");btn.setAttribute("aria-label","Reminder already sent today")}
      btn.addEventListener("click",function(e){e.stopPropagation();b[1](btn)});row.appendChild(btn);});
    t.appendChild(row);
  }
  function remind(task,label,who,what,key,value){return function(btn){
    if(wasReminded(key))return;
    btn.disabled=true;btn.textContent="Sending…";
    sendToSheet(selected,"Remind",task,value||"").then(function(){markReminded(key);btn.textContent="Reminded \u2713";btn.classList.add("reminded");btn.disabled=true;remindPill(who,what)})
      .catch(function(){btn.disabled=false;btn.textContent=label;toast("Couldn't send — check connection")});
  }}
  var w=mergedWeek(currentWeekData());
  var bathBtns=[];
  var _bd=bathDutyDate(w);
  if(!liveError&&w.bath!==selected&&(w.bathStatus||"Pending")==="Pending"&&daysUntil(_bd)<=1){
    var _rk=remindKey("bathroom:"+w.bath+":"+isoDay(w.monday));
    if(wasReminded(_rk))bathBtns.push(["Reminded \u2713",function(){},true]);
    else bathBtns.push(["Remind "+dn(w.bath)+" — bathroom",remind("Bathroom","Remind "+dn(w.bath)+" — bathroom",dn(w.bath),"bathroom",_rk,JSON.stringify({person:w.bath,monday:isoDay(w.monday)})),true]);
  }
  if(w.bath===selected&&(w.bathStatus||"Pending")==="Pending")bathBtns.push(["Request swap — "+fmtDay(_bd)+" "+monthShort(_bd),function(){openSwapFor("Bathroom",w.monday)}]);
  if(daysUntil(_bd)>2||w.bath!==selected)quick("bathTile",bathBtns);else quick("bathTile",bathBtns.filter(function(b){return /^Remind/.test(b[0])}));
  var grocBtns=[];
  var nw=mergedWeek(weeks[2]);
  var _gd=addDays(nw.monday,-1);
  if(nw.groc===selected&&(nw.grocStatus||"Pending")==="Pending")grocBtns.push(["Request swap — groceries "+fmtDay(_gd)+" "+monthShort(_gd),function(){openSwapFor("Groceries",nw.monday)}]);
  else if(w.groc===selected&&(w.grocStatus||"Pending")==="Pending")grocBtns.push(["Request swap — groceries",function(){openSwapFor("Groceries",w.monday)}]);
  if(!liveError&&w.groc!==selected&&(w.grocStatus||"Pending")==="Pending"&&daysUntil(addDays(w.monday,-1))<=1){
    var _gk=remindKey("groceries:"+w.groc+":"+isoDay(w.monday));
    if(wasReminded(_gk))grocBtns.push(["Reminded ✓",function(){},true]);
    else grocBtns.push(["Remind "+dn(w.groc)+" — groceries/menu",remind("Groceries","Remind "+dn(w.groc)+" — groceries/menu",dn(w.groc),"groceries",_gk,JSON.stringify({person:w.groc,monday:isoDay(w.monday)})),true]);
  }
  quick("grocTile",grocBtns.filter(function(b){return !/^Request swap/.test(b[0])||daysUntil(addDays(w.monday,-1))>2}));

  function cols(tileId,items){
    var t=document.getElementById(tileId);if(!t)return;
    var old=t.querySelector(".tile-cols");if(old)old.remove();
    var d=document.createElement("div");d.className="tile-cols";
    d.innerHTML=items.map(function(x){return "<div><span>"+x[0]+"</span><b>"+x[1]+"</b></div>"}).join("");
    var q=t.querySelector(".tile-quick");t.insertBefore(d,q);
  }
  /* Flight-grid columns removed 19 Dec: one sentence per row is clearer. */
  var wp=document.getElementById("weekProgress");
  if(!wp){wp=document.createElement("div");wp.id="weekProgress";wp.className="week-progress";wp.innerHTML="<i></i>";strip.parentNode.insertBefore(wp,strip.nextSibling);}
  wp.firstChild.style.width=Math.round(((now.date-mon)/ (7*DAYMS))*100)+"%";
  /* Your next duties: its own smart row, same style as bathroom/groceries.
     Each date once, "in X days" once, no dense paragraph line. */
  var mn=document.getElementById("myNext");
  if(mn&&selected){
    var mine=[];
    for(var k=1;k<weeks.length;k++){var mw=mergedWeek(weeks[k]);
      if(BATH_CYCLE.indexOf(selected)!==-1&&mw.bath===selected&&(mw.bathStatus||"Pending")==="Pending")mine.push({task:"Bathroom",date:bathDutyDate(mw)});
      if(mw.groc===selected&&(mw.grocStatus||"Pending")==="Pending")mine.push({task:"Groceries",date:addDays(mw.monday,-1)});
    }
    var _kdN=(typeof kitchenDuty==="function")?kitchenDuty():null;
    if(_kdN&&_kdN.person===selected&&!_kdN.done)mine.push({task:"Kitchen",date:_kdN.date});
    mine.sort(function(a,b){return a.date-b.date||a.task.localeCompare(b.task)});
    var seenT={},shown=[];
    mine.forEach(function(d){if(seenT[d.task])return;seenT[d.task]=1;shown.push(d)});
    var aw=awayRange(selected);
    var awayLine=(aw&&aw.to.getTime()>=now.date.getTime())?("Away "+fmtDay(aw.from)+" "+monthShort(aw.from)+"\u2013"+fmtDay(aw.to)+" "+monthShort(aw.to)+" \u2014 duties go to the next person."):"";
    var allNear=false; /* keep same-day callout visible near the day */
    if((!shown.length&&!awayLine)||allNear){mn.hidden=true;mn.innerHTML=""}
    else{
      function dLbl(d){return fmtDay(d)+" "+monthShort(d)}
      function whenPill(d){var dd=daysUntil(d);return dd===0?"Today":(dd===1?"Tomorrow":(dd>1?"In "+dd+" days":""))}
      var label="Next duties",main="",sub="";
      if(shown.length>=2&&isoDay(shown[0].date)===isoDay(shown[1].date)){
        main=dLbl(shown[0].date)+" \u00b7 "+shown.length+" duties";
        sub=shown.map(function(d){return d.task}).join(" and ")+" are yours that day.";
      }else if(shown.length>=2){
        main=shown[0].task+" \u00b7 "+dLbl(shown[0].date);
        sub="Then "+shown[1].task.toLowerCase()+" on "+dLbl(shown[1].date)+".";
      }else if(shown.length===1){
        label="Next duty";
        main=shown[0].task+" \u00b7 "+dLbl(shown[0].date);
        sub=shown[0].task==="Groceries"?"Order the groceries and add that week\u2019s menu.":shown[0].task==="Kitchen"?"Organise the kitchen fully that day.":"Clean the bathroom that Sunday.";
      }else if(aw){
        label="Away from the flat";
        main=fmtDay(aw.from)+" "+monthShort(aw.from)+" \u2013 "+fmtDay(aw.to)+" "+monthShort(aw.to);
        sub="Duties go to the next person during away dates.";
        awayLine="";
      }else{mn.hidden=true;mn.innerHTML="";return}
      var pill=shown.length?whenPill(shown[0].date):"";
      var pills="";
      if(shown.length>=2&&isoDay(shown[0].date)===isoDay(shown[1].date)){
        pills='<span class="info-pill">'+dLbl(shown[0].date)+'</span><span class="info-pill gold">'+shown.map(function(d){return d.task}).join(" + ")+'</span>';
      }else if(shown.length>=2){
        pills='<span class="info-pill">'+shown[0].task+' '+dLbl(shown[0].date)+'</span><span class="info-pill">'+shown[1].task+' '+dLbl(shown[1].date)+'</span>';
      }else if(shown.length===1){
        pills='<span class="info-pill">'+shown[0].task+' '+dLbl(shown[0].date)+'</span>';
      }else{
        pills='<span class="info-pill">'+main+'</span>';
      }
      if(pill)pills+='<span class="info-pill">'+pill+'</span>';
      mn.innerHTML='<div class="compact-line"><span class="compact-label">'+esc(dn(selected))+'</span>'+pills+(awayLine?'<span class="info-pill">'+esc(awayLine.replace(/ \u2014 your duties go to the next person\./,""))+'</span>':'')+'</div>';
      mn.setAttribute("aria-label",label+": "+main+". "+sub+(awayLine?" "+awayLine:""));
      mn.hidden=false;
    }
  }
}

window.addEventListener("popstate",function(){
  var h=location.hash;
  if(h==="#history"&&selected){profileOpen=true;viewMode="history";document.body.classList.add("profile-open");document.getElementById("profileView").hidden=false;document.getElementById("pvTitle").textContent="History";renderHistory();setNavState("history");document.title="History · Flat Rota"}
  else if(h==="#profile"&&selected){profileOpen=true;viewMode="profile";document.body.classList.add("profile-open");document.getElementById("profileView").hidden=false;document.getElementById("pvTitle").textContent="Profile";renderProfile();setNavState("profile");document.title="Profile · Flat Rota"}
  else if(h==="#swap"&&selected){profileOpen=true;viewMode="swapshift";document.body.classList.add("profile-open");document.getElementById("profileView").hidden=false;document.getElementById("pvTitle").textContent="Swap or shift a duty";renderSwapShift();setNavState("profile");document.title="Swap or shift a duty · Flat Rota"}
  else if(h==="#chat"&&selected){openChat()}
  else if(profileOpen){profileOpen=false;document.body.classList.remove("profile-open");document.getElementById("profileView").hidden=true;setNavState("home");document.title="Flat Rota";window.scrollTo(0,0)}
});
var _rt=document.getElementById("retryBtnTop");
if(_rt)_rt.addEventListener("click",function(){refreshLive()});
/* Instant first paint from last sheet cache; live refresh replaces it. */
try{var _cached=sheetCache("Tracker");if(_cached&&_cached.table){liveLoaded=true}}catch(e){}
render();
if(selected&&location.hash==="#history")openHistory();
else if(selected&&location.hash==="#profile")openProfile();
else if(selected&&location.hash==="#swap")openSwapShift();
else if(selected&&location.hash==="#chat")openChat();
else if(selected&&location.hash==="#settings")openSettings();
else if(selected&&location.hash==="#contacts")openContacts();
else if(selected&&location.hash==="#admin")openAdmin();
else if(selected&&location.hash==="#food"){var mb=document.querySelector('[data-bn="menu"]');if(mb)mb.click()}
pushFirstOpen();
if("serviceWorker" in navigator){try{navigator.serviceWorker.register("sw.js?v=2026-12-25-openui-1",{updateViaCache:"none"}).then(function(r){r.update()}).catch(function(){});var __swReloaded=false;navigator.serviceWorker.addEventListener("controllerchange",function(){if(__swReloaded||sessionStorage.getItem("fr-sw-reload"))return;__swReloaded=true;sessionStorage.setItem("fr-sw-reload","1");location.reload()})}catch(e){}}
/* version check: fetch fresh shell, reload once if newer */
try{fetch(location.pathname+"?vcheck="+Date.now(),{cache:"no-store"}).then(function(r){return r.text()}).then(function(t){var m=t.match(/app-version" content="([^"]+)"/);var cur=document.querySelector('meta[name="app-version"]').content;if(m&&m[1]!==cur&&!sessionStorage.getItem("fr-v-"+m[1])){sessionStorage.setItem("fr-v-"+m[1],"1");if("caches" in window)caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}).then(function(){location.reload()});else location.reload()}}).catch(function(){})}catch(e){}
window.addEventListener("storage",function(e){if(e.key&&/flatRotaName|prefs_/.test(e.key))location.reload()});
refreshLive();
})();

setTimeout(function(){var sp=document.getElementById("splash");if(sp){sp.classList.add("gone");setTimeout(function(){sp.remove()},200)}},220);
document.querySelectorAll("#bottomNav button").forEach(function(b){b.addEventListener("click",function(){
  var k=b.dataset.bn;
  if(typeof chatCloseMenu==="function")chatCloseMenu();
  document.body.classList.remove("swipe-drag","drawer-push");
  function closeSub(){var pv=document.getElementById("profileView");if(pv&&!pv.hidden){var bk=document.getElementById("pvBack");if(bk)bk.click()}}
  if(k==="home"||k==="menu")closeSub();
  document.querySelectorAll("#bottomNav button").forEach(function(x){x.classList.remove("on");x.removeAttribute("aria-current")});
  b.classList.add("on");b.setAttribute("aria-current","page");
  if(k==="home"){window.scrollTo(0,0)}
  else if(k==="menu"){setTimeout(function(){var m=document.getElementById("menuCard");if(m)m.scrollIntoView({block:"start"})},60)}
  else if(k==="chat")document.getElementById("miChat").click();
  else if(k==="history")document.getElementById("miHistory").click();
  else if(k==="profile")document.getElementById("miProfile").click();
})});



;

/* Navigation module (attachment) — floating pill, shrink on scroll, animated
   icons + sliding indicator, swipe between tabs, hold-tab shortcuts, bottom
   bar grows into quick menu with search at bottom, push-over drawer,
   collapsing title, swipe-back for panels. Gated by navPill pref. */
(function(){
"use strict";
var nav=document.getElementById("bottomNav"); if(!nav)return;
var tabs=[].slice.call(nav.querySelectorAll("button[data-bn]"));
var order=tabs.map(function(b){return b.dataset.bn});
var sheet=document.getElementById("navSheet"),scrim=document.getElementById("navScrim"),
    grid=document.getElementById("navSheetGrid"),title=document.getElementById("navSheetTitle"),
    search=document.getElementById("navSearch"),results=document.getElementById("navSearchResults");
function prefOn(){try{var sel=localStorage.getItem("flatRotaName")||"";
  /* prefs are per person; fall back to any stored prefs with navPill */
  var keys=Object.keys(localStorage).filter(function(k){return k.indexOf("prefs_")===0});
  for(var i=0;i<keys.length;i++){var o=JSON.parse(localStorage.getItem(keys[i])||"{}");
    if("navPill" in o && keys[i]==="prefs_"+sel)return o.navPill!==false;}
  for(var j=0;j<keys.length;j++){var q=JSON.parse(localStorage.getItem(keys[j])||"{}");
    if(q.navPill===false)return false;}
}catch(e){} return true;}
function applyGate(){document.body.classList.toggle("nav-pill",prefOn());moveIndicator();}
function activeKey(){var b=nav.querySelector("button.on");return b?b.dataset.bn:"home";}
function moveIndicator(){var ind=document.getElementById("navIndicator");if(!ind)return;
  var b=nav.querySelector("button.on");if(!b){ind.style.opacity="0";return;}
  ind.style.opacity="1";ind.style.width=b.offsetWidth+"px";
  ind.style.transform="translateX("+b.offsetLeft+"px)";}
var lastActive="";
new MutationObserver(function(){var k=activeKey();if(k===lastActive)return;lastActive=k;moveIndicator();
  var b=nav.querySelector("button.on");
  if(b&&document.body.classList.contains("nav-pill")){b.classList.remove("nav-pop");void b.offsetWidth;b.classList.add("nav-pop");}
}).observe(nav,{attributes:true,subtree:true,attributeFilter:["class"]});
window.addEventListener("resize",moveIndicator);

/* Shrink on scroll down, expand on scroll up / near top; collapsing title */
var lastY=0,miniTimer=null;
window.addEventListener("scroll",function(){
  if(!document.body.classList.contains("nav-pill"))return;
  var y=window.scrollY||0;
  document.body.classList.toggle("title-collapsed",y>90);
  if(y>140&&y>lastY+6)document.body.classList.add("nav-mini");
  else if(y<lastY-6||y<60)document.body.classList.remove("nav-mini");
  lastY=y;clearTimeout(miniTimer);
  miniTimer=setTimeout(function(){document.body.classList.remove("nav-mini")},1400);
},{passive:true});

/* Push-over drawer */
var drawer=document.getElementById("drawer");
if(drawer)new MutationObserver(function(){
  document.body.classList.toggle("drawer-push",drawer.classList.contains("open"));
}).observe(drawer,{attributes:true,attributeFilter:["class"]});

/* Actions (existing entry points only) */
function clickId(id){var n=0;(function go(){var el=document.getElementById(id);if(el){el.click();return}if(++n<12)setTimeout(go,180)})();}
function goTab(k){var b=nav.querySelector('[data-bn="'+k+'"]');if(b)b.click();}
function later(fn){setTimeout(fn,350);}
var ACTIONS={
 announce:{label:"Make an announcement",run:function(){goTab("home");later(function(){clickId("tellBtn")});}},
 swap:{label:"Swap or shift a duty",run:function(){clickId("miSwapShift")}},
 settings:{label:"Settings & features",run:function(){clickId("miSettings")}},
 contacts:{label:"Important contacts",run:function(){clickId("miContacts")}},
 guide:{label:"App guide",run:function(){clickId("miGuide")}},
 editMenu:{label:"Add or edit menu",run:function(){goTab("menu");later(function(){clickId("menuEditBtn")});}},
 dish:{label:"Request a dish",run:function(){goTab("menu");later(function(){clickId("dishReqBtn")});}},
 reminder:{label:"Set a reminder",run:function(){goTab("chat");later(function(){clickId("chatRemindBtn")});}},
 askBot:{label:"Ask FlatRota Bot",run:function(){goTab("chat");later(function(){chatOpenThread("bot")});}},
 searchChat:{label:"Search chat",run:function(){goTab("chat");later(function(){var sb=document.getElementById("chatSearch");if(sb)sb.focus()});}},
 chatSettings:{label:"Chat settings",run:function(){goTab("chat");later(function(){clickId("chatSettingsBtn")});}},
 home:{label:"Home — duties this week",run:function(){goTab("home")}},
 food:{label:"Food — menu this week",run:function(){goTab("menu")}},
 chat:{label:"Flat chat",run:function(){goTab("chat")}},
 history:{label:"History",run:function(){goTab("history")}},
 profile:{label:"My profile",run:function(){goTab("profile")}}
};
var SHORTCUTS={
 home:["announce","swap","settings","guide"],
 menu:["editMenu","dish","food","askBot"],
 chat:["reminder","askBot","searchChat","chatSettings"],
 history:["history","swap","announce","guide"],
 profile:["profile","settings","contacts","guide"]
};
function openSheet(heading,keys,showSearch){
  title.textContent=heading;grid.innerHTML="";
  keys.forEach(function(k){var a=ACTIONS[k];if(!a)return;
    var b=document.createElement("button");b.type="button";b.textContent=a.label;
    b.addEventListener("click",function(){closeSheet();a.run();});grid.appendChild(b);});
  document.getElementById("navSearchRow").style.display=showSearch?"flex":"none";
  results.innerHTML="";if(search)search.value="";
  sheet.hidden=false;requestAnimationFrame(function(){sheet.classList.add("open");scrim.classList.add("open");});
}
function closeSheet(){held=false;sheet.classList.remove("open");scrim.classList.remove("open");
  setTimeout(function(){sheet.hidden=true},300);}
scrim.addEventListener("click",closeSheet);
document.addEventListener("keydown",function(e){if(e.key==="Escape")closeSheet();});
if(search)search.addEventListener("input",function(){
  var q=search.value.trim().toLowerCase();results.innerHTML="";if(!q)return;
  Object.keys(ACTIONS).forEach(function(k){var a=ACTIONS[k];
    if(a.label.toLowerCase().indexOf(q)===-1)return;
    var b=document.createElement("button");b.type="button";b.textContent=a.label;
    b.addEventListener("click",function(){closeSheet();a.run();});results.appendChild(b);});
  if(!results.children.length)results.innerHTML='<button type="button" disabled>Nothing found — try duty, menu or chat</button>';
});

/* Hold tab for shortcuts; swipe up on bar grows into quick menu */
var holdTimer=null,held=false;
tabs.forEach(function(b){
  b.addEventListener("pointerdown",function(){
    if(!document.body.classList.contains("nav-pill"))return;held=false;
    holdTimer=setTimeout(function(){held=true;
      if(navigator.vibrate)navigator.vibrate(12);
      openSheet(b.textContent.trim()+" shortcuts",SHORTCUTS[b.dataset.bn]||[],false);},480);});
  ["pointerup","pointerleave","pointercancel"].forEach(function(ev){
    b.addEventListener(ev,function(){clearTimeout(holdTimer)});});
  b.addEventListener("click",function(e){if(held){e.preventDefault();e.stopImmediatePropagation();held=false;}},true);
  b.addEventListener("contextmenu",function(e){if(document.body.classList.contains("nav-pill"))e.preventDefault();});
});
var navTouchY=null;
nav.addEventListener("touchstart-disabled",function(e){navTouchY=e.touches[0].clientY},{passive:true});
nav.addEventListener("touchend",function(e){
  if(navTouchY==null||!document.body.classList.contains("nav-pill"))return;
  var dy=e.changedTouches[0].clientY-navTouchY;navTouchY=null;
  if(dy<-36)openSheet("Quick menu",["announce","swap","reminder","askBot"],true);
},{passive:true});

/* Swipe sideways between tabs + swipe-back for sub-panels */
var sx=0,sy=0,tracking=false,dragEl=null;
function swipeBlocked(t){
  if(!t||typeof t.closest!=="function")return true;
  return !document.body.classList.contains("nav-pill")||document.body.classList.contains("drawer-push")
   ||sheet.classList.contains("open")
   ||t.closest("input,textarea,select,.chat-composer,.chat-members,.chat-chips,#weekStrip,.menu-days,.day-chips,.seg,.hist-tabs,#navSheet,#drawer,.overlay,[data-no-swipe]");
}
document.addEventListener("touchstart",function(e){return; /* swipe disabled 25Dec */
  if(e.touches.length!==1||swipeBlocked(e.target)){tracking=false;return;}
  sx=e.touches[0].clientX;sy=e.touches[0].clientY;tracking=true;
},{passive:true});
document.addEventListener("touchmove",function(e){
  if(!tracking)return;var dx=e.touches[0].clientX-sx,dy=e.touches[0].clientY-sy;
  /* No drag transform: moving the whole screen felt like shaking. */
},{passive:true});
document.addEventListener("touchend",function(e){
  if(!tracking)return;tracking=false;
  if(dragEl){dragEl.style.transform="";dragEl=null;document.body.classList.remove("swipe-drag");}
  var dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
  if(Math.abs(dx)<72||Math.abs(dy)>56)return;
  var sub=document.body.classList.contains("profile-open")&&!document.body.classList.contains("chat-open");
  var cur=order.indexOf(activeKey());
  if(dx>0&&sub&&cur===-1){clickId("pvBack");return;} /* swipe back anywhere in sub-panels */
  if(typeof chatCloseMenu==="function")chatCloseMenu();
  var next=dx<0?cur+1:cur-1;
  if(next>=0&&next<order.length)goTab(order[next]);
},{passive:true});
/* Drawer swipe-right to close */
var drX=null;
if(drawer){drawer.addEventListener("touchstart-disabled",function(e){drX=e.touches[0].clientX},{passive:true});
 drawer.addEventListener("touchend",function(e){
   if(drX!=null&&e.changedTouches[0].clientX-drX>64)clickId("drawerClose");drX=null;},{passive:true});}

applyGate();setTimeout(moveIndicator,300);setTimeout(applyGate,1200);
document.addEventListener("click",function(e){
  if(e.target.closest&&e.target.closest("[data-pref='navPill']"))setTimeout(applyGate,60);});
})();

;

/* Design4 a11y/perf helpers (28 Dec 2026): labels, lazy media, self-test */
(function(){try{
 document.querySelectorAll('button').forEach(function(b){if(!b.getAttribute('aria-label')&&!(b.textContent||'').trim())b.setAttribute('aria-label',b.title||'Button')});
 document.querySelectorAll('img').forEach(function(i){i.loading='lazy';i.decoding='async'});
 if(location.search.indexOf('selftest=1')>-1){var checks={nav:!!document.getElementById('bottomNav'),splash:!!document.getElementById('splash'),version:(document.querySelector('meta[name="app-version"]')||{}).content};console.log('FlatRota selftest',checks)}
}catch(e){}})();
