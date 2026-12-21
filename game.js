import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=s=>document.querySelector(s), host=$("#game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd5f1);scene.fog=new THREE.Fog(0x9bd5f1,34,105);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,180);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd8efff,0x596344,1.55));
const sun=new THREE.DirectionalLight(0xfff0cf,2.1);sun.position.set(-30,55,25);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;sun.shadow.bias=-.00025;scene.add(sun);
const mats={
 grass:new THREE.MeshLambertMaterial({color:0x68ad49}),dirt:new THREE.MeshLambertMaterial({color:0x8c5b38}),
 stone:new THREE.MeshLambertMaterial({color:0x858b8e}),wood:new THREE.MeshLambertMaterial({color:0x96602f}),
 sand:new THREE.MeshLambertMaterial({color:0xd9c27a}),leaf:new THREE.MeshLambertMaterial({color:0x397d3e}),
 water:new THREE.MeshLambertMaterial({color:0x4cadd5,transparent:true,opacity:.72})
};
const cube=new THREE.BoxGeometry(1,1,1), world=new Map(), blockMeshes={};
const W=64, HALF=W/2, key=(x,y,z)=>`${x},${y},${z}`;
function terrain(x,z){return Math.floor(3+Math.sin(x*.17)*1.8+Math.cos(z*.19)*1.5+Math.sin((x+z)*.11)*1.4+Math.cos((x-z)*.08)*.8)}
function put(x,y,z,type,replace=false){const k=key(x,y,z);if(world.has(k)&&!replace)return false;world.set(k,type);return true}
function remove(x,y,z){world.delete(key(x,y,z))}
function buildMeshes(){
 for(const m of Object.values(blockMeshes))scene.remove(m);
 for(const type of ["grass","dirt","stone","wood","sand","leaf"]){
  const entries=[...world.entries()].filter(([,t])=>t===type);const im=new THREE.InstancedMesh(cube,mats[type],Math.max(1,entries.length));im.castShadow=type!=="leaf";im.receiveShadow=true;im.userData.keys=[];
  const dummy=new THREE.Object3D();entries.forEach(([k],i)=>{const [x,y,z]=k.split(",").map(Number);dummy.position.set(x,y,z);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);im.userData.keys[i]=k});im.instanceMatrix.needsUpdate=true;scene.add(im);blockMeshes[type]=im;
 }
}
function tree(x,z,h){for(let y=1;y<=4;y++)put(x,h+y,z,"wood");for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=2;dy<=5;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===5?1:0)<=4)put(x+dx,h+dy,z+dz,"leaf")}
function generate(){world.clear();for(let x=-HALF;x<HALF;x++)for(let z=-HALF;z<HALF;z++){const h=terrain(x,z);for(let y=-3;y<=h;y++)put(x,y,z,y===h?(h<2?"sand":"grass"):y>h-3?"dirt":"stone");if((Math.abs(x*19+z*13)%137===0)&&Math.abs(x)>3&&Math.abs(z)>3)tree(x,z,h)}}
const player={x:0,y:8,z:0,yaw:0,pitch:0,vy:0,health:20,grounded:false};
let mode="survival",selected="grass",started=false,moveX=0,moveY=0,keys={},look=null,lastSave=0,worldClock=0,sandTimer=0,fallStartY=null;
const mobs=[];
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove("show"),1500)}
function updateStats(){$("#stats").textContent=mode==="creative"?"∞":`♥ ${player.health}`;$("#modeLabel").textContent=mode==="creative"?"ТВОРЧЕСКИЙ РЕЖИМ":"ВЫЖИВАНИЕ"}
function save(quiet=false){try{localStorage.setItem("blockworld7-save",JSON.stringify({mode,player,blocks:[...world.entries()]}));if(!quiet)toast("Мир сохранён")}catch{if(!quiet)toast("Не удалось сохранить")}}
function load(){try{const d=JSON.parse(localStorage.getItem("blockworld7-save"));if(!d)return false;world.clear();for(const [k,t] of d.blocks||[])world.set(k,t);Object.assign(player,d.player||{});mode=d.mode||"survival";return true}catch{return false}}
function makeMob(type,x,z){
 const g=new THREE.Group(),green=type==="zombie",skin=new THREE.MeshLambertMaterial({color:green?0x4c9a55:0xe6e1d1}),dark=new THREE.MeshLambertMaterial({color:green?0x344c9b:0xaaa79b}),face=new THREE.MeshLambertMaterial({color:green?0x4b9852:0xe5dcca});
 const part=(w,h,d,mat,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.y=y;m.castShadow=true;g.add(m);return m};
 part(.68,.72,.36,dark,.78);part(.48,.48,.42,face,1.38);const legs=[];
 for(const side of [-1,1]){const leg=part(.22,.62,.23,dark,.22);leg.position.x=side*.19;legs.push(leg);const arm=part(.18,.62,.18,skin,.84);arm.position.x=side*.48;arm.rotation.z=green?side*-.22:side*-.06}
 if(green){const eyeMat=new THREE.MeshBasicMaterial({color:0x171717});for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.025),eyeMat);eye.position.set(side*.12,1.42,.22);g.add(eye)}}
 else {const snout=new THREE.Mesh(new THREE.BoxGeometry(.23,.18,.22),skin);snout.position.set(0,1.29,.29);g.add(snout)}
 g.position.set(x,terrain(Math.round(x),Math.round(z))+.5,z);scene.add(g);mobs.push({type,group:g,legs,hp:green?3:2,phase:Math.random()*6,hit:0});
}
function spawnMobs(){for(const m of mobs)scene.remove(m.group);mobs.length=0;for(let i=0;i<5;i++){const a=Math.random()*Math.PI*2,r=8+Math.random()*13;makeMob("zombie",Math.cos(a)*r,Math.sin(a)*r);const b=a+1.3;makeMob("sheep",Math.cos(b)*r,Math.sin(b)*r)}}
function start(fresh){if(fresh){generate();player.x=0;player.z=0;player.y=terrain(0,0)+2;player.yaw=0;player.pitch=0;player.vy=0;player.health=20;mode=$("#mode").value;spawnMobs()}else if(!load()){generate();player.y=terrain(0,0)+2;mode=$("#mode").value;spawnMobs()}else if(!mobs.length)spawnMobs();buildMeshes();updateStats();camera.position.set(player.x,player.y,player.z);$("#menu").classList.add("hidden");$("#hud").classList.remove("hidden");$("#flyControls").classList.toggle("hidden",mode!=="creative");started=true;toast(mode==="creative"?"Свободное строительство":"Береги здоровье!")}
$("#newWorld").onclick=()=>start(true);$("#continueWorld").onclick=()=>start(false);$("#saveBtn").onclick=()=>save();$("#menuBtn").onclick=()=>{save();$("#hud").classList.add("hidden");$("#menu").classList.remove("hidden");started=false};
$("#hotbar").querySelectorAll("button").forEach(b=>b.onclick=()=>{selected=b.dataset.block;$("#hotbar").querySelectorAll("button").forEach(x=>x.classList.toggle("selected",x===b))});
const ray=new THREE.Raycaster();
function aim(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const objects=Object.values(blockMeshes).filter(Boolean);const hits=ray.intersectObjects(objects,false);return hits.find(h=>h.distance<6)||null}
function breakBlock(){if(!started)return;const h=aim();if(!h||h.instanceId==null)return;const k=h.object.userData.keys[h.instanceId];if(!k)return;world.delete(k);buildMeshes()}
function placeBlock(){if(!started)return;const h=aim();if(!h)return;const p=h.point.clone().add(h.face.normal.clone().multiplyScalar(.51));const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);if(Math.hypot(x-player.x,y-player.y,z-player.z)<1.5)return;if(put(x,y,z,selected)){buildMeshes()}}
function attack(){if(!started)return;ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(mobs.flatMap(m=>m.group.children),false)[0];if(!hit||hit.distance>4.5){toast("Никого рядом");return}const mob=mobs.find(m=>m.group===hit.object.parent);if(!mob)return;mob.hp--;mob.hit=.18;mob.group.position.add(new THREE.Vector3(0,.12,0));if(mob.hp<=0){scene.remove(mob.group);mobs.splice(mobs.indexOf(mob),1);toast(mob.type==="zombie"?"Зомби повержен":"Овечка убежала")}else toast("Попадание!")}
$("#breakBtn").onpointerdown=e=>{e.preventDefault();breakBlock()};$("#placeBtn").onpointerdown=e=>{e.preventDefault();placeBlock()};$("#attackBtn").onpointerdown=e=>{e.preventDefault();attack()};
$("#jumpBtn").onpointerdown=e=>{e.preventDefault();if(mode==="creative")player.y+=.8;else if(player.grounded){player.vy=6.2;player.grounded=false}};
const joy=$("#joystick"),stick=$("#stick");let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=33;const x=len>max?dx/len*max:dx,y=len>max?dy/len*max:dy;moveX=x/max;moveY=y/max;stick.style.transform=`translate(${x}px,${y}px)`}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform="translate(0,0)"}joy.onpointerup=resetJoy;joy.onpointercancel=resetJoy;
 renderer.domElement.onpointerdown=e=>{if(started&&e.pointerType==="touch")look={id:e.pointerId,x:e.clientX,y:e.clientY};else if(started&&e.pointerType==="mouse"&&innerWidth>800&&!document.pointerLockElement)renderer.domElement.requestPointerLock?.()};
 document.addEventListener("mousemove",e=>{if(started&&document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.0022,-1.35,1.35)}});
renderer.domElement.onpointermove=e=>{if(!look||look.id!==e.pointerId)return;player.yaw-=(e.clientX-look.x)*.006;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-look.y)*.006,-1.35,1.35);look.x=e.clientX;look.y=e.clientY};
function endLook(e){if(look&&look.id===e.pointerId)look=null}renderer.domElement.onpointerup=endLook;renderer.domElement.onpointercancel=endLook;
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space"){if(mode==="creative")player.y+=.65;else if(player.grounded){player.vy=6.2;player.grounded=false}}if(e.code==="KeyQ")breakBlock();if(e.code==="KeyE")placeBlock();if(e.code==="KeyF")attack()});addEventListener("keyup",e=>keys[e.code]=false);
function hold(id,prop){const b=$(id);let on=false;b.onpointerdown=e=>{e.preventDefault();on=true;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>on=false;return()=>on}
const flyUp=hold("#flyUpBtn","up"),flyDown=hold("#flyDownBtn","down");
function updateMobs(dt,t){for(const m of mobs){m.phase+=dt*5;m.legs[0].rotation.x=Math.sin(m.phase)*.55;m.legs[1].rotation.x=-Math.sin(m.phase)*.55;if(m.hit>0){m.hit-=dt;m.group.scale.setScalar(1.12)}else m.group.scale.setScalar(1);const dx=player.x-m.group.position.x,dz=player.z-m.group.position.z,d=Math.hypot(dx,dz);if(m.type==="zombie"&&mode==="survival"&&d<13&&d>1.1){m.group.position.x+=dx/d*dt*1.25;m.group.position.z+=dz/d*dt*1.25;m.group.rotation.y=Math.atan2(dx,dz);if(d<1.35&&t%1.5<dt){player.health=Math.max(0,player.health-1);updateStats();toast("Зомби атакует!");if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=terrain(0,0)+3;toast("Ты погиб. Возрождение.")}}}else if(m.type==="sheep"&&Math.random()<.006){m.group.rotation.y+=(Math.random()-.5)*1.5}m.group.position.y=terrain(Math.round(m.group.position.x),Math.round(m.group.position.z))+.5}}
function tick(t){requestAnimationFrame(tick);const dt=Math.min(.04,(t-(tick.last||t))/1000);tick.last=t;worldClock+=dt;if(started){const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));let dx=fwd.x*(-moveY)+(keys.KeyW?fwd.x:0)-(keys.KeyS?fwd.x:0)+right.x*moveX+(keys.KeyD?right.x:0)-(keys.KeyA?right.x:0),dz=fwd.z*(-moveY)+(keys.KeyW?fwd.z:0)-(keys.KeyS?fwd.z:0)+right.z*moveX+(keys.KeyD?right.z:0)-(keys.KeyA?right.z:0);const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}const speed=mode==="creative"?8:(keys.ShiftLeft||keys.ShiftRight?7.2:4.7);player.x=THREE.MathUtils.clamp(player.x+dx*speed*dt,-HALF+1,HALF-1);player.z=THREE.MathUtils.clamp(player.z+dz*speed*dt,-HALF+1,HALF-1);const floor=terrain(Math.round(player.x),Math.round(player.z))+1.8;if(mode==="creative"){player.y+=(flyUp()?1:0)*speed*dt-(flyDown()?1:0)*speed*dt+(keys.Space?1:0)*speed*dt-(keys.ShiftLeft?1:0)*speed*dt;player.y=Math.max(floor,Math.min(45,player.y))}else{player.vy-=17*dt;if(player.grounded&&player.vy===0)fallStartY=player.y;player.y+=player.vy*dt;if(player.y<=floor){const impact=fallStartY===null?0:fallStartY-floor;player.y=floor;if(impact>4.2&&mode==="survival"){const damage=Math.min(18,Math.floor((impact-3)*1.7));player.health=Math.max(0,player.health-damage);updateStats();toast(damage>=10?"Жёсткое падение!":`Урон от падения: ${damage}`);if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=terrain(0,0)+3;toast("Ты погиб. Возрождение.")}}player.vy=0;player.grounded=true;fallStartY=player.y}else{if(player.grounded)fallStartY=player.y;player.grounded=false}}camera.position.set(player.x,player.y,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;updateMobs(dt,t);sandTimer+=dt;if(sandTimer>.22){sandTimer=0;let changed=false;const falling=[...world.entries()].filter(([,type])=>type==="sand");for(let i=0;i<Math.min(18,falling.length);i++){const [k]=falling[Math.floor(Math.random()*falling.length)];const [sx,sy,sz]=k.split(",").map(Number);const below=key(sx,sy-1,sz);if(!world.has(below)&&sy>-3){world.delete(k);world.set(below,"sand");changed=true}}if(changed)buildMeshes()}const dayPhase=(worldClock%180)/180;const daylight=(Math.sin(dayPhase*Math.PI*2-Math.PI/2)+1)/2;const skyDay=new THREE.Color(0x9bd5f1),skyNight=new THREE.Color(0x101a35);scene.background.copy(skyNight).lerp(skyDay,THREE.MathUtils.smoothstep(daylight,.08,.42));scene.fog.color.copy(scene.background);sun.intensity=.12+daylight*2.15;sun.color.setHSL(.11+daylight*.02,.55,.72);sun.position.set(player.x-30,10+daylight*55,player.z+25);sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();if(t-lastSave>45000){save(true);lastSave=t}}renderer.render(scene,camera)}
generate();spawnMobs();camera.position.set(0,8,0);requestAnimationFrame(tick);addEventListener("pagehide",()=>save(true));addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
