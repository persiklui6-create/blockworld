import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const host=document.querySelector("#game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x87c9e8);scene.fog=new THREE.Fog(0x87c9e8,24,58);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,100);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x65734d,2));
const sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(12,24,8);scene.add(sun);
const mats={
 grass:new THREE.MeshLambertMaterial({color:0x5cae42}),
 dirt:new THREE.MeshLambertMaterial({color:0x8c5b38}),
 stone:new THREE.MeshLambertMaterial({color:0x888888}),
 wood:new THREE.MeshLambertMaterial({color:0x96602f}),
 sand:new THREE.MeshLambertMaterial({color:0xd9c27a})
};
const geo=new THREE.BoxGeometry(1,1,1), world=new Map(), meshMap=new Map();
const key=(x,y,z)=>`${x},${y},${z}`;
function addBlock(x,y,z,type,replace=false){const k=key(x,y,z);if(world.has(k)&&!replace)return; if(meshMap.has(k)){scene.remove(meshMap.get(k));meshMap.delete(k)}const m=new THREE.Mesh(geo,mats[type]||mats.grass);m.position.set(x,y,z);m.userData={key:k,type};scene.add(m);world.set(k,type);meshMap.set(k,m)}
function removeBlock(k){const m=meshMap.get(k);if(!m)return;scene.remove(m);meshMap.delete(k);world.delete(k)}
function heightAt(x,z){return Math.floor(2+Math.sin(x*.25)*1.1+Math.cos(z*.2)*1.1+Math.sin((x+z)*.12))}
function generate(){for(let x=-13;x<=13;x++)for(let z=-13;z<=13;z++){let h=heightAt(x,z);for(let y=-2;y<=h;y++)addBlock(x,y,z,y===h?"grass":y>h-3?"dirt":"stone");if((x*17+z*11)%47===0&&h>1){for(let y=1;y<=3;y++)addBlock(x,h+y,z,"wood");for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let dy=2;dy<=4;dy++)if(Math.abs(dx)+Math.abs(dz)<3)addBlock(x+dx,h+dy,z+dz,"grass")}}}
const player={x:0,y:8,z:0,yaw:0,pitch:0,vy:0,health:20,grounded:false};
let mode="creative",selected="grass",started=false,lookTouch=null,moveX=0,moveY=0,lastSave=0;
const menu=document.querySelector("#menu"),hud=document.querySelector("#hud"),modeSelect=document.querySelector("#mode");
function toast(t){const e=document.querySelector("#toast");e.textContent=t;e.classList.add("show");setTimeout(()=>e.classList.remove("show"),1500)}
function updateStats(){document.querySelector("#stats").textContent=mode==="survival"?`♥ ${player.health}`:"∞";}
function save(){const data={mode,player:{x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,health:player.health},blocks:[...world.entries()]};try{localStorage.setItem("blockworld-mobile-save",JSON.stringify(data));toast("Мир сохранён")}catch{toast("Не удалось сохранить мир")}}
function load(){try{const d=JSON.parse(localStorage.getItem("blockworld-mobile-save"));if(!d)return false;for(const k of [...world.keys()])removeBlock(k);generate();for(const [k,t] of d.blocks||[]){const [x,y,z]=k.split(",").map(Number);addBlock(x,y,z,t,true)}Object.assign(player,d.player||{});mode=d.mode||"creative";return true}catch{return false}}
function start(isNew){if(isNew){for(const k of [...world.keys()])removeBlock(k);generate();player.x=0;player.z=0;player.y=heightAt(0,0)+2;player.yaw=0;player.pitch=0;player.vy=0;player.health=20;mode=modeSelect.value}else{if(!load()){generate();player.y=heightAt(0,0)+2;mode=modeSelect.value}}document.querySelector("#modeLabel").textContent=mode==="creative"?"ТВОРЧЕСКИЙ РЕЖИМ":"ВЫЖИВАНИЕ";updateStats();camera.position.set(player.x,player.y,player.z);menu.classList.add("hidden");hud.classList.remove("hidden");started=true;toast(mode==="creative"?"Свободное строительство":"Береги здоровье!");}
document.querySelector("#newWorld").onclick=()=>start(true);
document.querySelector("#continueWorld").onclick=()=>start(false);
document.querySelector("#saveBtn").onclick=save;
document.querySelector("#menuBtn").onclick=()=>{save();hud.classList.add("hidden");menu.classList.remove("hidden");started=false;};
document.querySelectorAll("#hotbar button").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.block;document.querySelectorAll("#hotbar button").forEach(x=>x.classList.toggle("selected",x===b));}));
const ray=new THREE.Raycaster();
function target(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects([...meshMap.values()],false);return hits.length&&hits[0].distance<6?hits[0]:null}
function breakBlock(){if(!started)return;const h=target();if(!h)return;removeBlock(h.object.userData.key);if(mode==="survival"){player.health=Math.max(0,player.health);updateStats()}}
function placeBlock(){if(!started)return;const h=target();if(!h)return;const p=h.object.position.clone().add(h.face.normal);const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);if(Math.hypot(x-player.x,y-player.y,z-player.z)<1.4)return;addBlock(x,y,z,selected);if(mode==="survival")toast("Блок установлен")}
document.querySelector("#breakBtn").addEventListener("pointerdown",e=>{e.preventDefault();breakBlock()});
document.querySelector("#placeBtn").addEventListener("pointerdown",e=>{e.preventDefault();placeBlock()});
document.querySelector("#jumpBtn").addEventListener("pointerdown",e=>{e.preventDefault();if(mode==="creative")player.y+=.8;else if(player.grounded){player.vy=5.8;player.grounded=false}});
const joy=document.querySelector("#joystick"),stick=document.querySelector("#stick");let joyId=null;
joy.addEventListener("pointerdown",e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);moveJoy(e)});
joy.addEventListener("pointermove",e=>{if(e.pointerId===joyId)moveJoy(e)});
function moveJoy(e){const r=joy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const len=Math.hypot(dx,dy),max=31;if(len>max){dx=dx/len*max;dy=dy/len*max}moveX=dx/max;moveY=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`}
function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform="translate(0,0)"}
joy.addEventListener("pointerup",resetJoy);joy.addEventListener("pointercancel",resetJoy);
renderer.domElement.addEventListener("pointerdown",e=>{if(!started||e.pointerType!=="touch")return;lookTouch={id:e.pointerId,x:e.clientX,y:e.clientY}});
renderer.domElement.addEventListener("pointermove",e=>{if(!lookTouch||e.pointerId!==lookTouch.id)return;const dx=e.clientX-lookTouch.x,dy=e.clientY-lookTouch.y;player.yaw-=dx*.006;player.pitch=Math.max(-1.35,Math.min(1.35,player.pitch-dy*.006));lookTouch.x=e.clientX;lookTouch.y=e.clientY});
function endLook(e){if(lookTouch&&e.pointerId===lookTouch.id)lookTouch=null}
renderer.domElement.addEventListener("pointerup",endLook);renderer.domElement.addEventListener("pointercancel",endLook);
let keys={};addEventListener("keydown",e=>{keys[e.code]=true;if(e.code.startsWith("Digit")){const b=["grass","dirt","stone","wood","sand"][Number(e.code.slice(-1))-1];if(b){selected=b;document.querySelectorAll("#hotbar button").forEach(x=>x.classList.toggle("selected",x.dataset.block===b))}}if(e.code==="Space"){if(mode==="creative")player.y+=.7;else if(player.grounded)player.vy=5.8}if(e.code==="KeyE")placeBlock();if(e.code==="KeyQ")breakBlock()});
addEventListener("keyup",e=>keys[e.code]=false);
function tick(t){requestAnimationFrame(tick);const dt=Math.min(.04,(t-(tick.last||t))/1000);tick.last=t;if(started){const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));const right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));let dx=0,dz=0;const speed=mode==="creative"?7:4.5;dx+=fwd.x*(-moveY)+(keys.KeyW?1:0)*fwd.x-(keys.KeyS?1:0)*fwd.x;dz+=fwd.z*(-moveY)+(keys.KeyW?1:0)*fwd.z-(keys.KeyS?1:0)*fwd.z;dx+=right.x*moveX+(keys.KeyD?1:0)*right.x-(keys.KeyA?1:0)*right.x;dz+=right.z*moveX+(keys.KeyD?1:0)*right.z-(keys.KeyA?1:0)*right.z;const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}player.x+=dx*speed*dt;player.z+=dz*speed*dt;if(mode==="creative"){player.y+=(keys.Space?1:0)*speed*dt-(keys.ShiftLeft?1:0)*speed*dt;const floor=heightAt(Math.round(player.x),Math.round(player.z))+1.8;if(player.y<floor)player.y=floor}else{const floor=heightAt(Math.round(player.x),Math.round(player.z))+1.8;player.vy-=13*dt;player.y+=player.vy*dt;if(player.y<=floor){player.y=floor;player.vy=0;player.grounded=true}else player.grounded=false;if(player.y<floor-4){player.health=Math.max(0,player.health-1);player.y=floor+1;updateStats()}}camera.position.set(player.x,player.y,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;if(t-lastSave>30000){saveQuiet();lastSave=t}}renderer.render(scene,camera)}
function saveQuiet(){try{localStorage.setItem("blockworld-mobile-save",JSON.stringify({mode,player:{x:player.x,y:player.y,z:player.z,yaw:player.yaw,pitch:player.pitch,health:player.health},blocks:[...world.entries()]}))}catch{}}
addEventListener("pagehide",saveQuiet);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
generate();camera.position.set(0,8,0);requestAnimationFrame(tick);
