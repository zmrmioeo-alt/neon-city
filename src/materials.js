import * as THREE from 'three';

function makeTile(kind, seed=1) {
  const size=512,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  const c=canvas.getContext('2d');let s=seed>>>0;
  const rand=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
  const base=kind==='asphalt'?25:kind==='concrete'?66:kind==='metal'?35:42;
  c.fillStyle='rgb('+base+','+(base+4)+','+(base+12)+')';c.fillRect(0,0,size,size);
  for(let i=0;i<18000;i++){const v=Math.floor(rand()*45);c.fillStyle='rgba('+v+','+(v+3)+','+(v+8)+','+(kind==='asphalt'?.22:.13)+')';const r=rand()*2.2;c.fillRect(rand()*size,rand()*size,r,r);}
  if(kind==='asphalt'){
    c.strokeStyle='rgba(170,190,210,.08)';c.lineWidth=2;
    for(let i=0;i<28;i++){const x=rand()*size,y=rand()*size;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*40,y+rand()*18);c.stroke();}
  } else if(kind==='concrete'){
    c.strokeStyle='rgba(190,205,225,.1)';c.lineWidth=1;
    for(let i=0;i<90;i++){const x=rand()*size,y=rand()*size;c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*60,y+rand()*60);c.stroke();}
  } else if(kind==='metal'){
    for(let y=0;y<size;y+=24){c.fillStyle='rgba(220,240,255,.035)';c.fillRect(0,y,size,2);}
  }
  const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;return tex;
}
export function makeSurface(kind, color, repeat=1) {
  const map=makeTile(kind,kind.length*71+repeat);map.repeat.set(repeat,repeat);
  const rough=makeTile(kind,kind.length*37+4);rough.colorSpace=THREE.NoColorSpace;rough.repeat.set(repeat,repeat);
  return new THREE.MeshStandardMaterial({color,map,roughness:kind==='metal'?.38:.88,metalness:kind==='metal'?.72:.12,roughnessMap:rough,bumpMap:rough,bumpScale:kind==='asphalt'?.055:.025});
}
