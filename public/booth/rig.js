// Local 3D skeleton. Rigid skins, camera projection and depth sorting work on Canvas 2D.
(function(root){
'use strict';
const {cos,sin,PI,hypot}=Math,TAU=PI*2,black='#141226',gold='#ffc85b',ivory='#fff0cc';
const add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,f)=>a.map(v=>v*f);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],unit=v=>scale(v,1/(hypot(...v)||1));
const basis=[[1,0,0],[0,1,0],[0,0,1]];
function turn([x,y,z],a,b,r){
 const v=y*cos(a)-z*sin(a),q=z*cos(a)+y*sin(a),u=x*cos(b)+q*sin(b);
 return [u*cos(r)-v*sin(r),v*cos(r)+u*sin(r),q*cos(b)-x*sin(b)]
}
function joint(parent,pos,pitch=0,yaw=0,roll=0){
 const origin=parent?parent(...pos):pos;
 const axes=basis.map(v=>{const a=turn(v,pitch,yaw,roll);return parent?sub(parent(...a),parent(0,0,0)):a});
 return (x=0,y=0,z=0)=>origin.map((o,i)=>o+x*axes[0][i]+y*axes[1][i]+z*axes[2][i])
}
const colors=new Map();
function shade(hex,k){
 const key=hex+Math.round(k*24);
 if(!colors.has(key)){
  const nums=[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*k)));
  colors.set(key,'rgb('+nums.join(',')+')')
 }
 return colors.get(key)
}
function actor(c,x,y,size,id,slot,beat,power,detail){
 const faces=[],f=315;
 const project=([u,v,z])=>{const q=f/(f-z);return [u*q,(47-v)*q-47]};
 function poly(points,col,bias=0){
  const z=points.reduce((a,p)=>a+p[2],0)/points.length;
  const p=points.map(project);
  faces.push([z+bias,()=>{
   c.fillStyle=c.strokeStyle=col;c.lineWidth=.32;c.beginPath();
   for(const point of p)c.lineTo(...point);c.closePath();c.fill();c.stroke()
  }])
 }
 function ball(p,r,col,ry=r,bias=0){
  const [a,b]=project(p),q=f/(f-p[2]);
  faces.push([p[2]+bias,()=>{
   let g=col;
   if(r>2.5){g=c.createRadialGradient(a-r*.32,b-ry*.38,r*.05,a,b,Math.max(r,ry)*q);
    g.addColorStop(0,shade(col,1.38));g.addColorStop(.65,col);g.addColorStop(1,shade(col,.55))}
   c.fillStyle=g;c.beginPath();c.ellipse(a,b,r*q,ry*q,0,0,TAU);c.fill()
  }])
 }
 function tube(a,b,r,R,col,n=6,flat=1,bias=0){
  const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[2])>.95?[0,1,0]:[0,0,1])),v=cross(u,axis);
  let prev;
  for(let j=0;j<=n;j++){
   const t=TAU*j/n,normal=add(scale(u,cos(t)),scale(v,sin(t)*flat)),p=[add(a,scale(normal,r)),add(b,scale(normal,R))];
   if(prev&&prev[2]+normal[2]>-.2)poly([prev[0],prev[1],p[1],p[0]],shade(col,1-.31*(normal[0]+prev[3])*.5+.13*normal[1]),bias);
   prev=[...p,normal[2],normal[0]]
  }
 }
 const main=slot===0,trio=Math.abs(slot)<=1&&(id===2||id===3),star=main||trio;
 const queen=trio&&id===3,green=main&&id===4,wealth=main&&id===0,julian=main&&id===1;
 const skin=green?'#77ac43':julian?'#b76a41':['#8d482f','#a25e39','#753e2c','#924c32','#643426'][slot+2];
 const jacket=queen?['#ab1644','#057956','#db9231'][slot+1]:trio?['#273d90','#6733a3','#175c6d'][slot+1]:main?['#046342','#821e39','#523ca0','#ac2745','#265234','#60279d'][id]:id===4?['#15152a','#dd6527',black,'#316798','#25273a'][slot+2]:'#252943';
 const trim=star?gold:['#4ff4ff','#ffb998','#b3bfff','#ffabd7','#5ff6f3','#ffa7eb'][id];
 const t=beat*PI,phase=t+slot*.64,swing=sin(phase),groove=cos(2*phase),move=Math.floor(beat/8)%3;
 const sway=swing*(3+power),lift=Math.max(0,sin(phase*.5)),hipY=39+1.7*groove;
 const hips=joint(null,[sway,hipY,0],0,.19*swing-slot*.07,-swing*.05);
 const spine=joint(hips,[0,0,0],.11*sin(t),.28*cos(phase*.5),.14*swing);
 const neck=joint(spine,[0,27,0],.07*groove,-.18*cos(phase*.5),-.1*swing);
 const head=joint(neck,[0,9,0],.09*groove,.22*sin(phase*.5),.055*swing);
 const count=detail?10:6;
 // Two-link knee solve keeps the support foot planted.
 for(const j of [-1,1]){
  const a=hips(5*j,0,0),toe=[j*13,3+Math.max(0,j*swing-.45)*10,4+j*4*sin(phase)];
  const axis=unit(sub(toe,a)),side=unit(cross(axis,[0,0,1])),bend=unit(cross(side,axis));
  const mid=add(scale(add(a,toe),.5),scale(bend,Math.sqrt(Math.max(0,21*21-hypot(...sub(a,toe))**2/4))));
  tube(a,mid,5,4,black);tube(mid,toe,4,3,black);ball(mid,4,black);
  ball(add(toe,[j*1.6,0,3]),5.8,green?gold:ivory,3,2);
  const shoulder=joint(spine,[j*10,21,0],.1,.1*j,0);
  const mic=main&&j===1;
  const angle=mic?.65:.5+.36*sin(phase*j)+(move===1||!main?1.55*lift:.45*lift);
  const upper=joint(shoulder,[0,0,0],mic?-.33:-.44-.2*sin(phase),0,j*angle);
  const elbow=upper(0,-14,0);
  const forearm=joint(upper,[0,-14,0],-1.1-.6*sin(phase),0,j*.29);
  const hand=mic?neck(6,0,13):forearm(0,-13,0);
  tube(shoulder(),elbow,4.6,3.8,jacket);ball(shoulder(),4.7,jacket);ball(elbow,4,jacket);
  tube(elbow,hand,3.8,3,jacket);tube(add(scale(hand,.8),scale(elbow,.2)),hand,3.5,3.5,trim,6,1,.5);
  ball(hand,3.5,skin,3.7,1);
  if(mic){tube(neck(10,-6,14),neck(2,5,13),1.4,1.6,black,6,1,3);ball(neck(2,5,13),3.1,'#adb3cc',3.1,3)}
 }
 tube(hips(),spine(0,22,0),9,12,jacket,count,.72);
 tube(spine(0,22,0),neck(),12,5,jacket,count,.72);
 if(queen||wealth||julian||green){
  const hem=hips(-sway*.5,queen?-34:-17,-1);
  tube(hem,hips(0,2,0),queen?18:14,9,jacket,count,.72,queen?7:0);
  tube(hem,add(hem,[0,1.6,0]),queen?18:14,queen?18:14,trim,count,.72,queen?8:1)
 }
 for(const j of [-1,1])tube(spine(j*8,23,6),spine(0,12,8),1.15,.78,trim,5,1,1);
 ball(spine(0,12,8),julian?3.5:2.2,gold,undefined,2);
 ball(head(),10.2,skin,11.6);
 const hair='#211b28';
 if(wealth||julian||main&&id===5)ball(head(0,-5,5),8.4,hair,6.9,2);
 for(let j of [-1,1]){
  ball(head(j*10,0,0),2.1,skin,3);
  if(green)poly([head(j*8,4,0),head(j*17,9,0),head(j*9,-3,1)],skin);
  if(wealth||green||id===4&&slot===-2){
   ball(head(j*4,1,10),4.8,black,3.5,2);tube(head(j*8,4,10),head(0,4,11),.65,.55,trim,5,1,3);
   ball(head(j*4-1,2,11),1,'#fef6c3',.5,3)
  }else{
   ball(head(j*4,1,9),2.35,ivory,1.9,2);ball(head(j*4,1,10),1.55,black,1.7,2);
   ball(head(j*4-.5,1.6,11),.55,ivory,.55,2);
   tube(head(j*6,4.5,9),head(j*2,4,10),.8,.65,hair,4,1,2)
  }
 }
 ball(head(0,-1.6,10),1.65,skin,1.2,2);ball(head(0,-5,10),2.75,black,1.3+groove*.6,2);
 ball(head(0,-4.7,11),2,ivory,.6,2);
 ball(head(0,8,0),10.6,green?'#428427':hair,6,1);
 if(julian)tube(head(-8,7,7),head(3,12,6),1.1,1.4,'#cdc8b9',6,1,4);
 if(queen){
  for(let j of [-1,1])for(let i=0;i<(slot<0?8:4);i++)ball(head(j*(10+sin(i)),8-i*4,1),slot===0?6:3,hair,4,1);
  tube(head(0,9,0),head(0,13,0),10,11,gold,10,1,5);
  for(let j=-1;j<=1;j++)poly([head(j*7-3,12,8),head(j*7,19+slot*2-Math.abs(j)*3,8),head(j*7+3,12,8)],gold,5)
 }else if(main&&id===5){
  tube(head(0,9,0),head(0,23,0),9,11,black,8,1,4);tube(head(0,8,0),head(0,10,0),15,15,gold,10,1,6)
 }else if(green){for(let i=-2;i<=2;i++)tube(head(i*3,8,5),head(i*4+4,16-Math.abs(i),0),3,.1,'#86da4d',5,1,5)}
 else if(!star)tube(head(0,7,1),head(0,9,1),10,10,trim,8,1,4);
 c.save();c.translate(x,y);c.scale(size,size);c.fillStyle='#08051b99';c.beginPath();c.ellipse(0,0,22,4,0,0,TAU);c.fill();
 faces.sort((a,b)=>a[0]-b[0]);for(const face of faces)face[1]();c.restore()
}
function cast(c,w,h,id,b,p,full,still){
 const k=Math.min(w/430,h/185),beat=still?0:b,power=still?0:p;
 if(full){
  for(const i of [-2,2,-1,1,0]){
   const queen=id===3&&Math.abs(i)<=1;
   actor(c,w*(.5+.185*i),h*(.92-.044*Math.abs(i)),k*(queen?1.05-i*.12:1.1-.15*Math.abs(i)),id,i,beat,power,i===0)
  }
 }else for(const i of [-1,1,0]) actor(c,w*(i===0?.27:i===1?.865:.10),h*.94,k*(i?.61:.91),id,i,beat,power,i===0)
}
// Separate random stream keeps note generation and timing independent of decoration.
let seed=0,pass=null,hat=0,lastBlock=-1,holidayShown=false;
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function reset(){seed=crypto.getRandomValues(new Uint32Array(1))[0];pass=null;holidayShown=false;lastBlock=-1;hat=Math.floor(random()*5)}
function begin(now,beat,energy,id,holiday){
 const sleigh=id===4||(holiday&&(!holidayShown||random()<.35));if(sleigh)holidayShown=true;
 pass={at:now,duration:Math.max(.01,16*beat*energy),id:sleigh?4:id,reverse:random()<.5};
 hat=sleigh?4:3
}
function paintKit(c){
 function oval(x,y,w,h,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill()}
 function stroke(f,width,...pts){c.strokeStyle=f;c.lineWidth=width;c.beginPath();for(const p of pts)c.lineTo(...p);c.stroke()}
 function shape(f,...pts){c.fillStyle=f;c.beginPath();for(const p of pts)c.lineTo(...p);c.closePath();c.fill()}
 return {oval,stroke,shape}
}
function outfit(c,x,y,h,b,g,still,active){
 const block=Math.floor(b/16);
 if(!active&&block!==lastBlock&&!still){lastBlock=block;hat=(hat+1+Math.floor(random()*4))%5}
 const {oval,stroke,shape}=paintKit(c);
 c.save();c.translate(x,y-h*.047);c.scale(h/100,h/100);c.rotate(still?0:Math.sin(b*PI*.5)*.09);
 const red='#ea2846',f=still?0:hat;
 if(f===4){
  const dx=9+(still?0:1.3*sin(b*3));
  shape(red,[-6,0],[-4,-6],[1,-9],[dx,-5],[5,-4],[6,0]);oval(dx,-5,1.7,1.7,ivory);stroke(ivory,2.2,[-6,0],[6,0])
 }else if(f===3){
  shape(gold,[-6,0],[-7,-7],[-3,-4],[0,-9],[3,-4],[7,-7],[6,0]);oval(0,-3,1.3,1.4,'#ed3458')
 }else if(f===2){
  shape('#282349',[-5,0],[-6,-8],[6,-8],[5,0]);stroke(g,1,[-5,-2],[5,-2]);stroke(ivory,1,[-8,0],[8,0])
 }else if(f===1){
  oval(0,-1,6,4.8,red);oval(0,-6,1.65,1.65,g);stroke(g,2,[-6,0],[6,0])
 }else{
  oval(0,-1,6,4,'#443b83');oval(-2,0,8,1.15,g);oval(0,-3,.85,.85,ivory)
 }
 c.restore()
}
function road(c,w,h,b,still){
 if(still)return;
 const block=Math.floor(b/8),phase=(b/8-block),key=Math.imul(block+1,1103515245)^seed;
 const side=key&1?1:-1,kind=(key>>>2)%3,travel=phase*phase;
 const {oval,stroke,shape}=paintKit(c);
 c.save();c.globalAlpha=Math.min(1,phase*10,(1-phase)*8)*.82;
 const color=['#66efff','#ff925d','#fa62bf'][kind];
 if(kind===0){
  for(const j of [-1,1])for(let k=0;k<5;k++){
   const z=(phase+k/5)%1,u=z*z,x=w*(.5+j*(.08+u*.49)),y=h*(.66+u*.37);
   stroke(color,1+u*3,[x,y],[x+w*j*u*.09,y+h*u*.068])
  }
 }else{
  const u=(.08+travel*.52),s=(.12+travel)*Math.min(w/650,h/300);
  c.translate(w*(.5+side*u),h*(.66+travel*.36));c.scale(side*s,s);
  stroke(color,2,[-22,0],[-80,-24]);stroke(color,1,[16,2],[-50,-27]);
  if(kind===1){
   shape(black,[-27,4],[-22,-7],[-12,-15],[12,-15],[25,-6],[27,4]);
   shape('#547a98',[-15,-7],[-10,-13],[10,-13],[16,-7]);
   stroke(color,2,[-26,2],[26,2]);for(const j of [-1,1])oval(j*18,-3,6,2,ivory)
  }else{
   shape(color,[-36,-6],[0,-1],[36,-6],[0,8]);oval(0,-3,10,6,black);oval(0,-3,6,2,ivory)
  }
 }
 c.restore()
}
function fly(c,w,h,now,still){
 if(!pass||still)return;
 const q=Math.min(1,Math.max(0,(now-pass.at)/pass.duration)),id=pass.id;
 const {oval,stroke,shape}=paintKit(c),red='#f32e43',ice='#9ef8ff';
 c.save();c.lineJoin='round';c.lineCap='round';
 c.translate(w*(pass.reverse?1.32-1.64*q:1.64*q-.32),h*(.345-.15*sin(PI*q)+.029*sin(4*PI*q)));
 const k=Math.min(w/490,h/230);c.scale(pass.reverse?-k:k,k);c.rotate(-.12*cos(q*PI));
 for(let i=0;i<22;i++){
  c.globalAlpha=(1-i/23)*.85;const x=-29-i*6,y=5+sin(i*2+q*31)*(4+i*.5);
  oval(x,y,1+i%3*.5,1+i%3*.5,i%2?gold:ivory)
 }
 c.globalAlpha=1;
 if(id===4){
  // Original Santa, gift sleigh and a galloping pair of reindeer.
  for(let n=0;n<2;n++){
   c.save();c.translate(51+n*40,-6+4*sin(26*q+n*2));
   stroke(gold,1.1,[-36,5],[7,1]);
   const fur='#b96632';
   for(let j of [-1,1])for(let r of [-1,1]){
    const f=cos(q*37+n+r*1.5)*6;
    stroke(fur,2.6,[j*8,2],[j*9+f,8],[j*11+f*1.6,11])
   }
   oval(0,0,12,6,fur);oval(-11,-2,3,2,ivory);
   stroke(fur,6,[8,0],[13,-10]);oval(15,-10,7,4,fur);
   oval(21,-10,2,2,red);oval(16,-11,1,1,black);
   stroke(ivory,1.7,[12,-12],[8,-18],[9,-22]);stroke(ivory,1.6,[9,-17],[5,-18],[4,-21]);
   stroke(red,2.6,[8,-6],[14,-3]);oval(12,-4,1.7,1.7,gold);c.restore()
  }
  stroke(gold,1.4,[12,2],[57,-4]);
  oval(-23,-5,14,15,'#b92338');oval(-1,-3,12,14,red);
  const wave=sin(q*40)*4;stroke(red,6,[2,-5],[13,-11],[15+wave,-19]);oval(15+wave,-19,4,4,ivory);
  oval(-2,-17,9,10,ivory);oval(0,-20,7,6,'#ffc395');oval(3,-20,1,1,black);oval(6,-17,2.5,2,'#ff8354');
  shape(red,[-10,-23],[-16,-29],[-4,-33],[6,-24]);stroke(ivory,3,[-10,-24],[6,-24]);oval(-16,-29,3,3,ivory);
  shape(red,[-40,-9],[-22,0],[12,0],[25,-7],[15,11],[-30,11]);
  stroke(gold,2.7,[-40,-9],[-22,0],[12,0],[25,-7]);stroke(gold,2.8,[-36,15],[18,15],[27,10]);oval(-9,6,3,3,gold)
 }else if(id===0||id===1){
  const f=id?ice:gold;
  shape(f,[-42,-19],[42,0],[-28,15],[-12,0]);shape('#365780',[-12,0],[42,0],[-15,6]);
  shape(ivory,[-18,-3],[42,0],[-5,-10])
 }else if(id===2){
  for(let j=0;j<6;j++){const dy=sin(q*26)*13;stroke(j%2?gold:ivory,5,[0,5],[-19,-12+j*4],[-41+j*3,-24+j*5+dy])}
  oval(0,4,9,7,gold);stroke(gold,4,[7,4],[7,-21],[20,-17])
 }else if(id===3){
  shape(gold,[-25,11],[-30,-18],[-13,-6],[0,-25],[13,-6],[30,-18],[25,11]);
  stroke(ivory,3,[-24,7],[24,7]);oval(0,-3,6,8,'#00cda0')
 }else{
  stroke(gold,2,[-11,4],[-6,21],[6,21],[11,4]);oval(0,-7,20,21,'#f33688');oval(0,-7,11,21,gold);oval(0,-7,4,21,'#5736ac');oval(0,21,8,5,gold)
 }
 c.restore()
}
reset();
// Cap expensive rig rasterization independently of note and input processing.
let layer,previous='',painted=-Infinity;
function cached(c,w,h,id,b,p,full,still){
 if(!root.document?.createElement)return cast(c,w,h,id,b,p,full,still);
 const k=Math.min(1,920/w,620/h),W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));
 const key=[W,H,id,full,still].join('/'),now=performance.now();
 if(!layer)layer=document.createElement('canvas');
 if(previous!==key||(!still&&now-painted>=1000/30)){
  if(layer.width!==W||layer.height!==H){layer.width=W;layer.height=H}
  const ctx=layer.getContext('2d');ctx.clearRect(0,0,W,H);cast(ctx,W,H,id,b,p,full,still);
  previous=key;painted=now
 }
 c.drawImage(layer,0,0,w,h)
}
root.VizionRig={cast:cached,outfit,begin,reset,road,fly,move:()=>Math.floor(random()*6)};
})(globalThis);
