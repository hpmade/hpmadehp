'use strict';
// Distances along the two-track coastal railway are in metres, clockwise from Central.
const loopR=52,loopX=347-loopR,loopZ=667-loopR,arc=PI*loopR/2;
const loopLength=4*(loopX+loopZ+arc);
function railPoint(distance,offset=0){
 let d=((distance+loopX)%loopLength+loopLength)%loopLength;
 for(let i=0;i<4;i++){
  const length=2*(i%2?loopZ:loopX);
  if(d<=length+arc||i===3){
   const angle=i*PI/2,turn=max(0,d-length)/loopR;
   const X=[loopX,loopX,-loopX,-loopX][i],Z=[loopZ,-loopZ,-loopZ,loopZ][i];
   return {x:X+cos(angle)*min(0,d-length)+(loopR+offset)*sin(angle+turn),
    z:Z-sin(angle)*min(0,d-length)+(loopR+offset)*cos(angle+turn),a:angle+turn+PI/2}
  }
  d-=length+arc
 }
}
const loopStops=loopNames.map((name,i)=>({...railPoint(i*loopLength/8),name}));
const viaduct=[],sections=Math.ceil(loopLength/4);
for(let i=0;i<sections;i++){
 const D=i*loopLength/sections,E=(i+1)*loopLength/sections,P=railPoint(D);
 function at(d,side,h){
  const p=railPoint(d,side);return [p.x,h,p.z]
 }
 function strip(l,r,h,k,H=h){
  quad(at(D,l,h),at(E,l,h),at(E,r,H),at(D,r,H),k)
 }
 strip(-5,5,9,0x545c61);strip(-5,5,7.55,0x4b5356);
 for(const s of [-1,1]){
  strip(s*5,s*5,7.55,0x828b91,9.85);
  strip(s*5.04,s*5.04,8.48,0x2a626b,8.78);
  strip(s*5.04,s*5.04,9.7,0xd6dad7,9.88);
  strip(s*5,s*4.78,9.85,0xe3dfcf);
  for(let j=0;j<6;j++){
   const t=D+(E-D)*j/6;
   const l=s*2.17-1.23,r=l+2.46;
   quad(at(t,l,9.04),at(t,r,9.04),at(t+.21,r,9.04),at(t+.21,l,9.04),0x8a8276)
  }
  for(const rail of [-.72,.72]){
   const t=s*2.17+rail;
   strip(t-.075,t+.075,9.14,0xd1d4d4);strip(t,t,9,0x8b8275,9.14)
  }
  strip(s*2.17,s*2.17+.045,14.58,0x282d32);
  if(i%8===0){
   const p=railPoint(D,s*4.66);
   box(p.x,9,p.z,.14,5.95,.14,0x5c646a)
  }
 }
 const crossing=abs(P.x)>330&&[0,192,-192,-64,448,-384].some(z=>abs(P.z-z)<16);
 if(i%8===0){
  const vertical=abs(sin(P.a))<.7;
  box(P.x,14.9,P.z,vertical?10:.16,.16,vertical?.16:10,0x5c646a);
  if(!crossing){
   walls.push([P.x,P.z,1.175,1.175]);box(P.x,-22,P.z,2.35,29.4,2.35,0x899597);
   box(P.x,6.64,P.z,vertical?9:3,.94,vertical?3:9,0xaeb4b3);
   box(P.x,-4,P.z,4,1.7,4,0x646f72)
  }
 }
 if(i%12===11||i===sections-1)viaduct.push({...P,m:mesh(),angle:null})
}
// Station geometry uses local X along the line and negative Z toward town.
for(const [id,P] of loopStops.entries()){
 const main=id===0,L=main?144:92,edge=main?11:8;
 for(const side of [-1,1]){
  box(0,7.52,side*(edge+4)*.5,L,2.68,edge-4,0x9aa1a2);
  box(0,10.22,side*4.48,L,.04,.45,0xffc94e);
  box(0,10.24,side*edge,L,1.1,.12,0x697c80);
  box(0,14.96,side*(edge+3)*.5,L,.36,edge-2,0x304756);
  box(0,15.12,side*(edge+.5),L,.29,.2,0x18b4ab);
  for(let j=-L/2+3;j<L/2;j+=8){
   box(j,10.18,side*(edge-1),.23,4.86,.25,0xe1e1d7);
   box(j,14.88,side*5.7,4,.12,.16,0xffefd3)
  }
 }
 if(main){
  // Concourse, station hotel and glazed clock hall above the harbour.
  box(0,-5,25,138,21,30,0x344658);
  box(0,15.6,20,146,1.2,54,0xb8c6c7);
  for(const s of [-1,1]){
   const x=s*45;
   box(x,16,15,44,35,34,0x425968);
   for(let j=0;j<10;j++){
    box(x,16.8+j*3.4,14.8,44.4,2.46,34.4,j%3?0x5e879f:0x7998a7);
    box(x,19.26+j*3.4,14.8,45,.23,35,0xd0d3cb)
   }
   for(let j=-20;j<=20;j+=4)box(x+j,16,-2.6,.32,35,.4,0xbcc8c5);
   box(x,51,15,45,.96,35,white);
   box(x,52,16,28,3.2,16,0x818f99);
   for(let t=0;t<3;t++)box(x-9+9*t,55,16,7,1.4,8,0x536978);
   for(let q=0;q<3;q++)box(s*(29+q*15),-6,-9,1.2,22,1.2,0xb7b8ad)
  }
  box(0,15.8,4,46,16,18,0x4e738a);
  for(let i=-10;i<=10;i++){
   const h=Math.sqrt(1-(i/11)**2)*10;
   box(i*2,31,4,2.03,h,18,0x548097);
   box(i*2,16,-5.22,.19,15+h,.4,0xced9d6);
   box(i*2,31+h,4,2.1,.37,19,0xd2d5ce)
  }
  for(let i=0;i<5;i++)box(0,17+i*3,-5.35,44,.18,.22,0xadbdbf);
  for(let i=0;i<48;i++){
   const a=i*PI/24,b=(i+1)*PI/24;
   quad([0,32,-5.8],[4.5*sin(a),32+4.5*cos(a),-5.8],[4.5*sin(b),32+4.5*cos(b),-5.8],[0,32,-5.8],0xf6eddb);
   if(i%4===0)box(3.87*sin(a),31.83+3.87*cos(a),-5.9,.29,.34,.11,0x253743)
  }
  box(0,31.9,-6,.26,3,.12,dark);box(1.02,31.9,-6,2.1,.26,.12,dark);
  box(0,16,-10,112,5,3,0x142d43);
  stationSign(0,16.2,-11.55,39,4.5,8);
  box(0,-4,-12,110,11.4,7,0x395568);
  for(let j=-48;j<=48;j+=4){
   box(j,.05,-15.6,3.72,5.5,.2,0x527986);
   box(j+1.86,.04,-15.84,.18,6.9,.26,white)
  }
  box(0,5.75,-15.9,114,.5,1,0x27d7c7);
  box(0,0,-18,115,.1,6,0xbac4c2);
  box(0,5.95,-15.8,116,.42,8,0xd0d8d9);
  stationSign(0,3.66,-16.28,16,1.9,8)
 }else{
  box(0,10.3,-8.12,21,2.9,.3,dark);
  stationSign(0,10.42,-8.31,17,2.5,8+id);
  // Side access towers straddle the main road crossings.
  for(const t of [-28,28]){
   box(t,-20,-10,5,34.9,5,0x425b68);
   for(let j=0;j<5;j++)box(t,j*2.9,-12.58,4.25,2.43,.22,0x77929e);
   box(t,14.85,-10,5.5,.45,6,0xc2c8c7);
   box(t,0,-15.6,6,.1,7,0xa1a6a7)
  }
 }
 // Bring the vestibule all the way to the walkable edge of town.
 for(const t of main?[0]:[-28,28]){
  box(t,0,-16,5,4.2,7,0x254559);
  stationDoors(t,-19.6,1);
  box(t,3.95,-19.8,5.6,.23,2,0x14ab9e);
  stationSign(t,2.86,-19.75,4.8,.94,8+id);
  box(t,.04,-21.6,4.8,.09,4,0x287c78);
  const e=loopEntrance(id,t,16);
  walls.push([e.x,e.z,...(abs(sin(P.a))<.5?[3.5,2.5]:[2.5,3.5])])
 }
 viaduct.push({...P,angle:P.a-PI/2,m:mesh()})
}
const expressOffset=58;
// Express viaduct outside the local railway, clear of the station roof.
for(let i=0;i<sections;i++){
 const d=i*loopLength/sections,e=(i+1)*loopLength/sections,P=railPoint(d,expressOffset);
 function point(t,u,h){const p=railPoint(t,expressOffset+u);return [p.x,h,p.z]}
 function deck(a,b,y,k,h=y){quad(point(d,a,y),point(e,a,y),point(e,b,h),point(d,b,h),k)}
 deck(-3,3,18,0x626d76);
 deck(-3,3,16.8,0x596671);
 for(const s of [-1,1]){
  deck(3*s,3*s,16.8,0xa9b4b9,18.52);
  deck(.72*s-.08,.72*s+.08,18.12,0xe2e3dc)
 }
 if(i%8===0&&![0,192,-192,-64,448,-384].some(v=>abs(P.z-v)<14))box(P.x,-22,P.z,2.16,39.5,2.16,0x909b9c);
 if(i%12===11||i===sections-1)viaduct.push({...P,m:mesh(),angle:null})
}
for(const side of [-1,1]){
 const Z=side*(667+expressOffset);
 for(const t of [-1,1]){
  box(0,17.42,Z+t*4.17,152,1.6,4.6,0x879599);
  box(0,19.04,Z+t*2.33,152,.038,.39,gold);
  box(0,23.64,Z+t*4.27,152,.35,5,0x235696);
  for(let j=-70;j<=70;j+=10)box(j,19,Z+t*5.6,.24,4.7,.25,0xa9b2b3)
 }
 box(0,13.55,Z-side*12,17,3.3,22,0x3c586b);
 box(0,8.2,Z-side*8,8,15.5,5,0x506369);
 viaduct.push({x:0,z:Z,m:mesh(),angle:null})
}
let railwayClock=0;
function outdoorServices(visit){
 for(const l of railLines.slice(0,3)){
  if(cabRun?.line===l)continue;
  const state=service(l);
  for(let j=0;j<8;j+=l.bullet?4:1){
   const d=(j+l.dir*state.progress*(l.bullet?4:1))*loopLength/8;
   visit(l,d,railPoint(d,l.bullet?expressOffset:l.dir*2.17),state)
  }
 }
}
function drawLoopTrains(dt,far,nearX=x,nearZ=z){
 for(const part of viaduct)if(hypot(part.x-nearX,part.z-nearZ)<far+84)draw(part.m,part.angle===null?0:part.x,part.angle===null?0:part.z,part.angle||0);
 outdoorServices((l,d,p,state)=>{
  if(hypot(p.x-nearX,p.z-nearZ)>far+66)return;
  g.uniform1f(floorLoc,l.bullet?19.04:10.22);
  drawConsist(l,0,0,state.door,true,d);
  g.uniform1f(floorLoc,0)
 })
}
function drawLoopMap(px,pz){
 map.save();map.lineWidth=1.8;map.strokeStyle='#f6a654';map.beginPath();
 for(let j=0;j<=160;j++){
  const P=railPoint(j*loopLength/160);map.lineTo(px(P.x),pz(P.z))
 }
 map.stroke();
 map.strokeStyle='#66c0ff';map.lineWidth=1.3;map.beginPath();
 for(let j=0;j<=160;j++){
  const P=railPoint(j*loopLength/160,expressOffset);map.lineTo(px(P.x),pz(P.z))
 }
 map.stroke();
 for(const [i,P] of loopStops.entries()){
  for(const side of i?[-28,28]:[0]){
   const e=loopEntrance(i,side);map.fillStyle='#78ffe0';map.fillRect(px(e.x)-2,pz(e.z)-2,4,4)
  }
  map.fillStyle=i?'#ffcc89':'#ffe257';map.beginPath();map.arc(px(P.x),pz(P.z),i?2.5:4,0,7);map.fill()
 }
 outdoorServices((l,d,p)=>{map.fillStyle=l.bullet?'#70c5ff':'white';map.fillRect(px(p.x)-1.6,pz(p.z)-1.6,3.2,3.2)});
 const v=pz(667);
 if(v>0&&v<200){
  map.font='bold 10px sans-serif';map.fillStyle='#ffe686';map.fillText('中央駅',px(0)+6,v+5)
 }
 map.restore()
}

// Street entrance at the foot of each station.
function loopEntrance(id,side=id?28:0,depth=22){
 const P=loopStops[id];
 return {x:P.x-depth*sin(P.a-PI/2)+side*cos(P.a-PI/2),
         z:P.z-depth*cos(P.a-PI/2)-side*sin(P.a-PI/2)}
}
function nearbyLoop(){
 let nearest={d:Infinity};
 for(let i=0;i<8;i++)for(const side of i?[-28,28]:[0]){
  const e=loopEntrance(i,side),d=hypot(x-e.x,z-e.z);
  if(d<nearest.d)nearest={i,d,side}
 }
 return nearest
}
