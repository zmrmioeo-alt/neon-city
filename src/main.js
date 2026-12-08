import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createWorld } from './world.js';
import { loadActors } from './actors.js';
import './style.css';

const app=document.querySelector('#app');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x080d20);scene.fog=new THREE.FogExp2(0x080d20,.0037);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,700);
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.domElement.className='webgl';renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;app.prepend(renderer.domElement);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.65,.22));
scene.add(new THREE.HemisphereLight(0x8dbdff,0x15101f,1.6));
const moon=new THREE.DirectionalLight(0xb9d8ff,2.1);moon.position.set(-80,120,45);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.camera.left=-120;moon.shadow.camera.right=120;moon.shadow.camera.top=120;moon.shadow.camera.bottom=-120;scene.add(moon);
const world=createWorld(scene);
const clock=new THREE.Clock();
const player=new THREE.Group();scene.add(player);player.position.set(0,0,9);
const bodyMat=new THREE.MeshStandardMaterial({color:0x242b50,metalness:.25,roughness:.48});
const jacket=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,5,12),bodyMat);jacket.position.y=1.12;jacket.castShadow=true;player.add(jacket);
const head=new THREE.Mesh(new THREE.SphereGeometry(.27,24,16),new THREE.MeshStandardMaterial({color:0xe9bd9d,roughness:.7}));head.position.y=1.83;head.castShadow=true;player.add(head);
const visor=new THREE.Mesh(new THREE.BoxGeometry(.34,.075,.06),new THREE.MeshStandardMaterial({color:0x00eaff,emissive:0x00cfff,emissiveIntensity:2}));visor.position.set(0,1.88,.235);player.add(visor);
const legMat=new THREE.MeshStandardMaterial({color:0x11182a,roughness:.8});
const legs=[-1,1].map(x=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(.12,.55,4,8),legMat);m.position.set(x*.17,.43,0);m.castShadow=true;player.add(m);return m;});
let actors={npcs:[],mixers:[],cars:[]};let loaded=false;
const keys={};let yaw=0,pitch=.12,velocity=new THREE.Vector3(),isDriving=false,activeCar=null,energy=100,money=250,xp=0,level=1,mission=0,insideBasement=false;
let lastToast=0;
const missions=[
 {title:'اولین قدم',desc:'به میدان نئون برو و شهر را کشف کن.',target:new THREE.Vector3(0,0,0),reward:100},
 {title:'گشت شبانه',desc:'با یکی از خودروها یک دور کوتاه بزن.',target:null,reward:150},
 {title:'راز زیر شهر',desc:'ورودی مخفی زیرزمین را پیدا کن و سرنخ‌ها را بررسی کن.',target:new THREE.Vector3(-25,0,-20),reward:250},
 {title:'استایل خیابانی',desc:'به فروشگاه کفش برو و یک کفش انتخاب کن.',target:new THREE.Vector3(17,0,18),reward:200}
];
function toast(msg){const el=document.querySelector('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(lastToast);lastToast=setTimeout(()=>el.classList.remove('show'),2300);}
function updateHud(){document.querySelector('#level').textContent=level;document.querySelector('#xp').textContent=xp;document.querySelector('#money').textContent=money;document.querySelector('#mission-title').textContent=missions[mission]?.title||'شهر آزاد';document.querySelector('#mission-desc').textContent=missions[mission]?.desc||'شهر در اختیار توست؛ بگرد و کشف کن.';document.querySelector('#energy-fill').style.width=energy+'%';document.querySelector('#vehicle-label').classList.toggle('hidden',!isDriving);}
function reward(amount){money+=amount;xp+=Math.round(amount*.55);if(xp>=level*180){xp=0;level++;toast('سطح جدید! حالا سطح '+level+' هستی.');}updateHud();}
function finishMission(){const m=missions[mission];if(!m)return;reward(m.reward);toast('مأموریت کامل شد · +'+m.reward+' ◈');mission++;updateHud();}
function panel(title,html){const p=document.querySelector('#panel');document.querySelector('#panel-content').innerHTML='<h2>'+title+'</h2>'+html;p.classList.remove('hidden');}
function closePanel(){document.querySelector('#panel').classList.add('hidden');}
document.querySelector('#close-panel').onclick=closePanel;
function openShoes(){panel('فروشگاه کفش / STREET KICKS','<p>استایل خیابانی‌ات را انتخاب کن. هر کفش ظاهر و حس متفاوتی به شخصیت می‌دهد.</p><div class="panel-grid"><div class="item"><b>CYBER RUNNER</b><small>سبک نئونی · 120 ◈</small><button data-buy="120" data-name="CYBER RUNNER">خرید</button></div><div class="item"><b>VOID HIGH</b><small>مشکی بنفش · 180 ◈</small><button data-buy="180" data-name="VOID HIGH">خرید</button></div><div class="item"><b>CHROME X</b><small>کروم براق · 240 ◈</small><button data-buy="240" data-name="CHROME X">خرید</button></div><div class="item"><b>PHOTON PRO</b><small>نسخه ویژه · 350 ◈</small><button data-buy="350" data-name="PHOTON PRO">خرید</button></div></div>');}
document.addEventListener('click',e=>{const b=e.target.closest('[data-buy]');if(!b)return;const price=+b.dataset.buy;if(money<price){toast('اعتبار کافی نداری!');return;}money-=price;bodyMat.color.set(b.dataset.name==='CHROME X'?0x8ca8b8:b.dataset.name==='VOID HIGH'?0x49305e:b.dataset.name==='PHOTON PRO'?0x36d9d4:0x242b50);reward(25);toast('خرید شد: '+b.dataset.name);closePanel();});
function openMissions(){panel('دفتر مأموریت‌ها','<p>پیشرفتت را در شهر دنبال کن.</p><div class="item"><b>۱. اولین قدم</b><small>رسیدن به میدان نئون · جایزه 100</small></div><div class="item"><b>۲. گشت شبانه</b><small>رانندگی با خودرو · جایزه 150</small></div><div class="item"><b>۳. راز زیر شهر</b><small>کشف اتاق پرونده‌ها · جایزه 250</small></div><div class="item"><b>۴. استایل خیابانی</b><small>خرید کفش · جایزه 200</small></div>');}
function openHelp(){panel('راهنمای شهر','<p><b>W A S D</b> حرکت · <b>Shift</b> دویدن · <b>Space</b> پرش · <b>E</b> تعامل، ورود یا خروج خودرو · حرکت موس برای چرخاندن دوربین.</p><p>نزدیک درگاه بنفش در مختصات جنوب‌غربی، ورودی یک زیرزمین مخفی را پیدا می‌کنی. اتاق زیرزمین یک فضای معمایی و پرونده‌محور است؛ سرنخ‌ها را بررسی کن تا مأموریت را جلو ببری.</p><p>برای بهترین تجربه از کامپیوتر و مرورگر به‌روز استفاده کن.</p>');}
function openMap(){panel('نقشه شهر','<p>میدان نئون در مرکز شهر، فروشگاه کفش در شرق و ورودی زیرزمین در جنوب‌غربی قرار دارد. از نقشه کوچک پایین صفحه برای جهت‌یابی استفاده کن.</p><div class="item"><b>NEON PLAZA</b><small>مرکز شهر · نقطه شروع</small></div><div class="item"><b>STREET KICKS</b><small>فروشگاه کفش · شرق</small></div><div class="item"><b>THE UNDERLINE</b><small>ورودی زیرزمین · جنوب‌غربی</small></div>');}
document.querySelectorAll('.quick-menu button').forEach(b=>b.onclick=()=>({ 'map-panel':openMap,'wardrobe':openShoes,'missions':openMissions,'help':openHelp}[b.dataset.panel])());
function buildBasement(){
 const room=new THREE.Group();room.position.set(-25,-15,-20);scene.add(room);
 const wall=new THREE.MeshStandardMaterial({color:0x151a2b,roughness:.9}),floor=new THREE.MeshStandardMaterial({color:0x080b14,roughness:.95});
 const mk=(w,h,d,x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;room.add(m);return m;};
 mk(25,.5,20,0,-1,0,floor);mk(25,7,.5,0,2,-10,wall);mk(.5,7,20,-12.5,2,0,wall);mk(.5,7,20,12.5,2,0,wall);mk(25,7,.5,0,2,10,wall);
 for(let i=0;i<5;i++){const light=new THREE.PointLight(i%2?0x9b48ff:0x00dfff,3,14);light.position.set(-8+i*4,5,0);room.add(light);mk(2.2,1.2,.12, -8+i*4,1.1,-9.6,new THREE.MeshStandardMaterial({color:0x26344a,emissive:0x10243d}));}
 // Evidence wall: photos, maps and a case board, no graphic content.
 const board=mk(7,3,.18,0,2.5,-9.55,new THREE.MeshStandardMaterial({color:0x392b2c}));
 for(let i=0;i<4;i++){const clue=mk(1.05,1.1,.08,-2.5+i*1.65,2.7,-9.4,new THREE.MeshStandardMaterial({color:[0xb9c4cb,0x8e9eb6,0xc3a77c,0x9b8cbf][i],emissive:0x211c30}));clue.userData.clue=true;}
 const desk=mk(5,.25,1.5,0,.7,-3,new THREE.MeshStandardMaterial({color:0x40313a,metalness:.4}));mk(.18,1.4,.18,-2,.0,-3,wall);mk(.18,1.4,.18,2,.0,-3,wall);
 const screen=mk(1.8,1.1,.08,0,1.5,-3.6,new THREE.MeshStandardMaterial({color:0x062b3c,emissive:0x00b8e8,emissiveIntensity:1.6}));
 const lamp=new THREE.PointLight(0x9b46ff,6,20);lamp.position.set(0,4,1);room.add(lamp);
 return room;
}
const basement=buildBasement();
function interact(){
 if(insideBasement){finishMissionIfClue();return;}
 if(isDriving){isDriving=false;activeCar.occupied=false;player.position.copy(activeCar.object.position).add(new THREE.Vector3(2,0,0));activeCar=null;toast('از خودرو پیاده شدی.');updateHud();return;}
 let nearest=null,dist=Infinity;
 for(const car of actors.cars){const d=player.position.distanceTo(car.object.position);if(d<5&&d<dist&&!car.occupied){nearest={type:'car',ref:car};dist=d;}}
 const shopD=player.position.distanceTo(world.shopPosition);if(shopD<7&&shopD<dist){nearest={type:'shop'};dist=shopD;}
 const baseD=player.position.distanceTo(world.basementPosition);if(baseD<7&&baseD<dist){nearest={type:'basement'};dist=baseD;}
 if(nearest?.type==='car'){activeCar=nearest.ref;isDriving=true;activeCar.occupied=true;toast('سوار خودرو شدی · WASD برای رانندگی');updateHud();}
 else if(nearest?.type==='shop')openShoes();
 else if(nearest?.type==='basement'){insideBasement=true;player.position.set(-25,-15,-12);toast('به زیرزمین مخفی رسیدی. سرنخ‌ها را بررسی کن.');}
 else toast('چیزی برای تعامل نزدیکت نیست.');
}
function finishMissionIfClue(){toast('پرونده بررسی شد؛ سرنخ ثبت شد.');if(mission===2)finishMission();insideBasement=false;player.position.set(-25,0,-14);}
window.addEventListener('keydown',e=>{keys[e.code]=true;if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.code==='KeyE')interact();if(e.code==='Escape')closePanel();});
window.addEventListener('keyup',e=>keys[e.code]=false);
renderer.domElement.addEventListener('click',()=>{if(!document.querySelector('#panel').classList.contains('hidden'))return;if(document.pointerLockElement!==renderer.domElement&&innerWidth>700)renderer.domElement.requestPointerLock?.();});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch+e.movementY*.0015,-.1,.55);}});
const touchMap={forward:'KeyW',back:'KeyS',left:'KeyA',right:'KeyD',action:'KeyE'};
for(const [id,key] of Object.entries(touchMap)){const el=document.getElementById(id);if(el){el.addEventListener('pointerdown',e=>{e.preventDefault();if(key==='KeyE')interact();else keys[key]=true;});el.addEventListener('pointerup',()=>keys[key]=false);el.addEventListener('pointerleave',()=>keys[key]=false);}}
document.querySelector('#loading span').textContent='در حال بارگذاری مدل‌های سه‌بعدی...';
actors=await loadActors(scene);
loaded=true;
document.querySelector('#loading').style.opacity='0';setTimeout(()=>document.querySelector('#loading').remove(),850);document.querySelector('#hud').classList.remove('hidden');
if(actors.hasRobot&&actors.hasCar)toast('مدل‌های سه‌بعدی آماده‌اند. به NEON CITY خوش آمدی!');
else toast('شهر آماده است؛ بعضی مدل‌های آنلاین در دسترس نبودند و جایگزین شدند.');
updateHud();
const mapCanvas=document.querySelector('#map'),ctx=mapCanvas.getContext('2d');
function drawMap(){ctx.clearRect(0,0,160,160);ctx.fillStyle='#091326';ctx.fillRect(0,0,160,160);ctx.strokeStyle='#293c58';ctx.lineWidth=4;for(let i=0;i<160;i+=22){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,160);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(160,i);ctx.stroke();}ctx.fillStyle='#ff4cc9';ctx.fillRect(91,91,5,5);ctx.fillStyle='#a45aff';ctx.fillRect(38,38,5,5);ctx.fillStyle='#00f0ff';ctx.beginPath();ctx.arc(80+player.position.x*.27,80+player.position.z*.27,4,0,Math.PI*2);ctx.fill();}
const cameraOffset=new THREE.Vector3();
function animate(){
 requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.035);const t=clock.elapsedTime;
 for(const m of actors.mixers)m.update(dt);
 // NPCs wander around their own small neighborhood and steer away from the player.
 for(const npc of actors.npcs){const o=npc.object;const delta=npc.target.clone().sub(o.position);if(delta.length()<2){npc.target.set(npc.origin.x+(Math.random()-.5)*16,0,npc.origin.z+(Math.random()-.5)*16);}else{o.position.addScaledVector(delta.normalize(),npc.speed*dt);o.rotation.y=Math.atan2(delta.x,delta.z);}if(o.position.distanceTo(player.position)<2.4){const away=o.position.clone().sub(player.position).setY(0).normalize();o.position.addScaledVector(away,dt*2.8);}}
 if(!isDriving){
   const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),side=(keys.KeyD?1:0)-(keys.KeyA?1:0);
   const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));const right=new THREE.Vector3(dir.z,0,-dir.x);
   const move=dir.multiplyScalar(forward).add(right.multiplyScalar(side));if(move.lengthSq()>0){move.normalize();const speed=keys.ShiftLeft||keys.ShiftRight?10:5.4;player.position.addScaledVector(move,speed*dt);player.rotation.y=Math.atan2(move.x,move.z);legs[0].rotation.x=Math.sin(t*10)*.55;legs[1].rotation.x=-Math.sin(t*10)*.55;}else{legs.forEach(l=>l.rotation.x=0);}
   if(keys.Space&&player.position.y<.03)velocity.y=6;
   if(!insideBasement){velocity.y-=18*dt;player.position.y=Math.max(0,player.position.y+velocity.y*dt);if(player.position.y===0)velocity.y=0;}else{player.position.y=-15;velocity.y=0;}
 }else if(activeCar){
   const throttle=(keys.KeyW?1:0)-(keys.KeyS?1:0),steer=(keys.KeyA?1:0)-(keys.KeyD?1:0);
   activeCar.heading+=steer*dt*(Math.abs(throttle)+.15)*1.6;activeCar.object.rotation.y=activeCar.heading;
   activeCar.object.position.x+=Math.sin(activeCar.heading)*throttle*dt*23;activeCar.object.position.z+=Math.cos(activeCar.heading)*throttle*dt*23;
   player.position.copy(activeCar.object.position);player.position.y=0;
 }
 const target=isDriving?activeCar.object.position:player.position;
 const distance=8.5;cameraOffset.set(Math.sin(yaw)*distance,3.8+pitch*3,Math.cos(yaw)*distance);camera.position.lerp(target.clone().add(cameraOffset),1-Math.pow(.001,dt));camera.lookAt(target.x,target.y+1.25,target.z);
 document.querySelector('#district').textContent=insideBasement?'THE UNDERLINE':player.position.length()<35?'مرکز نئون':player.position.x>35?'منطقه شرقی':player.position.z>35?'محله جنوبی':'منطقه صنعتی';
 if(!insideBasement&&mission===0&&player.position.distanceTo(missions[0].target)<9)finishMission();
 if(!insideBasement&&mission===1&&isDriving){finishMission();}
 if(!insideBasement&&mission===3&&player.position.distanceTo(world.shopPosition)<7)document.querySelector('#hint').textContent='E را بزن تا فروشگاه کفش باز شود';
 else document.querySelector('#hint').textContent=isDriving?'WASD رانندگی · E خروج از خودرو':'WASD حرکت · Shift دویدن · Space پرش · E تعامل';
 drawMap();composer.render();
}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);});
