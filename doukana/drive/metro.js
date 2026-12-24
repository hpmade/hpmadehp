'use strict';
// Surface walking, platform and rail driving share the same input and renderer.
const jogSpeed=3.85,jogStride=1.32;
let footSpeed=0,runBlend=0;
let mobility='car',parked=null,steps=0,gait=0,railView=false,station=0;
const stations=[
 {name:'中央広場',x:9.5,z:12,km:0},
 {name:'翠折口',x:-118.7,z:148,km:528},
 {name:'観覧通り',x:137.4,z:84,km:1152},
 {name:'東環岸',x:265.3,z:-108,km:1824}
];
let metroStops=stations.slice(),metroName="環都線";
const train={pos:0,speed:0,dir:1,docked:true,door:1,departing:false};
const strideLoc=loc('stride'),lifeLoc=loc('life');
function expression(seed,look=0,run=0){
 const t=performance.now()*.001+seed*1.753;
 const blink=max(0,1-abs(t%3.84-1.25)*12);
 g.uniform4f(lifeLoc,.004*sin(t*2.9),look+.061*sin(t*1.74),blink,run)
}
function neutralPose(){g.uniform4f(lifeLoc,0,0,0,0)}
const walkerMesh=human(0,true);
for(let i=0;i<24;i++){
 const p=t=>[.267*cos(t*PI/12),.024,.213*sin(t*PI/12)];
 quad([0,.024,0],p(i),p(i+1),[0,.024,0],0x34383c)
}
const footShadow=mesh();
function person(X,Z,A,outside){
 draw(footShadow,X,Z,A,outside);
 g.uniform2f(strideLoc,sin(steps)*gait,cos(steps)*gait);
 expression(0,0,runBlend);draw(walkerMesh,X,Z,A,outside);neutralPose();g.uniform2f(strideLoc,0,0)
}
// Dedicated atlas for entrances, platform names and destination indicators.
const loopNames=['潮風中央駅    SHIOKAZE CENTRAL','北東埠頭','海浜公園','東灯台','南浜','西ヶ丘','峠見台','北西岸'];
texture(6,2048,paintSigns);
function stationDoors(X,Z,scale,Y=0){
 for(const side of [-1,1]){
  const u=X+side*.74*scale;
  box(u,Y,Z,1.48*scale,2.76,.105,0xbacbd1);
  box(u,Y+.25,Z,1.31*scale,2.35,.14,0x376577);
  box(u,Y+1,Z,1.43*scale,.14,.16,0x35d7bb);
  box(X+side*.11*scale,Y+.86,Z,.045,.73,.22,white)
 }
 box(X,Y+2.7,Z,3.12*scale,.12,.2,white)
}
for(const [id,S] of stations.entries()){
 const {x:X,z:Z}=S;
 // A recessed entrance with two open approaches and an illuminated canopy.
 const frame=0x223a45,trim=0x087f75;
 box(X,.04,Z,2.76,.11,4.44,0x29313b);
 for(let j=0;j<12;j++){
  const depth=1.98-j*.36;
  box(X,.153,Z+depth,2.28,.012,.32,j%2?0x505960:0x69717a);
  box(X,.17,Z+depth-.15,2.29,.015,.034,0xffda73)
 }
 for(const side of [-1,1]){
  const u=X+side*1.27;
  box(u,.08,Z,.15,.65,4.42,frame);
  box(u,.73,Z,.08,1.22,4.36,0x537884);
  box(u,1.95,Z,.1,.075,4.42,trim);
  box(X+side*1.12,.93,Z,.075,.08,4.32,0xd5dcdc);
  for(const k of [-1,0,1])box(u,.1,Z+k*2.13,.16,3.23,.17,frame);
  box(X,2.53,Z+side*2.21,2.86,.79,.15,frame);
  stationSign(X,2.59,Z+side*2.3,2.74,.61,id,-side);
  box(X,3.35,Z+side*2.24,3.12,.15,.16,trim);
  box(X,.16,Z+side*2.53,2.45,.024,.43,0xf7bf31);
  walls.push([u,Z,.095,2.18])
 }
 box(X,3.29,Z,3.18,.2,4.65,frame);
 for(const s of [-1,1])box(X+s*.84,3.23,Z,.13,.065,4.17,0xfff6d4);
 box(X,3.5,Z,2.67,.76,.18,trim);
 for(const s of [-1,1])stationSign(X,3.55,Z+s*.1,2.64,.62,4,-s);
 for(let i=0;i<3;i++)box(X+(i-1)*.7,3.32,Z,.65,.075,4.45,0x75949b);
 blocks.push({x:X,z:Z,m:mesh()})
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
 return stations.slice(0,4).map((S,i)=>({i,d:hypot(x-S.x,z-S.z)})).sort((a,b)=>a.d-b.d)[0]
}
function setMobility(m){
 $('guide').hidden=!!room;
 $('action').disabled=false;$('action').classList.remove('ready');
 overview=false;$('map').classList.remove('expanded');mobility=m;footSpeed=runBlend=0;clearInputs();v=vx=vz=yaw=wheel=0;gait=0;previousTires=null;roadPitch=0;
 orbit=pitchOffset=0;zoom=1;
 const rail=m==='train'||m==='platform';
 document.body.classList.toggle('rail',rail);document.body.classList.remove('overspeed');
 document.body.classList.toggle('inStation',!!room?.rail);
 document.body.classList.toggle('walk',m==='walk'||m==='loop');
 document.body.classList.toggle('driver',m==='car'&&driver);
 $('railStyle').hidden=!rail;$('railPanel').hidden=true;$('cab').hidden=true;
 $('camera').textContent=driver?'追従 C':'視点 C';
 $('departures').hidden=true;$('travel').hidden=false;$('action').hidden=false;
 $('exitStation').textContent='改札へ';$('exitStation').hidden=m!=='platform';
 $('camera').hidden=m==='platform';$('reset').hidden=m==='walk'||m==='loop';
 $('hint').textContent=m==='car'?'WASD 運転　X 降車　C 視点　H 復帰':'WASD 移動　Space 走る　X 乗車・駅に入る';
 syncPad();
 hudTime=-100
}
function returnToCar(){
 room=null;
 if(!parked)return;
 elevated=!!parked.elevated;({x,z,a,under,driver}=parked);cam=a;parked=null;setMobility('car')
}
function action(){
 if(lapRun)return;
 if(police.busy())return;
 if(paused||garage||!$('railPanel').hidden)return;
 if(cityLife.testing){cityLife.backToShop();return}
 if(cabRun){endRun();return}
 if(room){roomAction();return}

 if(mobility==='car'){
 if(elevated){message('高架区間では降車できません');return}
 if(abs(z-tramZ)<3.8&&x>-110&&x<240){message('線路を離れてから降車');return}
 if(v>1.2||air.lift){message('停車してから降車');return}
 let found=false;
 for(const d of [1.65,-1.65,2.5,-2.5]){
 const X=x+d*cos(a),Z=z-d*sin(a);
 if(walkClear(X,Z)&&(!under||abs(X-64)<7.5)){
  parked={x,z,a,under,driver};x=X;z=Z;found=true;break
 }
 }
 if(!found){message('降車スペースがありません');return}
 setMobility('walk')
 }else if(mobility==='walk'){
 streetAction()
 }else if(mobility==='platform'){
 if(x>4.75){leaveMetroCab()}
 else if(licensed){railView=false;setMobility('train')}else message('免許センターで免許を取得してください')
 }else if(train.docked&&!train.departing&&train.door>.94){
 train.lock=false;leaveMetroCab()
 }
}
$('action').onclick=action;
$('exitStation').onclick=()=>{if(!paused&&passenger){cycleServiceView();return}if(!paused&&room){exitRoom();return}if(!paused&&mobility==='platform'){x=5;action()}};
function carDistance(u,w,X,Z,A,half=1.21){
 const dx=u-X,dz=w-Z,t=clamp(dx*sin(A)+dz*cos(A),-half,half);
 return hypot(dx-t*sin(A),dz-t*cos(A))
}
function walkClear(u,w){
 if(under?abs(u-64)>7.7:abs(u-64)<8&&abs(w)>7.8&&abs(w)<55)return false;
 if(tramContact(u,w))return false;
 if(!under){
  if(blocked(u,w))return false;
  for(const [X,Z,rx,rz] of walls){
   const dx=max(0,abs(u-X)-rx),dz=max(0,abs(w-Z)-rz);
   if(dx*dx+dz*dz<.32*.32)return false
  }
 }
 if(premises.some(b=>abs(u-b.x)<2.45&&w<b.z-.54&&w>b.z-2.4))return false;
 if(parked&&parked.under===under&&carDistance(u,w,parked.x,parked.z,parked.a,bodyHalf(selected))<bodyRadius(selected)+.32)return false;
 if(pedestrians.some(p=>!under&&!p.wait&&!p.lift&&hypot(p.x-u,p.z-w)<.53&&hypot(p.x-u,p.z-w)<hypot(p.x-x,p.z-z)))return false;
 for(const t of traffic){
  if(t.stationary&&t.under!==under||t.lift>1.6||abs(t.x-u)>4||abs(t.z-w)>4||(!under&&abs(t.x-64)<8&&abs(t.z)<50))continue;
  const d=carDistance(u,w,t.x,t.z,t.angle,bodyHalf(t.model));
  if(d<bodyRadius(t.model)+.33&&d<=carDistance(x,z,t.x,t.z,t.angle,bodyHalf(t.model)))return false
 }
 return !party.contact(u,w)
}
function walkStep(dt){
 if(!$('railPanel').hidden)return;
 const axis=stickY||Number(!!(keys.ArrowUp||keys.KeyW))-Number(!!(keys.ArrowDown||keys.KeyS));
 const turn=stickX||Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA));
 a+=turn*dt*2.48;cam+=(a-cam)*min(1,13*dt);
 const ox=x,oz=z;
 const target=axis*(keys.Space&&axis>0?jogSpeed:1.68);
 footSpeed+=(target-footSpeed)*(1-Math.exp(-dt*(axis?7:15)));
 const d=footSpeed*dt;
 let X=x+d*sin(a),Z=z+d*cos(a);
 if(room){roomMove(X,Z)}else if(mobility==='platform'){
 x=clamp(X,2.05,5.38);z=clamp(Z,train.pos-37,train.pos+37)
 }else{
 moveTraffic(dt);
 const free=walkClear;
 if(free(X,z))x=X;if(free(x,Z))z=Z;
 if(abs(z)>=55)under=abs(x-64)<7.8&&abs(z)<60;
 updateFX(dt,false)
 }
 const moved=min(abs(d),hypot(x-ox,z-oz));v=moved/dt||0;
 gait+=(min(1,v/1.18)-gait)*min(1,dt*13);
 const running=clamp((v-1.7)/(jogSpeed-1.8),0,1);
 runBlend+=(running-runBlend)*(1-Math.exp(-dt*15));
 steps+=Math.sign(d)*moved*PI/(.69+(jogStride-.69)*running)
}
function leaveMetroCab(){
 enterRailHall('metro',metroStops[station].id,true);
 x=train.line.u;room.choice=train.line
}
function railStep(dt){
 if(!$('railPanel').hidden)return;
 const {power,brake,emergency}=railInput();
 if(train.docked){
 if(!power)train.lock=false;
 if(power&&!brake&&!emergency&&!train.lock&&!train.departing)train.departing=true;
 if(!train.departing){train.door=min(1,train.door+dt);return}
 train.door=max(0,train.door-dt*1.2);
 if(train.door>0)return;
 train.docked=false;train.departing=false
 }
 const next=station+train.dir,target=metroStops[next].km;
 const accel=emergency?-2.35:brake?-1.34*brake:power?(1.08-.022*train.speed)*power:-.063;
 train.speed=max(0,train.speed+accel*dt);
 train.pos+=train.dir*train.speed*dt;
 if(checkRailSpeed(train,85,dt))return;
 const gap=(target-train.pos)*train.dir;
 if(train.speed===0&&abs(gap)<=stopZone){
  station=next;train.docked=true;train.lock=true;
  if(station===metroStops.length-1||station===0)train.dir*=-1
 }else if(gap< -stopZone){
  if(!metroStops[next+train.dir])railFailure(train,'終点の停止位置を通過',false);
  else{station=next;message(metroStops[next].name+'駅を通過しました')}
 }
}
function metroFrame(){
 const platform=mobility==='platform',preview=!$('railPanel').hidden;
 const cab=!platform&&!railView&&!preview;
 const dir=train.dir,front=train.pos+dir*((carCount-1)*9.24+9.23);
 const angle=preview?PI+.79:platform?cam:dir>0?0:PI,S=sin(angle),C=cos(angle);
 const X=preview?7.8:platform?clamp(x-S*3.35,1.85,5.55):cab?-.46*dir:railCrash?2.8*dir:3.09*dir;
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
 draw(metroStops.some(s=>abs(s.km-z)<=48)?stationTile:tunnelTile,0,z)
 }
 for(const s of metroStops)if(abs(Z-s.km)<170)draw(s.sign,0,s.km);
 }
 if(railCrash)animateDerailment(0,train.pos,0);
 for(let j=0;j<carCount;j++){
 const p=train.pos+(j-(carCount-1)/2)*18.48;
 draw(trainBody,0,p);
 for(const side of [-1,1])draw(doors,0,p+side*(.38+.72*train.door))
 }
 resetRailPose();g.uniform2f(offsetLoc,0,0);
 if(platform&&!preview)person(x,z,a,false);
 $('cab').hidden=!cab;
 const target=metroStops[station+dir];
 const state=train.docked?(train.departing?'閉扉中':train.lock?'加速解除':'停車中'):railInput().emergency?'非常制動':railInput().brake?'制動':railInput().power?'力行':'惰行';
 $('goal').textContent=platform?metroStops[station].name+'駅　左へ乗車 ／ 右へ出口':railNotice(train,85,'次は '+target.name,(target.km-train.pos)*dir);
 $('needle').style.transform='rotate('+(-116+train.speed*8.6)+'deg)';
 $('cabRead').textContent=state+'　'+Math.round(train.speed*3.6)+' km/h　制限 85';
 $('action').textContent=platform?(x>4.75?'改札へ X':'運転席 X'):train.docked?(train.door>.94&&!train.departing?'ホーム X':'ドア動作中'):'走行中';
 $('railStyle').disabled=!train.docked||train.departing;
 $('camera').textContent=railView?'運転台 C':'車外 C';
 $('gear').textContent=platform?'歩':state;$('rpm').textContent=metroName+'　'+carCount+'両';$('speed').textContent=Math.round(train.speed*3.6);
 $('tach').style.width=train.speed/23.6*100+'%';
 map.fillStyle='#112738';map.fillRect(0,0,200,200);map.fillStyle='#34bda9';map.fillRect(24,20,5,160);
 map.font='800 17px '+cityFont;
 for(const s of metroStops){
 const y=20+160*s.km/metroStops.at(-1).km;
 map.fillStyle='#ecf5f8';map.fillText(s.name,50,y+6);map.beginPath();map.arc(26,y,5,0,7);map.fill()
 }
 map.fillStyle='#ffd960';map.beginPath();map.arc(26,20+160*train.pos/metroStops.at(-1).km,9,0,7);map.fill();
 audioUpdate()
}

// Street population shares the skinned walking cycle with the player.
const outfits=Array.from({length:6},(_,i)=>human(i,false));
const closeOutfits=[walkerMesh];
const pedestrians=[];
for(let row=-9;row<=9;row++)for(let col=-4;col<=4;col++){
 const X=64*col,Z=row*64;
 if(col===1&&abs(row)<2)continue;
 for(const side of [-1,1]){
  const start=X-24+48*rand(),lane=Z+side*9.1;
  if(!blocked(start,lane))pedestrians.push({x:start,z:lane,home:X,lane,dir:side,
   speed:1+rand()*.7,phase:rand()*6,style:Math.floor(rand()*6),lift:0,tilt:0,wait:0})
 }
}
// Pedestrians on the main avenue follow the same centreline as the road.
for(const side of [-1,1])for(let j=0;j<8;j++){
 const lane=18+j*29+(side>0?6:0),X=bend(0,lane)+side*9.4;
 pedestrians.push({x:X,z:lane,home:X,lane,dir:side,avenue:side,
  speed:1.2+rand()*.4,phase:j,style:j%6,lift:0,tilt:0,wait:0})
}
// The terminal has two pedestrian flows along the waterfront.
for(let j=0;j<20;j++){
 const lane=646.2+(j%2)*2.2,home=j<10?-22:22;
 pedestrians.push({x:home+(j%10-4.5)*4.3,z:lane,home,lane,dir:j%2?1:-1,
  speed:.92+rand()*.65,phase:rand()*6,style:(j*5)%6,lift:0,tilt:0,wait:0})
}
function burst(X,Y,Z,count){
 for(let j=0;j<count;j++){
  const t=rand()*2*PI,r=1+rand()*6;
  particles.push({x:X,y:Y,z:Z,dx:r*sin(t),dz:r*cos(t),dy:rand()*7-1,age:0,life:.24+rand()*.48})
 }
}
function launch(p,dx,dz){
 p.lift=.01;p.up=7+min(5,hypot(dx,dz)*.25);p.dx=dx;p.dz=dz
}
// Anticipate conflicts along the sidewalk tangent and use a lateral passing lane.
function advancePedestrian(p,dt){
 const avenue=!!p.avenue;
 const tangent=avenue?Math.atan2(bend(0,p.z+1)-bend(0,p.z),1):PI/2;
 const sx=sin(tangent)*p.dir,sz=cos(tangent)*p.dir;
 let yieldToTraffic=false,offset=0,pace=1;
 function avoid(X,Z,r,vehicle=false){
  const dx=X-p.x,dz=Z-p.z;
  if(abs(dx)>6||abs(dz)>6)return;
  const along=dx*sx+dz*sz,side=dx*sz-dz*sx;
  if(along<-.3||along>r+2.1||abs(side)>r+.14)return;
  if(vehicle){yieldToTraffic=true;return}
  offset=side>.18?-.83:.83;
  if(along<r+.21&&abs(side)<r*.83)pace=0;
  else pace=min(pace,.8)
 }
 if(mobility==='walk')avoid(x,z,.82);
 if(!under&&!elevated&&mobility==='car')avoid(x+vx*.38,z+vz*.38,2.1,true);
 if(parked)avoid(parked.x,parked.z,1.94,true);
 for(const t of traffic)avoid(t.x+sin(t.angle)*t.speed*.45,t.z+cos(t.angle)*t.speed*.45,2.06,true);
 for(const o of pedestrians)if(o!==p&&!o.lift&&!o.wait&&abs(p.x-o.x)<3&&abs(p.z-o.z)<3)avoid(o.x,o.z,.64);
 p.pause=max(0,(p.pause||0)-dt);
 if(yieldToTraffic)p.hold=.32;
 p.hold=max(0,(p.hold||0)-dt);
 if(p.hold||p.pause)pace=0;
 p.motion=(p.motion??1)+(pace-(p.motion??1))*(1-Math.exp(-dt*(pace?4:10)));
 const distance=p.speed*p.motion*dt;
 const edge=avenue?(p.z-p.lane)*p.dir>10.7:(p.x-p.home)*p.dir>24.6;
 const sidestep=(p.offset||0)+clamp(offset-(p.offset||0),-dt*1.12,dt*1.12);
 let X=p.x+sx*distance,Z=p.z+sz*distance;
 if(avenue)X=bend(0,Z)+p.avenue*9.4+sidestep*p.dir;
 else Z=p.lane-sidestep*p.dir;
 if(!p.pause&&(edge||blocked(X+sx*.32,Z+sz*.32))){
  p.dir*=-1;p.pause=.46;p.offset=-(p.offset||0);p.motion=0;return
 }
 if(blocked(X,Z)||p.pause||abs(X-tram.pos)<8&&abs(Z-tramZ)<1.65)return;
 if(mobility==='walk'&&hypot(X-x,Z-z)<.54&&hypot(X-x,Z-z)<hypot(p.x-x,p.z-z))return;
 const actual=hypot(X-p.x,Z-p.z);
 p.offset=sidestep;p.phase+=actual*PI/.69;
 p.x=X;p.z=Z
}

// Stagger the waves and use parallel diagonal lanes to avoid a single file.
for(let i=0;i<28;i++){
 pedestrians.push({x:64,z:448,home:64,lane:448,cross:i,style:i%6,phase:i,dir:1,wait:0,lift:0,tilt:0})
}
function crossStreet(p,dt){
 const i=p.cross,cycle=Math.floor(railwayClock/32),side=i%2?1:-1;
 const dir=((i>>1)+cycle)%2?1:-1,offset=(Math.floor(i/4)-3)*.33;
 const progress=clamp((railwayClock%32-1.4-(i%4)*.42)/(11+i%3*.6),0,1);
 const t=dir*(progress*2-1)*10.6;
 p.x=64+t+offset;p.z=448+side*(t-offset);
 p.motion=progress>0&&progress<1?1:0;p.phase+=dt*PI/.69*30/(11+i%3*.6)*p.motion;
 p.heading=Math.atan2(dir,side*dir)
}
function streetFrame(dt){
 for(const p of pedestrians){
  if(abs(p.home-x)>145||abs(p.lane-z)>120)continue;
  if(p.wait>0){
   p.wait-=dt;
   if(p.wait<=0){p.x=p.home-(p.avenue?0:20);p.z=p.lane;p.tilt=0}
   continue
  }
  if(p.lift){
   p.up-=17*dt;p.lift+=p.up*dt;p.tilt+=dt*6;
   p.x+=p.dx*dt;p.z+=p.dz*dt;
   if(p.lift<=0||p.up<0&&p.lift<1.3){
    burst(p.x,max(.6,p.lift),p.z,48);p.lift=0;p.wait=9;continue
   }
  }else{
   const dx=p.x-x,dz=p.z-z;
   if(!police.pursue(p,dt)){if(p.cross!=null)crossStreet(p,dt);else advancePedestrian(p,dt)}
   if(mobility==='car'&&!under&&!elevated&&air.lift<1&&hypot(vx,vz)>3&&
    abs(dx*cos(a)-dz*sin(a))<(bodyRadius(selected)+.28)&&abs(dx*sin(a)+dz*cos(a))<(bodyHalf(selected)+bodyRadius(selected)+.28)){
    police.record(p);launch(p,vx*.49,vz*.49)
   }
  }
  if(hypot(p.x-x,p.z-z)>[55,32,98][mode])continue;
  const curb=abs(p.z-64*Math.round(p.z/64))>8&&abs(p.x-64*Math.round(p.x/64))>8;
  const base=p.avenue?.032:curb?.145:0;
  if(!p.lift)draw(footShadow,p.x,p.z,0,true,{lift:base});
  const gait=p.motion??1;
  g.uniform2f(strideLoc,sin(p.phase)*gait,cos(p.phase)*gait);
  const detailed=hypot(p.x-x,p.z-z)<(mode===2?29:mode===1?12:18);
  if(detailed&&!closeOutfits[p.style])closeOutfits[p.style]=human(p.style,true);
  const facing=police.chasing(p)||p.cross!=null?p.heading:p.avenue?Math.atan2(bend(0,p.z+1)-bend(0,p.z),1)+(p.dir<0?PI:0):p.dir*PI/2;
  p.heading??=facing;
  p.heading+=Math.atan2(sin(facing-p.heading),cos(facing-p.heading))*min(1,dt*7);
  const relative=Math.atan2(x-p.x,z-p.z)-p.heading;
  const look=mobility==='walk'&&hypot(x-p.x,z-p.z)<3&&cos(relative)>.1?.43*sin(relative):0;
  expression(p.home*.13+p.lane,look,police.chasing(p)?gait:0);
  draw(detailed?closeOutfits[p.style]:outfits[p.style],p.x,p.z,p.heading,true,{lift:p.lift+base,tilt:p.tilt});neutralPose()
 }
 g.uniform2f(strideLoc,0,0)
}
function drawLandmarks(px,pz){
 map.save();map.lineWidth=5;map.strokeStyle='#0d202a';
 map.beginPath();map.moveTo(px(64),pz(-56));map.lineTo(px(64),pz(56));map.stroke();
 map.setLineDash([3,2]);map.strokeStyle='#ff9952';map.lineWidth=2;map.stroke();
 map.setLineDash([]);map.fillStyle='#ffbd75';
 for(const Z of [-56,56])map.fillRect(px(64)-2,pz(Z)-2,4,4);
 map.font='bold 10px sans-serif';map.strokeStyle='#142737';map.lineWidth=3;
 function label(t,X,Z,k){map.strokeText(t,X,Z);map.fillStyle=k;map.fillText(t,X,Z)}
 label('宵凪',px(64)+5,pz(448)+4,'#ff92b6');
 label('地下道',px(64)+4,pz(0)+3,'#ffbd75');
 map.restore()
}

// Follow recorded positions so pursuit respects turns, tunnels and ramps.
const police=(()=>{
 const people=new Set(),trail=[];
 const badge=document.createElement('div'),lock=document.createElement('dialog');
 badge.style.cssText='position:fixed;top:16%;left:50%;transform:translateX(-50%);z-index:12;color:white;font:bold 14px system-ui;padding:7px 14px;border-radius:16px;white-space:nowrap;pointer-events:none';
 lock.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;background:linear-gradient(transparent 60%,#08152cec);color:white;text-align:center';
 lock.innerHTML='<div style="position:absolute;bottom:13%;width:100%;font:bold 22px system-ui"></div>';
 lock.oncancel=e=>e.preventDefault();
 badge.hidden=true;document.body.append(badge,lock);
 let unit=null,remaining=0,savedDriver=false,wanted=false,away=0;
 const runners=new Map();
 function dismiss(p){
  const home=runners.get(p);
  if(!home)return;
  if(!p.lift&&!p.wait)Object.assign(p,home.pose);
  runners.delete(p)
 }
 function clearRunners(){
  for(const p of runners.keys())dismiss(p)
 }
 function pursue(p,dt){
  if(!wanted||under||elevated||air.lift>1)return false;
  const dx=x-p.x,dz=z-p.z,d=hypot(dx,dz);
  if(!runners.has(p)){
   if(d>35||runners.size>=6)return false;
   for(let j=1;j<d;j+=1.5)if(blocked(p.x+dx*j/d,p.z+dz*j/d))return false;
   runners.set(p,{pose:{x:p.x,z:p.z,heading:p.heading,motion:p.motion},report:0})
  }
  const r=runners.get(p),angle=Math.atan2(dx,dz);
  const step=min(max(0,d-2.8),dt*(3.65+p.style*.09));
  p.motion=0;p.heading=angle;
  for(const turn of [0,.68,-.68,1.32,-1.32]){
   const X=p.x+sin(angle+turn)*step,Z=p.z+cos(angle+turn)*step;
   if(blocked(X,Z))continue;
   p.x=X;p.z=Z;p.phase+=step*PI/jogStride;p.motion=step>0?1:0;p.heading+=turn;break
  }
  r.report=d<4?r.report+dt:0;
  if(!unit&&r.report>=1){dispatch();message('住民が通報！ パトカーが再出動')}
  return true
 }
 function statusText(){
  if(unit)return (wanted?'指名手配　':'')+'警察追跡中 '+Math.ceil(hypot(unit.x-x,unit.z-z))+' m　'+(away?'逃走まで '+Math.ceil(3-away)+' 秒':'65 m 離れて3秒');
  return wanted?'指名手配　住民 '+runners.size+' 人が追跡中':'歩行者との衝突　'+people.size+' / 10'
 }
 function status(){
  badge.hidden=!people.size||garage||!!remaining;
  if(badge.hidden)return;
  badge.style.background=unit||wanted?'#ae2032':'#182637dc';
  badge.textContent=statusText()
 }
 function record(p){
  runners.delete(p);
  if(unit||remaining)return;
  if(wanted){dispatch();return}
  if(people.has(p))return;
  people.add(p);
  if(people.size===10)dispatch();
  status()
 }
 function dispatch(){
   away=0;
   party.cancelRace();
   unit=trail.shift()||{x,z,a};
   if(hypot(unit.x-x,unit.z-z)<12){
    const angle=abs(x-64*Math.round(x/64))<abs(z-64*Math.round(z/64))?0:PI/2;
    const dir=cos(a-angle)<0?-1:1;
    trail.length=0;
    unit={x:x-32*dir*sin(angle),z:z-32*dir*cos(angle),a:angle+(dir<0?PI:0)}
   }
   unit.speed=12
  status()
 }
 function place(X){
  x=X;z=-321;a=cam=PI;orbit=pitchOffset=0;boom=8;zoom=1;under=elevated=false;
  v=vx=vz=wheel=yaw=impact=air.lift=air.tilt=air.up=0;
  previousTires=null;boosting=false;clearInputs()
 }
 function arrest(){
  wanted=false;away=0;clearRunners();unit=null;remaining=19;trail.length=0;savedDriver=driver;driver=false;
  document.body.classList.remove('driver');
  for(const d of document.querySelectorAll('dialog[open]'))d.close();
  place(160);status();lock.showModal()
 }
 function step(dt){
  if(remaining){
   const before=remaining;
   remaining=max(0,remaining-dt);
   if(before>15&&remaining<=15)place(224);
   lock.firstChild.textContent=remaining>15?'逮捕　｜　潮風警察署で手続き中':'潮風刑務所　｜　釈放まで '+Math.ceil(remaining)+' 秒';
   if(!remaining){
    people.clear();lock.close();place(224);a=cam=PI/2;driver=savedDriver;
    document.body.classList.toggle('driver',driver);message('釈放されました');status()
   }
   return true
  }
  if(mobility!=='car')return false;
  const prev=trail.at(-1);
  const dist=prev?hypot(x-prev.x,z-prev.z):Infinity;
  if(!unit&&dist>8)trail.length=0;
  if(dist>=.8)trail.push({x,z,a,deck:elevated,under});
  if(!unit){
   if(trail.length>52)trail.shift();
   return false
  }
  away=hypot(unit.x-x,unit.z-z)>=65?away+dt:0;
  if(away>=3){
   unit=null;wanted=true;away=0;trail.splice(0,max(0,trail.length-52));
   message('警察を振り切った！ 住民の通報に注意');status();return false
  }
  unit.speed=min(32,unit.speed+dt*5);
  let budget=unit.speed*dt;
  while(budget>0){
   const target=trail[0]||{x,z},dx=target.x-unit.x,dz=target.z-unit.z,d=hypot(dx,dz);
   if(d>.01)unit.a=Math.atan2(dx,dz);
   if(d>budget){unit.x+=budget*dx/d;unit.z+=budget*dz/d;break}
   unit.x=target.x;unit.z=target.z;budget-=d;
   if(!trail.length)break;
   unit.deck=target.deck;unit.under=target.under;trail.shift()
  }
  if(hypot(unit.x-x,unit.z-z)<3.6&&!!unit.deck===!!elevated&&!!unit.under===!!under&&air.lift<1){
   arrest();return true
  }
  return false
 }
 function render(){
  for(const p of runners.keys()){
   if(under||elevated||p.lift||p.wait||hypot(p.x-x,p.z-z)>48)dismiss(p)
  }
  if(unit)draw(patrolTraffic,unit.x,unit.z,unit.a,true,{remote:!unit.under,deck:unit.deck});
  if(hypot(x-160,z+352)<160)draw(patrolTraffic,151.5,-338,0,true);
  status()
 }
 function marker(px,pz){
  map.save();map.fillStyle='#ffc047';
  for(const p of runners.keys())map.fillRect(px(p.x)-2.5,pz(p.z)-2.5,5,5);
  map.restore();
  if(!unit)return;
  map.save();map.beginPath();map.arc(px(unit.x),pz(unit.z),5,0,2*PI);
  map.fillStyle=sin(railwayClock*12)>0?'#ff284a':'#236bff';
  map.strokeStyle='white';map.lineWidth=1.6;map.fill();map.stroke();map.restore()
 }
 return {record,step,render,marker,status,pursue,chasing:p=>runners.has(p),busy:()=>wanted||!!unit||!!remaining,held:()=>!!remaining}
})();
