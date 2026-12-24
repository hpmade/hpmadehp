// Shared centimetre-scale clothing profiles. Tags 23–26 select the torso, legs, arms and head.
function human(style,close){
 const [coat,pants,skin,hair,inner]=[
 [0x335471,0x263140,0xe2ac87,0x231d1d,0xede7da],[0x994534,0x374550,0xc78b68,0x482e23,0xede0ce],
 [0xede5d3,0x383931,0x915d41,0x251c1c,0x324455],[0x303943,0x262a33,0xf1bc96,0x2f2220,0xe6f2fa],
 [0xb88b50,0x354356,0xcf926a,0x282220,0x363636],[0x526859,0x8d8375,0xecba92,0x553628,0xf2ebd8]
 ][style];
 const slim=style===1||style===4,body=slim?.85:.94,detail=close?20:10;
 let bone=23;
 function shell(color,rows,n=detail){
  const rings=rows.map(([y,x,z,w,d])=>Array.from({length:n+1},(_,j)=>{
   const t=j*2*PI/n;
   const fabric=close&&(color===coat||color===pants)&&w>.048;
   const fold=fabric?.0035*sin(y*94+t*3+style)*cos(2*t+y*13):0;
   return [x+(w+fold)*sin(t),y,z+(d+fold)*cos(t),.79+.14*sin(t)+.12*cos(t)+fold*17]
  }));
  for(let j=1;j<rings.length;j++){
   const top=rings[j],bottom=rings[j-1];
   const [Y,,,W]=rows[j],slope=(rows[j-1][3]-W)/(Y-rows[j-1][0]||.001);
   for(let i=0;i<n;i++)for(const [x,y,z,l] of [bottom[i],bottom[i+1],top[i],top[i],bottom[i+1],top[i+1]])
    vertex(x,y,z,color,l+.17*clampMat(slope),bone)
  }
 }
 function oval(k,x,y,z,w,h,d,n=detail){
  const rows=[];
  for(let i=0;i<=n/2;i++){
   const t=i*2*PI/n-PI/2;
   rows.push([y+h*sin(t),x,z,w*cos(t),d*cos(t)])
  }
  shell(k,rows,n)
 }
 function anatomy(source,mirror){
  const bytes=new DataView(Uint8Array.from(atob(source),c=>c.charCodeAt(0)).buffer);
  for(let i=2+bytes.getUint16(0,true)*8;i<bytes.byteLength;i+=2){
   const p=2+bytes.getUint16(i,true)*8;
   const X=bytes.getInt16(p,true)/10000,Y=bytes.getInt16(p+2,true)/10000,Z=bytes.getInt16(p+4,true)/10000;
   const tag=bytes.getUint8(p+7),chin=clampMat((1.612-Y)*14);
   const width=bone!==26?1:slim?.94-.065*max(0,chin):style===3?1.055:1;
   const brow=tag===2&&abs(Y-1.651)<.003&&abs(X)<.051;
   const lips=tag===1&&abs(Y-1.553)<.006;
   const beard=style===5&&bone===26&&Y<1.564+abs(X)*.64&&Y>1.512&&Z>.054&&abs(X)>.009;
   const color=brow?hair:lips?(slim?0xa25149:0x98594d):beard?0x684837:skin;
   const cheek=bone===26?Math.exp(-(((abs(X)-.044)/.027)**2+((Y-1.601)/.025)**2))*max(0,Z*10):0;
   const eyeShadow=bone===26&&Z>.07?.1*Math.exp(-(((Y-1.64)/.012)**2)):0;
   const shade=bytes.getUint8(p+6)/215;
   vertex(X*mirror*width,Y,Z+(bone===26?(style-2)*.0015*max(0,1-abs(X)*18):0),color,shade*(1-eyeShadow),bone);
   data[data.length-4]*=1-.14*cheek;data[data.length-3]*=1-.1*cheek
  }
 }
 // Rim and temples follow the head, with lighter highlights at the bridge.
 function spectacles(cx,cy,cz){
  const point=(i,r)=>[cx+r*.024*cos(i*PI/10),cy+r*.016*sin(i*PI/10),cz-.004*abs(cos(i*PI/10))];
  for(let i=0;i<20;i++)for(const pt of [point(i,1),point(i+1,1),point(i,.86),point(i,.86),point(i+1,1),point(i+1,.86)])
   vertex(...pt,0x302927,.87,26)
 }
 // The near mesh shares vertices across jacket and trouser seams.
 if(close){
  const view=new DataView(Uint8Array.from(atob(garmentData),c=>c.charCodeAt(0)).buffer);
  for(let i=2+view.getUint16(0,true)*7;i<view.byteLength;i+=6){
   const points=[0,2,4].map(off=>2+view.getUint16(i+off,true)*7);
   const top=points.reduce((total,k)=>total+view.getInt16(k+2,true),0)>27000;
   for(const k of points){
    const x=view.getInt16(k,true)/10000,y=view.getInt16(k+2,true)/10000,z=view.getInt16(k+4,true)/10000;
    const waist=clampMat((y-.72)/.24);
    vertex(x*(1+(body-.94)*waist),y,z,top?coat:pants,view.getUint8(k+6)/215,y<.9?24:23)
   }
  }
  shell(coat,[[.871,0,0,.195,.15],[.91,0,0,.205,.154],[.998,0,0,.183,.143]]);
  shell(coat,[[1.405,0,0,.204,.114],[1.455,0,0,.212,.109],[1.498,0,0,.152,.092],[1.522,0,0,.073,.076]])
 }
 const shoe=style===3?0x241f1c:0x30363c;
 for(const s of [-1,1]){
  bone=24;
  const X=s*.102;
  if(!close)shell(pants,[[.097,X,0,.064,.071],[.138,X,0,.068,.075],[.153,X,.01,.061,.065],[.26,X,-.008,.07,.078],[.36,X,-.008,.079,.085],[.45,X,.012,.068,.074],[.48,X,.015,.074,.081],[.51,X,.008,.072,.082],[.68,X,.003,.086,.102],[.83,X*.88,0,.091,.103],[.90,X*.78,-.008,.082,.093]]);
  shell(shoe,[[.026,X,.052,.071,.144],[.062,X,.052,.072,.142],[.089,X,.035,.068,.121],[.126,X,.002,.063,.077],[.145,X,0,.054,.063]]);
  shell(style===3?0x191b1c:0xd8d4c8,[[.003,X,.052,.068,.141],[.032,X,.052,.073,.146],[.041,X,.052,.072,.143]]);
  if(close)for(let i=0;i<4;i++)oval(0x9b9b99,X,.088+i*.008,.132-i*.014,.035,.004,.005,6);
  bone=25;
  const A=.224*s*body,B=s*.249;
  shell(coat,[[.879,B,.05,.044,.048],[.915,B,.046,.052,.053],[1.02,B,.012,.066,.067],[1.117,B,-.018,.061,.062],[1.14,B,-.018,.069,.075],[1.17,B,-.02,.063,.074],[1.32,A,.001,.074,.087],[1.397,A,.003,.083,.091],[1.468,A*.91,0,.071,.076],[1.498,A*.86,0,.02,.032]]);
  shell(inner,[[.864,B,.057,.042,.044],[.89,B,.05,.045,.046]]);
  if(close)anatomy(handData,s);
  else oval(skin,B,.8,.067,.038,.092,.055,6)
 }
 bone=23;
 if(!close)oval(pants,0,.902,-.004,.176,.11,.119);
 if(!close)shell(coat,[[.85,0,0,.217,.153],[.91,0,0,.216,.155],[.98,0,0,.19,.131],[1.04,0,0,.184,.135],[1.075,0,.005,.192,.14],[1.14,0,0,.181,.128],[1.29,0,.005,.204,.147],[1.385,0,.004,.214,.136],[1.449,0,.005,.224,.115],[1.49,0,.004,.17,.094],[1.523,0,.004,.077,.078]].map(r=>{r[3]*=body;return r}));
 oval(skin,0,1.536,.012,.061,.112,.066);
 if(close){
  for(const s of [-1,1]){
   const panel=(x,y,z)=>[s*x,y,z];
   const A=panel(.083,1.512,.073),B=panel(.008,1.27,.157),C=panel(0,1.495,.115);
   if(style!==2&&style!==5)for(const pt of [A,B,C])vertex(...pt,inner,.93,bone);
   if(style!==2&&style!==5)for(const pt of [A,B,panel(.108,1.413,.131)])vertex(...pt,coat,1.15,bone);

  }
  if(style===2||style===5){
   oval(coat,0,1.453,-.096,.158,.103,.11);
   oval(coat,0,1.495,.013,.114,.056,.102);
   for(const s of [-1,1])oval(inner,.046*s,1.392,.148,.004,.078,.004,8)
  }else for(let j=0;j<4;j++)oval(0x232731,.009,1.24-j*.084,.15-j*.004,.007,.007,.006,6);
  if(style===3){
   for(const pt of [[-.022,1.49,.121],[.022,1.49,.121],[0,1.25,.161]])vertex(...pt,0x85333a,.93,bone)
  }
  if(style===1||style===4){
   for(const s of [-1,1])oval(0x382e29,.126*s,1.047,.1,.051,.009,.014,10);
   oval(0x704231,.18,1.13,-.071,.013,.303,.02,10);
   oval(0x613f30,.203,.945,-.122,.063,.124,.12,12)
  }
  if(style%2===0){
   oval(0x263138,0,1.244,-.164,.165,.223,.088);
   oval(0x404c53,0,1.18,-.222,.14,.114,.044);
   oval(0x172229,0,1.23,-.263,.105,.005,.007,10);
   oval(0xb7a584,.075,1.216,-.268,.006,.02,.005,8);
   oval(0x9d8063,0,1.351,-.243,.034,.024,.004,10);
   for(const s of [-1,1])oval(0x212b33,s*.146,1.39,.074,.024,.116,.042,8)
  }
 }
 bone=26;
 if(close){
  anatomy(faceData,1);
  for(const s of [-1,1]){
   oval(skin,s*.08,1.606,.018,.014,.032,.019,10);
   oval(0xb97862,s*.091,1.609,.022,.004,.019,.012,8);
   for(let j=0;j<9;j++){
    const u=(j-4)/4;
    oval(hair,s*(.032+u*.019),1.648+.004*(1-u*u),.106-.005*u*u,.004,.002,.002,6)
   }
  }
  for(const s of [-1,1]){
   const u=s*(slim?.0307:.0326);
   oval(0xddd4bc,u,1.632,.091,.017,.014,.017,12);
   oval(0x4e3930,u,1.632,.108,.006,.0055,.0016,10);
   oval(0x151618,u,1.632,.109,.003,.003,.001,8);
   oval(white,u+.0017,1.634,.110,.0009,.0009,.0007,6);
   oval(hair,u,1.637,.107,.012,.001,.0015,8);
   oval(hair,u,1.649,.108,.02,.0021,.002,10);
   if(style===3||style===4){
    spectacles(u,1.632,.119);
    oval(0x352d2b,s*.061,1.638,.075,.002,.002,.045,8);
    oval(0x352d2b,0,1.635,.121,.012,.0015,.002,8)
   }
  }
 }else{
  oval(skin,0,1.631,.023,.082,.117,.094);
  oval(skin,0,1.603,.112,.014,.024,.019,6);
  for(const s of [-1,1]){
   oval(hair,s*.031,1.635,.11,.015,.0045,.004,6);
   oval(hair,s*.031,1.648,.108,.02,.003,.004,6)
  }
  oval(0x864940,0,1.574,.106,.021,.003,.004,6)
 }
 oval(hair,0,1.68,.001,.087,.098,.094);
 oval(hair,0,1.72,.043,.084,.059,.076);
 for(const s of [-1,1])oval(hair,.073*s,1.675,.027,.015,.058,.056,8);
 if(slim){
  oval(hair,0,1.596,-.038,.099,.155,.064);
  if(close)for(const s of [-1,1])for(let i=0;i<7;i++){
   const k=hair+(i%3)*0x060401;
   oval(k,s*(.078+.004*sin(i)),1.612+.008*i,.05-i*.014,.015,.126-i*.004,.017,10)
  }
  if(style===4)oval(hair,0,1.743,-.057,.059,.059,.055)
 }else if(style===2||style===5){
  oval(coat,0,1.731,.031,.095,.061,.11);oval(coat,0,1.704,.112,.092,.009,.079)
 }else oval(hair,.022,1.739,.079,.065,.044,.048);
 if(close)for(let t=-6;t<=6;t++){
  const tx=t*.011;
  oval(hair+(t*t%5)*0x030202,tx,1.722-.015*abs(t)/6,.086-.001*t*t,.015,.028+.004*cos(t),.032,8)
 }
 if(close)for(let j=0;j<46;j++){
  const a=j*2.4,r=.083*Math.sqrt((j+.5)/46);
  oval(hair+(j%4)*0x050403,r*cos(a),1.749+.02*cos(r*17),.028+r*sin(a),.012,.014+.009*sin(j),.021,6)
 }
 const scale=[1,.946,1.035,.989,.924,1.016][style];
 for(let i=0;i<data.length;i+=8){data[i+1]*=scale;data[i+7]=scale}
 return mesh()
}
