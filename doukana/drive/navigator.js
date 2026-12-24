'use strict';
const cityGuide=(()=>{
 const panel=$('atlas'),sheet=$('chart'),q=sheet.getContext('2d');
 const places=[{name:"潮風警察署",x:160,z:-320},{name:"潮風刑務所",x:224,z:-320},{name:"潮風オフロードパーク",x:395,z:-384},
  {name:'灯波アーケード',x:504,z:448},{name:'凪の丘住宅街',x:584,z:528},
  {name:'灯波大橋',x:390,z:448},
  {x:64,z:448,name:'宵凪スクランブル'},...cityIC.map(l=>({name:l.name,x:l.X,z:l.Z})),
  {name:'ベイサーキット',x:950,z:-64},
  ...premises,...stations.slice(0,4).map(p=>({...p,name:p.name+'駅'})),
  ...loopNames.map((name,i)=>({...loopEntrance(i),name:name.split(' ')[0]})),
  ...stops.map((x,i)=>({x,z:tramZ,name:stopNames[i]+'電停'})),
  ...entries.map(([x,z],i)=>({x,z,name:['蒼灯IC','翠折峠','星汀IC','凪架IC','風枝口','サーキット連絡橋'][i]}))
 ];
 const dist=(p,r)=>hypot(p.x-r.x,p.z-r.z);
 // Sample the street centre lines. Keep the underpass separate at the crossing.
 const nodes=[],links=[],index=new Map();
 function node(x,z,id=x+','+z){
  if(!index.has(id)){const p={x,z,adj:[]};nodes.push(p);index.set(id,p)}
  return index.get(id)
 }
 function join(p,r){
  if(p===r)return;
  p.adj.push(r);r.adj.push(p);links.push([p,r])
 }
 function segment(p,r){
  const n=Math.ceil(dist(p,r)/12);
  let last=p;
  for(let i=1;i<=n;i++){
   const next=i===n?r:node(p.x+(r.x-p.x)*i/n,p.z+(r.z-p.z)*i/n);
   join(last,next);last=next
  }
 }
 function street(u,v){return node(boulevards.includes(u)?bend(u,v):u,v)}
 for(let u=-320;u<=320;u+=64){
  for(let v=-640;v<=640;v+=64){
   if(u<320)segment(street(u,v),street(u+64,v));
   if(v===640)continue;
   let prev=u===64&&v===0?node(64,0,'tunnel'):street(u,v);
   for(let j=8;j<=64;j+=8){
    const next=u===64&&v+j===0?node(64,0,'tunnel'):street(u,v+j);
    join(prev,next);prev=next
   }
  }
 }
 segment(node(320,-384),node(395,-384));
 segment(node(320,448),node(464,448));
 for(const u of [464,544,624])for(const v of [368,448,528]){
  if(u<624)segment(node(u,v),node(u+80,v));
  if(v<528)segment(node(u,v),node(u,v+80))
 }
 function closest(p,list=nodes){
  let best,d=Infinity;
  for(const n of list){
   const delta=(p.x-n.x)**2+(p.z-n.z)**2;
   if(delta<d){best=n;d=delta}
  }
  return best
 }
 const streetNodes=nodes.slice(),tracks=new Map();
 for(const road of routes){
  const path=road.points.filter((p,i)=>i%3===0||i===road.points.length-1).map(p=>road===express||road.city?node(p.x,p.z,"deck"+p.x+","+p.z):node(p.x,p.z));
  tracks.set(road,path);if(road===express||road.city)for(const p of path)p.high=true;
  if(road.city)join(path[0],street(road.X,road.Z));
  for(let i=1;i<path.length;i++)join(path[i-1],path[i]);
  for(const p of [path[0],path.at(-1)])if(abs(p.x)===332)join(p,node(Math.sign(p.x)*320,p.z))
 }
 for(const [road,to] of [...interchanges.map(link=>[link,express]),[circuitLink,circuit]]){
  const end=tracks.get(road).at(-1);join(end,closest(end,tracks.get(to)))
 }
 // One destination tree supports live rerouting as the driver moves.
 let pin=null,target=null,path=[],cx=0,cz=0,span=900,projection,drag,labels=[],lastRoster='';
 function destination(p){
  pin=p?{...p}:null;path=[];target=p&&closest(p,abs(p.x)<=330?streetNodes:nodes);
  for(const n of nodes){n.cost=Infinity;n.next=null}
  if(target){
   target.cost=0;const queue=[target];
   while(queue.length){
    let k=0;
    for(let i=1;i<queue.length;i++)if(queue[i].cost<queue[k].cost)k=i;
    const n=queue.splice(k,1)[0];
    for(const r of n.adj){
     const d=n.cost+dist(n,r)*(n.high&&r.high ? .52 : 1);
     if(d>=r.cost)continue;
     r.cost=d;r.next=n;if(!queue.includes(r))queue.push(r)
    }
   }
  }
  $('erasePin').hidden=!pin;
  refresh();paint()
 }
 function position(){
  if(cabRun)return cabRun.line?railPoint(cabRun.pos):{x:cabRun.pos,z:tramZ};
  if(room)return room.type==='shop'?premises[room.id]:room.type==='metro'?stations[room.id]:loopEntrance(room.id,room.side);
  return {x,z}
 }
 function refresh(){
  const ribbon=$('directions');
  ribbon.hidden=!pin||!!room||!!cabRun;
  if(!pin){$('pinName').textContent='地図をタップしてピンを設置';return}
  const me=position(),start=under&&abs(z)<5?index.get('tunnel'):elevated?closest(me,tracks.get(nearest(x,z)?.road)||tracks.get(express)):abs(me.x)<=330?closest(me,streetNodes):closest(me);
  path=[me];for(let n=start;n;n=n.next)path.push(n);
  const distance=Math.round(start.cost+dist(me,start));
  let cue='目的地付近';
  if(distance>14&&path.length>2){
   let next=2;
   while(next<path.length-1&&dist(me,path[next])<16)next++;
   const p=path[next],angle=Math.atan2(p.x-me.x,p.z-me.z)-a;
   const delta=Math.atan2(sin(angle),cos(angle));
   cue=abs(delta)>2.4?'↶ 折り返し':abs(delta)<.48?'↑ 直進':delta>0?'↗ 右へ':'↖ 左へ'
  }
  const text=pin.name+'　'+distance+' m';
  $('pinName').textContent=text+' ・ 最寄りの道路まで';
  ribbon.textContent=cue+'　'+text
 }
 function line(ctx,points,X,Z,color,width){
  ctx.beginPath();for(const p of points)ctx.lineTo(X(p.x),Z(p.z));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
 }
 function harbor(ctx,X,Z){
  ctx.fillStyle="#ae7849";ctx.fillRect(X(384),Z(-312),X(528)-X(384),Z(-456)-Z(-312));
  line(ctx,[{x:320,z:-384},{x:456,z:-384}],X,Z,"#efca83",3);
  ctx.fillStyle='#30594e';ctx.fillRect(X(448),Z(544),X(640)-X(448),Z(352)-Z(544));
  for(const v of [368,448,528]){
   line(ctx,[{x:v===448?320:464,z:v},{x:624,z:v}],X,Z,'#c9d7cd',3);
   line(ctx,[{x:v+96,z:368},{x:v+96,z:528}],X,Z,'#c9d7cd',3)
  }
 }
 function mark(ctx,u,v,r,color){
  ctx.beginPath();ctx.arc(u,v,r,0,PI*2);ctx.fillStyle=color;ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle='#092032';ctx.stroke()
 }
 function routeLine(ctx,X,Z,small){
  if(!pin)return;
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  line(ctx,path,X,Z,'#082f47',small?8:9);line(ctx,path,X,Z,'#45f8c1',small?4:5);
  ctx.setLineDash([3,4]);line(ctx,[target,pin],X,Z,'#ff9773',2);
  mark(ctx,X(pin.x),Z(pin.z),7,'#ff805f');ctx.restore()
 }
 function mini(X,Z){
  routeLine(map,X,Z,true);
  map.save();map.font='bold 11px '+cityFont;map.lineWidth=3;map.strokeStyle='#102537';map.fillStyle='#f2ffdb';
  for(const [i,p] of places.filter(p=>['灯波アーケード','凪の丘住宅街','灯波大橋'].includes(p.name)).entries()){
   const u=X(p.x),v=Z(p.z)+(i===2?20:-14);
   if(u<0||u>200||v<6||v>198)continue;
   map.textAlign='center';
   const name=['商店街','住宅街','灯波大橋'][i];
   map.strokeText(name,u,v);map.fillText(name,u,v)
  }
  map.restore()
 }
 function paint(){
  if(!panel.open)return;
  const w=sheet.clientWidth,h=sheet.clientHeight;
  if(!w||!h)return;
  const ratio=min(2,devicePixelRatio||1);
  if(sheet.width!==Math.round(w*ratio)||sheet.height!==Math.round(h*ratio)){sheet.width=Math.round(w*ratio);sheet.height=Math.round(h*ratio)}
  q.setTransform(ratio,0,0,ratio,0,0);
  const k=min(w,h)/span,X=u=>w/2+(u-cx)*k,Z=v=>h/2-(v-cz)*k;
  projection={w,h,k};labels=[];
  q.fillStyle='#0a344c';q.fillRect(0,0,w,h);
  q.fillStyle='#20394a';q.fillRect(X(-332),Z(652),664*k,1304*k);
  q.fillStyle='#234842';q.fillRect(X(-1590),Z(580),1160*k,1050*k);
  harbor(q,X,Z);
  q.beginPath();
  for(const [p,r] of links){q.moveTo(X(p.x),Z(p.z));q.lineTo(X(r.x),Z(r.z))}
  q.lineWidth=clamp(k*8,1.2,8);q.strokeStyle='#78939f';q.stroke();
  for(const road of routes)line(q,road.points,X,Z,road.mountain?'#97c888':'#e9ad69',2.6);
  const loop=Array.from({length:161},(_,i)=>railPoint(i*loopLength/160));
  line(q,loop,X,Z,'#feab65',1.6);
  outdoorServices((l,d,p)=>mark(q,X(p.x),Z(p.z),3,l.bullet?'#70c5ff':'white'));
  routeLine(q,X,Z,false);
  q.font='bold 12px '+cityFont;q.textAlign='left';q.textBaseline='middle';
  function label(p,color,priority=false){
   const u=X(p.x),v=Z(p.z),width=q.measureText(p.name).width+12;
   if(u<0||u>w||v<0||v>h)return;
   mark(q,u,v,priority?6:4,color);
   const left=clamp(u-width/2,2,w-width-2);
   for(const dy of [-19,19,-39,39]){
    const top=v+dy-9;
    if(top<0||top+18>h||labels.some(b=>left<b.left+b.width+2&&left+width+2>b.left&&abs(top-b.top)<20))continue;
    labels.push({left,top,width,p});
    q.fillStyle='#061c30ed';q.fillRect(left,top,width,18);q.fillStyle=color;q.fillText(p.name,left+6,top+9);break
   }
  }
  const me=position();
  label({...me,name:'現在地'},'#ffffff',true);
  for(const p of party.locations())if(p.scene==='street')label(p,'#65ffcf',true);
  if(pin)label(pin,'#ff9574',true);
  for(const p of places)label(p,p.name.includes('駅')||p.name.includes('電停')?'#86d9ff':'#ffe5a2');
  q.save();q.translate(X(me.x),Z(me.z));q.rotate(a);q.fillStyle='#fff';q.beginPath();q.moveTo(0,-11);q.lineTo(7,8);q.lineTo(0,5);q.lineTo(-7,8);q.fill();q.restore()
 }
 function whereabouts(p){
  if(p.scene==='street'){
   const place=closest(p,places);
   return place.name+'付近'
  }
  if(p.scene==='garage')return '車種選択中';
  const match=/^(shop|metro|loop)(\d+)/.exec(p.scene);
  if(!match||p.scene.includes('/'))return '乗車中・ホーム';
  const i=Number(match[2]);
  return match[1]==='shop'?venueNames[i]:match[1]==='metro'?stations[i]?.name+'駅':loopNames[i]?.split(' ')[0]
 }
 function list(){
  const peers=party.locations(),key=JSON.stringify(peers.map(p=>[p.slot,p.name,p.scene,whereabouts(p)]));
  if(key===lastRoster)return;
  lastRoster=key;$('placeList').replaceChildren();
  for(const p of [...peers,...places]){
   const b=document.createElement('button'),friend=p.slot!==undefined;
   b.textContent=(friend?'● ':'')+p.name+(friend?' ｜ '+whereabouts(p):'');
   b.disabled=friend&&p.scene!=='street';
   b.onclick=()=>{
    const r=friend?party.locations().find(r=>r.slot===p.slot&&r.scene==='street'):p;
    if(!r)return;
    cx=r.x;cz=r.z;span=330;destination(r)
   };
   $('placeList').append(b)
  }
 }
 function update(){
  if(pin?.slot!==undefined){
   const p=party.locations().find(r=>r.slot===pin.slot&&r.name===pin.name&&r.scene==='street');
   if(!p)destination(null);
   else if(dist(p,pin)>6)destination(p)
  }
  refresh();if(panel.open){list();paint()}
 }
 function open(){
  clearInputs();cx=position().x;cz=position().z;span=850;panel.showModal();update()
 }
 $('mapApp').onclick=open;
 $('atlasClose').onclick=()=>panel.close();
 panel.onclose=()=>{fingers.clear();drag=null;clearInputs();canvas.focus()};
 $('erasePin').onclick=()=>destination(null);
 $('centerMap').onclick=()=>{cx=position().x;cz=position().z;span=360;paint()};
 $('fitMap').onclick=()=>{cx=200;cz=0;span=3900;paint()};
 function zoom(f){span=clamp(span*f,100,4500);paint()}
 $('zoomIn').onclick=()=>zoom(.62);$('zoomOut').onclick=()=>zoom(1.6);
 sheet.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.25:.8)};
 const fingers=new Map();
 function gesture(){
  const [a,b]=fingers.values();
  if(!a)return null;
  if(!b)return {...a,cx,cz};
  return {u:(a.u+b.u)/2,v:(a.v+b.v)/2,d:Math.max(1,hypot(a.u-b.u,a.v-b.v)),cx,cz,span,k:projection.k,moved:true}
 }
 sheet.onpointerdown=e=>{
  if(e.button!==0||fingers.size>=2)return;
  sheet.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,{u:e.clientX,v:e.clientY});
  drag=gesture()
 };
 sheet.onpointermove=e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,{u:e.clientX,v:e.clientY});
  const now=gesture(),dx=now.u-drag.u,dy=now.v-drag.v;
  if(now.d){
   const rect=sheet.getBoundingClientRect();
   const x=drag.u-rect.left-rect.width/2,y=drag.v-rect.top-rect.height/2;
   span=clamp(drag.span*drag.d/now.d,100,4500);
   const k=drag.k*drag.span/span;
   cx=drag.cx+x/drag.k-(x+dx)/k;
   cz=drag.cz-y/drag.k+(y+dy)/k;
   paint();return
  }
  if(hypot(dx,dy)>(e.pointerType==='touch'?9:5))drag.moved=true;
  if(drag.moved){cx=drag.cx-dx/projection.k;cz=drag.cz+dy/projection.k;paint()}
 };
 sheet.onlostpointercapture=sheet.onpointercancel=sheet.onpointerup=e=>{
  if(!fingers.delete(e.pointerId))return;
  const moved=drag.moved;
  drag=gesture();
  if(drag)drag.moved=true;
  if(moved||e.type!=='pointerup')return;
  const rect=sheet.getBoundingClientRect(),u=e.clientX-rect.left,v=e.clientY-rect.top;
  const hit=labels.find(b=>u>=b.left&&u<=b.left+b.width&&v>=b.top&&v<=b.top+18);
  const {w,h,k}=projection;
  destination(hit?.p||{x:cx+(u-w/2)/k,z:cz-(v-h/2)/k,name:'ピン'})
 };
 return {open,update,mini,harbor,destination}
})();
