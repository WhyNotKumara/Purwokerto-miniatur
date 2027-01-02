import * as THREE from 'three';
import { smoothRoadPolyline } from '../../core/underpass-bundaran-roads.js';

const v=([x,z])=>new THREE.Vector2(x,z);
const west=[-392,2009.2],east=[-228.8,2022.2],stem=[-310.6,1918.4];
const branches=['w997599876','w1001618577'];
const cuts=new Map([['w449243348',[west,east]],['w1102522554',[stem]]]);
const outward = (point, neighbor, width)=>{
  const p=v(point), d=v(neighbor).sub(p).normalize();
  const n=new THREE.Vector2(-d.y,d.x).multiplyScalar(width/2);
  return [p.clone().sub(n),p.clone().add(n)];
};
const [wn,ws]=outward(west,[-485.8,2001.1],14).reverse();
const [en,es]=outward(east,[-195.1,2023.8],14);
const [nl,nr]=outward(stem,[-312.7,1861.7],11.5);

export function trimSouthGerilyaSurface(road) {
  if(branches.includes(road.id)) return [];
  const nodes=cuts.get(road.id);
  if(!nodes) return [road.p];
  const indices=nodes.map(([x,z])=>road.p.findIndex((p,i)=>i%2===0&&p===x&&road.p[i+1]===z));
  if(indices.some(i=>i<0)) return [road.p];
  const runs=[road.p.slice(0,indices[0]+2)];
  if(indices.length===2) runs.push(road.p.slice(indices[1]));
  return runs;
}

function rounded(points, closed=false, size=4) {
  return points.flatMap((point,i)=>{
    if(!closed&&(i===0||i===points.length-1))return [point];
    const before=points.at(i-1),after=points[(i+1)%points.length];
    const distance=Math.min(size,point.distanceTo(before)*0.32,point.distanceTo(after)*0.32);
    const from=point.clone().lerp(before,distance/point.distanceTo(before));
    const to=point.clone().lerp(after,distance/point.distanceTo(after));
    return new THREE.QuadraticBezierCurve(from,point,to).getPoints(7);
  });
}

const westEdge=rounded([wn,...[[-380,2003],[-361,1994],[-345,1979],[-335,1960],[-320,1940]].map(v),nl],false,9);
const eastEdge=rounded([nr,...[[-304.8,1941],[-286,1984],[-275,2002],[-262,2009],[-247,2014]].map(v),en],false,9);
const outer=[...westEdge,...eastEdge,es,ws];
const holes=[
  rounded([[-352,2003],[-336,1987],[-320,1968],[-322.5,2006]].map(v),true,6.5),
  rounded([[-304,1969],[-294,1993],[-279,2010],[-311,2007]].map(v),true,6.5),
];

export const southGerilyaPaintPaths=[
  smoothRoadPolyline([-310.6,1918.4,-311.5,1946.3,-317.3,2016.4],2),
  smoothRoadPolyline([-369.1,2011.2,-350,1997,-336,1982,-311.5,1946.3],2),
  smoothRoadPolyline([-311.5,1946.3,-288.9,1997.9,-281.3,2009.3,-270.5,2019.8],2),
];

export function pushSouthGerilyaPavement(positions,uv,sampler) {
  const points=[...outer,...holes.flat()];
  for(const face of THREE.ShapeUtils.triangulateShape(outer,holes)) {
    for(const i of face){
      const {x,y:z}=points[i];
      positions.push(x,sampler.getTerrainHeight(x,z)+0.34,z);
      uv.push(0.40+(x+395)/850,z/18);
    }
  }
}

export const southGerilyaWalks=[westEdge,eastEdge].map(path=>[path,path.map((p,i)=>{
  const d=path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
  return p.clone().addScaledVector(new THREE.Vector2(d.y,-d.x),1.6);
})]);

function zAtX(path,x) {
  for(let i=2;i<path.length;i+=2) {
    const ax=path[i-2],bx=path[i];
    if(x>=Math.min(ax,bx)&&x<=Math.max(ax,bx)&&ax!==bx)
      return THREE.MathUtils.lerp(path[i-1],path[i+1],(x-ax)/(bx-ax));
  }
}

export function buildSouthGerilyaMedian(roads,sampler) {
  const group=new THREE.Group();
  group.name='median-jalan-gerilya';
  const north=roads.find(r=>r.id==='w449243348')?.p;
  const south=roads.find(r=>r.id==='w190395437')?.p;
  if(!north||!south)return group;
  const material=color=>new THREE.MeshStandardMaterial({color,roughness:0.86});
  const curb=[material('#ded8c8'),material('#333337')];
  const pots=[material('#b87964'),material('#687d57')];
  const foliage=material('#476538');
  const shrubs=new THREE.IcosahedronGeometry(0.28,1);
  const pathPoint=x=>new THREE.Vector2(x,(zAtX(north,x)+zAtX(south,x))/2);
  const height=p=>sampler.getTerrainHeight(p.x,p.y);
  const place=(geometry,material,a,b,dy)=>{
    const m=new THREE.Mesh(geometry,material);
    m.position.set((a.x+b.x)/2,(height(a)+height(b))/2+dy,(a.y+b.y)/2);
    m.rotation.y=-Math.atan2(b.y-a.y,b.x-a.x);
    m.castShadow=m.receiveShadow=true;
    group.add(m);
  };
  // Leave the mapped crossing w1252509159 open.
  for(const [from,to] of [[-390,-293],[-275,-230]]) {
    const count=Math.ceil((to-from)/1.9);
    for(let i=0;i<count;i++){
      const a=pathPoint(THREE.MathUtils.lerp(from,to,i/count));
      const b=pathPoint(THREE.MathUtils.lerp(from,to,(i+1)/count));
      place(new THREE.BoxGeometry(a.distanceTo(b),0.29,1.1),curb[i%2],a,b,0.47);
      if(i%3!==1) continue;
      const p=a.clone().lerp(b,0.5);
      place(new THREE.BoxGeometry(1.65,0.36,0.76),pots[Math.floor(i/3)%2],a,b,0.79);
      for(const offset of [-0.51,0,0.51]){
        const q=p.clone().add(new THREE.Vector2(offset,0));
        place(shrubs,foliage,q,q,1.06);
      }
    }
  }
  return group;
}

