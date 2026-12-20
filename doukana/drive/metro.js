'use strict';
// Surface walking, platform and rail driving share the same input and renderer.
let mobility='car',parked=null,steps=0,gait=0,railView=false,station=0;
const stations=[
 {name:'中央広場',x:9.5,z:12,km:0},
 {name:'翠折口',x:-118.7,z:148,km:528},
 {name:'観覧通り',x:137.4,z:84,km:1152},
 {name:'東環岸',x:265.3,z:-108,km:1824}
];
const train={pos:0,speed:0,dir:1,docked:true,door:1,departing:false};
const strideLoc=loc('stride');
const bytes=new DataView(Uint8Array.from(atob(civilianData),c=>c.charCodeAt(0)).buffer);
for(let i=0;i<bytes.byteLength;i+=8){
 vertex(bytes.getInt16(i,true)/10000,bytes.getInt16(i+2,true)/10000,bytes.getInt16(i+4,true)/10000,
 [0x3278a0,0x27374a,0xe9ae88,0x352421][bytes.getUint8(i+7)],bytes.getUint8(i+6)/212,23)
}
const walkerMesh=mesh();
for(let i=0;i<24;i++){
 const p=t=>[.335*cos(t*PI/12),.024,.255*sin(t*PI/12)];
 quad([0,.024,0],p(i),p(i+1),[0,.024,0],0x34383c)
}
const footShadow=mesh();
function person(X,Z,A,outside){
 draw(footShadow,X,Z,A,outside);
 g.uniform2f(strideLoc,sin(steps)*gait,.032*abs(sin(steps))*gait);
 draw(walkerMesh,X,Z,A,outside);g.uniform2f(strideLoc,0,0)
}
// Dedicated atlas for entrances, platform names and destination indicators.
texture(6,1024,q=>{
 const labels=stations.map(s=>s.name).concat(['地下鉄  /  METRO','環都線  LOCAL','出口  ↑  EXIT','乗車口  /  X']);
 labels.forEach((label,i)=>{
 const y=i*128;
 q.fillStyle='#102538';q.fillRect(0,y,1024,128);
 q.fillStyle='#3de1c1';q.fillRect(0,y+115,1024,10);
 q.fillStyle='#ffffff';q.font='bold 80px sans-serif';q.textAlign='center';q.fillText(i<4?'K0'+(i+1)+'   '+label:label,512,y+89,980)
 })
});
function stationSign(x,y,z,w,h,id,direction=1){
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,b=i>>1;
 vertex(x+(u-.5)*w*direction,y+h*b,z,white,1,8.002+.996*u,(id+(b?.018:.982))/8)
 }
}
for(const [id,S] of stations.entries()){
 const {x:X,z:Z}=S;
 for(const side of [-1,1]){
 box(X+side*1.17,.02,Z,.12,1.22,3.6,0x395466);
 for(const t of [-1,1])box(X+side*1.17,.02,Z+t*1.73,.15,2.85,.14,0x304350);
 box(X+side*1.09,.06,Z,.05,1.2,3.5,0x739594);
 stationSign(X,2.36,Z+side*1.86,2.55,.56,4,-side);
 stationSign(X,1.86,Z+side*1.85,2.55,.48,id,-side)
 }
 box(X,2.91,Z,2.68,.14,3.82,0x1d3946);
 box(X,.18,Z,2.25,0,3.6,0x1b2930);
 for(let j=0;j<7;j++)box(X,.195,Z-1.45+j*.45,2.1,0,.065,0xefbc45);
 blocks.push({x:X,z:Z,m:mesh()});
 for(const side of [-1,1])walls.push([X+side*1.17,Z,.07,1.8])
}
const railParts=[];
function railSegment(platform){
 for(let z=-12;z<12;z+=.75)box(0,-1.19,z,2.55,.16,.26,0x45484b);
 box(0,-1.4,0,15,.2,24,0x252d35);
 for(const side of [-1,1]){
 box(side*.718,-1.04,0,.104,.16,24,0x9ba6ad);
 box(side*.718,-.88,0,.13,.03,24,0xe3eaee);
 const edge=platform&&side===1?7:3.65;
 box(side*edge,-1.25,0,.18,7,24,platform?0xb2bfc2:0x39434c);
 for(let j=0;j<4;j++)box(side*(edge-.14),.37+j*.147,0,.068,.067,24,j===1?0xbb793e:0x1c2c37);
 for(let z=-12;z<12;z+=4){
 box(side*(edge-.17),-1.2,z,.2,6.7,.18,platform?0x768593:0x4a545d);
 box(side*2.84,4.43,z,.38,.16,platform?3.9:1.37,platform?0xfff7dd:0xa3c7dc)
 }
 box(side*1.48,4.46,0,.21,.21,24,0x47535a);
 box(side*.27,4.15,0,.04,.055,24,0xad7957)
 }
 box(0,4.65,0,15,0,24,platform?0xd0d8dd:0x222e37);
 if(platform){
 box(4.35,-1.19,0,5.36,1.19,24,0xb1b5b4);
 box(1.85,.01,0,.25,.014,24,0xf9c739);
 box(2.12,.01,0,.06,.014,24,0xf5f2e3);
 for(let j=-12;j<12;j+=1.5)box(4.3,.008,j,4.4,.005,.027,0x6e7c7e);
 for(const z of [-9,0,9]){
 box(5.81,0,z,.5,4.7,.55,0xd2dbde);
 box(5.81,1.43,z,.52,.38,.57,0x078c81)
 }
 box(6.86,1.67,0,.14,.43,24,0x08786d);
 box(4.46,4.43,0,.34,.11,24,white)
 }else{
 for(let j=-12;j<12;j+=4)box(0,4.36,j,7.3,.21,.2,0x4b5259);
 box(-3.42,2,0,.28,.58,.38,0x121c23);box(-3.42,2.17,-.21,.18,.18,.06,0x44f89c)
 }
 return mesh()
}
box(0,-1.21,0,72,0,112,0x465460);
for(const side of [-1,1]){
 box(side*.718,-1.04,0,.104,.16,104,0x9ba6ad);
 box(side*.718,-.88,0,.13,.03,104,0xe3eaee)
}
for(let i=-51;i<52;i++)box(0,-1.19,i,2.5,.16,.26,0x38414a);
const workshop=mesh();
const stationTile=railSegment(true),tunnelTile=railSegment(false);
for(const [i,S] of stations.entries()){
 for(const dir of [-1,1]){
 stationSign(4.1,2.84,dir*7,4,.77,i,dir);
 stationSign(4.1,2.25,dir*7,3.25,.55,6,dir)
 }
 S.sign=mesh()
}
const railOptions=['shell','band','carsCount','faceStyle'];
try{
 const saved=JSON.parse(localStorage.getItem('city.metro.1')||'{}');
 for(const id of railOptions)if(saved[id]&&(!$(id).options||[...$(id).options].some(o=>o.value===saved[id])))$(id).value=saved[id]
}catch{}
let trainBody,doors,carCount;
function buildTrain(){
 for(const m of [trainBody,doors])if(m)g.deleteBuffer(m.buf);
 const color=parseInt($('shell').value.slice(1),16),band=parseInt($('band').value.slice(1),16);
 carCount=Number($('carsCount').value);
 const glass=0x152e43,rim=0x455262;
 box(0,-.42,0,2.68,.45,17.6,rim);
 box(0,.01,0,2.88,2.9,17.9,color);
 for(let j=0;j<4;j++)box(0,.14+.085*j,0,2.899,.016,17.88,0x81909a);
 for(const s of [-1,1]){
 box(s*1.39,2.86,0,.12,.13,17.83,0x81909a);
 box(s*.91,3.16,0,.054,.12,17.53,0x667784);
 for(let j=0;j<16;j++)box(s*.78,3.31,-7.35+j*.18,.39,.08,.046,0x263b48)
 }
 box(0,2.91,0,2.62,.24,17.63,0xafbcc4);
 for(const z of [-6,0,6])box(0,3.15,z,1.75,.32,3.12,0x71818a);
 for(const side of [-1,1]){
 box(side*1.45,.61,0,.04,.28,17.84,band);
 box(side*1.45,2.58,0,.035,.085,17.84,band);
 for(const z of [-6,0,6]){
 box(side*1.458,.02,z,.06,2.42,1.54,0x17232c);
 for(const t of [-1,1]){
 const Z=z+t*1.866;
 box(side*1.447,1.06,Z,.085,1.29,1.94,rim);
 box(side*1.5,1.14,Z,.02,1.12,1.78,glass);
 box(side*1.513,2.14,Z,.022,.043,1.68,0x98bdd0);
 box(side*1.516,1.14,Z,.024,1.14,.043,0x8693a0)
 }
 }
 for(const z of [-6.4,6.4]){
 box(0,-.82,z,2.45,.42,2.55,0x1e252c);
 for(const t of [-1,1])box(side*1.23,-.76,z+t*.73,.12,.42,.55,0x4b565f)
 }
 box(0,.9,side*8.97,2.79,1.86,.11,0x101e2b);
 box(0,1.17,side*9.04,2.55,1.09,.07,0x284356);
 box(0,.55,side*9.01,2.86,.29,.12,band);
 box(0,-.28,side*9,1.34,.29,.45,0x172029);
 const thru=$('faceStyle').selectedIndex===1;
 box(0,thru?.04:1.16,side*9.09,thru?.74:.055,thru?2.28:1.13,.06,thru?color:rim);
 if(thru)box(0,1.2,side*9.13,.57,.98,.04,glass);
 stationSign(0,2.35,side*9.1,1.68,.33,5,-side);
 for(const t of [-1,1]){
 box(t*1.11,.89,side*9.08,.44,.17,.12,0xfff4cd);
 box(t*1.11,.45,side*9.08,.31,.09,.12,0xd73029)
 }
 }
 trainBody=mesh();
 for(const side of [-1,1])for(const z of [-6,0,6]){
 box(side*1.52,.035,z,.044,2.34,.726,color);
 box(side*1.56,1.12,z,.022,1.06,.51,glass);
 box(side*1.56,.61,z,.022,.28,.72,band)
 }
 doors=mesh()
}
buildTrain();
function trainMenu(){
 if(paused||!train.docked||train.departing)return;
 $('railPanel').hidden=!$('railPanel').hidden;clearInputs();
 if(!$('railPanel').hidden)railView=true
}
$('railStyle').onclick=trainMenu;
$('railDone').onclick=()=>{
 try{localStorage.setItem('city.metro.1',JSON.stringify(Object.fromEntries(railOptions.map(id=>[id,$(id).value]))))}catch{}
 $('railPanel').hidden=true;railView=false
};
for(const id of railOptions)$(id).oninput=buildTrain;
function nearestStation(){
 return stations.map((S,i)=>({i,d:hypot(x-S.x,z-S.z)})).sort((a,b)=>a.d-b.d)[0]
}
function setMobility(m){
 mobility=m;clearInputs();v=vx=vz=yaw=wheel=0;gait=0;previousTires=null;roadPitch=0;
 const rail=m==='train'||m==='platform';
 document.body.classList.toggle('rail',rail);
 document.body.classList.toggle('walk',m==='walk');
 document.body.classList.toggle('driver',m==='car'&&driver);
 $('railStyle').hidden=!rail;$('railPanel').hidden=true;$('cab').hidden=true;
 $('camera').textContent=driver?'追従 C':'視点 C';
 $('exitStation').hidden=m!=='platform';
 $('camera').hidden=m==='platform';$('reset').hidden=m==='walk';
 $('hint').textContent=m==='car'?'WASD 運転　X 降車　C 視点　H 復帰':'WASD 移動　Space 走る　X 乗車・駅に入る';
 document.querySelector('[data-k=Space]').textContent=m==='walk'||m==='platform'?'走る':rail?'非常制動':'ドリフト';
 hudTime=-100
}
function returnToCar(){
 if(!parked)return;
 ({x,z,a,under}=parked);cam=a;parked=null;setMobility('car')
}
function action(){
 if(paused||garage||!$('railPanel').hidden)return;
 if(mobility==='car'){
 if(v>1.2||air.lift){message('停車してから降車');return}
 parked={x,z,a,under};
 for(const d of [1.65,-1.65,2.5,-2.5]){
 const X=x+d*cos(a),Z=z-d*sin(a);
 if(!blocked(X,Z)&&(!under||abs(X-64)<7.5)){x=X;z=Z;break}
 }
 setMobility('walk')
 }else if(mobility==='walk'){
 const n=nearestStation();
 if(n.d<4.2){
 station=n.i;train.pos=stations[station].km;train.speed=0;train.dir=station===3?-1:1;
 train.docked=true;train.lock=false;train.departing=false;train.door=1;railView=false;
 x=3.7;z=train.pos-4;a=cam=0;setMobility('platform')
 }else if(hypot(x-parked.x,z-parked.z)<4.5)returnToCar();
 else message('駅か駐車した車へ近づいてください')
 }else if(mobility==='platform'){
 if(x>4.75){const S=stations[station];x=S.x;z=S.z-2.6;a=cam=PI;under=false;setMobility('walk')}
 else{railView=false;setMobility('train')}
 }else if(train.docked){
 train.departing=false;train.door=1;train.lock=false;
 x=3.45;z=train.pos-4;a=cam=0;setMobility('platform')
 }
}
$('action').onclick=action;
$('exitStation').onclick=()=>{if(!paused&&mobility==='platform'){x=5;action()}};
function walkStep(dt){
 if(!$('railPanel').hidden)return;
 const axis=Number(!!(keys.ArrowUp||keys.KeyW))-Number(!!(keys.ArrowDown||keys.KeyS));
 const turn=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA));
 a+=turn*dt*2.48;cam+=(a-cam)*min(1,13*dt);
 const d=axis*dt*(keys.Space?5.7:2.05);
 let X=x+d*sin(a),Z=z+d*cos(a);
 if(mobility==='platform'){
 x=clamp(X,2.05,5.38);z=clamp(Z,train.pos-37,train.pos+37)
 }else{
 moveTraffic(dt);
 const free=(u,w)=>!blocked(u,w)&&hypot(u-parked.x,w-parked.z)>1.36&&
 (!under||abs(u-64)<7.7)&&!(abs(u-64)<8&&abs(w)>7.8&&abs(w)<55&&!under)&&
 !traffic.some(t=>hypot(t.x-u,t.z-w)<1.65);
 if(free(X,z))x=X;if(free(x,Z))z=Z;
 if(abs(z)>=55)under=abs(x-64)<7.8&&abs(z)<60;
 updateFX(dt,false)
 }
 gait+=(abs(axis)-gait)*min(1,dt*13);steps+=d*(keys.Space?2.4:4.3);v=abs(d)/dt||0
}
function railStep(dt){
 if(!$('railPanel').hidden)return;
 const power=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS;
 if(train.docked){
 if(!power)train.lock=false;
 if(power&&!train.lock&&!train.departing)train.departing=true;
 if(!train.departing){train.door=min(1,train.door+dt);return}
 train.door=max(0,train.door-dt*1.2);
 if(train.door>0)return;
 train.docked=false;train.departing=false
 }
 const target=stations[station+train.dir].km,gap=abs(target-train.pos);
 const accel=keys.Space?-2.35:brake?-1.34:power?1.08-.022*train.speed:-.063;
 train.speed=clamp(train.speed+accel*dt,0,min(23.6,Math.sqrt(2*1.13*gap)));
 train.pos+=train.dir*train.speed*dt;
 if(gap<.24){
 train.pos=target;train.speed=0;train.docked=true;train.lock=true;
 station+=train.dir;if(station===3||station===0)train.dir*=-1
 }
}
function metroFrame(){
 const platform=mobility==='platform',preview=!$('railPanel').hidden;
 const cab=!platform&&!railView&&!preview;
 const dir=train.dir,front=train.pos+dir*((carCount-1)*9.24+9.23);
 const angle=preview?PI+.79:platform?cam:dir>0?0:PI,S=sin(angle),C=cos(angle);
 const X=preview?7.8:platform?clamp(x-S*3.35,1.85,5.55):cab?-.46*dir:3.09*dir;
 const Z=preview?train.pos+(carCount-1)*9.24+13.2:platform?z-C*3.35:cab?front:train.pos-dir*((carCount-1)*9.24+16);
 const tilt=preview?.135:platform?.159:cab?.045:.106;
 g.clearColor(.035,.053,.071,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.clearColor(0,0,0,0);
 g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,X,preview?2.52:platform?1.98:cab?1.96:3.68,Z,580);
 g.uniform3f(view,S,C,canvas.width/canvas.height);g.uniform4f(skyView,S,C,canvas.width/canvas.height,canvas.height);g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.uniform2f(roll,1,0);
 g.uniform2f(offsetLoc,preview?.22:0,0);
 if(preview)draw(workshop,0,train.pos);
 else{
 for(let i=Math.floor(Z/24)-9;i<=Math.ceil(Z/24)+9;i++){
 const z=i*24;
 draw(stations.some(s=>abs(s.km-z)<=48)?stationTile:tunnelTile,0,z)
 }
 for(const s of stations)if(abs(Z-s.km)<170)draw(s.sign,0,s.km);
 }
 for(let j=0;j<carCount;j++){
 const p=train.pos+(j-(carCount-1)/2)*18.48;
 draw(trainBody,0,p);
 for(const side of [-1,1])draw(doors,0,p+side*(.38+.72*train.door))
 }
 g.uniform2f(offsetLoc,0,0);
 if(platform&&!preview)person(x,z,a,false);
 $('cab').hidden=!cab;
 const target=stations[station+dir],gap=abs(target.km-train.pos);
 const state=train.docked?(train.departing?'閉扉中':train.lock?'加速解除':'停車中'):keys.Space?'非常制動':train.speed**2>=2.26*gap-.3?'停止支援':keys.ArrowDown||keys.KeyS?'制動':keys.ArrowUp||keys.KeyW?'力行':'惰行';
 $('goal').textContent=platform?stations[station].name+'駅　左へ乗車 ／ 右へ出口':'次は '+target.name+'　'+Math.round(gap)+' m';
 $('needle').style.transform='rotate('+(-116+train.speed*8.6)+'deg)';
 $('cabRead').textContent=state+'　'+Math.round(train.speed*3.6)+' km/h　制限 85';
 $('action').textContent=platform?(x>4.75?'地上へ X':'運転席 X'):train.docked?'ホーム X':'走行中';
 $('railStyle').disabled=!train.docked||train.departing;
 $('camera').textContent=railView?'運転台 C':'車外 C';
 $('gear').textContent=platform?'歩':state;$('rpm').textContent='環都線　'+carCount+'両';$('speed').textContent=Math.round(train.speed*3.6);
 $('tach').style.width=train.speed/23.6*100+'%';
 map.fillStyle='#112738';map.fillRect(0,0,200,200);map.fillStyle='#34bda9';map.fillRect(24,20,5,160);
 map.font='bold 17px sans-serif';
 for(const s of stations){
 const y=20+160*s.km/stations.at(-1).km;
 map.fillStyle='#ecf5f8';map.fillText(s.name,50,y+6);map.beginPath();map.arc(26,y,5,0,7);map.fill()
 }
 map.fillStyle='#ffd960';map.beginPath();map.arc(26,20+160*train.pos/stations.at(-1).km,9,0,7);map.fill();
 audioUpdate()
}
