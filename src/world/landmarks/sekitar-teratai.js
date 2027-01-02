import * as THREE from 'three';

// Lampiran 1–6: sumbu hall dari ov_c052a120d5. Proporsi fasad dan sayap
// dari foto, bukan ukuran survei. +Z lokal menghadap pengunjung.
export function buildSekitarTeratai(root, sampler, sign, lamp, textures = {}) {
  const material = color => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide });
  const [white, cream, bronze, roof, metal, glass, red, grass, stone, black, water] =
    ['#f6f2e8','#dfceb5','#9a6944','#38363d','#b4bbbf','#233745','#a4312b',
      '#718449','#c6bba6','#353945','#275666'].map(material);
  const panel = material('#ffffff');
  const fins = material('#bd8955');
  const turf = material('#ecedc3');
  const asphalt = material('#aaaaaa');
  panel.map = textures.roofDeckNeutral || null;
  fins.map = textures.roofRibNeutral || null;
  turf.map = textures.grass || null;
  asphalt.map = textures.asphalt || null;
  stone.map = textures.paving || null;
  stone.color.set('#fff8ed');
  roof.map = textures.roofTileNeutral || null;
  roof.color.set('#504c55');
  water.map = textures.riverWater || null;
  water.color.set('#d3f6ff');
  glass.roughness = 0.24;
  glass.color.set('#315067');
  function place(parent, obj, x, y, z, yaw = 0) {
    obj.position.set(x,y,z);
    obj.rotation.y = yaw;
    parent.add(obj);
    return obj;
  }
  function site(name,x,z,yaw=0) {
    const obj = place(root,new THREE.Group(),x-root.position.x,
      sampler.getTerrainHeight(x,z)-root.position.y,z-root.position.z,yaw);
    obj.name = name;
    return obj;
  }
  function mesh(parent, geo, mat, ...pos) {
    const obj = place(parent,new THREE.Mesh(geo,mat),...pos);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  const cube = new THREE.BoxGeometry();
  function box(parent,mat,x,y,z,w,h,d,yaw=0) {
    // UV per bidang dalam satuan dunia, tanpa mengubah kubus bersama.
    const geo = mat.map ? cube.clone() : cube;
    if (mat.map) {
      const { uv, normal } = geo.attributes;
      const size = mat === turf ? 18 : mat === fins ? 10 : 6;
      for (let i=0;i<uv.count;i++) {
        const u = normal.getX(i) ? d : w;
        const v = normal.getY(i) ? d : h;
        uv.setXY(i,uv.getX(i)*u/size,uv.getY(i)*v/size);
      }
    }
    const obj = mesh(parent,geo,mat,x,y,z,yaw);
    obj.scale.set(w,h,d);
    return obj;
  }
  function label(parent,text,mat,h,y,z) {
    place(parent,sign(text,h,0.12,mat),0,y,z);
  }
  const hall = site('convention-hall',-117.1,831.4,-Math.PI/2-0.214);
  box(hall,panel,0,4,0,60,11,29);
  const tile = material('#bd5946');
  tile.map = textures.roofRibNeutral || null;
  for (const s of [-1,1]) {
    const barrel = mesh(hall,new THREE.CylinderGeometry(1,1,s===1?44:60,32),tile,0,9,0);
    const uv = barrel.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getY(i)*(s===1?3:4),uv.getX(i)*6);
    barrel.rotation.z = Math.PI/2;
    barrel.scale.set(s===1?10:8,1,s===1?15.6:15);
    box(hall,white,s*17,6,15,14,10,2);
    for(let i=0;i<11;i++) box(hall,glass,s*(8+i*1.55),9,16.05,1.23,1.5,0.2);
  }
  box(hall,panel,0,6,15,15,13,4);
  function arch(x,w,h,z) {
    const p = new THREE.Shape();
    p.moveTo(-w,0); p.lineTo(-w,h);
    p.quadraticCurveTo(-w,h+w,0,h+1.6*w);
    p.quadraticCurveTo(w,h+w,w,h); p.lineTo(w,0);
    mesh(hall,new THREE.ShapeGeometry(p),glass,x,0.25,z);
    for(const offset of [-0.5,0,0.5]) box(hall,metal,x+offset*w,h/2,z+0.06,0.08,h,0.15);
    for(const y of [h*0.38,h*0.76]) box(hall,metal,x,y,z+0.06,2*w,0.08,0.15);
    box(hall,white,x,h,z+0.06,2*w,0.24,0.15);
  }
  for(const s of [-1,1]) {
    arch(s*3.5,2.4,6.6,17.1);
    for(const x of [10,17]) arch(s*x,1.05,4,16.1);
    box(hall,metal,s*30.1,6,0,0.3,7,21);
    const end = mesh(hall,new THREE.TorusGeometry(10,1.2,6,24,Math.PI),red,s*30.4,0,0,Math.PI/2);
    end.scale.y = 1.25;
  }

  const council = site('dprd-banyumas',-5,857,-Math.PI/2-0.214);
  box(council,turf,0,-1.7,14,136,4.0,65);
  box(council,panel,0,6,0,44,16,32);
  for(const [bottom,top,y,h] of [[48,30,14,4],[30,11,18,11]]) {
    const hip = mesh(council,new THREE.CylinderGeometry(top/Math.SQRT2,bottom/Math.SQRT2,h,4,1,false,Math.PI/4),roof,0,y+h/2,0);
    const uv = hip.geometry.attributes.uv;
    for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)*10,uv.getY(i)*h/6);
    hip.scale.z = 0.79;
  }
  box(council,white,0,12.6,16,45,2.7,1);
  label(council,'DPRD KABUPATEN BANYUMAS',red,1.45,11.6,16.6);
  for (const x of [-9,0,9]) {
    for(let i=-2;i<=2;i++) for(const y of [2.8,7.4])
      box(council,glass,x+i*1.33,y,16.1,1.14,3.7,0.22);
  }
  for(const s of [-1,1]) {
    box(council,fins,19*s,5.7,16,5.5,11.3,0.7);
    for(let i=0;i<18;i++) {
      const a = (i+0.5)*0.052;
      const bay = place(council,new THREE.Group(),s*(22+55*Math.sin(a)),0,55*(1-Math.cos(a)),-s*a);
      box(bay,cream,0,4,0,3.45,12,23);
      box(bay,panel,0,10,0,3.6,0.35,24);
      if(i<12) box(bay,panel,0,10.8,0,3.55,0.48,19).rotation.x=0.07;
      for(const y of [2.8,7.5]) {
        box(bay,glass,0,y,11.55,1.75,3.65,0.25);
        box(bay,white,0,y,11.72,0.12,3.7,0.12);
        box(bay,white,0,y,11.72,1.8,0.12,0.12);
      }
      box(bay,bronze,s*1.13,6,12,0.68,12,1.5);
      box(bay,white,0,5,12,2.5,0.25,1.8);
    }
    box(council,stone,s*35,0.42,36,53,0.2,8,s*0.17);
    const hood = mesh(council,new THREE.CylinderGeometry(6,6,7,24,1,true,0,Math.PI),white,s*60,0.45,29);
    hood.rotation.z = Math.PI/2;
    for(const x of [5,14]) for(const z of [34,43]) {
      box(council,white,s*x,3,z,1,6,1);
      box(council,black,s*x,0.9,z,1.12,1.7,1.12);
    }
  }
  box(council,stone,0,0.48,30,11,0.23,30);
  box(council,white,0,6,25,10,0.52,20);
  box(council,metal,0,6,38,32,0.88,13);
  box(council,glass,0,6.52,38,23,0.22,8);
  for(let i=-4;i<=4;i++) box(council,white,i*2.5,6.68,38,0.1,0.13,8);

  // Parkir timur laut, mengikuti sudut jalan servis w1154995806.
  box(council,stone,0,0.4,58,57,0.33,7);
  for(const s of [-1,1]) {
    box(council,stone,22*s,0.37,49,9,0.35,24,-0.4*s);
  }
  const lot = site('menara-teratai-driveway-parking',-137,769,-0.19);
  box(lot,asphalt,0,-0.65,0,81,2.6,34);
  for(const s of [-1,1]) for(let i=-13;i<=11;i++) {
    if(s>0 && i<-7) continue;
    box(lot,white,i*2.85,0.68,12*s,0.09,0.05,5);
    if((i*7+s+100)%5<2) continue;
    const x=i*2.85+1.42;
    box(lot,i%3?metal:white,x,1.18,12*s,1.92,0.88,4.2);
    box(lot,glass,x,1.77,12*s,1.76,0.48,2.65);
    box(lot,i%3?black:white,x,2.05,12*s,1.69,0.11,2.25);
  }
  for(let i=-5;i<=5;i++) {
    box(lot,bronze,i*8,2,-20,0.5,4,0.5);
    mesh(lot,new THREE.IcosahedronGeometry(3,1),grass,i*8,5,-20);
  }
  box(lot,stone,-44,0.24,-1,10,1.12,42);
  box(lot,stone,7,0.16,22,61,1.04,8);
  box(lot,stone,-22,0.38,19,9,0.64,13);
  box(hall,stone,0,0,24,9,0.44,16);

  // Lampiran 7 dan 9. Dua sayap mengapit balkon melengkung di jalan servis.
  const park = site('madhang-maning-park',-348,1045,-2.13);
  box(park,stone,0,-0.33,9,46,1,23);
  for(const s of [-1,1]) {
    box(park,panel,s*14,2,-2,16,6,11);
    box(park,glass,s*14,6,0,16,3,14);
    box(park,fins,s*14,8,0,16,1.7,15);
    for(let i=0;i<9;i++) box(park,white,s*(6+i*2),5,7.6,0.25,9,0.28);
    box(park,cream,s*14,4.4,7.5,16,0.3,2);
    for(let i=0;i<30;i++) box(park,cream,s*(6+i*0.53),8,7.55,0.095,1.65,0.15);
    for(let i=0;i<6;i++) box(park,glass,s*(7+i*2.55),2.3,3.58,2.12,3.68,0.12);
    const eave = new THREE.Shape();
    eave.moveTo(2,13); eave.quadraticCurveTo(5,10,24,9);
    eave.lineTo(24,8.55); eave.quadraticCurveTo(5,9.3,2,13);
    mesh(park,new THREE.ExtrudeGeometry(eave,{depth:18,bevelEnabled:false}),roof,0,0,-9*s,s<0?Math.PI:0);
  }
  for(const y of [4,7.6])
    mesh(park,new THREE.CylinderGeometry(10,10,0.45,32,1,false,-1.12,2.24),white,0,y,0);
  for(const x of [-6,-3,3,6]) box(park,white,x,3.7,7,0.4,7.4,0.4);
  for(let i=-12;i<=12;i++) {
    const a=i*0.086;
    box(park,i%3===0?bronze:white,9.91*Math.sin(a),4.88,9.91*Math.cos(a),0.11,1.3,0.15,a);
  }
  label(park,'MADHANG MANING PARK',white,0.86,4.35,10);
  box(park,bronze,0,4.84,9.82,17,1.32,0.24);

  // Kontur L dari lampiran 12. Sampel sepanjang tepi agar promenade mengikuti DEM.
  const basin = site('menara-teratai-retention-basin',0,0);
  const bank = [[-666,750],[-593,758],[-635,955],[-531,980],[-524,995],
    [-548,1012],[-583,1094],[-610,1097],[-711,1024],[-715,1010]];
  const elevation = (x,z) => sampler.getTerrainHeight(x,z)-sampler.getTerrainHeight(0,0);
  const outline = new THREE.Shape(bank.map(([x,z])=>new THREE.Vector2(x,-z)));
  const surface = new THREE.ShapeGeometry(outline).rotateX(-Math.PI/2);
  const pos = surface.attributes.position;
  for(let i=0;i<pos.count;i++) pos.setY(i,elevation(pos.getX(i),pos.getZ(i))+0.5);
  const uv = surface.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setXY(i,pos.getX(i)/78,pos.getZ(i)/24);
  mesh(basin,surface,water,0,0,0);
  for(let i=0;i<bank.length;i++) {
    const [x,z] = bank[i], [u,v] = bank[(i+1)%bank.length];
    const length = Math.hypot(u-x,v-z);
    const path = box(basin,stone,(x+u)/2,(elevation(x,z)+elevation(u,v))/2+0.14,
      (z+v)/2,6,1.25,length+2,Math.atan2(u-x,v-z));
    path.rotateX(-Math.atan2(elevation(u,v)-elevation(x,z),length));
  }
  const entry = site('akses-kolam-retensi',-390.8,1052,-2.12);
  box(entry,stone,0,-0.5,60,14,1.6,109);
  box(entry,stone,0,-0.65,133,81,1.95,58);
  for(let i=-12;i<=12;i++) for(const z of [111,130,150])
    box(entry,cream,3*i,0.35,z,0.12,0.04,5);
  const leaf = new THREE.Shape();
  leaf.moveTo(0,1); leaf.bezierCurveTo(-0.3,3,-2.4,4,0,6);
  leaf.bezierCurveTo(-0.5,4.8,2.8,4,0.55,2); leaf.lineTo(0.55,1);
  for(const s of [-1,1]) {
    box(entry,black,7*s,1,10,1.7,2,1.7);
    box(entry,bronze,7*s,1,9.12,1.38,1.4,0.12);
    mesh(entry,new THREE.ExtrudeGeometry(leaf,{depth:0.45,bevelEnabled:false}),red,7*s,0.85,10-0.225*s,s<0?Math.PI:0);
    for(let i=0;i<5;i++) mesh(entry,new THREE.CylinderGeometry(0.105,0.105,0.08,10),black,7*s+s*(0.52+0.25*Math.sin(i)),3.55+i*0.46,9.73).rotation.x=Math.PI/2;
    for(let i=0;i<10;i++) {
      place(entry,lamp(),7.6*s,0.25,14+10*i);
      box(entry,white,9*s,1,14+10*i,0.45,2,0.45);
      box(entry,black,9*s,1,19+10*i,0.16,0.99,10);
      box(entry,bronze,11*s,1.86,15+10*i,0.25,4,0.25);
      mesh(entry,new THREE.IcosahedronGeometry(1.85,1),grass,11*s,4.6,15+10*i);
    }
  }
}

