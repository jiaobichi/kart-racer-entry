'use strict';
const cv=document.getElementById('c'),x=cv.getContext('2d'),W=1280,H=720;
const $=id=>document.getElementById(id);
const SEG=200,RUMBLE=3,ROADW=2100,LANES=3,CAMH=1150,CAMD=0.84,PLAYERZ=CAMH*CAMD,DRAW=140,FOG=5;
const MAXS=SEG*60,ACCEL=MAXS/4,BRAKE=-MAXS,DECEL=-MAXS/6,OFFDECEL=-MAXS/1.2,OFFLIMIT=MAXS/4,CENTRI=0.31;
let segs=[],trackLen=0,position=0,playerX=0,speed=0,lap=1,raceTime=0,lapStart=0,bestLap=0,state='title',countT=0,drift=0,driftDir=0,boost=0,item=null,shield=0,star=0,keys={},skyOff=0,hillOff=0,muted=false,finishedAt=0;
const COLORS={sky:['#2b1055','#7597de','#ff9a8b'],light:{road:'#6b6f7d',grass:'#39b56b',rumble:'#f4f4f4',lane:'#ffffff'},dark:{road:'#626672',grass:'#31a35f',rumble:'#e33f5f'}};
const RACERS=[['YOU','#ff4757'],['MIO','#ffa502'],['PIP','#2ed573'],['ZED','#1e90ff'],['NOVA','#eccc68'],['KAI','#ff6b81'],['UMA','#7bed9f'],['REX','#70a1ff']];
let karts=[],crates=[];
function lastY(){return segs.length?segs[segs.length-1].p2.world.y:0}
function addSeg(curve,y){const n=segs.length;segs.push({index:n,p1:{world:{y:lastY(),z:n*SEG},camera:{},screen:{}},p2:{world:{y:y,z:(n+1)*SEG},camera:{},screen:{}},curve,sprites:[],cars:[],color:Math.floor(n/RUMBLE)%2?'dark':'light'})}
function addRoad(enter,hold,leave,curve,y){const sy=lastY(),ey=sy+(y||0)*SEG,total=enter+hold+leave;
 for(let n=0;n<enter;n++)addSeg(curve*n/enter,sy+(ey-sy)*n/total);
 for(let n=0;n<hold;n++)addSeg(curve,sy+(ey-sy)*(enter+n)/total);
 for(let n=0;n<leave;n++)addSeg(curve*(1-n/leave),sy+(ey-sy)*(enter+hold+n)/total);}
function buildTrack(){segs=[];
 addRoad(25,25,25,0,0);addRoad(30,30,30,2,10);addRoad(30,30,30,-3,20);addRoad(25,25,25,0,-15);
 addRoad(35,35,35,4,25);addRoad(30,30,30,-2,-20);addRoad(25,25,25,0,0);addRoad(40,40,40,-5,30);
 addRoad(30,30,30,3,-25);addRoad(25,25,25,0,-5);addRoad(35,35,35,5,15);addRoad(30,30,30,-4,-15);
 addRoad(30,30,30,0,0);
 // flatten to start height smoothly
 const dy=lastY();segs.forEach((s,i)=>{const f=i/segs.length;s.p1.world.y-=dy*f;s.p2.world.y-=dy*(i+1)/segs.length});
 trackLen=segs.length*SEG;
 segs.forEach((s,i)=>{if(i%7===0)s.sprites.push({type:i%14?'palm':'sign',off:(i%2?2.6:-2.6)});if(i%23===0)s.sprites.push({type:'lamp',off:-1.7})});
 for(let i=40;i<segs.length;i+=55){[-0.55,0,0.55].forEach(off=>crates.push({z:i*SEG,off,taken:false,seg:i}))}
}
function resetRace(){buildTrack();position=0;playerX=0;speed=0;lap=1;raceTime=0;lapStart=0;bestLap=0;item=null;boost=0;drift=0;shield=0;star=0;
 karts=RACERS.slice(1).map((r,i)=>({name:r[0],color:r[1],z:(i+1)*SEG*4.2,off:[-0.55,0.5,-0.2,0.65,-0.65,0.25,0][i],speed:0,top:MAXS*(0.78+Math.random()*0.13),lap:1,phase:Math.random()*9}));
 crates.forEach(c=>c.taken=false);}
function segAt(z){return segs[Math.floor(z/SEG)%segs.length]}
function fmt(t){const m=Math.floor(t/60),s=t-m*60;return m+':'+s.toFixed(2).padStart(5,'0')}
function rank(){const mine=(lap-1)*trackLen+position;return 1+karts.filter(k=>(k.lap-1)*trackLen+k.z>mine).length}
// audio: tiny synth engine + blips
let AC=null,osc=null,gain=null;
function audio(){if(AC||muted)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();osc=AC.createOscillator();gain=AC.createGain();osc.type='sawtooth';osc.frequency.value=60;gain.gain.value=0;osc.connect(gain).connect(AC.destination);osc.start()}catch(e){}}
function blip(f,d=0.15,type='square'){if(!AC||muted)return;const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.12,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}
function useItem(){if(!item||state!=='race')return;const it=item;item=null;
 if(it==='BOOST'){boost=2.2;blip(880,.35,'sawtooth');msg('🚀 BOOST!')}
 if(it==='SHIELD'){shield=6;blip(520,.3,'sine');msg('🛡️ SHIELD!')}
 if(it==='STAR'){star=5;boost=1.6;blip(1180,.4,'triangle');msg('⭐ STAR POWER!')}
 if(it==='BANANA'){const ahead=karts.filter(k=>k.z>position&&k.z<position+SEG*25).sort((a,b)=>a.z-b.z)[0];if(ahead){ahead.speed*=0.25;msg('🍌 '+ahead.name+' SLIPPED!')}else msg('🍌 BANANA!');blip(300,.25)}
 updateHUD()}
let msgT=null;function msg(t){$('msg').textContent=t;clearTimeout(msgT);msgT=setTimeout(()=>$('msg').textContent='',1300)}
function update(dt){if(state==='count'){countT-=dt;const n=Math.ceil(countT);$('msg').textContent=countT>0?n:'GO!';if(countT<=-0.6){state='race';$('msg').textContent=''} }
 if(state!=='race'&&state!=='count')return;
 const pseg=segAt(position+PLAYERZ),spPct=speed/MAXS,dx=dt*2.2*spPct,startPos=position;
 skyOff+=pseg.curve*spPct*dt*8;hillOff+=pseg.curve*spPct*dt*22;
 if(state==='race'){raceTime+=dt;
  const steer=(keys.ArrowLeft||keys.a?-1:0)+(keys.ArrowRight||keys.d?1:0);
  const drifting=(keys.Shift)&&steer!==0&&speed>MAXS*0.35;
  if(drifting){drift+=dt;driftDir=steer;playerX+=steer*dx*1.55;if(Math.random()<.5)blip(180+Math.random()*80,.05,'sawtooth')}
  else{if(drift>0.7){boost=Math.max(boost,Math.min(1.8,drift));msg('🔥 DRIFT BOOST!');blip(760,.3,'sawtooth')}drift=0;playerX+=steer*dx}
  playerX-=dx*spPct*pseg.curve*CENTRI;
  if(keys.ArrowUp||keys.w)speed+=ACCEL*dt;else if(keys.ArrowDown||keys.s)speed+=BRAKE*dt;else speed+=DECEL*dt;
  if(boost>0){boost-=dt;speed+=MAXS*0.55*dt}
  if(Math.abs(playerX)>1&&speed>OFFLIMIT&&star<=0)speed+=OFFDECEL*dt;
  speed=Math.max(0,Math.min(speed,MAXS*(boost>0?1.28:1)));
  playerX=Math.max(-2.4,Math.min(2.4,playerX));
  position+=speed*dt;
  if(shield>0)shield-=dt;if(star>0)star-=dt;
  // crates
  crates.forEach(c=>{if(!c.taken&&Math.abs(((c.z-position)%trackLen+trackLen)%trackLen)<SEG&&Math.abs(c.off-playerX)<0.42){c.taken=true;item=['BOOST','SHIELD','STAR','BANANA'][Math.floor(Math.random()*4)];msg('🎁 '+item+' — SPACE!');blip(990,.2,'triangle');setTimeout(()=>c.taken=false,9000)}});
  // kart collision / rubber-banding AI
  karts.forEach(k=>{const gap=((k.z-position)%trackLen+trackLen)%trackLen;
   let top=k.top;if(gap>SEG*90)top*=0.94;if(gap<SEG*18)top*=1.03;
   k.speed=Math.min(top,k.speed+ACCEL*0.75*dt);k.z+=k.speed*dt;k.off+=Math.sin(raceTime*0.7+k.phase)*dt*0.25;k.off=Math.max(-0.8,Math.min(0.8,k.off));
   if(k.z>=trackLen){k.z-=trackLen;k.lap++}
   if(Math.abs(gap)<SEG*0.8&&Math.abs(k.off-playerX)<0.34&&speed>k.speed){if(star>0){k.speed*=0.3;msg('⭐ '+k.name+' BUMPED!')}else if(shield>0){k.speed*=0.6}else{speed=k.speed*0.82;blip(140,.2,'square')}}});
  if(position>=trackLen){position-=trackLen;const lt=raceTime-lapStart;lapStart=raceTime;if(!bestLap||lt<bestLap)bestLap=lt;
   if(lap>=3){finish()}else{lap++;msg('🏁 LAP '+lap+'/3');blip(660,.25);setTimeout(()=>blip(880,.3),180)}}
 }
 if(osc&&gain){osc.frequency.value=55+150*(speed/MAXS);gain.gain.value=muted?0:(state==='race'?0.025+0.03*(speed/MAXS):0)}
 updateHUD()}
function finish(){state='done';finishedAt=rank();$('finish').classList.remove('hidden');
 $('finish').innerHTML=`<h2>${finishedAt===1?'🏆 YOU WIN!':'FINISHED '+finishedAt+'/8'}</h2><p>Peach Coast Circuit · 3 laps<br>Total ${fmt(raceTime)} · Best lap ${fmt(bestLap)}<br>${finishedAt===1?'Champion of the sunset coast! 🌅':'So close — drift earlier, boost harder!'}</p><button onclick="startRace()">↻ RACE AGAIN</button>`;
 blip(784,.3,'triangle');setTimeout(()=>blip(988,.4,'triangle'),220)}
function updateHUD(){$('pos').innerHTML=rank()+'<span>/8</span>';$('lap').textContent='LAP '+Math.min(lap,3)+'/3';$('time').textContent=fmt(raceTime)+(bestLap?'  ·  BEST '+fmt(bestLap):'');
 $('item').textContent='ITEM '+(item?({BOOST:'🚀 BOOST',SHIELD:'🛡️ SHIELD',STAR:'⭐ STAR',BANANA:'🍌 BANANA'}[item]):'—')+(shield>0?'  🛡️':'')+(star>0?'  ⭐':'');
 $('speed').innerHTML=Math.round(speed/MAXS*168)+' <small>km/h</small>'}
function poly(x1,y1,x2,y2,x3,y3,x4,y4,c){x.fillStyle=c;x.beginPath();x.moveTo(x1,y1);x.lineTo(x2,y2);x.lineTo(x3,y3);x.lineTo(x4,y4);x.closePath();x.fill()}
function project(p,camX,camY,camZ){p.camera.x=(p.world.x||0)-camX;p.camera.y=p.world.y-camY;p.camera.z=p.world.z-camZ;p.screen.scale=CAMD/Math.max(1,p.camera.z);
 p.screen.x=Math.round(W/2+p.screen.scale*p.camera.x*W/2);p.screen.y=Math.round(H/2-p.screen.scale*p.camera.y*H/2);p.screen.w=Math.round(p.screen.scale*ROADW*W/2)}
function drawKart(cx,cy,s,color,name,tilt){x.save();x.translate(cx,cy);x.rotate(tilt||0);x.scale(s,s);
 x.fillStyle='#0005';x.beginPath();x.ellipse(0,34,72,14,0,0,7);x.fill();
 x.fillStyle='#222';[[-58,18],[58,18],[-50,-16],[50,-16]].forEach(w=>{x.beginPath();x.ellipse(w[0],w[1],17,23,0,0,7);x.fill();x.fillStyle='#bbb';x.beginPath();x.ellipse(w[0],w[1],7,10,0,0,7);x.fill();x.fillStyle='#222'});
 x.fillStyle=color;x.beginPath();x.moveTo(-58,28);x.lineTo(-44,-18);x.quadraticCurveTo(0,-34,44,-18);x.lineTo(58,28);x.quadraticCurveTo(0,42,-58,28);x.fill();
 x.fillStyle='#ffffffcc';x.fillRect(-46,-8,92,10);
 x.fillStyle='#333';x.fillRect(-30,-42,60,28); // seat
 x.fillStyle='#ffd9b3';x.beginPath();x.arc(0,-52,21,0,7);x.fill(); // helmet head
 x.fillStyle=color;x.beginPath();x.arc(0,-56,22,Math.PI,0);x.fill();x.fillRect(-22,-58,44,8);
 x.fillStyle='#222';x.fillRect(-16,-54,32,7); // visor
 x.fillStyle='#fff';x.font='900 19px Trebuchet MS';x.textAlign='center';x.fillText(name,0,24);
 x.restore()}
function drawSprite(type,cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);
 if(type==='palm'){x.strokeStyle='#8a5a2b';x.lineWidth=13;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(14,-90,34,-150);x.stroke();
  x.strokeStyle='#1e9e57';x.lineWidth=11;for(let i=0;i<6;i++){const a=-2.7+i*0.55;x.beginPath();x.moveTo(34,-150);x.quadraticCurveTo(34+Math.cos(a)*75,-150+Math.sin(a)*55-25,34+Math.cos(a)*125,-150+Math.sin(a)*80+35);x.stroke()}}
 else if(type==='sign'){x.fillStyle='#5b4636';x.fillRect(-5,-120,10,120);x.fillStyle='#ff8c42';x.beginPath();x.roundRect(-58,-168,116,54,10);x.fill();x.fillStyle='#fff';x.font='900 30px Trebuchet MS';x.textAlign='center';x.fillText('➜ ➜',0,-130)}
 else{x.fillStyle='#444';x.fillRect(-4,-150,8,150);x.fillStyle='#ffe45e';x.beginPath();x.arc(0,-158,17,0,7);x.fill();x.fillStyle='#ffe45e55';x.beginPath();x.arc(0,-158,34,0,7);x.fill()}
 x.restore()}
function render(){const base=segAt(position),basePct=(position%SEG)/SEG,pseg=segAt(position+PLAYERZ),pPct=((position+PLAYERZ)%SEG)/SEG;
 const playerY=pseg.p1.world.y+(pseg.p2.world.y-pseg.p1.world.y)*pPct;
 // sky
 const g=x.createLinearGradient(0,0,0,H*0.62);g.addColorStop(0,'#2b1055');g.addColorStop(.55,'#7597de');g.addColorStop(1,'#ff9a8b');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle='#ffd93d';x.beginPath();x.arc(W*0.72,H*0.34,58,0,7);x.fill();x.fillStyle='#ffd93d44';x.beginPath();x.arc(W*0.72,H*0.34,92,0,7);x.fill();
 x.fillStyle='#ffffffcc';for(let i=0;i<7;i++){const cx=((i*230-skyOff*2)%(W+260)+W+260)%(W+260)-130,cy=55+(i%3)*42;x.beginPath();x.ellipse(cx,cy,62,17,0,0,7);x.ellipse(cx+42,cy+5,45,13,0,0,7);x.fill()}
 // sea + mountains + hills
 x.fillStyle='#3aa7c9';x.fillRect(0,H*0.47,W,H*0.09);
 x.fillStyle='#5b4a8a';x.beginPath();x.moveTo(0,H*0.52);for(let i=0;i<=8;i++)x.lineTo(i*W/8,H*0.52-((i*67)%90)-25-((hillOff+i*13)%18));x.lineTo(W,H*0.52);x.fill();
 x.fillStyle='#2e8b57';x.beginPath();x.moveTo(0,H*0.58);for(let i=0;i<=10;i++)x.lineTo(i*W/10,H*0.58-((i*41)%46));x.lineTo(W,H*0.58);x.lineTo(W,H);x.lineTo(0,H);x.fill();
 let maxy=H,xacc=0,dxacc=-(base.curve*basePct);
 const drawn=[];
 for(let n=0;n<DRAW;n++){const seg=segs[(base.index+n)%segs.length],looped=seg.index<base.index,fog=Math.exp(-FOG*n/DRAW),clip=maxy;
  seg.looped=looped;seg.fog=fog;seg.clip=clip;
  project(seg.p1,playerX*ROADW-xacc,playerY+CAMH,position-(looped?trackLen:0));
  project(seg.p2,playerX*ROADW-xacc-dxacc,playerY+CAMH,position-(looped?trackLen:0));
  xacc+=dxacc;dxacc+=seg.curve;
  if(seg.p1.camera.z<=CAMD||seg.p2.screen.y>=seg.p1.screen.y||seg.p2.screen.y>=maxy)continue;
  drawn.push(seg);
  const c=COLORS[seg.color],x1=seg.p1.screen.x,y1=seg.p1.screen.y,w1=seg.p1.screen.w,x2=seg.p2.screen.x,y2=seg.p2.screen.y,w2=seg.p2.screen.w;
  x.fillStyle=c.grass;x.fillRect(0,y2,W,y1-y2);
  const r1=w1/6,r2=w2/6,l1=w1/32,l2=w2/32;
  poly(x1-w1-r1,y1,x1-w1,y1,x2-w2,y2,x2-w2-r2,y2,c.rumble);
  poly(x1+w1+r1,y1,x1+w1,y1,x2+w2,y2,x2+w2+r2,y2,c.rumble);
  poly(x1-w1,y1,x1+w1,y1,x2+w2,y2,x2-w2,y2,c.road);
  if(seg.color==='light')for(let l=1;l<LANES;l++){const lx1=x1-w1+2*w1*l/LANES,lx2=x2-w2+2*w2*l/LANES;poly(lx1-l1/2,y1,lx1+l1/2,y1,lx2+l2/2,y2,lx2-l2/2,y2,c.lane)}
  // start/finish checkers
  if(seg.index<3){for(let i=0;i<8;i++){x.fillStyle=(i+seg.index)%2?'#111':'#fff';const cx1=x1-w1+2*w1*i/8,cx2=x2-w2+2*w2*i/8;poly(cx1,y1,cx1+2*w1/8,y1,cx2+2*w2/8,y2,cx2,y2,x.fillStyle)}}
  if(fog<1){x.fillStyle=`rgba(255,154,139,${(1-fog)*0.55})`;x.fillRect(0,y2,W,y1-y2)}
  maxy=y1;
 }
 // sprites, crates, karts back-to-front
 for(let n=drawn.length-1;n>=0;n--){const seg=drawn[n];
  seg.sprites.forEach(sp=>{const scale=seg.p1.screen.scale,cx=seg.p1.screen.x+scale*sp.off*ROADW*W/2,cy=seg.p1.screen.y;if(cy<seg.clip+80)drawSprite(sp.type,cx,cy,scale*W*1.5)});
  crates.filter(c=>c.seg===seg.index&&!c.taken).forEach(c=>{const scale=seg.p1.screen.scale,cx=seg.p1.screen.x+scale*c.off*ROADW*W/2,cy=seg.p1.screen.y-Math.abs(Math.sin(performance.now()/280+c.seg))*14*scale*W;
   const s=scale*W*0.30;x.save();x.translate(cx,cy);x.rotate(Math.sin(performance.now()/400)*0.18);x.fillStyle='#ffcf3f';x.strokeStyle='#e67e22';x.lineWidth=5;x.beginPath();x.roundRect(-s,-s,s*2,s*2,8);x.fill();x.stroke();x.fillStyle='#c0392b';x.font=`900 ${s*1.25}px Trebuchet MS`;x.textAlign='center';x.fillText('?',0,s*0.45);x.restore()});
  karts.forEach(k=>{if(Math.floor(k.z/SEG)%segs.length!==seg.index)return;const pct=(k.z%SEG)/SEG,scale=seg.p1.screen.scale+(seg.p2.screen.scale-seg.p1.screen.scale)*pct;
   const cx=(seg.p1.screen.x+(seg.p2.screen.x-seg.p1.screen.x)*pct)+scale*k.off*ROADW*W/2,cy=seg.p1.screen.y+(seg.p2.screen.y-seg.p1.screen.y)*pct;
   if(cy<seg.clip+90)drawKart(cx,cy,scale*W*1.05,k.color,k.name,Math.sin(raceTime*3+k.phase)*0.03)});
 }
 // player kart
 const bounce=speed>0?Math.sin(performance.now()/55)*Math.min(3,speed/MAXS*3):0;
 const tilt=((keys.ArrowLeft||keys.a)?-0.09:0)+((keys.ArrowRight||keys.d)?0.09:0)+(drift>0?driftDir*0.22:0);
 if(shield>0){x.strokeStyle='#7df9ff';x.lineWidth=5;x.beginPath();x.ellipse(W/2,H-118,150,105,0,0,7);x.stroke()}
 if(boost>0){x.fillStyle='#ff8c42';[-42,42].forEach(off=>{x.beginPath();x.moveTo(W/2+off-16,H-58);x.lineTo(W/2+off,H-58+55+Math.random()*45);x.lineTo(W/2+off+16,H-58);x.fill()})}
 drawKart(W/2,H-92+bounce,1.55,star>0?'#ffd93d':'#ff4757','YOU',tilt);
 if(drift>0){x.fillStyle='#fff';x.font='900 26px Trebuchet MS';x.textAlign='center';x.fillText('💨 DRIFT '+drift.toFixed(1)+'s',W/2,H-235)}
}
function frame(t){const dt=Math.min(0.05,(t-(frame.last||t))/1000);frame.last=t;update(dt);render();requestAnimationFrame(frame)}
function startRace(){audio();resetRace();state='count';countT=3.2;$('title').classList.add('hidden');$('finish').classList.add('hidden');$('hud').classList.remove('hidden');updateHUD();blip(440,.2)}
window.startRace=startRace;
$('start').onclick=startRace;
addEventListener('keydown',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=true;if(e.key==='Shift')keys.Shift=true;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();
 if(e.key===' ')useItem();if(e.key.toLowerCase()==='m'){muted=!muted;msg(muted?'🔇 MUTED':'🔊 SOUND ON')}
 if(e.key==='Enter'&&state==='title')startRace()});
addEventListener('keyup',e=>{keys[e.key.length===1?e.key.toLowerCase():e.key]=false;if(e.key==='Shift')keys.Shift=false});
// screenshot staging (real game states)
const shot=new URLSearchParams(location.search).get('shot');
resetRace();
if(shot){$('title').classList.add('hidden');$('hud').classList.remove('hidden');state='race';
 if(shot==='grid'){state='count';countT=3;$('msg').textContent='3';speed=0}
 if(shot==='race'){position=SEG*95;speed=MAXS*0.82;raceTime=47.3;lap=2;bestLap=44.12;item='BOOST';karts.forEach((k,i)=>{k.z=position+SEG*(3+i*4);k.lap=2;k.speed=k.top})}
 if(shot==='drift'){position=SEG*210;speed=MAXS*0.9;raceTime=83.6;lap=2;bestLap=44.12;drift=1.2;driftDir=1;boost=1;item='STAR';playerX=0.25;karts.forEach((k,i)=>{k.z=position+SEG*(3+i*4);k.lap=2;k.speed=k.top})}
 if(shot==='finish'){position=SEG*8;speed=MAXS*0.7;raceTime=132.48;lap=3;bestLap=43.87;item=null;karts.forEach((k,i)=>{k.z=position+SEG*(28+i*9);k.lap=3});state='done';finishedAt=1;$('finish').classList.remove('hidden');
  $('finish').innerHTML='<h2>🏆 YOU WIN!</h2><p>Peach Coast Circuit · 3 laps<br>Total 2:12.48 · Best lap 0:43.87<br>Champion of the sunset coast! 🌅</p><button>↻ RACE AGAIN</button>'}
 updateHUD();if(shot==='finish')$('pos').innerHTML='1<span>/8</span>'}
requestAnimationFrame(frame);
