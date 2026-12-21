import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const host=document.querySelector("#game");
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x87c9e8);
scene.fog=new THREE.Fog(0x87c9e8,35,85);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,120);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setSize(innerWidth,innerHeight);
host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x65734d,2));
const sun=new THREE.DirectionalLight(0xffffff,1.6);sun.position.set(12,25,8);scene.add(sun);

const mats={
 grass:new THREE.MeshLambertMaterial({color:0x5cae42}),
 dirt:new THREE.MeshLambertMaterial({color:0x8c5b38}),
 stone:new THREE.MeshLambertMaterial({color:0x888888}),
 wood:new THREE.MeshLambertMaterial({color:0x96602f}),
 sand:new THREE.MeshLambertMaterial({color:0xd9c27a})
};
const geo=new THREE.BoxGeometry(1,1,1),world=new Map(),meshMap=new Map();
const key=(x,y,z)=>`${x},${y},${z}`;
function addBlock(x,y,z,type,replace=false){
 const k=key(x,y,z); if(world.has(k)&&!replace)return;
 if(meshMap.has(k)){scene.remove(meshMap.get(k));meshMap.delete(k)}
 const m=new THREE.Mesh(geo,mats[type]||mats.grass);
 m.position.set(x,y,z);m.userData={key:k,type};scene.add(m);world.set(k,type);meshMap.set(k,m);
}
function removeBlock(k){const m=meshMap.get(k);if(m){scene.remove(m);meshMap.delete(k)}world.delete(k)}
function heightAt(x,z){return Math.floor(2+Math.sin(x*.19)*1.3+Math.cos(z*.17)*1.2+Math.sin((x+z)*.1))}
function generate(){
 for(let x=-22;x<=22;x++)for(let z=-22;z<=22;z++){
  const h=heightAt(x,z);
  for(let y=-2;y<=h;y++)addBlock(x,y,z,y===h?"grass":y>h-3?"dirt":"stone");
  if((x*17+z*11)%83===0&&h>1){
   for(let y=1;y<=3;y++)addBlock(x,h+y,z,"wood");
   for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=2;dy<=4;dy++)
    if(Math.abs(dx)+Math.abs(dz)<4)addBlock(x+dx,h+dy,z+dz,"grass");
  }
 }
}
const player={x:0,y:8,z:0,yaw:0,pitch:0,vy:0,health:20,grounded:false};
let mode="creative",selected="grass",started=false,lastSave=0,lastSand=0;
const menu=document.querySelector("#menu"),hud=document.querySelector("#hud"),modeSelect=document.querySelector("#mode");
function toast(t){const e=document.querySelector("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1400)}
function updateStats(){document.querySelector("#stats").textContent=mode==="survival"?`♥ ${player.health}`:"∞"}
function saveQuiet(){try{localStorage.setItem("blockworld-mobile-save",JSON.stringify({mode,player,blocks:[...world.entries()]}))}catch{}}
function save(){saveQuiet();toast("Мир сохранён")}
function load(){
 try{const d=JSON.parse(localStorage.getItem("blockworld-mobile-save"));if(!d)return false;
  for(const k of [...world.keys()])removeBlock(k);generate();
  for(const [k,t] of d.blocks||[]){const [x,y,z]=k.split(",").map(Number);addBlock(x,y,z,t,true)}
  Object.assign(player,d.player||{});mode=d.mode||"creative";return true;
 }catch{return false}
}
function start(isNew){
 if(isNew){for(const k of [...world.keys()])removeBlock(k);generate();player.x=0;player.z=0;player.y=heightAt(0,0)+2;player.yaw=0;player.pitch=0;player.vy=0;player.health=20;mode=modeSelect.value}
 else if(!load()){generate();player.y=heightAt(0,0)+2;mode=modeSelect.value}
 document.querySelector("#modeLabel").textContent=mode==="creative"?"ТВОРЧЕСКИЙ РЕЖИМ":"ВЫЖИВАНИЕ";
 updateStats();camera.position.set(player.x,player.y,player.z);menu.classList.add("hidden");hud.classList.remove("hidden");started=true;
 toast(mode==="creative"?"Свободное строительство":"Береги здоровье!");
}
document.querySelector("#newWorld").onclick=()=>start(true);
document.querySelector("#continueWorld").onclick=()=>start(false);
document.querySelector("#saveBtn").onclick=save;
document.querySelector("#menuBtn").onclick=()=>{save();hud.classList.add("hidden");menu.classList.remove("hidden");started=false};
document.querySelectorAll("#hotbar button").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.block;document.querySelectorAll("#hotbar button").forEach(x=>x.classList.toggle("selected",x===b))}));

const ray=new THREE.Raycaster();
function target(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects([...meshMap.values()],false);return hits.length&&hits[0].distance<6?hits[0]:null}
function breakBlock(){if(!started)return;const h=target();if(h)removeBlock(h.object.userData.key)}
function placeBlock(){
 if(!started)return;const h=target();if(!h)return;
 const p=h.object.position.clone().add(h.face.normal),x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);
 if(Math.hypot(x-player.x,y-player.y,z-player.z)<1.5)return;addBlock(x,y,z,selected);
}
document.querySelector("#breakBtn").addEventListener("pointerdown",e=>{e.preventDefault();breakBlock()});
document.querySelector("#placeBtn").addEventListener("pointerdown",e=>{e.preventDefault();placeBlock()});
document.querySelector("#jumpBtn").addEventListener("pointerdown",e=>{e.preventDefault();if(mode==="creative")player.y+=.8;else if(player.grounded){player.vy=5.8;player.grounded=false}});

const move={forward:false,back:false,left:false,right:false};
document.querySelectorAll("[data-move]").forEach(b=>{
 const d=b.dataset.move;
 const on=e=>{e.preventDefault();move[d]=true;b.setPointerCapture?.(e.pointerId)};
 const off=e=>{e.preventDefault();move[d]=false};
 b.addEventListener("pointerdown",on);b.addEventListener("pointerup",off);b.addEventListener("pointercancel",off);b.addEventListener("lostpointercapture",off);
});
let lookTouch=null;
renderer.domElement.addEventListener("pointerdown",e=>{if(!started||e.pointerType!=="touch")return;lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener("pointermove",e=>{
 if(!lookTouch||e.pointerId!==lookTouch.id)return;
 const dx=e.clientX-lookTouch.x,dy=e.clientY-lookTouch.y;
 player.yaw-=dx*.006;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch-dy*.006));lookTouch.x=e.clientX;lookTouch.y=e.clientY;
});
function endLook(e){if(lookTouch&&e.pointerId===lookTouch.id)lookTouch=null}
renderer.domElement.addEventListener("pointerup",endLook);renderer.domElement.addEventListener("pointercancel",endLook);
let keys={};
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space"){if(mode==="creative")player.y+=.7;else if(player.grounded){player.vy=5.8;player.grounded=false}}if(e.code==="KeyE")placeBlock();if(e.code==="KeyQ")breakBlock()});
addEventListener("keyup",e=>keys[e.code]=false);

function groundAt(x,z){
 for(let y=18;y>=-4;y--)if(world.has(key(x,y,z)))return y+1.8;
 return -3;
}
function makeMob(kind,x,z){
 const group=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.65,.8,.38),new THREE.MeshLambertMaterial({color:kind==="zombie"?0x438b45:0xe8e8dc}));
 const head=new THREE.Mesh(new THREE.BoxGeometry(.48,.48,.48),new THREE.MeshLambertMaterial({color:kind==="zombie"?0x68a95a:0xf0eee4}));
 body.position.y=.65;head.position.y=1.3;group.add(body,head);
 if(kind==="zombie"){const pants=new THREE.Mesh(new THREE.BoxGeometry(.66,.5,.4),new THREE.MeshLambertMaterial({color:0x344c9b}));pants.position.y=.12;group.add(pants)}
 else {for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.BoxGeometry(.13,.35,.13),new THREE.MeshLambertMaterial({color:0xddd8cc}));leg.position.set(i%2?-.22:.22,.0,i<2?-.13:.13);group.add(leg)}}
 group.position.set(x,groundAt(Math.round(x),Math.round(z)),z);scene.add(group);
 return {kind,group,x,z,attack:0,turn:Math.random()*6};
}
const mobs=[];
function spawnMobs(){
 for(let i=0;i<5;i++){const a=i*1.25+1; mobs.push(makeMob("zombie",Math.cos(a)*8,Math.sin(a)*8))}
 for(let i=0;i<5;i++){const a=i*1.4+2; mobs.push(makeMob("sheep",Math.cos(a)*12,Math.sin(a)*12))}
}
function updateMobs(dt){
 for(const m of mobs){
  let dx=player.x-m.x,dz=player.z-m.z,dist=Math.hypot(dx,dz);
  if(m.kind==="zombie"&&dist<13){
   if(dist>1.35){m.x+=dx/(dist||1)*1.25*dt;m.z+=dz/(dist||1)*1.25*dt}
   else if(mode==="survival"){m.attack-=dt;if(m.attack<=0){player.health=Math.max(0,player.health-2);m.attack=1.2;updateStats();if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=heightAt(0,0)+2;toast("Ты возродился");updateStats()}}}
  }else if(m.kind==="sheep"){
   m.turn-=dt;if(m.turn<=0){m.turn=1+Math.random()*3;m.group.rotation.y=Math.random()*Math.PI*2}
   const a=m.group.rotation.y;m.x+=Math.sin(a)*.35*dt;m.z+=Math.cos(a)*.35*dt;
  }
  m.group.position.set(m.x,groundAt(Math.round(m.x),Math.round(m.z)),m.z);
 }
}
function updateSand(t){
 if(t-lastSand<180)return;lastSand=t;
 const falling=[];
 for(const [k,type] of world){if(type!=="sand")continue;const [x,y,z]=k.split(",").map(Number);if(!world.has(key(x,y-1,z)))falling.push([k,x,y,z])}
 for(const [k,x,y,z] of falling){if(world.has(k)&&!world.has(key(x,y-1,z))){removeBlock(k);addBlock(x,y-1,z,"sand")}}
}
function tick(t){
 requestAnimationFrame(tick);const dt=Math.min(.04,(t-(tick.last||t))/1000);tick.last=t;
 if(started){
  const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
  let dx=fwd.x*((move.forward?1:0)-(move.back?1:0))+(keys.KeyW?fwd.x:0)-(keys.KeyS?fwd.x:0);
  let dz=fwd.z*((move.forward?1:0)-(move.back?1:0))+(keys.KeyW?fwd.z:0)-(keys.KeyS?fwd.z:0);
  dx+=right.x*((move.right?1:0)-(move.left?1:0))+(keys.KeyD?right.x:0)-(keys.KeyA?right.x:0);
  dz+=right.z*((move.right?1:0)-(move.left?1:0))+(keys.KeyD?right.z:0)-(keys.KeyA?right.z:0);
  const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}
  const speed=mode==="creative"?7:4.5;player.x+=dx*speed*dt;player.z+=dz*speed*dt;
  if(mode==="creative"){player.y+=(keys.Space?1:0)*speed*dt-(keys.ShiftLeft?1:0)*speed*dt;player.y=Math.max(player.y,groundAt(Math.round(player.x),Math.round(player.z)))}
  else{const floor=groundAt(Math.round(player.x),Math.round(player.z));player.vy-=13*dt;player.y+=player.vy*dt;if(player.y<=floor){player.y=floor;player.vy=0;player.grounded=true}else player.grounded=false}
  camera.position.set(player.x,player.y,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
  updateMobs(dt);updateSand(t);
  if(t-lastSave>30000){saveQuiet();lastSave=t}
 }
 renderer.render(scene,camera);
}
generate();spawnMobs();camera.position.set(0,8,0);requestAnimationFrame(tick);
addEventListener("pagehide",saveQuiet);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
