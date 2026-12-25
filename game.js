const canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
let W,H,scale=1,t=0,last=0;
function resize(){W=innerWidth;H=innerHeight;canvas.width=W*devicePixelRatio;canvas.height=H*devicePixelRatio;ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0)}addEventListener('resize',resize);resize();
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if([' ','arrowup','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k;const on=e=>{e.preventDefault();keys[k]=true};const off=e=>{e.preventDefault();keys[k]=false};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
const platforms=[{x:-200,y:520,w:900,h:90},{x:650,y:430,w:260,h:25},{x:950,y:350,w:240,h:25},{x:1190,y:520,w:520,h:90},{x:1450,y:390,w:260,h:25},{x:1710,y:300,w:230,h:25},{x:1940,y:520,w:650,h:90},{x:2180,y:410,w:220,h:25},{x:2480,y:330,w:280,h:25},{x:2770,y:520,w:520,h:90},{x:3010,y:410,w:210,h:25},{x:3290,y:520,w:1000,h:90},{x:3540,y:390,w:200,h:25},{x:3820,y:300,w:180,h:25},{x:4000,y:520,w:700,h:90},{x:4250,y:390,w:180,h:25},{x:4490,y:300,w:190,h:25},{x:4700,y:520,w:800,h:90},{x:5000,y:400,w:220,h:25},{x:5280,y:300,w:220,h:25},{x:5500,y:520,w:1100,h:90}];
const p={x:120,y:430,vx:0,vy:0,w:30,h:48,face:1,on:false,coyote:0,jumps:1,health:5,maxHealth:5,geo:0,soul:0,inv:0,att:0,dash:0,dashing:0,hasDash:false,hasWall:false};
let cam=0,boss=null,shake=0,won=false,started=false;
const enemies=[{x:760,y:382,w:42,h:48,health:3,alive:true,type:'crawler',vx:40},{x:1250,y:472,w:42,h:48,health:3,alive:true,type:'crawler',vx:-40},{x:2020,y:472,w:42,h:48,health:4,alive:true,type:'crawler',vx:45},{x:2870,y:472,w:42,h:48,health:4,alive:true,type:'crawler',vx:-45},{x:3400,y:472,w:42,h:48,health:5,alive:true,type:'crawler',vx:50},{x:4050,y:472,w:42,h:48,health:5,alive:true,type:'crawler',vx:-50},{x:4800,y:472,w:42,h:48,health:6,alive:true,type:'crawler',vx:55}];
const pickups=[{x:950,y:300,t:'dash',got:false},{x:2180,y:365,t:'geo',got:false},{x:3010,y:365,t:'geo',got:false},{x:3820,y:255,t:'wall',got:false},{x:5000,y:355,t:'geo',got:false},{x:5280,y:255,t:'geo',got:false}];
const benches=[{x:570,active:true},{x:1840,active:false},{x:3240,active:false},{x:4690,active:false}];
function areaName(){if(p.x<1200)return 'FORGOTTEN DEPTHS';if(p.x<2200)return 'MOSSBOUND HOLLOW';if(p.x<3300)return 'THE WEAVING';if(p.x<4400)return 'PALE ASCENT';if(p.x<5500)return 'THE LANTERN NAVE';return 'VOID SHRINE'}
function showArea(){const el=document.getElementById('area');el.textContent=areaName();el.classList.add('show');setTimeout(()=>el.classList.remove('show'),1800)}showArea();
function overlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function hurt(dmg,dir){if(p.inv>0)return;p.health-=dmg;p.inv=1.5;p.vx=dir*300;p.vy=-220;shake=.25;if(p.health<=0){p.health=p.maxHealth;p.x=570;p.y=430;p.vx=0;p.vy=0}}
function attack(){if(p.att>0)return;p.att=.22;for(const e of enemies)if(e.alive&&Math.abs(e.x-p.x)<75&&Math.abs(e.y-p.y)<75&&((p.face>0&&e.x>=p.x)||(p.face<0&&e.x<=p.x))){e.health--;p.soul=Math.min(100,p.soul+20);shake=.12;if(e.health<=0)e.alive=false;p.x+=(p.face*8)}if(boss&&boss.alive&&Math.abs(boss.x-p.x)<110&&Math.abs(boss.y-p.y)<100&&((p.face>0&&boss.x>=p.x)||(p.face<0&&boss.x<=p.x))){boss.health--;p.soul=Math.min(100,p.soul+25);shake=.18;if(boss.health<=0){boss.alive=false;won=true}}}
function loop(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;t+=dt;if(!started&&(!keys.left&&!keys.right&&!keys.jump&&!keys.attack&&!keys.dash)){}
update(dt);draw();requestAnimationFrame(loop)}
function update(dt){if(p.inv>0)p.inv-=dt;if(p.att>0)p.att-=dt;if(p.dash>0)p.dash-=dt;if(p.dashing>0)p.dashing-=dt;
let left=keys.left||keys.arrowleft,right=keys.right||keys.arrowright,jump=keys.jump||keys.arrowup||keys[' '],attackKey=keys.attack||keys.x,dashKey=keys.dash||keys.shift;
if(attackKey&&!p.attackHeld){attack()}p.attackHeld=attackKey;if(dashKey&&!p.dashHeld&&p.hasDash&&p.dash<=0){p.dashing=.18;p.dash=.8;p.vx=p.face*520;p.vy=0}p.dashHeld=dashKey;
if(p.dashing>0){p.vx=p.face*520}else{if(left||right)p.vx+=(left?-1:1)*1800*dt;if(!(left||right))p.vx*=Math.pow(.002,dt);p.vx=Math.max(-220,Math.min(220,p.vx));if(left)p.face=-1;if(right)p.face=1}
if(jump&&!p.jumpHeld&&p.coyote>0){p.vy=-410;p.coyote=0;p.on=false}p.jumpHeld=jump;if(!jump&&p.vy<-180)p.vy+=800*dt;
p.vy+=950*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.on=false;
for(const q of platforms){if(p.x+p.w>q.x&&p.x<q.x+q.w&&p.y+p.h>=q.y&&p.y+p.h-q.vy<q.y+20&&p.vy>=0){p.y=q.y-p.h;p.vy=0;p.on=true;p.coyote=.1}}
if(p.on)p.coyote=.1;else p.coyote-=dt;if(p.y>650){hurt(1,-p.face)}
if(p.hasWall){for(const q of platforms){if(p.x+p.w>q.x&&p.x<q.x+q.w&&p.y+p.h>q.y&&p.y<q.y+q.h&&((p.vx>0&&p.x+p.w-q.x<12)||(p.vx<0&&q.x+q.w-p.x<12))&&p.vy>100){p.vy=35}}}
for(const e of enemies){if(!e.alive)continue;e.x+=e.vx*dt;let ground=platforms.find(q=>e.x+e.w/2>q.x&&e.x+e.w/2<q.x+q.w&&Math.abs(q.y-(e.y+e.h))<15);if(!ground||e.x<ground.x||e.x+e.w>ground.x+ground.w)e.vx*=-1;if(overlap(p,e)&&p.dashing<=0)hurt(1,e.x>p.x?-1:1)}
for(const b of benches)if(Math.abs(p.x-b.x)<35&&p.y>470){b.active=true;p.health=p.maxHealth}
for(const q of pickups){if(!q.got&&overlap(p,{x:q.x-10,y:q.y-10,w:24,h:24})) {q.got=true;if(q.t==='dash'){p.hasDash=true;tip('SHADOW STEP — press Shift or dash')}if(q.t==='wall'){p.hasWall=true;tip('MONK CLAWS — cling to walls')}if(q.t==='geo'){p.geo+=100;}}}
p.x=Math.max(-100,Math.min(6500,p.x));if(p.x>5200&&p.x<5650&&!boss){boss={x:5900,y:470,w:82,h:80,health:16,alive:true,phase:0};}if(boss&&boss.alive){boss.phase+=dt;if(boss.phase>2.5){boss.phase=0;boss.vy=-420}boss.y=Math.min(470,boss.y+(boss.vy||0)*dt);boss.vy=(boss.vy||0)+900*dt;if(overlap(p,boss)&&p.dashing<=0)hurt(1,boss.x>p.x?-1:1)}
cam+=(p.x-W*.38-cam)*Math.min(1,dt*4);cam=Math.max(0,Math.min(5650-W,cam));document.getElementById('geo').textContent=String(p.geo).padStart(3,'0');document.getElementById('health').textContent='●'.repeat(p.health)+'○'.repeat(p.maxHealth-p.health);document.getElementById('soul').style.width=p.soul+'%';if(shake>0)shake-=dt;
const n=areaName();if(n!==document.body.dataset.area){document.body.dataset.area=n;showArea()}}
function tip(s){const el=document.getElementById('tip');el.textContent=s;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2400)}
function ellipse(x,y,rx,ry,c){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill()}
function draw(){ctx.save();if(shake>0)ctx.translate((Math.random()-.5)*8,(Math.random()-.5)*8);ctx.fillStyle='#090f14';ctx.fillRect(0,0,W,H);
// parallax cavern
for(let i=0;i<35;i++){let x=(i*219-cam*.16)%900-100;ctx.fillStyle=i%2?'#0d181f':'#101a20';ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+180,0);ctx.lineTo(x+90,220+i%4*35);ctx.closePath();ctx.fill()}ctx.fillStyle='#b9c8a5';ctx.globalAlpha=.08;for(let i=0;i<20;i++){ellipse((i*411-cam*.3)%1800,120+(i*73)%300,2,2,'#dce9bf')}ctx.globalAlpha=1;
ctx.translate(-cam,0);for(const q of platforms){ctx.fillStyle='#1a2829';ctx.fillRect(q.x,q.y,q.w,q.h);ctx.fillStyle='#536960';ctx.fillRect(q.x,q.y,q.w,5);ctx.fillStyle='#263638';for(let x=q.x+20;x<q.x+q.w;x+=55){ctx.beginPath();ctx.moveTo(x,q.y+5);ctx.lineTo(x+18,q.y+5);ctx.lineTo(x+10,q.y+20);ctx.fill()}}
// decorations
for(let x=180;x<6500;x+=330){ctx.fillStyle='#1b2a2d';ctx.fillRect(x,400-(x%3)*30,8,130-(x%2)*20);ellipse(x+4,395-(x%3)*30,25,10,'#263a34')}
for(const q of benches){ctx.fillStyle='#6a5e46';ctx.fillRect(q.x-28,510,56,8);ctx.fillStyle='#9e9271';ctx.fillRect(q.x-20,502,40,8)}
for(const e of enemies)if(e.alive){ctx.save();ctx.translate(e.x+e.w/2,e.y+e.h/2);ctx.fillStyle='#a9c2aa';ellipse(0,8,21,22,'#778e7a');ctx.fillStyle='#d9ebe4';ellipse(-7,-5,5,4,'#d9ebe4');ellipse(7,-5,5,4,'#d9ebe4');ctx.fillStyle='#101a18';ellipse(-7,-5,2,3,'#101a18');ellipse(7,-5,2,3,'#101a18');ctx.restore()}
for(const q of pickups)if(!q.got){ctx.fillStyle=(q.t==='dash'||q.t==='wall')?'#8fe0ff':'#d8bf70';ctx.globalAlpha=.8+.2*Math.sin(t*4);ellipse(q.x,q.y,12,12,ctx.fillStyle);ctx.globalAlpha=1}
if(boss&&boss.alive){ctx.save();ctx.translate(boss.x+boss.w/2,boss.y+boss.h/2);ellipse(0,0,44,42,'#7d2032');ellipse(-30,-10,18,28,'#5f1827');ellipse(30,-10,18,28,'#5f1827');ellipse(0,-20,22,19,'#d8bdca');ctx.fillStyle='#ffe9d8';ellipse(-10,-15,5,8,'#fff');ellipse(10,-15,5,8,'#fff');ctx.restore();ctx.fillStyle='#301820';ctx.fillRect(boss.x-20,boss.y-35,120,7);ctx.fillStyle='#d3a75c';ctx.fillRect(boss.x-18,Math.max(boss.y-33,boss.y-35),116*(boss.health/16),3)}
// player
ctx.save();ctx.translate(p.x+p.w/2,p.y+p.h/2);if(p.inv>0&&Math.floor(t*20)%2){ctx.restore();ctx.restore();ctx.restore();return;}ctx.scale(p.face,1);ctx.fillStyle='#161f22';ellipse(0,12,17,23,'#161f22');ellipse(0,-12,20,15,'#e8eeee');ellipse(-15,-19,9,7,'#dfe8e7');ellipse(15,-19,9,7,'#dfe8e7');ctx.fillStyle='#12191b';ellipse(-7,-12,3,5,'#12191b');ellipse(7,-12,3,5,'#12191b');if(p.att>0){ctx.strokeStyle='#cbe4df';ctx.lineWidth=5;ctx.beginPath();ctx.arc(22,0,30,-1.1,1.1);ctx.stroke()}ctx.restore();
ctx.restore();if(won){ctx.fillStyle='#070b0dcc';ctx.fillRect(0,0,W,H);ctx.fillStyle='#e6ece8';ctx.textAlign='center';ctx.font='32px Georgia';ctx.fillText('THE VOID IS QUIET',W/2,H/2-10);ctx.font='14px Georgia';ctx.fillText('A shrine opens beyond the dark',W/2,H/2+25)}ctx.restore();requestAnimationFrame(loop)}
