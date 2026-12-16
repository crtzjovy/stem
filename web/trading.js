/* Signals tab, Olymp Trade and MetaTrader 5 tabs, scanning, alerts, history, chat, screenshot reader. */
"use strict";
var WATCH_DEFAULT=["EURUSD","GBPUSD","USDJPY","AUDUSD","USDCAD","BTCUSD","ETHUSD","XAUUSD"];
var MAJORS=["EURUSD","GBPUSD","USDJPY","USDCHF","AUDUSD","USDCAD","NZDUSD"];
var chatTurns=[];

async function http(url,opt){return native(Object.assign({op:"http",url:url},opt||{}));}
async function getBody(url){return (await http(url)).body;}

function parseSeries(j,sym){
  if(!j||j.status==="error")throw new Error("Price service: "+((j&&j.message)||"empty answer"));
  if(!j.values)throw new Error("No candles for "+sym+".");
  var v=j.values.slice().reverse();
  return {closes:v.map(function(x){return +x.close;}),last:Date.parse(j.values[0].datetime.replace(" ","T")+"Z")};
}
function series(symbols,interval){
  return E.withKeys("https://api.twelvedata.com/time_series?symbol="+encodeURIComponent(symbols)+"&interval="+interval+"&outputsize=120&timezone=UTC",store.get("keys",""),getBody).then(JSON.parse);
}
function reading(id,j){
  try{
    var s=parseSeries(j,E.symbol(id));
    if(s.closes.length<60)throw new Error("Only "+s.closes.length+" candles came back.");
    var price=s.closes[s.closes.length-1];
    if(Date.now()-s.last<60000)s.closes.pop();                    // newest candle still forming
    var r=E.evaluate(s.closes);r.price=price;r.stale=Date.now()-s.last>300000;r.id=id;r.sym=E.symbol(id);return r;
  }catch(e){return {id:id,sym:E.symbol(id),error:e.message};}
}
async function analyze(id){try{return reading(id,await series(E.symbol(id),"1min"));}catch(e){return {id:id,sym:E.symbol(id),error:e.message||String(e)};}}
async function analyzeBatch(ids){
  var j=await series(ids.map(E.symbol).join(","),"1min");
  if(j.status==="error")throw new Error(j.message);
  return ids.map(function(id){return reading(id,ids.length>1?j[E.symbol(id)]:j);});
}
async function higherTrend(id){
  try{
    var s=parseSeries(await series(E.symbol(id),"5min"),E.symbol(id)),c=s.closes;
    if(c.length<60||Date.now()-s.last>600000)return "WAIT";
    if(Date.now()-s.last<300000)c.pop();
    var ema=function(n){var k=2/(n+1),v=c[0];for(var i=1;i<c.length;i++)v=c[i]*k+v*(1-k);return v;};
    var a=ema(9),b=ema(21),d=ema(50),p=c[c.length-1];
    return a>b&&b>d&&p>b?"BUY":a<b&&b<d&&p<b?"SELL":"WAIT";
  }catch(e){return "WAIT";}
}
function describe(r){
  if(r.error)return r.sym+": could not be read ("+r.error+")";
  return r.sym+" 1-minute: "+r.dir+(r.grade?" grade "+r.grade:"")+", price "+r.price+(r.stale?" (OLD: market closed or data delayed)":"")+"\n  "+r.reasons.join("\n  ");
}

/* ---------- logs ---------- */
var logs={sig:[],olymp:[],mt5:[]},logBoxes={};
function say(where,text,cls){
  var L=logs[where];L.push({t:text,c:cls||""});if(L.length>80)L.shift();
  var b=logBoxes[where];if(b&&b.isConnected){b.appendChild(h("div",{class:cls||""},text));b.scrollTop=b.scrollHeight;}
}
function logBox(where,cls){var b=h("div",{class:"log "+cls},logs[where].map(function(l){return h("div",{class:l.c},l.t);}));logBoxes[where]=b;setTimeout(function(){b.scrollTop=b.scrollHeight;},0);return b;}

/* ---------- chat and commands (shared by all three boxes) ---------- */
async function command(where,text){
  var low=text.toLowerCase(),say1=function(t,c){say(where,t,c);};
  var secret=/^(key|claudekey|telegram)[ :]/.exec(low);
  say1("You: "+(secret?secret[1]+" ********":text),"up");
  try{
    if(secret&&secret[1]==="key"){var keys=E.splitKeys(store.get("keys",""));E.splitKeys(text.slice(4)).forEach(function(k){if(k.length>=8&&keys.indexOf(k)<0)keys.push(k);delete E.resting[k];});
      store.set("keys",keys.join("\n"));return say1(listKeys());}
    if(low==="keys")return say1(listKeys());
    if(low.indexOf("removekey ")===0){var all=E.splitKeys(store.get("keys","")),n=parseInt(low.slice(10),10);if(n>=1&&n<=all.length){all.splice(n-1,1);store.set("keys",all.join("\n"));}return say1(listKeys());}
    if(secret&&secret[1]==="claudekey"){store.set("claudekey",text.slice(10).trim());return say1("Saved on this phone.");}
    if(secret&&secret[1]==="telegram"){var p=text.slice(9).trim().split(/\s+/);if(p.length<2)return say1("Type:  telegram BOT_TOKEN CHAT_ID","dn");
      store.set("telegram",{token:p[0],chat:p[1]});var bad=await telegram("Nector is connected to this phone.");return say1(bad||"Phone connected. Check Telegram.",bad?"dn":"");}
    if(low==="help")return say1("EUR/USD, gold, btc  = 1-minute reading\nscan  = check the majors\nkey K1 K2  = add Twelve Data keys\nkeys / removekey 2\nclaudekey KEY  = screenshot reading\ntelegram TOKEN CHATID  = phone alerts\nAnything else = chat (set the worker key in Profile)");
    var words=text.split(/\s+/).length,pairs=low.indexOf("scan")>=0?MAJORS.map(E.byId):E.findPairs(text);
    if(where==="sig"&&words<=3&&pairs.length){
      if(!store.get("keys",""))return say1("First type:  key YOUR_TWELVE_DATA_KEY","dn");
      for(var i=0;i<Math.min(pairs.length,7);i++){var r=await analyze(pairs[i].id);say1(describe(r),r.dir==="BUY"?"up":r.dir==="SELL"?"dn":"");}
      return;
    }
    await chat(where,text);
  }catch(e){say1(e.message||String(e),"dn");}
}
function listKeys(){var k=E.splitKeys(store.get("keys",""));if(!k.length)return "No Twelve Data keys saved. Type:  key YOUR_KEY";
  return k.length+" key(s):\n"+k.map(function(x,i){var u=E.resting[x];return (i+1)+".  ..."+x.slice(-4)+"   "+(u>Date.now()?"resting until "+new Date(u).toTimeString().slice(0,5):"ready");}).join("\n");}
async function chat(where,text){
  var key=store.get("workerKey","");
  if(!key)return say(where,"To chat, enter the Worker key in Profile > Settings.","dn");
  var live="";if(where!=="sig")live="App state: recent events:\n"+logs[where].slice(-8).map(function(l){return l.t;}).join("\n")+"\n";
  var pairs=store.get("keys","")?E.findPairs(text).slice(0,3):[];for(var i=0;i<pairs.length;i++)live+=describe(await analyze(pairs[i].id))+"\n";
  var turns=chatTurns.concat([{role:"user",content:live?text+"\n\nLIVE DATA (from the app, just now):\n"+live:text}]).slice(-19);
  if(turns[0].role!=="user")turns.shift();
  var res=await http(store.get("workerUrl","https://nector-bot.kyombogen.workers.dev").replace(/\/+$/,"").replace(/\/chat$/,"")+"/chat",
    {method:"POST",headers:{"content-type":"application/json","x-nector-key":key},body:JSON.stringify({messages:turns})});
  var j={};try{j=JSON.parse(res.body);}catch(e){}
  if(res.status!==200||!j.reply)return say(where,res.status===401?"The worker refused the app key.":j.error||"The chat service returned an error ("+res.status+").","dn");
  chatTurns=turns.concat([{role:"assistant",content:j.reply}]);say(where,"Nector bot: "+j.reply.replace(/\*\*|##/g,""));
}
async function telegram(text){
  var t=store.get("telegram",null);if(!t)return null;
  try{var r=await http("https://api.telegram.org/bot"+t.token+"/sendMessage",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({chat_id:t.chat,text:text})});
    return r.status===200?null:"Telegram did not accept the message ("+r.status+").";}catch(e){return "Telegram: "+(e.message||e);}
}
async function claudeRead(where,b64,type,note){
  var key=store.get("claudekey","");if(!key)return say(where,"First type:  claudekey YOUR_ANTHROPIC_KEY","dn");
  say(where,"Reading the picture...","mut");
  var prompt="You are the chart-reading helper inside Nector, a trading education app. The picture is a screenshot of a price chart. Say which instrument and timeframe you can see, describe the trend and last few candles, support and resistance, and any indicators drawn. FORMAT: the first line is exactly one word: BUY, SELL or WAIT. Then 4 to 7 short plain-text lines of reasons. Choose WAIT if the picture is unclear, is not a price chart, or the signs conflict. Never claim certainty. The user's note (may be empty): "+note;
  try{
    var r=await http("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"content-type":"application/json","x-api-key":key,"anthropic-version":"2023-06-01"},
      body:JSON.stringify({model:"claude-sonnet-5-5",max_tokens:900,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:type,data:b64}},{type:"text",text:prompt}]}]})});
    var j=JSON.parse(r.body);if(r.status!==200)return say(where,(j.error&&j.error.message)||"Reader error "+r.status,"dn");
    var all=j.content.filter(function(c){return c.type==="text";}).map(function(c){return c.text;}).join("").trim();
    say(where,all,/^\W*BUY/.test(all)?"up":/^\W*SELL/.test(all)?"dn":"");
  }catch(e){say(where,"Could not read the picture: "+(e.message||e),"dn");}
}
function askRow(where){
  var i=h("input",{placeholder:where==="sig"?"EUR/USD, scan, help...":"Ask Nector",autocapitalize:"off",autocorrect:"off"});
  function send(){var t=i.value.trim();if(!t)return;i.value="";i.blur();command(where,t);}
  i.onkeydown=function(e){if(e.key==="Enter")send();};
  i.onfocus=function(){native({op:"hide"}).catch(function(){});};     // keep the keyboard from covering the site
  i.onblur=function(){setTimeout(function(){if(window.placeSite)window.placeSite();},350);};
  return h("div",{class:"ask"},[i,h("button",{class:"go",onclick:send},where==="sig"?"Send":"Ask")]);
}

PAGES.Signals=function(page){
  if(!logs.sig.length)say("sig","Type  key YOUR_TWELVE_DATA_KEY  once, then a pair such as EUR/USD, or scan. Type help for more.","mut");
  var file=h("input",{type:"file",accept:"image/*",style:"display:none",onchange:function(){
    var f=file.files[0];if(!f)return;var img=new Image();img.onload=function(){
      var s=Math.min(1,1600/Math.max(img.width,img.height)),c=h("canvas");c.width=img.width*s;c.height=img.height*s;c.getContext("2d").drawImage(img,0,0,c.width,c.height);
      claudeRead("sig",c.toDataURL("image/jpeg",0.9).split(",")[1],"image/jpeg","");URL.revokeObjectURL(img.src);file.value="";};
    img.src=URL.createObjectURL(f);}});
  page.append(logBox("sig","scroll"),file,h("div",{class:"bar"},h("button",{onclick:function(){file.click();}},"Screenshot")),askRow("sig"));
};

/* ---------- platform tabs ---------- */
function Platform(tag,name,url,canScreen){
  var P={tag:tag,name:name,url:url,canScreen:canScreen,auto:false,busy:false,plan:null,lastMinute:-1,next:0,cooldown:{},ui:null};
  P.watch=function(){return store.get("watch_"+tag,WATCH_DEFAULT);};
  P.checkScreen=function(){return canScreen&&store.get("screencheck",false);};
  P.status=function(t){P.statusText=t;if(P.ui&&P.ui.status.isConnected)P.ui.status.textContent=t;};
  P.buttons=function(){if(P.ui)P.ui.auto.textContent=P.plan?"Cancel":P.auto?"Auto: ON":"Auto: off";native({op:"awake",on:platforms.some(function(p){return p.auto||p.plan;})}).catch(function(){});};
  P.setAuto=function(on){P.auto=on;P.status(on?"Scanning...":"Auto stopped.");P.buttons();if(on){var d=new Date();P.lastMinute=d.getMinutes();P.scan();}};
  P.scan=async function(){
    if(P.busy)return;
    if(!store.get("keys","")){P.setAuto(false);return say(tag,"Save your Twelve Data key first:  key YOUR_KEY","dn");}
    var watch=P.watch();if(!watch.length){P.setAuto(false);return say(tag,"No pairs are ticked. Press Pairs.","dn");}
    var want=Math.min(store.get("batch",6),watch.length),ids=[];
    for(var k=0;k<watch.length&&ids.length<want;k++)ids.push(watch[(P.next+k)%watch.length]);
    P.next+=want;P.busy=true;var started=Date.now();
    try{
      P.status("Scanning "+ids.length+" pairs...");
      var res=await analyzeBatch(ids);if(!P.auto)return;
      var err=res.filter(function(r){return r.error;})[0];
      var found=res.filter(function(r){return !r.error&&!r.stale&&r.dir!=="WAIT"&&!(P.cooldown[r.id]>Date.now());});
      if(err&&!found.length)say(tag,err.sym+": "+err.error,"mut");
      found.sort(function(a,b){return a.grade.localeCompare(b.grade)||b.strength-a.strength;});
      var next=" Next scan at the start of the next minute.";
      if(!found.length)return P.status("No signal in "+res.length+" pairs."+next);
      for(var i=0;i<Math.min(2,found.length);i++){
        var higher=await higherTrend(found[i].id);if(!P.auto)return;
        if(higher!==found[i].dir){say(tag,found[i].sym+": skipped "+found[i].dir+", the 5-minute trend does not agree.","mut");continue;}
        P.cooldown[found[i].id]=Date.now()+300000;
        return P.prepare(found[i],Math.round((Date.now()-started)/1000));
      }
      P.status("5-minute trend disagreed."+next);
    }catch(e){var m=e.message||String(e);say(tag,"Scan: "+m,"dn");if(m.indexOf("API credits")>=0)P.setAuto(false);}
    finally{P.busy=false;}
  };
  P.alert=async function(title,text){
    native({op:"notify",title:title,text:text}).catch(function(){});
    var bad=await telegram("["+name.toUpperCase()+"]\n"+title+"\n"+text);if(bad)say(tag,bad,"dn");
  };
  P.prepare=function(r,secs){
    P.setAuto(false);
    var at=Math.floor((Date.now()+40000)/60000)*60000+60000;           // a fresh candle, 40 to 100 s ahead
    P.plan={r:r,at:at};P.buttons();
    var line="GET READY ("+name+"): "+r.sym+" "+r.dir+" ["+r.grade+"] at "+new Date(at).toTimeString().slice(0,5);
    say(tag,line+"  (found in "+secs+"s). Do not trade yet.",r.dir==="BUY"?"up big":"dn big");
    P.alert(line,"Do not trade yet. ENTER NOW or CANCELLED follows.");
  };
  P.confirm=async function(){
    var plan=P.plan;plan.confirming=true;
    var fresh=await analyze(plan.r.id),screen=null,why="";
    if(P.checkScreen()){try{screen=await P.readScreen();}catch(e){why=e.message||String(e);}}
    if(P.plan!==plan)return;
    P.plan=null;P.buttons();
    var ok=!fresh.error&&!fresh.stale&&fresh.dir===plan.r.dir&&(!P.checkScreen()||(screen&&screen.dir===plan.r.dir));
    var detail="Twelve Data: "+(fresh.error||(fresh.stale?"old data":fresh.dir))+(P.checkScreen()?" | Your chart: "+(screen?screen.dir:why):"");
    var label=plan.r.sym+" "+plan.r.dir;
    if(ok){
      say(tag,"ENTER NOW ("+name+"): "+label+"  "+new Date().toTimeString().slice(0,8),plan.r.dir==="BUY"?"up big":"dn big");
      update(function(u){u.trades.unshift({at:Date.now(),source:(tag==="mt5"?"MT5 ":"Olymp ")+plan.r.sym,dir:plan.r.dir,result:null});if(u.trades.length>1000)u.trades.pop();});
      P.alert("ENTER NOW: "+label,detail);
    }else{say(tag,"CANCELLED ("+name+"): "+label+". Do not trade. "+detail,"dn big");P.alert("CANCELLED: "+label,"Do not trade. "+detail);}
    P.status(ok?"ENTER NOW: "+label:"Cancelled: "+label);
    P.setAuto(true);
  };
  P.shot=function(){return native({op:"shot",name:tag});};
  P.readScreen=async function(){
    if(tab!==name)throw new Error("keep this tab open");
    var b64=await P.shot(),img=new Image();
    await new Promise(function(ok,no){img.onload=ok;img.onerror=no;img.src="data:image/jpeg;base64,"+b64;});
    var c=h("canvas");c.width=img.width;c.height=img.height;var g=c.getContext("2d");g.drawImage(img,0,0);
    var px=g.getImageData(0,0,c.width,c.height).data;
    var closes=E.screenCloses(px,c.width,{left:0,top:Math.round(c.height*0.08),right:Math.round(c.width*0.84),bottom:Math.round(c.height*0.9)});
    closes.pop();
    if(closes.length<50)throw new Error("only "+closes.length+" candles visible, zoom the chart out");
    return E.evaluate(closes);
  };
  return P;
}
var platforms=[Platform("olymp","Olymp Trade","https://olymptrade.com/platform",true),Platform("mt5","MetaTrader 5","https://trade.mql5.com/trade",false)];

function platformPage(P){return function(page){
  if(!logs[P.tag].length)say(P.tag,"Sign in on the "+P.name+" page (your details go to "+P.name+" only). Press Auto to scan your ticked pairs. Nector never places trades.","mut");
  var status=h("div",{class:"mut",style:"padding:0 10px"},P.statusText||"");
  var auto=h("button",{class:"go",onclick:function(){if(P.plan){P.plan=null;P.setAuto(false);}else P.setAuto(!P.auto);}});
  var bar=h("div",{class:"bar"},[auto,
    h("button",{onclick:function(){pickPairs(P);}},"Pairs"),
    h("button",{onclick:function(){mark("Won");}},"Won"),h("button",{onclick:function(){mark("Lost");}},"Lost"),
    h("button",{onclick:history},"History"),
    h("button",{onclick:async function(){
      try{if(store.get("claudekey",""))await claudeRead(P.tag,await P.shot(),"image/jpeg","This is "+P.name+".");
        else{var r=await P.readScreen();say(P.tag,"Chart on screen (1m): "+r.dir+"\n"+r.reasons.join("\n"),r.dir==="BUY"?"up":r.dir==="SELL"?"dn":"");}}
      catch(e){say(P.tag,e.message||String(e),"dn");}}},"Analyze chart"),
    h("button",{onclick:function(){native({op:"home",name:P.tag,url:P.url}).catch(function(){});}},"Home")]);
  if(P.tag==="mt5")bar.insertBefore(h("button",{onclick:mt5Lessons},"Lessons"),bar.firstChild);
  if(P.canScreen){var chk=h("button",{onclick:function(){store.set("screencheck",!store.get("screencheck",false));label();}});
    var label=function(){chk.textContent="Screen check: "+(store.get("screencheck",false)?"ON":"off");};label();bar.appendChild(chk);}
  var site=h("div",{id:"site"});
  P.ui={auto:auto,status:status};P.buttons();
  page.append(bar,status,site,logBox(P.tag,"sitelog"),askRow(P.tag));
  window.placeSite=function(){
    if(tab!==P.name||!site.isConnected||document.querySelector(".modal"))return;
    var r=site.getBoundingClientRect();
    native({op:"show",name:P.tag,url:P.url,x:r.left,y:r.top,w:r.width,h:r.height}).catch(function(){site.textContent=P.name+" opens here in the iPhone app.";});
  };
  setTimeout(window.placeSite,50);
  window.addEventListener("resize",window.placeSite);
  pageLeave=function(){window.removeEventListener("resize",window.placeSite);window.placeSite=null;native({op:"hide"}).catch(function(){});};
};}
platforms.forEach(function(P){PAGES[P.name]=platformPage(P);});
function mt5Lessons(){
  modal("MetaTrader 5 lessons",function(body){
    DATA.lessons.filter(function(l){return l.id>=57&&l.id<=64;}).forEach(function(l){
      body.append(h("button",{class:"item",onclick:function(){openLesson(l);}},(me().done.indexOf(l.id)>=0?"✓ ":"")+l.t));});
  });
}

function mark(result){
  var t=me().trades.filter(function(x){return !x.result;})[0];
  if(!t){alert("There is no open trade to mark.");return;}
  update(function(u){u.trades.filter(function(x){return !x.result;})[0].result=result;});alert(t.source+" "+t.dir+" marked "+result+".");
}
function history(){
  modal("Trade history",function(body){
    function draw(){
      body.textContent="";var T=me().trades,w=T.filter(function(x){return x.result==="Won";}).length,l=T.filter(function(x){return x.result==="Lost";}).length;
      body.append(h("div",{class:"card"},"Won "+w+"   Lost "+l+"   Open "+(T.length-w-l)+(w+l?"   Win rate "+Math.round(w*100/(w+l))+"%":"")));
      T.forEach(function(t,i){
        var set=function(v){update(function(u){if(v==="del")u.trades.splice(i,1);else u.trades[i].result=v;});draw();};
        body.append(h("div",{class:"card"},[h("div",{},new Date(t.at).toLocaleString()+"  "+t.source+"  "+t.dir+"  "+(t.result||"open")),
          h("div",{class:"row"},[h("button",{onclick:function(){set("Won");}},"Won"),h("button",{onclick:function(){set("Lost");}},"Lost"),h("button",{onclick:function(){set(null);}},"Clear"),h("button",{class:"bad",onclick:function(){set("del");}},"Delete")])]));
      });
    }
    draw();
  });
}
function pickPairs(P){
  modal("Pairs to scan",function(body){
    body.append(h("p",{class:"mut"},"A free key allows 8 pairs a minute. Six are scanned at a time."));
    E.ALL.filter(E.supported).forEach(function(i){
      var c=h("input",{type:"checkbox",onchange:function(){var w=P.watch().filter(function(x){return x!==i.id;});if(c.checked)w.push(i.id);store.set("watch_"+P.tag,w);}});
      c.checked=P.watch().indexOf(i.id)>=0;body.append(h("label",{class:"check"},[c,h("span",{},i.id+"  "+i.name)]));
    });
  });
}

setInterval(function(){
  if(!user)return;
  var d=new Date();
  platforms.forEach(function(P){
    if(P.plan){var left=Math.ceil((P.plan.at-Date.now())/1000);
      if(left>0)P.status("Get ready: "+P.plan.r.sym+" "+P.plan.r.dir+" in "+left+"s");
      else if(!P.plan.confirming){
        if(left<-20){say(P.tag,"CANCELLED: the entry time passed while Nector was not open.","dn");P.plan=null;P.setAuto(true);}
        else P.confirm();
      }
    }else if(P.auto&&d.getSeconds()>=2&&d.getMinutes()!==P.lastMinute&&!P.busy){P.lastMinute=d.getMinutes();P.scan();}
  });
},1000);
window.stopScans=function(){platforms.forEach(function(P){P.auto=false;P.plan=null;P.buttons();});logs.sig=[];logs.olymp=[];logs.mt5=[];chatTurns=[];};
function startup(){
  var a=store.get("auto","olymp"),P=platforms.filter(function(p){return p.tag===a;})[0];
  if(P&&store.get("keys","")){tab=P.name;render();P.setAuto(true);}else render();
}
render();
