import * as THREE from 'three';
import { BUNG_KARNO_WIDTH } from '../../core/road-profile.js';

export const GERILYA_BRIDGE_ID = 'w997599880';
// Digitized from the three-point satellite overlay in Tahap 1.
export const GERILYA_WATER = { id: 'gerilya-tesda-water', r: [
  -151,194, -140,197, -136,202, -136,208, -137,216, -141,224,
  -146,233, -152,230, -156,222, -156,213, -154,202,
] };
const island = [[-126.30,195.44],[-115.60,197.74],[-124.80,210.44]];
const closedWays = new Set(['w189172332','w1359144604','w997599879',GERILYA_BRIDGE_ID]);
const vector = ([x,z]) => new THREE.Vector2(x,z);

export function trimGerilyaRoad(road) {
  if (closedWays.has(road.id)) return [];
  const p = road.p;
  const cut = (x,z) => p.findIndex((v,i) => i%2===0 && v===x && p[i+1]===z);
  switch (road.id) {
    case 'w774902101': return p.slice(cut(-162,176.9));
    case 'w961903478': return p.slice(0,cut(-78.3,201.9)+2);
    case 'w997599877': return p.slice(cut(-157.3,300));
    default: return p;
  }
}

export function gerilyaTreeInFrame({x,z}) {
  const frame = [[-183.8,173.9],[-69.4,160.5],[-56.8,268.8],[-171.2,282.1]];
  return frame.every(([a,b],i) => {
    const [c,d] = frame[(i+1)%frame.length];
    return (c-a)*(z-b)-(d-b)*(x-a)>=0;
  });
}

function section(center, next, width) {
  const p = vector(center);
  const n = vector(next).sub(p).normalize();
  n.set(-n.y,n.x).multiplyScalar(width/2);
  return [p.clone().sub(n),p.clone().add(n)];
}
const [wn,ws] = section([-162,176.9],[-80.2,196.9],11.5);
const [en,es] = section([-78.3,201.9],[-54.5,209.5],11.5);
const [se,sw] = section([-157.3,300],[-171.7,317.9],BUNG_KARNO_WIDTH);
const axisA = vector([-128.5,222]);
const axisB = vector([-145.5,275]);
const tangent = axisB.clone().sub(axisA).normalize();
const across = new THREE.Vector2(tangent.y,-tangent.x);
const side = (p, offset) => p.clone().addScaledVector(across,offset);
const roadHalf = BUNG_KARNO_WIDTH/2;
const deckHalf = 10.9;
const eastStart = side(axisA,roadHalf), eastEnd = side(axisB,roadHalf);
const westStart = side(axisA,-roadHalf), westEnd = side(axisB,-roadHalf);
const curve = (a,b,c,d) => new THREE.CubicBezierCurve(a,vector(b),vector(c),d).getPoints(14);

const east = [
  ...curve(es,[-105,199],[-115,206],eastStart),
  eastEnd,
  ...curve(eastEnd,[-143,287],[-150,297],se).slice(1),
];
const west = [
  ...curve(sw,[-160,296],[-155,287],westEnd),
  westStart,
  ...curve(westStart,[-135,195],[-142,190],ws).slice(1),
];
const north = Array.from({length:21},(_,i)=>wn.clone().lerp(en,i/20));
export const GERILYA_PAVEMENT = [...north,...east,...west];

function surface(parent,name,positions,material,uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  if (uv) g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g,material);
  mesh.name = name;
  mesh.receiveShadow = true;
  parent.add(mesh);
}

export function buildBungKarnoSidewalk(walks,sampler,textures) {
  const positions=[],uv=[],colors=[];
  const gray=new THREE.Color('#aaa69d'), brown=new THREE.Color('#a1846a');
  const white=new THREE.Color('#edebe1'), dark=new THREE.Color('#4d4b46');
  const yellow=new THREE.Color('#e2aa48');
  const quad=(points,color)=>{
    for(const j of [0,1,2,0,2,3]){
      const [x,z,lift]=points[j];
      positions.push(x,sampler.getTerrainHeight(x,z)+lift,z);
      uv.push(x/3,z/3);
      colors.push(color.r,color.g,color.b);
    }
  };
  for(const [inner,outer] of walks){
    let distance=0;
    for(let i=1;i<inner.length;i++){
      const a=inner[i-1],b=inner[i],c=outer[i-1],d=outer[i];
      const length=a.distanceTo(b);
      if(length<0.001) continue;
      const steps=Math.ceil(length/0.85);
      const point=(t,w,h)=>{
        const p=a.clone().lerp(b,t).lerp(c.clone().lerp(d,t),w);
        return [p.x,p.y,h];
      };
      for(let j=0;j<steps;j++){
        const t=j/steps,u=(j+1)/steps;
        const s=distance+length*(t+u)/2;
        quad([point(t,0,0.49),point(t,1,0.49),point(u,1,0.49),point(u,0,0.49)],Math.floor(s/4)%2?brown:gray);
        quad([point(t,0,0.49),point(u,0,0.49),point(u,0,0.335),point(t,0,0.335)],Math.floor(s/0.83)%2?dark:white);
        quad([point(t,0.76,0.506),point(t,0.82,0.506),point(u,0.82,0.506),point(u,0.76,0.506)],yellow);
      }
      distance+=length;
    }
  }
  const group=new THREE.Group();
  if(positions.length){
    const m=new THREE.MeshStandardMaterial({map:textures.paving || null,roughness:0.9,vertexColors:true,side:THREE.DoubleSide});
    surface(group,'bung-karno-trotoar',positions,m,uv);
    group.children[0].geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  }
  return group;
}

export function buildGerilyaJunction(sampler,textures) {
  const group = new THREE.Group();
  group.name = 'gerilya-soedirman';
  const material = (color,map=null) => new THREE.MeshStandardMaterial({color,map,roughness:0.87,side:THREE.DoubleSide});
  const y = p => sampler.getTerrainHeight(p.x,p.y)+0.34;
  const pos = p => [p.x,y(p),p.y];
  const triangles = THREE.ShapeUtils.triangulateShape(GERILYA_PAVEMENT,[]);
  const pavement = triangles.flatMap(face=>face.flatMap(i=>pos(GERILYA_PAVEMENT[i])));
  // Use the unpainted center of the shared Sudirman asphalt texture on the junction.
  const uv = triangles.flatMap(face=>face.flatMap(i=>{
    const {x,y:z}=GERILYA_PAVEMENT[i];
    return [0.39+(x+170)/430,z/18];
  }));
  surface(group,'gerilya-aspal',pavement,material('#eceff2',textures.roadMajor || textures.asphalt),uv);

  function strip(path,width,lift,mat,name) {
    const faces = [];
    for(let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i];
      const n=b.clone().sub(a).normalize();
      n.set(-n.y,n.x).multiplyScalar(width/2);
      const p=[a.clone().add(n),a.clone().sub(n),b.clone().sub(n),b.clone().add(n)];
      for(const j of [0,1,2,0,2,3]) faces.push(p[j].x,y(p[j])+lift,p[j].y);
    }
    if(faces.length) surface(group,name,faces,mat);
  }

  const paint = material('#eeeae0');
  const corners = island.map(vector);
  strip([...corners,corners[0]],0.16,0.055,paint,'gerilya-tepi-pulau');
  const [a,b,c] = corners;
  for(let i=1;i<=14;i++) {
    const t=i/15;
    strip([a.clone().lerp(b,t),a.clone().lerp(c,t)],0.19,0.056,paint,'gerilya-arsir');
  }
  for(let i=0;i<12;i++) {
    const start=axisA.clone().lerp(axisB,(i+0.25)/12);
    const end=start.clone().addScaledVector(tangent,2.25);
    strip([start,end],0.15,0.055,paint,'gerilya-marka-tengah');
  }

  function paintDashes(from,to) {
    const a=vector(from),b=vector(to),direction=b.clone().sub(a).normalize();
    const length=a.distanceTo(b);
    for(let m=1;m+2<length;m+=6) {
      strip([a.clone().addScaledVector(direction,m),a.clone().addScaledVector(direction,m+2.8)],
        0.15,0.054,paint,'gerilya-marka-sudirman');
    }
  }
  paintDashes([-162,176.9],[-135,184.9]);
  paintDashes([-108,192.9],[-78.3,201.9]);
  paintDashes(axisB.toArray(),[-157.3,300]);
  strip(north.map(p=>p.clone().add(new THREE.Vector2(-0.1,0.34))),0.14,0.052,paint,'gerilya-marka-tepi');

  const concrete=material('#c6beb0');
  const steel=material('#ecebe5');
  const wood=material('#b2a38e');
  function beam(a,b,width,height,mat) {
    const from=new THREE.Vector3(...a), to=new THREE.Vector3(...b);
    const delta=to.clone().sub(from);
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,delta.length(),height),mat);
    mesh.position.copy(from).lerp(to,0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
  }
  function sidewalk(path,startSection,endSection) {
    return path.map((p,i)=>{
      const incoming=p.clone().sub(path[Math.max(0,i-1)]).normalize();
      const outgoing=path[Math.min(path.length-1,i+1)].clone().sub(p).normalize();
      const edge=incoming.add(outgoing).normalize();
      const normal=new THREE.Vector2(edge.y,-edge.x);
      const atCut=i===0?startSection:i===path.length-1?endSection:null;
      if(atCut) normal.copy(atCut);
      return p.clone().addScaledVector(normal,1.6);
    });
  }
  const northOutside=sidewalk(north,wn.clone().sub(ws).normalize(),en.clone().sub(es).normalize());
  const eastOutside=sidewalk(east,es.clone().sub(en).normalize(),se.clone().sub(sw).normalize());
  const westOutside=sidewalk(west,sw.clone().sub(se).normalize(),ws.clone().sub(wn).normalize());
  const walks=[];
  for(const [edge,outer] of [[north,northOutside],[east,eastOutside],[west,westOutside]]) {
    let start=0;
    for(let i=1;i<edge.length;i++) {
      const x=(outer[i-1].x+outer[i].x)/2;
      const acrossBridge=edge[i-1].equals(eastStart)&&edge[i].equals(eastEnd)
        || edge[i-1].equals(westEnd)&&edge[i].equals(westStart);
      if(acrossBridge || (edge===east && x>=-97.8 && x<=-90.9)) {
        if(i-start>=2) walks.push([edge.slice(start,i),outer.slice(start,i)]);
        start=i;
      }
    }
    if(edge.length-start>=2) walks.push([edge.slice(start),outer.slice(start)]);
  }
  for(const sign of [-1,1]) {
    const samples=Array.from({length:21},(_,i)=>axisA.clone().lerp(axisB,i/20));
    walks.push([samples.map(p=>side(p,sign*roadHalf)),samples.map(p=>side(p,sign*deckHalf))]);
  }
  group.add(buildBungKarnoSidewalk(walks,sampler,textures));
  for(const [outer,min,max] of [[northOutside,-154,-125],[westOutside,-155,-137]]) {
    const path=outer.filter(p=>p.x>=min && p.x<=max && p.y<203);
    for(let i=0;i<path.length;i++) {
      const p=path[i],q=path[i+1];
      if(outer===westOutside && p.y<184) continue;
      const post=[p.x,y(p)-0.12,p.y];
      beam(post,[p.x,y(p)+0.84,p.y],0.14,0.14,steel);
      if(!q || q.distanceTo(p)>4.7 || (outer===westOutside && q.y<184)) continue;
      for(const h of [0.36,0.81]) beam([p.x,y(p)+h,p.y],[q.x,y(q)+h,q.y],0.10,0.11,steel);
    }
  }
  for(const s of [-1,1]) {
    const rail = t => side(axisA.clone().lerp(axisB,t),s*deckHalf);
    const slab=[];
    for(let i=0;i<20;i++) {
      const a=rail(i/20),b=rail((i+1)/20);
      const insideA=side(a,-s*(deckHalf-roadHalf)),insideB=side(b,-s*(deckHalf-roadHalf));
      const quads=[[a,b,insideB,insideA,0],[a,a,b,b,1],[insideA,insideB,b,a,2]];
      for(const [p,q,r,v,face] of quads) {
        const verts=[p,q,r,v];
        for(const j of [0,1,2,0,2,3]) {
          const pt=verts[j];
          slab.push(pt.x,y(pt)+(face===2 || face===1&&(j===1||j===2)?-0.62:-0.022),pt.y);
        }
      }
      const level=(p,h)=>[p.x,y(p)+h,p.y];
      beam(level(a,0.98),level(b,0.98),0.11,0.12,steel);
      beam(level(a,0.51),level(b,0.51),0.08,0.10,steel);
      beam(level(a,0.04),level(a,1.02),0.16,0.16,concrete);
    }
    surface(group,'gerilya-bibir-dek',slab,concrete);
  }
  const underside=[];
  for(let i=0;i<20;i++) {
    const a=axisA.clone().lerp(axisB,i/20),b=axisA.clone().lerp(axisB,(i+1)/20);
    for(const p of [side(a,-deckHalf),side(a,deckHalf),side(b,deckHalf),side(a,-deckHalf),side(b,deckHalf),side(b,-deckHalf)])
      underside.push(p.x,y(p)-0.62,p.y);
  }
  surface(group,'gerilya-bawah-dek',underside,concrete);

  const pa=vector([-155.5,212.8]),pb=vector([-134.4,202.7]);
  const hub=vector([-144.7,208]);
  const boardY=y(pa)-0.2;
  beam([pa.x,boardY,pa.y],[pb.x,boardY,pb.y],2.8,0.32,wood);
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(3.1,3.1,0.38,40),wood);
  platform.position.set(hub.x,boardY,hub.y);
  platform.receiveShadow=true;
  group.add(platform);

  const frameSteel=material('#bec4c0');
  const springAngle=0.435;
  const crownBase=15.5-deckHalf;
  const ribAt=(p,angle,inset=0)=>{
    const endAngle=Math.min(angle,Math.PI-angle);
    const crownAngle=Math.max(0,(endAngle-springAngle)*Math.PI/(Math.PI-2*springAngle));
    const crownRadius=deckHalf-inset;
    const footTuck=0.38*Math.max(0,1-endAngle/springAngle)**2;
    const offset=(angle<=Math.PI/2?1:-1)*(crownRadius*Math.cos(crownAngle)-footTuck);
    const edge=side(p,offset);
    const baseY=THREE.MathUtils.lerp(y(side(p,-deckHalf)),y(side(p,deckHalf)),0.5+offset/(2*deckHalf));
    // shortcut: model the photographed spring line until measured elevations are available.
    const rise=crownBase*Math.min(1,endAngle/springAngle)+crownRadius*Math.sin(crownAngle);
    return new THREE.Vector3(edge.x,baseY+0.17+rise,edge.y);
  };
  const ribPositions=Array.from({length:10},(_,i)=>axisA.clone().lerp(axisB,0.03+i*0.94/9));
  const tube=(points,radius,mat=frameSteel)=>{
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),points.length*2,radius,7,false),mat);
    mesh.castShadow=true;
    group.add(mesh);
  };
  for(const p of ribPositions) {
    for(const inset of [0,0.26]) tube(Array.from({length:33},(_,i)=>ribAt(p,i*Math.PI/32,inset)),0.095);
    for(let i=0;i<=12;i++) {
      const angle=i*Math.PI/12;
      const outer=ribAt(p,angle);
      beam(outer.toArray(),ribAt(p,angle,0.26).toArray(),0.085,0.085,frameSteel);
      if(i>=3 && i<=9) beam(outer.toArray(),ribAt(p,angle,-0.68).toArray(),0.065,0.065,frameSteel);
    }
    for(const angle of [0,Math.PI]) {
      const angles=Array.from({length:8},(_,i)=>angle+(angle===0?1:-1)*i*springAngle/7);
      tube(angles.map(a=>ribAt(p,a,0.10)),0.37,steel);
    }
  }
  for(let i=1;i<12;i++) tube(ribPositions.map(p=>ribAt(p,i*Math.PI/12,0.1)),0.06);
  return group;
}

