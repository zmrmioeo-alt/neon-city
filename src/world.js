import * as THREE from 'three';

const neon = (color, intensity=2.2) => new THREE.MeshStandardMaterial({color:0x101a2b, emissive:color, emissiveIntensity:intensity, metalness:.55, roughness:.3});
const box = (w,h,d,mat,x,y,z,parent) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m; };

export function createWorld(scene) {
  const groundMat=new THREE.MeshStandardMaterial({color:0x111827,roughness:.92});
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(520,520),groundMat);ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground);
  const roadMat=new THREE.MeshStandardMaterial({color:0x080d18,roughness:.82});
  const sidewalkMat=new THREE.MeshStandardMaterial({color:0x30394a,roughness:.9});
  const lineMat=new THREE.MeshStandardMaterial({color:0x7d8b9b,emissive:0x293848,emissiveIntensity:.3});
  for(let i=-5;i<=5;i++){
    const z=i*34;box(520,.12,12,roadMat,0,-.035,z,scene);box(520,.18,2,sidewalkMat,0,.03,z-7.3,scene);box(520,.18,2,sidewalkMat,0,.03,z+7.3,scene);
    for(let x=-250;x<250;x+=14)box(5,.025,.18,lineMat,x,.04,z,scene);
    const x=i*34;box(12,.12,520,roadMat,x,-.03,0,scene);box(2,.18,520,sidewalkMat,x-7.3,.03,0,scene);box(2,.18,520,sidewalkMat,x+7.3,.03,0,scene);
  }
  const buildingMats=[0x18263d,0x20243c,0x152d3c,0x25233d,0x1b2b40].map(c=>new THREE.MeshStandardMaterial({color:c,metalness:.45,roughness:.5}));
  const winMat=new THREE.MeshStandardMaterial({color:0xffe6a1,emissive:0xffb74a,emissiveIntensity:1.5});
  const blueWin=new THREE.MeshStandardMaterial({color:0x6aeaff,emissive:0x168dff,emissiveIntensity:1.2});
  for(let gx=-5;gx<5;gx++)for(let gz=-5;gz<5;gz++){
    if(Math.abs(gx)%1===0&&Math.abs(gz)%1===0){
      const cx=gx*34+17,cz=gz*34+17;
      for(let n=0;n<3;n++){
        const x=cx+(n-1)*8+(Math.random()-.5)*2,z=cz+(Math.random()-.5)*9;
        const w=5+Math.random()*3,d=5+Math.random()*4,h=12+Math.random()*48;
        const b=box(w,h,d,buildingMats[Math.floor(Math.random()*buildingMats.length)],x,h/2,z,scene);
        b.geometry.computeVertexNormals();
        const trim=new THREE.Mesh(new THREE.BoxGeometry(w+.18,.22,d+.18),neon(Math.random()>.5?0x00dfff:0xc34dff,1.3));trim.position.set(x,h*.58,z);scene.add(trim);
        for(let yy=3;yy<h-2;yy+=3.8)for(let xx=-w/2+1;xx<w/2-0.4;xx+=1.8){
          const wm=new THREE.Mesh(new THREE.PlaneGeometry(.85,1.35),Math.random()>.5?winMat:blueWin);
          wm.position.set(x+xx,yy,z+d/2+.015);scene.add(wm);
          const wm2=wm.clone();wm2.position.z=z-d/2-.015;wm2.rotation.y=Math.PI;scene.add(wm2);
        }
        if(Math.random()>.55){const antenna=box(.16,3,.16,neon(0xff3dba,2.4),x,h+1.5,z,scene);}
      }
    }
  }
  // Neon gateways and recognizable district landmarks
  const gateMat=neon(0x00eaff,3.8);
  for(const [x,z,labelColor] of [[0,0,0x00eaff],[68,-68,0xff38c8],[-68,68,0x8c65ff]]){
    const frame=new THREE.Group();frame.position.set(x,0,z);scene.add(frame);
    const a=box(.35,8,.35,gateMat,-3.2,4,0,frame),b=box(.35,8,.35,gateMat,3.2,4,0,frame),c=box(6.7,.35,.35,gateMat,0,8,0,frame);
    const pl=new THREE.PointLight(labelColor,18,38);pl.position.set(x,5,z+3);scene.add(pl);
  }
  // Shop exterior
  const shop=new THREE.Group();shop.position.set(17,0,18);scene.add(shop);
  box(11,5,8,new THREE.MeshStandardMaterial({color:0x101b2c,metalness:.4}),0,2.5,0,shop);
  box(11.2,.25,8.2,neon(0xff4bbf,3),0,5.1,0,shop);
  const sign=box(7,.8,.2,neon(0x00eaff,4),0,4.2,4.1,shop);
  const signText=new THREE.Mesh(new THREE.PlaneGeometry(3.5,.5),new THREE.MeshBasicMaterial({color:0xffffff}));signText.position.set(0,4.2,4.22);shop.add(signText);
  // Hidden basement hatch and descent
  const hatch=box(3,.18,3,new THREE.MeshStandardMaterial({color:0x3c4658,metalness:.8}),-25,.15,-20,scene);
  hatch.userData.kind='basement';
  const stairLight=new THREE.PointLight(0x7c3dff,8,24);stairLight.position.set(-25,-1,-20);scene.add(stairLight);
  const streetLights=[];
  for(let x=-220;x<=220;x+=34)for(let z=-220;z<=220;z+=34){
    const pole=box(.16,5,.16,new THREE.MeshStandardMaterial({color:0x263448,metalness:.8}),x+9,2.5,z+9,scene);
    const lamp=new THREE.PointLight(0x4abfff,1.5,17);lamp.position.set(x+9,5,z+9);scene.add(lamp);streetLights.push(lamp);
  }
  return {shopPosition:new THREE.Vector3(17,0,18),basementPosition:new THREE.Vector3(-25,0,-20),streetLights};
}
