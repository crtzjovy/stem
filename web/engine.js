/* Markets, signal rules, key rotation and screen candle reader - ported from the Windows app. */
(function(root){
"use strict";
var USD={USD:1,EUR:1.085,GBP:1.27,JPY:1/150,CHF:1.13,AUD:0.66,CAD:0.73,NZD:0.60};
var NAMES={USD:"US Dollar",EUR:"Euro",GBP:"British Pound",JPY:"Japanese Yen",CHF:"Swiss Franc",AUD:"Australian Dollar",CAD:"Canadian Dollar",NZD:"New Zealand Dollar"};
var ALL=[];
function fx(s,g){var b=s.slice(0,3),q=s.slice(3);ALL.push({id:s,name:NAMES[b]+" / "+NAMES[q],group:g,pip:q==="JPY"?0.01:0.0001,contract:100000,price:USD[b]/USD[q],q:USD[q]});}
"EURUSD GBPUSD USDJPY USDCHF AUDUSD USDCAD NZDUSD".split(" ").forEach(function(s){fx(s,"Major pairs");});
("EURGBP EURJPY EURCHF EURAUD EURCAD EURNZD GBPJPY GBPCHF GBPAUD GBPCAD GBPNZD AUDJPY AUDNZD AUDCAD AUDCHF CADJPY CADCHF CHFJPY NZDJPY NZDCAD NZDCHF").split(" ").forEach(function(s){fx(s,"Minor pairs (crosses)");});
[["USDZAR","South African Rand",18],["USDMXN","Mexican Peso",17.5],["USDTRY","Turkish Lira",35],["USDSEK","Swedish Krona",10.5],["USDNOK","Norwegian Krone",10.8],["USDSGD","Singapore Dollar",1.34],["USDPLN","Polish Zloty",4],["USDHKD","Hong Kong Dollar",7.8],["USDCNH","Offshore Yuan",7.2]].forEach(function(e){ALL.push({id:e[0],name:"US Dollar / "+e[1],group:"Exotic pairs",pip:0.0001,contract:100000,price:e[2],q:1/e[2]});});
var G="Oil, indices, crypto";
[["XAUUSD","Gold (100 oz per lot)","Gold and silver",0.1,100,4000],["XAGUSD","Silver (5,000 oz per lot)","Gold and silver",0.01,5000,50],["USOIL","US Crude Oil (1,000 bbl per lot)",G,0.01,1000,60],["US30","Dow Jones 30",G,1,1,47000],["US500","S&P 500",G,1,1,6800],["NAS100","Nasdaq 100",G,1,1,25000],["BTCUSD","Bitcoin",G,1,1,90000],["ETHUSD","Ethereum",G,1,1,3000]].forEach(function(o){ALL.push({id:o[0],name:o[1],group:o[2],pip:o[3],contract:o[4],price:o[5],q:1});});

function supported(i){return i.group!==G||i.id==="BTCUSD"||i.id==="ETHUSD";}
function byId(id){return ALL.filter(function(i){return i.id===id;})[0];}
function symbol(id){return id.slice(0,3)+"/"+id.slice(3,6);}
function findPairs(text){
  var t=text.toUpperCase().replace(/[^A-Z0-9]/g,"");
  t=t.replace(/EURO/g,"EUR").replace(/POUND/g,"GBP").replace(/YEN/g,"JPY").replace(/FRANC/g,"CHF").replace(/BITCOIN/g,"BTCUSD").replace(/ETHEREUM/g,"ETHUSD").replace(/SILVER/g,"XAGUSD").replace(/GOLD/g,"XAUUSD");
  if(t.indexOf("BTCUSD")<0)t=t.replace(/BTC/g,"BTCUSD");
  if(t.indexOf("ETHUSD")<0)t=t.replace(/ETH/g,"ETHUSD");
  return ALL.filter(function(i){return supported(i)&&t.indexOf(i.id)>=0;}).sort(function(a,b){return t.indexOf(a.id)-t.indexOf(b.id);});
}

function ema(v,n){var r=[v[0]],k=2/(n+1);for(var i=1;i<v.length;i++)r[i]=v[i]*k+r[i-1]*(1-k);return r;}
function rsi(c,n){var g=0,l=0,i,d;for(i=1;i<=n;i++){d=c[i]-c[i-1];if(d>0)g+=d;else l-=d;}g/=n;l/=n;
  for(i=n+1;i<c.length;i++){d=c[i]-c[i-1];g=(g*(n-1)+(d>0?d:0))/n;l=(l*(n-1)+(d<0?-d:0))/n;}
  return l===0?100:100-100/(1+g/l);}

/* the seven strict checks; needs at least 50 closes */
function evaluate(c){
  var n=c.length,e9=ema(c,9),e21=ema(c,21),e50=ema(c,50),price=c[n-1],i;
  var e12=ema(c,12),e26=ema(c,26),macd=c.map(function(_,k){return e12[k]-e26[k];}),sig=ema(macd,9);
  var h=macd[n-1]-sig[n-1],hp=macd[n-2]-sig[n-2],r=rsi(c,14),mean=0,sq=0,path=0;
  for(i=n-20;i<n;i++)mean+=c[i];mean/=20;
  for(i=n-20;i<n;i++)sq+=(c[i]-mean)*(c[i]-mean);
  var sd=Math.sqrt(sq/20),pb=sd>0?(price-(mean-2*sd))/(4*sd):0.5;
  for(i=n-20;i<n;i++)path+=Math.abs(c[i]-c[i-1]);
  var er=path>0?Math.abs(c[n-1]-c[n-21])/path:0;
  var up=[e9[n-1]>e21[n-1]&&e21[n-1]>e50[n-1], e21[n-1]>e21[n-4]&&e50[n-1]>=e50[n-4]&&price>e21[n-1], h>0&&h>hp, r>=50&&r<=68, pb>0.5&&pb<0.92, er>=0.30, c[n-1]>c[n-2]&&c[n-2]>c[n-3]];
  var dn=[e9[n-1]<e21[n-1]&&e21[n-1]<e50[n-1], e21[n-1]<e21[n-4]&&e50[n-1]<=e50[n-4]&&price<e21[n-1], h<0&&h<hp, r<=50&&r>=32, pb<0.5&&pb>0.08, er>=0.30, c[n-1]<c[n-2]&&c[n-2]<c[n-3]];
  var name=["Trend order","Trend slope","MACD momentum","RSI room","Bollinger room","Trend strength","Candle follow-through"];
  var bull=up.filter(Boolean).length,bear=dn.filter(Boolean).length;
  var coreUp=up[0]&&up[1]&&up[2]&&up[5],coreDn=dn[0]&&dn[1]&&dn[2]&&dn[5];
  var buy=bull===7||(bull===6&&coreUp),sell=bear===7||(bear===6&&coreDn);
  var res={dir:buy?"BUY":sell?"SELL":"WAIT",grade:buy?(bull===7?"A":"B"):sell?(bear===7?"A":"B"):"",score:bull-bear,strength:er,reasons:[]};
  var lean=bull>=bear;
  for(i=0;i<7;i++){var ok=(buy||(!sell&&lean))?up[i]:dn[i];res.reasons.push((ok?"+1  ":" 0  ")+name[i]+(i===3?" (RSI "+r.toFixed(0)+")":i===5?" (efficiency "+er.toFixed(2)+")":""));}
  if(res.dir==="WAIT")res.reasons.push(" -  WAIT: only "+Math.max(bull,bear)+" of 7 checks agree.");
  return res;
}

/* ---- several Twelve Data keys, used in turn ---- */
var resting={},turn=0;
function splitKeys(t){var o=[];String(t||"").split(/[\s,;]+/).forEach(function(k){if(k&&o.indexOf(k)<0)o.push(k);});return o;}
function mustRest(body,now){
  var j;try{j=JSON.parse(body);}catch(e){return 0;}
  if(!j)return 0;
  var code=String(j.code),m=String(j.message||"").toLowerCase();
  if(code==="401")return now+3600000;
  if(code!=="429")return 0;
  if(m.indexOf("for the day")>=0||m.indexOf("daily")>=0){var d=new Date(now);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1);}
  return (Math.floor(now/60000)+1)*60000;
}
/* get(url) -> Promise of body text */
async function withKeys(url,keyText,get){
  var keys=splitKeys(keyText),ready=keys.filter(function(k){return !(resting[k]>Date.now());}),start=turn++;
  for(var n=0;n<ready.length;n++){
    var k=ready[(start+n)%ready.length];
    var body=await get(url+"&apikey="+encodeURIComponent(k));
    var until=mustRest(body,Date.now());
    if(!until)return body;
    resting[k]=until;
  }
  var soon=Math.min.apply(null,keys.map(function(k){return resting[k]||Infinity;}));
  throw new Error(soon<=Date.now()+120000?"All Twelve Data keys are busy for this minute. Trying again shortly."
    :"No Twelve Data key has API credits left (or the keys were refused). Type  keys  to check.");
}

/* candle closes from screen pixels (green / red candles) */
function screenCloses(px,width,area){
  var closes=[],widths=[],tops=[],bottoms=[],colour=0;
  var med=function(a){a.sort(function(x,y){return x-y;});return a[a.length>>1];};
  for(var x=area.left;x<=area.right;x++){
    var g=0,r=0,gt=0,gb=0,rt=0,rb=0;
    for(var y=area.top;x<area.right&&y<area.bottom;y++){
      var o=(y*width+x)*4,R=px[o],Gr=px[o+1],B=px[o+2];
      if(Gr>130&&R<110&&B<160){if(g++===0)gt=y;gb=y;}
      else if(R>180&&Gr<130&&B<150){if(r++===0)rt=y;rb=y;}
    }
    var now=g===0&&r===0?0:g>=r?1:-1;
    if(now!==colour&&colour!==0){
      if(tops.length>=2&&tops.length<=40){var w=tops.length;closes.push(-(colour===1?med(tops):med(bottoms)));widths.push(w);}
      tops=[];bottoms=[];
    }
    colour=now;
    if(now!==0){tops.push(now===1?gt:rt);bottoms.push(now===1?gb:rb);}
  }
  if(!widths.length)return closes;
  var usual=med(widths.slice());
  return closes.filter(function(_,i){return widths[i]>=usual*0.5&&widths[i]<=usual*1.7;});
}

var E={ALL:ALL,supported:supported,byId:byId,symbol:symbol,findPairs:findPairs,evaluate:evaluate,splitKeys:splitKeys,withKeys:withKeys,mustRest:mustRest,resting:resting,screenCloses:screenCloses};
if(typeof module!=="undefined")module.exports=E;else root.E=E;
})(this);
