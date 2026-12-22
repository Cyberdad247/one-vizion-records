// Vizionville • local performers and station, no microphone or camera access.
(()=>{
'use strict';
const $=s=>document.querySelector(s);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function cast(c,w,h,id,beat,power,full=false){
 if(window.VizionRig)return window.VizionRig.cast(c,w,h,id,beat,power,full,cityStill());
 const [, , , , , ,gold,accent]=districts[id],t=cityStill()?0:beat*Math.PI;
 const ink='#0b071c',skin=['#89452e','#ad6848','#653529','#9d5034','#663420','#b86f47'][id];
 c.save();c.lineCap='round';c.lineJoin='round';
 function dot(x,y,r,f){c.fillStyle=f;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 function line(color,width,...p){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);c.stroke()}
 function poly(f,...p){c.fillStyle=f;c.beginPath();for(const xy of p)c.lineTo(...xy);c.closePath();c.fill()}
 function dancer(i,x,y,size){
  const main=i===0,a=t+i*.66+id*.4,s=Math.sin(a),bend=Math.cos(2*a),lift=cityStill()?0:Math.max(0,Math.sin(a*.5))*(.65+power*.35);
  const trim=main?gold:accent,coat=main?['#211439','#22598a','#53359b','#99265e','#bd2146','#462281'][id]:'#15142e';
  c.save();c.translate(x,y);c.scale(size,size);
  c.fillStyle='#07061799';c.beginPath();c.ellipse(0,0,23,3,0,0,TAU);c.fill();
  const hip=5*s,H=-38+3*bend,neck=hip+2*s,N=H-28;
  for(const j of [-1,1]){
   const toe=[j*(13+2*s),-2-Math.max(0,j*s)*5],knee=[hip*.65+j*10+4*s,H*.5-2];
   line(trim,11,[hip+j*4,H],knee,toe);line(ink,9,[hip+j*4,H],knee,toe);
   line(trim,4,toe,[toe[0]+j*6,toe[1]])
  }
  const left=[neck-22-6*bend,N+10-33*lift],right=main?[neck+7,N-5]:[neck+24,N+8-31*(1-lift)];
  for(const j of [-1,1]){
   const hand=j<0?left:right;
   line(trim,10,[neck+7*j,N+3],[neck+18*j,N+(main&&j>0?16:10-12*lift)],hand);
   line(coat,7,[neck+7*j,N+3],[neck+18*j,N+(main&&j>0?16:10-12*lift)],hand);
   dot(...hand,4,skin)
  }
  poly(coat,[neck-11,N],[neck+11,N],[hip+10,H+4],[hip-10,H+4]);
  line(trim,2,[neck-10,N],[neck,N+11],[neck+10,N]);line(trim,1.6,[neck,N+11],[hip,H+3]);
  if(main&&[2,3].includes(id))poly(coat,[hip,H-14],[hip-19,H+12],[hip+19,H+12]);
  c.translate(neck,N-10);c.rotate(s*.105);
  dot(0,-2,12,ink);dot(0,0,10,skin);dot(-3,0,1.2,'#fff');dot(4,0,1.2,'#fff');
  dot(1,5,1.1+.9*(bend+1),ink);
  if(!main){line(trim,3,[-10,-4],[10,-4])}
  else if(id===0||id===3){
   poly(trim,[-11,-6],[-12,-17],[-5,-12],[0,-20],[5,-12],[12,-17],[10,-6]);dot(0,-11,2,accent)
  }else if(id===1){dot(0,-8,10,coat);line(trim,4,[-10,-6],[10,-6]);line(accent,5,[-8,10],[8,10],[12,20])}
  else if(id===2){c.beginPath();c.ellipse(0,-16,13,3,0,0,TAU);c.lineWidth=2;c.strokeStyle=trim;c.stroke()}
  else if(id===4){poly(coat,[-10,-6],[1,-20],[15,-11],[8,-6]);dot(15,-11,4,trim);line(trim,4,[-10,-6],[10,-6])}
  else{poly(ink,[-9,-8],[-12,-21],[9,-21],[8,-8]);line(trim,3,[-15,-7],[14,-7])}
  if(main){line('#d2dce7',3,[5,6],[14,15]);dot(5,6,3.4,ink);dot(4,5,1,trim)}
  c.restore()
 }
 const k=Math.min(w/420,h/180);
 if(full){
  for(const i of [-2,-1,1,2])dancer(i,w*(.5+.18*i),h*(.82-.045*Math.abs(i)),k*(.72-.06*Math.abs(i)));
  dancer(0,w*.5,h*.89,k*1.06)
 }else{
  dancer(-1,w*.10,h*.9,k*.59);dancer(1,w*.9,h*.9,k*.59);dancer(0,w*.30,h*.94,k*.77)
 }
 c.restore()
}
window.vizionCast=cast;

document.head.insertAdjacentHTML('beforeend',`<style>#cityHub{position:fixed;inset:0;margin:0;border:none;max-width:none;max-height:none;background:radial-gradient(ellipse at 22% 0%,#301538,transparent 65%),#080713;color:#fff6de;width:100%;height:100%;overflow:auto;text-align:left;color-scheme:dark;font:15px/1.5 system-ui}
#cityHub .vwrap{max-width:1170px;margin:auto;padding:18px clamp(12px,3vw,42px) 60px}
#cityHub nav,#cityHub .vrow{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0}
#cityHub nav{justify-content:space-between;letter-spacing:2px;margin:0 0 20px}
#cityHub .vgrid{display:grid;grid-template-columns:1.6fr 1fr;gap:22px}
#cityHub section{display:block;position:relative;background:#11101fd9;border:1px solid #ffffff20;border-radius:20px;overflow:visible;padding:15px;min-width:0;height:auto}
#cityHub .vhero{position:relative;border-radius:12px;overflow:hidden}
#cityHub canvas{position:static;display:block;width:100%;height:auto}
#cityHub .vhero div{position:absolute;inset:0 0 auto;padding:10px 15px;background:linear-gradient(#08081ce8,transparent)}
#cityHub h1{font:600 clamp(21px,3vw,35px)/1.1 Georgia;margin:2px 0;color:#fff}
#cityHub small{color:#edcd85;letter-spacing:1px;font-size:12px}
#cityHub button,#cityHub input{font:600 13px system-ui;letter-spacing:0;text-transform:none;background:#201c31;color:#fdf4df;min-height:42px;padding:8px 12px;border:1px solid #ffffff36;border-radius:12px;cursor:pointer}
#cityHub button:hover,#cityHub button:focus-visible{border-color:white}
#cityHub input{cursor:text;min-width:0;flex:1;width:100%}
#cityHub button.vmain,#cityHub button[aria-pressed=true]{background:#f3d086;color:#160e1c}
#cityHub [hidden]{display:none}
#cityHub p{font-size:15px;color:#efe4ff;margin:14px 0}
#districtMap{height:260px;position:relative;background:#080918;margin-top:8px;border-radius:12px}
#districtMap svg{width:100%;height:100%}
#cityHub #districtMap button{position:absolute;transform:translate(-50%,-50%);width:46%;padding:4px;font-size:12px;border-color:var(--tint)}
@media(max-width:790px){#cityHub .vgrid{grid-template-columns:1fr;gap:10px}#cityHub section{padding:10px}#cityHub nav{font-size:12px}#cityHub button{padding:7px 9px}}</style>`);
document.body.insertAdjacentHTML('beforeend',`<dialog id="cityHub" aria-label="Vizionville">
<div class="vwrap">
<nav><b>1V &nbsp; / &nbsp; VIZIONVILLE</b><button id="exitCity">Rhythm booth ↗</button></nav>
<div class="vgrid">
<section><div class="vhero"><canvas id="liveStage" width="840" height="440"></canvas><div><small id="vArtist"></small><h1 id="venue"></h1></div></div>
<div class="vrow"><button id="tune" class="vmain">▶ Start radio</button><button id="voice" aria-pressed="false">Voice off</button><button id="visit">Play district</button></div>
<p id="hostText" aria-live="polite">Six districts. One station. Select a venue or start the live rotation.</p>
<small id="partyStatus">Solo · Original instrumental radio</small>
<div class="vrow"><button id="invite">Invite friends</button><button id="leave" hidden>Leave room</button><button data-cheer="0" aria-label="Send heart">♥</button><button data-cheer="1" aria-label="Send fire">🔥</button><button data-cheer="2" aria-label="Send applause">👏</button></div>
<input id="roomUrl" readonly hidden aria-label="Room link">
</section>
<section><small>SELECT A VENUE</small>
<div id="districtMap"><svg viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="streets" width="32" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V32H32" stroke="#ffffff16" fill="none" stroke-width="2"/></pattern></defs><rect width="400" height="250" fill="url(#streets)"/><path d="M-20 150Q90 70 190 155T430 115" stroke="#154d65" stroke-width="19" fill="none"/><path d="M92 34L302 56L91 120L302 144L96 201L302 220" stroke="#efd394" stroke-width="3" stroke-dasharray="5 5" fill="none"/></svg></div>
<div class="vrow"><button id="rotateCity">Resume tour</button><button id="pinCity">☆ Favorite</button></div>
<label for="fanName">Fan profile · this device</label>
<div class="vrow"><input id="fanName" maxlength="24" placeholder="Stage name"><button id="saveFan">Save</button></div>
<p id="badges"></p><small id="collection"></small>
</section></div></div></dialog>`);
const hub=$('#cityHub'),screen=$('#liveStage'),pen=screen.getContext('2d'),storage='ovr-fan-v1';
let fan={name:'Guest',favorite:-1,visited:[]};
try{const p=JSON.parse(localStorage.getItem(storage));if(p&&typeof p.name==='string'&&Array.isArray(p.visited))fan=p}catch{}
$('#fanName').value=fan.name;
let id=0,pinned=-1,radio=null,epoch=0,next=0,timer=0,voice=false,room='',socket,live=false,offset=0,config={},lastCue=-1,lastEvent='',serial=0;
const reactions=[],icons=['♥','🔥','👏'],buttons=[],stageNames=['Crown lights','Snowfall','Choir halo','Emerald rain','Winter lights','Carnival sparks'];
const now=()=>Date.now()+offset;
const beats=()=>radio?Math.max(0,(now()-epoch)/500):0;
const station=n=>pinned>=0?pinned:Math.floor(n/64)%6;
function profile(){
 $('#badges').textContent=fan.name+' · '+(stamps.size===6?'City legend':stamps.size>=3?'Headliner':stamps.size?'Rising star':'New fan')+' · '+stamps.size+'/6 stamps · '+fan.visited.length+'/6 stations heard';
 $('#collection').textContent=stamps.size?'Collection · '+[...stamps].map(i=>stageNames[i]).join(' / '):'Finish a set with an 8-hit streak to earn your first collectible.';
 $('#pinCity').textContent=fan.favorite===id?'★ Favorite':'☆ Favorite'
}
function persist(){
 profile();try{localStorage.setItem(storage,JSON.stringify(fan))}catch{$('#badges').textContent+=' · Session only'}
}
$('#saveFan').onclick=()=>{fan.name=$('#fanName').value.trim()||'Guest';persist()};
$('#pinCity').onclick=()=>{fan.favorite=fan.favorite===id?-1:id;persist()};
function select(i){
 id=i;$('#venue').textContent=districts[i][0];$('#vArtist').textContent=districts[i][1].toUpperCase();
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
 if(radio&&!fan.visited.includes(i)){fan.visited.push(i);persist()}
 profile()
}
districts.forEach((d,i)=>{
 const btn=document.createElement('button');
 btn.style.cssText='--tint:'+d[7]+';left:'+(i%2?75:25)+'%;top:'+ [14,22,48,57,80,88][i]+'%';
 btn.textContent=d[0];btn.onclick=()=>retune(i);buttons.push(btn);$('#districtMap').appendChild(btn)
});
function say(text){
 $('#hostText').textContent=text;
 if(voice&&window.speechSynthesis){speechSynthesis.cancel();const msg=new SpeechSynthesisUtterance(text);msg.rate=1.03;msg.volume=.86;speechSynthesis.speak(msg)}
}
$('#voice').onclick=()=>{
 if(!window.speechSynthesis){$('#voice').textContent='Text only';return}
 voice=!voice;$('#voice').setAttribute('aria-pressed',String(voice));$('#voice').textContent=voice?'Voice on':'Voice off';
 if(voice)say($('#hostText').textContent);else speechSynthesis.cancel()
};
async function intro(i){
 const ticket=++serial;
 const lines=['Watch the gold towers light up on the downbeat.','Streetlights on. Snow coming down. Let this one breathe.','Follow the halo above the spires.','Catch the fountain on the next kick.','Hands up for the lights above the trees.','The wheel spins faster than it looks.'];
 const local='Vizion FM · '+districts[i][0]+'. '+lines[i];
 if(!config.ai){
  $('#hostText').textContent=local;
  let session;
  try{
   const model=window.LanguageModel, options={expectedInputs:[{type:'text',languages:['en']}],expectedOutputs:[{type:'text',languages:['en']}]};
   if(model&&await model.availability(options)==='available'&&ticket===serial){
    const signal=AbortSignal.timeout(5500);
    session=await model.create({...options,signal});
    const line=(await session.prompt('Write a single family-friendly Vizion FM introduction in English under 20 words. Mention '+districts[i][0]+'. No artist claims or links.',{signal})).trim();
    if(line.includes(districts[i][0])&&line.length<=180&&!/https?:|www\.|[<>]/i.test(line)){
     if(ticket===serial)say(line);return
    }
   }
  }catch{}finally{session?.destroy?.()}
  if(ticket===serial)say(local);return
 }
 $('#hostText').textContent=local;
 try{
  const r=await fetch('/api/vizion-radio?district='+i,{signal:AbortSignal.timeout(6500)});
  const data=await r.json();if(ticket===serial)say(data.line||local)
 }catch{if(ticket===serial)say(local)}
}
// A shared wall-clock score. Late arrivals start on the next subdivision.
function synth(a,n,t,d){
 const step=n%16,bar=Math.floor(n/16)%4,root=[38,34,41,36][bar]+[0,2,5,7,3,9][d];
 function tone(m,len,gain,type,drop=false){
  const osc=a.createOscillator(),vol=a.createGain(),freq=440*2**((m-69)/12);
  osc.type=type;osc.frequency.setValueAtTime(drop?145:freq,t);if(drop)osc.frequency.exponentialRampToValueAtTime(45,t+.12);
  vol.gain.setValueAtTime(.0001,t);vol.gain.exponentialRampToValueAtTime(gain,t+.012);vol.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(vol).connect(a.destination);osc.start(t);osc.stop(t+len+.01)
 }
 if([0,6,10,12].includes(step)){tone(root,1,.15,'sine');tone(0,.43,.24,'sine',true)}
 if(step%8===4)tone(57,.12,.048,'triangle');
 if(step%2)tone(102,.06,.012,'triangle');
 if(step%8===0)for(const k of [12,19,26])tone(root+k,2.35,.044,'sine');
 if([0,3,5,8,11,14].includes((step+d)%16))tone(root+[24,31,36,38,43,31,26,36][(step+3*d+bar)%8],.85,.072,d%2?'sine':'triangle')
}
function pumpRadio(){
 if(!radio)return;
 const n=beats()*4;
 if(next<n-1)next=Math.ceil(n);
 while(next<n+1.6){synth(radio,next,radio.currentTime+Math.max(.006,(next-n)*.125),station(next/4));next++}
 const cue=Math.floor(n/256);
 if(cue!==lastCue){lastCue=cue;select(station(n/4));intro(id)}
}
function stop(){
 clearInterval(timer);serial++;if(radio)radio.close().catch(()=>{});radio=null;
 if(voice)window.speechSynthesis?.cancel();$('#tune').textContent='▶ Start radio'
}
function tune(){
 stop();
 try{radio=new AudioContext();radio.resume().catch(()=>{stop();say('Audio paused. Tap Start radio to reconnect.')});
 if(!epoch||now()-epoch>86400000)epoch=now();next=Math.ceil(beats()*4);lastCue=-1;$('#tune').textContent='■ Stop radio';
 pumpRadio();timer=setInterval(pumpRadio,55)
 }catch{stop();say('Audio unavailable in this browser.')}
}
$('#tune').onclick=()=>radio?stop():tune();
function retune(i){
 if(room){say('Leave the party before changing stations.');return}
 pinned=i;epoch=0;select(i<0?0:i);
 if(radio)tune();else say(i<0?'Tour mode · 32 seconds per district.':districts[id][1]+' · Press Start radio to listen.')
}
$('#rotateCity').onclick=()=>retune(-1);

let heartbeat,retry,attempt=0,ref=0,joinedAt=0;
function status(s){$('#partyStatus').textContent=s}
function burst(k){
 if(!Number.isInteger(k)||k<0||k>2||reactions.length>=18)return;
 reactions.push({k,x:60+Math.random()*710,time:performance.now()})
}
function disconnect(){
 clearInterval(heartbeat);clearTimeout(retry);live=false;
 if(socket){socket.onclose=null;socket.close();socket=null}
}
function connect(){
 disconnect();if(!room)return;
 if(!config.url||!config.key){status('Shared clock · reactions on this device only');return}
 status('Shared clock · connecting reactions…');
 const ws=socket=new WebSocket(config.url.replace('https:','wss:')+'/realtime/v1/websocket?apikey='+encodeURIComponent(config.key)+'&vsn=1.0.0');
 const topic='realtime:vizion-'+room;
 ws.onopen=()=>{
  if(ws!==socket)return;
  ws.send(JSON.stringify({topic,event:'phx_join',ref:'join',payload:{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}}}));
  joinedAt=Date.now();
  heartbeat=setInterval(()=>{if(!live||Date.now()-joinedAt>50000){ws.close();return}if(ws.readyState===1)ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++ref)}))},20000)
 };
 ws.onmessage=e=>{
  if(socket!==ws||typeof e.data!=='string'||e.data.length>4096)return;
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.topic==='phoenix'&&m.event==='phx_reply'){joinedAt=Date.now();return}
  if(m.topic!==topic)return;
  if(m.event==='phx_reply'&&m.ref==='join'){
   if(m.payload?.status!=='ok'){ws.close();return}
   attempt=0;live=true;status('Party · live reactions connected')
  }
  if(m.event==='phx_error'||m.event==='phx_close')ws.close();
  if(live&&m.event==='broadcast'&&m.payload?.event==='cheer')burst(m.payload.payload?.k)
 };
 ws.onclose=()=>{if(socket!==ws)return;clearInterval(heartbeat);live=false;status('Shared clock · local reactions while reconnecting');retry=setTimeout(connect,Math.min(30000,2000*2**attempt++))}
}
let lastTap=-1000;
hub.querySelectorAll('[data-cheer]').forEach(btn=>btn.onclick=()=>{
 if(performance.now()-lastTap<350)return;lastTap=performance.now();
 const k=Number(btn.dataset.cheer);burst(k);
 if(live&&socket?.readyState===1)socket.send(JSON.stringify({topic:'realtime:vizion-'+room,event:'broadcast',payload:{type:'broadcast',event:'cheer',payload:{k}},ref:String(++ref)}))
});
function showRoom(){
 $('#leave').hidden=false;$('#invite').textContent='Share link';
 $('#roomUrl').value=new URL('/booth/index.html?city=1#party='+[room,epoch,pinned].join('.'),location.href).href;
 connect()
}
$('#invite').onclick=async()=>{
 if(!room){room=crypto.randomUUID();if(!radio)tune();showRoom()}
 const url=$('#roomUrl').value;
 $('#roomUrl').hidden=false;$('#roomUrl').select();
 try{await navigator.clipboard.writeText(url);$('#invite').textContent='Link copied'}catch{$('#invite').textContent='Select link'}
};
function leave(){
 disconnect();room='';$('#roomUrl').hidden=true;$('#leave').hidden=true;$('#invite').textContent='Invite friends';status('Solo · Original instrumental radio');
 if(location.hash.startsWith('#party='))history.replaceState(null,'',location.pathname+location.search)
}
$('#leave').onclick=leave;
function badgeLights(c,i,b){
 if(!stamps.has(i))return;
 const tint=districts[i][6];
 for(const side of [-1,1]){
  c.save();c.translate(420+side*337,174+12*Math.sin(b*.42));c.rotate(b*.16*side);
  c.strokeStyle=tint;c.lineWidth=3;c.shadowBlur=12;c.shadowColor=tint;
  for(let ring=0;ring<2;ring++){
   c.rotate(.48);c.beginPath();const n=i+3;
   for(let j=0;j<n;j++){const angle=j*TAU/n;c.lineTo(Math.cos(angle)*(25-ring*8),Math.sin(angle)*(25-ring*8))}
   c.closePath();c.stroke()
  }
  c.restore()
 }
}
let lastPaint=0;
function paint(ts){
 if(!hub.open)return;
 requestAnimationFrame(paint);
 if(ts-lastPaint<32||document.hidden)return;lastPaint=ts;
 const beat=radio?beats():ts/500,b=cityStill()?0:beat;
 const energy=cityStill()?0:Math.exp(-5*(beat%1)),level=cityStill()?0:Math.min(3,Math.floor(beat%64/16));
 pen.fillStyle='#09061a';pen.fillRect(0,0,840,440);
 cityScene(pen,840,440,b*.5,true,id,level,energy);
 badgeLights(pen,id,b);
 cast(pen,840,440,id,b,energy,true);
 const eventAt=24+(Math.floor(epoch/1000+beat/64)*7+id*5)%25;
 const phase=beat%64-eventAt;
 if(radio&&phase>=0&&phase<8&&!cityStill()){
  pen.save();pen.globalAlpha=Math.min(1,phase,8-phase);
  for(let i=0;i<54;i++){pen.fillStyle=districts[id][6+i%2];pen.fillRect((i*167+phase*13)%840,(i*71+phase*53)%440,4,9)}
  pen.fillStyle='#100b21';pen.fillRect(286,391,268,40);pen.fillStyle='#ffe29c';pen.font='bold 20px system-ui';pen.textAlign='center';pen.fillText(stageNames[id],420,418);pen.restore()
 }
 for(let i=reactions.length-1;i>=0;i--){
  const r=reactions[i],p=(ts-r.time)/1800;
  if(p>=1){reactions.splice(i,1);continue}
  pen.save();pen.globalAlpha=clamp(1-p,0,1);pen.font='40px sans-serif';pen.fillStyle='#ff609b';pen.fillText(icons[r.k],r.x,cityStill()?320:400-320*p);pen.restore()
 }
}
async function openCity(){
 if(playing||hub.open)return;
 if(!warningAccepted||renewWarning){warnBefore(openCity);return}
 hub.showModal();select(pinned>=0?pinned:0);requestAnimationFrame(paint);
 const started=Date.now();
 try{
  const res=await fetch('/api/vizion-radio',{cache:'no-store'});
  if(!res.ok)throw Error();config=await res.json();
  if(Number.isFinite(config.time))offset=Math.round(config.time-(started+Date.now())/2)
 }catch{}
 if(!hub.open)return;
 const m=/^#party=([a-f0-9-]{36})\.(\d{13})\.(-1|[0-5])$/.exec(location.hash);
 if(m&&!room&&Math.abs(now()-Number(m[2]))<86400000){
  room=m[1];epoch=Number(m[2]);pinned=Number(m[3]);select(station(Math.max(0,(now()-epoch)/500)));showRoom();
  say('Party invitation · Press Start radio to join the current beat.')
 }else if(room&&!live)connect()
}
hub.addEventListener('keydown',e=>e.stopPropagation());
hub.addEventListener('keyup',e=>e.stopPropagation());
hub.onclose=()=>{stop();leave();if(location.search.includes('city=1'))history.replaceState(null,'',location.pathname)};
$('#exitCity').onclick=()=>hub.close();
$('#visit').onclick=()=>{
 destination.value=String(id);destination.onchange();
 if(cityMode.value==='off'){cityMode.value='tour';cityMode.onchange()}
 stop();hub.close();if(!$('#go').disabled)$('#go').click()
};
$('#openWorld').onclick=openCity;
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&radio&&hub.open){
  next=Math.ceil(beats()*4);pumpRadio();
  if(radio.state==='suspended')radio.resume().catch(()=>{stop();say('Tap Start radio to rejoin.')})
 }
});
window.addEventListener('pagehide',()=>{stop();disconnect()});
window.addEventListener('pageshow',()=>{if(hub.open&&room)connect()});
if(new URLSearchParams(location.search).get('city')==='1')openCity()
})();
