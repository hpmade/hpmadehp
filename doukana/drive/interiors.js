'use strict';
let room=null;
const roomCache=new Map(),floorLoc=loc('indoorFloor'),roomSizeLoc=loc('roomSize');
function nearestVenue(){
 return premises.map(b=>({...b,dist:hypot(b.x-x,b.z-z)})).sort((a,b)=>a.dist-b.dist)[0]
}
function drawVenueMap(px,pz){
 for(const b of premises){
  const u=px(b.x),v=pz(b.z);
  map.fillStyle='#4bf3b2';map.fillRect(u-2,v-2,4,4)
 }
}
function enterRoom(type,id,returning=false){
 if(type!=='shop'){enterRailHall(type,id,returning);return}
 const shop=type==='shop',central=type==='loop'&&id===0;
 const key=type+id;
 if(!roomCache.has(key))roomCache.set(key,buildInterior(type,id,central));
 room=roomCache.get(key);
 setMobility('walk');driver=true;under=false;
 x=0;z=returning?room.end-4:2;a=cam=returning?PI:0;
 $('camera').textContent='追従 C';pitchOffset=.035;noticeTime=0;
 $('exitStation').hidden=false;$('exitStation').textContent=shop?id===3?'外に出る':'退店':'駅を出る';
 roomHud()
}
function exitRoom(){
 if(room?.rail&&z>3.3)return;
 const {type,id}=room;
 const p=type==='shop'?premises[id]:type==='metro'?stations[id]:loopEntrance(id,room.side);
 x=p.x;z=p.z;a=0;
 if(type==='metro'){if(p.loop!=null)a=loopStops[p.loop].a+PI/2;else{z-=2.7;a=PI}}
 if(type==='loop')a=loopStops[id].a+PI/2;
 cam=a;room=null;setMobility('walk')
}
function roomAction(){
 if(room.rail){railAdvice();return}
 if(z<3.1&&abs(x)<2.6){exitRoom();return}
 if(room.id===3){cityLife.apartment();return}
 message('入口の緑色のマットから退店できます')
}
function buildInterior(type,id,central){
 const shop=type==='shop',hotel=shop&&id===2,cafe=shop&&id===0;
 const W=shop?7:central?16:9,L=shop?16:central?40:30,H=shop?hotel?6:4.4:central?11:8.5;
 const stepsAt=L-16,obstacles=[],guests=[];
 const commuters=shop?[]:[{u:1.65,w:4,dir:1,style:0,yaw:0},{u:-1.65,w:stepsAt-2,dir:-1,style:4,yaw:PI}];
 const oak=0x956243,walnut=0x533124,cream=0xeee4d0,ink=0x1c303b,teal=0x146563,brass=0xd7aa61;
 function solid(X,Y,Z,w,h,d,k){
  box(X,Y,Z,w,h,d,k);obstacles.push([X,Z,w/2,d/2,Y+h]);
  box(X,Y+.008,Z,w+.13,0,d+.13,0x65635d)
 }
 function panel(X,Y,Z,w,h,id,dir=1){stationSign(X,Y,Z,w,h,id,dir)}
 function lamp(X,Y,Z){
  box(X,Y,Z,.025,H-Y,.025,ink);
  box(X,Y-.18,Z,.59,.22,.59,brass);
  box(X,Y-.22,Z,.49,.045,.49,0xffedb4)
 }
 function plant(X,Z){
  solid(X,0,Z,.64,.54,.64,cream);
  box(X,.55,Z,.09,1.27,.09,walnut);
  for(let j=0;j<19;j++){
   const t=j*2.4,d=.36+.11*sin(j*3.2),y=.6+j*.067;
   const u=cos(t)*d,v=sin(t)*d;
   quad([X,y,Z],[X+u*.6-v*.32,y+.25,Z+v*.6+u*.32],[X+u,y+.4,Z+v],[X+u*.65+v*.32,y+.23,Z+v*.65-u*.32],[0x326449,0x447653,0x63905b][j%3])
  }
 }
 function seat(X,Z,w,k){
  solid(X,0,Z,w,.36,.86,walnut);box(X,.36,Z,w,.15,.88,k);
  box(X,.45,Z+.36,w,.57,.16,k);
  for(const s of [-1,1])box(X+s*(w/2-.07),.36,Z,.14,.38,.86,k)
 }
 function counter(X,Z,w){
  solid(X,0,Z,w,1.05,.87,walnut);
  for(let j=-w/2+.06;j<w/2;j+=.13)box(X+j,.09,Z-.449,.072,.91,.04,oak);
  box(X,1.05,Z,w+.14,.085,1.05,cream);
  box(X,1.14,Z,.08,.25,.12,ink);box(X,1.31,Z,.6,.36,.07,ink);
  box(X,1.34,Z-.04,.54,.29,.01,0x598295)
 }
 function books(X,Z,w,levels){
  solid(X,0,Z,w,levels*.39+.13,.5,walnut);
  for(let j=0;j<levels;j++){
   box(X,.12+j*.39,Z-.21,w,.045,.32,oak);
   for(let n=0;n<Math.floor((w-.2)/.075);n++){
    const h=.21+.12*abs(sin(n*4.7+j+X));
    const u=X-w/2+.12+n*.075;
    box(u,.167+j*.39,Z-.265,.069,h,.135,[0xb87140,0x38485b,0xe9dbc4,0x46645c,0x8a3834,0xb7a589][(n*5+j*7)%6]);
    box(u,.2+j*.39,Z-.338,.056,.019,.008,0xe4c391)
   }
  }
 }
 // Stone tile or timber planks, with joints and a continuous perimeter skirting.
 box(0,-.08,L/2,2*W,.074,L,0x756f67);
 const pitch=cafe?.29:1;
 for(let X=-W;X<W;X+=pitch)for(let Z=0;Z<L;Z+=cafe?4:1)
  box(X+pitch/2,0,Z+(cafe?2:.5),pitch-.012,0,cafe?3.985:.986,cafe?[0xaf7951,0xa5714d,0xb6825c][Math.floor((X+W)*4+Z)%3]:hotel?0xe2d5bd:(Math.round(X+Z)%2?0xc9c5bb:0xcfcac0));
 for(const side of [-1,1]){
  box(side*W,0,L/2,.2,H,L,shop?cream:0xd6d8d6);
  box(side*(W-.13),0,L/2,.12,.23,L,ink);
  box(0,0,side>0?L:0,W*2,H,.16,shop?cream:0xb5c1c5);
  for(let t=2;t<L;t+=4){
   const u=side*(W-.16);
   box(u,.92,t,.12,H-1.55,3.6,ink);
   box(u-side*.07,1,t,.055,H-1.78,3.4,0x91afbc);
   for(let j=-1;j<=1;j++)box(u-side*.13,1,t+j*1.13,.06,H-1.8,.06,0x344c56);
   for(let j=0;j<4;j++)box(u-side*.12,1,t-1.32+j*.86,.065,.54+abs(sin(j*4+t))*.92,.82,0x627f91);
   box(u-side*.13,H*.56,t,.07,.08,3.52,ink)
  }
 }
 quad([-W,H,0],[W,H,0],[W,H,L],[-W,H,L],shop?0xe2ceaf:0xb4bdc2);
 for(let Z=1;Z<L;Z+=shop?1.25:3){
  box(0,H-.22,Z,W*2,.21,.18,shop?walnut:0x53636b);
  if(!shop)for(const s of [-1,1])box(s*W*.47,H-.32,Z,6,.1,.26,white)
 }
 box(0,.012,1.15,4.2,0,2,teal);
 for(const s of [-1,1]){
  box(s*.94,0,.12,1.85,2.8,.18,ink);
  box(s*.94,.18,.23,1.7,2.5,.08,0x658897);
  box(s*.13,.79,.31,.06,.66,.08,brass)
 }
 panel(0,2.84,.28,3.8,.64,31,-1);
 if(shop){
  for(const side of [-1,1]){plant(side*5.8,1.4);plant(side*5.8,14.4)}
  for(const X of [-4,-1.65,1.65,4])for(const Z of [4,8,12])lamp(X,hotel?4.4:3.11,Z);
  box(0,0,15.78,11,H,.22,hotel?ink:walnut);
  if(id!==3)panel(0,2.86,15.62,7.6,.85,26+id);
  if(id===3){
   box(0,.018,6,7.6,.014,5.9,0x41636a);
   for(let n=-3;n<=3;n++)box(n,.034,6,.042,.006,5.9,0xb3c6b9);
   seat(0,7.8,4.9,0x27525c);
   solid(0,0,5.95,2.8,.41,1.12,oak);box(.64,.42,6,.46,.05,.41,cream);
   solid(0,0,.72,4.4,.48,.55,walnut);box(0,.63,.58,3.5,1.94,.12,ink);
   box(0,.69,.65,3.34,1.81,.02,0x1c4359);
   solid(3.65,0,12.7,3.62,.45,4.1,oak);
   box(3.65,.46,12.7,3.54,.26,4.04,cream);box(3.65,.73,12.12,3.56,.21,2.91,0x547481);
   for(const s of [-1,1])box(3.65+s*.84,.73,14.16,1.43,.19,.72,white);
   books(-4,14.82,4,7);counter(-4.2,10.2,3.7);
   for(let j=-2;j<=2;j++)box(j*.47,1.43,15.57,.42,1.22+.29*cos(j),.07,j%2?brass:teal)
  }else if(cafe){
   counter(0,12.6,8);guests.push([1.8,13.5,PI,5]);
   for(const s of [-1,1]){
    panel(s*2.45,2.03,15.6,3.85,.61,s>0?35:36);
    for(let i=0;i<5;i++){
     box(s*(1.36+i*.44),1.14,12.68,.32,.29,.32,i%2?0xb48359:cream);
     box(s*(1.36+i*.44),1.43,12.68,.34,.04,.34,ink)
    }
    for(const Z of [3.8,7.7]){
     const X=s*3.9;
     solid(X,0,Z,.18,.76,.18,ink);box(X,.76,Z,1.65,.085,1.09,oak);
     obstacles.push([X,Z,.83,.55,.85]);seat(X,Z+1.13,1.82,0x27574f);
     for(const u of [-.32,.32]){
      box(X+u,.85,Z,.27,.02,.27,cream);box(X+u,.87,Z,.14,.14,.14,white);
      box(X+u,1.011,Z,.11,.01,.11,walnut)
     }
    }
   }
   panel(0,.44,12.11,2.94,.48,44)
  }else if(hotel){
   box(0,.024,7,3.6,0,11,0x963e32);
   for(const side of [-1,1]){
    box(side*1.7,.027,7,.065,0,11,brass);
    seat(side*4.3,6.9,3.3,0x265055);
    solid(side*4.3,0,5.42,1.84,.45,.82,oak);
    solid(side*5,0,10,.68,H,.68,0xb1a58b);
    for(let j=0;j<8;j++)box(side*(2.8+j*.31),.18,15.61,.09,5.7,.09,brass)
   }
   counter(0,12.85,7.6);panel(0,2.08,15.61,3.7,.6,39);guests.push([-1.35,13.85,PI,3]);
   for(let j=-5;j<=5;j++)box(j*.34,3.62+abs(j)*.14,8,.16,1.5,.16,0xffe0a0)
  }else{
   for(const side of [-1,1]){
    for(const Z of [5,9,14.8])books(side*3.85,Z,4.4,Z===14.8?6:4);
    panel(side*3.85,1.78,4.72,3,.52,side>0?37:38)
   }
   counter(0,12.5,3.2);guests.push([.78,13.28,PI,1],[-3,8.05,0,4],[4.8,13.9,0,0])
  }
 }
 return {type,id,W,end:L,stepsAt,obstacles,guests,commuters,m:mesh(),name:shop?venueNames[id]:type==='loop'?loopNames[id].split(' ')[0]:stations[id].name+'駅'}
}
function roomLevel(Z){
 return room.type==='shop'?0:clamp((Z-room.stepsAt)/7,0,1)*3.6
}
function roomFree(X,Z,camHeight=0){
 if(abs(X)>room.W-.53||Z<.46||Z>room.end-(room.type==='shop'?.84:3.75))return false;
 return !room.obstacles.some(([u,w,rx,rz,h])=>h>camHeight&&abs(X-u)<rx+.24&&abs(Z-w)<rz+.24)&&
  (camHeight>0||!room.commuters.some(p=>hypot(p.u-X,p.w-Z)<.55))&&
  (camHeight>0||!room.guests.some(([u,w])=>hypot(X-u,Z-w)<.56))
}
function roomMove(X,Z){
 if(room.rail){railWalk(X,Z);return}
 if(roomFree(X,z))x=X;
 if(roomFree(x,Z))z=Z
}
function roomHud(){
 if(room.rail){railHud();return}
 const station=room.type!=='shop',exit=z<3.1&&abs(x)<2.6,boarding=station&&z>room.end-5;
 $('goal').textContent=noticeTime>0?notice:room.name+(station?(z<room.stepsAt?'　改札階':z<room.stepsAt+7?'　階段':'　ホーム'):'');
 $('gear').textContent='歩';$('speed').textContent=Math.round(v*3.6);$('rpm').textContent='徒歩';
 $('hint').textContent=boarding?'X 乗車　引き返すと改札へ':station?'黄色い床に沿ってホームへ　C 視点切替':'WASD 移動　ドラッグ 見回す　C 視点切替';
 $('action').textContent=exit?'出口 X':room.type==='shop'&&room.id===3?'自宅メニュー X':boarding?'乗車 X':'案内 X';
 $('travel').textContent='車に戻る';
 const s=175/room.end,X=u=>100+u*s,Z=w=>188-w*s;
 map.fillStyle='#132838';map.fillRect(0,0,200,200);map.fillStyle='#456072';map.fillRect(X(-room.W),13,room.W*2*s,175);
 map.fillStyle='#233948';
 for(const [u,w,rx,rz] of room.obstacles)map.fillRect(X(u-rx),Z(w+rz),rx*2*s,rz*2*s);
 if(station){map.fillStyle='#f6bc3d';map.fillRect(98,31,4,142);map.fillRect(X(-room.W),14,room.W*2*s,12)}
 map.fillStyle='#65ecbd';map.fillRect(86,178,28,9);
 map.save();map.translate(X(x),Z(z));map.rotate(a);map.fillStyle='white';map.beginPath();map.moveTo(0,-9);map.lineTo(6,6);map.lineTo(-6,6);map.fill();map.restore()
}
function roomFrame(dt){
 if(room.rail){renderRailHall(dt);return}
 const S=sin(cam),C=cos(cam),floor=roomLevel(z);
 let back=0;
 if(!driver)for(let t=.1;t<3.1*zoom;t+=.1){
  if(!roomFree(x-S*t,z-C*t,1.7+floor))break;
  back=t
 }
 const incline=room.type==='shop'?0:clamp((z-room.stepsAt+3)/3,0,1)*clamp((room.stepsAt+8-z)/2,0,1);
 const tilt=clamp(pitchOffset+(driver?.035:.245)-.33*incline*cos(cam),-.88,1.05);
 const Y=floor+(driver?1.625:2.04)+.016*cos(steps*2)*gait;
 g.clearColor(.22,.25,.27,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.clearColor(0,0,0,0);
 g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,x-back*S,Y,z-back*C,120);
 g.uniform3f(view,S,C,canvas.width/canvas.height);g.uniform2f(roll,1,0);
 g.uniform2f(roomSizeLoc,room.W,room.end);draw(room.m);g.uniform2f(roomSizeLoc,0,0);
 // Each commuter keeps a separate lane through the gate and turns before the door.
 for(const p of room.commuters){
  const {u,w,style}=p;
  p.pause=max(0,(p.pause||0)-dt);
  const obstruction=abs(u-x)<.72&&(z-w)*p.dir>0&&abs(z-w)<1.1;
  p.blocked=obstruction?(p.blocked||0)+dt:0;
  if(!p.pause&&(p.blocked>1.5||w>=room.stepsAt-1&&p.dir>0||w<=1.6&&p.dir<0)){
   p.pause=.65;p.dir*=-1;p.blocked=0
  }
  const turn=p.dir>0?0:PI;
  p.yaw+=(turn-p.yaw)*min(1,dt*7);
  p.pace=(p.pace||0)+((p.pause||obstruction?0:1)-(p.pace||0))*min(1,dt*8);
  const distance=p.pace*1.21*dt;
  p.w+=p.dir*distance;p.phase=(p.phase||0)+distance*4.65;
  if(!closeOutfits[style])closeOutfits[style]=human(style,true);
  expression(u);draw(footShadow,u,p.w);
  g.uniform2f(strideLoc,sin(p.phase)*p.pace,cos(p.phase)*p.pace);
  draw(closeOutfits[style],u,p.w,p.yaw);
  g.uniform2f(strideLoc,0,0);neutralPose()
 }
 for(const [u,w,r,style] of room.guests){
  if(!closeOutfits[style])closeOutfits[style]=human(style,true);
  draw(footShadow,u,w);
  const bearing=Math.atan2(x-u,z-w)-r;
  expression(u+w,hypot(x-u,z-w)<4?.47*sin(bearing):0);
  draw(closeOutfits[style],u,w,r);neutralPose()
 }
 party.render();
 if(back>.72){g.uniform1f(floorLoc,floor);person(x,z,a,false);g.uniform1f(floorLoc,0)}
 roomHud();audioUpdate()
}
