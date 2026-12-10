/* 妆奁 · 面膜 v9 — 封面流 + 叠放，专门记录面膜 */
(function(){
"use strict";
var BR = window.BRANDS || [];
var $ = function(id){ return document.getElementById(id); };
var KEY = "zl-mask-v9";

/* ---------- 记录：库存 + 敷过的日期 ---------- */
var db = (function(){ try{ return JSON.parse(localStorage.getItem(KEY)) || {}; }catch(e){ return {}; } })();
db.stock = db.stock || {}; db.log = db.log || [];
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(db)); }catch(e){} }
function hash(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619);} return h>>>0; }
function pid(b,p){ return b.id+"/"+p.slug; }
function stock(b,p){ var k=pid(b,p); if(db.stock[k]==null) db.stock[k] = hash(k)%4 ? (hash(k)%9) : 0; return db.stock[k]; }
function brandStock(b){ return b.products.reduce(function(n,p){ return n+stock(b,p); },0); }
function lastUsed(k){ for(var i=db.log.length-1;i>=0;i--) if(db.log[i].k===k) return db.log[i].t; return null; }
function ago(t){ var d=Math.floor((Date.now()-t)/864e5); return d<=0?"今天":d===1?"昨天":d+"天前"; }

/* ---------- 颜色 ---------- */
function rgb(h){ h=h.replace("#",""); var n=parseInt(h,16); return [n>>16&255,n>>8&255,n&255]; }
function lum(h){ var c=rgb(h).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}); return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
function mix(a,b,t){ var x=rgb(a),y=rgb(b); return "#"+x.map(function(v,i){ return Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0"); }).join(""); }
function vars(b,idx){
  var c0=b.colors[0], c1=b.colors[1]||c0;
  if(idx!=null){ // 单品封面：同一品牌里每款换一点色调，像同一张专辑的不同单曲
    var t=(idx%4)/6; c0 = idx%2 ? mix(c0,c1,.5+t) : mix(c0,"#000000",t*.6);
  }
  var ink = lum(c0) > .45 ? "#111" : "#fff";
  return "--c0:"+c0+";--c1:"+mix(c1,"#ffffff",.15)+";--c0d:"+mix(c0,"#000000",.35)+";--ink:"+ink;
}
function esc(s){ return String(s==null?"":s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
function shortName(n){ return String(n).replace(/（.*?）|\(.*?\)/g,"").replace(/面膜$/,"").trim() || n; }

function brandCover(b){
  var p = b.products[b.hero||0];
  return '<div class="cover brand" style="'+vars(b)+'"><div class="bg"></div>'+
    '<span class="tag">'+b.products.length+' 款</span>'+
    '<img class="prod" src="'+p.thumb.replace("-t.webp",".webp")+'" alt="" loading="lazy" draggable="false">'+
    '<div class="t"><b>'+esc(b.cn)+'</b><i>'+esc(b.en)+'</i></div></div>';
}
function cutSrc(p,thumb){ return p.img.replace(".webp", thumb ? "-cut-t.webp" : "-cut.webp"); }
function prodCover(b,p,i,thumb){
  // 真实外轮廓：抠图 + 几层错开的“厚度”做出立体感
  var src=cutSrc(p,thumb), layers="";
  for(var k=6;k>=1;k--) layers+='<img class="edge" src="'+src+'" alt="" draggable="false" style="transform:translate('+(k*.9)+'px,'+(-k*.55)+'px)">';
  return '<div class="shape">'+layers+'<img class="front" src="'+src+'" alt="" draggable="false" loading="lazy"></div>';
}
/* ---------- 状态 ---------- */
var mode = "flow", brand = null, items = [], pos = 0, target = 0, S = 0;

function build(){
  items = brand ? brand.products.map(function(p,i){ return {b:brand,p:p,i:i}; }) : BR.map(function(b){ return {b:b}; });
  $("title").textContent = brand ? brand.cn : "我的面膜";
  $("back").hidden = !brand;
  $("stackHint").textContent = brand ? "轻点一款，记一笔今天敷了它。" : "以封面呈现你的面膜，轻点一张开始。";
  buildFlow(); buildStack();
}

/* ---------- 封面流 ---------- */
var track = $("flowTrack"), nodes = [];
function size(){ var w=innerWidth, h=innerHeight; S = Math.round(Math.min(w*0.64, h*0.44, 440)); }
function buildFlow(){
  size();
  track.innerHTML = items.map(function(it,i){
    return '<div class="fi'+(it.p?' is-prod':'')+'" data-i="'+i+'" style="--s:'+S+'px">'+(it.p?prodCover(it.b,it.p,it.i,true):brandCover(it.b))+'<div class="shade"></div></div>';
  }).join("");
  nodes = [].slice.call(track.children);
  pos = target = 0; render(); caption();
}
function render(){
  for(var i=0;i<nodes.length;i++){
    var d=i-pos, a=Math.abs(d), sg=d<0?-1:1, n=Math.min(a,1);
    if(a>9){ nodes[i].style.visibility="hidden"; continue; }
    nodes[i].style.visibility="";
    var x = sg*(n*S*0.52 + Math.max(a-1,0)*S*0.13);
    var z = -n*S*0.4;
    var r = -sg*n*68;
    nodes[i].style.transform = "translate3d("+x+"px,0,"+z+"px) rotateY("+r+"deg)";
    nodes[i].style.zIndex = 1000-Math.round(a*10);
    nodes[i].lastChild.style.opacity = Math.min(a*0.18,0.55);
  }
}
var raf=0;
function animate(){
  var diff=target-pos;
  if(Math.abs(diff)<0.001){ pos=target; render(); raf=0; caption(); return; }
  pos += diff*0.16; render(); raf=requestAnimationFrame(animate);
}
function go(t){ target=Math.max(0,Math.min(items.length-1,t)); if(!raf) raf=requestAnimationFrame(animate); caption(); }
function caption(){
  var it=items[Math.round(target)]; if(!it) return;
  if(it.p){
    var k=pid(it.b,it.p), l=lastUsed(k), s=stock(it.b,it.p);
    $("capMain").textContent = it.p.cn;
    $("capSub").textContent = s+" 片在库" + (l?" · 上次 "+ago(l):"") ;
  }else{
    $("capMain").textContent = it.b.cn+" "+it.b.en;
    $("capSub").textContent = it.b.products.length+" 款 · 共 "+brandStock(it.b)+" 片在库";
  }
}
// 拖动
(function(){
  var el=$("flow"), x0=null, p0=0, moved=false, t0=0, lastX=0, v=0;
  el.addEventListener("pointerdown",function(e){ x0=lastX=e.clientX; p0=target; moved=false; t0=performance.now(); v=0; });
  el.addEventListener("pointermove",function(e){
    if(x0==null) return; var dx=e.clientX-x0; if(Math.abs(dx)>6) moved=true;
    var now=performance.now(); v = (e.clientX-lastX)/Math.max(1,now-t0); t0=now; lastX=e.clientX;
    target = Math.max(-.4,Math.min(items.length-.6, p0 - dx/(S*0.45)));
    pos = target; render(); caption();
  });
  function up(e){
    if(x0==null) return; x0=null;
    if(!moved){
      var f=e.target.closest&&e.target.closest(".fi"); if(!f) return;
      var i=+f.dataset.i; if(i===Math.round(target)) tap(i); else go(i); return;
    }
    go(Math.round(target - v*6));
  }
  el.addEventListener("pointerup",up); el.addEventListener("pointercancel",up);
  addEventListener("keydown",function(e){ if(mode!=="flow"||sheetOpen) return; if(e.key==="ArrowRight") go(Math.round(target)+1); if(e.key==="ArrowLeft") go(Math.round(target)-1); });
  el.addEventListener("wheel",function(e){ e.preventDefault(); go(Math.round(target + Math.sign(e.deltaX||e.deltaY))); },{passive:false});
})();

/* ---------- 叠放 ---------- */
var stackEl=$("stack"), list=$("stackList"), slabs=[];
function buildStack(){
  var W = Math.round(Math.min(innerWidth*0.82, 440));
  list.innerHTML = items.map(function(it,i){
    var b=it.b, c0=b.colors[0], sp=it.p? mix(c0,"#000000",.35) : c0;
    var ink = lum(sp)>.45?"#111":"#fff";
    var main = it.p ? shortName(it.p.cn) : b.cn, sub = it.p ? stock(b,it.p)+" 片" : b.en;
    return '<div class="si" data-i="'+i+'" style="--w:'+W+'px"><div class="slab">'+
      '<div class="spine'+(it.p?' light':'')+'" style="--sp:'+sp+';--spink:'+ink+'"><b>'+esc(main)+'</b><span>'+esc(sub)+'</span></div>'+
      '<div class="face">'+(it.p?prodCover(b,it.p,it.i,true):brandCover(b))+'</div></div></div>';
  }).join("") + '<div class="stack-fade"></div>';
  slabs=[].slice.call(list.querySelectorAll(".slab"));
  stackEl.scrollTop=0; stackFrame();
}
function stackFrame(){
  var H=innerHeight;
  for(var i=0;i<slabs.length;i++){
    var r=slabs[i].parentNode.getBoundingClientRect();
    var t=Math.max(-.2,Math.min(1.2,r.top/H));       // 0 顶部 → 1 底部
    var face = -90 + (1-t)*125 - 20;                  // 顶部翻开看得到封面，越往下越扁
    face = Math.max(-170,Math.min(15,face));
    slabs[i].lastChild.style.transform="rotateX("+face+"deg)";
    slabs[i].style.opacity = t>1.05?0:1;
  }
  $("stackHint").style.opacity = stackEl.scrollTop>40?0:1;
}
var sraf=0; stackEl.addEventListener("scroll",function(){ if(!sraf) sraf=requestAnimationFrame(function(){ sraf=0; stackFrame(); }); },{passive:true});
list.addEventListener("click",function(e){ var s=e.target.closest(".si"); if(s) tap(+s.dataset.i); });

/* ---------- 点开 ---------- */
function tap(i){
  var it=items[i];
  if(!it.p){ brand=it.b; build(); return; }
  openSheet(it.b,it.p);
}
$("back").onclick=function(){ var from=brand; brand=null; build(); var k=BR.indexOf(from); if(k>=0){ pos=target=k; render(); caption(); } };

/* ---------- 详情 / 记录 ---------- */
var sheetOpen=false, cur=null;
function openSheet(b,p){
  cur={b:b,p:p};
  $("sImg").src=cutSrc(p); $("sBrand").textContent=b.cn+" · "+b.en;
  $("sName").textContent=p.cn; $("sEn").textContent=p.en||"";
  $("sSrc").href=p.src||"#"; $("sSrc").style.display=p.src?"":"none";
  fill(); $("mask").classList.add("on"); $("sheet").classList.add("on"); $("sheet").setAttribute("aria-hidden","false"); sheetOpen=true;
}
function fill(){
  var b=cur.b,p=cur.p,k=pid(b,p),s=stock(b,p),l=lastUsed(k);
  var n=db.log.filter(function(x){return x.k===k;}).length;
  $("sLeft").textContent=s;
  var c=[]; if(p.eff) c.push(p.eff); if(p.pieces) c.push(p.pieces+" 片/盒");
  c.push(n?"敷过 "+n+" 次":"还没敷过"); if(l) c.push("上次 "+ago(l));
  $("sChips").innerHTML=c.map(function(x){return "<span>"+esc(x)+"</span>";}).join("")+(s<=1?'<span class="warn">'+(s?"快用完了":"没货了")+'</span>':"");
  $("sMinus").disabled = s<=0; $("sMinus").style.opacity = s<=0?.4:1;
}
function closeSheet(){ $("mask").classList.remove("on"); $("sheet").classList.remove("on"); $("sheet").setAttribute("aria-hidden","true"); sheetOpen=false; refresh(); }
function refresh(){ caption(); if(mode==="stack") { var st=stackEl.scrollTop; buildStack(); stackEl.scrollTop=st; stackFrame(); } }
$("mask").onclick=closeSheet;
$("sMinus").onclick=function(){
  var k=pid(cur.b,cur.p); if(stock(cur.b,cur.p)<=0) return;
  db.stock[k]--; db.log.push({k:k,t:Date.now()}); save(); fill(); toast("记下了：今天敷了 "+shortName(cur.p.cn));
};
$("sPlus").onclick=function(){
  var k=pid(cur.b,cur.p); db.stock[k]=stock(cur.b,cur.p)+(cur.p.pieces||5); save(); fill(); toast("补了一盒 +"+(cur.p.pieces||5)+" 片");
};
// 下拉关闭
(function(){ var sh=$("sheet"),y0=null; sh.addEventListener("touchstart",function(e){ if(sh.scrollTop<=0) y0=e.touches[0].clientY; },{passive:true});
  sh.addEventListener("touchmove",function(e){ if(y0==null) return; var d=e.touches[0].clientY-y0; if(d>0){ sh.style.transition="none"; sh.style.transform="translateY("+d+"px)"; } },{passive:true});
  sh.addEventListener("touchend",function(e){ if(y0==null) return; var d=e.changedTouches[0].clientY-y0; y0=null; sh.style.transition=""; sh.style.transform=""; if(d>110) closeSheet(); });
})();

var tt; function toast(m){ var t=$("toast"); t.textContent=m; t.classList.add("show"); clearTimeout(tt); tt=setTimeout(function(){t.classList.remove("show");},2200); }

/* ---------- 模式切换 ---------- */
[].forEach.call(document.querySelectorAll("#seg button"),function(btn){
  btn.onclick=function(){
    mode=btn.dataset.m;
    [].forEach.call(document.querySelectorAll("#seg button"),function(x){ x.classList.toggle("on",x===btn); });
    $("flow").hidden = mode!=="flow"; $("stack").hidden = mode!=="stack";
    if(mode==="stack") stackFrame(); else { render(); caption(); }
  };
});
var rt; addEventListener("resize",function(){ clearTimeout(rt); rt=setTimeout(function(){ var k=target; buildFlow(); pos=target=k; render(); buildStack(); },150); });

build();
})();
