import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const $=s=>document.querySelector(s), host=$("#game");
const scene=new THREE.Scene();scene.background=new THREE.Color(0xa9c9d8);scene.fog=new THREE.FogExp2(0xa9c9d8,.012);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.1,260);scene.add(camera);const heldItem=new THREE.Group();camera.add(heldItem);heldItem.position.set(.48,-.62,-.90);heldItem.rotation.set(.12,0,.38);let heldItemType="__init__",handSwing=0,mineSwingAt=0;function swingHand(){handSwing=1}function updateHeldItem(){
 const t=selected||null;if(t===heldItemType)return;heldItemType=t;heldItem.clear();
 if(!t){
  heldItem.position.set(.43,-.48,-.82);heldItem.rotation.set(.22,0,-.28);heldItem.scale.setScalar(.72);
  const skin=new THREE.MeshLambertMaterial({color:0xc98b61}),sleeve=new THREE.MeshLambertMaterial({color:0x397da0});
  const arm=new THREE.Mesh(new THREE.BoxGeometry(.20,.48,.22),sleeve);arm.position.set(0,-.22,0);arm.rotation.z=-.18;heldItem.add(arm);
  const cuff=new THREE.Mesh(new THREE.BoxGeometry(.205,.09,.225),new THREE.MeshLambertMaterial({color:0x263e55}));cuff.position.set(.018,-.03,0);cuff.rotation.z=-.18;heldItem.add(cuff);
  const hand=new THREE.Mesh(new THREE.BoxGeometry(.19,.18,.20),skin);hand.position.set(.015,.095,-.015);heldItem.add(hand);
  const thumb=new THREE.Mesh(new THREE.BoxGeometry(.075,.12,.105),skin);thumb.position.set(.105,.10,-.075);thumb.rotation.z=-.35;heldItem.add(thumb);
  return;
 }
 heldItem.position.set(.43,-.48,-.82);heldItem.rotation.set(.22,0,-.28);heldItem.scale.setScalar(.52);
 const model=createItemModel(t,1);model.scale.setScalar(.52);model.position.set(0,.02,0);heldItem.add(model);
}
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance",alpha:false,stencil:false});
const isTouchDevice=matchMedia("(pointer:coarse)").matches;
let gameSettings={renderDistance:isTouchDevice?6:9,fps:isTouchDevice?40:60,sensitivity:.006,shadows:!isTouchDevice};try{Object.assign(gameSettings,JSON.parse(localStorage.getItem("blockworld-settings")||"{}"))}catch{}
if(isTouchDevice){gameSettings.renderDistance=Math.min(gameSettings.renderDistance,8);gameSettings.fps=Math.min(gameSettings.fps,45)}else gameSettings.renderDistance=Math.min(gameSettings.renderDistance,12);
renderer.setPixelRatio(Math.min(devicePixelRatio,isTouchDevice ? 1.5 : 2));renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.82;renderer.shadowMap.autoUpdate=true;host.appendChild(renderer.domElement);
const ambientLight=new THREE.HemisphereLight(0xdcecff,0x45392e,.62);scene.add(ambientLight);
const sun=new THREE.DirectionalLight(0xffedcf,1.65);sun.position.set(-30,55,25);sun.castShadow=true;sun.shadow.mapSize.set(isTouchDevice?1024:3072,isTouchDevice?1024:3072);sun.shadow.camera.left=-27;sun.shadow.camera.right=27;sun.shadow.camera.top=27;sun.shadow.camera.bottom=-27;sun.shadow.camera.near=1;sun.shadow.camera.far=150;sun.shadow.camera.updateProjectionMatrix();sun.shadow.bias=-.00018;sun.shadow.normalBias=.035;sun.shadow.radius=3;scene.add(sun);const moonLight=new THREE.DirectionalLight(0x8fa8e8,.18);scene.add(moonLight);const sunVisual=new THREE.Mesh(new THREE.SphereGeometry(3,12,8),new THREE.MeshBasicMaterial({color:0xffe7a1}));const moonVisual=new THREE.Mesh(new THREE.SphereGeometry(2.1,12,8),new THREE.MeshBasicMaterial({color:0xd9e4ff}));scene.add(sunVisual,moonVisual);
const localGlow=new THREE.PointLight(0xff8a35,0,10,2);scene.add(localGlow);let lastGlowScan=0;
const cloudLayer=new THREE.Group();scene.add(cloudLayer);
const cloudMat=new THREE.MeshLambertMaterial({color:0xffffff});
const cloudGeometry=new THREE.BoxGeometry(1,1,1),cloudDummy=new THREE.Object3D(),cloudClusterCount=42,cloudPuffsPerCluster=9;
const cloudMesh=new THREE.InstancedMesh(cloudGeometry,cloudMat,cloudClusterCount*cloudPuffsPerCluster);cloudMesh.frustumCulled=false;cloudMesh.castShadow=false;cloudMesh.receiveShadow=false;let cloudIndex=0;
for(let i=0;i<cloudClusterCount;i++){
 const a=i*2.399963,rad=18+(i%5)*10,cx=Math.cos(a)*rad,cz=Math.sin(a)*rad,cy=19+(i%4)*1.15;
 const puffCount=6+(i%4);
 for(let j=0;j<cloudPuffsPerCluster;j++){
  const active=j<puffCount,angle=j*2.17+i*.73,spread=.75+(j%4)*.42,wide=1.35+((i*7+j*3)%8)*.38,deep=1.15+((i*5+j*2)%6)*.34,tall=.48+((i*3+j*5)%5)*.16;
  cloudDummy.position.set(cx+Math.cos(angle)*spread*2.05,cy+Math.sin(j*1.7+i)*.22+(j%3)*.09,cz+Math.sin(angle)*spread*1.55);
  cloudDummy.scale.set(active?wide:0,active?tall:0,active?deep:0);
  cloudDummy.rotation.set(0,((i+j)%5-2)*.09,0);
  cloudDummy.updateMatrix();cloudMesh.setMatrixAt(cloudIndex++,cloudDummy.matrix);
 }
}
cloudMesh.instanceMatrix.needsUpdate=true;cloudLayer.add(cloudMesh);
renderer.shadowMap.enabled=gameSettings.shadows;renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;sun.castShadow=gameSettings.shadows;scene.fog.density=.035/gameSettings.renderDistance;
let worldSeed=0;
const pixelTextureCache=new Map();
function pixelTexture(type,face="side"){
 const cacheKey=type+":"+face;if(pixelTextureCache.has(cacheKey))return pixelTextureCache.get(cacheKey);
 const canvas=document.createElement("canvas");canvas.width=canvas.height=64;
 const ctx=canvas.getContext("2d",{alpha:false});ctx.scale(2,2);
 const pixel=(x,y,c,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const rect=(x,y,w,h,c)=>pixel(x,y,c,w,h);
 const hash=(x,y,s=0)=>{let n=Math.imul(x+31,374761393)^Math.imul(y+17,668265263)^Math.imul(s+7,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295};
 const fill=(c)=>{ctx.fillStyle=c;ctx.fillRect(0,0,32,32)};
 const speckle=(colors,count,size=1,region=[0,0,32,32],seed=0)=>{const [rx,ry,rw,rh]=region;for(let i=0;i<count;i++){const x=rx+Math.floor(hash(i,seed,seed+3)*rw),y=ry+Math.floor(hash(seed+11,i,seed+9)*rh),c=colors[Math.floor(hash(i+5,seed+23,seed+19)*colors.length)];pixel(x,y,c,size,size)}};
 const line=(x,y,w,h,c)=>rect(x,y,w,h,c);
 const base=({
  grass:"#79502f",dirt:"#805333",stone:"#777b7a",wood:"#95643b",sand:"#d9c487",leaf:"#397b35",
  coal:"#303436",iron:"#b9a78e",copper:"#c87848",gold:"#e2bd48",diamond:"#55d9d0",snow:"#e5eeee",
  planks:"#a87849",crafting_table:"#98643b",furnace:"#777d80",obsidian:"#211a30",netherrack:"#843b39",glass:"#a9dce1",brick:"#a34f43",mossy_stone:"#657c50",bookshelf:"#94613b",gravel:"#85827d"
 })[type]||"#777777";
 fill(base);
 if(type==="grass"){
  if(face==="top"){
   fill("#57913c");
   for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){
    const h=hash(x,y,3);rect(x,y,4,4,h>.72?"#659f43":h>.28?"#568b39":"#4c8035");
   }
   for(const [x,y,c] of [[4,5,"#79ae4b"],[12,3,"#6aa444"],[22,7,"#467c34"],[27,16,"#70a747"],[7,22,"#4b8035"],[17,27,"#6aa143"],[25,25,"#82b653"],[2,14,"#659b40"],[14,15,"#4b8035"],[19,10,"#78ad4b"]])pixel(x,y,c,2,2);
  }else{
   fill("#805333");rect(0,0,32,5,"#568b39");rect(0,5,32,2,"#699d43");
   for(let x=0;x<32;x+=4){const h=hash(x,4,11);if(h>.45)rect(x,4,2,2,h>.75?"#76aa49":"#4a7d34");if(h>.62)pixel(x+1,7,"#578c3b",1,2)}
   speckle(["#8b5d3b","#70472e","#986740","#a06b44"],42,1,[0,8,32,24],4);
  }
 }else if(type==="dirt"){
  fill("#805333");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const h=hash(x,y,5);rect(x,y,4,4,h>.78?"#986640":h>.42?"#805333":"#754a30")}
  speckle(["#a16d45","#6d472f","#90603d","#b17a4d"],52,2,[0,0,32,32],8);
  for(const [x,y] of [[5,7],[20,12],[12,24],[27,28]])pixel(x,y,"#68452f",2,1);
 }else if(type==="stone"){
  fill("#858987");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const h=hash(x,y,12);rect(x,y,4,4,h>.75?"#9a9e99":h>.35?"#858987":"#737977")}
  speckle(["#a5a9a3","#656b6d","#777d7e","#969a95"],38,1,[0,0,32,32],13);
  for(const [x,y] of [[4,8],[5,8],[6,9],[18,4],[19,5],[20,5],[24,22],[25,23],[9,27],[10,26]])pixel(x,y,"#5e6466");
 }else if(type==="wood"){
  if(face==="end"){
   fill("#b98550");for(let y=0;y<32;y++)for(let x=0;x<32;x++){const dx=x-15.5,dy=y-15.5,r=Math.sqrt(dx*dx+dy*dy),wave=Math.sin(Math.atan2(dy,dx)*4)*.45;if(Math.abs((r+wave)%5.2)<.8)pixel(x,y,"#895a35");}
   rect(13,13,6,6,"#d1a06a");rect(15,15,2,2,"#8b5b35");
   for(const [x,y] of [[5,5],[25,8],[7,25],[25,25]])pixel(x,y,"#74492d",2,1);
  }else{
   fill("#95643b");for(let x=0;x<32;x++){const wave=Math.round(Math.sin(x*.31)*1.5);for(let y=0;y<32;y++){const v=(y+wave)%8;if(v===0||v===1)pixel(x,y,"#70482e");else if(v===2)pixel(x,y,"#a87849");else if(hash(x,y,17)>.94)pixel(x,y,"#c18a50")}}
   for(const [cx,cy] of [[8,9],[24,24]]){rect(cx-2,cy-3,5,7,"#80502f");pixel(cx,cy,"#5d3c28");pixel(cx-1,cy-1,"#b17b49",3,1)}
  }
 }else if(type==="planks"){
  fill("#b98250");for(let b=0;b<4;b++){const y=b*8;rect(0,y,32,1,"#63432b");rect(0,y+1,32,1,"#d3a06a");const offset=b%2?4:0;for(let x=2+offset;x<30;x+=9){rect(x,y+3,5,1,"#a16d40");rect(x+2,y+5,3,1,"#c18b55")}const kx=b%2?22:8;rect(kx-2,y+3,5,2,"#956239");pixel(kx,y+3,"#70482d",2,1)}
  rect(0,31,32,1,"#63432b");
 }else if(type==="sand"){
  fill("#ddcb91");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const h=hash(x,y,22);if(h>.55)rect(x,y,4,4,h>.82?"#ead99f":"#d4c080")}
  speckle(["#f0dfa6","#c8b573","#bda968"],58,1,[0,0,32,32],23);
  for(const [x,y] of [[3,5],[14,9],[25,4],[7,19],[21,23],[29,29]])pixel(x,y,"#f4e4ae",2,1);
 }else if(type==="leaf"){
  fill("#397b35");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const h=hash(x,y,31);rect(x,y,4,4,h>.72?"#5b9b42":h>.36?"#43843a":"#2d6c32")}
  for(const [x,y,c] of [[3,4,"#70a94b"],[9,7,"#2c6630"],[14,3,"#6aa347"],[22,6,"#2b6730"],[27,12,"#76ad4d"],[5,17,"#5d9b40"],[13,14,"#2a632e"],[19,20,"#6aa447"],[25,26,"#2b6630"],[8,27,"#72a94a"],[16,28,"#4b8b3a"]])pixel(x,y,c,2,2);
 }else if(["coal","iron","copper","gold","diamond"].includes(type)){
  const stone=type==="coal"?"#777b7c":"#858987";fill(stone);speckle(["#737879","#969a94","#686e70"],34,2,[0,0,32,32],40);
  const c=type==="coal"?"#282b2e":type==="iron"?"#d0bfa5":type==="copper"?"#dc824f":type==="gold"?"#f2d45a":"#73eee0";
  const dark=type==="coal"?"#171a1d":type==="iron"?"#8e8170":type==="copper"?"#8f4b35":type==="gold"?"#a77b2d":"#258e91";
  const veins=[[4,5,3,2],[7,7,3,3],[10,9,2,2],[20,4,3,2],[22,6,4,3],[19,9,3,2],[8,21,3,2],[11,23,4,3],[15,25,3,2],[25,20,3,2],[23,22,3,3]];
  for(let i=0;i<veins.length;i++){const [x,y,w,h]=veins[i];rect(x,y,w,h,i%2?c:dark);if(i%3===0)pixel(x+1,y+1,c,Math.max(1,w-1),1)}
 }else if(type==="crafting_table"){
  fill("#98643b");if(face==="top"){rect(0,0,32,32,"#b9824d");rect(1,1,30,30,"#80502e");rect(3,3,26,26,"#c18b55");rect(6,6,20,20,"#956239");rect(8,8,16,16,"#b9824d");rect(15,3,2,26,"#63432b");rect(3,15,26,2,"#63432b");rect(13,13,6,6,"#e0b477");rect(15,15,2,2,"#70472d")}else{rect(0,0,32,4,"#d09a5d");rect(0,5,32,2,"#63432b");rect(3,9,26,15,"#563821");rect(6,11,20,3,"#b9824d");rect(8,16,16,7,"#70472d");rect(4,26,24,3,"#c18b55")}
 }else if(type==="furnace"){
  fill("#777d80");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4)if(hash(x,y,51)>.55)rect(x,y,4,4,"#929895");rect(2,2,28,28,"#4c5254");rect(5,5,22,22,"#737a7b");rect(7,10,18,14,"#25292b");rect(10,17,12,5,"#d66b2d");rect(12,18,8,2,"#ffb34d");rect(14,20,4,2,"#ffe17b");
 }else if(type==="obsidian"){
  fill("#211a30");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4)if(hash(x,y,61)>.58)rect(x,y,4,4,"#30233f");
  for(const [x,y] of [[4,3],[5,4],[6,5],[7,6],[19,8],[20,9],[21,10],[22,11],[11,22],[12,23],[13,24],[24,25],[25,26]])pixel(x,y,"#655070",2,1);
  for(const [x,y] of [[3,15],[17,3],[28,18],[8,28]])pixel(x,y,"#493653",2,2);
 }else if(type==="netherrack"){
  fill("#843b39");for(let y=0;y<32;y+=4)for(let x=0;x<32;x+=4){const h=hash(x,y,72);rect(x,y,4,4,h>.7?"#a64d46":h>.35?"#8e3f3c":"#713331")}
  for(const [x,y] of [[3,5],[5,6],[7,5],[8,6],[18,13],[20,14],[22,13],[23,15],[10,25],[12,24],[14,25],[15,27],[26,4],[27,5]])pixel(x,y,"#c15b4e",2,1);
  speckle(["#572b2c","#a84b44"],18,1,[0,0,32,32],73);
 }else if(type==="glass"){
  fill("#a9dce1");rect(1,1,30,30,"#bde9eb");rect(2,2,28,2,"#e8ffff");rect(2,2,2,28,"#d9f6f6");rect(6,7,5,1,"#ffffff");rect(6,8,1,7,"#e9ffff");rect(23,22,5,1,"#82c4cd");
 }else if(type==="brick"){
  fill("#a34f43");for(let y=0;y<32;y+=8){rect(0,y,32,1,"#63372f");rect(0,y+1,32,1,"#d27a61");const off=(y/8)%2?8:0;for(let x=off;x<32;x+=16)rect(x,y,1,8,"#63372f");for(let x=off+2;x<off+14;x+=5)rect(x,y+3,3,1,"#b85d4d")}
 }else if(type==="mossy_stone"){
  fill("#747b70");speckle(["#969d8b","#606c59","#8b9283","#4f6849"],46,2,[0,0,32,32],101);for(const [x,y] of [[4,4],[5,5],[6,6],[18,13],[19,14],[20,15],[25,24],[26,25]])pixel(x,y,"#527345",2,2);
 }else if(type==="bookshelf"){
  fill("#956239");rect(0,0,32,4,"#5b3b27");rect(0,28,32,4,"#5b3b27");for(let y of [5,16]){rect(0,y,32,2,"#553722");for(let x=2;x<30;){const w=3+Math.floor(hash(x,y,111)*4),colors=["#b34c3d","#426d9c","#d0ae45","#47744c","#8a5a9c"];rect(x,y-7,w,7,colors[Math.floor(hash(x,y,112)*colors.length)]);rect(x,y-7,1,7,"#332b27");x+=w+1}}rect(0,15,32,2,"#5b3b27");
 }else if(type==="gravel"){
  fill("#85827d");for(const [x,y,w,h,c] of [[2,3,5,4,"#aaa69e"],[11,2,4,3,"#666965"],[20,5,7,5,"#aaa69e"],[5,13,7,6,"#6e716e"],[16,13,5,4,"#aaa69e"],[25,18,5,6,"#666965"],[9,24,6,5,"#aaa69e"],[18,27,4,3,"#686b68"]])rect(x,y,w,h,c);speckle(["#b3afa5","#5e625f"],18,1,[0,0,32,32],119);
 }else if(type==="snow"){
  fill("#e7eff0");rect(0,0,32,32,"#e7eff0");speckle(["#d1e0e2","#ffffff","#c3d6d9"],38,1,[0,0,32,32],81);
 }else{
  speckle(["#888888","#999999","#777777"],26,1,[0,0,32,32],91);
 }
 // Fine-grain material pass: layered micro-variation gives every block more depth.
 if(type!=="glass"){
  ctx.save();ctx.setTransform(1,0,0,1,0,0);
  const detailPalettes={
   grass:["#a5c96b","#315d2e","#6e9e45"],dirt:["#b17b50","#593b2b","#8c5b39"],
   stone:["#c0c2b9","#50585a","#777e7d"],wood:["#d2a06a","#503521","#95643b"],
   planks:["#d9aa70","#573a26","#a87849"],sand:["#f4e3aa","#a8955f","#d4c080"],
   leaf:["#7ebd55","#24552c","#46883b"],coal:["#a0a4a0","#25282a","#555b5b"],
   iron:["#e2d4bd","#655c50","#a99a83"],copper:["#f0a06a","#673b2d","#b96743"],
   gold:["#fff0a0","#72531f","#c69a35"],diamond:["#a8fff0","#236b70","#4bb6ae"],
   snow:["#ffffff","#9ebbc2","#d9e8e9"],glass:["#ffffff","#8fc8d0","#c5eff0"],
   brick:["#d9866c","#5b302c","#a34f43"],mossy_stone:["#a8b49a","#3e543d","#697d59"],
   bookshelf:["#d1a16c","#4b3020","#94613b"],gravel:["#c4c0b5","#4c504e","#85827d"],
   obsidian:["#89709c","#171322","#382b49"],netherrack:["#dc7665","#4b2527","#843b39"],
   furnace:["#c1c6c1","#454b4d","#777d80"],crafting_table:["#d2a06a","#51341f","#98643b"]
  };
  const pal=detailPalettes[type]||["#bbbbbb","#555555","#888888"];
  for(let i=0;i<520;i++){
   const x=Math.floor(hash(i,17,worldSeed+type.length)*64),y=Math.floor(hash(i+31,43,worldSeed+type.length*7)*64);
   const pick=hash(i+7,y,worldSeed+13),c=pick>.78?pal[0]:pick<.2?pal[1]:pal[2];
   ctx.globalAlpha=.10+hash(x,y,29)*.12;ctx.fillStyle=c;ctx.fillRect(x,y,1+(hash(y,x,8)>.92?1:0),1+(hash(x,y,9)>.94?1:0));
  }
  ctx.globalAlpha=1;
  // Soft bevel and corner wear, subtle enough to preserve the material's base color.
  ctx.fillStyle="rgba(255,255,255,.10)";ctx.fillRect(0,0,64,1);ctx.fillRect(0,0,1,64);
  ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(0,63,64,1);ctx.fillRect(63,0,1,64);
  ctx.restore();
 }
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.NearestMipmapNearestFilter;tex.generateMipmaps=true;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 pixelTextureCache.set(cacheKey,tex);return tex;
}
function blockMat(type,face){return new THREE.MeshLambertMaterial({map:pixelTexture(type,face),color:0xffffff})}
const mats={
 grass:[blockMat("grass"),blockMat("grass"),blockMat("grass","top"),blockMat("dirt"),blockMat("grass"),blockMat("grass")],
 dirt:Array.from({length:6},()=>blockMat("dirt")),
 stone:Array.from({length:6},()=>blockMat("stone")),
 wood:[blockMat("wood"),blockMat("wood"),blockMat("wood","end"),blockMat("wood","end"),blockMat("wood"),blockMat("wood")],
 sand:Array.from({length:6},()=>blockMat("sand")),
 leaf:Array.from({length:6},()=>blockMat("leaf")),
 water:new THREE.MeshPhongMaterial({color:0x4badd0,specular:0x9de7f5,shininess:72,transparent:true,opacity:.62,depthWrite:false,side:THREE.DoubleSide}),snow:Array.from({length:6},()=>blockMat("snow")),coal:Array.from({length:6},(_,i)=>blockMat("coal",i===2?"top":"side")),iron:Array.from({length:6},()=>blockMat("iron")),copper:Array.from({length:6},()=>blockMat("copper")),gold:Array.from({length:6},()=>blockMat("gold")),diamond:Array.from({length:6},()=>blockMat("diamond")),furnace:Array.from({length:6},(_,i)=>blockMat("furnace",i===2?"top":"side")),flower_red:new THREE.MeshLambertMaterial({color:0xe34c62}),flower_yellow:new THREE.MeshLambertMaterial({color:0xf3d34a}),flower_blue:new THREE.MeshLambertMaterial({color:0x4b83db}),tall_grass:new THREE.MeshLambertMaterial({color:0x5eaa42}),planks:Array.from({length:6},(_,i)=>blockMat("planks",i===2?"top":"side")),crafting_table:Array.from({length:6},(_,i)=>blockMat("crafting_table",i===2?"top":"side")),obsidian:Array.from({length:6},()=>blockMat("obsidian")),netherrack:Array.from({length:6},()=>blockMat("netherrack")),glass:new THREE.MeshPhongMaterial({color:0xa9dce1,transparent:true,opacity:.32,depthWrite:false,shininess:90}),brick:Array.from({length:6},()=>blockMat("brick")),mossy_stone:Array.from({length:6},()=>blockMat("mossy_stone")),bookshelf:Array.from({length:6},(_,i)=>blockMat("bookshelf",i===2?"top":"side")),gravel:Array.from({length:6},()=>blockMat("gravel")),portal:new THREE.MeshLambertMaterial({color:0x8d48d8,emissive:0x4a176e,transparent:true,opacity:.68,side:THREE.DoubleSide}),lava:new THREE.MeshLambertMaterial({color:0xff5a12,emissive:0x9d2400,transparent:true,opacity:.86})
};
function makeReliefBlockGeometry(){
 const positions=[],uvs=[],indices=[];
 const faces=[
  {n:[1,0,0],u:[0,0,1],v:[0,1,0],c:[.5,0,0]},
  {n:[-1,0,0],u:[0,0,-1],v:[0,1,0],c:[-.5,0,0]},
  {n:[0,1,0],u:[1,0,0],v:[0,0,-1],c:[0,.5,0]},
  {n:[0,-1,0],u:[1,0,0],v:[0,0,1],c:[0,-.5,0]},
  {n:[0,0,1],u:[-1,0,0],v:[0,1,0],c:[0,0,.5]},
  {n:[0,0,-1],u:[1,0,0],v:[0,1,0],c:[0,0,-.5]}
 ];
 const add=(p,uv)=>{positions.push(...p);uvs.push(...uv)};
 for(const f of faces){
  const center=f.c,normal=f.n,U=f.u,V=f.v;
  const point=(a,b,depth)=>[center[0]+U[0]*a+V[0]*b+normal[0]*depth,center[1]+U[1]*a+V[1]*b+normal[1]*depth,center[2]+U[2]*a+V[2]*b+normal[2]*depth];
  const outer=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]];
  const inner=[[-.405,-.405],[.405,-.405],[.405,.405],[-.405,.405]];
  const start=positions.length/3;
  for(let i=0;i<4;i++)add(point(...outer[i],0),[(outer[i][0]+.5),(.5-outer[i][1])]);
  for(let i=0;i<4;i++)add(point(...inner[i],.018),[(inner[i][0]+.5),(.5-inner[i][1])]);
  for(let i=0;i<4;i++){const j=(i+1)%4;indices.push(start+i,start+4+j,start+j,start+i,start+4+i,start+4+j)}
  indices.push(start+4,start+6,start+5,start+4,start+7,start+6);
 }
 const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));g.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const cube=makeReliefBlockGeometry(), world=new Map(), blockMeshes={}, meshIndex=new Map(), localPatchMeshes=new Set(),waterPatchMeshes=new Set();
const CHUNK_SIZE=16, key=(x,y,z)=>`${x},${y},${z}`, chunkKey=(x,z)=>`${x},${z}`;
const loadedChunks=new Set();let generatingWorld=false,legacyWorld=false;const editedBlocks=new Map(),fallingSand=new Set(),surfaceCache=new Map(),pendingChunks=[],pendingChunkSet=new Set(),pendingWorldEdits=new Map();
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
 const heat=fractalNoise(x+530,z-270,.014,3),coldRegion=fractalNoise(x+530,z-270,.0035,2),moisture=fractalNoise(x-810,z+440,.016,3),wet=fractalNoise(x+1200,z-900,.008,3);
 if(heat>.64&&moisture<.45)return "desert";
 if(coldRegion<.34)return "tundra";
 if(wet>.67&&moisture>.55)return "swamp";
 if(moisture>.57)return "forest";
 if(fractalNoise(x-360,z+220,.011,3)>.68)return "mountains";
 return "plains";
}
function craterDepth(x,z){let depth=0;const gx=Math.floor(x/64),gz=Math.floor(z/64);for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const cx=(gx+ox)*64+hash2(gx+ox,gz+oz)*64,cz=(gz+oz)*64+hash2(gx+ox+71,gz+oz-19)*64,r=5+hash2(gx+ox+9,gz+oz+13)*5,d=Math.hypot(x-cx,z-cz);if(d<r)depth=Math.max(depth,(1-(d/r)**2)*(2.5+hash2(gx+ox-3,gz+oz+5)*2.5))}return depth}
function terrain(x,z,biome=biomeAt(x,z)){
 const continent=fractalNoise(x,z,.018,4),detail=fractalNoise(x+170,z-90,.075,3),mountain=fractalNoise(x-360,z+220,.011,3);
 const rough=biome==="desert"?.55:biome==="forest"?1.25:biome==="mountains"?1.8:biome==="swamp"?.45:1;
 const peaks=Math.pow(Math.max(0,mountain-.38),1.45)*105;
 return Math.floor(1+continent*5.5+detail*2.8*rough+peaks-craterDepth(x,z));
}
function surfaceAt(x,z,maxBlockY=140){
 const bx=Math.round(x),bz=Math.round(z),topY=Math.min(140,Math.floor(maxBlockY)),cacheKey=bx+","+bz+","+topY;
 if(surfaceCache.has(cacheKey))return surfaceCache.get(cacheKey);
 let result=-4;
 for(let y=topY;y>=-36;y--){const type=world.get(key(bx,y,bz));if(type&&type!=="wood"&&type!=="water"&&!type.startsWith("flower_")&&type!=="tall_grass"){result=y;break}}
 surfaceCache.set(cacheKey,result);return result;
}
function playerCanOccupy(x,z,feetY){
 const radius=.34,epsilon=.025,headY=feetY+1.8;
 const minX=Math.floor(x-radius-.5),maxX=Math.floor(x+radius+.5);
 const minZ=Math.floor(z-radius-.5),maxZ=Math.floor(z+radius+.5);
 const minY=Math.floor(feetY-.5+epsilon)+1,maxY=Math.ceil(headY+.5-epsilon)-1;
 for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++){
  const dx=Math.max(0,Math.abs(x-bx)-.5),dz=Math.max(0,Math.abs(z-bz)-.5);
  if(dx*dx+dz*dz>=radius*radius)continue;
  for(let by=minY;by<=maxY;by++){const t=world.get(key(bx,by,bz));if(t&&t!=="water"&&!t.startsWith("flower_")&&t!=="tall_grass")return false;}
 }
 return true;
}
function floorAtPlayer(x,z,maxBlockY){
 const radius=.34;
 const minX=Math.floor(x-radius-.5),maxX=Math.floor(x+radius+.5),minZ=Math.floor(z-radius-.5),maxZ=Math.floor(z+radius+.5);
 let highest=-999;
 for(let bx=minX;bx<=maxX;bx++)for(let bz=minZ;bz<=maxZ;bz++){
  const dx=Math.max(0,Math.abs(x-bx)-.5),dz=Math.max(0,Math.abs(z-bz)-.5);
  if(dx*dx+dz*dz>radius*radius)continue;
  const top=surfaceAt(bx,bz,maxBlockY);if(top>highest)highest=top;
 }
 return highest;
}
function movePlayerAxis(axis,amount,feetY){
 const distance=Math.abs(amount),steps=Math.max(1,Math.ceil(distance/.075)),step=amount/steps;
 for(let i=0;i<steps;i++){
  const nx=player.x+(axis==="x"?step:0),nz=player.z+(axis==="z"?step:0);
  const chunkId=chunkKey(Math.floor(nx/CHUNK_SIZE),Math.floor(nz/CHUNK_SIZE));
  if(!loadedChunks.has(chunkId)||pendingChunkSet.has(chunkId))break;
  if(!playerCanOccupy(nx,nz,feetY))break;
  if(axis==="x")player.x=nx;else player.z=nz;
 }
}
function blockIntersectsPlayer(x,y,z){
 const feet=player.y-1.8,head=player.y+.12;
 return Math.abs(x-player.x)<.79&&Math.abs(z-player.z)<.79&&y+.5>feet+.01&&y-.5<head-.01;
}
function put(x,y,z,type,replace=false){const k=key(x,y,z);if(world.has(k)&&!replace)return false;world.set(k,type);if(type==="sand"&&!generatingWorld)fallingSand.add(k);if(!generatingWorld)surfaceCache.clear();if(!generatingWorld&&!legacyWorld)editedBlocks.set(k,type);return true}
function remove(x,y,z){const k=key(x,y,z);world.delete(k);fallingSand.delete(k);surfaceCache.clear();if(!generatingWorld&&!legacyWorld)editedBlocks.set(k,null)}
function plantGeometry(kind,petal=0xffffff){const p=[],c=[];const add=(a,b,d,color)=>{p.push(...a,...b,...d);const col=new THREE.Color(color);for(let i=0;i<3;i++)c.push(col.r,col.g,col.b)};const green=0x397c32;
 if(kind==="flower"){for(const z of [-.018,.018]){add([-.018,-.5,z],[.018,-.5,z],[.018,.2,z],green);add([-.018,-.5,z],[.018,.2,z],[-.018,.2,z],green)}for(const x of [-.018,.018]){add([x,-.5,-.018],[x,-.5,.018],[x,.2,.018],green);add([x,-.5,-.018],[x,.2,.018],[x,.2,-.018],green)}add([0,-.22,0],[-.22,-.12,0],[-.06,-.08,.025],0x4b963f);add([0,-.22,0],[.22,-.12,0],[.06,-.08,-.025],0x4b963f);for(let i=0;i<5;i++){const a=i*Math.PI*2/5,ux=Math.cos(a),uz=Math.sin(a),vx=-uz,vz=ux,base=[ux*.055,.25,uz*.055],tip=[ux*.24,.29,uz*.24],left=[ux*.12+vx*.095,.27,uz*.12+vz*.095],right=[ux*.12-vx*.095,.27,uz*.12-vz*.095];add(base,left,tip,petal);add(base,tip,right,petal)}const gold=0xffdf63;for(let i=0;i<6;i++){const a=i*Math.PI/3;add([0,.29,0],[Math.cos(a)*.055,.29,Math.sin(a)*.055],[Math.cos(a+.7)*.055,.29,Math.sin(a+.7)*.055],gold)}}else{for(let i=0;i<7;i++){const a=i*Math.PI/7,ux=Math.cos(a),uz=Math.sin(a),w=.035+((i%3)*.008),tipY=.42+(i%3)*.09;add([0,-.5,0],[ux*w,-.5,uz*w],[ux*.15,tipY,uz*.15],i%2?0x65b94a:0x3f963d);add([0,-.5,0],[ux*.15,tipY,uz*.15],[-ux*w,-.5,-uz*w],i%2?0x65b94a:0x3f963d)}}const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(p,3));geo.setAttribute("color",new THREE.Float32BufferAttribute(c,3));geo.computeVertexNormals();return geo}
const flowerGeometries={flower_red:plantGeometry("flower",0xe34c62),flower_yellow:plantGeometry("flower",0xf3d34a),flower_blue:plantGeometry("flower",0x648fe9),tall_grass:plantGeometry("grass")};const plantMaterial=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});

function createWaterGeometry(entries){
 const positions=[],uvs=[],indices=[];
 const faces=[
  {d:[1,0,0],p:[[.5,-.5,-.5],[.5,-.5,.5],[.5,.47,.5],[.5,.47,-.5]]},
  {d:[-1,0,0],p:[[-.5,-.5,.5],[-.5,-.5,-.5],[-.5,.47,-.5],[-.5,.47,.5]]},
  {d:[0,0,1],p:[[.5,-.5,.5],[-.5,-.5,.5],[-.5,.47,.5],[.5,.47,.5]]},
  {d:[0,0,-1],p:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.47,-.5],[-.5,.47,-.5]]},
  {d:[0,1,0],p:[[-.5,.47,-.5],[.5,.47,-.5],[.5,.47,.5],[-.5,.47,.5]]}
 ];
 const isSolid=t=>!!t&&t!=="water"&&!t.startsWith("flower_")&&t!=="tall_grass";
 for(const k of entries){const [x,y,z]=k.split(",").map(Number);
  for(const f of faces){const [dx,dy,dz]=f.d,near=world.get(key(x+dx,y+dy,z+dz));if(near==="water"||isSolid(near))continue;
   const base=positions.length/3;for(let i=0;i<4;i++){const p=f.p[i],wx=x+p[0],wz=z+p[2],top=p[1]>.4;const ripple=top?.026*Math.sin(wx*.72+wz*.31)+.018*Math.cos(wz*.58-wx*.27):0;positions.push(wx,y+p[1]+ripple,wz);uvs.push(wx*.5,wz*.5)}
   indices.push(base,base+2,base+1,base,base+3,base+2);
  }
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));geo.setAttribute("uv",new THREE.Float32BufferAttribute(uvs,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}
function buildMeshes(){
 for(const m of Object.values(blockMeshes))scene.remove(m);
 for(const m of localPatchMeshes)scene.remove(m);
 for(const m of waterPatchMeshes)scene.remove(m);
 waterPatchMeshes.clear();localPatchMeshes.clear();meshIndex.clear();
 for(const t of Object.keys(blockMeshes))delete blockMeshes[t];
 const types=["grass","dirt","stone","wood","sand","snow","leaf","coal","iron","copper","gold","diamond","furnace","water","flower_red","flower_yellow","flower_blue","tall_grass","planks","crafting_table","obsidian","netherrack","glass","brick","mossy_stone","bookshelf","gravel","portal","lava"],groups=Object.fromEntries(types.map(t=>[t,[]]));
 for(const [k,type] of world){
  if(!groups[type])continue;
  const [x,y,z]=k.split(",").map(Number);
  if(type==="water"){groups.water.push(k);continue}
  let visible=false;
  for(const nk of [key(x+1,y,z),key(x-1,y,z),key(x,y+1,z),key(x,y-1,z),key(x,y,z+1),key(x,y,z-1)]){
   const q=world.get(nk),plant=q&&(q.startsWith("flower_")||q==="tall_grass");
   if(!q||plant||q==="leaf"||q==="water"){visible=true;break}
  }
  if(visible)groups[type].push(k);
 }
 const dummy=new THREE.Object3D();
 for(const type of types){
  const entries=groups[type];if(!entries.length)continue;
  const plant=!!flowerGeometries[type],water=type==="water";
  if(water){const geo=createWaterGeometry(entries);if(geo.getIndex()?.count){const wm=new THREE.Mesh(geo,mats.water);wm.userData.keys=entries;wm.renderOrder=2;scene.add(wm);blockMeshes.water=wm;}continue}
  const mesh=new THREE.InstancedMesh(plant?flowerGeometries[type]:cube,plant?plantMaterial:mats[type],entries.length);
  mesh.castShadow=!water&&!plant;mesh.receiveShadow=!water&&!plant;mesh.userData.keys=entries;
  for(let i=0;i<entries.length;i++){
   const [x,y,z]=entries[i].split(",").map(Number);
   dummy.position.set(x,y,z);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);blockMeshes[type]=mesh;for(let i=0;i<entries.length;i++)meshIndex.set(entries[i],{mesh,index:i});
 }
}
function buildMeshesNear(centerX,centerZ){
 const minX=centerX-4,maxX=centerX+4,minZ=centerZ-4,maxZ=centerZ+4,dummy=new THREE.Object3D();
 for(const wm of [...waterPatchMeshes]){const b=wm.userData.bounds;if(b&&b.maxX>=minX&&b.minX<=maxX&&b.maxZ>=minZ&&b.minZ<=maxZ){scene.remove(wm);waterPatchMeshes.delete(wm)}}
 for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++)for(let y=-40;y<=180;y++){
  const k=key(x,y,z),old=meshIndex.get(k);if(old){dummy.position.set(0,0,0);dummy.scale.set(0,0,0);dummy.updateMatrix();old.mesh.setMatrixAt(old.index,dummy.matrix);old.mesh.instanceMatrix.needsUpdate=true;if(localPatchMeshes.has(old.mesh)){old.mesh.userData.activeCount=Math.max(0,(old.mesh.userData.activeCount||1)-1);if(old.mesh.userData.activeCount===0){scene.remove(old.mesh);localPatchMeshes.delete(old.mesh)}}meshIndex.delete(k)}
 }
 const types=["grass","dirt","stone","wood","sand","snow","leaf","coal","iron","copper","gold","diamond","furnace","water","flower_red","flower_yellow","flower_blue","tall_grass","planks","crafting_table","obsidian","netherrack","glass","brick","mossy_stone","bookshelf","gravel","portal","lava"],groups=Object.fromEntries(types.map(t=>[t,[]]));
 for(let x=minX;x<=maxX;x++)for(let z=minZ;z<=maxZ;z++)for(let y=-40;y<=180;y++){
  const k=key(x,y,z),type=world.get(k);if(!type||!groups[type])continue;
  if(type==="water"){groups.water.push(k);continue}
  let visible=false;for(const nk of [key(x+1,y,z),key(x-1,y,z),key(x,y+1,z),key(x,y-1,z),key(x,y,z+1),key(x,y,z-1)]){const q=world.get(nk),plant=q&&(q.startsWith("flower_")||q==="tall_grass");if(!q||plant||q==="leaf"||q==="water"){visible=true;break}}
  if(visible)groups[type].push(k);
 }
 for(const type of types){const entries=groups[type];if(!entries.length)continue;const plant=!!flowerGeometries[type],water=type==="water";if(water){const geo=createWaterGeometry(entries);if(geo.getIndex()?.count){const wm=new THREE.Mesh(geo,mats.water);wm.userData.keys=entries;wm.userData.bounds={minX,maxX,minZ,maxZ};wm.renderOrder=2;scene.add(wm);waterPatchMeshes.add(wm)}continue}const mesh=new THREE.InstancedMesh(plant?flowerGeometries[type]:cube,plant?plantMaterial:mats[type],entries.length);mesh.castShadow=!plant;mesh.receiveShadow=!plant;mesh.userData.keys=entries;
  for(let i=0;i<entries.length;i++){const [x,y,z]=entries[i].split(",").map(Number);dummy.position.set(x,y,z);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);meshIndex.set(entries[i],{mesh,index:i})}
  mesh.instanceMatrix.needsUpdate=true;scene.add(mesh);mesh.userData.activeCount=entries.length;localPatchMeshes.add(mesh);
 }
}
function tree(x,z,h,biome="forest"){
 const roll=hash2(x+7,z-9),pine=biome==="tundra"||biome==="mountains"&&roll<.72,swamp=biome==="swamp";
 const tall=pine?7+Math.floor(roll*4):swamp?5+Math.floor(roll*2):roll>.9?6:4;
 for(let y=1;y<=tall;y++)put(x,h+y,z,"wood");
 if(pine){
  for(let level=0;level<5;level++){const yy=h+tall-4+level,r=Math.max(1,Math.ceil((4-level)*.72));for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(Math.abs(dx)+Math.abs(dz)<=r+1)put(x+dx,yy,z+dz,"leaf")}
  put(x,h+tall+1,z,"leaf");
 }else{
  const radius=swamp?2:2;
  for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++)for(let dy=tall-2;dy<=tall+1;dy++)if(Math.abs(dx)+Math.abs(dz)+(dy===tall+1?1:0)<=3)put(x+dx,h+dy,z+dz,"leaf");
 }
}
const villageSpawnPoints=[];
function* generateChunkSteps(cx,cz){
 const id=chunkKey(cx,cz);if(loadedChunks.has(id))return false;generatingWorld=true;
 const startX=cx*CHUNK_SIZE,startZ=cz*CHUNK_SIZE,sea=3;
 for(let x=startX;x<startX+CHUNK_SIZE;x++)for(let z=startZ;z<startZ+CHUNK_SIZE;z++){
  const biome=biomeAt(x,z),rawHeight=terrain(x,z,biome);
  const ocean=fractalNoise(x+2400,z-1700,.006,3)<.315;
  const lake=fractalNoise(x-1300,z+2100,.018,3)>.70;
  const h=ocean?Math.min(rawHeight,-1):lake?Math.min(rawHeight,1):rawHeight;
  const snowPeak=biome==="mountains"&&rawHeight>24;
  const top=biome==="desert"||h<=2?"sand":biome==="tundra"||snowPeak?"snow":"grass";
  for(let y=-24;y<=h;y++){
   const depth=h-y;
   // Cave openings are carved as connected tunnels below, not scattered random holes.
   let type=depth===0?top:depth<=(biome==="desert"?4:3)?(biome==="desert"?"sand":"dirt"):"stone";
   if(type==="stone"&&y<-4){const ore=hash2(x*23+y*3,z*29-y*5);if(ore>.9975&&y<-20)type="diamond";else if(ore>.994&&y<-12)type="gold";else if(ore>.986)type=hash2(x+y,z-y)>.58?"coal":hash2(x-y,z+y)>.5?"iron":"copper";}
   put(x,y,z,type);
  }
  const waterLevel=lake?4:sea;
  if(h<waterLevel)for(let wy=h+1;wy<=waterLevel;wy++)put(x,wy,z,"water");
  const chance=hash2(x*17+31,z*19-47),treeChance=biome==="forest"?.024:biome==="swamp"?.012:biome==="plains"?.003:biome==="tundra"?.006:0;
  if(h>=sea-1&&chance<treeChance)tree(x,z,h,biome);
  else if(top==="grass"&&h>=sea-1){const flora=hash2(x*41+93,z*37-21);if(flora>.975)put(x,h+1,z,"flower_red");else if(flora>.955)put(x,h+1,z,"flower_yellow");else if(flora>.935)put(x,h+1,z,"flower_blue");else if(flora>.88)put(x,h+1,z,"tall_grass")}
  yield;
 }
 // Carve connected, winding underground tunnels instead of isolated round cavities.
 for(let i=0;i<4;i++){
  const tx=startX+2+Math.floor(hash2(cx*31+i,cz*17-i)*12),tz=startZ+2+Math.floor(hash2(cx*13-i,cz*29+i)*12);
  let px=tx,pz=tz,py=-10-Math.floor(hash2(tx,tz)*18);
  let angle=hash2(tx+19,tz-11)*Math.PI*2;
  const radius=1.55+hash2(tz,tx)*.55,steps=19+Math.floor(hash2(tx+5,tz-7)*9);
  for(let step=0;step<steps;step++){
   angle+=Math.sin(step*.42+i)*.12+(hash2(tx+step,tz-step)-.5)*.18;
   px+=Math.cos(angle)*.78;pz+=Math.sin(angle)*.78;
   py+=Math.sin(step*.29+i)*.13;
   const rr=radius+Math.sin(step*.51+i)*.18;
   for(let ox=-3;ox<=3;ox++)for(let oz=-3;oz<=3;oz++)for(let oy=-3;oy<=3;oy++){
    const nx=ox/rr,nz=oz/rr,ny=oy/(rr*.82);
    if(nx*nx+ny*ny+nz*nz<=1.12){
     const xx=Math.round(px)+ox,yy=Math.round(py)+oy,zz=Math.round(pz)+oz;
     if(yy< -2)world.delete(key(xx,yy,zz));
    }
   }
  }
 }
 // Larger, irregular chambers connected to the winding tunnels, with varied heights.
 for(let i=0;i<4;i++){
  const cx0=startX+2+Math.floor(hash2(cx*41+i,cz*23-i)*12),cz0=startZ+2+Math.floor(hash2(cx*19-i,cz*37+i)*12);
  const cy0=-10-Math.floor(hash2(cx0+13,cz0-17)*12),rx=4.1+hash2(cx0,cz0)*2.5,rz=3.8+hash2(cz0,cx0)*2.8,ry=2.5+hash2(cx0+7,cz0-9)*1.5;
  for(let ox=-7;ox<=7;ox++)for(let oz=-7;oz<=7;oz++)for(let oy=-5;oy<=5;oy++){
   const rough=1+Math.sin(ox*.72+oz*.31+ i)*.045+Math.cos(oz*.57-oy*.8)*.04;
   const q=(ox/rx)**2+(oz/rz)**2+(oy/ry)**2;
   if(q<1.10*rough&&cy0+oy>-25)world.delete(key(cx0+ox,cy0+oy,cz0+oz));
  }
 }
 // Deterministic village placement, restricted to flat plains and desert chunks.
 const villageRoll=hash2(cx*37+911,cz*53-417),villageX=startX+8,villageZ=startZ+8,villageBiome=biomeAt(villageX,villageZ);
 const nearbyVillage=(()=>{for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){if(ox===0&&oz===0)continue;if(hash2((cx+ox)*37+911,(cz+oz)*53-417)>.97)return true}return false})();
 if(villageRoll>.97&&!nearbyVillage&&(villageBiome==="plains"||villageBiome==="desert")&&Math.abs(terrain(villageX,villageZ,villageBiome)-terrain(villageX+5,villageZ-4,villageBiome))<3){
  const base=Math.round(terrain(villageX,villageZ,villageBiome)),desert=villageBiome==="desert",ground=desert?"sand":"grass",wall=desert?"sand":"planks",roof=desert?"brick":"wood";
  const vp=(x,y,z,t)=>{if(x<startX+1||x>=startX+CHUNK_SIZE-1||z<startZ+1||z>=startZ+CHUNK_SIZE-1)return;const k=key(x,y,z);if(t===null)world.delete(k);else put(x,y,z,t)};
  for(let x=villageX-7;x<=villageX+7;x++)for(let z=villageZ-7;z<=villageZ+7;z++){
   const h=Math.round(terrain(x,z,villageBiome));for(let y=base+1;y<=h+9;y++)world.delete(key(x,y,z));
   for(let y=base-2;y<=base;y++)vp(x,y,z,y===base?ground:"stone");
  }
  for(let n=-6;n<=6;n++)for(let w=-1;w<=1;w++){vp(villageX+n,base+1,villageZ+w,desert?"sand":"gravel");vp(villageX+w,base+1,villageZ+n,desert?"sand":"gravel")}
  // A village is a loose cluster of varied buildings, not four identical boxes.
  function villageBuilding(hx,hz,w,d,kind,doorSide){
   const x0=hx-Math.floor(w/2),z0=hz-Math.floor(d/2),y=base+1;
   for(let x=x0;x<x0+w;x++)for(let z=z0;z<z0+d;z++)vp(x,y,z,"stone");
   const wallHeight=kind==="large"?4:kind==="hall"?4:3;
   for(let yy=y+1;yy<=y+wallHeight;yy++){
    for(let x=x0;x<x0+w;x++)for(const z of [z0,z0+d-1]){
     const door=doorSide==="z"&&z===(doorSide==="z"?(hz>villageZ?z0+d-1:z0):z0)&&x===hx&&yy<=y+2;
     const window=yy===y+2&&((x===x0+1||x===x0+w-2)&&z===(hz>villageZ?z0+d-1:z0));
     vp(x,yy,z,door?null:window?"glass":wall);
    }
    for(let z=z0+1;z<z0+d-1;z++)for(const x of [x0,x0+w-1]){
     const door=doorSide==="x"&&x===(hx>villageX?x0+w-1:x0)&&z===hz&&yy<=y+2;
     const window=yy===y+2&&z===hz&&(x===(hx>villageX?x0:x0+w-1));
     vp(x,yy,z,door?null:window?"glass":wall);
    }
   }
   // Stepped roof overhang makes larger houses visibly taller and broader.
   for(let layer=0;layer<(kind==="large"||kind==="hall"?3:2);layer++){
    const yy=y+wallHeight+1+layer,margin=layer;
    for(let x=x0-1+margin;x<x0+w+1-margin;x++)for(let z=z0-1+margin;z<z0+d+1-margin;z++)vp(x,yy,z,roof);
   }
   if(kind==="small"){vp(hx,y+1,hz,"furnace");vp(hx,y+1,hz+1,"bookshelf")}
   else if(kind==="large"){vp(hx-1,y+1,hz,"crafting_table");vp(hx+1,y+1,hz,"furnace");vp(hx,y+1,hz+1,"bookshelf")}
   else if(kind==="smith"){vp(hx,y+1,hz,"furnace");vp(hx+1,y+1,hz,"crafting_table")}
   else {vp(hx,y+1,hz,"bookshelf");vp(hx+1,y+1,hz,"crafting_table")}
  }
  // Irregular spacing and different footprints: small home, two large homes,
  // workshop, library/meeting house and a compact farm shed.
  villageBuilding(villageX-5,villageZ-5,3,3,"small","x");
  villageBuilding(villageX+4,villageZ-4,5,5,"large","z");
  villageBuilding(villageX-4,villageZ+4,6,5,"large","x");
  villageBuilding(villageX+4,villageZ+4,4,4,"smith","z");
  villageBuilding(villageX,villageZ-6,3,4,"small","z");
  // A fenced animal yard adds a non-house village structure.
  for(let x=villageX-2;x<=villageX+2;x++)for(const z of [villageZ+7,villageZ+8])vp(x,base+2,z,"wood");
  for(let z=villageZ+7;z<=villageZ+8;z++)for(const x of [villageX-2,villageX+2])vp(x,base+2,z,"wood");
  vp(villageX,base+2,villageZ+8,null);
  // Winding gravel paths branch from the square and connect each building.
  const path=(x,z)=>{vp(x,base+1,z,desert?"sand":"gravel");if(hash2(x*13+71,z*17-29)>.68)vp(x+1,base+1,z,desert?"sand":"gravel")};
  for(let n=-2;n<=2;n++)for(let w=-1;w<=1;w++){path(villageX+n,villageZ+w);path(villageX+w,villageZ+n)}
  const pathLine=(x1,z1,x2,z2,bend)=>{let x=x1,z=z1;for(let i=0;i<18&&(x!==x2||z!==z2);i++){path(x,z);if(Math.abs(x-x2)>Math.abs(z-z2))x+=Math.sign(x2-x);else z+=Math.sign(z2-z);if(i===bend&&x!==x2&&z!==z2){if(hash2(x,z)>.5)x+=Math.sign(x2-x);else z+=Math.sign(z2-z)}}path(x2,z2)};
  pathLine(villageX,villageZ,villageX-5,villageZ-5,2);
  pathLine(villageX,villageZ,villageX+4,villageZ-4,3);
  pathLine(villageX,villageZ,villageX-4,villageZ+4,2);
  pathLine(villageX,villageZ,villageX+4,villageZ+4,4);
  pathLine(villageX,villageZ,villageX,villageZ-6,2);
  pathLine(villageX,villageZ,villageX+1,villageZ+1,1);
  // Central well and meeting square remain the village landmark.
  for(let x=villageX-1;x<=villageX+1;x++)for(let z=villageZ-1;z<=villageZ+1;z++)vp(x,base+1,z,(Math.abs(x-villageX)===1||Math.abs(z-villageZ)===1)?"stone":"water");
  for(const [dx,dz] of [[-1,-1],[1,-1],[-1,1],[1,1]]){vp(villageX+dx,base+2,villageZ+dz,"wood");vp(villageX+dx,base+3,villageZ+dz,"wood")}
  for(let x=villageX-2;x<=villageX+2;x++)for(let z=villageZ-2;z<=villageZ+2;z++)if(Math.abs(x-villageX)===2||Math.abs(z-villageZ)===2)vp(x,base+4,z,"wood");
  villageSpawnPoints.push({x:villageX,z:villageZ,y:base+1});
 }
 const chunkEdits=[...pendingWorldEdits.entries()].filter(([k])=>{const [x,,z]=k.split(",").map(Number);return Math.floor(x/CHUNK_SIZE)===cx&&Math.floor(z/CHUNK_SIZE)===cz});
 for(const [k,t] of chunkEdits){if(t===null)world.delete(k);else world.set(k,t);pendingWorldEdits.delete(k)}
 generatingWorld=false;surfaceCache.clear();
 return true;
}

function generateChunk(cx,cz){const job=generateChunkSteps(cx,cz);let result;do{result=job.next()}while(!result.done);if(result.value)loadedChunks.add(chunkKey(cx,cz));return result.value}
function queueChunk(cx,cz){const id=chunkKey(cx,cz);if(loadedChunks.has(id)||pendingChunkSet.has(id))return;pendingChunkSet.add(id);pendingChunks.push({cx,cz})}
function ensureChunks(x,z,radius=gameSettings.renderDistance+1){
 const cx=Math.floor(x/CHUNK_SIZE),cz=Math.floor(z/CHUNK_SIZE),queue=[];
 for(let dx=-radius;dx<=radius;dx++)for(let dz=-radius;dz<=radius;dz++){const id=chunkKey(cx+dx,cz+dz);if(!loadedChunks.has(id)&&!pendingChunkSet.has(id))queue.push({cx:cx+dx,cz:cz+dz,d:dx*dx+dz*dz})}
 queue.sort((a,b)=>a.d-b.d);for(const q of queue){pendingChunkSet.add(chunkKey(q.cx,q.cz));pendingChunks.push(q)}
 pendingChunks.sort((a,b)=>((a.cx-cx)**2+(a.cz-cz)**2)-((b.cx-cx)**2+(b.cz-cz)**2));
 return queue.length>0;
}
// Evict distant generated terrain from RAM; player edits remain in editedBlocks and are replayed on reload.
let lastChunkPrune=0,pruneBusy=false;
function unloadDistantChunks(x,z,radius=gameSettings.renderDistance+2){
 if(pruneBusy)return;const pcx=Math.floor(x/CHUNK_SIZE),pcz=Math.floor(z/CHUNK_SIZE),limit=radius*radius;
 const far=[...loadedChunks].map(id=>{const [cx,cz]=id.split(",").map(Number);return {id,cx,cz,d:(cx-pcx)**2+(cz-pcz)**2}}).filter(c=>c.d>limit).sort((a,b)=>b.d-a.d);
 if(!far.length)return;const c=far[0];pruneBusy=true;
 for(const [k] of world){const [bx,,bz]=k.split(",").map(Number);if(Math.floor(bx/CHUNK_SIZE)===c.cx&&Math.floor(bz/CHUNK_SIZE)===c.cz)world.delete(k)}
 fallingSand.forEach(k=>{const [bx,,bz]=k.split(",").map(Number);if(Math.floor(bx/CHUNK_SIZE)===c.cx&&Math.floor(bz/CHUNK_SIZE)===c.cz)fallingSand.delete(k)});
 loadedChunks.delete(c.id);pendingChunkSet.delete(c.id);
 const sx=c.cx*CHUNK_SIZE,sz=c.cz*CHUNK_SIZE;
 for(const ox of [4,12])for(const oz of [4,12])buildMeshesNear(sx+ox,sz+oz);
 surfaceCache.clear();pruneBusy=false;
}
let meshRebuildQueued=false,localMeshRequests=[];function requestMeshRebuild(x,z){if(Number.isFinite(x)&&Number.isFinite(z)){localMeshRequests.push({x:Math.round(x),z:Math.round(z)});if(meshRebuildQueued)return;meshRebuildQueued=true;setTimeout(()=>{meshRebuildQueued=false;const requests=localMeshRequests.splice(0);for(const p of requests)buildMeshesNear(p.x,p.z)},80);return}if(meshRebuildQueued)return;meshRebuildQueued=true;setTimeout(()=>{meshRebuildQueued=false;localMeshRequests.length=0;buildMeshes()},140)}
let chunksSinceMesh=0,activeChunkJob=null,pendingMeshCenters=[],pendingMeshChunkCounts=new Map();
function processChunkQueue(){
 if(!activeChunkJob){if(!pendingChunks.length)return false;const q=pendingChunks.shift();activeChunkJob={cx:q.cx,cz:q.cz,id:chunkKey(q.cx,q.cz),iterator:generateChunkSteps(q.cx,q.cz)}}
 const job=activeChunkJob;
 for(let i=0;i<8;i++){
  generatingWorld=true;const result=job.iterator.next();if(!result.done)generatingWorld=false;
  if(result.done){
   activeChunkJob=null;
   if(result.value){
    chunksSinceMesh++;
    const sx=job.cx*CHUNK_SIZE,sz=job.cz*CHUNK_SIZE;
    pendingMeshChunkCounts.set(job.id,4);
    for(const x of [sx+4,sx+12])for(const z of [sz+4,sz+12])pendingMeshCenters.push({x,z,chunkId:job.id});
   }else pendingChunkSet.delete(job.id);
   return true;
  }
 }
 return true;
}
function processPendingMeshBuild(){
 if(!pendingMeshCenters.length)return;
 for(let batch=0;batch<2&&pendingMeshCenters.length;batch++){
 const p=pendingMeshCenters.shift();
 buildMeshesNear(p.x,p.z);
 if(p.chunkId){
  const left=(pendingMeshChunkCounts.get(p.chunkId)||1)-1;
  if(left<=0){pendingMeshChunkCounts.delete(p.chunkId);loadedChunks.add(p.chunkId);pendingChunkSet.delete(p.chunkId)}
  else pendingMeshChunkCounts.set(p.chunkId,left);
 }
 }
}
function generate(){
 world.clear();loadedChunks.clear();editedBlocks.clear();fallingSand.clear();surfaceCache.clear();pendingChunks.length=0;pendingChunkSet.clear();pendingWorldEdits.clear();pendingMeshCenters.length=0;pendingMeshChunkCounts.clear();activeChunkJob=null;chunksSinceMesh=0;legacyWorld=false;worldSeed=Math.floor(Math.random()*2147483646)+1;generateChunk(0,0);
}
const player={x:0,y:8,z:0,yaw:0,pitch:0,vy:0,health:20,hunger:20,grounded:false};
let pendingWorldName="Мой мир";let mode="survival",selected=null,started=false,moveX=0,moveY=0,keys={},look=null,lastSave=0,worldClock=0,adminTimeLocked=false,sandTimer=0,fallStartY=null,sprintHeld=false,touchGesture=null,rightMouseHeld=false,eatHoldTimer=0;
const mobs=[],drops=[],blockParticles=[];let armor={helmet:null,chestplate:null,leggings:null,boots:null};
let inventory={},hotbarSlots=Array(9).fill(null),draggedType=null,draggedFrom=-1,draggedCreative=false;let activeStation=null,hungerTimer=0,hungerDamageTimer=0,hungerRegenTimer=0;
const itemNames={feather:"Перо",chicken:"Сырая курятина",egg:"Яйцо",rabbit_hide:"Кроличья шкурка",rabbit_meat:"Сырая крольчатина",glass:"Стекло",brick:"Кирпичи",mossy_stone:"Замшелый камень",bookshelf:"Книжная полка",gravel:"Гравий",obsidian:"Обсидиан",netherrack:"Незерак",flint_and_steel:"Огниво",grass:"Трава",dirt:"Земля",stone:"Камень",wood:"Дерево",sand:"Песок",snow:"Снег",leaf:"Листва",coal:"Уголь",iron:"Железная руда",copper:"Медная руда",gold:"Золотая руда",diamond:"Алмазная руда",iron_ore:"Железная руда",copper_ore:"Медная руда",gold_ore:"Золотая руда",iron_ingot:"Железный слиток",copper_ingot:"Медный слиток",gold_ingot:"Золотой слиток",water:"Вода",wool:"Шерсть",mutton:"Сырая баранина",beef:"Сырая говядина",steak:"Стейк",porkchop:"Сырая свинина",cooked_porkchop:"Жареная свинина",rotten_flesh:"Гнилая плоть",flower_red:"Красный цветок",flower_yellow:"Жёлтый цветок",flower_blue:"Синий цветок",tall_grass:"Высокая трава",planks:"Доски",stick:"Палка",crafting_table:"Верстак",furnace:"Печь",cooked_mutton:"Жареная баранина",wooden_pickaxe:"Деревянная кирка",stone_pickaxe:"Каменная кирка",iron_pickaxe:"Железная кирка",diamond_pickaxe:"Алмазная кирка",wooden_axe:"Деревянный топор",stone_axe:"Каменный топор",iron_axe:"Железный топор",diamond_axe:"Алмазный топор",wooden_sword:"Деревянный меч",stone_sword:"Каменный меч",iron_sword:"Железный меч",diamond_sword:"Алмазный меч",wooden_shovel:"Деревянная лопата",stone_shovel:"Каменная лопата",iron_shovel:"Железная лопата",leather:"Кожа",leather_helmet:"Кожаный шлем",leather_chestplate:"Кожаная кираса",leather_leggings:"Кожаные поножи",leather_boots:"Кожаные ботинки",iron_helmet:"Железный шлем",iron_chestplate:"Железная кираса",iron_leggings:"Железные поножи",iron_boots:"Железные ботинки",diamond_helmet:"Алмазный шлем",diamond_chestplate:"Алмазная кираса",diamond_leggings:"Алмазные поножи",diamond_boots:"Алмазные ботинки"};
const itemColors={feather:0xe9e2d4,chicken:0xd8a08a,egg:0xf4eee1,rabbit_hide:0xb18a6b,rabbit_meat:0xc87867,glass:0x9edce4,brick:0x9c5145,mossy_stone:0x657d55,bookshelf:0x94613b,gravel:0x898783,grass:0x68ad49,dirt:0x8b5a37,stone:0x888d90,wood:0x95602f,sand:0xd9c27a,snow:0xe8f2f5,leaf:0x3c8739,coal:0x333638,iron:0xd0b99a,copper:0xd97842,gold:0xf4cf42,diamond:0x55e5db,iron_ore:0xd0b99a,copper_ore:0xd97842,gold_ore:0xf4cf42,iron_ingot:0xd7dce0,copper_ingot:0xe58b54,gold_ingot:0xf4d45e,water:0x4cadd5,wool:0xf0eee5,mutton:0xc87867,beef:0xb65348,steak:0x8c452d,porkchop:0xd98b83,cooked_porkchop:0x98543a,rotten_flesh:0x78523e,flower_red:0xe34c62,flower_yellow:0xf3d34a,flower_blue:0x4b83db,tall_grass:0x5eaa42,planks:0xc18a50,stick:0x9b693d,crafting_table:0xc18a50,furnace:0x777d80,obsidian:0x30263e,netherrack:0x8b3834,flint_and_steel:0xb9c2c7,cooked_mutton:0x9b5534,wooden_pickaxe:0xb68a55,stone_pickaxe:0x9a9fa1,iron_pickaxe:0xd2d7da,diamond_pickaxe:0x55e5db};
const blockItems=["grass","dirt","stone","wood","sand","snow","leaf","coal","iron","copper","gold","diamond","obsidian","water","flower_red","flower_yellow","flower_blue","tall_grass","planks","crafting_table","furnace","glass","brick","mossy_stone","bookshelf","gravel"];let inventoryOrder=[];
function addItem(type,count=1){inventory[type]=(inventory[type]||0)+count;if(!hotbarSlots.includes(type)){const empty=hotbarSlots.indexOf(null);if(empty>=0)hotbarSlots[empty]=type}renderInventory();renderHotbar();renderCrafting()}
function eatSelected(){const food={mutton:{hunger:2,health:0,name:"сырая баранина"},beef:{hunger:3,health:0,name:"сырая говядина"},porkchop:{hunger:3,health:0,name:"сырая свинина"},cooked_mutton:{hunger:7,health:5,name:"жареная баранина"},steak:{hunger:8,health:5,name:"стейк"},cooked_porkchop:{hunger:8,health:5,name:"жареная свинина"},rotten_flesh:{hunger:4,health:0,name:"гнилая плоть"}}[selected];if(!started||mode!=="survival"||!food||(inventory[selected]||0)<=0){toast("Выбери готовую еду");return false}inventory[selected]--;if(inventory[selected]<=0)delete inventory[selected];player.hunger=Math.min(20,(player.hunger||0)+food.hunger);player.health=Math.min(20,player.health+food.health);renderInventory();renderHotbar();updateStats();save(true);sound("pickup");toast("Съедено: "+food.name);return true}
function dropSelected(){if(!started||!selected||(inventory[selected]||0)<=0){toast("Нечего выбрасывать");return false}const type=selected;inventory[type]--;if(inventory[type]<=0)delete inventory[type];const dx=-Math.sin(player.yaw),dz=-Math.cos(player.yaw),x=player.x+dx*.72,z=player.z+dz*.72;dropItem(type,1,x,player.y-.55,z,{vx:dx*4.6,vz:dz*4.6,vy:2.35,pickupLock:.55});renderInventory();renderHotbar();save(true);toast("Выброшено: "+(itemNames[type]||type));return true}
function armorSlot(t){return t.endsWith("_helmet")?"helmet":t.endsWith("_chestplate")?"chestplate":t.endsWith("_leggings")?"leggings":t.endsWith("_boots")?"boots":null}
function equipArmor(t){const s=armorSlot(t);if(!s)return false;if(armor[s])inventory[armor[s]]=(inventory[armor[s]]||0)+1;inventory[t]--;if(inventory[t]<=0)delete inventory[t];armor[s]=t;renderInventory();renderArmor();save(true);toast("Надето: "+itemNames[t]);return true}
function renderArmor(){const root=$("#armorSlots");if(!root)return;root.innerHTML="";for(const s of ["helmet","chestplate","leggings","boots"]){const b=document.createElement("button"),t=armor[s];b.className="armorSlot";b.innerHTML=(t?itemIcon(t):"—")+"<small>"+({helmet:"Шлем",chestplate:"Кираса",leggings:"Поножи",boots:"Ботинки"}[s])+"</small>";b.onclick=()=>{if(!armor[s])return;inventory[armor[s]]=(inventory[armor[s]]||0)+1;armor[s]=null;renderArmor();renderInventory();save(true)};root.appendChild(b)}}
function armorProtection(){return Object.values(armor).reduce((n,t)=>n+(t?(t.startsWith("diamond")?3:t.startsWith("iron")?2:1):0),0)}
function itemIcon(type){
 const colors={wooden:"#b88750",stone:"#aeb5b8",iron:"#e1e6e8",diamond:"#55e5db",gold:"#e6bd38"};
 const tier=type.startsWith("diamond")?"diamond":type.startsWith("iron")?"iron":type.startsWith("stone")?"stone":type.startsWith("gold")?"gold":"wooden";
 let art="";
 if(type.endsWith("_pickaxe"))art='<path d="M4 5L10 3L14 5L22 4L24 8L16 11L12 9L7 10Z" fill="'+colors[tier]+'" stroke="#263238" stroke-width="1.3"/><path d="M7 9L20 23" stroke="#986334" stroke-width="3.5" stroke-linecap="square"/>';
 else if(type.endsWith("_axe"))art='<path d="M5 3Q16 1 23 8L18 17L12 12L6 12Z" fill="'+colors[tier]+'" stroke="#263238" stroke-width="1.3"/><path d="M8 10L20 24" stroke="#986334" stroke-width="3.5"/>';
 else if(type.endsWith("_sword")){const c=tier==="diamond"?"#55e5db":tier==="iron"?"#dce5e9":tier==="stone"?"#9ca5aa":tier==="gold"?"#f1c83d":"#b88750";art='<path d="M5 21L19 4L24 2L21 11L9 23Z" fill="'+c+'" stroke="#263238" stroke-width="1.3"/><path d="M4 17L12 24" stroke="#986334" stroke-width="3.5"/><path d="M8 14L15 19" stroke="#d7e0e3" stroke-width="2"/>'}
 else if(type.endsWith("_shovel"))art='<path d="M6 5L20 22" stroke="#986334" stroke-width="3.5"/><path d="M3 3Q10 0 15 8L10 15Q3 12 3 3Z" fill="'+colors[tier]+'" stroke="#263238" stroke-width="1.3"/>';
 else if(type==="stick")art='<path d="M7 23L19 3" stroke="#986334" stroke-width="5"/><path d="M8 18L13 15" stroke="#d9ad76" stroke-width="1.5"/>';
 else if(type==="leather"||type.endsWith("_helmet")||type.endsWith("_chestplate")||type.endsWith("_leggings")||type.endsWith("_boots"))art='<path d="M4 7L12 3L21 6L23 20L15 24L5 19Z" fill="#98613d" stroke="#422d20" stroke-width="1.5"/><path d="M8 9L18 8L17 17L8 18Z" fill="#c28a5b"/>';
 else if(type.endsWith("_ingot"))art='<path d="M4 9L10 4L22 7L25 16L17 22L5 18Z" fill="'+(type.startsWith("gold")?"#e6bd38":type.startsWith("copper")?"#c97943":"#c8d0d4")+'" stroke="#38434a" stroke-width="1.4"/><path d="M8 9L19 11" stroke="#ffffff" stroke-width="2"/>';
 else if(type==="flint_and_steel")art='<path d="M7 4L13 22L9 24L4 7Z" fill="#aeb8bd" stroke="#263238"/><path d="M15 5L23 8L19 17L14 14Z" fill="#343a40"/>';
 else if(["mutton","cooked_mutton","beef","steak","porkchop","cooked_porkchop","rotten_flesh"].includes(type))art='<path d="M5 7Q10 2 16 7Q24 4 23 14Q22 23 12 22Q3 22 4 14Z" fill="'+(type==="steak"?"#8c452d":type==="cooked_porkchop"?"#98543a":type==="cooked_mutton"?"#99502f":type==="rotten_flesh"?"#76503c":type==="beef"?"#b65348":type==="porkchop"?"#d98b83":"#c87867")+'" stroke="#4b3029" stroke-width="1.3"/>';
 else if(type.endsWith("_spawn_egg"))art='<ellipse cx="13" cy="14" rx="8" ry="11" fill="'+(type.includes("zombie")?"#548a4d":type.includes("creeper")?"#60a34e":type.includes("cow")?"#6b4a32":"#e9e5d9")+'" stroke="#35443b" stroke-width="1.3"/><path d="M8 9L16 16" stroke="#ffffff" stroke-width="2"/>';
 else if(type==="egg")art='<ellipse cx="13" cy="14" rx="8" ry="11" fill="#f3eee1" stroke="#887d6a" stroke-width="1.5"/><path d="M8 9Q13 5 17 10" fill="none" stroke="#fff" stroke-width="2"/>';
  else if(type==="feather")art='<path d="M5 23Q8 5 22 3Q22 17 7 22Z" fill="#eee9dc" stroke="#6c665e" stroke-width="1.4"/><path d="M6 23L20 6M10 17L8 12M14 13L12 8M14 13L20 14" stroke="#a49b8b" stroke-width="1.2"/>';
  else if(type==="rabbit_hide")art='<path d="M8 22Q2 15 7 9L5 2L11 7Q16 3 19 8L24 5L21 13Q25 21 17 24Z" fill="#b18a6b" stroke="#594333" stroke-width="1.4"/>';
  else if(type==="chicken"||type==="rabbit_meat")art='<path d="M5 7Q10 2 16 7Q24 4 23 14Q22 23 12 22Q3 22 4 14Z" fill="'+(type==="chicken"?"#d8a08a":"#c87867")+'" stroke="#4b3029" stroke-width="1.3"/>';
  else if(type==="wool")art='<path d="M6 18Q1 13 7 9Q6 2 13 5Q19 0 21 8Q28 13 20 18Q17 25 11 21Z" fill="#eeeae0" stroke="#8b8b82" stroke-width="1.5"/>';
 else {const c=(itemColors[type]||0x999999).toString(16).padStart(6,"0");const color="#"+c;art='<path d="M13 2L24 8L13 14L2 8Z" fill="'+color+'" stroke="#27352c"/><path d="M2 8L13 14L13 26L2 20Z" fill="'+color+'" stroke="#27352c"/><path d="M24 8L13 14L13 26L24 20Z" fill="'+color+'" stroke="#27352c"/>'}
 return '<svg class="itemToolIcon itemBlockIcon" viewBox="0 0 26 28" aria-hidden="true">'+art+'</svg>';
}
const spawnEggs={skeleton_spawn_egg:"яйцо призыва скелета",sheep_spawn_egg:"яйцо призыва овцы",cow_spawn_egg:"яйцо призыва коровы",pig_spawn_egg:"яйцо призыва свиньи",zombie_spawn_egg:"яйцо призыва зомби",creeper_spawn_egg:"яйцо призыва крипера"};
const creativeTabs={blocks:["grass","dirt","stone","wood","sand","snow","leaf","coal","iron","copper","gold","diamond","obsidian","water","planks","crafting_table","furnace"],decor:["flower_red","flower_yellow","flower_blue","tall_grass"],items:["flint_and_steel","stick","diamond_axe","iron_ingot","copper_ingot","gold_ingot","wool","leather","mutton","beef","steak","porkchop","cooked_mutton","cooked_porkchop","wooden_pickaxe","stone_pickaxe","iron_pickaxe","diamond_pickaxe","wooden_axe","stone_axe","iron_axe","wooden_sword","stone_sword","iron_sword","diamond_sword","wooden_shovel","stone_shovel","iron_shovel","leather_helmet","leather_chestplate","leather_leggings","leather_boots","iron_helmet","iron_chestplate","iron_leggings","iron_boots","diamond_helmet","diamond_chestplate","diamond_leggings","diamond_boots"],eggs:Object.keys(spawnEggs)};
let creativeTab="blocks",creativeTouchPending=null;
function renderCreativeCatalog(){
 const root=$("#creativeCatalog");if(!root)return;root.innerHTML="";
 if(mode!=="creative"){root.classList.add("hidden");return}
 root.classList.remove("hidden");
 const tabs=[["blocks","Блоки"],["decor","Декор"],["items","Предметы"],["eggs","Яйца призыва"]];
 const bar=document.createElement("div");bar.className="creativeTabs";
 for(const [id,label] of tabs){const b=document.createElement("button");b.textContent=label;b.className=id===creativeTab?"active":"";b.onclick=()=>{creativeTab=id;renderCreativeCatalog()};bar.appendChild(b)}
 root.appendChild(bar);
 const list=document.createElement("div");list.className="creativeItems";
 for(const type of creativeTabs[creativeTab]){
  const b=document.createElement("button");b.className="creativeItem";b.title=spawnEggs[type]||itemNames[type]||type;
  b.innerHTML=itemIcon(type)+"<span>"+(spawnEggs[type]||itemNames[type]||type)+"</span>";
  b.onpointerdown=e=>{e.stopPropagation();draggedFrom=-1;draggedCreative=true;
   if(e.pointerType==="touch"){
    creativeTouchPending={type,startY:e.clientY,lastY:e.clientY,list,dragged:false};
    creativeTouchPending.timer=setTimeout(()=>{if(creativeTouchPending){draggedType=type;creativeTouchPending.dragged=true;showDragGhost(type,e.clientX,e.clientY)}},260);
   }else{e.preventDefault();draggedType=type;showDragGhost(type,e.clientX,e.clientY)}
  };
  list.appendChild(b);
 }
 root.appendChild(list);
}
function renderInventory(){const grid=$("#inventoryGrid");if(!grid)return;grid.innerHTML="";const available=Object.keys(inventory).filter(k=>(inventory[k]||0)>0);inventoryOrder=Array.isArray(inventoryOrder)?inventoryOrder.slice(0,27):[];while(inventoryOrder.length<27)inventoryOrder.push(null);const used=new Set();for(let i=0;i<27;i++){const k=inventoryOrder[i];if(!available.includes(k)||used.has(k))inventoryOrder[i]=null;else used.add(k)}for(const k of available)if(!used.has(k)){const empty=inventoryOrder.indexOf(null);if(empty>=0){inventoryOrder[empty]=k;used.add(k)}}for(let i=0;i<27;i++){const type=inventoryOrder[i],count=type?inventory[type]:0,slot=document.createElement("button");slot.className="invSlot";slot.dataset.invIndex=String(i);if(type){slot.dataset.item=type;slot.title=itemNames[type]||type;slot.setAttribute("aria-label",(itemNames[type]||type)+", "+count);slot.innerHTML=itemIcon(type)+"<b>"+count+"</b>";slot.onpointerdown=e=>{e.preventDefault();e.stopPropagation();draggedType=type;draggedFrom=i;slot.classList.add("dragging");showDragGhost(type,e.clientX,e.clientY);slot.setPointerCapture?.(e.pointerId)};slot.onclick=()=>{if(draggedFrom!==-1)return;if(armorSlot(type)){equipArmor(type);return}if(["mutton","beef","porkchop","cooked_mutton","steak","cooked_porkchop","rotten_flesh"].includes(type)&&mode==="survival"){selected=type;renderHotbar();eatSelected();return}if(blockItems.includes(type)||["mutton","beef","porkchop","cooked_mutton","steak","cooked_porkchop","rotten_flesh"].includes(type)||type.endsWith("_pickaxe")||type.endsWith("_axe")||type.endsWith("_sword")||type.endsWith("_shovel")){selected=type;renderHotbar();toast("Выбрано: "+itemNames[type])}}}else slot.classList.add("empty");grid.appendChild(slot)}$("#inventoryCount").textContent=mode==="creative"?"Творческий каталог":available.length+" / 27";renderCrafting();renderArmor();renderCreativeCatalog()}
function renderHotbar(){while(hotbarSlots.length<9)hotbarSlots.push(null);hotbarSlots=hotbarSlots.slice(0,9).map(t=>t&&(inventory[t]||0)>0?t:null);if(selected&&(inventory[selected]||0)<=0)selected=null;updateHeldItem();const buttons=$("#hotbar").querySelectorAll("button[data-slot]");buttons.forEach((b,i)=>{const type=hotbarSlots[i];b.dataset.block=type||"";b.innerHTML=type?itemIcon(type)+`<b class="hotbarCount">${inventory[type]||0}</b>`:`<span class="hotbarEmpty">—</span>`;b.title=type?(itemNames[type]||type):"Пустой слот";b.classList.toggle("selected",!!type&&type===selected);b.onclick=()=>{if(!type)return;selected=type;renderHotbar();save(true)}})}
let dragGhost=null;function showDragGhost(type,x,y){if(!dragGhost){dragGhost=document.createElement("div");dragGhost.id="dragGhost";document.body.appendChild(dragGhost)}dragGhost.innerHTML=itemIcon(type)+"<span>"+(itemNames[type]||type)+"</span>";dragGhost.style.left=x+"px";dragGhost.style.top=y+"px";dragGhost.style.display="flex";dragGhost.classList.add("active")}function moveDragGhost(x,y){if(dragGhost&&draggedType){dragGhost.style.left=x+"px";dragGhost.style.top=y+"px"}}function hideDragGhost(){if(dragGhost){dragGhost.style.display="none";dragGhost.classList.remove("active")}}
document.addEventListener("pointermove",e=>{
 if(creativeTouchPending&&!creativeTouchPending.dragged){
  const dy=e.clientY-creativeTouchPending.lastY;creativeTouchPending.lastY=e.clientY;
  if(Math.abs(e.clientY-creativeTouchPending.startY)>5){clearTimeout(creativeTouchPending.timer);creativeTouchPending.list.scrollTop-=dy;e.preventDefault()}
 }
 if(draggedType){e.preventDefault();moveDragGhost(e.clientX,e.clientY)}
},{passive:false});
document.addEventListener("pointercancel",()=>{if(creativeTouchPending)clearTimeout(creativeTouchPending.timer);creativeTouchPending=null;draggedType=null;draggedFrom=-1;draggedCreative=false;hideDragGhost();document.querySelectorAll(".invSlot.dragging").forEach(el=>el.classList.remove("dragging"))});
document.addEventListener("pointerup",e=>{if(creativeTouchPending){clearTimeout(creativeTouchPending.timer);creativeTouchPending=null}if(!draggedType){draggedCreative=false;return}if(draggedType){const under=document.elementFromPoint(e.clientX,e.clientY),invTarget=under&&under.closest&&under.closest("#inventoryGrid .invSlot"),barTarget=under&&under.closest&&under.closest("#hotbar button[data-slot]");if(invTarget){const to=Number(invTarget.dataset.invIndex),from=draggedFrom;if(draggedCreative&&to>=0&&to<27){inventory[draggedType]=(inventory[draggedType]||0)+64;while(inventoryOrder.length<27)inventoryOrder.push(null);inventoryOrder[to]=draggedType;renderInventory();renderHotbar();save(true);toast("Предмет добавлен в инвентарь")}else if(!draggedCreative&&from>=0&&to>=0&&to<27&&from!==to){while(inventoryOrder.length<27)inventoryOrder.push(null);const other=inventoryOrder[to];inventoryOrder[to]=draggedType;inventoryOrder[from]=other||null;renderInventory();save(true);toast("Предмет перемещён")}}else if(barTarget){const index=Number(barTarget.dataset.slot);if(Number.isInteger(index)&&index>=0&&index<9){if(draggedCreative)inventory[draggedType]=(inventory[draggedType]||0)+64;hotbarSlots[index]=draggedType;selected=draggedType;renderInventory();renderHotbar();save(true);toast("Предмет помещён в быстрый слот")}}draggedType=null;draggedFrom=-1;draggedCreative=false;hideDragGhost();document.querySelectorAll(".invSlot.dragging").forEach(el=>el.classList.remove("dragging"))}});
function nearbyBlock(type,radius=4){for(const [k,t] of world){if(t!==type)continue;const [x,y,z]=k.split(",").map(Number);if(Math.hypot(x-player.x,y-(player.y-1),z-player.z)<=radius)return true}return false}
function renderCrafting(){
 const root=$("#craftingList");if(!root)return;
 const station=activeStation||(nearbyBlock("furnace")?"furnace":nearbyBlock("crafting_table")?"crafting_table":null);
 root.innerHTML="<div class=\"craftWorkbench\"><div class=\"craftGrid\" aria-label=\"Сетка крафта 2 на 2\">"+Array.from({length:4},(_,i)=>"<div class=\"craftCell\" data-craft-cell=\""+i+"\"></div>").join("")+"</div><div class=\"craftArrow\">➜</div><div class=\"craftResult\" id=\"craftResult\">?</div></div><div class=\"craftRecipes\"></div>";const recipeList=root.querySelector(".craftRecipes");const preview=(needs,out)=>{root.querySelectorAll(".craftCell").forEach((cell,i)=>{const item=Object.keys(needs)[i];cell.innerHTML=item?itemIcon(item)+"<b>"+needs[item]+"</b>":""});root.querySelector("#craftResult").innerHTML=itemIcon(out)};
 const addRecipe=(name,needs,out,count=1)=>{
  if(!root.dataset.previewed){preview(needs,out);root.dataset.previewed="1"}
  const b=document.createElement("button");b.className="craftRecipe";
  const cost=Object.entries(needs).map(([k,v])=>(itemNames[k]||k)+" ×"+v).join(" + ");
  b.innerHTML="<span>"+name+"</span><small>"+cost+"</small>";
  b.disabled=!Object.entries(needs).every(([k,v])=>(inventory[k]||0)>=v);
  b.onclick=()=>{preview(needs,out);if(!Object.entries(needs).every(([k,v])=>(inventory[k]||0)>=v))return;
   for(const [k,v] of Object.entries(needs)){inventory[k]-=v;if(inventory[k]<=0)delete inventory[k]}
   inventory[out]=(inventory[out]||0)+count;renderInventory();renderCrafting();save(true);toast("Создано: "+name)};
  recipeList.appendChild(b);
 };
 if(station==="furnace"){
  root.insertAdjacentHTML("afterbegin","<strong>Печь · готовка и плавка</strong>");
  addRecipe("Жареная баранина",{mutton:1,coal:1},"cooked_mutton");addRecipe("Стейк",{beef:1,coal:1},"steak");addRecipe("Жареная свинина",{porkchop:1,coal:1},"cooked_porkchop");
  for(const r of [{name:"Железный слиток",ore:"iron_ore",out:"iron_ingot"},{name:"Медный слиток",ore:"copper_ore",out:"copper_ingot"},{name:"Золотой слиток",ore:"gold_ore",out:"gold_ingot"}])addRecipe(r.name,{[r.ore]:1,coal:1},r.out);
  return;
 }
 root.insertAdjacentHTML("afterbegin","<strong>"+(station==="crafting_table"?"Верстак · создание предметов":"Крафт")+"</strong>");
 addRecipe("Доски ×4",{wood:1},"planks",4);addRecipe("Палки ×4",{planks:2},"stick",4);addRecipe("Верстак",{planks:4},"crafting_table");addRecipe("Печь",{stone:8},"furnace");addRecipe("Огниво",{iron_ingot:1,stone:1},"flint_and_steel");
 if(station==="crafting_table")for(const r of [
{name:"Деревянная кирка",needs:{planks:3,stick:2},out:"wooden_pickaxe"},{name:"Каменная кирка",needs:{stone:3,stick:2},out:"stone_pickaxe"},{name:"Железная кирка",needs:{iron_ingot:3,stick:2},out:"iron_pickaxe"},{name:"Алмазная кирка",needs:{diamond:3,stick:2},out:"diamond_pickaxe"},
...["wooden","stone","iron"].flatMap(t=>{const m=t==="wooden"?"planks":t==="stone"?"stone":"iron_ingot";return [{name:t+" топор",needs:{[m]:3,stick:2},out:t+"_axe"},{name:t+" меч",needs:{[m]:2,stick:1},out:t+"_sword"},{name:t+" лопата",needs:{[m]:1,stick:2},out:t+"_shovel"}]}),{name:"Алмазный меч",needs:{diamond:2,stick:1},out:"diamond_sword"},{name:"Алмазный топор",needs:{diamond:3,stick:2},out:"diamond_axe"},
...["leather","iron","diamond"].flatMap(t=>{const m=t==="leather"?"leather":t==="iron"?"iron_ingot":"diamond";return [{name:t+" шлем",needs:{[m]:5},out:t+"_helmet"},{name:t+" кираса",needs:{[m]:8},out:t+"_chestplate"},{name:t+" поножи",needs:{[m]:7},out:t+"_leggings"},{name:t+" ботинки",needs:{[m]:4},out:t+"_boots"}]})
])addRecipe(r.name,r.needs,r.out);
}
function interactBlock(){
 if(!started||mode==="spectator")return false;
 const h=aim();if(!h||h.instanceId==null)return false;
 const k=h.object.userData.keys[h.instanceId],type=k&&world.get(k);
 if(type!=="crafting_table"&&type!=="furnace")return false;
 if(Math.hypot(...k.split(",").map(Number).map((v,i)=>v-[player.x,player.y-1,player.z][i]))>5.2)return false;
 toggleInventory(true,type);toast(type==="crafting_table"?"Верстак открыт — выбери рецепт":"Печь открыта — готовь еду и плавь руду");return true;
}
function toggleInventory(force,station=null){const panel=$("#inventoryPanel");if(!panel)return;const open=typeof force==="boolean"?force:panel.classList.contains("hidden");if(open){if(document.pointerLockElement)document.exitPointerLock?.()}else if(started&&!isTouchDevice){renderer.domElement.requestPointerLock?.()}panel.classList.toggle("hidden",!open);panel.classList.toggle("stationPanel",open&&!!station);activeStation=open?station:null;if(open)renderInventory()}
function createItemModel(type,scale=1){
 const g=new THREE.Group(),mat=(c)=>new THREE.MeshLambertMaterial({color:c}),wood=mat(0x986334),darkWood=mat(0x65401f),leather=mat(0x8b5936),iron=mat(0xc8d0d4),stone=mat(0x92999c),gold=mat(0xe4b92f),diamond=mat(0x42d9d0),head=type.startsWith("diamond")?diamond:type.startsWith("iron")?iron:type.startsWith("gold")?gold:type.startsWith("stone")?stone:wood;
 const add=(geo,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.z=rz;o.castShadow=true;g.add(o);return o};
 const tool=/_((pickaxe)|(axe)|(shovel)|(sword))$/.test(type);
 if(tool){
  add(new THREE.BoxGeometry(.075,.62,.075),wood,0,-.04,0,-.32);
  if(type.endsWith("_pickaxe")){
   add(new THREE.BoxGeometry(.58,.13,.13),head,0,.25,0,-.32);
   add(new THREE.BoxGeometry(.16,.13,.13),head,-.25,.20,0,-.32);
  }else if(type.endsWith("_axe")){
   add(new THREE.BoxGeometry(.25,.34,.15),head,-.16,.20,0,-.32);
   add(new THREE.BoxGeometry(.13,.22,.15),head,-.29,.18,0,-.32);
  }else if(type.endsWith("_shovel")){
   add(new THREE.BoxGeometry(.19,.25,.12),head,0,.34,0,-.32);
   add(new THREE.BoxGeometry(.13,.11,.12),head,0,.43,0,-.32);
  }else{
   add(new THREE.BoxGeometry(.09,.48,.055),head,0,.43,0,-.32);
   add(new THREE.BoxGeometry(.28,.07,.09),gold,0,.13,0,-.32);
   add(new THREE.BoxGeometry(.13,.16,.075),wood,0,.02,0,-.32);
  }
 }else if(type==="stick"){
  add(new THREE.BoxGeometry(.085,.65,.085),wood,0,0,0,-.2);
  add(new THREE.BoxGeometry(.055,.22,.055),darkWood,.02,.16,.045,-.2);
 }else if(type==="leather"){
  add(new THREE.BoxGeometry(.38,.28,.055),leather,0,0,0,.12);
  add(new THREE.BoxGeometry(.27,.12,.06),mat(0x6f4329),.03,-.13,.005,-.2);
 }else if(type.endsWith("_ingot")){
  const c=type.startsWith("diamond")?0x42d9d0:type.startsWith("gold")?0xe4b92f:type.startsWith("copper")?0xc97943:0xc8d0d4;
  add(new THREE.BoxGeometry(.38,.17,.22),mat(c),0,0,0,.12);
  add(new THREE.BoxGeometry(.29,.045,.18),mat(0xffffff),0,.07,.015,.12);
 }else if(["mutton","cooked_mutton","beef","steak","porkchop","cooked_porkchop","rotten_flesh"].includes(type)){
  add(new THREE.BoxGeometry(.31,.22,.19),mat(type==="steak"?0x8c452d:type==="cooked_porkchop"?0x98543a:type==="cooked_mutton"?0x96502e:type==="rotten_flesh"?0x76503c:type==="beef"?0xb65348:type==="porkchop"?0xd98b83:0xc87867),0,0,0,.35);
  add(new THREE.SphereGeometry(.12,8,6),mat(type==="steak"?0xb86c3d:type==="cooked_porkchop"?0xb86c3d:type==="cooked_mutton"?0xb86c3d:type==="beef"?0x8e3f39:type==="porkchop"?0xf0b0a4:0xd88b78),.12,.05,.02);
 }else if(type.startsWith("sheep_")||type.endsWith("_spawn_egg")){
  add(new THREE.SphereGeometry(.19,10,8),mat(type.includes("zombie")?0x4d8b4a:type.includes("creeper")?0x4b9a49:type.includes("cow")?0x6b4a32:0xe8e2c9),0,0,0);
 }else if(type==="flint_and_steel"){
  add(new THREE.BoxGeometry(.12,.4,.09),iron,-.08,0,0,-.3);add(new THREE.BoxGeometry(.19,.11,.1),mat(0x30363a),.06,.14,0,-.3);
 }else if(type==="wool"){
  for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)add(new THREE.BoxGeometry(.17,.17,.17),mat(0xeeeae0),x*.12,y*.12,0);
 }else if(type==="grass"||type==="dirt"||type==="stone"||type==="wood"||type==="sand"||type==="snow"||type==="leaf"||type==="obsidian"||type==="netherrack"||type==="planks"||type==="coal"||type==="iron"||type==="copper"||type==="gold"||type==="diamond"){
  const color=itemColors[type]||0x999999;add(new THREE.BoxGeometry(.34,.34,.34),mat(color),0,0,0);
  if(["coal","iron","copper","gold","diamond"].includes(type)){for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.065,.065,.025),mat(type==="diamond"?0x6ffff0:type==="gold"?0xffdf59:type==="copper"?0xf09a62:0xe4d4bd),(i%2-.5)*.18,(Math.floor(i/2)-.5)*.18,.18)}
 }else{
  const color=itemColors[type]||0x999999;add(new THREE.BoxGeometry(.28,.28,.28),mat(color),0,0,0);
 }
 g.scale.setScalar(scale);return g;
}
function dropItem(type,count,x,y,z,launch=null){for(let i=0;i<Math.min(count,8);i++){const g=new THREE.Group(),visual=createItemModel(type,.62);g.add(visual);g.rotation.set(Math.random()*.5,Math.random()*Math.PI,Math.random()*.5);g.position.set(x+(launch?0:(Math.random()-.5)*.55),y+.38+i*.035,z+(launch?0:(Math.random()-.5)*.55));scene.add(g);drops.push({type,group:g,phase:Math.random()*6,vy:launch?.vy||0,vx:launch?.vx||0,vz:launch?.vz||0,pickupLock:launch?.pickupLock||0,grounded:false})}}
function updateDrops(dt){for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.pickupLock=Math.max(0,(d.pickupLock||0)-dt);d.group.rotation.y+=dt*1.2;d.group.position.x+=(d.vx||0)*dt;d.group.position.z+=(d.vz||0)*dt;d.vx=(d.vx||0)*Math.pow(.12,dt);d.vz=(d.vz||0)*Math.pow(.12,dt);const gx=Math.round(d.group.position.x),gz=Math.round(d.group.position.z);if(d.grounded){const support=surfaceAt(gx,gz,Math.floor(d.group.position.y-.25)),newGround=support+.62;if(newGround<d.group.position.y-.14){d.grounded=false;d.vy=0}}if(!d.grounded){const previousY=d.group.position.y;d.vy-=14*dt;d.group.position.y+=d.vy*dt;const ground=surfaceAt(gx,gz,Math.floor(previousY+.39))+.62;if(d.group.position.y<=ground){d.group.position.y=ground;d.vy=0;d.grounded=true}}else{d.phase+=dt*3;d.group.position.y+=Math.sin(d.phase)*dt*.035}const dx=player.x-d.group.position.x,dy=player.y-.8-d.group.position.y,dz=player.z-d.group.position.z;if(d.pickupLock<=0&&Math.hypot(dx,dz)<1.25&&Math.abs(dy)<2){addItem(d.type,1);scene.remove(d.group);drops.splice(i,1);sound("pickup");toast("+1 "+(itemNames[d.type]||d.type))}}}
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
   wood:{filter:"bandpass",freq:520,duration:.24,volume:.052,tone:115},
   leaf:{filter:"highpass",freq:2200,duration:.14,volume:.025,tone:0}
  };
  if(kind==="break"||kind==="place"||kind==="step"){
   const p=profiles[material]||profiles.dirt;
   const scale=kind==="step"?.58:kind==="place"?.72:1;
   if(material==="wood"&&kind==="break"){
    noise(.28,"lowpass",780,.085);noise(.16,"bandpass",1450,.045);
    tone(92,.22,"triangle",.065,48);tone(178,.13,"sawtooth",.025,82);tone(310,.08,"sine",.012,190);
   }else if(material==="wood"&&kind==="place"){
    noise(.12,"lowpass",430,.045);tone(125,.13,"triangle",.035,78);
   }else{
    noise(p.duration,p.filter,p.freq,p.volume*scale);
    if(p.tone)tone(p.tone,kind==="step"?.065:.09,"triangle",.025*scale,p.tone*.62);
    if(kind==="place")tone(p.tone||240,.085,"triangle",.018,(p.tone||240)*1.25);
   }
  }else if(kind==="hit"){
   tone(118,.12,"sine",.055,62);noise(.065,"lowpass",330,.035);
  }else if(kind==="mob_hit"){
   if(material==="sheep"){tone(520,.10,"triangle",.045,390);tone(390,.16,"sine",.035,300);noise(.07,"bandpass",1250,.018)}
   else if(material==="cow"){tone(145,.24,"sawtooth",.055,92);tone(205,.20,"triangle",.035,120);noise(.10,"lowpass",420,.025)}
   else if(material==="pig"){tone(330,.07,"square",.035,250);tone(245,.12,"sawtooth",.04,180);noise(.05,"bandpass",900,.018)}
   else if(material==="zombie"){tone(105,.25,"sawtooth",.055,58);noise(.16,"bandpass",480,.035)}
   else if(material==="creeper"){tone(190,.09,"triangle",.04,85);noise(.08,"lowpass",260,.03)}
   else{tone(160,.12,"sine",.04,75)}
  }else if(kind==="fuse"){
   noise(.30,"bandpass",1850,.085);tone(1080,.15,"sawtooth",.04,410);noise(.12,"highpass",2900,.035);
  }else if(kind==="boom"){
   noise(.72,"lowpass",145,.24);tone(72,.52,"sine",.12,28);noise(.32,"highpass",1250,.09);tone(155,.25,"triangle",.07,42);tone(44,.6,"sawtooth",.035,24);
  }else if(kind==="jump"){
   tone(260,.12,"sine",.035,430);
  }else if(kind==="pickup"){
   tone(680,.07,"sine",.025,920);tone(920,.09,"sine",.018,1120);
  }else if(kind==="animal"||kind==="sheep"){
   if(material==="cow"){tone(118,.48,"sawtooth",.055,82);tone(236,.42,"triangle",.028,155);tone(354,.34,"sine",.012,230);noise(.28,"lowpass",520,.022)}
   else if(material==="pig"){tone(390,.10,"sawtooth",.035,270);tone(285,.15,"triangle",.045,185);tone(520,.07,"sine",.012,390);noise(.10,"bandpass",1050,.024)}
   else if(material==="sheep"){tone(510,.18,"sawtooth",.026,430);tone(690,.28,"triangle",.034,380);tone(1020,.12,"sine",.012,650);noise(.12,"bandpass",1450,.018)}
   else if(material==="zombie"){tone(95,.42,"sawtooth",.05,58);tone(142,.32,"triangle",.022,80);noise(.2,"bandpass",430,.04)}
   else if(material==="creeper"){tone(165,.20,"triangle",.025,70);noise(.14,"lowpass",290,.025)}
   else tone(240,.12,"triangle",.025,120);
  }
 }catch{}
}
let ambientMusicStarted=false,ambientMusicTimer=null;
function startAmbientMusic(){
 if(ambientMusicStarted)return;
 try{
  audioCtx ||= new (window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==="suspended")audioCtx.resume();
  const master=audioCtx.createGain();master.gain.value=.145;master.connect(audioCtx.destination);
  const melody=[0,4,7,12,7,4,2,null, 4,7,11,14,11,7,4,null, 9,12,16,19,16,12,9,null, 5,9,12,17,12,9,5,null];
  const roots=[130.81,98,110,87.31],chords=[[261.63,329.63,392],[196,246.94,293.66],[220,261.63,329.63],[174.61,220,261.63]];
  const base=392,beat=.46;let step=0,nextTime=audioCtx.currentTime+.12;
  function pluck(freq,when,duration,volume,wave="sine"){
   const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),filter=audioCtx.createBiquadFilter();
   osc.type=wave;osc.frequency.setValueAtTime(freq,when);osc.frequency.exponentialRampToValueAtTime(freq*.985,when+duration);
   filter.type="lowpass";filter.frequency.setValueAtTime(2600,when);filter.frequency.exponentialRampToValueAtTime(850,when+duration);
   gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(volume,when+.012);gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
   osc.connect(filter);filter.connect(gain);gain.connect(master);osc.start(when);osc.stop(when+duration+.03);
  }
  function schedule(){
   while(nextTime<audioCtx.currentTime+.18){
    const bar=Math.floor(step/8)%4,beatInBar=step%8,n=melody[step%melody.length];
    if(n!==null){const scale=[0,2,4,7,9,12,14,16,19,21,24];const pitch=base*Math.pow(2,scale[n%scale.length]/12);pluck(pitch,nextTime,.58,beatInBar===0?.052:.036,"sine");if(beatInBar===2||beatInBar===6)pluck(pitch*2,nextTime+.025,.30,.010,"sine")}
    if(beatInBar===0){pluck(roots[bar],nextTime,1.05,.032,"sine");chords[bar].forEach((f,i)=>pluck(f,nextTime+.015,.95,.009,"sine"))}
    if(beatInBar===4)pluck(roots[bar]*2,nextTime,.40,.014,"sine");
    nextTime+=beat;step++;
   }
  }
  schedule();ambientMusicTimer=setInterval(schedule,70);ambientMusicStarted=true;
 }catch{}
}
function updateStats(){
 const underwater=mode==="survival"&&waterAtPlayer()!==null;
 $("#stats").textContent=mode==="creative"?"∞":mode==="spectator"?"👁":`♥ ${player.health} · 🍗 ${player.hunger??20}`;
 const air=$("#airbar");if(air){air.innerHTML=Array.from({length:10},(_,i)=>`<span class="${underwater&&i<Math.ceil((player.air??10))?"full":"empty"}">●</span>`).join("");air.classList.toggle("active",underwater)}
 const bar=$("#healthbar");
 if(bar){bar.innerHTML=Array.from({length:10},(_,i)=>{const value=player.health-i*2;return `<span class="${value>=2?"full":value===1?"half":"empty"}">♥</span>`}).join("");bar.classList.toggle("creative",mode==="creative"||mode==="spectator")}
 const food=$("#hungerbar");
 if(food){const hunger=player.hunger??20;food.innerHTML=Array.from({length:10},(_,i)=>`<span class="${hunger>=i*2+2?"full":hunger>i*2?"half":"empty"}">🍗</span>`).join("");food.classList.toggle("creative",mode==="creative"||mode==="spectator")}
 $("#modeLabel").textContent=mode==="creative"?"ТВОРЧЕСКИЙ РЕЖИМ":mode==="spectator"?"РЕЖИМ НАБЛЮДАТЕЛЯ":"ВЫЖИВАНИЕ";
}
let activeWorldKey="blockworld7-save";
const WORLD_INDEX_KEY="blockworld-world-index";
function readWorldIndex(){try{return JSON.parse(localStorage.getItem(WORLD_INDEX_KEY)||"[]")}catch{return []}}
function writeWorldIndex(list){try{localStorage.setItem(WORLD_INDEX_KEY,JSON.stringify(list))}catch{}}
function migrateOldWorld(){const list=readWorldIndex();if(!list.length){const old=localStorage.getItem("blockworld7-save");if(old){const key="blockworld7-save";list.push({key,name:"Старый мир",updated:Date.now()});writeWorldIndex(list);activeWorldKey=key}}}
function save(quiet=false){try{const data={mode,player,inventory,armor,seed:worldSeed,clock:worldClock,chunks:[...loadedChunks,...pendingChunkSet],hotbarSlots,inventoryOrder};if(legacyWorld)data.blocks=[...world.entries()];else data.edits=[...editedBlocks.entries()];localStorage.setItem(activeWorldKey,JSON.stringify(data));const list=readWorldIndex(),item=list.find(w=>w.key===activeWorldKey);if(item)item.updated=Date.now();else list.push({key:activeWorldKey,name:pendingWorldName||"Мой мир",updated:Date.now()});writeWorldIndex(list);if(!quiet)toast("Мир сохранён")}catch{if(!quiet)toast("Не удалось сохранить: не хватает места")}}
function load(){try{const d=JSON.parse(localStorage.getItem(activeWorldKey)||localStorage.getItem("blockworld7-save"));if(!d)return false;world.clear();loadedChunks.clear();editedBlocks.clear();fallingSand.clear();surfaceCache.clear();pendingChunks.length=0;pendingChunkSet.clear();pendingWorldEdits.clear();pendingMeshCenters.length=0;pendingMeshChunkCounts.clear();activeChunkJob=null;chunksSinceMesh=0;worldSeed=d.seed||worldSeed||1;worldClock=Number.isFinite(d.clock)?d.clock:45;if(Array.isArray(d.edits)){legacyWorld=false;for(const [k,t] of d.edits){pendingWorldEdits.set(k,t);editedBlocks.set(k,t)}const px=Math.floor((d.player?.x||0)/CHUNK_SIZE),pz=Math.floor((d.player?.z||0)/CHUNK_SIZE);generateChunk(px,pz)}else{legacyWorld=true;for(const [k,t] of d.blocks||[]){world.set(k,t);if(t==="sand")fallingSand.add(k);if(t!=="leaf"){const [x,,z]=k.split(",").map(Number);loadedChunks.add(chunkKey(Math.floor(x/CHUNK_SIZE),Math.floor(z/CHUNK_SIZE)))}}for(const id of d.chunks||[])loadedChunks.add(id)}Object.assign(player,d.player||{});player.hunger=Number.isFinite(player.hunger)?Math.max(0,Math.min(20,player.hunger)):20;inventory=d.inventory||{};armor=d.armor||{helmet:null,chestplate:null,leggings:null,boots:null};hotbarSlots=(Array.isArray(d.hotbarSlots)&&d.hotbarSlots.length===9?d.hotbarSlots:[...(Array.isArray(d.hotbarSlots)?d.hotbarSlots:[]),...Array(9).fill(null)].slice(0,9)).map(type=>type&&(inventory[type]||0)>0?type:null);selected=hotbarSlots.find(Boolean)||null;inventoryOrder=Array.isArray(d.inventoryOrder)?d.inventoryOrder:[];mode=d.mode||"survival";renderInventory();renderHotbar();return true}catch{return false}}
function mobPixelTexture(type,part){
 const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");
 const palettes={skeleton:["#d8d4c5","#77766e","#f0eadb"],zombie:["#4d9850","#344c9b","#2e6338"],creeper:["#4a994b","#347b3c","#285f32"],cow:["#f0eee5","#252525","#d6d2c7"],pig:["#e99b9b","#c8787e","#f2b4ad"],sheep:["#e8e5d9","#b8b4aa","#f6f2e8"],chicken:["#eee8d7","#c7bca2","#fff9ed"],rabbit:["#b99b7d","#6c5544","#e8d8c6"],villager:["#b98b65","#49352b","#e1b99a"]};
 const p=palettes[type]||palettes.sheep,base=part==="dark"?p[1]:part==="face"?p[2]:p[0];let seed=type.length*157+part.length*79;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)],b=rgb(base),q=rgb(p[part==="dark"?2:1]);
 for(let yy=0;yy<32;yy++)for(let xx=0;xx<32;xx++){const n=rnd(),t=n>.88?.34:n>.65?.2:n>.4?.1:0;x.fillStyle="#"+b.map((v,i)=>Math.round(v*(1-t)+q[i]*t).toString(16).padStart(2,"0")).join("");x.fillRect(xx,yy,1,1)}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.NearestFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;tex.generateMipmaps=true;return tex;
}
function makeMob(type,x,z,spawnFloorY=null){
 const g=new THREE.Group(),skeleton=type==="skeleton",zombie=type==="zombie",creeper=type==="creeper",cow=type==="cow",pig=type==="pig",sheep=type==="sheep",chicken=type==="chicken",rabbit=type==="rabbit",villager=type==="villager";
 const skin=new THREE.MeshLambertMaterial({map:mobPixelTexture(type,"skin"),color:0xffffff});
 const dark=new THREE.MeshLambertMaterial({map:mobPixelTexture(type,"dark"),color:0xffffff});
 const face=new THREE.MeshLambertMaterial({map:mobPixelTexture(type,"face"),color:0xffffff}),legs=[];
 const part=(w,h,d,mat,x,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);g.add(m);return m};
 if(skeleton){
  const bone=new THREE.MeshLambertMaterial({color:0xd9d4c4}),shade=new THREE.MeshLambertMaterial({color:0x817d72}),eye=new THREE.MeshBasicMaterial({color:0x181714});
  part(.38,.55,.25,bone,0,.83,0);part(.34,.42,.34,bone,0,1.42,0);
  for(const side of [-1,1]){part(.07,.08,.03,eye,side*.095,1.48,.18);part(.06,.12,.07,shade,side*.13,1.25,.15);const arm=part(.10,.62,.11,bone,side*.31,.91,.02);arm.rotation.z=side*.25}
  for(let y=.58;y<1.08;y+=.13)part(.44,.045,.28,shade,0,y,0);
  for(const side of [-1,1]){const leg=new THREE.Group();leg.position.set(side*.12,.47,0);const shin=part(.11,.52,.12,bone,side*.12,.22,0);legs.push(shin);part(.14,.08,.18,shade,side*.12,-.03,.035)}
  const bow=new THREE.Group();bow.position.set(-.48,1.0,.12);
  const curve=new THREE.Mesh(new THREE.TorusGeometry(.31,.025,5,14,Math.PI*1.25),new THREE.MeshLambertMaterial({color:0x8a572d}));
  curve.rotation.z=-Math.PI*.62;bow.add(curve);
  const stringGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(.16,.25,.01),new THREE.Vector3(-.10,0,.01),new THREE.Vector3(.16,-.25,.01)]);
  bow.add(new THREE.Line(stringGeo,new THREE.LineBasicMaterial({color:0xe8e1cf})));g.add(bow);
 }else if(creeper){part(.48,.82,.38,dark,0,.68,0);part(.48,.48,.42,face,0,1.32,0);const eye=new THREE.MeshBasicMaterial({color:0x101810});for(const side of [-1,1])part(.1,.09,.025,eye,side*.12,1.38,.22);part(.2,.13,.025,eye,0,1.23,.225);for(const lx of [-1,1])for(const lz of [-1,1])legs.push(part(.19,.42,.19,dark,lx*.16,.21,lz*.13))}
 else if(zombie){part(.68,.72,.36,dark,0,.78,0);part(.48,.48,.42,face,0,1.38,0);for(const side of [-1,1]){legs.push(part(.22,.62,.23,dark,side*.19,.22,0));const arm=part(.18,.62,.18,skin,side*.48,.84,0);arm.rotation.z=side*-.22}const eye=new THREE.MeshBasicMaterial({color:0x171717});for(const side of [-1,1])part(.07,.07,.025,eye,side*.12,1.42,.22)}
 else if(chicken||rabbit){
  part(chicken?.48:.42,chicken?.48:.46,chicken?.62:.58,skin,0,chicken?.72:.78,0);
  if(chicken){part(.28,.30,.28,face,0,1.10,.28);part(.20,.12,.20,new THREE.MeshLambertMaterial({color:0xd9a13a}),0,1.00,.47);part(.11,.18,.08,new THREE.MeshLambertMaterial({color:0xb83f35}),0,.86,.34);for(const side of [-1,1]){part(.07,.07,.025,new THREE.MeshBasicMaterial({color:0x171717}),side*.09,1.14,.42);part(.20,.12,.18,dark,side*.26,.75,-.02)}}else{part(.30,.34,.30,face,0,1.18,.34);for(const side of [-1,1]){const ear=part(.11,.42,.12,face,side*.12,1.53,.32);ear.rotation.z=side*-.12;part(.055,.055,.025,new THREE.MeshBasicMaterial({color:0x211c19}),side*.10,1.22,.50)}part(.16,.12,.13,new THREE.MeshLambertMaterial({color:0x9d7770}),0,1.08,.51)}
  for(const side of [-1,1]){const pivot=new THREE.Group();pivot.position.set(side*.12,.34,0);const leg=new THREE.Mesh(new THREE.BoxGeometry(.075,.25,.075),new THREE.MeshLambertMaterial({color:chicken?0xd39a39:0x75604f}));leg.position.y=-.12;pivot.add(leg);const foot=new THREE.Mesh(new THREE.BoxGeometry(chicken?.18:.12,.055,chicken?.19:.14),new THREE.MeshLambertMaterial({color:chicken?0xe0a33b:0x75604f}));foot.position.set(0,-.25,.045);pivot.add(foot);g.add(pivot);legs.push(pivot)}
 }else{
  const bodyLength=sheep?1.24:cow?1.05:.78,bodyWidth=sheep?.62:cow?.68:.52,bodyHeight=sheep?.58:cow?.62:.48,bodyY=sheep?.88:.84;
  // Animal bodies run along +Z, the same direction as their heads and eyes.
  part(bodyWidth,bodyHeight,bodyLength,skin,0,bodyY,0);
  if(sheep){
   const wool=new THREE.MeshLambertMaterial({color:0xf5f1e8});
   // One fleece object covers only the torso; the head stays fully visible.
   const fleece=new THREE.Mesh(new THREE.BoxGeometry(.78,.70,1.122),wool);
   fleece.position.set(0,.89,-.06);g.add(fleece);
   part(.32,.38,.34,face,0,1.04,.62);
  }else{
   part(cow?.38:.31,cow?.39:.31,cow?.36:.29,skin,0,1.02,cow?.52:.43);
   if(cow){
    // Black patches on both flanks, back and rump.
    const patchMat=new THREE.MeshLambertMaterial({color:0x202024});
    part(.025,.30,.30,patchMat,-.346,1.00,.25);part(.025,.23,.25,patchMat,-.346,.78,-.24);
    part(.025,.30,.30,patchMat,.346,1.00,-.25);part(.025,.23,.25,patchMat,.346,.78,.24);
    part(.28,.025,.30,patchMat,-.12,1.16,0);
    const horn=new THREE.MeshLambertMaterial({color:0xe5d8b9});part(.075,.18,.075,horn,-.14,1.32,.48);part(.075,.18,.075,horn,.14,1.32,.48);
   }
   if(pig){part(.25,.15,.12,face,0,.93,.59);const nostril=new THREE.MeshBasicMaterial({color:0x793f43});part(.035,.04,.012,nostril,-.065,.94,.655);part(.035,.04,.012,nostril,.065,.94,.655)}
  }
  const eye=new THREE.MeshBasicMaterial({color:0x24201d});for(const side of [-1,1])part(.04,.05,.025,eye,side*.105,1.1,sheep?.77:cow?.69:.59);
  const legX=sheep?.21:cow?.22:.16,legZ=sheep?.39:cow?.32:.24;
  for(const lx of [-1,1])for(const lz of [-1,1]){
   const pivot=new THREE.Group();pivot.position.set(lx*legX,.59,lz*legZ);
   const leg=new THREE.Mesh(new THREE.BoxGeometry(.14,.43,.14),skin);leg.position.y=-.21;pivot.add(leg);
   const hoof=new THREE.Mesh(new THREE.BoxGeometry(.15,.08,.15),new THREE.MeshLambertMaterial({color:0x514b45}));hoof.position.y=-.43;pivot.add(hoof);g.add(pivot);legs.push(pivot);
  }
 }
 // Small facial and body details make each mob read as a higher-detail model.
 const detailMat=c=>new THREE.MeshLambertMaterial({color:c});
 const black=detailMat(0x201b19),shine=detailMat(0xf4eee0),hoofMat=detailMat(0x393633);
 if(sheep||cow||pig){
  const earMat=sheep?face:skin;
  for(const side of [-1,1]){
   const ear=part(sheep?.12:.14,sheep?.13:.16,.22,earMat,side*(sheep?.20:.19),1.16,sheep?.60:.42);
   ear.rotation.x=-.22;ear.rotation.z=side*.20;
   part(.045,.045,.025,black,side*.105,1.10,sheep?.79:cow?.69:.59);
   part(.018,.018,.012,shine,side*.105-.008,1.112,sheep?.80:cow?.70:.60);
  }
  if(pig){part(.29,.16,.13,detailMat(0xd88989),0,.94,.665);for(const side of [-1,1])part(.035,.055,.015,black,side*.065,.94,.737)}
  if(sheep){
   // Layered fleece tufts over the rump and upper back, kept within the torso silhouette.
   const tuft=detailMat(0xfffdf4);
   for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
    const bump=new THREE.Mesh(new THREE.BoxGeometry(.235,.16,.235),tuft);
    bump.position.set(x*.235,1.255,z*.31-.06);g.add(bump);
   }
   const tail=part(.12,.16,.12,tuft,0,.70,-.68);tail.rotation.x=-.35;
  }
  if(cow){
   const muzzle=part(.30,.20,.16,detailMat(0xe8b9a8),0,.91,.72);
   for(const side of [-1,1])part(.035,.035,.018,black,side*.075,.94,.805);
   const bell=part(.10,.16,.10,detailMat(0xd7b34e),0,1.24,-.48);bell.rotation.z=.15;
  }
  if(pig){const tail=new THREE.Mesh(new THREE.TorusGeometry(.075,.018,5,9),detailMat(0xe38e91));tail.position.set(0,.88,-.43);tail.rotation.y=.8;g.add(tail)}
 }
 if(zombie){
  const shirt=detailMat(0x4e9b65),pants=detailMat(0x273c83),shoe=detailMat(0x292a32);
  part(.70,.28,.38,shirt,0,.95,0);
  for(const side of [-1,1]){part(.235,.18,.25,pants,side*.19,.40,0);part(.24,.10,.28,shoe,side*.19,.07,.025);part(.07,.035,.025,black,side*.12,1.43,.226)}
  part(.20,.10,.025,detailMat(0x365e3e),0,1.20,.225);
 }
 if(creeper){
  const mouth=detailMat(0x172319);part(.23,.10,.025,mouth,0,1.18,.225);
  for(const side of [-1,1])part(.08,.06,.025,shine,side*.13,1.40,.225);
 }
 let fire=null;if(zombie||skeleton){fire=new THREE.Group();const flameMat=new THREE.MeshBasicMaterial({color:0xff8a19}),hotMat=new THREE.MeshBasicMaterial({color:0xffd34a});for(let i=0;i<3;i++){const flame=new THREE.Mesh(new THREE.ConeGeometry(.13,.42,5),i===1?hotMat:flameMat);flame.position.set((i-1)*.2,.45+(i%2)*.15,0);fire.add(flame)}fire.visible=false;g.add(fire)}
 const groundOffset=zombie||skeleton?.59:creeper?.5:chicken?.28:rabbit?.34:.38;
 // Invisible, forgiving target volume: makes small/mobile animals much easier to hit.
 const hitW=villager?1.0:sheep?1.65:cow?1.45:pig?1.25:chicken?1.28:rabbit?1.38:zombie?1.15:skeleton?1.0:.95;
 const hitH=villager?1.95:zombie||skeleton?2.05:creeper?1.85:rabbit?1.72:chicken?1.62:1.65;
 const hitD=villager?1.0:sheep?1.22:cow?1.15:pig?1.0:chicken?1.05:rabbit?1.18:zombie||skeleton?.95:.9;
 const hitbox=new THREE.Mesh(new THREE.BoxGeometry(hitW,hitH,hitD),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,colorWrite:false}));
 hitbox.position.y=hitH*.5;hitbox.userData.mobType=type;g.add(hitbox);
 g.position.set(x,(Number.isFinite(spawnFloorY)?spawnFloorY:surfaceAt(x,z))+groundOffset,z);scene.add(g);mobs.push({type,group:g,legs,hp:zombie?3:skeleton?3:creeper?1:2,phase:Math.random()*6,hit:0,fuse:0,nextFuseSound:0,nextCall:performance.now()/1000+3+Math.random()*8,fire,turn:0,groundOffset,hitbox});
}
function spawnMobs(){for(const m of mobs)scene.remove(m.group);mobs.length=0;for(let i=0;i<6;i++){const a=Math.random()*Math.PI*2,r=4+Math.random()*5,types=["sheep","cow","pig","chicken","rabbit"];makeMob(types[i%types.length],player.x+Math.cos(a)*r,player.z+Math.sin(a)*r)}for(const v of villageSpawnPoints){if(Math.hypot(v.x-player.x,v.z-player.z)<45){for(let n=0;n<3;n++)makeMob("villager",v.x+(n-1)*1.8,v.z+2,v.y)}}}
let isNight=false,inNether=false,nextZombieSpawn=0,nextCreeperSpawn=0;
function spawnNightCreepers(t){if(!isNight||mode!=="survival"||t<nextCreeperSpawn||mobs.filter(m=>m.type==="creeper").length>=3)return;nextCreeperSpawn=t+14000;const a=Math.random()*Math.PI*2,r=13+Math.random()*9;makeMob("creeper",player.x+Math.cos(a)*r,player.z+Math.sin(a)*r)}
function findCaveSpawn(){
 for(let attempt=0;attempt<28;attempt++){
  const a=Math.random()*Math.PI*2,r=8+Math.random()*20,x=Math.round(player.x+Math.cos(a)*r),z=Math.round(player.z+Math.sin(a)*r);
  const top=surfaceAt(x,z);
  for(let y=Math.min(-5,top-4);y>=-23;y--){
   const floor=world.get(key(x,y,z)),feet=world.get(key(x,y+1,z)),head=world.get(key(x,y+2,z));
   if(floor&&floor!=="water"&&!feet&&!head){
    let roof=false;for(let yy=y+3;yy<=Math.min(top+2,140);yy++){const t=world.get(key(x,yy,z));if(t&&t!=="water"){roof=true;break}}
    if(roof)return {x,z,floor:y};
   }
  }
 }
 return null;
}
function spawnCaveMob(type){const p=findCaveSpawn();if(p)makeMob(type,p.x,p.z,p.floor)}
function spawnNightZombies(t){if(!isNight||mode!=="survival"||t<nextZombieSpawn||mobs.filter(m=>m.type==="zombie").length>=6)return;nextZombieSpawn=t+8500;for(let i=0;i<2;i++)spawnCaveMob("zombie")}
function spawnNightSkeletons(t){if(!isNight||mode!=="survival"||t<(spawnNightSkeletons.next||0)||mobs.filter(m=>m.type==="skeleton").length>=4)return;spawnNightSkeletons.next=t+11500;spawnCaveMob("skeleton")}
function captureMenuWorld(){try{let n=0;const draw=()=>{if(++n<4){requestAnimationFrame(draw);return}const thumb=document.createElement("canvas");thumb.width=960;thumb.height=540;thumb.getContext("2d").drawImage(renderer.domElement,0,0,960,540);const url=thumb.toDataURL("image/jpeg",.68);localStorage.setItem("dayndraft-menu-world-preview",url);$("#menu").style.setProperty("--world-shot","url("+url+")")};requestAnimationFrame(draw)}catch{}}try{const shot=localStorage.getItem("dayndraft-menu-world-preview");if(shot)$("#menu").style.setProperty("--world-shot","url("+shot+")")}catch{}
function start(fresh){try{if(screen.orientation?.lock)screen.orientation.lock("landscape").catch(()=>{})}catch{}if(!fresh){for(const d of drops)scene.remove(d.group);drops.length=0}if(fresh){worldClock=150;activeWorldKey="blockworld-world-"+Date.now()+"-"+Math.random().toString(36).slice(2,7);generate();inventory={};inventoryOrder=[];hotbarSlots=Array(9).fill(null);selected=null;armor={helmet:null,chestplate:null,leggings:null,boots:null};renderInventory();renderArmor();for(const d of drops)scene.remove(d.group);drops.length=0;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;for(let rr=1;rr<=12&&waterAtPlayer()!==null;rr++){player.x=rr%2?Math.ceil(rr/2):-Math.ceil(rr/2);player.z=0;player.y=surfaceAt(player.x,player.z)+2.3}player.yaw=0;player.pitch=-0.24;player.vy=0;player.health=20;player.hunger=20;mode=$("#mode").value;spawnMobs()}else if(!load()){worldClock=150;generate();inventory={};inventoryOrder=[];renderInventory();player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;mode=$("#mode").value;spawnMobs()}else spawnMobs();if(world.size<500){toast("Пустой мир восстановлен");generate();player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3}player.pitch=-0.52;player.yaw=Number.isFinite(player.yaw)?player.yaw:0;const floorAtSpawn=surfaceAt(player.x,player.z);if(floorAtSpawn< -3){const cx=Math.floor(player.x/CHUNK_SIZE),cz=Math.floor(player.z/CHUNK_SIZE);if(!loadedChunks.has(chunkKey(cx,cz)))generateChunk(cx,cz);player.y=surfaceAt(player.x,player.z)+2.3}if(player.y<surfaceAt(player.x,player.z)+1.9)player.y=surfaceAt(player.x,player.z)+2.3;ensureChunks(player.x,player.z);buildMeshes();if(meshIndex.size<100){generate();player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;player.pitch=-0.52;ensureChunks(player.x,player.z);buildMeshes()}renderHotbar();updateStats();camera.position.set(player.x,player.y,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;save(true);$("#menu").classList.add("hidden");$("#hud").classList.remove("hidden");$("#flyControls").classList.toggle("hidden",mode!=="creative"&&mode!=="spectator");$("#jumpBtn").classList.toggle("hidden",mode==="creative"||mode==="spectator");$("#hud").classList.toggle("spectator",mode==="spectator");$("#mobileControls").classList.toggle("spectator",mode==="spectator");started=true;captureMenuWorld();if(mode!=="survival")toast(mode==="creative"?"Свободное строительство":"Режим наблюдателя — летай сквозь блоки")}
function renderWorldList(){const root=$("#worldList");if(!root)return;const list=readWorldIndex().sort((a,b)=>(b.updated||0)-(a.updated||0));root.innerHTML="";if(!list.length){root.innerHTML='<div class="worldEmpty">Пока нет миров. Создай свой первый мир.</div>';return}for(const w of list){const row=document.createElement("div");row.className="worldRow";const info=document.createElement("div");info.className="worldInfo";const name=document.createElement("strong");name.textContent=w.name||"Мой мир";const date=document.createElement("small");date.textContent="Локальный мир";info.append(name,date);const play=document.createElement("button");play.className="worldPlay";play.textContent="Играть";play.onclick=()=>{activeWorldKey=w.key;start(false)};const del=document.createElement("button");del.className="worldDelete";del.textContent="×";del.title="Удалить мир";del.onclick=()=>{if(confirm("Удалить мир «"+(w.name||"Мой мир")+"»?")){localStorage.removeItem(w.key);writeWorldIndex(readWorldIndex().filter(x=>x.key!==w.key));renderWorldList()}};row.append(info,play,del);root.append(row)}}
migrateOldWorld();renderWorldList();
$("#singlePlayer").onclick=()=>{$("#mainMenuButtons").classList.add("hidden");$("#worldPicker").classList.remove("hidden");renderWorldList()};$("#backToMainMenu").onclick=()=>{$("#worldPicker").classList.add("hidden");$("#mainMenuButtons").classList.remove("hidden")};$("#networkPlay").onclick=()=>alert("Сетевая игра пока не готова. Мы добавим её позже.");$("#newWorld").onclick=()=>{const name=prompt("Название нового мира:","Мой мир");if(name===null)return;const clean=name.trim().slice(0,32);if(!clean){alert("Введи название мира.");return}pendingWorldName=clean;start(true)};$("#continueWorld").onclick=()=>{const w=readWorldIndex().sort((a,b)=>(b.updated||0)-(a.updated||0))[0];if(w){activeWorldKey=w.key;start(false)}else start(true)};$("#saveBtn").onclick=()=>save();$("#inventoryBtn").onclick=()=>toggleInventory();$("#closeInventory").onclick=()=>toggleInventory(false);$("#menuBtn").onclick=()=>{save();toggleInventory(false);$("#hud").classList.add("hidden");$("#menu").classList.remove("hidden");started=false;renderWorldList()};
$("#hotbar").querySelectorAll("button[data-slot]").forEach((b,i)=>b.dataset.slot=String(i));renderHotbar();
function applySettings(){gameSettings.renderDistance=Number($("#renderDistance").value);gameSettings.fps=Number($("#fpsLimit").value);gameSettings.sensitivity=Number($("#lookSensitivity").value)/1000;gameSettings.shadows=$("#shadowToggle").checked;renderer.shadowMap.enabled=gameSettings.shadows;sun.castShadow=gameSettings.shadows;renderer.shadowMap.needsUpdate=true;scene.fog.density=.035/gameSettings.renderDistance;$("#renderValue").textContent=gameSettings.renderDistance+" чанка";$("#fpsValue").textContent=gameSettings.fps+" FPS";$("#sensitivityValue").textContent=Number($("#lookSensitivity").value).toFixed(1);localStorage.setItem("blockworld-settings",JSON.stringify(gameSettings));if(started)ensureChunks(player.x,player.z,gameSettings.renderDistance+1)}
function openSettings(){$("#settingsPanel").classList.remove("hidden");$("#renderDistance").max=isTouchDevice?5:8;$("#renderDistance").value=gameSettings.renderDistance;$("#fpsLimit").value=gameSettings.fps;$("#lookSensitivity").value=Math.round(gameSettings.sensitivity*1000);$("#shadowToggle").checked=gameSettings.shadows;applySettings()}
$("#settingsBtn").onclick=openSettings;$("#menuSettings").onclick=openSettings;$("#adminBtn").onclick=()=>$("#adminPanel").classList.toggle("hidden");$("#adminClose").onclick=()=>$("#adminPanel").classList.add("hidden");for(const [id,phase] of [["adminMorning",.25],["adminDay",.5],["adminEvening",.75],["adminNight",0.02]])$("#"+id).onclick=()=>{worldClock=600*phase;adminTimeLocked=true;toast("Время изменено")};$("#adminResume").onclick=()=>{adminTimeLocked=false;$("#adminPanel").classList.add("hidden");toast("Смена времени возобновлена")};$("#adminHeal").onclick=()=>{player.health=20;player.hunger=20;updateStats();toast("Здоровье и сытость восстановлены")};$("#closeSettings").onclick=()=>$("#settingsPanel").classList.add("hidden");$("#menuExit").onclick=()=>{if(started)save(true);started=false;document.exitPointerLock?.();$("#settingsPanel").classList.add("hidden");$("#hud").classList.add("hidden");$("#menu").classList.remove("hidden");renderWorldList();alert("Игра сохранена. Браузер не разрешает странице закрывать приложение автоматически — закрой вкладку или сверни DaynDraft через переключатель приложений.")};for(const id of ["renderDistance","fpsLimit","lookSensitivity","shadowToggle"])$("#"+id).addEventListener("input",applySettings);$("#resetSettings").onclick=()=>{const mobile=matchMedia("(pointer:coarse)").matches;gameSettings={renderDistance:mobile?2:3,fps:60,sensitivity:.006,shadows:!mobile};openSettings();toast("Настройки сброшены")};
const targetOutline=new THREE.LineSegments(
 new THREE.EdgesGeometry(new THREE.BoxGeometry(1.012,1.012,1.012)),
 new THREE.LineBasicMaterial({color:0x172015,transparent:true,opacity:.96,depthTest:true})
);
targetOutline.visible=false;targetOutline.renderOrder=3;scene.add(targetOutline);
let lastOutlineUpdate=0;
function updateTargetOutline(t){
 if(!started||mode==="spectator"||t-lastOutlineUpdate<70){if(!started||mode==="spectator")targetOutline.visible=false;return}
 lastOutlineUpdate=t;
 const h=aim();
 if(!h||h.instanceId==null){targetOutline.visible=false;return}
 const k=h.object.userData.keys?.[h.instanceId];
 if(!k){targetOutline.visible=false;return}
 const [x,y,z]=k.split(",").map(Number);
 targetOutline.position.set(x,y,z);targetOutline.visible=true;
}
const crackOverlay=new THREE.Group();crackOverlay.visible=false;crackOverlay.renderOrder=8;scene.add(crackOverlay);let crackKey=null,crackStage=-1;
function updateCrackOverlay(hit,progress){
 if(!hit||hit.instanceId==null||progress<=0){crackOverlay.visible=false;crackKey=null;crackStage=-1;return}
 const k=hit.object.userData.keys?.[hit.instanceId];if(!k){crackOverlay.visible=false;return}
 const stage=Math.min(8,Math.floor(progress*9));if(k===crackKey&&stage===crackStage)return;
 crackKey=k;crackStage=stage;crackOverlay.clear();const n=hit.face?.normal||new THREE.Vector3(0,0,1),axisA=Math.abs(n.x)>.5?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0),axisB=new THREE.Vector3().crossVectors(n,axisA).normalize(),center=new THREE.Vector3(...k.split(",").map(Number)).addScaledVector(n,.507);
 const coords=[[0,0,.19,.14],[-.08,.05,-.22,.20],[.10,-.10,.28,-.24],[-.22,.20,-.32,.31],[.22,.18,.33,.05],[-.28,-.15,-.10,-.32],[.03,.27,.10,.36],[-.12,-.26,.20,-.12],[.30,-.27,.05,-.36]];
 const positions=[];for(let i=0;i<=stage;i++){const c=coords[i],p1=center.clone().addScaledVector(axisA,c[0]).addScaledVector(axisB,c[1]),p2=center.clone().addScaledVector(axisA,c[2]).addScaledVector(axisB,c[3]);positions.push(...p1.toArray(),...p2.toArray())}
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));const line=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color:0x171717,transparent:true,opacity:.95,depthTest:true}));line.renderOrder=8;crackOverlay.add(line);crackOverlay.visible=true;
}
const ray=new THREE.Raycaster();
function aim(){ray.setFromCamera(new THREE.Vector2(0,0),camera);const objects=[...Object.values(blockMeshes),...localPatchMeshes];const hits=ray.intersectObjects(objects,false);return hits.find(h=>{if(h.distance>=6||h.instanceId==null)return false;const k=h.object.userData.keys?.[h.instanceId];return k&&world.get(k)!=="water"})||null}
function canMineBlock(type){const tier={wooden_pickaxe:1,stone_pickaxe:2,iron_pickaxe:3,diamond_pickaxe:4}[selected]||0;const required={stone:1,coal:1,iron:2,copper:2,gold:2,diamond:3,obsidian:4,furnace:1};return !required[type]||tier>=required[type]}
function spawnBlockParticles(type,x,y,z){const color=itemColors[type]??0x999999;for(let i=0;i<12;i++){const size=.045+Math.random()*.065,mesh=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),new THREE.MeshBasicMaterial({color,transparent:true,opacity:1}));mesh.position.set(x+(Math.random()-.5)*.72,y+(Math.random()-.5)*.72,z+(Math.random()-.5)*.72);mesh.rotation.set(Math.random()*6,Math.random()*6,Math.random()*6);scene.add(mesh);blockParticles.push({mesh,vx:(Math.random()-.5)*3,vy:1+Math.random()*3,vz:(Math.random()-.5)*3,life:.35+Math.random()*.3,max:.65})}}
function updateBlockParticles(dt){for(let i=blockParticles.length-1;i>=0;i--){const p=blockParticles[i];p.life-=dt;p.vy-=9*dt;p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;p.mesh.material.opacity=Math.max(0,p.life/p.max);if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();blockParticles.splice(i,1)}}}
function breakBlock(){if(!started||mode==="spectator")return false;const h=aim();if(!h||h.instanceId==null)return false;const k=h.object.userData.keys[h.instanceId];if(!k)return false;const type=world.get(k);if(!type||type==="water")return false;if(!canMineBlock(type)){toast(type==="stone"?"Камень добывается только киркой":"Нужна кирка уровнем выше");return false}const [bx,by,bz]=k.split(",").map(Number);spawnBlockParticles(type,bx,by,bz);crackOverlay.visible=false;world.delete(k);fallingSand.delete(k);for(let sy=by+1;sy<=by+32&&world.get(key(bx,sy,bz))==="sand";sy++)fallingSand.add(key(bx,sy,bz));surfaceCache.clear();if(!legacyWorld)editedBlocks.set(k,null);if(!["leaf","tall_grass","flower_red","flower_yellow","flower_blue","water"].includes(type))dropItem(type,1,bx,by,bz);swingHand();sound("break",type);requestMeshRebuild(bx,bz);return true}
function findPortalFrame(x,y,z){for(const axis of ["x","z"]){for(let u0=-3;u0<=0;u0++)for(let y0=-4;y0<=1;y0++){const at=(u,yy)=>axis==="x"?key(x,yy,z+u0+u):key(x+u0+u,yy,z);let ok=true;for(let u=0;u<4;u++)for(let yy=0;yy<5;yy++){const edge=u===0||u===3||yy===0||yy===4;if(edge&&world.get(at(u,y0+yy))!=="obsidian")ok=false;if(!edge&&world.has(at(u,y0+yy)))ok=false}if(ok)return {axis,at,y0}}}return null}
let portalCooldown=0,netherReturn={x:0,y:8,z:0};
function activatePortal(){const h=aim();if(!h||h.instanceId==null){toast("Посмотри на рамку из обсидиана");return false}const k=h.object.userData.keys[h.instanceId];if(!k)return false;const [x,y,z]=k.split(",").map(Number),frame=findPortalFrame(x,y,z);if(!frame){toast("Нужна рамка 4×5 из обсидиана");return false}for(let u=1;u<=2;u++)for(let yy=1;yy<=3;yy++){const pk=frame.at(u,frame.y0+yy);world.set(pk,"portal");if(!legacyWorld)editedBlocks.set(pk,"portal")}requestMeshRebuild(x,z);sound("place","portal");toast("Портал в Незер открыт!");return true}
function enterNether(){
 netherReturn={x:player.x,y:player.y,z:player.z};const px=5000,pz=5000;
 const cx=312,cz=312;for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const id=chunkKey(cx+ox,cz+oz);if(!loadedChunks.has(id))generateChunk(cx+ox,cz+oz)}
 // A broad, broken netherrack shelf with cliffs and lava basins.
 for(let x=px-23;x<=px+23;x++)for(let z=pz-23;z<=pz+23;z++){
  const d=Math.hypot(x-px,z-pz);if(d>23)continue;
  const n=Math.sin(x*.19)*1.4+Math.cos(z*.17)*1.1+Math.sin((x+z)*.11)*1.1;
  const top=3+Math.round(n);
  for(let y=top+1;y<=42;y++){const k=key(x,y,z);if(world.has(k)){world.delete(k);if(!legacyWorld)editedBlocks.set(k,null)}}
  for(let y=-3;y<=top;y++){const k=key(x,y,z);world.set(k,"netherrack");if(!legacyWorld)editedBlocks.set(k,"netherrack")}
  if(d>13&&d<21&&((x*7+z*3)%11===0))for(let y=top+1;y<top+5+(Math.abs(x+z)%4);y++){const k=key(x,y,z);world.set(k,"netherrack");if(!legacyWorld)editedBlocks.set(k,"netherrack")}
  if(d>7&&d<18&&Math.abs(Math.sin(x*.31+z*.22))>.91){const k=key(x,top+1,z);world.set(k,"lava");if(!legacyWorld)editedBlocks.set(k,"lava")}
 }
 for(let x=px-1;x<=px+2;x++)for(let y=5;y<=9;y++){if(x===px-1||x===px+2||y===5||y===9)put(x,y,pz,"obsidian",true);else put(x,y,pz,"portal",true)}
 surfaceCache.clear();player.x=px+.5;player.z=pz-2;player.y=12;player.vy=0;inNether=true;ensureChunks(player.x,player.z);requestMeshRebuild(px,pz);save(true);toast("Добро пожаловать в Незер!")
}
function checkPortal(){if(portalCooldown>0){portalCooldown--;return}const x=Math.round(player.x),y=Math.round(player.y-1.2),z=Math.round(player.z);let near=false;for(let dx=-1;dx<=1;dx++)for(let dy=-2;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)if(world.get(key(x+dx,y+dy,z+dz))==="portal")near=true;if(!near)return;portalCooldown=90;if(inNether||player.x>4900){player.x=netherReturn.x;player.y=netherReturn.y;player.z=netherReturn.z;inNether=false}else enterNether();ensureChunks(player.x,player.z);requestMeshRebuild(player.x,player.z);save(true)}
function useSelectedItem(){if(selected==="flint_and_steel"){activatePortal();return}if(selected?.endsWith("_spawn_egg")){const type=selected.replace("_spawn_egg","");const a=Math.random()*Math.PI*2;makeMob(type,player.x-Math.sin(player.yaw)*2+Math.cos(a)*.5,player.z-Math.cos(player.yaw)*2+Math.sin(a)*.5);toast("Призвано: "+(spawnEggs[selected]||type));return}placeBlock()}
function placeBlock(){
 if(!started||mode==="spectator")return;
 if(["mutton","beef","porkchop","cooked_mutton","steak","cooked_porkchop","rotten_flesh"].includes(selected)){eatSelected();return}if(!blockItems.includes(selected)){toast("Выбери блок в инвентаре");return}
 const h=aim();if(!h)return;
 const normal=h.face?.normal;if(!normal)return;
 const p=h.point.clone().add(normal.clone().multiplyScalar(.505));
 const x=Math.floor(p.x+.5),y=Math.floor(p.y+.5),z=Math.floor(p.z+.5);
 if(world.has(key(x,y,z))){toast("Место занято");return}
 if(blockIntersectsPlayer(x,y,z)){toast("Нельзя поставить блок внутри себя");return}
 if(mode!=="creative"&&(inventory[selected]||0)<=0){toast("Нет блока в инвентаре");return}
 if(put(x,y,z,selected)){swingHand();if(mode!=="creative"){inventory[selected]--;if(inventory[selected]<=0)delete inventory[selected];renderInventory()}sound("place",selected);requestMeshRebuild(x,z)}
}
const placeBtn=$("#placeBtn");if(placeBtn)placeBtn.onclick=e=>{e.preventDefault();useSelectedItem()};
function spawnHitStars(mob){
 const shape=new THREE.Shape();shape.moveTo(0,.24);shape.lineTo(.055,.055);shape.lineTo(.24,0);shape.lineTo(.055,-.055);shape.lineTo(0,-.24);shape.lineTo(-.055,-.055);shape.lineTo(-.24,0);shape.lineTo(-.055,.055);shape.closePath();
 const geo=new THREE.ShapeGeometry(shape),group=new THREE.Group();group.position.copy(mob.group.position);group.position.y+=.9;group.quaternion.copy(camera.quaternion);
 for(let i=0;i<4;i++){const mat=new THREE.MeshBasicMaterial({color:0xd8d39a,side:THREE.DoubleSide,transparent:true,opacity:.95,depthWrite:false});const star=new THREE.Mesh(geo,mat),a=i*Math.PI/2+.35;star.position.set(Math.cos(a)*.22,Math.sin(a)*.18,0);star.scale.setScalar(.65);group.add(star)}
 scene.add(group);hitStarEffects.push({group,life:.32,velocity:new THREE.Vector3((Math.random()-.5)*.7,.8+Math.random()*.45,(Math.random()-.5)*.7)});
}
const hitStarEffects=[];
function updateHitStars(dt){for(let i=hitStarEffects.length-1;i>=0;i--){const p=hitStarEffects[i];p.life-=dt;p.group.position.addScaledVector(p.velocity,dt);p.velocity.y-=2.4*dt;p.group.scale.setScalar(Math.max(.01,p.life/.32));p.group.children.forEach(o=>o.material.opacity=Math.max(0,p.life/.32));if(p.life<=0){scene.remove(p.group);p.group.children.forEach(o=>o.material.dispose());hitStarEffects.splice(i,1)}}}
function attackMob(mob){if(!started||mode==="spectator"||!mob)return;const fleeAt=performance.now()+2400;for(const animal of mobs){if(!["sheep","cow","pig","chicken","rabbit"].includes(animal.type))continue;const ax=animal.group.position.x-mob.group.position.x,az=animal.group.position.z-mob.group.position.z,ad=Math.hypot(ax,az);if(ad<10){animal.fleeDir=Math.atan2(ax,az);animal.fleeUntil=fleeAt;animal.jumpVy=Math.max(animal.jumpVy||0,animal.type==="rabbit"?5:animal.type==="chicken"?3.8:0)}}swingHand();sound("mob_hit",mob.type);spawnHitStars(mob);const weaponDamage=selected?.endsWith("_sword")?(selected.startsWith("diamond")?5:selected.startsWith("iron")?4:selected.startsWith("stone")?3:2):1;mob.hp-=weaponDamage;mob.hit=.18;if(mob.hp<=0){const x=mob.group.position.x,y=mob.group.position.y,z=mob.group.position.z;scene.remove(mob.group);mobs.splice(mobs.indexOf(mob),1);if(mob.type==="sheep"){dropItem("wool",1+Math.floor(Math.random()*2),x,y,z);dropItem("mutton",1+Math.floor(Math.random()*2),x,y,z)}else if(mob.type==="chicken"){dropItem("feather",1+Math.floor(Math.random()*2),x,y,z);dropItem("chicken",1,x,y,z)}else if(mob.type==="rabbit"){dropItem("rabbit_hide",1+Math.floor(Math.random()*2),x,y,z);dropItem("rabbit_meat",1,x,y,z)}else if(mob.type==="zombie")dropItem("rotten_flesh",1+Math.floor(Math.random()*2),x,y,z);else if(mob.type==="cow"){dropItem("leather",1+Math.floor(Math.random()*2),x,y,z);dropItem("beef",1+Math.floor(Math.random()*3),x,y,z)}else if(mob.type==="pig")dropItem("porkchop",1+Math.floor(Math.random()*3),x,y,z);else dropItem("mutton",1+Math.floor(Math.random()*2),x,y,z);toast(mob.type==="zombie"?"Зомби повержен — выпала гнилая плоть":mob.type==="cow"?"Корова повержена":mob.type==="pig"?"Свинья повержена":"Овца погибла — выпали шерсть и баранина")}else toast("Попадание!")}
function attack(){if(!started||mode==="spectator")return false;ray.setFromCamera(new THREE.Vector2(0,0),camera);const hit=ray.intersectObjects(mobs.map(m=>m.group),true).find(h=>h.distance<=4.5);if(!hit)return false;let mob=null;for(let o=hit.object;o;o=o.parent){mob=mobs.find(m=>m.group===o);if(mob)break}if(!mob)return false;attackMob(mob);return true}
function tapAction(clientX,clientY){if(!started)return;const rect=renderer.domElement.getBoundingClientRect(),ndc=new THREE.Vector2(((clientX-rect.left)/rect.width)*2-1,-((clientY-rect.top)/rect.height)*2+1);ray.setFromCamera(ndc,camera);const hit=ray.intersectObjects(mobs.map(m=>m.group),true).find(h=>h.distance<=4.5);if(hit){let mob=null;for(let o=hit.object;o;o=o.parent){mob=mobs.find(m=>m.group===o);if(mob)break}if(mob){attackMob(mob);return}}const blockHit=ray.intersectObjects([...Object.values(blockMeshes),...localPatchMeshes],false).find(h=>h.distance<=5.2);if(blockHit&&blockHit.instanceId!=null){const type=blockHit.object.userData.keys[blockHit.instanceId]&&world.get(blockHit.object.userData.keys[blockHit.instanceId]);if(type==="crafting_table"||type==="furnace"){toggleInventory(true,type);toast(type==="crafting_table"?"Верстак открыт — выбери рецепт":"Печь открыта — готовь еду и плавь руду");return}}}
let swimUpHeld=false;const jumpBtn=$("#jumpBtn");if(jumpBtn){jumpBtn.onpointerdown=e=>{e.preventDefault();if(waterAtPlayer()!==null&&mode==="survival"){swimUpHeld=true;jumpBtn.setPointerCapture?.(e.pointerId)}else if(mode==="creative"||mode==="spectator")player.y+=.8;else if(player.grounded){player.vy=6.2;player.grounded=false;sound("jump")}};jumpBtn.onpointerup=jumpBtn.onpointercancel=()=>{swimUpHeld=false}}
const sprintBtn=$("#sprintBtn");function setSprint(value){sprintHeld=value;sprintBtn?.classList.toggle("active",value);sprintBtn?.setAttribute("aria-pressed",String(value))}
const attackBtn=$("#attackBtn");if(attackBtn)attackBtn.onclick=e=>{e.preventDefault();attack()};
const interactBtn=$("#interactBtn");if(interactBtn)interactBtn.onclick=e=>{e.preventDefault();if(!interactBlock())toast("Посмотри на верстак или печь поближе")};
const eatBtn=$("#eatBtn");if(eatBtn)eatBtn.onclick=e=>{e.preventDefault();eatSelected()};
const dropBtn=$("#dropBtn");if(dropBtn)dropBtn.onclick=e=>{e.preventDefault();dropSelected()};
if(sprintBtn){sprintBtn.onpointerdown=e=>{e.preventDefault();setSprint(!sprintHeld)}}
const joy=$("#joystick"),stick=$("#stick");let joyId=null;
function joyMove(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),max=33;const x=len>max?dx/len*max:dx,y=len>max?dy/len*max:dy;moveX=x/max;moveY=y/max;stick.style.transform=`translate(${x}px,${y}px)`}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);joyMove(e)};joy.onpointermove=e=>{if(e.pointerId===joyId)joyMove(e)};function resetJoy(){joyId=null;moveX=moveY=0;stick.style.transform="translate(0,0)"}joy.onpointerup=resetJoy;joy.onpointercancel=resetJoy;
const HOLD_TO_MINE=160,TOUCH_SLOP=13;let nextMineAt=0,mineHeld=false,mineTarget=null,mineStarted=0,mineProgress=0,lastMineHint=0;const mineTimes={flower_red:.06,flower_yellow:.06,flower_blue:.06,tall_grass:.09,leaf:.28,grass:.72,dirt:.82,sand:.7,wood:1.35,coal:2.2,iron:2.5,copper:2.5,gold:2.8,diamond:3.2,obsidian:6.5,stone:2.1,furnace:2.4,crafting_table:1.3,planks:1.1};function miningDuration(type){const base=mineTimes[type]||1.1;const speeds={wooden_pickaxe:2,stone_pickaxe:3.2,iron_pickaxe:4.8,diamond_pickaxe:6.5};const tier=speeds[selected]||1;if(["stone","coal","iron","copper","gold","diamond","obsidian","furnace"].includes(type))return base/tier;if(selected?.endsWith("_axe")&&["wood","planks","crafting_table"].includes(type))return base/2.8;if(selected?.endsWith("_shovel")&&["dirt","sand","snow"].includes(type))return base/3;return base}function updateMining(t){const active=mode!=="spectator"&&(mineHeld||(touchGesture&&t-touchGesture.startedAt>=HOLD_TO_MINE));const bar=$("#breakProgress div");if(!active){mineTarget=null;mineProgress=0;updateCrackOverlay(null,0);if(bar)bar.style.width="0%";return}if(t-mineSwingAt>380){swingHand();mineSwingAt=t}const h=aim(),k=h&&h.instanceId!=null?h.object.userData.keys[h.instanceId]:null,type=k?world.get(k):null;if(!k||!type||type==="water"){mineTarget=null;mineProgress=0;updateCrackOverlay(null,0);if(bar)bar.style.width="0%";return}if(!canMineBlock(type)){mineTarget=null;mineProgress=0;updateCrackOverlay(null,0);if(bar)bar.style.width="0%";if(t-lastMineHint>1200){toast(type==="stone"?"Камень добывается только киркой":"Нужна кирка уровнем выше");lastMineHint=t}return}if(k!==mineTarget){mineTarget=k;mineStarted=t;mineProgress=0}mineProgress=Math.min(1,(t-mineStarted)/(miningDuration(type)*1000));updateCrackOverlay(h,mineProgress);if(bar)bar.style.width=(mineProgress*100)+"%";if(mineProgress>=1){breakBlock();mineTarget=null;mineProgress=0;mineStarted=t;updateCrackOverlay(null,0)}}
renderer.domElement.onpointerdown=e=>{if(!started)return;if(e.pointerType==="mouse"&&!isTouchDevice){if(!document.pointerLockElement)renderer.domElement.requestPointerLock?.();return}if(e.pointerType==="touch"){touchGesture={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,startedAt:performance.now(),moved:false,mined:false};renderer.domElement.setPointerCapture?.(e.pointerId);look={id:e.pointerId,x:e.clientX,y:e.clientY}}else if(e.pointerType==="mouse"){touchGesture={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,startedAt:performance.now(),moved:false,mined:false};look={id:e.pointerId,x:e.clientX,y:e.clientY}}};
document.addEventListener("mousemove",e=>{if(started&&document.pointerLockElement===renderer.domElement){player.yaw-=e.movementX*gameSettings.sensitivity*.37;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*gameSettings.sensitivity*.37,-1.565,1.565)}});
renderer.domElement.addEventListener("mousedown",e=>{if(!started||isTouchDevice)return;startAmbientMusic();if(e.button===2){e.preventDefault();if(!document.pointerLockElement){renderer.domElement.requestPointerLock?.();return}if(mode==="survival"&&["mutton","beef","porkchop","cooked_mutton","steak","cooked_porkchop","rotten_flesh"].includes(selected)){rightMouseHeld=true;eatHoldTimer=0}else useSelectedItem()}else if(e.button===0){if(!document.pointerLockElement){renderer.domElement.requestPointerLock?.();return}startAmbientMusic();if(attack()){mineHeld=false;return}mineHeld=true;mineTarget=null;mineStarted=performance.now()}});
addEventListener("mouseup",e=>{if(e.button===0){mineHeld=false;mineTarget=null;mineProgress=0;const bar=$("#breakProgress div");if(bar)bar.style.width="0%"}if(e.button===2){rightMouseHeld=false;eatHoldTimer=0}});
renderer.domElement.addEventListener("contextmenu",e=>e.preventDefault());
renderer.domElement.onpointermove=e=>{if(!touchGesture||touchGesture.id!==e.pointerId)return;const total=Math.hypot(e.clientX-touchGesture.startX,e.clientY-touchGesture.startY);if(total>TOUCH_SLOP)touchGesture.moved=true;if(touchGesture.moved&&look&&look.id===e.pointerId){player.yaw-=(e.clientX-look.x)*gameSettings.sensitivity;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-look.y)*gameSettings.sensitivity,-1.15,.85)}if(look&&look.id===e.pointerId){look.x=e.clientX;look.y=e.clientY}};
function finishWorldTouch(e){if(!touchGesture||touchGesture.id!==e.pointerId)return;const g=touchGesture,duration=performance.now()-g.startedAt,travel=Math.hypot(e.clientX-g.startX,e.clientY-g.startY);if(!g.moved&&travel<=TOUCH_SLOP&&duration<HOLD_TO_MINE)tapAction(e.clientX,e.clientY);touchGesture=null;nextMineAt=0;if(look&&look.id===e.pointerId)look=null}
renderer.domElement.onpointerup=finishWorldTouch;renderer.domElement.onpointercancel=e=>{if(touchGesture&&touchGesture.id===e.pointerId)touchGesture=null;if(look&&look.id===e.pointerId)look=null};
addEventListener("keydown",e=>{if(e.code==="KeyC"){e.preventDefault();keys.KeyC=true;return}if(!e.repeat){const digit=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);if(digit&&!e.ctrlKey&&!e.altKey&&!e.metaKey){const slot=Number(digit[1])-1;selected=hotbarSlots[slot]||null;renderHotbar();save(true);return}}if(e.code==="KeyE"&&!e.repeat){e.preventDefault();toggleInventory();return}if(e.code==="KeyQ"&&!e.repeat){e.preventDefault();dropSelected();return}if(e.code==="ShiftLeft"||e.code==="ShiftRight"){e.preventDefault();if(!e.repeat)setSprint(true)}keys[e.code]=true;if(e.code==="Space"){if(mode==="creative")player.y+=.65;else if(player.grounded){player.vy=6.2;player.grounded=false;sound("jump")}}if(e.code==="KeyF")attack();if(e.code==="KeyI"||e.code==="Tab"){e.preventDefault();toggleInventory()}});addEventListener("keyup",e=>{keys[e.code]=false;if(e.code==="ShiftLeft"||e.code==="ShiftRight")setSprint(false);if(e.code==="KeyC")keys.KeyC=false});addEventListener("blur",()=>{setSprint(false);mineHeld=false;touchGesture=null;look=null;mineTarget=null;mineProgress=0});
function hold(id,prop){const b=$(id);let on=false;b.onpointerdown=e=>{e.preventDefault();on=true;b.setPointerCapture(e.pointerId)};b.onpointerup=b.onpointercancel=()=>on=false;return()=>on}
const flyUp=hold("#flyUpBtn","up"),flyDown=hold("#flyDownBtn","down");const mineButton=$("#mineBtn");if(mineButton){mineButton.onpointerdown=e=>{e.preventDefault();mineHeld=true;mineTarget=null;mineStarted=performance.now();mineButton.setPointerCapture(e.pointerId)};mineButton.onpointerup=mineButton.onpointercancel=()=>{mineHeld=false;mineTarget=null;mineProgress=0;$("#breakProgress div").style.width="0%"}}
function explodeCreeper(mob){
 const x=mob.group.position.x,y=mob.group.position.y,z=mob.group.position.z,radius=3.15;
 scene.remove(mob.group);const index=mobs.indexOf(mob);if(index>=0)mobs.splice(index,1);
 let changed=false;
 for(const [k,type] of [...world.entries()]){const [bx,by,bz]=k.split(",").map(Number);const d=Math.hypot(bx-x,(by-y)*.9,bz-z);if(d<radius&&Math.random()>.12){world.delete(k);if(!["leaf","tall_grass","flower_red","flower_yellow","flower_blue","water"].includes(type))dropItem(type,1,bx,by,bz);if(!legacyWorld)editedBlocks.set(k,null);changed=true}}
 const dx=player.x-x,dy=player.y-y,dz=player.z-z,distance=Math.hypot(dx,dy,dz);
 if(distance<radius+1&&mode==="survival"){
  const force=Math.max(0,1-(distance/(radius+1)))*7.5,horizontal=Math.hypot(dx,dz)||1;
  movePlayerAxis("x",dx/horizontal*force*.42,player.y-1.8);
  movePlayerAxis("z",dz/horizontal*force*.42,player.y-1.8);
  player.vy=Math.max(player.vy,3.8+force*.42);player.grounded=false;fallStartY=player.y;
  const damage=Math.max(0,Math.ceil((radius+1-distance)*4));player.health=Math.max(0,player.health-Math.max(1,damage-Math.floor(armorProtection()*.55)));updateStats();toast("БАБАХ! Взрыв отбросил тебя — урон "+damage);
  if(player.health===0){player.health=20;player.hunger=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}
 }
 else toast("БАБАХ! Крипер взорвался!");
 sound("boom");if(changed)requestMeshRebuild();
}
const hostileArrows=[];
function shootSkeletonArrow(m,dx,dz){
 const origin=new THREE.Vector3(m.group.position.x,m.group.position.y+1.18,m.group.position.z);
 const target=new THREE.Vector3(player.x,player.y-.85,player.z),dir=target.sub(origin).normalize();
 const group=new THREE.Group(),shaft=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.62,5),new THREE.MeshLambertMaterial({color:0x9b754b}));
 shaft.rotation.x=Math.PI/2;group.add(shaft);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.065,.18,5),new THREE.MeshLambertMaterial({color:0xbfc5c6}));tip.rotation.x=-Math.PI/2;tip.position.z=-.37;group.add(tip);
 group.position.copy(origin);group.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,-1),dir);scene.add(group);
 hostileArrows.push({group,dir,age:0});
}
function updateHostileArrows(dt){
 for(let i=hostileArrows.length-1;i>=0;i--){
  const a=hostileArrows[i];a.age+=dt;a.group.position.addScaledVector(a.dir,dt*11);
  if(a.group.position.distanceTo(new THREE.Vector3(player.x,player.y-.9,player.z))<.72&&mode==="survival"){
   player.health=Math.max(0,player.health-3);updateStats();sound("hit");toast("Попадание стрелой скелета!");scene.remove(a.group);hostileArrows.splice(i,1);continue;
  }
  if(a.age>3.2){scene.remove(a.group);hostileArrows.splice(i,1)}
 }
}
function mobTryMove(m,dx,dz,dt,speed){
 const nx=m.group.position.x+dx*speed*dt,nz=m.group.position.z+dz*speed*dt;
 const floor=Math.round(m.group.position.y-m.groundOffset),nextFloor=Math.round(surfaceAt(nx,nz,floor+2)),rise=nextFloor-floor;
 if(rise>1||rise< -2)return false;
 const bx=Math.round(nx),bz=Math.round(nz),feet=nextFloor+1;
 const blocked=(world.get(key(bx,feet,bz))&&world.get(key(bx,feet,bz))!=="water")||(world.get(key(bx,feet+1,bz))&&world.get(key(bx,feet+1,bz))!=="water");
 if(blocked)return false;
 if(rise===1&&m.type!=="chicken"&&m.type!=="rabbit")return false;
 if(rise===1){m.jumpVy=Math.max(m.jumpVy||0,4.2);m.group.position.y+=.12}
 m.group.position.x=nx;m.group.position.z=nz;return true;
}
function updateMobs(dt,t,daylight){
 for(const m of [...mobs]){
  m.phase+=dt*5;
  m.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(m.phase+(i%2?Math.PI:0))*.48});
  if(m.jumpVy){m.group.position.y+=m.jumpVy*dt;m.jumpVy-=13*dt;if(m.jumpVy<0&&m.group.position.y<=surfaceAt(m.group.position.x,m.group.position.z)+m.groundOffset){m.group.position.y=surfaceAt(m.group.position.x,m.group.position.z)+m.groundOffset;m.jumpVy=0}}
  if(m.hit>0){m.hit-=dt;m.group.scale.setScalar(1.12)}else m.group.scale.setScalar(1);
  const dx=player.x-m.group.position.x,dz=player.z-m.group.position.z,d=Math.hypot(dx,dz);
  if(d>30){scene.remove(m.group);mobs.splice(mobs.indexOf(m),1);continue}
  if(m.type==="creeper"&&mode==="survival"){
   if(d<9&&d>1.65){mobTryMove(m,dx/d,dz/d,dt,1.05);m.group.rotation.y=Math.atan2(dx,dz)}
   if(d<2.8){m.fuse+=dt;if(t/1000>=m.nextFuseSound){sound("fuse");m.nextFuseSound=t/1000+Math.max(.13,.48-m.fuse*.16)}m.group.scale.setScalar(1+Math.sin(m.fuse*18)*Math.min(.24,m.fuse*.12));if(m.fuse>1.65){explodeCreeper(m);continue}}
   else m.fuse=Math.max(0,m.fuse-dt*1.8);
  }else if(m.type==="zombie"&&mode==="survival"&&d<13&&d>1.1){
   if(Math.abs(player.y-m.group.position.y)<4){if(!mobTryMove(m,dx/d,dz/d,dt,1.25))m.group.rotation.y+=Math.PI*.55;else m.group.rotation.y=Math.atan2(dx,dz)}
   if(d<1.35&&t%1.5<dt){player.health=Math.max(0,player.health-Math.max(0,1-Math.floor(armorProtection()/4)));sound("hit");updateStats();toast("Зомби атакует!");if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}}
  }else if(m.type==="skeleton"&&mode==="survival"){
   m.group.rotation.y=Math.atan2(dx,dz);
   if(d<17&&d>2.8&&Math.abs(player.y-m.group.position.y)<3.5&&t/1000>=m.nextShot){shootSkeletonArrow(m,dx,dz);m.nextShot=t/1000+2.2+Math.random()*1.1}
  }else if(m.type==="villager"){if(Math.random()<.006)m.group.rotation.y+=(Math.random()-.5)*1.4;mobTryMove(m,Math.sin(m.group.rotation.y),Math.cos(m.group.rotation.y),dt,.18);if(d<4)m.group.rotation.y=Math.atan2(-dx,-dz)}else if(["sheep","cow","pig","chicken","rabbit"].includes(m.type)){
   if(Math.random()<.008)m.group.rotation.y+=(Math.random()-.5)*1.8;
   const speed=m.type==="pig"?.42:m.type==="rabbit"?.62:m.type==="chicken"?.38:.32;
   let moveDir=m.group.rotation.y;
   if(m.fleeUntil>t){moveDir=m.fleeDir;m.group.rotation.y=moveDir}else if(d<5){moveDir=Math.atan2(-dx,-dz);m.group.rotation.y=moveDir}else if(Math.random()<.008)m.group.rotation.y+=(Math.random()-.5)*1.8;
   if(!mobTryMove(m,Math.sin(moveDir),Math.cos(moveDir),dt,speed*(m.fleeUntil>t?2.1:1)))m.group.rotation.y+=Math.PI*(.35+Math.random()*.3);
   if(d<18&&t/1000>=(m.nextCall||0)){sound("animal",m.type);m.nextCall=t/1000+9+Math.random()*17}
  }
  if(m.type==="chicken"&&mode==="survival"&&t/1000>=(m.nextEgg||0)){m.nextEgg=t/1000+55+Math.random()*65;dropItem("egg",1,m.group.position.x,m.group.position.y+.7,m.group.position.z)}
  if(m.type==="rabbit"&&mode==="survival"&&d<7&&d>1.8){m.group.position.x-=dx/d*dt*.9;m.group.position.z-=dz/d*dt*.9;m.group.rotation.y=Math.atan2(-dx,-dz)}
  if(m.type==="zombie"||m.type==="skeleton"){
   if(t-(m.lastCoverScan||0)>850){m.covered=false;for(let yy=Math.floor(m.group.position.y+2);yy<Math.min(140,m.group.position.y+45);yy++){const above=world.get(key(Math.round(m.group.position.x),yy,Math.round(m.group.position.z)));if(above&&above!=="water"){m.covered=true;break}}m.lastCoverScan=t}
   const burning=daylight>.48&&!m.covered;if(m.fire)m.fire.visible=burning;
   if(burning&&mode==="survival"){m.hp-=dt*2.4;if(m.hp<=0){scene.remove(m.group);mobs.splice(mobs.indexOf(m),1);continue}}
  }
  const waterTop=waterSurfaceNear(m.group.position.x,m.group.position.z,m.group.position.y);
  if(waterTop!==null&&["sheep","cow","pig","chicken","rabbit"].includes(m.type)){
   const targetY=waterTop-.72;m.group.position.y+=THREE.MathUtils.clamp(targetY-m.group.position.y,-dt*2.8,dt*3.8);
  }else if(m.type==="zombie"||m.type==="skeleton")m.group.position.y=m.group.position.y;
  else if(!m.jumpVy)m.group.position.y=surfaceAt(m.group.position.x,m.group.position.z)+m.groundOffset;
 }
 updateHostileArrows(dt);
}
function waterSurfaceNear(x,z,referenceY){const bx=Math.floor(x+.5),bz=Math.floor(z+.5);let top=null;for(let y=Math.floor(referenceY+1.8);y>=Math.floor(referenceY-2.8);y--){if(world.get(key(bx,y,bz))==="water"){const candidate=y+.5;if(top===null||candidate>top)top=candidate}}return top}

function waterAtPlayer(){const cx=Math.round(player.x),cz=Math.round(player.z),minY=Math.floor(player.y-2.05),maxY=Math.floor(player.y+.2);let top=null;for(let x=cx-1;x<=cx+1;x++)for(let z=cz-1;z<=cz+1;z++){const dx=Math.max(0,Math.abs(player.x-x)-.5),dz=Math.max(0,Math.abs(player.z-z)-.5);if(dx*dx+dz*dz>.34*.34)continue;for(let y=minY;y<=maxY;y++)if(world.get(key(x,y,z))==="water"){const surface=y+.5;if(top===null||surface>top)top=surface}}return top}
function tick(t){requestAnimationFrame(tick);updateHeldItem();const dt=Math.min(.04,(t-(tick.last||t))/1000);tick.last=t;if(!adminTimeLocked)worldClock+=dt;
 if(started&&t-lastGlowScan>220){lastGlowScan=t;let best=null,bestD=9;
  const bx=Math.round(player.x),by=Math.round(player.y),bz=Math.round(player.z);
  for(let ox=-5;ox<=5;ox++)for(let oy=-5;oy<=5;oy++)for(let oz=-5;oz<=5;oz++){
   const bt=world.get(key(bx+ox,by+oy,bz+oz));if(bt!=="lava"&&bt!=="portal")continue;
   const d=ox*ox+oy*oy+oz*oz;if(d<bestD){bestD=d;best={x:bx+ox,y:by+oy,z:bz+oz,type:bt}}
  }
  if(best){localGlow.position.set(best.x,best.y+.6,best.z);localGlow.color.setHex(best.type==="portal"?0x9b5bff:0xff7628);localGlow.intensity=best.type==="portal"?1.25:1.65;localGlow.distance=best.type==="portal"?9:11}else localGlow.intensity=0;
 }if(rightMouseHeld&&started&&mode==="survival"&&["mutton","beef","porkchop","cooked_mutton","steak","cooked_porkchop","rotten_flesh"].includes(selected)){eatHoldTimer+=dt;if(eatHoldTimer>=1.6){eatHoldTimer=0;if(!eatSelected())rightMouseHeld=false}}else eatHoldTimer=0;if(handSwing>0){handSwing=Math.max(0,handSwing-dt*6);const swing=Math.sin((1-handSwing)*Math.PI);heldItem.rotation.x=0;heldItem.rotation.y=0;heldItem.rotation.z=.48-swing*.42;heldItem.position.y=-.48-swing*.10}else if(heldItemType===null){heldItem.rotation.set(.12,0,.38);heldItem.position.set(.48,-.62,-.90)}else{heldItem.rotation.set(.34,0,-.12);heldItem.position.set(.57,-.53,-1.08)}if(pendingChunks.length||activeChunkJob)processChunkQueue();if(pendingMeshCenters.length)processPendingMeshBuild();if(started){if(t-lastChunkPrune>1800){lastChunkPrune=t;unloadDistantChunks(player.x,player.z)}if(mode==="survival"){const movingNow=Math.hypot(moveX,moveY)>.08||keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD;hungerTimer+=movingNow?dt*(sprintHeld?1.7:1):0;if(hungerTimer>=42){hungerTimer=0;player.hunger=Math.max(0,(player.hunger??20)-1);updateStats()}if(player.hunger<=0){hungerDamageTimer+=dt;if(hungerDamageTimer>=9){hungerDamageTimer=0;player.health=Math.max(0,player.health-1);updateStats();if(player.health===0){player.health=20;player.hunger=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб от голода. Возрождение.")}}}else hungerDamageTimer=0;if(player.hunger>=18&&player.health<20){hungerRegenTimer+=dt;if(hungerRegenTimer>=12){hungerRegenTimer=0;player.hunger=Math.max(0,player.hunger-1);player.health=Math.min(20,player.health+1);updateStats()}}else hungerRegenTimer=0}if(t-(tick.lastBiome||0)>1200){tick.lastBiome=t;const b=biomeAt(Math.floor(player.x),Math.floor(player.z)),names={plains:"Равнины",forest:"Лес",desert:"Пустыня",tundra:"Снежная тайга",swamp:"Болото",mountains:"Горы"};const tag=$("#biomeTag");if(tag)tag.textContent=names[b]||"Равнины"}updateMining(t);const fwd=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw)),right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));let dx=fwd.x*(-moveY)+(keys.KeyW?fwd.x:0)-(keys.KeyS?fwd.x:0)+right.x*moveX+(keys.KeyD?right.x:0)-(keys.KeyA?right.x:0),dz=fwd.z*(-moveY)+(keys.KeyW?fwd.z:0)-(keys.KeyS?fwd.z:0)+right.z*moveX+(keys.KeyD?right.z:0)-(keys.KeyA?right.z:0);const len=Math.hypot(dx,dz);if(len>1){dx/=len;dz/=len}if(len>.08&&player.grounded&&t-lastStepSound>390){sound("step",world.get(key(Math.round(player.x),Math.round(player.z)))||"grass");lastStepSound=t}const swimming=mode==="survival"&&waterAtPlayer()!==null;
 if(swimming){if(t-(tick.lastAirHud||0)>180){tick.lastAirHud=t;updateStats()}player.air=Math.max(0,(player.air??10)-dt);if(player.air<=0){player.air=0;player.airDamageTimer=(player.airDamageTimer||0)+dt;if(player.airDamageTimer>=1){player.airDamageTimer=0;player.health=Math.max(0,player.health-2);updateStats();sound("hit");if(player.health<=0){player.health=20;player.air=10;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты утонул. Возрождение.")}}}}else{player.air=Math.min(10,(player.air??10)+dt*3);player.airDamageTimer=0}
if(len<=.08&&sprintHeld&&!isTouchDevice)setSprint(false);const sprinting=swimming?(keys.ShiftLeft||keys.ShiftRight):(mode==="survival"?sprintHeld:(keys.ShiftLeft||keys.ShiftRight));const crouching=mode==="survival"&&!!keys.KeyC;const speed=swimming?(sprinting?6.8:2.8):mode==="spectator"?(sprinting?17:11):mode==="creative"?(sprinting?13:8):crouching?1.65:(sprinting?7.2:4.7);const nextX=player.x+dx*speed*dt,nextZ=player.z+dz*speed*dt;ensureChunks(nextX,nextZ);const feetNow=player.y-1.8;if(mode==="spectator"){player.x=nextX;player.z=nextZ;player.y+=(flyUp()?1:0)*speed*dt-(flyDown()?1:0)*speed*dt-(keys.KeyC?1:0)*speed*dt+(keys.Space?1:0)*speed*dt;player.vy=0;player.grounded=false}else{movePlayerAxis("x",dx*speed*dt,feetNow);movePlayerAxis("z",dz*speed*dt,feetNow)}const floor=floorAtPlayer(player.x,player.z,player.y)+2.3;if(mode==="creative"||mode==="spectator"){if(mode==="creative"){player.y+=(flyUp()?1:0)*speed*dt-(flyDown()?1:0)*speed*dt-(keys.KeyC?1:0)*speed*dt+(keys.Space?1:0)*speed*dt;player.y=Math.max(floor,Math.min(45,player.y))}}else if(swimming){player.vy-=5.2*dt;if(keys.Space||swimUpHeld)player.vy+=13.5*dt;player.vy=THREE.MathUtils.clamp(player.vy,-3.4,4.2);player.y+=player.vy*dt;const swimFloor=floorAtPlayer(player.x,player.z,player.y)+2.3;if(player.y<swimFloor){player.y=swimFloor;player.vy=0;player.grounded=true}else player.grounded=false;fallStartY=null}else{player.vy-=17*dt;if(player.grounded&&player.vy===0)fallStartY=player.y;player.y+=player.vy*dt;if(player.y<=floor){const impact=fallStartY===null?0:fallStartY-floor;player.y=floor;if(impact>4.2&&mode==="survival"){const damage=Math.min(18,Math.floor((impact-3)*1.7));player.health=Math.max(0,player.health-damage);updateStats();toast(damage>=10?"Жёсткое падение!":`Урон от падения: ${damage}`);if(player.health===0){player.health=20;player.x=0;player.z=0;player.y=surfaceAt(0,0)+2.3;toast("Ты погиб. Возрождение.")}}player.vy=0;player.grounded=true;fallStartY=player.y}else{if(player.grounded)fallStartY=player.y;player.grounded=false}}cloudLayer.position.set(player.x,player.y,player.z);camera.position.set(player.x,player.y-(crouching?.28:0),player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;updateMobs(dt,t,isNight?0:1);updateDrops(dt);updateBlockParticles(dt);updateHitStars(dt);checkPortal();sandTimer+=dt;if(sandTimer>.12){sandTimer=0;let changed=false;const falling=[...fallingSand].sort((a,b)=>Number(a.split(",")[1])-Number(b.split(",")[1]));for(const k of falling){if(!world.has(k)){fallingSand.delete(k);continue}const [sx,sy,sz]=k.split(",").map(Number),below=key(sx,sy-1,sz);if(!world.has(below)&&sy>-36){world.delete(k);world.set(below,"sand");fallingSand.delete(k);fallingSand.add(below);if(world.get(key(sx,sy+1,sz))==="sand")fallingSand.add(key(sx,sy+1,sz));surfaceCache.clear();if(!legacyWorld){editedBlocks.set(k,null);editedBlocks.set(below,"sand")}changed=true}else if(world.get(key(sx,sy-1,sz))){fallingSand.delete(k)}else{fallingSand.add(k)}}if(changed)requestMeshRebuild()}const dayPhase=(worldClock%600)/600,angle=dayPhase*Math.PI*2-Math.PI/2,daylight=(Math.sin(angle)+1)/2;isNight=daylight<.22;const skyDay=new THREE.Color(0x9bd5f1),skyNight=new THREE.Color(0x050914);if(inNether){scene.background.set(0x351018);scene.fog.color.set(0x542027);scene.fog.density=.026;sun.intensity=.04;ambientLight.intensity=.78;moonLight.intensity=0;sun.color.setHex(0xff6845)}else{scene.background.copy(skyNight).lerp(skyDay,THREE.MathUtils.smoothstep(daylight,.10,.58));scene.fog.color.copy(scene.background);scene.fog.density=.11/gameSettings.renderDistance;sun.intensity=.015+daylight*2.75;ambientLight.intensity=.14+daylight*1.12;moonLight.intensity=isNight?.38:0;sun.color.setHSL(.105+daylight*.025,.58,.72)}sun.position.set(player.x+Math.cos(angle)*58,player.y+Math.sin(angle)*58,player.z-22);sun.target.position.set(player.x,0,player.z);sun.target.updateMatrixWorld();moonLight.position.set(player.x-Math.cos(angle)*52,player.y-Math.sin(angle)*52,player.z+18);sunVisual.position.copy(sun.position);moonVisual.position.set(player.x-Math.cos(angle)*58,player.y-Math.sin(angle)*58,player.z-22);sunVisual.visible=daylight>.04;moonVisual.visible=daylight<.68;spawnNightZombies(t);spawnNightSkeletons(t);spawnNightCreepers(t);if(t-lastSave>45000){save(true);lastSave=t}}const coords=$("#coordinates");if(coords&&started)coords.textContent="XYZ: "+Math.floor(player.x)+", "+Math.floor(player.y)+", "+Math.floor(player.z);const interval=1000/gameSettings.fps;if(!tick.lastRender||t-tick.lastRender>=interval){updateTargetOutline(t);renderer.render(scene,camera);tick.lastRender=t}}
requestAnimationFrame(tick);addEventListener("pagehide",()=>{if(started)save(true)});
function resizeGame(){const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.setPixelRatio(Math.min(devicePixelRatio,isTouchDevice ? 1.5 : 2))}
addEventListener("resize",()=>requestAnimationFrame(resizeGame));
addEventListener("orientationchange",()=>setTimeout(resizeGame,120));
if(window.visualViewport)window.visualViewport.addEventListener("resize",()=>requestAnimationFrame(resizeGame));
