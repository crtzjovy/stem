/* Shell, login, learn, quiz, calculator, trade, profile. */
"use strict";
var $=function(s,el){return (el||document).querySelector(s);};
function h(tag,attrs,kids){var e=document.createElement(tag);for(var k in attrs||{}){if(k.slice(0,2)==="on")e[k]=attrs[k];else if(k==="class")e.className=attrs[k];else e.setAttribute(k,attrs[k]);}
  [].concat(kids==null?[]:kids).forEach(function(c){e.appendChild(typeof c==="object"?c:document.createTextNode(c));});return e;}
function native(msg){var w=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.n;return w?w.postMessage(msg):Promise.reject(new Error("only works in the iPhone app"));}
var store={get:function(k,d){try{var v=localStorage.getItem("nx."+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  set:function(k,v){try{localStorage.setItem("nx."+k,JSON.stringify(v));}catch(e){alert("Could not save: "+e.message);}}};

var user=null,tab="Learn",pageLeave=null;
var TABS=["Learn","Quiz","Calculator","Trade","Signals","Olymp Trade","MetaTrader 5","Profile"];
var PAGES={};
function me(){var u=store.get("users",{})[user];return u;}
function update(fn){var all=store.get("users",{});fn(all[user]);store.set("users",all);}

function render(){
  if(pageLeave){pageLeave();pageLeave=null;}
  var app=$("#app");app.textContent="";
  var page=h("div",{id:"page"});app.appendChild(page);
  if(!user){login(page);return;}
  var nav=h("nav",{},TABS.map(function(t){return h("button",{class:t===tab?"on":"",onclick:function(){tab=t;render();}},t);}));
  app.appendChild(nav);
  var on=$("nav .on");if(on)on.scrollIntoView({inline:"center",block:"nearest"});
  PAGES[tab](page);
}

/* ---------- login ---------- */
var failures=0,blockedUntil=0;
function login(page){
  var creating=false,box=h("div",{class:"scroll"});page.appendChild(box);
  box.innerHTML='<svg class="lamp" viewBox="0 0 220 210"><ellipse class="glow" cx="100" cy="150" rx="100" ry="55" fill="#2ec4a0" opacity=".18"/><path d="M70 190L55 130L105 75" stroke="#3a4658" stroke-width="7" fill="none"/><ellipse cx="80" cy="192" rx="42" ry="10" fill="#2a313c"/><path d="M55 92Q75 35 135 45L160 62Z" fill="#2a313c"/><ellipse class="glow" cx="108" cy="78" rx="52" ry="9" transform="rotate(-18 108 78)" fill="#cdffe6"/><g class="cord" id="cord"><path d="M150 72V150" stroke="#c8aa46" stroke-width="2"/><circle cx="150" cy="156" r="18" fill="transparent"/><circle cx="150" cy="154" r="7" fill="#d6aa3c"/></g></svg><h1 style="text-align:center">Nector</h1><p class="mut" id="hint" style="text-align:center">Pull the lamp\'s cord to log in</p><div id="card" class="card"></div>';
  $("#cord",box).onclick=function(){box.classList.toggle("lit");};
  var card=$("#card",box);
  function draw(){
    card.textContent="";
    var name=h("input",{placeholder:"Name",autocomplete:"name"}),mail=h("input",{placeholder:"Email",type:"email",autocapitalize:"off"}),
        pw=h("input",{placeholder:"Password (8+ characters)",type:"password"}),err=h("div",{class:"dn"});
    async function submit(){
      err.textContent="";
      try{
        var users=store.get("users",{}),e=mail.value.trim().toLowerCase();
        if(creating){
          if(!name.value.trim())throw new Error("Enter your name.");
          if(!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(e))throw new Error("Enter a valid email address.");
          if(pw.value.length<8)throw new Error("Password must be at least 8 characters.");
          if(users[e])throw new Error("An account with this email already exists.");
          var salt=Array.from(crypto.getRandomValues(new Uint8Array(16))).join("-");
          users[e]={name:name.value.trim(),salt:salt,hash:await native({op:"hash",password:pw.value,salt:salt}),done:[],checks:[],best:0,trades:[]};
          store.set("users",users);
        }else{
          if(Date.now()<blockedUntil)throw new Error("Too many attempts. Wait a few seconds.");
          if(!users[e]||await native({op:"hash",password:pw.value,salt:users[e].salt})!==users[e].hash){
            if(++failures>=5){blockedUntil=Date.now()+30000;failures=0;}
            throw new Error("Wrong email or password.");
          }
          failures=0;
        }
        user=e;tab="Learn";startup();
      }catch(x){err.textContent=x.message||x;}
    }
    card.append(h("div",{class:"big"},creating?"Create your account":"Welcome back"));
    if(creating)card.append(h("div",{class:"row"},name));
    card.append(h("div",{class:"row"},mail),h("div",{class:"row"},pw),err,
      h("div",{class:"row"},h("button",{class:"go item",onclick:submit},creating?"Create account":"Log in")),
      h("button",{class:"item",onclick:function(){creating=!creating;draw();}},creating?"Already have an account? Log in":"New here? Create an account"),
      h("div",{class:"mut"},"Education only, not financial advice."));
  }
  draw();
}

/* ---------- modal ---------- */
function modal(title,build){
  var body=h("div",{class:"scroll"}),m=h("div",{class:"modal"},[h("div",{class:"bar"},[h("button",{onclick:close},"‹ Back"),h("div",{class:"big"},title)]),body]);
  function close(){m.remove();if(window.placeSite)window.placeSite();}
  document.body.appendChild(m);native({op:"hide"}).catch(function(){});build(body,close);
}

/* ---------- learn ---------- */
var learnMode="lessons";
PAGES.Learn=function(page){
  var box=h("div",{class:"scroll"});page.appendChild(box);
  var u=me();
  box.append(h("div",{class:"row"},["lessons","practical"].map(function(m){return h("button",{class:learnMode===m?"go":"",onclick:function(){learnMode=m;render();}},m==="lessons"?"Lessons ("+DATA.lessons.length+")":"Practical ("+DATA.practical.length+")");})));
  if(learnMode==="lessons")DATA.lessons.forEach(function(l){box.append(h("button",{class:"item",onclick:function(){openLesson(l);}},(u.done.indexOf(l.id)>=0?"✓ ":"")+l.t));});
  else DATA.practical.forEach(function(p){var all=p.checks.every(function(_,i){return me().checks.indexOf(p.id+"."+i)>=0;});
    box.append(h("button",{class:"item",onclick:function(){openPractical(p);}},(all?"✓ ":"")+p.t+"  ("+p.level+", "+p.mins+" min)"));});
};
function openLesson(l){
  modal(l.t,function(body,close){
    var m=body.parentNode;body.remove();
    var read=h("button",{onclick:function(){update(function(u){var i=u.done.indexOf(l.id);if(i<0)u.done.push(l.id);else u.done.splice(i,1);});label();render();}});
    function label(){read.textContent=me().done.indexOf(l.id)>=0?"✓ Read (undo)":"Mark as read";}
    label();
    m.append(h("div",{class:"frame"},h("iframe",{src:"lesson_viewer.html#"+l.id})),
      h("div",{class:"ask"},[h("button",{class:"go",onclick:function(){var q=DATA.questions.filter(function(x){return x.l===l.id;});
        if(!q.length){alert("There are no quiz questions for this lesson.");return;}modal("Quiz",function(b){quiz(b,q,false);});}},"Lesson quiz"),read]));
  });
}
function openPractical(p){
  modal(p.t,function(body){
    body.append(h("p",{},p.goal),h("ol",{},p.steps.map(function(s){return h("li",{},s);})),h("div",{class:"card"},p.example),h("div",{class:"big"},"Check yourself"));
    p.checks.forEach(function(c,i){var key=p.id+"."+i,box=h("input",{type:"checkbox",onchange:function(){update(function(u){u.checks=u.checks.filter(function(k){return k!==key;});if(box.checked)u.checks.push(key);});render();}});
      box.checked=me().checks.indexOf(key)>=0;body.append(h("label",{class:"check"},[box,h("span",{},c)]));});
    if(TABS.indexOf(p.tab)>=0)body.append(h("button",{class:"go",onclick:function(){body.parentNode.remove();tab=p.tab;render();}},"Open "+p.tab));
  });
}

/* ---------- quiz ---------- */
function quiz(box,qs,full){
  var n=0,score=0,pick=-1;
  function draw(){
    box.textContent="";
    if(n>=qs.length){box.append(h("div",{class:"big up"},score+" / "+qs.length));if(full)box.append(h("p",{class:"mut"},"Best full test: "+me().best+"%"));
      box.append(h("button",{class:"go",onclick:function(){n=0;score=0;pick=-1;draw();}},"Retake"));return;}
    var q=qs[n];
    box.append(h("div",{class:"mut"},"Question "+(n+1)+" of "+qs.length),h("p",{class:"big"},q.q));
    q.o.forEach(function(o,i){var b=h("button",{class:"item",onclick:function(){if(pick>=0)return;pick=i;if(i===q.a)score++;draw();}},"ABC"[i]+".  "+o);
      if(pick>=0&&i===q.a)b.style.background="#18604a";else if(pick===i)b.style.background="#5a2a30";box.append(b);});
    if(pick>=0)box.append(h("button",{class:"go",onclick:function(){n++;pick=-1;if(n>=qs.length&&full)update(function(u){u.best=Math.max(u.best,Math.floor(score*100/qs.length));});draw();}},"Next"));
  }
  draw();
}
PAGES.Quiz=function(page){var box=h("div",{class:"scroll"});page.appendChild(box);quiz(box,DATA.questions,true);};

/* ---------- calculator ---------- */
PAGES.Calculator=function(page){
  var box=h("div",{class:"scroll"});page.appendChild(box);
  var sel=h("select",{},E.ALL.map(function(i){return h("option",{value:i.id},i.id+"  "+i.name);}));
  var f={},o={};
  function field(k,label,v){f[k]=h("input",{inputmode:"decimal",oninput:calc});f[k].value=v;var t=h("span",{},label);f[k].lab=t;return h("label",{class:"f"},[t,f[k]]);}
  function out(k,label){o[k]=h("b",{class:"up"});return h("label",{class:"f"},[h("span",{},label),o[k]]);}
  box.append(h("div",{class:"card"},[sel,field("price","Price (edit to the live price)",""),field("q","1 quote unit in USD",""),h("div",{class:"mut"},"Starting prices are rough. Enter the current price and rate, and check your broker's contract size.")]),
    h("div",{class:"card"},[field("pips","Move in pips","20"),field("lots","Lots","0.10"),field("lev","Leverage 1:","100"),out("pv","Value of 1 pip per lot"),out("pl","Profit or loss"),out("mg","Margin needed")]),
    h("div",{class:"card"},[field("bal","Account balance ($)","10000"),field("risk","Risk per trade (%)","1"),field("stop","Stop loss in pips","20"),out("rm","Money at risk"),out("lot","Lot size")]));
  function num(k){return parseFloat(String(f[k].value).replace(",","."))||0;}
  function money(v){return "$"+v.toFixed(2);}
  function load(){var i=E.byId(sel.value);f.price.value=i.price<10?i.price.toFixed(4):i.price<1000?i.price.toFixed(2):i.price.toFixed(0);f.q.value=i.q.toFixed(5);
    var unit=i.group==="Oil, indices, crypto"&&i.id!=="USOIL"?"points":"pips";f.pips.lab.textContent="Move in "+unit;f.stop.lab.textContent="Stop loss in "+unit;calc();}
  function calc(){var i=E.byId(sel.value),pv=i.pip*i.contract*num("q"),risk=num("bal")*num("risk")/100,d=num("stop")*pv;
    o.pv.textContent=money(pv);o.pl.textContent=money(pv*num("lots")*num("pips"));o.mg.textContent=money(num("lots")*i.contract*num("price")*num("q")/Math.max(num("lev"),1));
    o.rm.textContent=money(risk);o.lot.textContent=(d>0?risk/d:0).toFixed(2);}
  sel.onchange=load;load();
};

/* ---------- practice terminal ---------- */
PAGES.Trade=function(page){
  try{var k=E.splitKeys(store.get("keys",""))[0];if(k&&!localStorage.getItem("pipdesk-key"))localStorage.setItem("pipdesk-key",k);}catch(e){}
  page.appendChild(h("div",{class:"frame"},h("iframe",{src:"terminal.html"})));
};

/* ---------- profile ---------- */
PAGES.Profile=function(page){
  var box=h("div",{class:"scroll"});page.appendChild(box);
  var u=me(),pd=DATA.practical.filter(function(p){return p.checks.every(function(_,i){return u.checks.indexOf(p.id+"."+i)>=0;});}).length;
  box.append(h("div",{class:"card"},[h("div",{class:"big"},u.name),h("div",{class:"mut"},user)]));
  [["Lessons read",u.done.length+" / "+DATA.lessons.length],["Practical done",pd+" / "+DATA.practical.length],["Best full test",u.best+"%"]].forEach(function(s){box.append(h("div",{class:"card"},[h("div",{class:"mut"},s[0]),h("div",{class:"big"},s[1])]));});
  function setting(label,key,def,type){var i=h("input",{type:type||"text",autocapitalize:"off",autocorrect:"off",onchange:function(){store.set(key,i.value.trim());}});i.value=store.get(key,def);return h("div",{},[h("div",{class:"mut"},label),i]);}
  var auto=h("select",{onchange:function(){store.set("auto",auto.value);}},[["olymp","Olymp Trade"],["mt5","MetaTrader 5"],["off","Do not auto-scan"]].map(function(a){return h("option",{value:a[0]},a[1]);}));
  auto.value=store.get("auto","olymp");
  box.append(h("div",{class:"card"},[h("div",{class:"big"},"Settings"),setting("Worker address (chat)","workerUrl","https://nector-bot.kyombogen.workers.dev"),
    setting("Worker key (same as APP_SECRET)","workerKey","","password"),h("div",{class:"mut"},"Scan automatically when the app opens"),auto]));
  box.append(h("div",{class:"row"},[h("button",{onclick:function(){logout();}},"Log out"),h("button",{class:"bad",onclick:function(){
    if(!confirm("Delete this account and all its progress from this phone?"))return;var all=store.get("users",{});delete all[user];store.set("users",all);logout();}},"Delete account and data")]));
};
function logout(){if(window.stopScans)window.stopScans();native({op:"hide"}).catch(function(){});user=null;render();}
