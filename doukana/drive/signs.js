'use strict';
// Glyphs are rasterised once at their natural aspect ratio. Each sign samples
// only the part of its row that corresponds to the physical panel.
const cityFont='"Hiragino Sans","Yu Gothic",system-ui,sans-serif';
const venueNames=['珈琲 港路','港町書店','潮風ホテル','宵凪の自宅'];
const shops=['ROASTERY  08','港町書店','FLEUR  /  花と緑','BAY  PHARMACY','鮨   潮 路','STUDIO   FORMA','横浜ベーカリー','NORTH   HOTEL','CITY   MART','海岸通り郵便局'];
const premises=[];
function stationSign(x,y,z,w,h,id,direction=1){
 const ratio=Math.min(12,w/h),width=h*ratio;
 const col=id%2,row=Math.floor(id/2);
 for(const i of [0,1,3,0,3,2]){
  const u=i&1,b=i>>1;
  vertex(x+(u-.5)*width*direction,y+h*b,z,white,1,8+(col+.5)/2+(u-.5)*ratio*52/2048,(row*50+2+(1-b)*46)/2048)
 }
}
function paintSigns(q){
 const words=stations.map((s,i)=>'K0'+(i+1)+'  '+s.name).concat(['地下鉄  METRO','地下鉄  LOCAL','出口  ↑  EXIT','乗車口  X'],loopNames,
  shops,venueNames.slice(0,3),['改札口   ↑   GATES','↑   1 番線   PLATFORM','出口   EXIT','きっぷ   TICKETS','案内所   INFORMATION','1   環状線   右回り','エスプレッソ   480','本日の珈琲   520','文芸  /  FICTION','旅と暮らし','RECEPTION','客室階  ↑','地下鉄   乗り場','新刊  /  NEW','1   地下鉄   METRO','ご注文   ORDER','チェックイン','出入口    X','POLICE','2   環状線   左回り','3   新幹線   あおば','1   環状線   右回り','出口   ↑   改札階','新幹線   南浜行','新幹線   潮風中央行','乗車口  /  BOARDING','中央改札   CENTRAL GATES','待合室   LOUNGE','1   地下鉄   環都線','SHIOKAZE   EXPRESS','車内   客室','きっぷ売り場','発車案内   DEPARTURES','1   2   3    ↓   のりば','駅弁   BENTO','旅行案内所','改札を出る   EXIT','新幹線  SHINKANSEN','頭上注意','乗車位置','降車優先','POLICE   警視庁','鉄道ライセンスセンター','潮風市電　T1','西公園','市役所','免許センター','銀杏通り','東市場','港東','灯 波 アーケード','潮風サーキット　↑','市街地　CITY　↑']);
 words[80]='潮風警察署　POLICE';words[81]='潮風刑務所';
 words[42]='2   地下鉄   港南線';words[46]='3   地下鉄   東西線';
 words[58]='地下鉄 港南線   →';words[59]='←   環状線・新幹線';
 words[60]='地下鉄   ↓   METRO';words[67]='↑   地上出口';
 const ratios=[4.5,4.5,4.5,4.5,4.5,5,5.8,5,8.3,...Array(7).fill(6.7),...Array(13).fill(9),6,7,4,5,7,7,6,6,5,5,6,5,7,5,7,6,6,6];
 words.forEach((text,i)=>{
  const x=i%2*1024,y=Math.floor(i/2)*50;
  const bg=i===47?'#101923':[49,52,53,66].includes(i)?'#183a85':i===48?'#98461c':i>=16&&i<29?['#493328','#17384c','#225747','#12535b','#243047','#584d43','#904729','#223b52','#255343','#952722','#54342a','#184046','#222e42'][i-16]:i===31?'#176049':'#102635';
  q.fillStyle=bg;q.fillRect(x,y,1024,50);
  q.fillStyle=i>=16&&i<=28?'#e3bd7b':'#44dfc1';q.fillRect(x,y+45,1024,4);
  let size=36;
  do{q.font='800 '+size+'px '+cityFont;size--}while(q.measureText(text).width>(ratios[i]||6.3)*49&&size>17);
  q.textAlign='center';q.textBaseline='middle';q.fillStyle='#fffdf6';q.fillText(text,x+512,y+24)
 })
}

function civicBlock(X,Z,prison){
 const accent=prison?0x734432:0x154683,stone=prison?0x979e99:0xe1e6e9;
 function solid(u,w,width,depth,h,k){
  box(X+u,.14,Z+w,width,h,depth,k);
  walls.push([X+u,Z+w,width/2,depth/2])
 }
 solid(0,-7,36,21,prison?12:16,stone);
 box(X,prison?12:16,Z-7,37,.56,22,accent);
 for(let row=0;row<(prison?3:4);row++)for(let j=-5;j<=5;j++){
  if(!row&&abs(j)<2)continue;
  const x=X+j*3,y=1.3+row*3.8;
  box(x,y,Z+3.55,2.2,1.76,.12,0x254154);
  for(let n=-2;n<=2;n++)if(prison||!n)box(x+n*.39,y,Z+3.66,.075,1.76,.1,stone)
 }
 box(X,.15,Z+3.68,5,3.1,.19,0x223448);
 box(X,3.32,Z+5,12,.36,4,accent);
 stationSign(X,3.76,Z+3.8,11,1.72,prison?81:80);
 for(const s of [-1,1]){
  solid(s*5,6,.5,.5,3.3,accent);
  if(prison){
   solid(s*21,0,1,43,4,stone);solid(s*13,21,16,1,4,stone);
   solid(s*20,20,4,4,8,stone);
   box(X+s*20,8,Z+20,5,2,5,0x283b48);box(X+s*20,10,Z+20,6,.48,6,accent);
   for(let n=0;n<16;n++)box(X+s*(5+n),4,Z+21,.08,.95,.08,dark);
   box(X+s*13,4.72,Z+21,16,.08,.08,dark)
  }else{
   box(X+s*12,16,Z-6,.12,6,.12,dark);
   for(let n=0;n<5;n++)box(X+s*(7+n*3),.16,Z+14,.12,.02,6,white);
   surface=28;box(X+s*4,2.45,Z+3.87,.42,.42,.42,0xff2422);surface=-1
  }
 }
 if(prison){
  solid(0,-21,42,1,4,stone);
  for(let j=-12;j<=12;j++)box(X+j*.4,.14,Z+21,.09,3.5,.11,dark);
  solid(0,21,10,.19, .24,dark);
  box(X,3.5,Z+21,10,.2,.24,dark)
 }
}

// Street-facing buildings. The gaps between pumps are driveable.
function serviceBlock(X,Z,home){
 const solid=(u,w,b,d,h,k)=>{
  box(X+u,.14,Z+w,b,h,d,k);walls.push([X+u,Z+w,b/2,d/2])
 };
 if(home){
  premises[3]={id:3,name:'宵凪の自宅',x:X,z:Z+7};
  solid(0,-6,32,21,6.8,0xe8d6bc);
  box(X,6.94,Z-6,34,.4,22,0x243746);
  box(X-5,3.35,Z+5.65,21,.23,3.4,0x64523e);
  for(let j=-14;j<16;j+=5){
   box(X+j,4.22,Z+4.54,3.7,1.95,.12,0x254652);
   box(X+j,4.18,Z+4.64,.08,2,.12,0xecdec9)
  }
  for(const s of [-1,1]){
   box(X+s*1.45,.14,Z+4.68,.22,3.25,.37,0x624b36);
   surface=28;box(X+s*1.72,2.16,Z+4.7,.16,.46,.18,0xffde92);surface=-1
  }
  box(X,.14,Z+4.6,2.6,2.98,.16,0x774931);
  for(let i=-5;i<=5;i++)box(X+i*.22,.16,Z+4.71,.055,2.91,.06,0xa1714b);
  box(X+.74,.97,Z+4.8,.08,.68,.08,0xe2c487);
  for(let j=0;j<13;j++)box(X+9,.17+.23*j,Z+4.64,9,.211,.21,0x374951);
  for(let j=0;j<9;j++)box(X,.16,Z+5.8+j*2,3,.035,1.7,0xddd6ca);
  for(const j of [-13,-9,-5])box(X+j,.92,Z+4.61,3.5,1.97,.13,0x32495b);
  for(const s of [-1,1])solid(20*s,2,2,35,1.14,0x3e674b);
  for(const j of [-13,-8,-3])solid(j,17,4.8,2,1,0x50734c);
  return
 }
 const red=0xe14628,navy=0x192f42;
 solid(0,-13,32,11,5,0xe7e4d4);
 for(let i=-3;i<=3;i++)box(X+4*i,.58,Z-7.41,3.82,3.12,.15,0x2b5262);
 box(X,3.81,Z-7.22,32,.57,.66,red);
 box(X,5.54,Z+8,39,.54,21,navy);
 box(X,6.08,Z+8,39,.58,21,red);
 surface=28;box(X,5.86,Z+18.54,39,.16,.09,0xffefc1);surface=-1;
 for(const j of [-12,0,12]){
  solid(j,8,1.65,9,.25,0xb9c1bf);solid(j,8,.46,.46,5.54,navy);
  for(const s of [-1,1]){
   const z=Z+8+s*2.8;
   solid(j,z-Z,1.18,1,1.92,0xf4f1e4);
   box(X+j,1.59,z,1.23,.4,1.06,red);
   for(const side of [-1,1]){
    box(X+j+side*.61,1.05,z,.08,.43,.69,navy);
    surface=28;box(X+j+side*.66,1.27,z,.035,.094,.38,0x81efd5);surface=-1;
    box(X+j+side*.77,.55,z+.36,.075,1,.07,navy)
   }
  }
  for(const side of [-1,1])box(X+j+side*2,.158,Z+8,.12,.02,16,white)
 }
 solid(19,19,.48,.48,6,navy);box(X+19,3.8,Z+19,5,2.8,.54,red);
 for(let j=0;j<3;j++)box(X+19,4.38+j*.68,Z+19.29,3.4-j*.57,.25,.07,white)
}
