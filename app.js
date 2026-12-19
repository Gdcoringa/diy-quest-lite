(() => {
'use strict';
const canvas=document.getElementById('view'),ctx=canvas.getContext('2d',{alpha:false});
const panel=document.getElementById('setup'),controls=document.getElementById('controls'),help=document.getElementById('help');
const status=document.getElementById('status'),light=document.getElementById('status-light');
let running=false,paused=false,sensorSeen=false,yaw=0,pitch=0,roll=0,zeroA=null,zeroB=null,zeroG=null;
let sensitivity=1,quality='low',raf=0,last=0,w=1,h=1,dpr=1,touch=false,tx=0,ty=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rad=v=>v*Math.PI/180;
function setStatus(s,ok=false){status.textContent=s;light.classList.toggle('ok',ok)}
function resize(){dpr=Math.min(devicePixelRatio||1,quality==='low'?1:1.5);w=canvas.width=Math.max(1,Math.floor(innerWidth*dpr));h=canvas.height=Math.max(1,Math.floor(innerHeight*dpr))}
function wrap(v){while(v>180)v-=360;while(v< -180)v+=360;return v}
function orientation(e){
 if(e.alpha===null&&e.beta===null&&e.gamma===null)return;
 sensorSeen=true;const a=Number(e.alpha||0),b=Number(e.beta||0),g=Number(e.gamma||0);
 if(zeroA===null){zeroA=a;zeroB=b;zeroG=g}
 yaw=wrap(a-zeroA)*sensitivity;pitch=clamp(wrap(b-zeroB)*sensitivity,-85,85);roll=clamp(wrap(g-zeroG)*sensitivity*.25,-35,35);
 setStatus('Sensor de movimento recebendo dados',true)
}
function enter(){running=true;paused=false;panel.classList.add('hidden');controls.classList.remove('hidden');help.classList.remove('hidden');resize();loop()}
async function startSensors(){
 if(!isSecureContext){setStatus('Abra o site por HTTPS para liberar os sensores.');return}
 if(!('DeviceOrientationEvent' in window)){setStatus('API de orientação indisponível neste navegador.');return}
 try{
  if(typeof DeviceOrientationEvent.requestPermission==='function'){
   const p=await DeviceOrientationEvent.requestPermission();if(p!=='granted'){setStatus('Permissão de sensores recusada.');return}
  }
  addEventListener('deviceorientation',orientation,true);
  addEventListener('deviceorientationabsolute',orientation,true);
  enter();setStatus('Aguardando leitura do sensor…');
  setTimeout(()=>{if(running&&!sensorSeen)setStatus('Sem leitura. Confira permissões do site e tente novamente.')},3500)
 }catch(e){setStatus('Não foi possível ativar: '+(e.message||'permissão recusada'))}
}
function recenter(){zeroA=zeroB=zeroG=null;yaw=pitch=roll=0;setStatus('Visão centralizada. Olhe para frente.',true)}
function project(x,y,z,eye){
 const ya=rad(yaw),pi=rad(pitch),ro=rad(roll);
 let X=x*Math.cos(ya)-z*Math.sin(ya),Z=x*Math.sin(ya)+z*Math.cos(ya);
 let Y=y*Math.cos(pi)-Z*Math.sin(pi);Z=y*Math.sin(pi)+Z*Math.cos(pi);
 const xx=X*Math.cos(ro)-Y*Math.sin(ro),yy=X*Math.sin(ro)+Y*Math.cos(ro);Z+=4.2;
 const f=Math.min(w,h)*.78;return [w/2+(xx-eye*.035)*f/Math.max(.25,Z),h/2-yy*f/Math.max(.25,Z)]
}
function line(a,b,color='#18314f',lw=dpr){ctx.strokeStyle=color;ctx.lineWidth=lw;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
function eye(x0,ew,offset){
 ctx.save();ctx.beginPath();ctx.rect(x0,0,ew,h);ctx.clip();ctx.fillStyle='#050a14';ctx.fillRect(x0,0,ew,h);
 const n=quality==='low'?22:50;for(let i=0;i<n;i++){ctx.fillStyle='rgba(125,170,230,.38)';ctx.fillRect(x0+(i*131+37)%Math.max(1,ew),(i*173+19)%h,dpr,dpr)}
 for(let z=-2;z<=8;z++)line(project(-7,-1.65,z,offset),project(7,-1.65,z,offset));
 for(let x=-7;x<=7;x++)line(project(x,-1.65,-2,offset),project(x,-1.65,8,offset));
 const q=[[-1.05,-.65,2],[1.05,-.65,2],[1.05,.85,2],[-1.05,.85,2]];
 for(let i=0;i<4;i++)line(project(...q[i],offset),project(...q[(i+1)%4],offset),'#55aaff',2*dpr);
 const p=project(0,.35,1.98,offset);ctx.textAlign='center';ctx.fillStyle='#d9edff';ctx.font=`bold ${14*dpr}px Arial`;ctx.fillText('DIY QUEST LITE',...p);
 ctx.fillStyle='#83a8d1';ctx.font=`${10*dpr}px Arial`;ctx.fillText('AMBIENTE DE TESTE',p[0],p[1]+18*dpr);
 ['PC','VR','LITE'].forEach((s,k)=>{const x=-2.6+k*2.6,z=1.2,pts=[[x-.42,-.25,z],[x+.42,-.25,z],[x+.42,.35,z],[x-.42,.35,z]];for(let i=0;i<4;i++)line(project(...pts[i],offset),project(...pts[(i+1)%4],offset),'#315a83',1.5*dpr);const c=project(x,.05,z,offset);ctx.fillStyle='#9acbff';ctx.font=`${11*dpr}px Arial`;ctx.fillText(s,c[0],c[1]+4*dpr)});
 ctx.restore()
}
function draw(){const half=w/2;eye(0,half,-1);eye(half,w-half,1)}
function loop(now=0){cancelAnimationFrame(raf);const tick=t=>{if(!running||paused)return;const interval=quality==='low'?1000/30:1000/60;if(t-last>=interval){last=t;draw()}raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
document.getElementById('start').onclick=startSensors;
document.getElementById('manual').onclick=()=>{removeEventListener('deviceorientation',orientation,true);enter();setStatus('Modo manual: arraste o dedo para olhar.',true)};
document.getElementById('recenter').onclick=recenter;
document.getElementById('pause').onclick=()=>{paused=!paused;document.getElementById('pause').textContent=paused?'▶ Continuar':'Ⅱ Pausar';if(!paused)loop();else cancelAnimationFrame(raf)};
document.getElementById('exit').onclick=()=>{running=false;cancelAnimationFrame(raf);controls.classList.add('hidden');help.classList.add('hidden');panel.classList.remove('hidden')};
document.getElementById('sensitivity').oninput=e=>{sensitivity=+e.target.value;document.getElementById('sens-value').textContent=sensitivity.toFixed(1).replace('.',',')+'x'};
document.getElementById('quality').onchange=e=>{quality=e.target.value;resize();if(running&&!paused)loop()};
canvas.addEventListener('touchstart',e=>{touch=true;tx=e.touches[0].clientX;ty=e.touches[0].clientY},{passive:true});
canvas.addEventListener('touchmove',e=>{if(!touch||sensorSeen)return;const t=e.touches[0];yaw-=(t.clientX-tx)*.45;pitch=clamp(pitch+(t.clientY-ty)*.35,-85,85);tx=t.clientX;ty=t.clientY},{passive:true});
canvas.addEventListener('touchend',()=>touch=false,{passive:true});
addEventListener('resize',()=>{resize();if(running&&!paused)draw()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else if(running&&!paused)loop()});
resize();draw();
})();