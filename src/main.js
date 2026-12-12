import * as THREE from 'three';
import './style.css';

const root = document.querySelector('#game-root');
const scene = new THREE.Scene();
// Grass-colored background is a safety fallback: no sky or outside arena.
scene.background = new THREE.Color(0x287f4a);

// Elevated sideline broadcast camera inspired by football TV coverage.
// It looks across the court rather than straight down from above.
const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.1, 120);
camera.position.set(17, 12, 0);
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
// Procedural high-detail turf: mowing bands, fine blades and natural color variation.
const turfCanvas=document.createElement('canvas');
turfCanvas.width=1024;turfCanvas.height=1024;
const turfCtx=turfCanvas.getContext('2d');
const turfRand=(()=>{let seed=73129;return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};})();
for(let y=0;y<1024;y++){
  const band=Math.floor(y/128)%2;
  turfCtx.fillStyle=band?'#247b43':'#2d8b4b';
  turfCtx.fillRect(0,y,1024,1);
}
// Soft patches prevent the surface from looking like a flat repeating pattern.
for(let i=0;i<1800;i++){
  const x=turfRand()*1024,y=turfRand()*1024,r=5+turfRand()*24;
  turfCtx.fillStyle=turfRand()>.5?'rgba(130,190,92,.055)':'rgba(5,45,19,.07)';
  turfCtx.beginPath();turfCtx.ellipse(x,y,r,r*(.25+turfRand()*.4),turfRand()*Math.PI,0,Math.PI*2);turfCtx.fill();
}
// Fine short blades, with subtle alternating greens and varied directions.
for(let i=0;i<52000;i++){
  const x=turfRand()*1024,y=turfRand()*1024;
  const len=2+turfRand()*7,lean=(turfRand()-.5)*3.2;
  const light=turfRand();
  turfCtx.strokeStyle=light>.58?'rgba(157,205,111,.23)':(light>.25?'rgba(8,65,29,.22)':'rgba(205,224,145,.13)');
  turfCtx.lineWidth=.55+turfRand()*.75;
  turfCtx.beginPath();turfCtx.moveTo(x,y);turfCtx.lineTo(x+lean,y-len);turfCtx.stroke();
}
// Very fine grain adds texture without importing large image assets.
for(let i=0;i<18000;i++){
  const x=turfRand()*1024,y=turfRand()*1024;
  turfCtx.fillStyle=turfRand()>.5?'rgba(230,245,205,.12)':'rgba(0,20,8,.13)';
  turfCtx.fillRect(x,y,.7+turfRand()*1.1,.7+turfRand()*1.1);
}
const turfTexture=new THREE.CanvasTexture(turfCanvas);
turfTexture.colorSpace=THREE.SRGBColorSpace;
turfTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const turfMat=new THREE.MeshStandardMaterial({
  map:turfTexture,
  bumpMap:turfTexture,
  bumpScale:.018,
  roughness:.94
});
const floor=new THREE.Mesh(new THREE.PlaneGeometry(26,22),turfMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
function line(points, material=white, radius=0.035){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,Math.max(24,points.length*8),radius,6,false),material); mesh.position.y=.025; scene.add(mesh); return mesh;
}
line([[-10.5,0,-8],[10.5,0,-8],[10.5,0,8],[-10.5,0,8],[-10.5,0,-8]]);
line([[0,0,-8],[0,0,8]]);
const circle=[]; for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;circle.push([1.7*Math.cos(a),0,1.7*Math.sin(a)]);} line(circle);
// Clear futsal penalty areas, arcs and penalty marks at both ends.
for(const end of [-1,1]){
  const z=end*8;
  line([[-4.1,0,z],[ -4.1,0,end*5.0],[-3.4,0,end*4.25],[3.4,0,end*3.25],[4.1,0,end*3.9],[4.1,0,z]]);
  const arc=[];
  for(let i=0;i<=28;i++){const a=Math.PI+(i/28)*Math.PI;arc.push([1.15*Math.cos(a),0,end*5.1+1.15*Math.sin(a)]);}
  line(arc);
  const spot=new THREE.Mesh(new THREE.CircleGeometry(.075,16),white);spot.rotation.x=-Math.PI/2;spot.position.set(0,.035,end*5.3);scene.add(spot);
}
function box(w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
function cylinder(rt,rb,h,material,x,y,z,segments=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
// Goals at both ends of the rectangular futsal court.
const netMat=new THREE.MeshStandardMaterial({color:0xeaf1f7,roughness:.8,transparent:true,opacity:.48});
for(const z of [-8.25,8.25]){
 for(const x of [-2.1,2.1])cylinder(.075,.075,2.1,mat(0xf4f6f8,.28),x,1.05,z,16);
 box(4.2,.11,.11,mat(0xf4f6f8,.25),0,2.1,z);
 const back=z<0?-8.75:8.75;
 for(let i=0;i<=12;i++){const x=-2+i*(4/12);box(.018,1.9,.018,netMat,x,.95,back);}
 for(let i=0;i<=6;i++){const y=.12+i*.29;box(4,.018,.018,netMat,0,y,back);}
 for(const side of [-1,1])for(let i=0;i<=6;i++){const y=.12+i*.29;box(.018,1.9,.5,netMat,side*2,.95,z+Math.sign(z)*.25);}
}
line([[-4.5,0,-8],[-4.5,0,-5.4],[-3.4,0,-4.3],[3.4,0,-4.3],[4.5,0,-5.4],[4.5,0,-8]]);
// Arena walls, spectator stands, advertising rails and floodlights.
// Keep the goal mouths open: side barriers stop before the goal frame.
for(const end of [-1,1]){
  for(const side of [-1,1]){
    box(6.6,1,.25,mat(0x263b55),side*5.55,.5,end*8.7);
  }
}
for(let x=-9.5;x<=9.5;x+=.72){
  for(let row=0;row<2;row++){
    const seat=box(.48,.24,.42,mat((Math.round(x*10)+row)%3===0?0xf0b83d:(row?0x3978a8:0x42536e)),x,1.02+row*.34,-9.12);
    seat.rotation.x=-.12;
    const seat2=box(.48,.24,.42,mat((Math.round(x*10)+row)%4===0?0xe34c48:(row?0x3978a8:0x42536e)),x,1.02+row*.34,9.12);
    seat2.rotation.x=.12;
  }
  box(.65,.42,.12,mat(x%3?0x1b3854:0xf0b83d),x,.28,-8.88);
  box(.65,.42,.12,mat(x%3?0x1b3854:0xf0b83d),x,.28,8.88);
}
for(const x of [-10.4,10.4]){
  box(.18,5,.18,mat(0x34465c),x,2.5,-9);
  const lamp=new THREE.PointLight(0xe8f5ff,42,18,2);lamp.position.set(x*.96,5,-6.4);scene.add(lamp);
  const lamp2=new THREE.PointLight(0xe8f5ff,42,18,2);lamp2.position.set(x*.96,5,6.4);scene.add(lamp2);
}
const arenaGlow=new THREE.PointLight(0x8ccaff,22,28,2);arenaGlow.position.set(0,7,0);scene.add(arenaGlow);

// Individual low-poly spectators: seated bodies, heads, hair, arms and legs.
// Shared geometry/materials keep the crowd detailed without excessive draw cost.
const crowdSkin=[0xc98762,0xe0a47e,0x9d674e,0xf0c29b].map(c=>mat(c,.9));
const crowdShirts=[0xd94d4d,0x287bc0,0xf0b83d,0x25a66a,0xe8eaf0,0x7546a8,0x252e3d].map(c=>mat(c,.82));
const crowdHair=[mat(0x211b1a),mat(0x49352a),mat(0x77706a),mat(0x17191d)];
const crowdBodyGeo=new THREE.CapsuleGeometry(.17,.27,3,7);
const crowdHeadGeo=new THREE.SphereGeometry(.125,10,8);
const crowdArmGeo=new THREE.CapsuleGeometry(.045,.22,3,6);
const crowdLegGeo=new THREE.CapsuleGeometry(.055,.25,3,6);
const crowdGroups=[];
for(const end of [-1,1]){
  for(let row=0;row<2;row++){
    for(let i=0;i<27;i++){
      const x=-9.3+i*.715+(row%2)*.16;
      // Spectators sit behind the goal nets, never on the court or in front of the goal.
      const z=end* (9.55+row*.48);
      const g=new THREE.Group();
      const skinMat=crowdSkin[(i*3+row*2+(end>0?1:0))%crowdSkin.length];
      const shirt=crowdShirts[(i*5+row*3+(end>0?2:0))%crowdShirts.length];
      const hairMat=crowdHair[(i+row)%crowdHair.length];
      const torso=new THREE.Mesh(crowdBodyGeo,shirt);torso.position.y=1.48;g.add(torso);
      const head=new THREE.Mesh(crowdHeadGeo,skinMat);head.position.set(0,1.83,.015);g.add(head);
      const hairCap=new THREE.Mesh(new THREE.SphereGeometry(.13,9,6,0,Math.PI*2,0,Math.PI*.55),hairMat);hairCap.position.set(0,1.89,.015);g.add(hairCap);
      const legs=[];
      for(const side of [-1,1]){
        const leg=new THREE.Mesh(crowdLegGeo,mat(0x263448));leg.position.set(side*.09,1.19,.13);leg.rotation.x=-.75;g.add(leg);legs.push(leg);
        const arm=new THREE.Group();arm.position.set(side*.17,1.58,0);
        const upper=new THREE.Mesh(crowdArmGeo,shirt);upper.position.y=-.08;arm.add(upper);
        const hand=new THREE.Mesh(new THREE.SphereGeometry(.052,8,6),skinMat);hand.position.set(0,-.22,.015);arm.add(hand);
        arm.rotation.z=side*(i%5===0?-.85:.2);arm.rotation.x=i%5===0?-.45:.12;g.add(arm);
        if(i%5===0)crowdGroups.push({arm,phase:i*.7+row});
      }
      g.position.set(x,0,z);
      g.rotation.y=end===-1?0:Math.PI;
      g.scale.setScalar(row===0?.92:1);
      scene.add(g);
    }
  }
}

function makePlayer(color,x,z,isKeeper=false,shirtNo='9'){
 const g=new THREE.Group(),jersey=new THREE.MeshStandardMaterial({color,roughness:.48,metalness:.02});
 const trim=new THREE.MeshStandardMaterial({color:0xf5f7fb,roughness:.55});
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.36,.5,10,20),jersey);
 torso.position.y=1.13;torso.castShadow=true;torso.receiveShadow=true;g.add(torso);
 const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.37,20,14),jersey);
 shoulder.scale.set(1,.48,.72);shoulder.position.y=1.34;shoulder.castShadow=true;g.add(shoulder);
 // Layered jersey panels and subtle collar detail give the kit more definition.
 const chestPanel=new THREE.Mesh(new THREE.BoxGeometry(.34,.48,.018),trim);
 chestPanel.position.set(0,1.16,.354);g.add(chestPanel);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.235,28,20),skin);
 head.scale.set(.92,1.12,.95);head.position.y=1.76;head.castShadow=true;g.add(head);
 for(const side of [-1,1]){
   const ear=new THREE.Mesh(new THREE.SphereGeometry(.065,12,10),skin);
   ear.position.set(side*.225,1.73,0);g.add(ear);
 }
 const hair=new THREE.Mesh(new THREE.SphereGeometry(.245,18,12,0,Math.PI*2,0,Math.PI*.48),black);hair.position.set(0,1.86,0);g.add(hair);
 for(const side of [-1,1]){
   const eye=new THREE.Mesh(new THREE.SphereGeometry(.022,10,8),black);eye.position.set(side*.075,1.77,.211);g.add(eye);
 }
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.027,10,8),skin);nose.position.set(0,1.71,.23);g.add(nose);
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
 const numberCanvas=document.createElement('canvas');numberCanvas.width=128;numberCanvas.height=128;
 const nctx=numberCanvas.getContext('2d');nctx.fillStyle='#ffffff';nctx.beginPath();nctx.arc(64,64,60,0,Math.PI*2);nctx.fill();
 nctx.fillStyle='#14202b';nctx.font='bold 76px Arial';nctx.textAlign='center';nctx.textBaseline='middle';nctx.fillText(String(shirtNo),64,68);
 const numberTex=new THREE.CanvasTexture(numberCanvas);numberTex.colorSpace=THREE.SRGBColorSpace;
 const number=new THREE.Mesh(new THREE.CircleGeometry(.115,24),new THREE.MeshBasicMaterial({map:numberTex,transparent:true}));number.position.set(0,1.16,.348);g.add(number);
 const sleeveStripe=new THREE.Mesh(new THREE.BoxGeometry(.09,.26,.025),trim);
 sleeveStripe.position.set(.31,1.29,.13);g.add(sleeveStripe);
 g.userData={legs,arms,isKeeper,torso,head,kickTimer:0,kickStrength:1};g.position.set(x,0,z);scene.add(g);return g;
}
const player=makePlayer(0x176fca,0,1.05,false,'10');
const farKeeper=makePlayer(0xe84c4c,0,-7.2,true,'1');
const nearKeeper=makePlayer(0x25c878,0,7.2,true,'1');
const opponent=makePlayer(0xf0a52e,0,-1.25,false,'7');
// Full five-a-side visual formations: four supporting outfield players per team.
const blueTeam=[
  makePlayer(0x176fca,-7.1,2.2,false,'4'),
  makePlayer(0x176fca,-3.3,2.8,false,'8'),
  makePlayer(0x176fca,3.3,2.8,false,'6'),
  makePlayer(0x176fca,7.1,2.2,false,'11')
];
const redTeam=[
  makePlayer(0xe34c48,-7.1,-2.2,false,'2'),
  makePlayer(0xe34c48,-3.3,-2.8,false,'5'),
  makePlayer(0xe34c48,3.3,-2.8,false,'9'),
  makePlayer(0xe34c48,7.1,-2.2,false,'10')
];
const ballCanvas=document.createElement('canvas');ballCanvas.width=512;ballCanvas.height=256;const bctx=ballCanvas.getContext('2d');bctx.fillStyle='#f5f2e8';bctx.fillRect(0,0,512,256);
for(let i=0;i<14;i++){const x=(i%7)*82-12,y=Math.floor(i/7)*128+12;bctx.fillStyle='#182536';bctx.beginPath();bctx.moveTo(x+24,y);bctx.lineTo(x+52,y+10);bctx.lineTo(x+46,y+42);bctx.lineTo(x+15,y+42);bctx.lineTo(x+7,y+12);bctx.closePath();bctx.fill();bctx.strokeStyle='#bbc2c8';bctx.lineWidth=3;bctx.stroke();}
const ballTex=new THREE.CanvasTexture(ballCanvas);ballTex.colorSpace=THREE.SRGBColorSpace;
const ball=new THREE.Mesh(new THREE.SphereGeometry(.23,32,24),new THREE.MeshStandardMaterial({map:ballTex,roughness:.38}));ball.position.set(0,.24,.35);ball.castShadow=true;scene.add(ball);

let score=0, opponentScore=0, playing=false, paused=false, vx=0, vz=0, ballVx=0, ballVz=0, shotCooldown=0, opponentShotCooldown=0, opponentShots=0, teamPassCooldown=0;
let cameraFollowZ=0;
const scoreEl=document.querySelector('#score'), message=document.querySelector('#message');
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[+d]);
function updateScore(){scoreEl.textContent=`${fa(score)} - ${fa(opponentScore)}`;}
function say(t){message.textContent=t;}
function resetBall(){ball.position.set(0,.24,.35);ballVx=0;ballVz=0;player.position.set(0,0,1.05);opponent.position.set(0,0,-1.25);farKeeper.position.set(0,0,-7.2);nearKeeper.position.set(0,0,7.2);opponentShotCooldown=0.8;}
function kick(power, lift=0.08){
  const dx=ball.position.x-player.position.x, dz=ball.position.z-player.position.z;
  if(Math.hypot(dx,dz)>1.65){say('برای ضربه به توپ نزدیک‌تر شو');return;}
  ballVx=THREE.MathUtils.clamp(dx*.45,-.9,.9);
  ballVz=-power;
  ball.position.y=.27+lift;
  shotCooldown=.25;
  // Trigger a short foot swing and upper-body follow-through.
  player.userData.kickTimer=.38;
  player.userData.kickStrength=power>.18?1:.68;
}
function passToTeammate(fromActor, teammates, forwardSign=-1){
  const candidates=teammates.filter(p=>p!==fromActor);
  if(!candidates.length)return false;
  let target=null,best=-Infinity;
  for(const mate of candidates){
    const dx=mate.position.x-ball.position.x,dz=mate.position.z-ball.position.z;
    const distance=Math.hypot(dx,dz);
    const forward=(mate.position.z-fromActor.position.z)*forwardSign;
    const spacing=Math.min(distance,8);
    const score=forward*1.7+spacing*.22-Math.abs(dx)*.035;
    if(distance>1.3 && score>best){best=score;target=mate;}
  }
  if(!target)return false;
  const dx=target.position.x-ball.position.x,dz=target.position.z-ball.position.z;
  const len=Math.hypot(dx,dz)||1;
  ballVx=dx/len*.19;ballVz=dz/len*.19;
  ball.position.y=.29;
  if(fromActor.userData){fromActor.userData.kickTimer=.3;fromActor.userData.kickStrength=.65;}
  teamPassCooldown=1.15;
  return true;
}
document.querySelector('#shoot').addEventListener('pointerdown',e=>{e.preventDefault();if(playing&&!paused)kick(.24,.18);});
document.querySelector('#pass').addEventListener('pointerdown',e=>{e.preventDefault();if(!playing||paused)return;
  if(Math.hypot(ball.position.x-player.position.x,ball.position.z-player.position.z)>1.65){say('برای پاس به توپ نزدیک‌تر شو');return;}
  if(!passToTeammate(player,[player,...blueTeam],-1))say('هم‌تیمی آزادی برای پاس وجود ندارد');
});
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
 const dt=Math.min(0.033,0.016);
 let playerMoving=false;
 if(playing&&!paused){
   // Camera-relative controls: right/left move across the screen (Z axis),
   // up/down move toward the far/near touchline (X axis).
   let ix=joy.y+(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
   let iz=-joy.x-(keys.d||keys.arrowright?1:0)+(keys.a||keys.arrowleft?1:0);
   const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l;}
   playerMoving=l>.08;
   const moveSpeed=6.2*dt;
   player.position.x=THREE.MathUtils.clamp(player.position.x+ix*moveSpeed,-9.6,9.6);
   player.position.z=THREE.MathUtils.clamp(player.position.z+iz*moveSpeed,-7.2,7.2);
   if(playerMoving)player.rotation.y=Math.atan2(ix,iz);
   const dx=ball.position.x-player.position.x,dz=ball.position.z-player.position.z,dist=Math.hypot(dx,dz);
   if(dist<1.05 && Math.abs(ballVz)<.14){
     ballVx+=ix*.002;ballVz+=iz*.002;
     ball.position.x=THREE.MathUtils.lerp(ball.position.x,player.position.x+dx/(dist||1)*.65,.08);
     ball.position.z=THREE.MathUtils.lerp(ball.position.z,player.position.z+dz/(dist||1)*.65,.08);
   }
   // Goalkeepers read the ball but have a reaction delay, so saves and goals are both possible.
   farKeeper.position.x=THREE.MathUtils.clamp(farKeeper.position.x+(ball.position.x-farKeeper.position.x)*.022,-1.72,1.72);
   nearKeeper.position.x=THREE.MathUtils.clamp(nearKeeper.position.x+(ball.position.x-nearKeeper.position.x)*.018,-1.72,1.72);

   // Positional team AI: defenders and attackers hold their lanes instead of chasing as a pack.
   const bx=ball.position.x, bz=ball.position.z;
   const blueHasBall=Math.hypot(bx-player.position.x,bz-player.position.z)<1.55 || blueTeam.some(p=>Math.hypot(bx-p.position.x,bz-p.position.z)<1.35);
   const redHasBall=Math.hypot(bx-opponent.position.x,bz-opponent.position.z)<1.5 || redTeam.some(p=>Math.hypot(bx-p.position.x,bz-p.position.z)<1.35);
   const blueRoles=[
     {x:-7.0,z:blueHasBall?4.5:5.0,shift:.12},    // defender holds back
     {x:-3.2,z:blueHasBall?1.1:3.0,shift:.22},    // support midfielder
     {x:3.2,z:blueHasBall?-.2:3.0,shift:.22},     // attacking support
     {x:6.5,z:blueHasBall?-4.8:-1.0,shift:.16}    // striker makes a forward run
   ];
   let bluePressIndex=-1,bluePressDistance=Infinity;
   if(redHasBall)blueTeam.forEach((p,i)=>{const d=Math.hypot(bx-p.position.x,bz-p.position.z);if(d<bluePressDistance){bluePressDistance=d;bluePressIndex=i;}});
   blueTeam.forEach((actor,i)=>{
     const role=blueRoles[i];
     let tx=role.x+bx*role.shift;
     let tz=role.z+bz*.10;
     if(redHasBall && i===bluePressIndex){tx=bx*.72;tz=bz*.72;}
     if(!blueHasBall && !redHasBall && i===3)tz=-2.6+bz*.08;
     tx=THREE.MathUtils.clamp(tx,-8.8,8.8);tz=THREE.MathUtils.clamp(tz,-6.8,6.8);
     const dx=tx-actor.position.x,dz=tz-actor.position.z,dist=Math.hypot(dx,dz);
     const step=Math.min(dist,(redHasBall&&i===bluePressIndex?3.5:3.0)*dt);
     if(dist>.08){actor.position.x+=dx/dist*step;actor.position.z+=dz/dist*step;actor.rotation.y=Math.atan2(dx,dz);actor.userData.aiMoving=true;}
     else actor.userData.aiMoving=false;
   });
   if(teamPassCooldown>0)teamPassCooldown-=dt;
   if(blueHasBall && teamPassCooldown<=0){
     const carrier=blueTeam.find(p=>Math.hypot(bx-p.position.x,bz-p.position.z)<1.05);
     if(carrier && Math.random()<.012)passToTeammate(carrier,[player,...blueTeam],-1);
   }
   const redRoles=[
     {x:-7.0,z:redHasBall?-5.0:-4.6,shift:.12},
     {x:-3.2,z:redHasBall?-2.8:-3.5,shift:.20},
     {x:3.2,z:redHasBall?-1.5:-3.5,shift:.20},
     {x:7.0,z:redHasBall?3.0:1.0,shift:.16}
   ];
   let redPressIndex=-1,redPressDistance=Infinity;
   if(blueHasBall)redTeam.forEach((p,i)=>{const d=Math.hypot(bx-p.position.x,bz-p.position.z);if(d<redPressDistance){redPressDistance=d;redPressIndex=i;}});
   redTeam.forEach((actor,i)=>{
     const role=redRoles[i];
     let tx=role.x+bx*role.shift,tz=role.z+bz*.10;
     if(blueHasBall && i===redPressIndex){tx=bx*.72;tz=bz*.72;}
     tx=THREE.MathUtils.clamp(tx,-8.8,8.8);tz=THREE.MathUtils.clamp(tz,-6.8,6.8);
     const dx=tx-actor.position.x,dz=tz-actor.position.z,dist=Math.hypot(dx,dz);
     const step=Math.min(dist,(blueHasBall&&i===redPressIndex?3.3:2.8)*dt);
     if(dist>.08){actor.position.x+=dx/dist*step;actor.position.z+=dz/dist*step;actor.rotation.y=Math.atan2(dx,dz);actor.userData.aiMoving=true;}
     else actor.userData.aiMoving=false;
   });

   // Active ball pressure: only the closest available outfield player from each
   // side leaves the formation to contest the ball. Teammates keep their lanes.
   const userOnBall=Math.hypot(bx-player.position.x,bz-player.position.z)<1.45;
   let blueChaser=null,blueChaserDist=Infinity;
   if(!userOnBall){
     for(const actor of blueTeam){
       const d=Math.hypot(bx-actor.position.x,bz-actor.position.z);
       if(d<blueChaserDist){blueChaserDist=d;blueChaser=actor;}
     }
   }
   if(blueChaser && blueChaserDist>.82){
     const dx=bx-blueChaser.position.x,dz=bz-blueChaser.position.z,len=Math.hypot(dx,dz)||1;
     const step=Math.min(blueChaserDist-.72,4.0*dt);
     blueChaser.position.x+=dx/len*step;blueChaser.position.z+=dz/len*step;
     blueChaser.rotation.y=Math.atan2(dx,dz);blueChaser.userData.aiMoving=true;
   }else if(blueChaser && blueChaserDist<=.98 && Math.abs(ballVz)<.12){
     ballVx=THREE.MathUtils.lerp(ballVx,(0-bx)*.018,.16);
     ballVz=THREE.MathUtils.lerp(ballVz,-.085,.12);
   }

   let redChaser=null,redChaserDist=Infinity;
   for(const actor of redTeam){
     const d=Math.hypot(bx-actor.position.x,bz-actor.position.z);
     if(d<redChaserDist){redChaserDist=d;redChaser=actor;}
   }
   if(redChaser && redChaserDist>.82 && blueHasBall){
     const dx=bx-redChaser.position.x,dz=bz-redChaser.position.z,len=Math.hypot(dx,dz)||1;
     const step=Math.min(redChaserDist-.72,3.8*dt);
     redChaser.position.x+=dx/len*step;redChaser.position.z+=dz/len*step;
     redChaser.rotation.y=Math.atan2(dx,dz);redChaser.userData.aiMoving=true;
   }else if(redChaser && redChaserDist<=.98 && Math.abs(ballVz)<.12){
     ballVx=THREE.MathUtils.lerp(ballVx,(0-bx)*.018,.16);
     ballVz=THREE.MathUtils.lerp(ballVz,.085,.12);
   }

   // Opponent striker: presses the ball, creates an angle, then shoots toward the player's goal.
   const odx=ball.position.x-opponent.position.x;
   const odz=ball.position.z-opponent.position.z;
   const odist=Math.hypot(odx,odz);
   const tx=ball.position.x-opponent.position.x;
   const tz=(ball.position.z<2.0?ball.position.z:1.2)-opponent.position.z;
   const tlen=Math.hypot(tx,tz)||1;
   if(odist>.78){
     const speed=ball.position.z<1.7?.068:.052;
     opponent.position.x=THREE.MathUtils.clamp(opponent.position.x+tx/tlen*speed,-9.2,9.2);
     opponent.position.z=THREE.MathUtils.clamp(opponent.position.z+tz/tlen*speed,-6.8,7.0);
     opponent.rotation.y=Math.atan2(tx,tz);
   }
   if(opponentShotCooldown>0) opponentShotCooldown-=dt;
   // A shot is triggered only when the striker is close to the ball and facing the player's half.
   if(odist<1.02 && opponentShotCooldown<=0 && ball.position.z<4.8){
     const targetCorner=(opponentShots++%2===0)?-1.45:1.45;
     const aim=THREE.MathUtils.clamp((targetCorner-ball.position.x)*.105,-.20,.20);
     ballVx=aim;
     ballVz=.235;
     ball.position.y=.34;
     opponentShotCooldown=2.2;
     opponent.rotation.y=Math.atan2(aim,1);
     say('بازیکن حریف شوت زد! جلوی گل را بگیر!');
   }
   ball.position.x+=ballVx;ball.position.z+=ballVz;
   ballVx*=.985;ballVz*=.988;
   if(Math.abs(ball.position.x)>10){ball.position.x=Math.sign(ball.position.x)*10;ballVx*=-.45;}
   if(ball.position.z>8.05){
     if(Math.abs(ball.position.x)<1.95){opponentScore++;updateScore();say('گل حریف! نتیجه '+fa(score)+' - '+fa(opponentScore));resetBall();}
     else {ball.position.z=8;ballVz=-Math.abs(ballVz)*.55;say('توپ از کنار دروازه بیرون رفت');}
   }
   if(ball.position.z< -8.05){
     if(Math.abs(ball.position.x)<1.95){score++;updateScore();say('گل شد! نتیجه '+fa(score)+' - '+fa(opponentScore)+' ⚽');resetBall();}
     else {ball.position.z=-8;ballVz=Math.abs(ballVz)*.55;say('توپ از کنار دروازه بیرون رفت');}
   }
   // Goalkeepers block shots near their goal areas.
   if(ball.position.z< -6.55 && Math.abs(ball.position.x-farKeeper.position.x)<.72){
     ballVz=Math.abs(ballVz)*.75;ballVx+=(ball.position.x-farKeeper.position.x)*.05;ball.position.z=-6.4;
   }
   if(ball.position.z>6.55 && Math.abs(ball.position.x-nearKeeper.position.x)<.48){
     ballVz=-Math.abs(ballVz)*.68;ballVx+=(ball.position.x-nearKeeper.position.x)*.075;ball.position.z=6.4;
     say('دروازه‌بان توپ حریف را مهار کرد!');
   }
   if(shotCooldown>0)shotCooldown-=dt;
 }
 ball.rotation.x+=ballVz*.08;ball.rotation.z-=ballVx*.08;
 const t=performance.now()*.012;
 for(const actor of [player,opponent,farKeeper,nearKeeper,...blueTeam,...redTeam]){
  const moving=actor===player?playerMoving:(actor===opponent?Math.hypot(ball.position.x-opponent.position.x,ball.position.z-opponent.position.z)>.9:!!actor.userData.aiMoving);
  const phase=t+(actor===opponent?1:0);
  const swing=moving?Math.sin(phase)*.58:0;
  actor.userData.legs[0].rotation.x=swing;
  actor.userData.legs[1].rotation.x=-swing;
  actor.userData.arms[0].rotation.x=-swing*.62;
  actor.userData.arms[1].rotation.x=swing*.62;
  if(actor===player && actor.userData.kickTimer>0){
    actor.userData.kickTimer=Math.max(0,actor.userData.kickTimer-.016);
    const progress=1-actor.userData.kickTimer/.38;
    const kickArc=Math.sin(Math.min(1,progress*1.35)*Math.PI)*actor.userData.kickStrength;
    actor.userData.legs[1].rotation.x=swing+kickArc*1.15;
    actor.userData.arms[0].rotation.x-=kickArc*.38;
    actor.userData.arms[1].rotation.x+=kickArc*.5;
    actor.userData.torso.rotation.x=-kickArc*.10;
  }else if(actor===player){
    actor.userData.torso.rotation.x=THREE.MathUtils.lerp(actor.userData.torso.rotation.x,0,.24);
  }
  actor.position.y=moving?Math.abs(Math.sin(phase*2))*.035:0;
 }
 // Smoothly follow the ball along the sideline, with a small capped movement.
 cameraFollowZ=THREE.MathUtils.lerp(
   cameraFollowZ,
   THREE.MathUtils.clamp(ball.position.z*.16,-1.15,1.15),
   .035
 );
 camera.position.set(17,12,cameraFollowZ);
 camera.lookAt(0,0,cameraFollowZ);
 for(const fan of crowdGroups)fan.arm.rotation.z=Math.sin(t*.65+fan.phase)*.34-(fan.phase%2?-.3:.3);
 renderer.render(scene,camera);
}
animate();
function fitPitchCamera(){
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
}
fitPitchCamera();
addEventListener('resize',fitPitchCamera);
