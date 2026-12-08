import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export async function loadActors(scene) {
  const loader=new GLTFLoader();
  let robot=null,carModel=null;
  const load=(url)=>new Promise(resolve=>loader.load(url,g=>resolve(g),undefined,()=>resolve(null)));
  const [r,c]=await Promise.all([
    load('https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb'),
    load('https://threejs.org/examples/models/gltf/ferrari.glb')
  ]);
  if(r)robot=r; if(c)carModel=c;
  const npcs=[],mixers=[];
  const spots=[[-10,9],[12,-18],[-40,34],[55,14],[-65,-55],[80,40],[35,75],[-90,12]];
  for(let i=0;i<spots.length;i++){
    let obj;
    if(robot){obj=clone(robot.scene);obj.scale.setScalar(.72);obj.position.set(spots[i][0],0,spots[i][1]);obj.rotation.y=Math.random()*Math.PI*2;scene.add(obj);
      const mixer=new THREE.AnimationMixer(obj);if(robot.animations?.length){const clip=robot.animations.find(a=>/walking|walk/i.test(a.name))||robot.animations[0];mixer.clipAction(clip).play();}mixers.push(mixer);
    }else{
      obj=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.9,4,8),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(i/spots.length,.65,.55),roughness:.65}));body.position.y=1;obj.add(body);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshStandardMaterial({color:0xf0c7a6}));head.position.y=1.8;obj.add(head);obj.position.set(spots[i][0],0,spots[i][1]);scene.add(obj);
    }
    npcs.push({object:obj,origin:obj.position.clone(),target:new THREE.Vector3(spots[i][0]+Math.random()*12-6,0,spots[i][1]+Math.random()*12-6),speed:1+Math.random()*.55,phase:Math.random()*8,name:['آراد','نیلا','سام','رها','مانی','آوا','کیان','دانیال'][i]});
  }
  const cars=[];
  const carSpots=[[-16,4,0],[35,-34,Math.PI/2],[-68,34,Math.PI],[102,-68,Math.PI/2],[0,102,0]];
  for(let i=0;i<carSpots.length;i++){
    let obj;
    if(carModel){obj=clone(carModel.scene);obj.scale.setScalar(.72);obj.rotation.y=carSpots[i][2];}
    else{obj=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(2.2,.7,4.3),new THREE.MeshStandardMaterial({color:[0x16d9ed,0xe73c9d,0x745dff,0xd4e8f0,0xffb52e][i],metalness:.75,roughness:.22}));base.position.y=.7;obj.add(base);const top=new THREE.Mesh(new THREE.BoxGeometry(1.7,.65,2),new THREE.MeshStandardMaterial({color:0x111b2d,metalness:.6,roughness:.2}));top.position.set(0,1.3,-.25);obj.add(top);}
    obj.position.set(carSpots[i][0],0,carSpots[i][1]);scene.add(obj);cars.push({object:obj,heading:carSpots[i][2],occupied:false});
  }
  return {npcs,mixers,cars,hasRobot:!!robot,hasCar:!!carModel};
}
