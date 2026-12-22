'use strict';
// A service's phase is shared by its exterior, platform, doors and passengers.
// One local train per inter-station segment. Expresses run Central–Minamihama.
const railInk=0x172d40,railGold=0xf5bb3b,railTeal=0x078682;
// Two shared concourses connect the subway with the island railway.
for(const loop of [0,4]){
 const S={...loopEntrance(loop),loop,name:loop?'南浜':'潮風中央'};
 for(const dir of [-1,1])stationSign(4.1,2.84,dir*7,4,.77,8+loop,dir);
 S.sign=mesh();stations.push(S)
}
const railLines=[
 {u:0,number:1,sign:50,name:'環状線 右回り',color:railTeal,dir:1,period:48,dwell:18,offset:23,length:16,count:5},
 {u:-14,number:2,sign:48,name:'環状線 左回り',color:0xc75a2d,dir:-1,period:48,dwell:18,offset:1,length:16,count:5},
 {u:14,number:3,sign:49,name:'新幹線 あおば',color:0x2255a3,dir:1,period:64,dwell:23,offset:36,length:20,count:6,bullet:true},
 {u:0,number:1,sign:57,name:'地下鉄 環都線',color:0x16746f,dir:1,period:45,dwell:18,offset:19,length:16,count:4,metro:true,stops:[0,1,2,3]},
 {u:-14,number:2,sign:42,name:'地下鉄 港南線',color:0xc67122,dir:1,period:51,dwell:19,offset:6,length:16,count:4,metro:true,stops:[4,2,0,5]},
 {u:14,number:3,sign:46,name:'地下鉄 東西線',color:0x6445a7,dir:1,period:43,dwell:16,offset:13,length:16,count:4,metro:true,stops:[1,0,3]}
];
function service(line,clock=railwayClock){
 const time=clock+line.offset,t=time%line.period,cycle=Math.floor(time/line.period);
 const duration=line.period-line.dwell,f=clamp((t-line.dwell)/duration,0,1);
 const progress=f*f*(3-2*f);
 const door=clamp(min(t-.55,line.dwell-1-t)/1.3,0,1);
 const distance=line.bullet?loopLength/2:line.metro?540:loopLength/8;
 return {t,cycle,progress,door,distance,open:door>.94,stopped:t<line.dwell,
  speed:distance*6*f*(1-f)/duration,seconds:Math.ceil(t<line.dwell?line.dwell-t:line.period-t),
  shift:line.dir*distance*(progress>.5?progress-1:progress)}
}
function destination(R,line){
 if(line.metro){
  const i=line.stops.indexOf(R.id),dir=passenger?.line===line?passenger.metroDir:R.choice===line&&R.metroDir||1;
  return line.stops[i+dir]??line.stops[i-dir]
 }
 return (R.id+(line.bullet?4:line.dir)+8)%8
}
function railName(type,id){return type==='metro'?stations[id].name+'駅':loopNames[id].split(' ')[0]}
function routeText(R,line){return line.bullet?(R.id===0?'南浜':'潮風中央'):railName(R.type,destination(R,line)).replace(/駅$/,'')}
const halls=new Map();
function railHall(type,id){
 const key=type+id;
 if(!halls.has(key))halls.set(key,constructHall(type,id));
 return halls.get(key)
}
let passenger=null;
// All elevations are local to the platform. Street level is 18 m above it.
const passageHalf=18,passageZ=2.55;
function passageDrop(distance){
 return .5*(clamp(distance-2,0,12.6)+clamp(distance-21.4,0,12.6))
}
function hallExit(R,X,Z){
 return abs(X)<2.35&&(R.type==='metro'?Z< -33.3:Z<3.3)
}
function enterRailHall(type,id,returning=false){
 room=railHall(type,id);passenger=null;
 setMobility('walk');driver=true;under=false;
 room.ticket=returning;room.choice=null;room.metroDir=0;room.gate=0;
 x=returning?room.lines[0].u:0;z=returning?48:type==='metro'?-32.8:2.2;a=cam=returning?PI:0;
 pitchOffset=room.main?-.111:.015;noticeTime=0;
 $('camera').textContent='追従 C';$('travel').hidden=true;$('exitStation').hidden=true;
 railHud()
}
function constructHall(type,id){
 const main=type==='loop'&&id===0;
 const lines=type==='metro'?railLines.filter(l=>l.stops?.includes(id)):railLines.slice(0,id===0||id===4?3:2);
 const W=main?32:lines.length===1&&!lines[0].u?12:23;
 const metro=type==='metro',to=metro?stations[id].loop:stations.findIndex(s=>s.loop===id);
 const transfer=to>=0?(metro?-1:1):0;
 const R={rail:true,type,id,main,lines,W,transfer,to,name:railName(type,id),obstacles:[],guests:[],entry:2.2};
 const wall=0xd9dedc,stone=0xa1afae,steel=0x455b67,light=0xfff6d4,Y=5.4,H=main?17:14.5;
 const sign=stationSign;
 function solid(X,Z,w,d,h,k){
  box(X,Y,Z,w,h,d,k);R.obstacles.push([X,Z,w/2+.25,d/2+.25])
 }
 function pillar(X,Z){
  solid(X,Z,.69,.69,H-Y,stone);
  box(X,Y+.05,Z,.88,.45,.88,steel);box(X,Y+2.35,Z,.74,.27,.74,railTeal);
  box(X,H-.65,Z,1.55,.65,1.55,steel)
 }
 // A common stair profile is used for the floor, handrails and camera.
 // The two halves of the transfer meet on a level landing.
 function passage(street){
  const along=street?0:transfer;
  const position=t=>street?[0,-t]:[along*(W+t),passageZ];
  function part(t,v,y,length,width,height,k){
   const [X,Z]=position(t);
   box(X+(street?v:0),y,Z+(street?0:v),street?width:length,height,street?length:width,k)
  }
  const rise=street||metro?1:-1;
  // Extrude a continuous profile between the two landings.
  function ribbon(a,b,v,h,w,d,color){
   function point(t,u,y){
    const [X,Z]=position(t);
    return [X+(street?u:0),Y+rise*passageDrop(t)+y,Z+(street?0:u)]
   }
   const corners=[[v,h],[v+w,h],[v+w,h+d],[v,h+d]];
   for(let i=0;i<4;i++){
    const p=corners[i],q=corners[(i+1)%4];
    quad(point(a,...p),point(b,...p),point(b,...q),point(a,...q),color,i===2?1:.89)
   }
  }
  const knots=[0,2,14.6,21.4,34,36];
  for(let j=1;j<knots.length;j++){
   const a=knots[j-1],b=knots[j];
   ribbon(a,b,-2.25,3.84,4.5,.3,0x69777e);
   for(const s of [-1,1]){
    ribbon(a,b,s*2.17-.08,-.34,.16,4.34,0xcbd1cc);
    ribbon(a,b,s*2.07-.015,1.46,.03,.19,railTeal);
    ribbon(a,b,s*1.93-.05,.95,.1,.085,steel);
    ribbon(a,b,s*2.07-.014,.22,.028,.065,light)
   }
  }
  for(let j=0;j<100;j++){
   const t=(j+.5)*.36,y=Y+rise*passageDrop(t);
   part(t,0,y-.27,.365,4.2,.27,0xb8b8b1);
   part(t,0,y+.012,.361,.34,.013,railGold);
   part(t+.14,0,y+.006,.044,4.2,.012,0xe5e1d1);
   if(j%5===0)for(const s of [-1,1])part(t,s*1.93,y,.07,.07,1,steel);
   if(j%8===0)part(t,0,y+3.76,.22,2.72,.09,light)
  }
  part(36,0,Y+rise*12.6,.12,4.5,4.2,steel);
  if(!street){
   const first=data.length;
   sign(0,Y+rise*6.3+2.75,0,3.95,.65,metro?59:58);
   for(let i=first;i<data.length;i+=8){
    data[i+2]=passageZ-transfer*data[i];data[i]=transfer*(W+17)
   }
  }
  if(street){
   stationDoors(0,-35.76,1.22,18);
   sign(0,20.9,-35.58,3.8,.65,67,-1);
   sign(0,Y+3.12,-.2,4.05,.66,60);
   sign(0,Y+3.12,.22,4.05,.66,67,-1)
  }
 }
 if(metro)passage(true);else stationDoors(0,.36,1.55,Y);
 if(transfer){
  passage(false);
  box(transfer*W/2,Y+.029,passageZ,W,.022,.37,railTeal);
  for(let j=3;j<W-1;j+=3)for(const s of [-1,1]){
   const p=(t,v)=>[transfer*(j+t),Y+.056,passageZ+s*v];
   quad(p(0,0),p(.11,0),p(-.12,.15),p(-.23,.15),white)
  }
  const id=metro?59:58;
  box(transfer*2.6,Y+2.69,8.4,4.5,.88,.14,railInk);
  sign(transfer*2.6,Y+2.73,8.31,4.42,.78,id);
  sign(transfer*2.6,Y+2.73,8.49,4.42,.78,id,-1);
  for(const t of [.84,4.36])box(transfer*t,Y+3.57,8.4,.055,H-Y-3.57,.055,steel);
  // Rotate a wayfinding board to face people approaching the opening.
  const first=data.length;
  sign(0,Y+2.83,0,4,.67,id);
  for(let i=first;i<data.length;i+=8){
   data[i+2]=passageZ-transfer*data[i];data[i]=transfer*(W-.35)
  }
 }
 // Paid concourse over the tracks, with an atrium and ticket galleries.
 box(0,Y-.49,13,W*2,.47,26,0x6d7c83);
 for(let i=-W;i<W;i++)for(let j=0;j<26;j++)
  box(i+.5,Y,j+.5,.988,0,.988,(i+j)%2?0xd7d6cb:0xcacbc5);
 for(const s of [-1,1]){
  if(s===transfer){
   box(s*W,Y,15.4,.3,H-Y,21.2,wall);
   box(s*W,Y,.15,.3,H-Y,.3,wall);
   box(s*W,Y+3.85,2.55,.3,H-Y-3.85,4.55,wall)
  }else box(s*W,Y,13,.3,H-Y,26,0x7292a2);
  for(let j=s===transfer?6:0;j<27;j+=2)box(s*(W-.22),Y,j,.3,H-Y,.17,steel);
  box(s*(W-.3),Y+4.9,13,.32,.29,26,wall);
  const opening=metro?2.2:0;
  box(s*(W+opening)*.5,Y,0,W-opening,H-Y,.22,0x486273);
  if(metro)box(s*1.1,Y+3.85,0,2.2,H-Y-3.85,.22,wall);
  for(let j=metro?4:0;j<W;j+=2)box(s*j,Y,.18,.12,H-Y,.17,steel);
  for(let j=0;j<4;j++){
   const X=s*(5.8+j*1.15);
   solid(X,7.3,1.1,1,2.38,steel);
   box(X,Y+.76,6.76,1,1.55,.12,0xe7ece8);
   box(X,Y+1.15,6.68,.82,.67,.07,0x1d3d52);
   for(let b=0;b<3;b++)box(X,Y+1.22+b*.17,6.633,.61,.073,.02,b===2?0x45d9b4:0xb5d6da);
   box(X,Y+.96,6.63,.54,.077,.12,railInk);box(X+.36,Y+.86,6.62,.12,.059,.08,railGold)
  }
  sign(s*7.52,Y+2.45,6.63,5,.91,32);
  sign(s*4.12,Y+2.11,11.24,2.71,.52,32);
  box(s*4.12,Y+2.08,11.34,2.8,.65,.13,railInk);
  box(s*7.45,Y+.021,5.42,5,0,1.33,0x29776c);
  for(const j of (s===transfer?[16,23]:[4,16,23]))pillar(s*(W-2),j);
  if(W>18)for(const j of (s===transfer?[21]:[3,21]))pillar(s*10.85,j);
  // Fare line spans the hall, leaving a row of actual passageways.
  solid(s*(W+4.8)/2,12,W-4.8,.36,1.24,steel);
  box(s*(W+4.8)/2,Y+1.25,12,W-4.8,.11,.53,0xc9d7d5);
  if(main){
   for(let j=0;j<3;j++){
    const X=s*(14+j*6.4);
    solid(X,7.4,6.1,4,4.4,0x374a51);
    box(X,Y+.35,5.33,5.68,2.9,.14,0x765542);
    for(let q=0;q<4;q++){
     box(X,Y+.51+q*.61,5.21,5.3,.08,.32,light);
     for(let n=0;n<16;n++)box(X-2.37+n*.31,Y+.59+q*.61,5.18,.23,.19+.16*abs(sin(n+q)),.2,[0xb95e45,0xdcb569,0x438876,0xdee4d5][(n+q)%4])
    }
    sign(X,Y+3.32,5.2,5.9,.92,[63,26,27][j])
   }
   for(let j=0;j<4;j++){
    const X=s*(13+j*4.7);
    solid(X,17,3.8,.88,.47,0x315c6f);box(X,Y+.43,17.35,3.8,.69,.15,0x456f83)
   }
   sign(s*19,Y+5.05,11.9,14,1.7,8)
  }
 }
 for(let i=-3;i<3;i++){
  const u=(i+.5)*1.86;
  solid(u,12,.51,2.08,.99,0x73858b);
  box(u,Y+.99,12,.54,.12,2.12,railTeal);box(u,Y+1.11,11.42,.32,.05,.53,railInk);
  box(u,Y+.53,10.94,.32,.29,.08,0x41f6b0)
 }
 for(const s of [-1,1])box(s*5.22,Y,12,.25,4.36,.25,railInk);
 box(0,Y+3.11,12,11,1.21,.39,railInk);
 sign(0,Y+3.14,11.76,9.5,1.12,main?55:29);
 sign(0,Y+3.14,12.24,7.1,1.1,65,-1);
 if(!metro)sign(0,Y+2.88,.32,6.4,1,31,-1);
 box(0,Y+.012,1.1,5,0,1.96,0x207467);
 {
  box(0,Y+4.38,12,11.7,3.79,.52,railInk);
  for(const s of [-1,1])box(s*4.8,Y+8.17,12,.12,3.46,.12,steel);
  for(const i of [0,1,3,0,3,2]){
   const b=i>>1,u=i&1;
   vertex((u-.5)*11.25,Y+4.51+b*3.52,11.69,white,1,10+u,1-b)
  }
 }
 for(let j=0;j<=26;j+=2){
  box(0,H,j,W*2,.23,.27,steel);
  for(const s of [-1,1])box(s*W*.5,H-.12,j,W*.75,.09,.11,light)
 }
 for(let j=-W;j<W;j+=2)box(j,H+.2,13,.13,.21,26,steel);
 for(let j=-W;j<W;j+=4)box(j+2,H+.48,13,3.98,.13,26,j%8?0xb0ced9:0x83adbf);
 // Route markings and separate stairways. Beyond the landing the deck is open.
 box(0,Y+.026,10,.43,.018,16,railGold);
 box(0,Y+.028,5.25,14,.018,.38,railGold);
 for(const line of lines){
  const u=line.u;
  if(u)box(u/2,Y+.021,18,abs(u),.016,.45,line.color);
  box(u,Y+.021,22,.5,.02,8,line.color);
  for(const s of [-1,1]){
   box(u+2.55*s,Y,25,.16,3.96,.16,steel);
   box(u+2.55*s,Y,24,.15,1.05,4,steel)
  }
  sign(u,Y+2.89,24.83,7.45,1.12,line.sign);
  sign(u,Y+2.89,25.06,7.45,1.12,51,-1);
  for(let j=0;j<30;j++){
   const y=Y-(j+1)*.18,Z=26+.36*(j+.5);
   box(u,y-.36,Z,5.1,.36,.363,0xa8b2b3);
   box(u,y+.008,Z+.15,5,.01,.045,light);box(u,y+.019,Z,.46,.02,.362,railGold);
   for(const s of [-1,1]){
    box(u+s*2.49,y-.15,Z,.13,1.25,.365,steel);
    box(u+s*2.49,y+1.1,Z,.16,.055,.366,light)
   }
  }
 }
 for(let j=-W;j<W;j+=.5)if(!lines.some(l=>abs(l.u-j-.25)<2.55))box(j+.25,Y,25.85,.51,1.21,.21,steel);
 if(metro){
  box(0,H+.27,13,2*W,.3,26,0x656f75);
  box(0,Y+4.1,26,W*2,H-Y-4,.28,0x94a3a7);
  for(let j=-W+.25;j<W;j+=.5)
   if(!lines.some(l=>abs(l.u-j)<2.6))box(j,Y,26,.51,4.12,.24,wall)
 }
 for(const side of [-1,1]){
  box(side*7.52,Y+3.55,6.94,5.6,3.45,.18,railInk);
  for(const u of [-2,2])box(side*7.52+u,Y+2.25,7,.11,1.4,.11,steel)
 }
 R.hall=mesh();
 // Full-length platforms with visible track beds, sleepers and overhead power.
 for(const line of lines){
  const U=line.u,T=U+5.75;
  if(metro){
   // Enclose the staircase separately to preserve headroom at the landing.
   for(const s of [-1,1]){
    box(U+s*2.68,0,32.2,.22,9.62,12.5,wall);
    box(U+s*2.54,5.95,32,.06,.25,12,line.color)
   }
   box(U,9.5,32.2,5.62,.35,12.5,0x82969e);
   box(U,6.06,38.48,5.62,3.5,.22,wall);
   for(let j=27;j<38;j+=3)box(U,9.4,j,3,.13,.22,light);
   box(U+1.9,6.25,103,12.8,.42,130,0x53636a);
   box(U-4.28,-1.6,96,.35,8,143,wall);
   box(U+8.06,-1.65,96,.34,8,143,0x43535f);
   box(U+2,-1.68,96,12.5,.31,143,0x202831);
   for(const V of [U-4.07,U+7.86]){
    box(V,1.42,96,.08,.29,143,line.color);
    box(V,1.76,96,.08,.08,143,light);
    for(let j=26;j<167;j+=4)box(V,0,j,.09,6.26,.054,0x647680)
   }
   box(U-3.4,0,38.4,1.5,6.26,.2,wall);
   box(U+3.38,0,38.4,1.4,6.26,.2,wall);
   box(U,0,165.4,8.45,6.5,.35,steel);
   for(const end of [24,166]){
    const start=end===24?-36:226;
    for(const s of [-1,1])box(T+s*2.08,-1.6,start,.18,7,120,0x29333a);
    box(T,5.24,start,4.32,.19,120,0x24323b);
    // Keep the track bore open. The station scrolls past the passenger camera.
   }
  }
  box(U,-1.24,91,8.2,1.23,151,0x838d91);
  box(U,-.02,91,8.18,.02,151,0xc7c7bc);
  box(U-4,0,91,.16,1.15,151,steel);
  box(U,0,20.7,8.2,4.8,11,steel);
  for(const s of [-1,1])box(U+s*3.27,0,31.4,1.55,1.28,10.8,steel);
  box(U+3.36,.015,91,.46,.023,151,0xffc72f);
  box(U+3.98,.012,91,.17,.023,151,white);
  box(T,-1.19,82,4.12,.04,410,0x38414a);
  for(let j=-60;j<214;j+=.76)box(T,-1.15,j,2.74,.11,.23,0x675b52);
  for(const s of [-1,1])box(T+s*.72,-1.08,82,.11,.19,410,0xadb5b9);
  box(T,5.2,82,.045,.06,410,0x34434c);
  for(let j=38;j<165;j+=8){
   box(U-2.95,0,j,.41,6.1,.42,steel);
   box(U-2.95,1.51,j,.44,.43,.45,line.color);
   box(U,5.6,j,9,.24,.23,steel);
   box(U+.3,5.51,j,5.9,.052,.19,light);
   if(j%16===6){
    box(U-2.49,.23,j+3.3,.84,.23,3.9,0x2d606a);
    box(U-2.82,.4,j+3.3,.16,.72,3.9,0x366a73);
    for(const t of [-1,1])box(U-2.5,0,j+3.3+t*1.36,.51,.29,.16,steel);
    sign(U,3.46,j+4,6.27,.95,line.sign);
    sign(U,3.46,j+4.08,6.27,.95,51,-1);
    for(const s of [-2,2])box(U+s,4.37,j+4,.055,1.44,.055,steel)
   }
  }
  box(U,6,101.5,9,.24,126,0x566672);
  box(U,5.89,101.5,8.8,.11,126,0xb2bfc0);
  box(U+4.47,5.69,101.5,.1,.55,126,line.color);
  for(const door of doorPositions(line)){
   for(const s of [-1,1])box(U+2.86,.019,door+s*.92,2.28,.025,.1,line.color);
   box(U+1.76,.019,door,.14,.025,1.88,line.color)
  }
  box(U,.01,165,8,1.15,.2,steel)
 }
 if(main){
  for(let j=36;j<=164;j+=12){
   for(const side of [-1,1]){
    box(side*21,-1.2,j,.52,12,.64,steel);
    for(let i=0;i<11;i++)box(side*(2*i+1),14.7-i*.38,j,2.1,.42,.56,steel)
   }
   box(0,10.81,j,43,.33,.4,steel)
  }
  for(let i=-10;i<=10;i++)box(i*2,15-abs(i)*.38,97,1.9,.12,139,0x9fc8d8)
 }
 R.platform=mesh();
 return R
}
function firstCenter(line){return line.bullet?60:52}
function doorPositions(line){
 const list=[];
 for(let j=0;j<line.count;j++)for(const s of [-1,1])
  list.push(firstCenter(line)+j*line.length+s*line.length/4);
 return list
}
function makeCoach(line){
 const L=line.length/2,k=line.bullet?0xf4f7f9:0xe4e8e8,band=line.color,frame=0x263742;
 box(0,-.44,0,3.06,.45,L*2-.09,0x677681);
 box(0,.013,0,2.99,.013,L*2,0xa29f97);
 box(0,2.58,0,3.13,.34,L*2-.08,k);
 box(0,2.94,0,2.7,.135,L*2-.32,0xced8dd);
 box(0,2.55,0,2.97,.05,L*2,0xdddcd5);
 quad([-1.52,2.55,-L],[1.52,2.55,-L],[1.52,2.55,L],[-1.52,2.55,L],0xdddcd5);
 for(const s of [-1,1]){
  box(s*.69,2.51,0,.19,.05,L*2-.19,0xfffbe0);
  box(s*1.515,2.22,0,.1,.37,L*2-.08,k);
  box(s*1.571,2.36,0,.024,.14,L*2-.08,band);
  box(0,-.78,s*(L-2),2.16,.46,2.62,frame);
  box(s*.99,.02,L-.08,1.01,2.55,.12,0x8398a3);
  box(s*.99,.02,-L+.08,1.01,2.55,.12,0x8398a3);
  for(let j=-1;j<=1;j++){
   const width=(L-1.8)*(j? .5:1),Z=j*(L-width/2);
   box(s*1.51,0,Z,.11,.96,width,k);
   box(s*1.573,.47,Z,.015,.23,width,band);
   box(s*1.51,2.04,Z,.11,.22,width,k);
   box(s*1.55,.91,Z,.08,.085,width,frame);
   box(s*1.55,2.0,Z,.08,.085,width,frame);
   const n=j?2:4;
   for(let t=0;t<=n;t++){
    const u=Z+width*(t/n-.5);
    box(s*1.51,.96,u,.13,1.09,.155,frame);
    box(s*1.584,.98,u,.021,1.06,.073,k)
   }
   box(s*1.24,2.09,Z,.47,.045,width-.13,0xb4bec3);
   for(let t=0;t<n;t++){
    const pos=Z+width*((t+.5)/n-.5);
    box(s*1.43,2.23,pos,.035,.22,width/n-.15,t%2?0x267f91:0xc98441);
    box(s*1.17,2.12,pos,.028,.43,.037,0x909fa6);
    if(!line.bullet){
     box(s*1.17,.53,pos,.57,.023,width/n-.07,band);
     box(s*1.33,.57,pos,.12,.52,width/n-.07,band)
    }
   }
   if(line.bullet){
    for(let t=0;t<n;t++){
     const pos=Z+width*((t+.5)/n-.5);
     box(s*1.025,.21,pos,.87,.25,.79,0x254370);
     box(s*1.025,.42,pos-.37,.87,.91,.17,0x244572);
     box(s*1.025,1.11,pos-.37,.61,.24,.19,0xf6f4ea)
    }
   }else{
    box(s*1.17,.06,Z,.59,.34,width-.25,0x334853);
    box(s*1.17,.4,Z,.62,.13,width-.21,band);
    box(s*1.41,.52,Z,.12,.46,width-.21,band);
    for(const edge of [-1,1])box(s*.86,.04,Z+edge*(width/2-.13),.05,2.46,.05,0xb1baba)
   }
  }
  for(const side of [-1,1]){
   box(s*.91,2.16,side*(.75*L+.5),.045,.045,L/2-1,0x98a4aa)
  }
  box(s*.91,2.16,0,.045,.045,L-2,0x98a4aa);
  if(!line.bullet)for(let j=-L+1;j<L;j++){
   if(abs(abs(j)-L/2)<1)continue;
   box(s*.91,1.92,j,.025,.25,.034,white);
   box(s*.91,1.87,j,.042,.055,.145,white)
  }
 }
 const body=mesh();
 // Both moving leaves have their own glazing, rubber edge and threshold detail.
 box(0,.02,0,.092,1.05,.93,k);box(0,2,0,.092,.23,.93,k);
 for(const edge of [-1,1])box(0,1.07,edge*.389,.1,.93,.152,frame);
 box(0,.47,0,.114,.23,.93,band);
 for(const edge of [-1,1])box(0,.025,edge*.453,.109,2.19,.026,frame);
 const leaf=mesh();
 box(0,.02,0,3.06,2.55,.13,k);
 if(line.bullet){
  // A smooth tapered fairing with a low tip and a separate swept windscreen.
  const sections=[[0,1.56,3.07],[1.3,1.54,3.02],[2.6,1.48,2.8],[4.1,1.38,2.19],[5.3,1.26,1.53],[6.8,1.03,1.01],[8.2,.75,.72],[9.1,.39,.57],[9.44,.02,.44]];
  function point(i,t){
   const [Z,w,h]=sections[i],theta=PI*t/24;
   return [w*Math.sign(cos(theta))*abs(cos(theta))**.72,-.38+(h+.38)*sin(theta)**.72,Z]
  }
  for(let j=1;j<sections.length;j++)for(let t=0;t<24;t++){
   const glass=j>=2&&j<=4&&t>=6&&t<18;
   const color=glass?0x162f42:t===2||t===21?band:k;
   quad(point(j-1,t),point(j,t),point(j,t+1),point(j-1,t+1),color,.68+.31*sin(PI*(t+.5)/24))
  }
  for(const s of [-1,1])box(.81*s,1.21,5.24,.37,.098,.51,0xfff6cd)
 }else{
  box(0,1,0,2.94,1.42,.21,frame);
  box(0,1.12,0,2.68,1.14,.23,0x345362);box(0,.51,0,3,.25,.18,band);
  for(const s of [-1,1])box(1.07*s,.68,.13,.52,.14,.085,white)
 }
 const end=mesh();
 return {body,leaf,end}
}
// Screens share texture unit 3 with the vehicle trim and departure board.
const onboardCanvas=document.createElement('canvas'),onboardTex=g.createTexture();
onboardCanvas.width=1024;onboardCanvas.height=256;
let onboardKey='';
function onboardDisplay(line,state){
 const next=destination(room,line),name=railName(room.type,state.stopped?room.id:next).replace(/駅$/,'');
 const approaching=!state.stopped&&state.seconds<=7;
 const status=state.stopped?'ただいま':approaching?'まもなく':'次は';
 const id=state.stopped?room.id:next;
 const connections=(line.metro?railLines.filter(l=>l!==line&&l.stops?.includes(id)).map(l=>l.name.replace('地下鉄 ','')):[]);
 if(line.metro&&stations[id].loop!=null)connections.push('環状線','新幹線');
 if(!line.metro&&(id===0||id===4))connections.push(line.bullet?'環状線':'新幹線','地下鉄 港南線');
 const info=state.stopped?(state.open?'ドアが開いています':state.t<2?'到着':'ドアが閉まります'):connections.length?'乗換　'+connections.join(' ・ '):'到着まで 約 '+state.seconds+' 秒';
 const key=[line.name,status,name,info,state.open].join('|');
 g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,onboardTex);
 if(key===onboardKey)return;
 onboardKey=key;
 const q=onboardCanvas.getContext('2d');
 q.fillStyle='#eff3f1';q.fillRect(0,0,1024,256);
 q.fillStyle='#102330';q.fillRect(0,0,1024,59);q.fillRect(0,189,1024,67);
 q.fillStyle='#'+line.color.toString(16).padStart(6,'0');q.fillRect(0,0,20,256);
 q.font='700 36px '+cityFont;q.fillStyle='#fff';q.fillText(line.name,43,43,560);
 q.textAlign='right';q.fillStyle='#8df4db';q.fillText(state.stopped?'AT STATION':approaching?'ARRIVING':'NEXT STATION',992,43);
 q.textAlign='left';q.fillStyle='#375265';q.font='800 52px '+cityFont;q.fillText(status,48,143,252);
 q.fillStyle='#0b1f2c';q.font='850 91px '+cityFont;q.fillText(name,330,156,662);
 q.fillStyle=state.stopped?'#ffdf84':'#fff';q.font='700 39px '+cityFont;q.fillText(info,42,237,940);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,onboardCanvas);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
}
function lcdPanels(length){
 for(const s of [-1,1]){
  for(const d of [-1,1]){
   const z=d*length/4;
   box(s*1.39,2.035,z,.09,.49,1.86,0x101820);
   for(const i of [0,1,3,0,3,2]){
    const u=i&1,b=i>>1;
    vertex(s*1.338,2.063+b*.432,z-s*(u-.5)*1.77,white,1,10+u,1-b)
   }
  }
  const Z=s*(length/2-.42);
  box(0,2.012,Z,1.85,.506,.09,0x101820);
  for(const j of [0,1,3,0,3,2]){
   const u=j&1,b=j>>1;
   vertex(s*(u-.5)*1.76,2.046+b*.438,Z-s*.052,white,1,10+u,1-b)
  }
 }
 return mesh()
}
const onboardPanels=new Map([[16,lcdPanels(16)],[20,lcdPanels(20)]]);
const rollingStock=railLines.map(makeCoach);
function drawConsist(line,X,Z,open,world=false,baseDistance=0,derailing=false){
 const {body,leaf,end}=rollingStock[railLines.indexOf(line)];
 const L=line.length;
 for(let j=0;j<line.count;j++){
  const center=firstCenter(line)+j*L;
  const P=world?railPoint(baseDistance+(j-(line.count-1)/2)*L,line.bullet?expressOffset:line.dir*2.17):{x:X,z:Z+center,a:0};
  function place(m,dx,dz,r=0){draw(m,P.x+dx*cos(P.a)+dz*sin(P.a),P.z+dz*cos(P.a)-dx*sin(P.a),P.a+r)}
  if(derailing)animateDerailment(P.x,P.z,P.a);
  place(body,0,0);
  for(const side of [-1,1]){
   if((side<0&&j===0)||(side>0&&j===line.count-1))place(end,0,side*L/2,side<0?PI:0);
   for(const door of [-1,1])for(const half of [-1,1]){
    const gap=side===(world?-line.dir:-1)?open:0;
    place(leaf,side*(1.525+.13*gap),door*L/4+half*(.46+.94*gap))
   }
  }
 }
 if(derailing)resetRailPose()
}
function activeLine(){
 return room.lines.find(l=>abs(x-l.u)<6.99)||room.lines[0]
}
function stationHeight(Z,X=x){
 if(room.type==='metro'&&Z<0)return 5.4+passageDrop(-Z);
 if(room.transfer&&X*room.transfer>room.W)
  return 5.4-room.transfer*passageDrop(X*room.transfer-room.W);
 return clamp((36.8-Z)/10.8,0,1)*5.4
}
function gateOffice(){return z>4&&z<7&&abs(x)>4.7&&abs(x)<9.9}
function toggleSeat(){
 const l=passenger.line;
 if(passenger.seated){
  passenger.seated=false;x=l.u+5.75;a=cam=0
 }else{
  const L=l.length,center=firstCenter(l)+Math.round((z-firstCenter(l))/L)*L;
  const side=x>l.u+5.75?1:-1;
  const seats=[];
  for(let j=-1;j<=1;j++){
   const width=(L/2-1.8)*(j?.5:1),n=j?2:4;
   for(let i=0;i<n;i++)seats.push(center+j*(L/2-width/2)+width*((i+.5)/n-.5))
  }
  z=seats.sort((a,b)=>abs(a-z)-abs(b-z))[0];
  x=l.u+5.75+side*(l.bullet?1.02:1.09);
  passenger.seated=true;driver=true;a=cam=l.bullet?.68*side:-side*PI/2;
  $('camera').textContent='追従 C'
 }
 clearInputs();footSpeed=0;pitchOffset=0
}
function atControls(l){
 const front=l.dir<0?firstCenter(l)-l.length/2:firstCenter(l)+(l.count-.5)*l.length;
 return abs(z-front)<2&&service(l).open
}
function boardingDoor(l){
 if(passenger||!room.ticket||room.choice&&room.choice!==l||z<36.8||x-l.u<.7||!service(l).open)return;
 return doorPositions(l).find(d=>abs(z-d)<1.1)
}
function railAdvice(){
 if(passenger){
  if(passenger.view)return;
  if(passenger.seated){toggleSeat();return}
  if(atControls(passenger.line)){
   beginRun(passenger.line,room.id,true,passenger.metroDir);return
  }
  toggleSeat();return
 }
 const line=activeLine(),door=boardingDoor(line);
 if(door!==undefined){
  z=door;railWalk(line.u+5.75,z);a=cam=line.dir<0?PI:0;clearInputs();footSpeed=0;return
 }
 if(gateOffice()){useMachine();return}
 if(hallExit(room,x,z)){exitRoom();return}
 message(z<12?'券売機の前で X → 改札を通る':'乗車位置の枠で開扉を待ってください')
}
function onDoor(line,Z,clearance=.57){return doorPositions(line).some(t=>abs(Z-t)<clearance)}
function railFree(X,Z,viewOnly=false){
 const R=room;
 if(Z>164)return false;
 if(Z<.46)return R.type==='metro'&&Z> -35.38&&abs(X)<1.75;
 if(R.transfer&&X*R.transfer>R.W-.46)return abs(Z-passageZ)<1.7&&X*R.transfer<R.W+passageHalf+1;
 if(Z<26){
  if(abs(X)>R.W-.46||R.obstacles.some(([u,w,r,d])=>abs(u-X)<r&&abs(w-Z)<d))return false;
  if(abs(Z-12)<.66&&R.gate<.82&&abs(X)<5)return false;
  if(Z>25.55&&!R.lines.some(l=>abs(X-l.u)<2.19))return false;
  if(Z>22&&R.lines.some(l=>abs(abs(X-l.u)-2.55)<.31))return false;
  return true
 }
 const line=R.lines.find(l=>X>=l.u-3.61&&X<l.u+7.02);
 if(!line)return false;
 const u=X-line.u;
 if(Z<36.8)return abs(u)<2.19;
 if(u>3.79){
  const state=service(line),aligned=onDoor(line,Z);
  if(!passenger&&R.choice&&R.choice!==line){if(!viewOnly)message('乗車券は '+R.choice.number+' 番線用です。変更は券売機へ');return false}
  if(!passenger&&(!state.open||!aligned))return false;
  if(passenger&&passenger.line!==line)return false;
  if(u<4.68&&(!state.open||!aligned))return false;
  const low=firstCenter(line)-line.length/2,high=low+line.length*line.count;
  if(Z<low+.43||Z>high-.43)return false;
  if(!onDoor(line,Z,.87)&&abs(u-5.75)>(line.bullet?.36:.53))return false;
  return u<6.91
 }
 if(passenger&&!service(passenger.line).open)return false;
 if(u< -3.61)return false;
 if(u< -1.8)for(let j=38;j<165;j+=8){
  if(abs(u+2.95)<.5&&abs(Z-j)<.51||j%16===6&&abs(u+2.49)<.71&&abs(Z-j-3.3)<2.23)return false
 }
 return true
}
function railWalk(X,Z){
 if(ticketDesk.open||passenger?.view||passenger?.seated)return;
 const l=activeLine();
 if(!room.ticket&&z>9&&z<12&&Z>z)message('左右の券売機で乗車券を受け取ってください');
 if(railFree(X,z))x=X;
 if(railFree(x,Z))z=Z;
 if(room.transfer&&x*room.transfer>=room.W+passageHalf){
  const old=room;
  room=railHall(old.type==='loop'?'metro':'loop',old.to);
  x-=old.transfer*(old.W+room.W+2*passageHalf);
  x+=old.transfer*.04;
  room.ticket=false;room.choice=null;room.metroDir=0;room.gate=0;
  message(room.type==='metro'?'地下鉄 港南線へ':'環状線・新幹線へ');return
 }
 if((room.type==='metro'?z< -35.25:z<.55)&&abs(x)<2.5){exitRoom();return}
 if(z<=36.8)return;
 const u=x-l.u;
 if(!passenger&&u>=4.52&&service(l).open){
  passenger={line:l,cycle:service(l).cycle,metroDir:room.metroDir||(l.stops?.at(-1)===room.id?-1:1)};message('乗車しました。通路へお進みください')
 }else if(passenger&&u<3.79){passenger=null;message('降車しました')}
}
function serviceTick(dt){
 const R=room;
 const near=R.ticket&&abs(z-12)<2.48;
 R.gate=clamp(R.gate+(near?1:-1)*dt*5,0,1);
 const line=passenger?.line||activeLine(),state=service(line);
 if(passenger){
  if(!passenger.seated&&!state.open&&x<line.u+4.81)x=line.u+4.81;
  if(state.cycle!==passenger.cycle){
   passenger.view=0;
   const next=destination(R,line);room=railHall(R.type,next);room.ticket=true;room.choice=line;room.metroDir=0;room.gate=0;
   if(line.metro&&(next===line.stops[0]||next===line.stops.at(-1)))passenger.metroDir*=-1;
   passenger.cycle=state.cycle;message('到着　'+room.name)
  }
 }else if(z>36.8&&x>line.u+3.79&&!state.open)x=line.u+3.79
}
function trainStatus(line){
 const s=service(line);
 if(s.open)return (s.t>line.dwell-5?'まもなく閉扉':'乗車可')+'　発車まで '+s.seconds+' 秒';
 if(s.stopped)return (s.t<2?'開扉中':'閉扉中')+'　発車まで '+s.seconds+' 秒';
 return (s.seconds<7?'まもなく到着':'到着まで')+' '+s.seconds+' 秒'
}
function railHud(){
 const R=room,line=passenger?.line||activeLine(),state=service(line);
 const platform=z>36.8,stair=z>26&&!platform;
 const cab=passenger&&atControls(line);
 const office=gateOffice(),exit=hallExit(R,x,z);
 $('exitStation').hidden=!passenger||line.metro;
 $('exitStation').textContent=['車外 V','前面 V','車内 V'][passenger?.view||0];
 const boarding=boardingDoor(line)!==undefined;
 $('action').hidden=!(office||exit||passenger||boarding)||!!passenger?.view;
 $('action').classList.toggle('ready',!$('action').hidden);
 $('action').textContent=boarding?'乗車 X':passenger?.seated?'立つ X':cab?(licensed?'運転台 X':'免許案内 X'):passenger?'座る X':exit?'駅を出る X':R.ticket?'路線変更 X':'券売機 X';
 $('goal').textContent=noticeTime>0?notice:passenger?(state.stopped?R.name:'次は '+routeText(R,line))+'　'+line.name:R.name+'　'+(platform?line.number+' 番線':stair?'階段':'中央改札');
 $('gear').textContent=passenger?'乗':'歩';$('rpm').textContent=passenger?'乗車中':R.ticket?'乗車券あり':'未発券';
 $('speed').textContent=Math.round(3.6*(passenger?state.speed:v));
 const door=doorPositions(line).sort((a,b)=>abs(a-z)-abs(b-z))[0];
 $('hint').textContent=passenger?.seated?'左右・ドラッグで見回す　X で立つ':passenger?(state.open?'乗車口から歩いて降車　'+(licensed?'運転台は'+(line.dir<0?'改札側':'奥')+'の先頭':'運転には免許が必要'):line.name+'　'+(state.stopped?'扉にご注意ください':'車内を歩いて移動できます')):
  z<0?'階段を下りて改札へ　上階は地上出口':R.transfer&&x*R.transfer>R.W-1?'案内線に沿って階段を進む':R.transfer&&z<4?'乗換通路　'+(R.transfer>0?'右へ → 地下鉄 港南線':'左へ ← 環状線・新幹線')+'　緑の線が目印':!R.ticket?'左右の券売機へ　緑の床で X':z<12?'中央の改札を通って '+(R.choice?.number||1)+' 番線へ':
  z<26?(R.type==='metro'?R.lines.map(l=>['正面','左','右'][l.number-1]+' '+l.number+'番線').join('　'):'左 2番線　正面 1番線'+(R.lines.length===3?'　右 3番線 新幹線':'')):
  stair?'階段を下りて右手の乗車位置へ':abs(door-z)>.59?'最寄りの乗車位置まで '+abs(door-z).toFixed(1)+' m　'+(door>z?'奥へ':'改札側へ'):state.open?'乗車位置の枠で X または開いた扉へ歩いて乗車':'枠内で開扉をお待ちください';
 if(!passenger&&z<0)$('goal').textContent=R.name+'　地上まで '+Math.round(18-stationHeight(z))+' m';
 if(!passenger&&R.transfer&&x*R.transfer>R.W-.5)$('goal').textContent=R.name+'　乗換通路';
 if($('networkDialog').open)updateRailInfo(R);
 const board=$('departures');
 board.hidden=z>=0&&z<5&&abs(x)<3.8&&cos(cam)>.65;
 const rows=platform||stair?[line]:R.lines;
 board.textContent=rows.map(l=>l.number+'　'+l.name+'　'+(passenger&&!state.stopped?'次駅まで '+state.seconds+' 秒':trainStatus(l))).join('\n');
 map.fillStyle='#122637';map.fillRect(0,0,200,200);
 const passage=z<0||R.transfer&&x*R.transfer>R.W-3;
 const scale=platform?2.55:3.16,px=u=>100+(u-(passage?x:0))*scale,pz=w=>platform||passage?103-(w-z)*scale:190-w*scale;
 function rect(X,Z,w,d,color){map.fillStyle=color;map.fillRect(px(X-w/2),pz(Z+d/2),w*scale,d*scale)}
 rect(0,13,R.W*2,26,'#546772');
 if(R.transfer)rect((R.W+9)*R.transfer,passageZ,18,4,'#19bbac');
 if(R.type==='metro')rect(0,-18,4,36,'#e3a93b');
 rect(0,12,10,1,R.ticket?'#67ebc5':'#f5b446');
 for(const s of [-1,1])rect(7.5*s,6,5,2,'#7ef2bf');
 for(const l of R.lines){
  const u=l.u;
  rect(u,31.4,5,10.8,'#d5b24a');rect(u,101,8.1,128,'#8a969a');
  rect(u+3.38,101,.47,128,'#ffc243');
  const shift=passenger?.line===l?0:service(l).shift;
  rect(u+5.75,firstCenter(l)+(l.count-1)*l.length/2+shift,3,l.length*l.count,l.bullet?'#71a8ff':'#40c5bd');
  for(const dz of doorPositions(l))rect(u+3.5,dz,1.4,1.8,service(l).open?'#7eff95':'#fff3d8');
  map.font='800 12px '+cityFont;map.fillStyle='white';map.fillText(String(l.number),px(u)-4,pz(24))
 }
 map.save();map.translate(px(x),pz(z));map.rotate(a);map.fillStyle='#fc603e';map.strokeStyle='white';map.lineWidth=1.6;
 map.beginPath();map.moveTo(0,-9);map.lineTo(6,6);map.lineTo(-6,6);map.closePath();map.fill();map.stroke();map.restore()
}
function hallGuest(u,w,angle,style,y,pace=0){
 if(hypot(u-x,w-z)>49)return;
 if(!closeOutfits[style])closeOutfits[style]=human(style,true);
 g.uniform1f(floorLoc,y);expression(u+w);draw(footShadow,u,w,angle);
 g.uniform2f(strideLoc,pace*sin(railwayClock*5.4),pace*cos(railwayClock*5.4));
 draw(hypot(u-x,w-z)<14?closeOutfits[style]:outfits[style],u,w,angle);
 neutralPose();g.uniform2f(strideLoc,0,0);g.uniform1f(floorLoc,0)
}
function renderRailHall(dt){
 if(passenger?.view){renderServiceView();railHud();audioUpdate();return}
 const R=room,S=sin(cam),C=cos(cam),floor=stationHeight(z);
 const riding=passenger?.line,state=riding&&service(riding);
 const moving=riding&&!state.stopped;
 const incline=clamp((z-23)/3,0,1)*clamp((38.6-z)/2.6,0,1);
 const pitchSlope=Math.atan((stationHeight(z-C,x-S)-stationHeight(z+C,x+S))*.5);
 const tilt=clamp(pitchOffset+(driver?.035:.22)+(z<0||abs(x)>R.W?pitchSlope:incline*.39*C),-.98,1.08);
 let back=0;
 if(!driver&&!passenger?.seated)for(let d=.15;d<(riding?1.55:3.25)*zoom;d+=.1){
  if(!railFree(x-d*S,z-d*C,true))break;back=d
 }
 const X=x-back*S,Z=z-back*C,Y=stationHeight(Z,X)+(passenger?.seated?1.24:driver?1.62:2.06)+cos(steps*2)*gait*.012;
 if(R.type==='metro')g.clearColor(.021,.032,.04,1);else if(night)g.clearColor(.04,.07,.15,1);else g.clearColor(.54,.7,.8,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.clearColor(0,0,0,0);
 g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,X,Y,Z,315);
 g.uniform3f(view,S,C,canvas.width/canvas.height);g.uniform2f(roll,1,0);
 g.uniform4f(skyView,S,C,canvas.width/canvas.height,canvas.height);
 g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 if(moving&&!riding.metro){
  g.uniform1f(nightLoc,night?1:0);
  // Render from the carriage position on the outdoor line, then draw the local cabin.
  const d=(R.id+riding.dir*state.progress*(riding.bullet?4:1))*loopLength/8;
  const p=railPoint(d+Z-firstCenter(riding)-(riding.count-1)*riding.length/2,riding.bullet?expressOffset:riding.dir*2.17);
  const h=p.a+cam,u=X-riding.u-5.75,U=p.x+u*cos(p.a),V=p.z-u*sin(p.a);
  g.uniform4f(eye,U,elevation(U)+(riding.bullet?19.04:10.22)+Y,V,475);
  g.uniform3f(view,sin(h),cos(h),canvas.width/canvas.height);
  g.uniform4f(skyView,sin(h),cos(h),canvas.width/canvas.height,canvas.height);
  g.uniform1f(tideLoc,railwayClock);g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);
  draw(ground);draw(coast);
  for(const b of blocks)if(b.always||hypot(b.x-U,b.z-V)<530)draw(b.m);
  g.uniform1f(nightLoc,night?.16:0);
  g.clear(g.DEPTH_BUFFER_BIT);g.uniform4f(eye,X,Y,Z,315);g.uniform3f(view,S,C,canvas.width/canvas.height)
 }
 const shift=moving?state.shift:0;
 const display=moving&&state.progress>.5?railHall(R.type,destination(R,riding)):R;
 if(abs(shift)<195){
  displayBoard(display);
  draw(display.hall,0,-shift);
  g.bindTexture(g.TEXTURE_2D,trimTex);
  draw(display.platform,0,-shift);
  if(!moving){
   networkTexture(display);
   for(const s of [-1,1])draw(networkPanel,s*7.52,6.82);
   g.bindTexture(g.TEXTURE_2D,trimTex);
   for(const line of R.lines){
    if(abs(x-line.u)>18||z<19)continue;
    platformTimes(R,line);
    for(const pos of [48,80,112,144])if(abs(z-pos)<50){
     draw(platformPanel,line.u,pos);draw(platformPanel,line.u,pos+.11,PI)
    }
   }
   g.bindTexture(g.TEXTURE_2D,trimTex)
  }
  if(!moving){
   for(let i=-2;i<=2;i++)for(const side of [-1,1])
    draw(flap,i*1.86+side*(.345+.63*R.gate),12);
   for(const side of [-1,1]){
    hallGuest(8.66*side,5.88,0,side===1?1:3,5.43);
    hallGuest(3.1*side,16.6,PI,side===1?2:0,5.43);
    if(R.main){
     for(let j=0;j<7;j++)hallGuest(side*(12+j*2.7),3.55+(j%2)*4.7,PI*(j%2),(j+2)%6,5.43);
     const t=(railwayClock*.91+(side>0?0:13))%36;
     hallGuest(side*1.86,2+min(t,36-t),t<18?0:PI,side>0?5:4,5.43,.83)
    }
   }
   for(let n=0;n<(R.main?10:3);n++){
    const side=n%2?1:-1,t=(railwayClock*1.11+n*3.92)%27;
    const walk=t<13.5?1:-1,w=1.5+min(t,27-t)*.57;
    hallGuest(side*(2.18+n*.155),w,walk===1?0:PI,n%6,5.432,.62)
   }
   for(const l of R.lines)for(let j=0;j<8;j++){
    hallGuest(l.u+1.3,46+j*8,PI/2,j%6,.014)
   }
  }
 }
 const scroll=moving?riding.dir*state.progress*state.distance:0;
 if(night)g.uniform1f(nightLoc,1);
 if(R.type==='metro'){
  if(moving)for(let i=-5;i<=5;i++){
   const center=80+i*80-scroll%80;
   // Overlap only the approach tubes, never the open platform.
   if(abs(shift)>=195||center+40+shift<24||center-40+shift>166)
    draw(tunnelScenery,riding.u,center)
  }
 }else if(!moving)for(let i=-2;i<=2;i++)draw(railScenery,0,80+i*80);
 if(night)g.uniform1f(nightLoc,.16);
 for(const line of display.lines){
  const s=service(line);
  if(line===riding)drawConsist(line,line.u+5.75,0,s.door);
  else if(abs(s.shift-shift)<202)drawConsist(line,line.u+5.75,s.shift-shift,s.door)
 }
 if(riding){
  onboardDisplay(riding,state);
  for(let j=0;j<riding.count;j++){
   const center=firstCenter(riding)+j*riding.length;
   if(abs(center-Z)<32)draw(onboardPanels.get(riding.length),riding.u+5.75,center)
  }
  g.bindTexture(g.TEXTURE_2D,trimTex)
 }
 party.render();
 if(back>.78){
  g.uniform1f(floorLoc,floor+.038);person(x,z,a,false);g.uniform1f(floorLoc,0)
 }
 railHud();audioUpdate()
}
box(0,5.64,0,.7,.71,.09,0x1d8a82);
box(0,6.32,0,.69,.055,.095,0x77ebce);
const flap=mesh();
box(0,-4,0,238,0,80,0x32718b);
for(const s of [-1,1])for(let j=0;j<5;j++){
 const h=9+abs(sin(j*9+s))*27;
 box(s*66,-4,j*16-32,18,h,14,0x708492);
 for(let t=0;t<h-5;t+=3)box(s*66,-1+t,j*16-32,18.4,1.56,14.4,0x456175);
 box(s*26,-3,j*16-32,.3,11,.32,0x697780)
}
const railScenery=mesh();
for(const s of [-1,1]){
 box(5.75+s*3,-2,0,.3,7,80,0x25323c);
 for(let j=-40;j<40;j+=8){
  box(5.75+s*2.8,-1,j,.24,5,.36,0x475159);
  box(5.75+s*2.6,1.7,j,.1,.18,2,0xffedba)
 }
}
box(5.75,4.86,0,6,.32,80,0x1b272e);
box(5.75,-1.24,0,6,.15,80,0x242932);
const tunnelScenery=mesh();

// Real-time departures over the central gate. Unit 3 is shared with the car
// detail atlas, which is restored before rendering the next exterior frame.
const departureDisplay=document.createElement('canvas'),departureTexture=g.createTexture();
departureDisplay.width=1024;departureDisplay.height=320;
let departureKey='';
function displayBoard(R){
 const key=R.type+R.name+R.lines.map(l=>routeText(R,l)+trainStatus(l)).join('|');
 g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,departureTexture);
 if(key===departureKey)return;
 departureKey=key;
 const ctx=departureDisplay.getContext('2d');
 ctx.fillStyle='#0b1923';ctx.fillRect(0,0,1024,320);
 ctx.fillStyle='#123c49';ctx.fillRect(0,0,1024,69);
 ctx.font='800 32px '+cityFont;ctx.fillStyle='#eff9f7';
 ctx.fillText('到着・発車案内   LIVE',26,47);ctx.fillText(R.name,724,47);
 R.lines.forEach((line,i)=>{
  const y=76+i*81;
  ctx.fillStyle=['#157768','#ad5125','#245dab'][i];ctx.fillRect(15,y,70,68);
  ctx.fillStyle='#ffffff';ctx.font='800 40px '+cityFont;ctx.fillText(String(line.number),36,y+48);
  ctx.font='800 33px '+cityFont;
  ctx.fillText(line.name,108,y+45,296);ctx.fillStyle='#a4c5cd';ctx.fillText(routeText(R,line)+' 方面',415,y+45,268);
  ctx.fillStyle=service(line).open?'#5bffd2':'#ffcb63';
  ctx.font='800 27px '+cityFont;ctx.fillText(trainStatus(line),699,y+43,311);
  ctx.fillStyle='#35505c';ctx.fillRect(14,y+72,996,2)
 });
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,departureDisplay);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
}
// One diagram is used by the mounted boards and the accessible close-up.
const networkCanvas=$('networkSheet'),networkTex=g.createTexture(),timeBoards=new Map();
let networkKey='';
function boardFace(width,height,bottom){
 for(const i of [0,1,3,0,3,2]){
  const u=i&1,b=i>>1;
  vertex((u-.5)*width,bottom+b*height,0,white,1,10+u,1-b)
 }
 return mesh()
}
const networkPanel=boardFace(5.43,3.26,9.05);
box(0,2.42,.055,5.4,.92,.085,railInk);
for(const s of [-1,1])box(s*2.41,3.34,.055,.045,2.27,.045,railInk);
const platformPanel=boardFace(5.25,.8,2.48);
function uploadSign(canvas){
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,canvas);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 for(const axis of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,axis,g.CLAMP_TO_EDGE)
}
function platformTimes(R,l){
 if(!timeBoards.has(l)){
  const sheet=document.createElement('canvas');sheet.width=1024;sheet.height=156;
  timeBoards.set(l,{sheet,tex:g.createTexture()})
 }
 const b=timeBoards.get(l),status=trainStatus(l),dest=routeText(R,l),key=dest+status;
 g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,b.tex);
 if(b.key===key)return;
 b.key=key;
 const q=b.sheet.getContext('2d');
 q.fillStyle='#071519';q.fillRect(0,0,1024,156);
 q.fillStyle='#'+l.color.toString(16).padStart(6,'0');q.fillRect(0,0,96,156);
 q.fillStyle='white';q.font='800 65px '+cityFont;q.fillText(l.number,25,101);
 q.font='700 40px '+cityFont;q.fillText(l.name,127,60,412);
 q.fillStyle='#93e2ec';q.fillText(dest+' 方面',127,125,405);
 q.fillStyle=service(l).open?'#68efaf':'#ffbf4d';q.font='800 52px '+cityFont;
 q.fillText(status,559,99,445);uploadSign(b.sheet)
}
function networkTexture(R){
 const current=R.name.replace(/駅$/,'');
 g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,networkTex);
 if(networkKey===current)return;
 networkKey=current;
 const routes=[
  ['環状線','L','#008978',loopNames.map(n=>n.split(' ')[0].replace(/駅$/,'')).concat('潮風中央')],
  ['新幹線 あおば','S','#2154ad',['潮風中央','南浜']],
  ...railLines.slice(3).map((l,i)=>[l.name.replace('地下鉄 ',''),['K','M','E'][i],'#'+l.color.toString(16).padStart(6,'0'),l.stops.map(id=>stations[id].name)]),
  ['潮風市電','T1','#b64649',stopNames]
 ];
 const q=networkCanvas.getContext('2d');
 function textAt(text,X,Y,size,color,align='left',width=1500){
  q.fillStyle=color;q.textAlign=align;q.font='750 '+size+'px '+cityFont;q.fillText(text,X,Y,width)
 }
 const ink='#102d41';
 q.fillStyle='#f8faf7';q.fillRect(0,0,1600,960);
 q.fillStyle=ink;q.fillRect(0,0,1600,117);
 textAt('潮風市　全鉄道路線図',44,77,51,'white');
 textAt('現在地　'+R.name,1550,76,42,'#8affdc','right');
 routes.forEach(([name,code,color,names],row)=>{
  const Y=184+row*126;
  if(row%2===0){q.fillStyle='#e7efef';q.fillRect(0,Y-57,1600,124)}
  q.fillStyle=color;q.fillRect(28,Y-31,65,62);
  textAt(code,60,Y+12,33,'white','center',59);textAt(name,110,Y+11,34,ink,'left',226);
  const left=425,right=1510;
  q.fillStyle=color;q.fillRect(left,Y-6,right-left,12);
  names.forEach((station,i)=>{
   const X=left+i*(right-left)/(names.length-1),match=current===station;
   const others=routes.filter(r=>r[1]!==code&&r[3].includes(station));
   if(match){q.fillStyle='#ffc748';q.beginPath();q.arc(X,Y,25,0,2*PI);q.fill()}
   q.strokeStyle=color;q.lineWidth=6;q.fillStyle=match?'#ffbd24':'#fff';q.beginPath();q.arc(X,Y,15,0,2*PI);q.fill();q.stroke();
   textAt(station,X,Y+51,30,ink,'center',names.length>7?132:200);
   others.forEach((r,j)=>{
    const u=X+(j-(others.length-1)/2)*39;
    q.fillStyle=r[2];q.fillRect(u-17,Y-55,34,30);textAt(r[1],u,Y-32,22,'white','center')
   })
  })
 });
 textAt('黄色の丸は現在地　｜　駅の上の記号は乗換路線　｜　環状線は両方向に運行',44,925,30,ink);
 uploadSign(networkCanvas)
}
function updateRailInfo(R){
 const rows=R.lines.map(l=>l.number+'番線　'+l.name+'　'+routeText(R,l)+'方面　'+trainStatus(l));
 const value=rows.join('\n');
 if($('liveTrains').textContent!==value)$('liveTrains').textContent=value
}
$('networkButton').onclick=()=>{
 if(!room?.rail)return;
 clearInputs();networkTexture(room);g.bindTexture(g.TEXTURE_2D,trimTex);
 updateRailInfo(room);$('networkDialog').showModal()
};
$('scaleNetwork').onclick=()=>{
 const zoom=networkCanvas.style.width!=='160%';
 networkCanvas.style.width=zoom?'160%':'100%';
 networkCanvas.style.minWidth=zoom?'1080px':'670px';
 $('scaleNetwork').textContent=zoom?'縮小':'拡大'
};
$('closeNetwork').onclick=()=>$('networkDialog').close();
$('networkDialog').onclose=()=>{clearInputs();canvas.focus()};
const ticketDesk=$('tickets');
function useMachine(){
 clearInputs();footSpeed=0;
 $('ticketName').textContent=room.name+'　乗車券';
 $('routes').replaceChildren();
 room.lines.forEach(l=>{
  for(const dir of l.metro?[1,-1]:[1]){
   const next=l.stops?.[l.stops.indexOf(room.id)+dir];
   if(l.metro&&next===undefined)continue;
   const label=l.metro?stations[next].name:routeText(room,l);
   const button=document.createElement('button');
   button.textContent=l.number+'　'+l.name+'　'+label+'方面';
   button.onclick=()=>{
    room.choice=l;room.metroDir=l.metro?dir:0;
    $('ticketName').textContent=room.name+' → '+label;
    $('routes').hidden=true;$('collect').hidden=false;$('collect').focus()
   };
   $('routes').append(button)
  }
 });
 $('routes').hidden=false;$('collect').hidden=true;ticketDesk.showModal()
}
$('collect').onclick=()=>{
 room.ticket=true;ticketDesk.close();
 message(room.choice.number+' 番線の乗車券を受け取りました')
};
$('cancelTicket').onclick=()=>ticketDesk.close();
ticketDesk.onclose=()=>{clearInputs();canvas.focus()};
function cycleServiceView(){
 if(!passenger||passenger.line.metro)return;
 passenger.view=((passenger.view||0)+1)%3;
 orbit=0;pitchOffset=0;clearInputs();footSpeed=0
}
function renderServiceView(){
 const l=passenger.line,state=service(l),front=passenger.view===2;
 const distance=(room.id+l.dir*state.progress*(l.bullet?4:1))*loopLength/8;
 const offset=l.bullet?expressOffset:2.17*l.dir;
 const P=railPoint(distance+(front?l.dir*(l.bullet?70:41):0),offset);
 const heading=P.a+(l.dir===1?0:PI)+orbit+(front?0:.8*l.dir);
 const s=sin(heading),c=cos(heading),back=front?0:52;
 const X=P.x-back*s,Z=P.z-back*c,tilt=pitchOffset+(front?.052:.33),far=400;
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform4f(eye,X,elevation(P.x)+(l.bullet?19.04:10.22)+(front?1.82:19),Z,far);
 g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.uniform3f(view,s,c,canvas.width/canvas.height);g.uniform4f(skyView,s,c,canvas.width/canvas.height,canvas.height);
 g.uniform1f(tideLoc,railwayClock);g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);
 draw(ground);draw(coast);
 for(const b of blocks)if(b.always||hypot(b.x-X,b.z-Z)<far+55)draw(b.m);
 drawLoopTrains(0,far,P.x,P.z)
}
