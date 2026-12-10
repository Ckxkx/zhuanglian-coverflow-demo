/* 妆奁 · 面膜唱片架 — Sleeve × 谜底黑胶
   一个品牌 = 一张专辑（品牌盒）。唱片架上翻封套 → 打开封套，黑胶滑出，内页是这个品牌全部面膜（曲目）
   → 点一款进入「正在敷」：上方是面膜袋（Sleeve 层板），下方唱机；把唱针拖到唱片上开始 15 分钟。 */
"use strict";
(function(){
var BR = window.BRANDS || [];
var $ = function(id){ return document.getElementById(id); };
var root = document.documentElement;
var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- my stash (demo inventory, persisted) ---------------- */
var STORE_KEY = "zl-vinyl-stash-v1";
var stash = {};
try{ stash = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); }catch(e){ stash = {}; }
function hash(s){ var h = 2166136261; for (var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h,16777619); } return h>>>0; }
function inv(b,p){
  var k = b.id+"/"+p.slug;
  if (!stash[k]){
    var h = hash(k), tot = p.pieces || 5;
    stash[k] = { left: 1 + (h % tot), total: tot, days: 30 + (h>>>5) % 600, done: 0 };
  }
  return stash[k];
}
function save(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(stash)); }catch(e){} }
function daysText(d){ return d >= 365 ? (Math.floor(d/365)+"年"+(d%365>=30?Math.floor(d%365/30)+"个月":"")) : d >= 60 ? Math.floor(d/30)+"个月" : d+"天"; }

/* ---------------- colour helpers ---------------- */
function hexRgb(h){ h=h.replace("#",""); if(h.length===3) h=h.replace(/./g,"$&$&"); var n=parseInt(h,16); return [n>>16&255,n>>8&255,n&255]; }
function lum(h){ var c=hexRgb(h).map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}); return .2126*c[0]+.7152*c[1]+.0722*c[2]; }
function mix(a,b,t){ var x=hexRgb(a),y=hexRgb(b); return "#"+x.map(function(v,i){ return Math.round(v+(y[i]-v)*t).toString(16).padStart(2,"0"); }).join(""); }
function deep(h){ return lum(h) > .35 ? mix(h,"#000000",.45) : h; }
function setBrandVars(el,b){
  var c1=b.colors[0], c2=b.colors[1]||mix(c1,"#ffffff",.4);
  el.style.setProperty("--bc1", c1);
  el.style.setProperty("--bc1d", deep(c1));
  el.style.setProperty("--bt", lum(c1) > .45 ? "#1c1a17" : "#ffffff");
  el.style.setProperty("--vc1", mix(c1,"#000000",.15));
  el.style.setProperty("--vc2", mix(c1,"#000000",.55));
}
function setAmbient(b){
  var c1=b.colors[0], c2=b.colors[1]||c1;
  if (lum(c1) < .03){ var t=c1; c1=c2; c2=t; }
  root.style.setProperty("--c1", lum(c1)>.6 ? mix(c1,"#888888",.5) : c1);
  root.style.setProperty("--c2", lum(c2)>.6 ? mix(c2,"#999999",.4) : c2);
  var m=document.querySelector('meta[name="theme-color"]'); if(m) m.content="#0c0b0a";
}

/* ---------------- sleeve (brand box) markup ---------------- */
function heroIdx(b){ return b.hero != null ? b.hero : 0; }
function sleeveHTML(b, i){
  var p = b.products[heroIdx(b)];
  var cat = "ZL-" + String(i+1).padStart(3,"0");
  var hi = heroIdx(b), side = (b.side || [0,1,2].filter(function(x){ return x!==hi; }).slice(0,2)).map(function(x){ return b.products[x]; }).filter(Boolean);
  var imgs = "";
  side.forEach(function(s,k){ imgs += '<img class="side '+(k?"r":"l")+(s.cut?"":" mul")+'" src="'+s.thumb+'" alt="" loading="lazy" decoding="async">'; });
  imgs += '<img class="'+(p.cut?"":"mul")+'" src="'+p.img+'" alt="" decoding="async">';
  return '<div class="sleeve">'+
    '<div class="s-art">'+imgs+'</div>'+
    (b.logo ? '<img class="s-logo" src="'+b.logo+'" alt="">' : '')+
    '<span class="s-count">'+b.products.length+' 款</span>'+
    '<div class="s-band"><div><b>'+b.cn+'</b><small>'+b.en+'</small></div><div class="cat">'+cat+'<br>SIDE A/B</div></div>'+
    '<i class="s-wear"></i><i class="s-pe"></i>'+
  '</div>';
}
function discHTML(b){ return '<div class="vinyl colour" style="width:100%;height:100%"><div class="v-label" style="--vl:'+b.colors[0]+'"></div></div>'; }

/* ================= LIBRARY ================= */
var stage = $("stage"), recs = [], cur = 0, mode = "flow";
var startHash = (location.hash||"").replace("#","");
BR.forEach(function(b,i){
  var el = document.createElement("div");
  el.className = "rec";
  setBrandVars(el,b);
  el.innerHTML = '<div class="disc-peek">'+discHTML(b)+'</div>'+sleeveHTML(b,i)+
                 '<div class="reflect">'+sleeveHTML(b,i)+'</div><button class="tap" aria-label="打开 '+b.cn+'"></button>';
  el.querySelector(".disc-peek .vinyl").style.setProperty("--vc1", mix(b.colors[0],"#000",.15));
  el.querySelector(".disc-peek .vinyl").style.setProperty("--vc2", mix(b.colors[0],"#000",.6));
  el.querySelector(".tap").addEventListener("click", function(){ if (dragMoved) return; if (i===cur) openAlbum(i); else go(i); });
  stage.appendChild(el); recs.push(el);
  var d = document.createElement("i"); $("libDots").appendChild(d);
  if (b.id === startHash) cur = i;
});

function layout(){
  var n = recs.length, sw = recs[0] ? recs[0].offsetWidth : 260;
  recs.forEach(function(el,i){
    var d = i - cur - dragOff, ad = Math.abs(d), t, z = 100 - Math.round(ad*10), op = 1;
    if (mode === "flow"){
      if (ad < 1){ t = "translateX("+(d*sw*.62)+"px) translateZ("+(-ad*sw*.45)+"px) rotateY("+(-d*58)+"deg)"; }
      else { var s = d>0?1:-1; t = "translateX("+(s*(sw*.62 + (ad-1)*sw*.26))+"px) translateZ("+(-sw*.45-(ad-1)*20)+"px) rotateY("+(-s*58)+"deg)"; }
      if (ad > 4.5) op = 0;
      el.style.filter = ad > .5 ? "brightness("+Math.max(.45,1-ad*.16)+")" : "none";
    } else { /* crate: 谜底黑胶 3D picker — records standing in a crate, tilted back */
      if (d >= 0){ t = "translateY("+(-d*sw*.16)+"px) translateZ("+(-d*sw*.34)+"px) rotateX("+(d? 24:0)+"deg)"; op = d>5?0:1; el.style.filter = "brightness("+Math.max(.35,1-d*.14)+") blur("+Math.max(0,d-2)*1.2+"px)"; }
      else { t = "translateY("+(-d*sw*1.15)+"px) translateZ("+(-d*30)+"px) rotateX("+(d*30)+"deg)"; op = Math.max(0,1+d*1.2); el.style.filter="none"; z = 200; }
    }
    el.style.transform = t; el.style.opacity = op; el.style.zIndex = z;
    el.classList.toggle("is-centre", Math.round(cur+dragOff)===i && !dragging);
  });
  var dots = $("libDots").children;
  for (var k=0;k<dots.length;k++) dots[k].classList.toggle("on", k===cur);
}
function info(){
  var b = BR[cur]; if (!b) return;
  var line = $("libInfo"); line.classList.add("fade");
  setTimeout(function(){
    $("libBrand").textContent = b.cn;
    $("libBrand").setAttribute("data-en", b.en);
    var left = b.products.reduce(function(a,p){ return a + inv(b,p).left; },0);
    $("libMeta").textContent = b.en + " · " + b.products.length + " 款 · 库存 " + left + " 片";
    line.classList.remove("fade");
  },160);
  setAmbient(b);
  history.replaceState(null,"","#"+b.id);
}
function go(i){ cur = Math.max(0, Math.min(BR.length-1, i)); layout(); info(); }

/* drag / swipe with inertia */
var dragging=false, dragOff=0, dragMoved=false, sx=0, sy=0, lastX=0, lastT=0, vel=0;
stage.addEventListener("pointerdown", function(e){
  dragging = true; dragMoved = false; sx = e.clientX; sy = e.clientY; lastX = mode==="flow"?e.clientX:e.clientY; lastT = performance.now(); vel = 0;
  recs.forEach(function(r){ r.style.transition = "none"; });
});
window.addEventListener("pointermove", function(e){
  if (!dragging) return;
  var dx = e.clientX - sx, dy = e.clientY - sy, sw = recs[0].offsetWidth;
  var delta = mode==="flow" ? -dx/(sw*.55) : dy/(sw*.5);
  if (Math.abs(dx)+Math.abs(dy) > 6) dragMoved = true;
  dragOff = Math.max(-cur-.4, Math.min(BR.length-1-cur+.4, delta));
  var now = performance.now(), p = mode==="flow"?e.clientX:e.clientY;
  vel = (p - lastX) / Math.max(1, now-lastT); lastX = p; lastT = now;
  layout();
});
window.addEventListener("pointerup", function(){
  if (!dragging) return; dragging = false;
  recs.forEach(function(r){ r.style.transition = ""; });
  var fling = mode==="flow" ? -vel*1.6 : vel*1.6;
  var target = Math.round(cur + dragOff + (Math.abs(vel)>.35 ? fling : 0));
  dragOff = 0; go(target);
  setTimeout(function(){ dragMoved = false; }, 40);
});
stage.addEventListener("wheel", function(e){
  e.preventDefault(); if (wheelLock) return;
  var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  if (Math.abs(d) < 8) return; wheelLock = true; setTimeout(function(){ wheelLock=false; }, 260);
  go(cur + (d>0?1:-1));
},{passive:false});
var wheelLock=false;
window.addEventListener("keydown", function(e){
  if (view === "lib"){
    if (e.key==="ArrowRight"||e.key==="ArrowDown") go(cur+1);
    else if (e.key==="ArrowLeft"||e.key==="ArrowUp") go(cur-1);
    else if (e.key==="Enter"||e.key===" ") openAlbum(cur);
  } else if (e.key==="Escape"){ view==="player" ? closePlayer() : closeAlbum(); }
});

$("modeBtn").addEventListener("click", function(){
  mode = mode==="flow" ? "crate" : "flow";
  document.body.classList.toggle("mode-crate", mode==="crate");
  [].forEach.call(this.children, function(s){ s.classList.toggle("on", s.dataset.m===mode); });
  $("libHint").textContent = mode==="flow" ? "左右滑动翻唱片 · 轻点封套打开" : "上下拨动唱片箱 · 轻点最前面那张打开";
  stage.style.perspectiveOrigin = mode==="flow" ? "50% 45%" : "50% 0%";
  layout();
});
var finishes = [["walnut","胡桃木"],["maple","枫木"],["black","黑色"],["alu","铝"]], fi = 0;
try{ fi = +(localStorage.getItem("zl-shelf")||0) % finishes.length; }catch(e){}
function applyShelf(flash){
  var s = $("shelf"); s.dataset.f = finishes[fi][0]; $("shelfName").textContent = finishes[fi][1];
  if (flash){ s.classList.add("flash"); clearTimeout(applyShelf.t); applyShelf.t = setTimeout(function(){ s.classList.remove("flash"); },1200); }
  document.querySelectorAll(".pack-shelf").forEach(function(p){ p.style.background = getComputedStyle(s).backgroundImage; });
}
$("shelfBtn").addEventListener("click", function(){ fi = (fi+1)%finishes.length; try{localStorage.setItem("zl-shelf",fi);}catch(e){} applyShelf(true); });

/* ================= ALBUM ================= */
var view = "lib", ab = null, abIdx = 0;
var vLib = $("vLibrary"), vAlb = $("vAlbum"), vPl = $("vPlayer");

function openAlbum(i){
  ab = BR[i]; abIdx = i; view = "album";
  setBrandVars(vAlb, ab); setBrandVars(vPl, ab);
  $("heroSleeve").innerHTML = sleeveHTML(ab,i);
  $("heroDisc").innerHTML = discHTML(ab);
  var v = $("heroDisc").querySelector(".vinyl");
  v.style.setProperty("--vc1", mix(ab.colors[0],"#000",.15)); v.style.setProperty("--vc2", mix(ab.colors[0],"#000",.6));
  if (ab.logo){ var li = document.createElement("img"); li.src = ab.logo_label || ab.logo; $("heroDisc").querySelector(".v-label").appendChild(li); }
  $("albumCat").textContent = "ZL-"+String(i+1).padStart(3,"0")+" · "+ab.products.length+" TRACKS";
  $("albumEn").textContent = ab.en;
  $("albumTitle").textContent = ab.cn;
  $("albumTag").textContent = ab.tagline || "";
  var left = ab.products.reduce(function(a,p){ return a+inv(ab,p).left; },0);
  $("albumStats").textContent = ab.products.length + " 款 · 库存 " + left + " 片 · 每片约 15 分钟";
  renderTracks();
  $("albumCredits").textContent = "产品图来源：" + (ab.credit || "品牌官方") + "。仅用于个人原型演示，商标与图片版权归品牌所有。库存与保质期为演示数据。";

  /* fly the sleeve from the shelf into the album hero (FLIP) */
  var from = recs[i].querySelector(".sleeve").getBoundingClientRect();
  vLib.classList.add("is-behind");
  vAlb.classList.add("is-active"); vAlb.classList.remove("is-open");
  $("albumScroll").scrollTop = 0;
  var hs = $("heroSleeve"), to = hs.getBoundingClientRect();
  if (!reduce && to.width){
    var sx = from.width/to.width, tx = from.left - to.left, ty = from.top - to.top;
    hs.style.transition = "none"; hs.style.transformOrigin = "0 0";
    hs.style.transform = "translate("+tx+"px,"+ty+"px) scale("+sx+")";
    hs.getBoundingClientRect();
    hs.style.transition = "transform .7s cubic-bezier(.22,.9,.28,1)";
    hs.style.transform = "none";
  }
  setTimeout(function(){ vAlb.classList.add("is-open"); }, reduce?0:380);
}
function closeAlbum(){
  view = "lib"; vAlb.classList.remove("is-open","is-active"); vLib.classList.remove("is-behind"); info();
}
function renderTracks(){
  var n = ab.products.length, half = Math.ceil(n/2), html = "";
  ab.products.forEach(function(p,k){
    if (k===0) html += '<div class="side-h"><b>SIDE A</b><span>'+half+' TRACKS</span></div>';
    if (k===half) html += '<div class="side-h"><b>SIDE B</b><span>'+(n-half)+' TRACKS</span></div>';
    var s = inv(ab,p), no = (k<half?"A":"B")+(k<half?k+1:k-half+1);
    html += '<div class="track'+(s.left<=1?" low":"")+'" data-k="'+k+'" style="--i:'+k+'">'+
      '<span class="no">'+no+'</span>'+
      '<span class="thumb"><img src="'+p.thumb+'" alt="" loading="lazy" decoding="async"></span>'+
      '<span class="ti"><b>'+p.cn+'</b><span>'+(p.eff||"")+(p.en?" · "+p.en:"")+'</span></span>'+
      '<span class="du">'+s.left+'/'+s.total+' 片<em>'+(s.left<=1?"快用完":daysText(s.days))+'</em></span>'+
    '</div>';
  });
  $("tracklist").innerHTML = html;
  [].forEach.call($("tracklist").querySelectorAll(".track"), function(t){
    t.addEventListener("click", function(){ openPlayer(+t.dataset.k); });
  });
}
$("albumBack").addEventListener("click", closeAlbum);
$("playAll").addEventListener("click", function(){ openPlayer(0); });
/* swipe right from the left edge to go back */
(function(){ var x0=null,y0=0; vAlb.addEventListener("touchstart",function(e){ var t=e.touches[0]; x0 = t.clientX<30?t.clientX:null; y0=t.clientY; },{passive:true});
  vAlb.addEventListener("touchend",function(e){ if(x0===null) return; var t=e.changedTouches[0]; if(t.clientX-x0>70 && Math.abs(t.clientY-y0)<60) closeAlbum(); x0=null; },{passive:true}); })();

/* ================= PLAYER (正在敷) ================= */
var tk = 0, playing = false, startAt = 0, elapsed = 0, DURATION = 15*60*1000, tick = null;
var REST = 8, IN = 25, OUT = 44;            /* tonearm angles: rest, outer groove, inner groove */
var arm = $("arm"), deck = $("deck");

function openPlayer(k){
  stopSession(true);
  tk = (k + ab.products.length) % ab.products.length; view = "player";
  var p = ab.products[tk], s = inv(ab,p), half = Math.ceil(ab.products.length/2);
  var no = (tk<half?"A":"B")+(tk<half?tk+1:tk-half+1);
  var img = $("packImg"); img.className = p.cut ? "cut" : ""; img.src = p.img;
  var pk = $("pack"); pk.style.animation = "none"; pk.offsetHeight; pk.style.animation = "";
  $("playerCat").textContent = ab.en.toUpperCase();
  $("npTrack").textContent = no + "  ·  " + ab.cn;
  $("npName").textContent = p.cn;
  $("npSub").textContent = [p.en, p.pieces ? p.pieces+"片/盒" : "", p.price ? "¥"+p.price : ""].filter(Boolean).join(" · ");
  $("lbBrand").textContent = ab.en.split(" ")[0];
  $("lbName").textContent = p.short || p.cn.replace(ab.cn,"").replace(/面膜$/,"") || p.cn;
  $("lbSide").textContent = "SIDE " + no;
  $("stLeft").textContent = s.left + "/" + s.total;
  $("stEff").textContent = p.eff || "—";
  $("stDays").textContent = daysText(s.days);
  $("timer").textContent = "15:00";
  $("statusHint").textContent = s.left > 0 ? "把唱针拖到唱片上，开始敷 15 分钟" : "这款已经用完了";
  [].forEach.call($("tracklist").querySelectorAll(".track"), function(t){ t.classList.toggle("playing", +t.dataset.k===tk); });
  vPl.classList.add("is-active");
  applyShelf(false);
}
function closePlayer(){ stopSession(true); view = "album"; vPl.classList.remove("is-active"); renderTracks(); [].forEach.call(document.querySelectorAll(".track"),function(t){t.style.opacity=1;t.style.transform="none";}); }

function setArm(a){ arm.style.setProperty("--a", a+"deg"); }
function startSession(){
  var p = ab.products[tk], s = inv(ab,p);
  if (s.left <= 0){ toast("这款已经用完了，补货后再来"); setArm(REST); return; }
  playing = true; deck.classList.add("playing"); startAt = performance.now() - elapsed;
  $("dropIcon").innerHTML = '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>';
  $("statusHint").textContent = "敷膜中 · 唱针走到最里圈就好了";
  if (navigator.vibrate) navigator.vibrate(12);
  crackle();
  clearInterval(tick); tick = setInterval(update, 1000); update();
}
function stopSession(reset){
  playing = false; deck.classList.remove("playing"); clearInterval(tick);
  $("dropIcon").innerHTML = '<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>';
  if (reset){ elapsed = 0; setArm(REST); $("progRing").style.strokeDashoffset = 308; }
  else { elapsed = performance.now() - startAt; setArm(REST); $("statusHint").textContent = "已暂停 · 再次落针继续"; }
}
function update(){
  elapsed = performance.now() - startAt;
  var f = Math.min(1, elapsed / DURATION), left = Math.max(0, DURATION - elapsed);
  var m = Math.floor(left/60000), sec = Math.floor(left%60000/1000);
  $("timer").textContent = String(m).padStart(2,"0")+":"+String(sec).padStart(2,"0");
  $("progRing").style.strokeDashoffset = 308*(1-f);
  setArm(IN + (OUT-IN)*f);
  if (f >= 1) finish();
}
function finish(){
  var p = ab.products[tk], s = inv(ab,p);
  s.left = Math.max(0, s.left-1); s.done++; save();
  stopSession(true);
  $("stLeft").textContent = s.left + "/" + s.total;
  $("timer").textContent = "完成";
  $("statusHint").textContent = "敷完啦，记得洗脸、拍水乳";
  toast("已记一片 · "+p.cn+" 还剩 "+s.left+" 片");
}
$("toggleDrop").addEventListener("click", function(){ if (playing) stopSession(false); else { setArm(IN); setTimeout(startSession, reduce?0:650); } });
$("prevTrack").addEventListener("click", function(){ openPlayer(tk-1); });
$("nextTrack").addEventListener("click", function(){ openPlayer(tk+1); });
$("playerBack").addEventListener("click", closePlayer);
$("record").addEventListener("click", function(){ if (playing) stopSession(false); });

/* drag the tonearm like a real needle */
(function(){
  var drag=false, piv=null;
  function ang(e){ var dx=e.clientX-piv.x, dy=e.clientY-piv.y; return Math.atan2(-dx, dy)*180/Math.PI; }
  arm.addEventListener("pointerdown", function(e){
    e.preventDefault(); e.stopPropagation(); drag = true; arm.classList.add("dragging"); arm.setPointerCapture(e.pointerId);
    var r = arm.getBoundingClientRect(), base = document.querySelector(".arm-base").getBoundingClientRect();
    piv = { x: base.left+base.width/2, y: base.top+base.height/2 };
    if (playing) stopSession(false);
  });
  arm.addEventListener("pointermove", function(e){ if(!drag) return; setArm(Math.max(0, Math.min(OUT, ang(e)))); });
  arm.addEventListener("pointerup", function(e){
    if(!drag) return; drag=false; arm.classList.remove("dragging");
    var a = Math.max(0, Math.min(OUT, ang(e)));
    if (a >= IN-6){ setArm(IN); startSession(); } else setArm(REST);
  });
})();

/* tiny needle-drop crackle (WebAudio, no files) */
var actx = null;
function crackle(){
  try{
    actx = actx || new (window.AudioContext||window.webkitAudioContext)();
    var len = actx.sampleRate*0.9, buf = actx.createBuffer(1,len,actx.sampleRate), d = buf.getChannelData(0);
    for (var i=0;i<len;i++){ var env = Math.exp(-i/(len*.35)); d[i] = (Math.random()<.004 ? (Math.random()*2-1)*.9 : (Math.random()*2-1)*.025)*env; }
    var src = actx.createBufferSource(), g = actx.createGain(), f = actx.createBiquadFilter();
    f.type="highpass"; f.frequency.value=900; g.gain.value=.35; src.buffer=buf; src.connect(f); f.connect(g); g.connect(actx.destination); src.start();
  }catch(e){}
}

var tt=null;
function toast(msg){ var t=$("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(tt); tt=setTimeout(function(){ t.classList.remove("show"); },2600); }

/* ---------------- boot ---------------- */
applyShelf(false);
layout(); info();
window.addEventListener("resize", layout);
document.addEventListener("visibilitychange", function(){ if (!document.hidden && playing) update(); });
})();
