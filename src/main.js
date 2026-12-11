import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game-root');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bc6df);
scene.fog = new THREE.Fog(0x9bc6df, 55, 105);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 140);
camera.position.set(0, 15.2, 17.2);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.outputColorSpace = THREE.SRGBColorSpace;
root.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xe8f7ff, 0x426044, 2.0));
const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(-5, 14, 8); sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-16; sun.shadow.camera.right=16; sun.shadow.camera.top=18; sun.shadow.camera.bottom=-18; sun.shadow.bias=-0.00025; scene.add(sun);

const mat = (color, roughness=0.8) => new THREE.MeshStandardMaterial({color, roughness});
const green1=mat(0x248b55), green2=mat(0x2d9a5d), white=mat(0xffffff), navy=mat(0x17365d), yellow=mat(0xffc928), skin=mat(0xf0b58a), black=mat(0x14202b), red=mat(0xe34c48);
const turfCanvas=document.createElement('canvas');turfCanvas.width=1024;turfCanvas.height=1024;const turfCtx=turfCanvas.getContext('2d');
for(let y=0;y<1024;y++){turfCtx.fillStyle=Math.floor(y/128)%2?'#267d49':'#2d9254';turfCtx.fillRect(0,y,1024,1);}
for(let i=0;i<30000;i++){turfCtx.fillStyle=Math.random()>.5?'rgba(220,255,220,.06)':'rgba(0,25,8,.08)';turfCtx.fillRect(Math.random()*1024,Math.random()*1024,1+Math.random()*2,1);}
const turfTexture=new THREE.CanvasTexture(turfCanvas);turfTexture.colorSpace=THREE.SRGBColorSpace;turfTexture.anisotropy=renderer.capabilities.getMaxAnisotropy();
const turfMat=new THREE.MeshStandardMaterial({map:turfTexture,roughness:.96});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(22,14),turfMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
function line(points, material=white, radius=0.035){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*8),radius,6,false),material); mesh.position.y=.025; scene.add(mesh); return mesh;
}
line([[-10.5,0,-6.5],[10.5,0,-6.5],[10.5,0,6.5],[-10.5,0,6.5],[-10.5,0,-6.5]]);
line([[0,0,-6.5],[0,0,6.5]]);
const circle=[]; for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;circle.push([1.7*Math.cos(a),0,1.7*Math.sin(a)]);} line(circle);
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
function cylinder(rt,rb,h,material,x,y,z,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
// Goals at both ends of the rectangular futsal court.
const netMat=new THREE.MeshStandardMaterial({color:0xeaf1f7,roughness:.8,transparent:true,opacity:.48});
for(const z of [-6.75,6.75]){
 for(const x of [-2.1,2.1])cylinder(.075,.075,2.1,mat(0xf4f6f8,.28),x,1.05,z,16);
 box(4.2,.11,.11,mat(0xf4f6f8,.25),0,2.1,z);
 const back=z<0?-7.25:7.25;
 for(let i=0;i<=12;i++){const x=-2+i*(4/12);box(.018,1.9,.018,netMat,x,.95,back);}
 for(let i=0;i<=6;i++){const y=.12+i*.29;box(4,.018,.018,netMat,0,y,back);}
 for(const side of [-1,1])for(let i=0;i<=6;i++){const y=.12+i*.29;box(.018,1.9,.5,netMat,side*2,.95,z+Math.sign(z)*.25);}
}
line([[-4.5,0,-6.5],[-4.5,0,-4.4],[-3.4,0,-3.3],[3.4,0,-3.3],[4.5,0,-4.4],[4.5,0,-6.5]]);
// Audience walls and arena trim
box(22,1,.25,mat(0x30445d),0,.5,-7.2);
box(22,1,.25,mat(0x30445d),0,.5,7.2);
for(let x=-9;x<=9;x+=1.5){box(.7,.5,.5,mat(x%3?0x36516b:0xf0b83d),x,.35,-7.55);box(.7,.5,.5,mat(0x36516b),x,.35,7.55);}

function makePlayer(color,x,z,isKeeper=false){
 const g=new THREE.Group(),jersey=new THREE.MeshStandardMaterial({color,roughness:.62});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.34,.48,6,14),jersey);torso.position.y=1.12;torso.castShadow=true;g.add(torso);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,20,16),skin);head.scale.set(.92,1.12,.95);head.position.y=1.72;head.castShadow=true;g.add(head);
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.24,16,10,0,Math.PI*2,0,Math.PI*.48),black);hair.position.set(0,1.82,0);g.add(hair);
 const shorts=new THREE.Mesh(new THREE.BoxGeometry(.58,.32,.38),mat(isKeeper?0x202b3c:0x172b46));shorts.position.y=.69;g.add(shorts);
 const legs=[],arms=[];
 for(const side of [-1,1]){
  const hip=new THREE.Group();hip.position.set(side*.17,.58,0);g.add(hip);
  const thigh=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.29,4,8),skin);thigh.position.y=-.18;hip.add(thigh);
  const shin=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.27,4,8),mat(0x253247));shin.position.y=-.47;hip.add(shin);
  const sock=new THREE.Mesh(new THREE.CylinderGeometry(.075,.085,.23,10),white);sock.position.y=-.37;hip.add(sock);
  const boot=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,.32),black);boot.position.set(0,-.59,.09);boot.castShadow=true;hip.add(boot);legs.push(hip);
  const arm=new THREE.Group();arm.position.set(side*.34,1.32,0);g.add(arm);
  const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.22,4,8),jersey);sleeve.rotation.z=side*-.22;sleeve.position.y=-.1;arm.add(sleeve);
  const forearm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.23,4,8),skin);forearm.position.y=-.36;arm.add(forearm);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),skin);hand.position.y=-.52;arm.add(hand);arms.push(arm);
 }
 const collar=new THREE.Mesh(new THREE.TorusGeometry(.14,.028,8,18),white);collar.rotation.x=Math.PI/2;collar.position.y=1.39;g.add(collar);
 const number=new THREE.Mesh(new THREE.CircleGeometry(.105,20),white);number.position.set(0,1.16,.335);g.add(number);
 g.userData={legs,arms,isKeeper};g.position.set(x,0,z);scene.add(g);return g;
}
const player=makePlayer(0x287bd0,0,4.2);
const farKeeper=makePlayer(0xe84c4c,0,-5.75,true);
const nearKeeper=makePlayer(0x25c878,0,5.75,true);
const opponent=makePlayer(0xf0a52e,2.8,-1.2);
const ballCanvas=document.createElement('canvas');ballCanvas.width=512;ballCanvas.height=256;const bctx=ballCanvas.getContext('2d');bctx.fillStyle='#f5f2e8';bctx.fillRect(0,0,512,256);
for(let i=0;i<14;i++){const x=(i%7)*82-12,y=Math.floor(i/7)*128+12;bctx.fillStyle='#182536';bctx.beginPath();bctx.moveTo(x+24,y);bctx.lineTo(x+52,y+10);bctx.lineTo(x+46,y+42);bctx.lineTo(x+15,y+42);bctx.lineTo(x+7,y+12);bctx.closePath();bctx.fill();bctx.strokeStyle='#bbc2c8';bctx.lineWidth=3;bctx.stroke();}
const ballTex=new THREE.CanvasTexture(ballCanvas);ballTex.colorSpace=THREE.SRGBColorSpace;
const ball=new THREE.Mesh(new THREE.SphereGeometry(.23,32,24),new THREE.MeshStandardMaterial({map:ballTex,roughness:.38}));ball.position.set(0,.24,2.6);ball.castShadow=true;scene.add(ball);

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
 const t=performance.now()*.012;
 for(const actor of [player,opponent,farKeeper,nearKeeper]){
  const moving=actor===player?Math.hypot(joy.x,joy.y)>.08:(actor===opponent?Math.hypot(ball.position.x-opponent.position.x,ball.position.z-opponent.position.z)>.9:false);
  const swing=moving?Math.sin(t+(actor===opponent?1:0))*.48:0;
  actor.userData.legs[0].rotation.x=swing;actor.userData.legs[1].rotation.x=-swing;
  actor.userData.arms[0].rotation.x=-swing*.55;actor.userData.arms[1].rotation.x=swing*.55;
 }
 camera.position.x=THREE.MathUtils.lerp(camera.position.x,player.position.x*.08,.025);
 camera.lookAt(0,0,0);
 renderer.render(scene,camera);
}
animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));});
