'use strict';
// The deck and island share the mainland road height. The perimeter walls
// leave only the west bridge entrance open.
function harborArea(X,Z){
 return X>=446&&X<=642&&Z>=350&&Z<=546||X>=330&&X<=448&&abs(Z-448)<9
}
function harborLand(X,Z){
 return X>=448&&X<=640&&Z>=352&&Z<=544||X>=330&&X<=448&&abs(Z-448)<8
}
(()=>{
 const old=surface;
 surface=-1;
 function batch(x,z){blocks.push({x,z,m:mesh()})}
 function solid(X,Z,w,d,h,k){
  box(X,0,Z,w,h,d,k);walls.push([X,Z,w/2,d/2])
 }
 box(544,-5,448,192,5,192,0x515e66);
 box(390,-1,448,116,1,18,0x515e66);
 for(const side of [-1,1]){
  solid(389,448+side*8.4,118,.55,1,0x3b7185);
  box(389,1,448+side*8.4,118,.13,.56,0xffe8be);
  solid(544,448+side*95.8,192,.45,1,0xb8c9c7);
  solid(448,448+side*52,.5,88,1,0xb8c9c7);
  for(let X=362;X<448;X+=16){
   box(X,-5,448+side*6,2,4,2,0xaabcbb);
   walls.push([X,448+side*7.8,.1,.1]);box(X,0,448+side*7.8,.2,5,.2,0x294b62);
   box(X,4.8,448+side*7.4,.5,.24,1.2,0xffedc1)
  }
 }
 solid(640,448,.5,192,1,0xb8c9c7);
 for(let X=334;X<448;X+=8)box(X,.036,448,4,0,.16,0xffc66a);
 for(let X of [464,544,624])for(let Z of [368,448,528]){
  for(let i=12;i<72;i+=8){
   if(X<624)box(X+i,.035,Z,4,0,.16,0xffda86);
   if(Z<528)box(X,.035,Z+i,.16,0,4,0xffda86)
  }
 }
 blocks.push({x:484,z:448,m:mesh(),always:true});
 // Lantern arcade, glazed ridge, paired shops and striped awnings.
 for(const side of [-1,1]){
  const at=d=>448+side*d;
  for(let i=0;i<6;i++){
   const X=479+i*10,k=[0x136a75,0xb34835,0x397450,0x355785,0xbd762a,0x803b59][i];
   solid(X,at(15),9.95,12,7,0xe4d9bf);
   box(X,.18,at(8.94),8.9,3.3,.12,0x26485a);
   for(let j=-4;j<=4;j+=2)box(X+j,.18,at(8.82),.09,3.4,.13,0xe9cc92);
   box(X,3.52,at(8),9.9,.35,2.4,k);
   for(let j=-4;j<=4;j+=2)box(X+j,3.88,at(8),.82,.05,2.42,0xfff4dc);
   stationSign(X,4.05,at(8.82),9,1,16+(i+(side>0?5:0))%10,-side);
   box(X,5.4,at(6.8),.64,.88,.64,0xffb342);
   box(X,6.25,at(6.8),.06,1.3,.06,0x223c4c);
   box(X,0,at(7.8),9.98,.14,2.4,0xb8aba0)
  }
  const roof=(u,v,h,k)=>quad([u,h,448],[v,h,448],[v,h-2,at(9)],[u,h-2,at(9)],k);
  roof(474,534,9.6,0x8fbec9);
  for(let u=474;u<=534;u+=5){
   roof(u-.09,u+.09,9.65,0x214857);
   walls.push([u,at(8.55),.11,.11]);box(u,0,at(8.55),.22,7.65,.22,0x215568);
   box(u,7.25,at(7),.17,.17,3,0xffedc1)
  }
  box(504,6.9,at(8.25),60,.16,.2,0xffedc1)
 }
 for(const side of [-1,1]){
  const X=504+side*30;
  box(X,6.35,448,.24,1.46,15.8,0x13546a);
  // Rotate the sign from a north-facing wall onto the arcade entrance.
  const first=data.length;
  stationSign(0,6.45,0,10.6,1.3,79,side);
  for(let i=first;i<data.length;i+=8){
   data[i+2]=448-data[i];data[i]=X+side*.15
  }
 }
 batch(504,448);
 // Four garden blocks with pitched roofs and hedged front yards.
 for(const X of [504,584])for(const Z of [408,488]){
  box(X,0,Z,64,.12,64,0x799369);
  for(const s of [-1,1])for(let i=-1;i<=1;i++){
   if(X===504&&abs(Z+s*18-448)<30)continue;
   const u=X+i*20,v=Z+s*16,h=i===0?6.5:5.8;
   solid(u,v,14,14,h,[0xf1dcc4,0xcad6d1,0xe0c7bc][i+1]);
   for(const r of [-1,1]){
    quad([u-7.7,h+2,v],[u+7.7,h+2,v],[u+7.7,h-.1,v+r*7.7],[u-7.7,h-.1,v+r*7.7],i?0x45566c:0x994e37);
    const end=u+r*7;
    quad([end,h,v-7],[end,h+2,v],[end,h,v+7],[end,h,v],0xe5dccc);
    for(const y of [1,3.9])box(u+r*4,y,v+s*7.04,3.3,1.55,.12,(i+r+y>3)?0xffe8be:0x385365)
   }
   box(u,.12,v+s*7.08,1.9,2.6,.15,0x644334);
   box(u,.14,v+s*27/2,2.5,.04,12,0xd8cfb7);
   for(const r of [-1,1])solid(u+6*r,v+s*14,7,1.1,1.1,0x376449);
   tree(u+8,v+s*10)
  }
  batch(X,Z)
 }
 surface=old
})();

// The bridge meets the east end of the street at Z=-384.
function dirtPark(X,Z){
 return X>=382&&X<=530&&abs(Z+384)<=74||X>=330&&X<382&&abs(Z+384)<=8
}
function dirtHeight(X,Z){
 const u=X-456,v=Z+384;
 const fade=clamp((72-max(abs(u),abs(v)))/12,0,1);
 return fade*(3.4*Math.exp(-((u-18)**2/140+v*v/360))+
  1.15*(1+cos(u*.41))*Math.exp(-((v-46)**2)/116)+
  4.8*Math.exp(-((u+14)**2/490+(v+43)**2/230))+
  .42*(1+sin(.19*u)*cos(.21*v)))
}
(()=>{
 const old=surface;
 surface=-1;
 function rail(X,Z,w,d){
  box(X,0,Z,w,1,d,0x543d31);box(X,.69,Z,w+.02,.19,d+.02,0xffbf45);
  walls.push([X,Z,w/2,d/2])
 }
 box(357,-1,-384,50,1,16,0x67696a);
 box(456,-5.1,-384,144,5,144,0x846248);
 for(const s of [-1,1]){
  rail(358,-384+s*7.7,52,.6);rail(456,-384+s*71.7,144,.6);
  rail(384,-384+s*40,.6,64)
 }
 rail(528,-384,.6,144);
 for(let j=0;j<12;j++)box(384,4,-389.5+j,1,.9,1,j%2?0xffffff:0x22232a);
 for(const s of [-1,1]){walls.push([384,-384+s*6,.225,.225]);box(384,0,-384+s*6,.45,4.9,.45,0xff9221)}
 blocks.push({always:true,m:mesh()});
 for(let X=384;X<528;X+=36)for(let Z=-456;Z< -312;Z+=36){
  for(let u=X;u<X+36;u+=2)for(let v=Z;v<Z+36;v+=2){
   const p=(a,b)=>[a,dirtHeight(a,b),b],r=hypot(u+1-456,v+385);
   const lane=abs(r-47)<8||abs(v+385)<7;
   quad(p(u,v),p(u+2,v),p(u+2,v+2),p(u,v+2),lane?0xc59059:0x947149,
    .88+.065*sin(u*49+v*17)+.16*(dirtHeight(u,v)-dirtHeight(u+2,v+2)))
  }
  blocks.push({x:X+18,z:Z+18,m:mesh()})
 }
 for(let j=0;j<48;j++)for(const r of [38,56]){
  const X=456+r*cos(j*PI/24),Z=-384+r*sin(j*PI/24);
  if(abs(Z+384)<8)continue;
  const y=dirtHeight(X,Z);
  box(X,y-.21,Z,.38,1,.38,0xff6721);box(X,y+.52,Z,.4,.13,.4,0xfff7e4)
 }
 blocks.push({always:true,m:mesh()});surface=old
})();
