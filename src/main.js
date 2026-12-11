import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game-root');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc6df);
scene.fog = new THREE.Fog(0x9bc6df, 24, 55);

const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 20, 25);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f7ff, 0x426044, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-5, 14, 8); sun.castShadow = true;
sun.shadow.mapSize.set(1024,1024); scene.add(sun);

const mat = (color, roughness=0.8) => new THREE.MeshStandardMaterial({color, roughness});
const green1=mat(0x248b55), green2=mat(0x2d9a5d), white=mat(0xffffff), navy=mat(0x17365d), yellow=mat(0xffc928), skin=mat(0xf0b58a), black=mat(0x14202b), red=mat(0xe34c48);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(22,14), green1); floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
for(let i=0;i<7;i++){
  const stripe=new THREE.Mesh(new THREE.PlaneGeometry(22,2),i%2?green1:green2);
  stripe.rotation.x=-Math.PI/2; stripe.position.set(0,0.006,-6+i*2); scene.add(stripe);
}
function line(points, material=white, radius=0.035){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*8),radius,6,false),material); mesh.position.y=.025; scene.add(mesh); return mesh;
}
line([[-10.5,0,-6.5],[10.5,0,-6.5],[10.5,0,6.5],[-10.5,0,6.5],[-10.5,0,-6.5]]);
line([[0,0,-6.5],[0,0,6.5]]);
const circle=[]; for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;circle.push([1.7*Math.cos(a),0,1.7*Math.sin(a)]);} line(circle);
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
// Goals at both ends of the rectangular futsal court.
for(const z of [-6.75,6.75]){
  for(const x of [-2.1,2.1]) box(.13,2.1,.13,white,x,1.05,z);
  box(4.2,.13,.13,white,0,2.1,z);
  const netZ=z<0?-6.55:6.55;
  for(let i=0;i<7;i++) box(.025,1.9,.025,white,-1.8+i*.6,.95,netZ);
  for(let i=0;i<4;i++) box(4,.025,.025,white,0,.25+i*.45,netZ);
}
line([[-4.5,0,-6.5],[-4.5,0,-4.4],[-3.4,0,-3.3],[3.4,0,-3.3],[4.5,0,-4.4],[4.5,0,-6.5]]);
// Audience walls and arena trim
box(22,1,.25,mat(0x30445d),0,.5,-7.2);
box(22,1,.25,mat(0x30445d),0,.5,7.2);
for(let x=-9;x<=9;x+=1.5){box(.7,.5,.5,mat(x%3?0x36516b:0xf0b83d),x,.35,-7.55);box(.7,.5,.5,mat(0x36516b),x,.35,7.55);}

function makePlayer(color, x, z, isKeeper=false){
  const g=new THREE.Group();
  const shirt=new THREE.Mesh(new THREE.CylinderGeometry(.34,.42,.72,12),mat(color));
  shirt.position.y=1.05; shirt.castShadow=true; g.add(shirt);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.25,14,12),skin); head.position.y=1.62; head.castShadow=true; g.add(head);
  const shorts=new THREE.Mesh(new THREE.CylinderGeometry(.3,.34,.3,10),navy); shorts.position.y=.55; g.add(shorts);
  for(const dx of [-.17,.17]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,.48,8),black);leg.position.set(dx,.24,0);g.add(leg);}
  const badge=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),yellow);badge.position.set(0,1.1,-.34);g.add(badge);
  g.position.set(x,0,z); scene.add(g); return g;
}
const player=makePlayer(0x287bd0,0,4.2);
const farKeeper=makePlayer(0xe84c4c,0,-5.75,true);
const nearKeeper=makePlayer(0x25c878,0,5.75,true);
const opponent=makePlayer(0xf0a52e,2.8,-1.2);
const ball=new THREE.Mesh(new THREE.SphereGeometry(.23,20,16),mat(0xffffff,.45));ball.position.set(0,.24,2.6);ball.castShadow=true;scene.add(ball);
const ballMark=new THREE.Mesh(new THREE.CircleGeometry(.23,24),mat(0x111827));ballMark.rotation.x=-Math.PI/2;ballMark.position.y=.015;ball.add(ballMark);

let score=0, opponentScore=0, playing=false, paused=false, vx=0, vz=0, ballVx=0, ballVz=0, shotCooldown=0, opponentShotCooldown=0;
const scoreEl=document.querySelector('#score'), message=document.querySelector('#message');
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
function updateScore(){scoreEl.textContent=`${fa(score)} - ${fa(opponentScore)}`;}
function say(t){message.textContent=t;}
function resetBall(){ball.position.set(0,.24,2.6);ballVx=0;ballVz=0;player.position.set(0,0,4.2);opponent.position.set(2.8,0,-1.2);farKeeper.position.x=0;nearKeeper.position.x=0;}
function kick(power, lift=0.08){
  const dx=ball.position.x-player.position.x, dz=ball.position.z-player.position.z;
  if(Math.hypot(dx,dz)>1.65){say('برای ضربه به توپ نزدیک‌تر شو');return;}
  ballVx=THREE.MathUtils.clamp(dx*.45,-.9,.9);
  ballVz=-power; ball.position.y=.27+lift; shotCooldown=.25;
}
document.querySelector('#shoot').addEventListener('pointerdown',e=>{e.preventDefault();if(playing&&!paused)kick(.24,.18);});
document.querySelector('#pass').addEventListener('pointerdown',e=>{e.preventDefault();if(playing&&!paused)kick(.13,.04);});
document.querySelector('#start').onclick=()=>{document.querySelector('#start-screen').classList.add('hidden');playing=true;say('حرکت کن و به سمت دروازه شوت بزن!');};
document.querySelector('#pause').onclick=()=>{if(!playing)return;paused=true;document.querySelector('#pause-screen').classList.remove('hidden');};
document.querySelector('#resume').onclick=()=>{paused=false;document.querySelector('#pause-screen').classList.add('hidden');};
document.querySelector('#restart').onclick=()=>{score=0;opponentScore=0;updateScore();resetBall();paused=false;playing=true;document.querySelector('#pause-screen').classList.add('hidden');say('بازی از نو شروع شد');};

// Touch joystick and keyboard
const base=document.querySelector('#joystick-base'), knob=document.querySelector('#joystick-knob');
let joy={x:0,y:0}, activePointer=null;
function setJoy(e){const r=base.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=34,len=Math.hypot(dx,dy)||1;if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;knob.style.transform=`translate(${dx}px,${dy}px)`;}
base.addEventListener('pointerdown',e=>{activePointer=e.pointerId;base.setPointerCapture(e.pointerId);setJoy(e);});
base.addEventListener('pointermove',e=>{if(e.pointerId===activePointer)setJoy(e);});
function release(e){if(e.pointerId===activePointer){activePointer=null;joy={x:0,y:0};knob.style.transform='translate(0,0)';}}
base.addEventListener('pointerup',release);base.addEventListener('pointercancel',release);
const keys={};addEventListener('keydown',e=>keys[e.key.toLowerCase()]=true);addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(renderer.info.render.frame?0.016:0.016,0.033);
 if(playing&&!paused){
   let ix=joy.x+(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
   let iz=joy.y+(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
   const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
   player.position.x=THREE.MathUtils.clamp(player.position.x+ix*.105,-9.6,9.6);
   player.position.z=THREE.MathUtils.clamp(player.position.z+iz*.105,-5.7,5.9);
   if(l>.08)player.rotation.y=Math.atan2(ix,iz);
   const dx=ball.position.x-player.position.x,dz=ball.position.z-player.position.z,dist=Math.hypot(dx,dz);
   if(dist<1.05 && Math.abs(ballVz)<.14){
     ballVx+=ix*.002;ballVz+=iz*.002;
     ball.position.x=THREE.MathUtils.lerp(ball.position.x,player.position.x+dx/(dist||1)*.65,.08);
     ball.position.z=THREE.MathUtils.lerp(ball.position.z,player.position.z+dz/(dist||1)*.65,.08);
   }
   // Both goalkeepers track the ball across their own goal line.
   farKeeper.position.x=THREE.MathUtils.clamp(farKeeper.position.x+(ball.position.x-farKeeper.position.x)*.035,-1.7,1.7);
   nearKeeper.position.x=THREE.MathUtils.clamp(nearKeeper.position.x+(ball.position.x-nearKeeper.position.x)*.035,-1.7,1.7);

   // Test opponent AI: closes down the ball, turns toward it, and clears it
   // back toward the player's half when close enough.
   const odx=ball.position.x-opponent.position.x;
   const odz=ball.position.z-opponent.position.z;
   const odist=Math.hypot(odx,odz);
   const targetZ=ball.position.z < 2.8 ? ball.position.z : -1.2;
   const tx=ball.position.x-opponent.position.x;
   const tz=targetZ-opponent.position.z;
   const tlen=Math.hypot(tx,tz)||1;
   if(odist>.72){
     const speed=ball.position.z < 1.5 ? .072 : .045;
     opponent.position.x=THREE.MathUtils.clamp(opponent.position.x+tx/tlen*speed,-9.2,9.2);
     opponent.position.z=THREE.MathUtils.clamp(opponent.position.z+tz/tlen*speed,-4.9,5.7);
     opponent.rotation.y=Math.atan2(tx,tz);
   }
   if(opponentShotCooldown>0) opponentShotCooldown-=dt;
   if(odist<.9 && opponentShotCooldown<=0){
     ballVx=THREE.MathUtils.clamp(odx*.10,-.16,.16);
     ballVz=.19;
     ball.position.y=.3;
     opponentShotCooldown=1.1;
     say('حریف به توپ رسید؛ توپ را پس بگیر!');
   }
   ball.position.x+=ballVx;ball.position.z+=ballVz;
   ballVx*=.985;ballVz*=.988;
   if(Math.abs(ball.position.x)>10){ball.position.x=Math.sign(ball.position.x)*10;ballVx*=-.45;}
   if(ball.position.z>6.55){
     if(Math.abs(ball.position.x)<1.95){opponentScore++;updateScore();say('حریف گل زد! دوباره تلاش کن');resetBall();}
     else {ball.position.z=6.5;ballVz=-Math.abs(ballVz)*.55;say('توپ از کنار دروازه بیرون رفت');}
   }
   if(ball.position.z< -6.55){
     if(Math.abs(ball.position.x)<1.95){score++;updateScore();say('گل شد! آفرین ⚽');resetBall();}
     else {ball.position.z=-6.5;ballVz=Math.abs(ballVz)*.55;say('توپ از کنار دروازه بیرون رفت');}
   }
   // Goalkeepers block shots near their goal areas.
   if(ball.position.z< -4.95 && Math.abs(ball.position.x-farKeeper.position.x)<.72){
     ballVz=Math.abs(ballVz)*.75;ballVx+=(ball.position.x-farKeeper.position.x)*.05;ball.position.z=-4.85;
   }
   if(ball.position.z>4.95 && Math.abs(ball.position.x-nearKeeper.position.x)<.72){
     ballVz=-Math.abs(ballVz)*.75;ballVx+=(ball.position.x-nearKeeper.position.x)*.05;ball.position.z=4.85;
   }
   if(shotCooldown>0)shotCooldown-=dt;
 }
 ball.rotation.x+=ballVz*.08;ball.rotation.z-=ballVx*.08;
 camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x*.18,.03);
 camera.lookAt(0,0,0);
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
