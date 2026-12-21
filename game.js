import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=s=>document.querySelector(s), host=$("#game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd5f1);scene.fog=new THREE.Fog(0x9bd5f1,24,44);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,260);
const renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:"high-performance"});
let gameSettings={renderDistance:matchMedia("(pointer:coarse)").matches?1:2,fps:60,sensitivity:.006,shadows:!matchMedia("(pointer:coarse)").matches};try{Object.assign(gameSettings,JSON.parse(localStorage.getItem("blockworld-settings")||"{}"))}catch{}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.15));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;host.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd8efff,0x596344,1.55));
const sun=new THREE.DirectionalLight(0xfff0cf,2.1);sun.position.set(-30,55,25);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;sun.shadow.bias=-.00025;scene.add(sun);renderer.shadowMap.enabled=gameSettings.shadows;sun.castShadow=gameSettings.shadows;scene.fog.near=Math.max(18,gameSettings.renderDistance*12);scene.fog.far=gameSettings.renderDistance*22;
function pixelTexture(type,face="side"){
 const c=document.createElement("canvas");c.width=c.height=64;const ctx=c.getContext("2d");
 const palettes={grass:["#765034","#68ad49"],dirt:["#8b5a37","#a16b43"],stone:["#777d80","#969b9c"],wood:["#875329","#b17a43"],sand:["#d8c27b","#eadb9d"],leaf:["#286b35","#4b963f"],coal:["#55585a","#272a2b"],iron:["#a18d79","#d2c1a9"]};
 const [base,accent]=palettes[type];ctx.fillStyle=base;ctx.fillRect(0,0,64,64);if(type==="grass"&&face==="top"){ctx.fillStyle="#68ad49";ctx.fillRect(0,0,64,64);}
 if(type==="grass"&&face==="side"){ctx.fillStyle="#68ad49";ctx.fillRect(0,0,64,13);ctx.fillStyle="#4e913c";for(let x=0;x<64;x+=8)ctx.fillRect(x,10,5,4)}
 if(type==="wood"&&face==="end"){ctx.fillStyle="#c18a50";ctx.fillRect(0,0,64,64);for(let r=7;r<31;r+=8){ctx.strokeStyle="#875329";ctx.lineWidth=2;ctx.beginPath();ctx.arc(32,32,r,0,Math.PI*2);ctx.stroke()}}
 let seed=type.length*193+(face==="top"?71:face==="end"?39:11);const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<190;i++){const x=Math.floor(rnd()*64),y=Math.floor(rnd()*64),w=1+Math.floor(rnd()*5),h=1+Math.floor(rnd()*4);ctx.globalAlpha=.16+rnd()*.28;ctx.fillStyle=rnd()>.5?accent:"#ffffff";ctx.fillRect(x,y,w,h)}
 if(type==="wood"&&face==="side"){ctx.globalAlpha=.45;ctx.strokeStyle="#59391f";ctx.lineWidth=2;for(let x=8;x<64;x+=15){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+2,64);ctx.stroke()}}
 if(type==="stone"){ctx.globalAlpha=.22;for(let i=0;i<85;i++){const x=Math.floor(rnd()*64),y=Math.floor(rnd()*64),w=2+Math.floor(rnd()*8),h=2+Math.floor(rnd()*6);ctx.fillStyle=rnd()>.5?"#454b4e":"#d0d3d2";ctx.fillRect(x,y,w,h)}ctx.globalAlpha=.28;ctx.strokeStyle="#555b5e";ctx.lineWidth=1;for(let i=0;i<7;i++){const x=rnd()*64,y=rnd()*64;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+4+rnd()*9,y+2+rnd()*7);ctx.stroke()}}
 ctx.globalAlpha=1;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestMipmapNearestFilter;return tex;
}
function blockMat(type,face){return new THREE.MeshLambertMaterial({map:pixelTexture(type,face),color:0xffffff})}
const mats={
 grass:[blockMat("grass"),blockMat("grass"),new THREE.MeshLambertMaterial({color:0x68ad49}),blockMat("dirt"),blockMat("grass"),blockMat("grass")],
 dirt:Array.from({length:6},()=>blockMat("dirt")),
 stone:Array.from({length:6},()=>blockMat("stone")),
 wood:[blockMat("wood"),blockMat("wood"),blockMat("wood","end"),blockMat("wood","end"),blockMat("wood"),blockMat("wood")],
 sand:Array.from({length:6},()=>blockMat("sand")),
 leaf:Array.from({length:6},()=>blockMat("leaf")),
 water:new THREE.MeshLambertMaterial({color:0x4cadd5,transparent:true,opacity:.72}),coal:Array.from({length:6},()=>blockMat("coal")),iron:Array.from({length:6},()=>blockMat("iron"))
};
const cube=new THREE.BoxGeometry(1,1,1), world=new Map(), blockMeshes={};
const CHUNK_SIZE=16, key=(x,y,z)=>`${x},${y},${z}`, chunkKey=(x,z)=>`${x},${z}`;
const loadedChunks=new Set();let generatingWorld=false,legacyWorld=false;const editedBlocks=new Map(),fallingSand=new Set(),surfaceCache=new Map(),pendingChunks=[],pendingChunkSet=new Set(),pendingWorldEdits=new Map();
let worldSeed=0;
function hash2(x,z,seed=worldSeed){
 let n=Math.imul(x|0,374761393)+Math.imul(z|0,668265263)+Math.imul(seed|0,1442695041);
 n=Math.imul(n^(n>>>13),1274126177);n^=n>>>16;
 return (n>>>0)/4294967295;
}
const smoothNoise=t=>t*t*(3-2*t);
function valueNoise(x,z){
 const ix=Math.floor(x),iz=Math.floor(z),fx=smoothNoise(x-ix),fz=smoothNoise(z-iz);
 const a=hash2(ix,iz),b=hash2(ix+1,iz),c=hash2(ix,iz+1),d=hash2(ix+1,iz+1);
 const top=a+(b-a)*fx,bottom=c+(d-c)*fx;
 return top+(bottom-top)*fz;
}
function fractalNoise(x,z,scale,octaves=4){
 let total=0,amplitude=.5,frequency=scale,weight=0;
 for(let i=0;i<octaves;i++){total+=valueNoise(x*frequency+worldSeed*.00013,z*frequency-worldSeed*.00009)*amplitude;weight+=amplitude;frequency*=2.03;amplitude*=.5}
 return total/weight;
}
function biomeAt(x,z){
 const heat=fractalNoise(x+530,z-270,.014,3),moisture=fractalNoise(x-810,z+440,.016,3);
 if(heat>.61&&moisture<.43)return "desert";
 if(moisture>.59)return "forest";
 return "plains";
}
function terrain(x,z){
 const biome=biomeAt(x,z),continent=fractalNoise(x,z,.018,4),detail=fractalNoise(x+170,z-90,.075,3),mountain=fractalNoise(x-360,z+220,.011,3);
 const rough=biome==="desert"?.65:biome==="forest"?1.25:1;
 const peaks=Math.pow(Math.max(0,mountain-.38),1.45)*105;
 return Math.floor(1+continent*5.5+detail*2.8*rough+peaks);
}
function surfaceAt(x,z,maxBlockY=140){
 const bx=Math.round(x),bz=Math.round(z),topY=Math.min(140,Math.floor(maxBlockY)),cacheKey=bx+","+bz+","+topY;
 if(surfaceCache.has(cacheKey))return surfaceCache.get(cacheKey);
 let result=-4;
 for(let y=topY;y>=-36;y--){const type=world.get(key(bx,y,bz));if(type&&type!=="leaf"){result=y;break}}
 surfaceCache.set(cacheKey,result);return result;
}
function playerCanOccupy(x,z,feetY){
 const radius=.29,epsilon=.015,headY=feetY+1.8;
 const minX=Math.ceil(x-radius-.5+epsilon),maxX=Math.floor(x+radius+.5-epsilon);
 const minZ=Math.ceil(z-radius-.5+epsilon),maxZ=Math.floor(z+radius+.5-epsilon);
 const minY=Math.ceil(feetY-.5+epsilon),maxY=Math.floor(headY+.5-epsilon);
 for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++)for(let by=minY;by<=maxY;by++){
  if(world.has(key(bx,by,bz)))return false;
 }
 return true;
}
function blockIntersectsPlayer(x,y,z){
 const feet=player.y-1.8,head=player.y+.12;
 return Math.abs(x-player.x)<.79&&Math.abs(z-player.z)<.79&&y+.5>feet+.01&&y-.5<head-.01;
}
function put(x,y,z,type,replace=false){const k=key(x,y,z);if(world.has(k)&&!replace)return false;world.set(k,type);if(type==="sand"&&!generatingWorld)fallingSand.add(k);if(!generatingWorld)surfaceCache.clear();if(!generatingWorld&&!legacyWorld)editedBlocks.set(k,type);return true}
function remove(x,y,z){const k=key(x,y,z);world.delete(k);fallingSand.delete(k);surfaceCache.clear();if(!generatingWorld&&!legacyWorld)editedBlocks.set(k,null)}
function buildMeshes(){
 for(const m of Object.values(blockMeshes))scene.remove(m);
 const types=["grass","dirt","stone","wood","sand","leaf","coal","iron","water"],groups=Object.fromEntries(types.map(t=>[t,[]]));
 for(const [k,type] of world){
  if(!groups[type])continue;
  const [x,y,z]=k.split(",").map(Number);
  const neighbors=[key(x+1,y,z),key(x-1,y,z),key(x,y+1,z),key(x,y-1,z),key(x,y,z+1),key(x,y,z-1)];
  let visible=false;
  for(const n of neighbors){const adjacent=world.get(n);if(!adjacent||adjacent==="leaf"||adjacent==="water"){visible=true;break}}
  if(visible)groups[type].push(k);
 }
 const dummy=new THREE.Object3D();
 for(const type of types){const entries=groups[type],im=new THREE.InstancedMesh(cube,mats[type],Math.max(1,entries.length));im.castShadow=false;im.receiveShadow=false;im.userData.keys=entries;
  for(let i=0;i<entries.length;i++){const [x,y,z]=entries[i].split(",").map(Number);dummy.position.set(x,y,z);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix)}
  im.instanceMatrix.needsUpdate=true;scene.add(im);blockMeshes[type]=im;
 }
}
function tree(x,z,h){const tall=hash2(x+7,z-9)>.9?6:4;for(let y=1;y<=tall;y++)put(x,h+y,z,"wood");for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)for(let dy=tall-2;dy<=tall+1;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===tall+1?1:0)<=3)put(x+dx,h+dy,z+dz,"leaf")}
function generateChunk(cx,cz){
 const id=chunkKey(cx,cz);if(loadedChunks.has(id))return false;generatingWorld=true;loadedChunks.add(id);
 const startX=cx*CHUNK_SIZE,startZ=cz*CHUNK_SIZE,sea=3;
 for(let x=startX;x<startX+CHUNK_SIZE;x++)for(let z=startZ;z<startZ+CHUNK_SIZE;z++){
  const h=terrain(x,z),biome=biomeAt(x,z),top=biome==="desert"||h<=2?"sand":"grass";
  for(let y=-36;y<=h;y++){
   const depth=h-y,caveNoise=fractalNoise(x+worldSeed*.001,y*1.7+z,.075,3);
   if(y<h-5&&y>-34&&caveNoise>.57&&hash2(x*13+y*7,z*11-y*5)>.16)continue;
   let type=depth===0?top:depth<=(biome==="desert"?4:3)?(biome==="desert"?"sand":"dirt"):"stone";
   if(type==="stone"&&y<-5&&hash2(x*23+y*3,z*29-y*5)>.986)type=hash2(x+y,z-y)>.5?"coal":"iron";
   put(x,y,z,type);
  }
  const lake=valueNoise(x*.035+worldSeed*.0002,z*.035-worldSeed*.00017)>.735,waterLevel=lake?5:sea;
  if((lake&&h<waterLevel-1)||h<sea-1)for(let wy=h+1;wy<=waterLevel;wy++)put(x,wy,z,"water");
  const chance=hash2(x*17+31,z*19-47),treeChance=biome==="forest"?.018:biome==="plains"?.003:0;
  if(h>=sea-1&&chance<treeChance)tree(x,z,h);
 }
 for(let i=0;i<5;i++){const tx=startX+2+Math.floor(hash2(cx*31+i,cz*17-i)*12),tz=startZ+2+Math.floor(hash2(cx*13-i,cz*29+i)*12),base=-8-Math.floor(hash2(tx,tz)*20),radius=2+Math.floor(hash2(tz,tx)*3),dir=hash2(tx+19,tz-11)>.5?1:-1;for(let x=tx-radius;x<=tx+radius;x++)for(let z=tz-radius;z<=tz+radius;z++)for(let y=base-radius;y<=base+radius;y++)if((x-tx)**2+(z-tz)**2+(y-base)**2<radius*radius*1.8)world.delete(key(x,y,z));for(let step=0;step<13;step++)for(let oy=-1;oy<=1;oy++)for(let side=-1;side<=1;side++){const xx=tx+step*dir,zz=tz+side,yy=base+oy;if(oy*oy+side*side<=2)world.delete(key(xx,yy,zz));}}
 const chunkEdits=[...pendingWorldEdits.entries()].filter(([k])=>{const [x,,z]=k.split(",").map(Number);return Math.floor(x/CHUNK_SIZE)===cx&&Math.floor(z/CHUNK_SIZE)===cz});
 for(const [k,t] of chunkEdits){if(t===null)world.delete(k);else world.set(k,t);pendingWorldEdits.delete(k)}
 generatingWorld=false;surfaceCache.clear();
 return true;
}
function queueChunk(cx,cz){const id=chunkKey(cx,cz);if(loadedChunks.has(id)||pendingChunkSet.has(id))return;pendingChunkSet.add(id);pendingChunks.push({cx,cz})}
function ensureChunks(x,z,radius=gameSettings.renderDistance){
 const cx=Math.floor(x/CHUNK_SIZE),cz=Math.floor(z/CHUNK_SIZE),queue=[];
 for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){const id=chunkKey(cx+dx,cz+dz);if(!loadedChunks.has(id)&&!pendingChunkSet.has(id))queue.push({cx:cx+dx,cz:cz+dz,d:dx*dx+dz*dz})}
 queue.sort((a,b)=>a.d-b.d);for(const q of queue){pendingChunkSet.add(chunkKey(q.cx,q.cz));pendingChunks.push(q)}return queue.length>0;
}
let chunksSinceMesh=0;function processChunkQueue(){if(!pendingChunks.length)return false;const q=pendingChunks.shift(),id=chunkKey(q.cx,q.cz);pendingChunkSet.delete(id);const changed=generateChunk(q.cx,q.cz);if(changed)chunksSinceMesh++;if(changed&&(chunksSinceMesh>=3||pendingChunks.length===0)){buildMeshes();chunksSinceMesh=0}return changed}
function generate(){
 world.clear();loadedChunks.clear();editedBlocks.clear();fallingSand.clear();surfaceCache.clear();pendingChunks.length=0;pendingChunkSet.clear();pendingWorldEdits.clear();legacyWorld=false;worldSeed=Math.floor(Math.random()*2147483646)+1;generateChunk(0,0);
}
const player={x:0,y:8,z:0,yaw:0,pitch:0,vy:0,health:20,grounded:false};
let mode="survival",selected="grass",started=false,moveX=0,moveY=0,keys={},look=null,lastSave=0,worldClock=0,sandTimer=0,fallStartY=null;
const mobs=[],drops=[];
let inventory={},hotbarSlots=["grass","dirt","stone","wood","sand"],draggedType=null;
const itemNames={grass:"Трава",dirt:"Земля",stone:"Камень",wood:"Дерево",sand:"Песок",leaf:"Листва",coal:"Уголь",iron:"Железо",water:"Вода",wool:"Шерсть",mutton:"Сырая баранина",rotten_flesh:"Гнилая плоть"};
const itemColors={grass:0x68ad49,dirt:0x8b5a37,stone:0x888d90,wood:0x95602f,sand:0xd9c27a,leaf:0x3c8739,coal:0x333638,iron:0xb9a38b,water:0x4cadd5,wool:0xf0eee5,mutton:0xc87867,rotten_flesh:0x78523e};
const blockItems=["grass","dirt","stone","wood","sand","coal","iron","water"];let inventoryOrder=[];
function addItem(type,count=1){inventory[type]=(inventory[type]||0)+count;renderInventory()}
function renderInventory(){const grid=$("#inventoryGrid");if(!grid)return;grid.innerHTML="";const available=Object.keys(inventory).filter(k=>(inventory[k]||0)>0);inventoryOrder=inventoryOrder.filter(k=>available.includes(k));for(const k of available)if(!inventoryOrder.includes(k))inventoryOrder.push(k);for(let i=0;i<24;i++){const type=inventoryOrder[i],count=type?inventory[type]:0,slot=document.createElement("button");slot.className="invSlot";slot.dataset.invIndex=String(i);if(type){slot.dataset.item=type;slot.innerHTML="<i style=\"background:#"+(itemColors[type]||0xffffff).toString(16).padStart(6,"0")+"\"></i><span>"+(itemNames[type]||type)+"</span><b>"+count+"</b>";slot.onpointerdown=()=>{draggedType=type;slot.classList.add("dragging")};slot.onclick=()=>{if(blockItems.includes(type)){selected=type;renderHotbar();toast("Выбрано: "+itemNames[type])}}}else slot.classList.add("empty");grid.appendChild(slot)}$("#inventoryCount").textContent=available.length+" / 24"}
function renderHotbar(){const buttons=$("#hotbar").querySelectorAll("button[data-slot]");buttons.forEach((b,i)=>{const type=hotbarSlots[i]||"grass";b.dataset.block=type;b.innerHTML=`<i class="swatch ${type}" style="background:#${(itemColors[type]||0xffffff).toString(16).padStart(6,"0")}"></i><span>${itemNames[type]||type}</span>`;b.classList.toggle("selected",type===selected);b.onclick=()=>{selected=type;renderHotbar()}})}
document.addEventListener("pointerup",e=>{if(draggedType){const under=document.elementFromPoint(e.clientX,e.clientY),invTarget=under&&under.closest&&under.closest("#inventoryGrid .invSlot"),barTarget=under&&under.closest&&under.closest("#hotbar button[data-slot]");if(invTarget){const to=Number(invTarget.dataset.invIndex),from=inventoryOrder.indexOf(draggedType),other=inventoryOrder[to];if(from>=0&&to>=0&&to<24){inventoryOrder[from]=other||null;inventoryOrder[to]=draggedType;inventoryOrder=inventoryOrder.filter(Boolean);renderInventory();save(true);toast("Предмет перемещён")}}else if(barTarget){const index=Number(barTarget.dataset.slot);if(Number.isInteger(index)&&index>=0&&index<5){hotbarSlots[index]=draggedType;selected=draggedType;renderHotbar();save(true);toast("Предмет помещён в быстрый слот")}}draggedType=null;document.querySelectorAll(".invSlot.dragging").forEach(el=>el.classList.remove("dragging"))}});
function toggleInventory(force){const panel=$("#inventoryPanel");if(!panel)return;const open=typeof force==="boolean"?force:panel.classList.contains("hidden");panel.classList.toggle("hidden",!open);if(open)renderInventory()}
function dropItem(type,count,x,y,z){for(let i=0;i<Math.min(count,8);i++){const g=new THREE.Group(),mat=new THREE.MeshLambertMaterial({color:itemColors[type]||0xffffff});const mesh=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,.22),mat);mesh.rotation.set(Math.random()*.5,Math.random()*Math.PI,Math.random()*.5);mesh.castShadow=true;g.add(mesh);g.position.set(x+(Math.random()-.5)*.55,y+.35+i*.035,z+(Math.random()-.5)*.55);scene.add(g);drops.push({type,group:g,phase:Math.random()*6,vy:1.5+Math.random()})}}
function updateDrops(dt){for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.phase+=dt*3;d.group.rotation.y+=dt*1.2;d.group.position.y+=Math.sin(d.phase)*dt*.12;const dx=player.x-d.group.position.x,dy=player.y-.8-d.group.position.y,dz=player.z-d.group.position.z;if(Math.hypot(dx,dz)<1.25&&Math.abs(dy)<2){addItem(d.type,1);scene.remove(d.group);drops.splice(i,1);sound("pickup");toast("+1 "+(itemNames[d.type]||d.type))}}}
function toast(t){const e=$("#toast");e.textContent=t;e.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove("show"),1500)}
let audioCtx=null,lastStepSound=0;
function sound(kind,material=""){
 try{
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==="suspended")audioCtx.resume();
  const now=audioCtx.currentTime;
  const noise=(duration,filterType,frequency,volume)=>{
   const length=Math.max(1,Math.floor(audioCtx.sampleRate*duration));
   const buffer=audioCtx.createBuffer(1,length,audioCtx.sampleRate),data=buffer.getChannelData(0);
   for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
   const source=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),gain=audioCtx.createGain();
   source.buffer=buffer;filter.type=filterType;filter.frequency.setValueAtTime(frequency,now);
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   source.connect(filter);filter.connect(gain);gain.connect(audioCtx.destination);source.start(now);source.stop(now+duration);
  };
  const tone=(frequency,duration,wave="sine",volume=.035,endFrequency=frequency*.72)=>{
   const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();
   osc.type=wave;osc.frequency.setValueAtTime(frequency,now);osc.frequency.exponentialRampToValueAtTime(Math.max(35,endFrequency),now+duration);
   gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.006);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
   osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+duration+.01);
  };
  const profiles={
   grass:{filter:"bandpass",freq:1050,duration:.13,volume:.035,tone:0},
   dirt:{filter:"lowpass",freq:520,duration:.12,volume:.055,tone:105},
   sand:{filter:"highpass",freq:1700,duration:.16,volume:.035,tone:0},
   stone:{filter:"bandpass",freq:1450,duration:.10,volume:.035,tone:520},
   wood:{filter:"bandpass",freq:650,duration:.11,volume:.04,tone:185},
   leaf:{filter:"highpass",freq:2200,duration:.14,volume:.025,tone:0}
  };
  if(kind==="break"||kind==="place"||kind==="step"){
   const p=profiles[material]||profiles.dirt;
   const scale=kind==="step"?.58:kind==="place"?.72:1;
   noise(p.duration,p.filter,p.freq,p.volume*scale);
   if(p.tone)tone(p.tone,kind==="step"?.065:.09,"sine",.025*scale,p.tone*.62);
   if(kind==="place")tone(p.tone||240,.085,"sine",.018, (p.tone||240)*1.25);
  }else if(kind==="hit"){
   tone(118,.12,"sine",.055,62);noise(.065,"lowpass",330,.035);
  }else if(kind==="fuse"){
   noise(.30,"bandpass",1850,.085);tone(1080,.15,"sawtooth",.04,410);noise(.12,"highpass",2900,.035);
  }else if(kind==="boom"){
   noise(.72,"lowpass",145,.24);tone(72,.52,"sine",.12,28);noise(.32,"highpass",1250,.09);tone(155,.25,"triangle",.07,42);tone(44,.6,"sawtooth",.035,24);
  }else if(kind==="jump"){
   tone(260,.12,"sine",.035,430);
  }else if(kind==="pickup"){
   tone(680,.07,"sine",.025,920);tone(920,.09,"sine",.018,1120);
  }else if(kind==="sheep"){
   tone(430,.16,"sine",.025,360);
  }
 }catch{}
}
function updateStats(){
 $("#stats").textContent=mode==="creative"?"∞":`♥ ${player.health}`;
 const bar=$("#healthbar");
 if(bar){bar.innerHTML=Array.from({length:10},(_,i)=>{const value=player.health-i*2;return `<span class="${value>=2?"full":value===1?"half":"empty"}">♥</span>`}).join("");bar.classList.toggle("creative",mode==="creative")}
 $("#modeLabel").textContent=mode==="creative"?"ТВОРЧЕСКИЙ РЕЖИМ":"ВЫЖИВАНИЕ";
}
let activeWorldKey="blockworld7-save";
const WORLD_INDEX_KEY="blockworld-world-index";
function readWorldIndex(){try{return JSON.parse(localStorage.getItem(WORLD_INDEX_KEY)||"[]")}catch{return []}}
function writeWorldIndex(list){try{localStorage.setItem(WORLD_INDEX_KEY,JSON.stringify(list))}catch{}}
function migrateOldWorld(){const list=readWorldIndex();if(!list.length){const old=localStorage.getItem("blockworld7-save");if(old){const key="blockworld7-save";list.push({key,name:"Старый мир",updated:Date.now()});writeWorldIndex(list);activeWorldKey=key}}}
function save(quiet=false){try{const data={mode,player,inventory,seed:worldSeed,clock:worldClock,chunks:[...loadedChunks,...pendingChunkSet],hotbarSlots,inventoryOrder};if(legacyWorld)data.blocks=[...world.entries()];else data.edits=[...editedBlocks.entries()];localStorage.setItem(activeWorldKey,JSON.stringify(data));const list=readWorldIndex(),item=list.find(w=>w.key===activeWorldKey);if(item)item.updated=Date.now();else list.push({key:activeWorldKey,name:"Мой мир",updated:Date.now()});writeWorldIndex(list);if(!quiet)toast("Мир сохранён")}catch{if(!quiet)toast("Не удалось сохранить: не хватает места")}}
function load(){try{const d=JSON.parse(localStorage.getItem(activeWorldKey)||localStorage.getItem("blockworld7-save"));if(!d)return false;world.clear();loadedChunks.clear();editedBlocks.clear();fallingSand.clear();surfaceCache.clear();pendingChunks.length=0;pendingChunkSet.clear();pendingWorldEdits.clear();worldSeed=d.seed||worldSeed||1;worldClock=Number.isFinite(d.clock)?d.clock:45;if(Array.isArray(d.edits)){legacyWorld=false;for(const [k,t] of d.edits){pendingWorldEdits.set(k,t);editedBlocks.set(k,t)}const saved=d.chunks||[],px=Math.floor((d.player?.x||0)/CHUNK_SIZE),pz=Math.floor((d.player?.z||0)/CHUNK_SIZE);for(const id of saved){const [cx,cz]=id.split(",").map(Number);if(cx===px&&cz===pz)generateChunk(cx,cz);else queueChunk(cx,cz)}if(!loadedChunks.has(chunkKey(px,pz)))generateChunk(px,pz)}else{legacyWorld=true;for(const [k,t] of d.blocks||[]){world.set(k,t);if(t==="sand")fallingSand.add(k);if(t!=="leaf"){const [x,,z]=k.split(",").map(Number);loadedChunks.add(chunkKey(Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE)))}}for(const id of d.chunks||[])loadedChunks.add(id)}Object.assign(player,d.player||{});inventory=d.inventory||{};hotbarSlots=Array.isArray(d.hotbarSlots)&&d.hotbarSlots.length===5?d.hotbarSlots:hotbarSlots;inventoryOrder=Array.isArray(d.inventoryOrder)?d.inventoryOrder:[];mode=d.mode||"survival";renderInventory();renderHotbar();return true}catch{return false}}
function makeMob(type,x,z){
  const g=new THREE.Group(),green=type==="zombie",creeper=type==="creeper",skin=new THREE.MeshLambertMaterial({color:green||creeper?0x4c9a45:0xd9c4a0}),dark=new THREE.MeshLambertMaterial({color:green?0x344c9b:creeper?0x397d38:0x77736a}),face=new THREE.MeshLambertMaterial({color:green||creeper?0x4b9852:0xe5dcca});
  const legs=[];
  const part=(w,h,d,mat,y)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.y=y;m.castShadow=true;g.add(m);return m};
  if(creeper){
   part(.48,.82,.38,dark,.68);part(.48,.48,.42,face,1.32);
   const eyeMat=new THREE.MeshBasicMaterial({color:0x101810});for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.BoxGeometry(.10,.09,.025),eyeMat);eye.position.set(side*.12,1.38,.22);g.add(eye)}
   const mouth=new THREE.Mesh(new THREE.BoxGeometry(.20,.13,.025),eyeMat);mouth.position.set(0,1.23,.225);g.add(mouth);
   for(const lx of [-1,1])for(const lz of [-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.19,.42,.19),dark);leg.position.set(lx*.16,.21,lz*.13);leg.castShadow=true;g.add(leg);legs.push(leg)}
  }else if(green){
   part(.68,.72,.36,dark,.78);part(.48,.48,.42,face,1.38);
   for(const side of [-1,1]){const leg=part(.22,.62,.23,dark,.22);leg.position.x=side*.19;legs.push(leg);const arm=part(.18,.62,.18,skin,.84);arm.position.x=side*.48;arm.rotation.z=side*-.22}
   const eyeMat=new THREE.MeshBasicMaterial({color:0x171717});for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.BoxGeometry(.07,.07,.025),eyeMat);eye.position.set(side*.12,1.42,.22);g.add(eye)}
  }else{
   const wool=new THREE.MeshLambertMaterial({color:0xe9e6dc}),hoofMat=new THREE.MeshLambertMaterial({color:0x514b45});
   const body=new THREE.Mesh(new THREE.BoxGeometry(.92,.62,.62),wool);body.position.set(0,.88,0);body.castShadow=true;g.add(body);
   const head=new THREE.Mesh(new THREE.BoxGeometry(.34,.38,.34),skin);head.position.set(0,1.03,.43);head.castShadow=true;g.add(head);
   const muzzle=new THREE.Mesh(new THREE.BoxGeometry(.22,.14,.16),skin);muzzle.position.set(0,.91,.64);g.add(muzzle);
   const eyeMat=new THREE.MeshBasicMaterial({color:0x24201d});for(const side of [-1,1]){const eye=new THREE.Mesh(new THREE.BoxGeometry(.04,.05,.025),eyeMat);eye.position.set(side*.105,1.1,.605);g.add(eye)}
   for(const lx of [-1,1])for(const lz of [-1,1]){const pivot=new THREE.Group();pivot.position.set(lx*.29,.61,lz*.2);const leg=new THREE.Mesh(new THREE.BoxGeometry(.13,.46,.13),skin);leg.position.y=-.23;leg.castShadow=true;pivot.add(leg);const hoof=new THREE.Mesh(new THREE.BoxGeometry(.14,.08,.14),hoofMat);hoof.position.y=-.46;pivot.add(hoof);g.add(pivot);legs.push(pivot)}
   const tail=new THREE.Mesh(new THREE.BoxGeometry(.11,.18,.11),wool);tail.position.set(0,.88,-.36);tail.rotation.x=-.3;g.add(tail);
  }
  g.position.set(x,surfaceAt(x,z)+(green||creeper?.5:0),z);scene.add(g);mobs.push({type,group:g,legs,hp:green?3:creeper?1:2,phase:Math.random()*6,hit:0,fuse:0,nextFuseSound:0});
}
function spawnMobs(){for(const m of mobs)scene.remove(m.group);mobs.length=0;for(let i=0;i<4;i++){const a=Math.random()*Math.PI*2,r=8+Math.random()*13;makeMob("zombie",Math.cos(a)*r,Math.sin(a)*r);const b=a+1.3;makeMob("sheep",Math.cos(b)*r,Math.sin(b)*r);if(i<2){const c=b+1.2;makeMob("creeper",Math.cos(c)*r,Math.sin(c)*r)}}}
function start(fresh){if(!fresh){for(const d of drops)scene.remove(d.group);drops.length=0}if(fresh){worldClock=45;activeWorldKey="blockworld-world-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);generate();inventory={grass:32,dirt:16,stone:16,wood:12,sand:8};renderInventory();for(const d of drops)scene.remove(d.group);drops.length=0;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;player.yaw=0;player.pitch=0;player.vy=0;player.health=20;mode=$("#mode").value;spawnMobs()}else if(!load()){generate();player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;mode=$("#mode").value;spawnMobs()}else spawnMobs();const floorAtSpawn=surfaceAt(player.x,player.z);if(floorAtSpawn< -3){const cx=Math.floor(player.x/CHUNK_SIZE),cz=Math.floor(player.z/CHUNK_SIZE);if(!loadedChunks.has(chunkKey(cx,cz)))generateChunk(cx,cz);player.y=surfaceAt(player.x,player.z)+2.3}if(player.y<surfaceAt(player.x,player.z)+1.9)player.y=surfaceAt(player.x,player.z)+2.3;ensureChunks(player.x,player.z);buildMeshes();renderHotbar();updateStats();camera.position.set(player.x,player.y,player.z);save(true);$("#menu").classList.add("hidden");$("#hud").classList.remove("hidden");$("#flyControls").classList.toggle("hidden",mode!=="creative");$("#jumpBtn").classList.toggle("hidden",mode==="creative");started=true;toast(mode==="creative"?"Свободное строительство":"Береги здоровье!")}
function renderWorldList(){const root=$("#worldList");if(!root)return;const list=readWorldIndex().sort((a,b)=>(b.updated||0)-(a.updated||0));root.innerHTML="";if(!list.length){root.innerHTML='<p class="worldEmpty">Сохранённых миров пока нет</p>';return}for(const w of list){const row=document.createElement("div");row.className="worldRow";const info=document.createElement("div");info.className="worldInfo";const name=document.createElement("strong");name.textContent=w.name||"Мой мир";const date=document.createElement("small");date.textContent="Сохранённый мир";info.append(name,date);const play=document.createElement("button");play.className="worldPlay";play.textContent="Играть";play.onclick=()=>{activeWorldKey=w.key;start(false)};const del=document.createElement("button");del.className="worldDelete";del.textContent="×";del.title="Удалить мир";del.onclick=()=>{if(confirm("Удалить мир «"+(w.name||"Мой мир")+"»?")){localStorage.removeItem(w.key);writeWorldIndex(readWorldIndex().filter(x=>x.key!==w.key));renderWorldList()}};row.append(info,play,del);root.append(row)}}
migrateOldWorld();renderWorldList();
$("#newWorld").onclick=()=>start(true);$("#continueWorld").onclick=()=>{const w=readWorldIndex().sort((a,b)=>(b.updated||0)-(a.updated||0))[0];if(w){activeWorldKey=w.key;start(false)}else start(true)};$("#saveBtn").onclick=()=>save();$("#inventoryBtn").onclick=()=>toggleInventory();$("#closeInventory").onclick=()=>toggleInventory(false);$("#menuBtn").onclick=()=>{save();toggleInventory(false);$("#hud").classList.add("hidden");$("#menu").classList.remove("hidden");started=false;renderWorldList()};
$("#hotbar").querySelectorAll("button[data-slot]").forEach((b,i)=>b.dataset.slot=String(i));renderHotbar();
function applySettings(){gameSettings.renderDistance=Number($("#renderDistance").value);gameSettings.fps=Number($("#fpsLimit").value);gameSettings.sensitivity=Number($("#lookSensitivity").value)/1000;gameSettings.shadows=$("#shadowToggle").checked;renderer.shadowMap.enabled=gameSettings.shadows;sun.castShadow=gameSettings.shadows;scene.fog.near=Math.max(18,gameSettings.renderDistance*12);scene.fog.far=gameSettings.renderDistance*22;$("#renderValue").textContent=gameSettings.renderDistance+" чанка";$("#fpsValue").textContent=gameSettings.fps+" FPS";$("#sensitivityValue").textContent=Number($("#lookSensitivity").value).toFixed(1);localStorage.setItem("blockworld-settings",JSON.stringify(gameSettings));if(started)ensureChunks(player.x,player.z,gameSettings.renderDistance)}
function openSettings(){$("#settingsPanel").classList.remove("hidden");$("#renderDistance").value=gameSettings.renderDistance;$("#fpsLimit").value=gameSettings.fps;$("#lookSensitivity").value=Math.round(gameSettings.sensitivity*1000);$("#shadowToggle").checked=gameSettings.shadows;applySettings()}
$("#settingsBtn").onclick=openSettings;$("#menuSettings").onclick=openSettings;$("#closeSettings").onclick=()=>$("#settingsPanel").classList.add("hidden");$("#menuExit").onclick=()=>{if(started)save(true);started=false;document.exitPointerLock?.();$("#settingsPanel").classList.add("hidden");$("#hud").classList.add("hidden");$("#menu").classList.remove("hidden");renderWorldList()};for(const id of ["renderDistance","fpsLimit","lookSensitivity","shadowToggle"])$("#"+id).addEventListener("input",applySettings);$("#resetSettings").onclick=()=>{const mobile=matchMedia("(pointer:coarse)").matches;gameSettings={renderDistance:mobile?1:2,fps:60,sensitivity:.006,shadows:!mobile};openSettings();toast("Настройки сброшены")};
const ray=new THREE.Raycaster();
function aim(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const objects=Object.values(blockMeshes).filter(Boolean);const hits=ray.intersectObjects(objects,false);return hits.find(h=>h.distance<6)||null}
function breakBlock(){if(!started)return;const h=aim();if(!h||h.instanceId==null)return;const k=h.object.userData.keys[h.instanceId];if(!k)return;const type=world.get(k);world.delete(k);fallingSand.delete(k);surfaceCache.clear();if(!legacyWorld)editedBlocks.set(k,null);if(type)addItem(type,1);sound("break",type);buildMeshes()}
function placeBlock(){if(!started)return;if(!blockItems.includes(selected)){toast("Этот предмет нельзя поставить");return}const h=aim();if(!h)return;const p=h.point.clone().add(h.face.normal.clone().multiplyScalar(.51));const x=Math.round(p.x),y=Math.round(p.y),z=Math.round(p.z);if(blockIntersectsPlayer(x,y,z))return;if(mode!=="creative"&&(inventory[selected]||0)<=0){toast("Нет блока в инвентаре");return}if(put(x,y,z,selected)){if(mode!=="creative"){inventory[selected]--;if(inventory[selected]<=0)delete inventory[selected];renderInventory()}sound("place",selected);buildMeshes()}}
function attack(){if(!started)return;ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(mobs.map(m=>m.group),true)[0];if(!hit||hit.distance>4.5){toast("Никого рядом");return}let mob=null;for(let o=hit.object;o;o=o.parent){mob=mobs.find(m=>m.group===o);if(mob)break}if(!mob)return;sound("hit");mob.hp--;mob.hit=.18;if(mob.hp<=0){const x=mob.group.position.x,y=mob.group.position.y,z=mob.group.position.z;scene.remove(mob.group);mobs.splice(mobs.indexOf(mob),1);if(mob.type==="sheep"){dropItem("wool",1+Math.floor(Math.random()*2),x,y,z);dropItem("mutton",1+Math.floor(Math.random()*2),x,y,z)}else dropItem("rotten_flesh",1+Math.floor(Math.random()*2),x,y,z);toast(mob.type==="zombie"?"Зомби повержен — выпала гнилая плоть":"Овца погибла — выпали шерсть и баранина")}else toast("Попадание!")}
$("#breakBtn").onpointerdown=e=>{e.preventDefault();breakBlock()};$("#placeBtn").onpointerdown=e=>{e.preventDefault();placeBlock()};$("#attackBtn").onpointerdown=e=>{e.preventDefault();attack()};
$("#jumpBtn").onpointerdown=e=>{e.preventDefault();if(mode==="creative")player.y+=.8;else if(player.grounded){player.vy=6.2;player.grounded=false;sound("jump")}};
const joy=$("#joystick"),stick=$("#stick");let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=33;const x=len>max?dx/len*max:dx,y=len>max?dy/len*max:dy;moveX=x/max;moveY=y/max;stick.style.transform=`translate(${x}px,${y}px)`}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform="translate(0,0)"}joy.onpointerup=resetJoy;joy.onpointercancel=resetJoy;
 renderer.domElement.onpointerdown=e=>{if(started&&e.pointerType==="touch")look={id:e.pointerId,x:e.clientX,y:e.clientY};else if(started&&e.pointerType==="mouse"&&innerWidth>800&&!document.pointerLockElement)renderer.domElement.requestPointerLock?.()};
 document.addEventListener("mousemove",e=>{if(started&&document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*gameSettings.sensitivity*.37;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*gameSettings.sensitivity*.37,-1.35,1.35)}});
renderer.domElement.onpointermove=e=>{if(!look||look.id!==e.pointerId)return;player.yaw-=(e.clientX-look.x)*gameSettings.sensitivity;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-look.y)*gameSettings.sensitivity,-1.35,1.35);look.x=e.clientX;look.y=e.clientY};
function endLook(e){if(look&&look.id===e.pointerId)look=null}renderer.domElement.onpointerup=endLook;renderer.domElement.onpointercancel=endLook;
addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space"){if(mode==="creative")player.y+=.65;else if(player.grounded){player.vy=6.2;player.grounded=false;sound("jump")}}if(e.code==="KeyQ")breakBlock();if(e.code==="KeyE")placeBlock();if(e.code==="KeyF")attack();if(e.code==="KeyI"||e.code==="Tab"){e.preventDefault();toggleInventory()}});addEventListener("keyup",e=>keys[e.code]=false);
function hold(id,prop){const b=$(id);let on=false;b.onpointerdown=e=>{e.preventDefault();on=true;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>on=false;return()=>on}
const flyUp=hold("#flyUpBtn","up"),flyDown=hold("#flyDownBtn","down");
function explodeCreeper(mob){
 const x=mob.group.position.x,y=mob.group.position.y,z=mob.group.position.z,radius=3.15;
 scene.remove(mob.group);const index=mobs.indexOf(mob);if(index>=0)mobs.splice(index,1);
 let changed=false;
 for(const [k,type] of [...world.entries()]){const [bx,by,bz]=k.split(",").map(Number);const d=Math.hypot(bx-x,(by-y)*.9,bz-z);if(d<radius&&Math.random()>.12){world.delete(k);if(!legacyWorld)editedBlocks.set(k,null);changed=true}}
 const distance=Math.hypot(player.x-x,player.y-y,player.z-z);
 if(distance<radius+1&&mode==="survival"){const damage=Math.max(0,Math.ceil((radius+1-distance)*4));player.health=Math.max(0,player.health-damage);updateStats();toast("БАБАХ! Крипер взорвался — урон "+damage);if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}}
 else toast("БАБАХ! Крипер взорвался!");
 sound("boom");if(changed)buildMeshes();
}
function updateMobs(dt,t){for(const m of [...mobs]){
 m.phase+=dt*5;m.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(m.phase+(i%2?Math.PI:0))*.48});
 if(m.hit>0){m.hit-=dt;m.group.scale.setScalar(1.12)}else m.group.scale.setScalar(1);
 const dx=player.x-m.group.position.x,dz=player.z-m.group.position.z,d=Math.hypot(dx,dz);
 if(m.type==="creeper"&&mode==="survival"){
  if(d<9&&d>1.65){m.group.position.x+=dx/d*dt*1.05;m.group.position.z+=dz/d*dt*1.05;m.group.rotation.y=Math.atan2(dx,dz)}
  if(d<2.8){m.fuse+=dt;if(t/1000>=m.nextFuseSound){sound("fuse");m.nextFuseSound=t/1000+Math.max(.13,.48-m.fuse*.16)}m.group.scale.setScalar(1+Math.sin(m.fuse*18)*Math.min(.24,m.fuse*.12));if(m.fuse>1.65){explodeCreeper(m);continue}}
  else m.fuse=Math.max(0,m.fuse-dt*1.8);
 }else if(m.type==="zombie"&&mode==="survival"&&d<13&&d>1.1){
  m.group.position.x+=dx/d*dt*1.25;m.group.position.z+=dz/d*dt*1.25;m.group.rotation.y=Math.atan2(dx,dz);
  if(d<1.35&&t%1.5<dt){player.health=Math.max(0,player.health-1);sound("hit");updateStats();toast("Зомби атакует!");if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}}
 }else if(m.type==="sheep"&&Math.random()<.006){m.group.rotation.y+=(Math.random()-.5)*1.5}
 m.group.position.y=surfaceAt(m.group.position.x,m.group.position.z)+(m.type==="sheep"?0:.5);
}}
function tick(t){requestAnimationFrame(tick);const dt=Math.min(.04,(t-(tick.last||t))/1000);tick.last=t;worldClock+=dt;if(pendingChunks.length&&t-(tick.lastChunk||0)>85){processChunkQueue();tick.lastChunk=t}if(started){const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));let dx=fwd.x*(-moveY)+(keys.KeyW?fwd.x:0)-(keys.KeyS?fwd.x:0)+right.x*moveX+(keys.KeyD?right.x:0)-(keys.KeyA?right.x:0),dz=fwd.z*(-moveY)+(keys.KeyW?fwd.z:0)-(keys.KeyS?fwd.z:0)+right.z*moveX+(keys.KeyD?right.z:0)-(keys.KeyA?right.z:0);const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}if(len>.08&&player.grounded&&t-lastStepSound>390){sound("step",world.get(key(Math.round(player.x),Math.round(player.z)))||"grass");lastStepSound=t}const speed=mode==="creative"?8:(keys.ShiftLeft||keys.ShiftRight?7.2:4.7);const nextX=player.x+dx*speed*dt,nextZ=player.z+dz*speed*dt;ensureChunks(nextX,nextZ);const feetNow=player.y-1.8;if(playerCanOccupy(nextX,player.z,feetNow))player.x=nextX;if(playerCanOccupy(player.x,nextZ,feetNow))player.z=nextZ;const floor=surfaceAt(player.x,player.z,feetNow-.5)+2.3;if(mode==="creative"){player.y+=(flyUp()?1:0)*speed*dt-(flyDown()?1:0)*speed*dt+(keys.Space?1:0)*speed*dt-(keys.ShiftLeft?1:0)*speed*dt;player.y=Math.max(floor,Math.min(45,player.y))}else{player.vy-=17*dt;if(player.grounded&&player.vy===0)fallStartY=player.y;player.y+=player.vy*dt;if(player.y<=floor){const impact=fallStartY===null?0:fallStartY-floor;player.y=floor;if(impact>4.2&&mode==="survival"){const damage=Math.min(18,Math.floor((impact-3)*1.7));player.health=Math.max(0,player.health-damage);updateStats();toast(damage>=10?"Жёсткое падение!":`Урон от падения: ${damage}`);if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}}player.vy=0;player.grounded=true;fallStartY=player.y}else{if(player.grounded)fallStartY=player.y;player.grounded=false}}camera.position.set(player.x,player.y,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;updateMobs(dt,t);updateDrops(dt);sandTimer+=dt;if(sandTimer>.12){sandTimer=0;let changed=false;const falling=[...fallingSand].sort((a,b)=>Number(a.split(",")[1])-Number(b.split(",")[1]));for(const k of falling){if(!world.has(k)){fallingSand.delete(k);continue}const [sx,sy,sz]=k.split(",").map(Number),below=key(sx,sy-1,sz);if(!world.has(below)&&sy>-36){world.delete(k);world.set(below,"sand");fallingSand.delete(k);fallingSand.add(below);surfaceCache.clear();if(!legacyWorld){editedBlocks.set(k,null);editedBlocks.set(below,"sand")}changed=true}else fallingSand.delete(k)}if(changed)buildMeshes()}const dayPhase=(worldClock%180)/180;const daylight=(Math.sin(dayPhase*Math.PI*2-Math.PI/2)+1)/2;const skyDay=new THREE.Color(0x9bd5f1),skyNight=new THREE.Color(0x101a35);scene.background.copy(skyNight).lerp(skyDay,THREE.MathUtils.smoothstep(daylight,.08,.42));scene.fog.color.copy(scene.background);sun.intensity=.12+daylight*2.15;sun.color.setHSL(.11+daylight*.02,.55,.72);sun.position.set(player.x-30,10+daylight*55,player.z+25);sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();if(t-lastSave>45000){save(true);lastSave=t}}const interval=1000/gameSettings.fps;if(!tick.lastRender||t-tick.lastRender>=interval){renderer.render(scene,camera);tick.lastRender=t}}
requestAnimationFrame(tick);addEventListener("pagehide",()=>save(true));
function resizeGame(){const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))}
addEventListener("resize",()=>requestAnimationFrame(resizeGame));
addEventListener("orientationchange",()=>setTimeout(resizeGame,120));
if(window.visualViewport)window.visualViewport.addEventListener("resize",()=>requestAnimationFrame(resizeGame));
