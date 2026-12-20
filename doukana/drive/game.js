'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),g=canvas.getContext('webgl',{alpha:true,antialias:true})||canvas.getContext('webgl',{antialias:false});
function showGameError(message){
 const panel=$('loading');
 panel.style.display='grid';panel.style.zIndex=100;panel.textContent=message
}
window.addEventListener('error',event=>showGameError('読み込みエラー　'+event.message),{once:true});
canvas.addEventListener('webglcontextlost',()=>showGameError('3D描画が停止しました。作品一覧に戻って開き直してください。'));
if(!g)throw Error('WebGL を利用できません。ブラウザのグラフィックアクセラレーション設定を確認してください。');
const {sin,cos,PI,abs,min,max,hypot}=Math,program=g.createProgram();
function shader(type,src){
 const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)
}
shader(g.VERTEX_SHADER,`
attribute vec3 p,c; attribute vec2 uv; varying mediump vec2 st,world; varying mediump float fog,facadeHeight; uniform vec4 eye,obj; uniform vec3 view;uniform vec2 pitch; uniform vec2 roll;uniform float wheelbase; uniform vec3 roadPose;uniform vec2 grade;uniform vec2 stride;uniform vec2 flight;uniform float ferris;uniform vec2 studioOffset;uniform vec3 paintRGB; varying lowp vec3 col;
void main(){
 if(uv.x < -8.5){facadeHeight=0.;gl_Position=vec4(p.xy,.99999,1.);st=uv;col=c;world=p.xy;fog=0.;return;}
 facadeHeight=p.y;vec3 q=p;
 if(uv.x==23.){
   float leg=1.-smoothstep(.85,1.04,p.y);
   float arm=smoothstep(.17,.246,abs(p.x))*(1.-smoothstep(1.31,1.45,p.y));
   float swing=sign(p.x)*stride.x*(leg*.54-arm*.46);
   float joint=leg>.5?.92:1.37;
   float knee=max(0.,-sign(p.x)*stride.x)*.48*(1.-smoothstep(.39,.55,p.y));
   vec2 lower=q.yz-vec2(.48,0.);
   q.yz=mat2(cos(knee),sin(knee),-sin(knee),cos(knee))*lower+vec2(.48,0.);
   q.yz=mat2(cos(swing),-sin(swing),sin(swing),cos(swing))*(q.yz-vec2(joint,0.))+vec2(joint+stride.y,0.);
 }
 if(uv.x < -3.5&&uv.x> -5.){
   vec2 hub=vec2(.385,sign(p.z)*wheelbase);
   vec2 r=p.yz-hub;
   q.yz=hub+vec2(r.x*roll.x-r.y*roll.y,r.x*roll.y+r.y*roll.x);
 }
 if(uv.x>=110.){
 vec2 pivot=vec2(22.,96.);
 vec2 arm=uv.x==110.?q.yz-pivot:18.*vec2(cos(uv.y),sin(uv.y));
 q.yz+=mat2(cos(ferris),sin(ferris),-sin(ferris),cos(ferris))*arm-arm;
 }
 if(flight.x>0.&&uv.x!=21.){
 vec2 u=q.yz-vec2(.54,0.);
 q.yz=mat2(cos(flight.y),sin(flight.y),-sin(flight.y),cos(flight.y))*u+vec2(.54+flight.x,0.);
 }
 vec3 a=vec3(q.x*obj.z+q.z*obj.w,q.y,q.z*obj.z-q.x*obj.w)+vec3(obj.x,0.,obj.y)-eye.xyz;
 if(grade.x>0.){
   vec2 yz=a.yz+eye.yz-vec2(0.,obj.y);
   a.yz=mat2(grade.x,-grade.y,grade.y,grade.x)*yz-eye.yz+vec2(0.,obj.y);
   a.xy=mat2(roadPose.x,roadPose.y,-roadPose.y,roadPose.x)*(a.xy+eye.xy-vec2(obj.x,0.))+vec2(obj.x,roadPose.z)-eye.xy;
 }else if(uv.x<100.)a.y+=clamp((-a.x-eye.x-128.)*.115,0.,14.72);
 float d=a.x*view.x+a.z*view.y;
 float z=d*pitch.x-a.y*pitch.y;
 gl_Position=vec4((a.x*view.y-a.z*view.x)*1.55/view.z,(a.y*pitch.x+d*pitch.y)*1.55,z*1.00078-.42,z);
 gl_Position.xy+=studioOffset*gl_Position.w;
 col=c;
 if(uv.x< -5.){
 float az=(uv.x+6.5)*3.14159265;
 bool painted=uv.y>8.;
 bool pane=uv.y>2.&&!painted;
 float el=painted?uv.y-10.:(pane?uv.y-5.:uv.y);
 vec3 n=vec3(cos(el)*cos(az),sin(el),cos(el)*sin(az));
 vec3 normal=vec3(n.x*obj.z+n.z*obj.w,n.y,n.z*obj.z-n.x*obj.w);
 vec3 incident=normalize(a);
 vec3 refl=reflect(incident,normal);
 float sky=smoothstep(-.12,.4,refl.y);
 float rim=pow(1.-clamp(abs(dot(normal,incident)),0.,1.),3.);
 float glint=pow(max(0.,dot(refl,normalize(vec3(.43,.78,-.62)))),45.);
 float line=exp(-52.*abs(refl.y-.21));
 float band=atan(refl.z,refl.x)*5.;
 float roof=.06+.37*fract(sin(floor(band)*14.3)*421.);
 float city=smoothstep(roof-.018,roof+.018,refl.y);
 vec3 tint=mix(vec3(.09,.12,.16),vec3(.82,.92,1.),city);
 tint+=vec3(.52,.54,.56)*exp(-86.*abs(refl.y-.57));
 tint+=vec3(.13,.15,.17)*step(.82,fract(band*6.))*(1.-city)*sky;
 col=(painted?paintRGB*c.r:c)*(.56+.37*sky)+tint*(.06+rim*(pane?.22:.53)+sky*(pane?.24:.16)+.24*line)+vec3(1.,.97,.91)*glint*.76;
 }
 st=uv.x < -3.5||uv.x>100.?vec2(-1.,0.):uv;world=p.xz;fog=z/eye.w;
 if(uv.x< -5.&&uv.y>8.)st=vec2(-.5,p.y);
 if(uv.x==21.||uv.x==23.)st=vec2(-1.,0.);
 if(uv.x==20.){col=c.r*paintRGB;st=vec2(-1.,0.);}
}`);
shader(g.FRAGMENT_SHADER,`precision mediump float; varying lowp vec3 col; varying mediump vec2 st,world; varying mediump float fog,facadeHeight; uniform sampler2D metroTex,wayfinding,foliage,facade,grainTex,shadeTex;uniform float fxPass,lightLevel,patternId;uniform sampler2D trimAtlas;uniform vec3 stripeRGB;
 uniform mediump vec4 skyView;
 uniform mediump vec2 skyPitch;
 vec3 atmosphere(vec2 screen){
 vec3 ray=normalize(vec3(screen.x*skyView.z,screen.y*skyPitch.x-1.55*skyPitch.y,1.55*skyPitch.x+screen.y*skyPitch.y));
 vec2 heading=vec2(ray.x*skyView.y+ray.z*skyView.x,ray.z*skyView.y-ray.x*skyView.x);
 float height=max(ray.y,0.);
 vec3 sky=mix(vec3(.92,.91,.87),vec3(.52,.68,.78),1.-exp(-height*3.6));
 float sun=max(0.,dot(vec3(heading,ray.y),normalize(vec3(.46,.81,.32))));
 sky+=vec3(.17,.14,.10)*pow(sun,36.)+vec3(.8,.8,.7)*smoothstep(.99935,.9997,sun);
 return sky;
 }
 void main(){
 if(st.x< -8.5){gl_FragColor=vec4(atmosphere(world),1.);return;}
 if(fxPass>.5){
   float alpha=st.y;
   if(st.x>=0.){
     float level=floor(st.x*.5);
     vec2 r=vec2(st.x-level*2.,st.y)*2.-1.;
     alpha=level*.013*(1.-smoothstep(.01,1.,dot(r,r)));
   }
   gl_FragColor=vec4(col,alpha);return;
 }
 if(st.x>3.5&&st.x<5.5){
 vec4 leaf=texture2D(foliage,st-vec2(4.,0.));if(leaf.a<.41)discard;
 gl_FragColor=vec4(mix(leaf.rgb*col/max(leaf.a,.68),vec3(.85,.88,.9),smoothstep(.48,1.,fog)),1.);return;
 }
 if(st.x>5.9&&st.x<7.1){
 gl_FragColor=vec4(mix(gl_FrontFacing?texture2D(wayfinding,st-vec2(6.,0.)).rgb:vec3(.28,.33,.35),vec3(.85,.88,.9),smoothstep(.46,1.,fog)),1.);return;
 }
 if(st.x>=8.&&st.x<9.){gl_FragColor=texture2D(metroTex,st-vec2(8.,0.));return;}
 if(st.x>9.){
 bool rear=st.x>13.;
 vec2 address=vec2(st.x-(rear?14.:10.),st.y);
 vec3 lens=texture2D(trimAtlas,address).rgb;
 if(rear)lens=mix(lens,texture2D(trimAtlas,address+vec2(0.,.171875)).rgb,lightLevel);
 gl_FragColor=vec4(lens,1.);return;
 }
 vec3 base=col;
 if(st.x>-.7&&st.x<-.3&&patternId>.5){
 float X=abs(world.x),Z=world.y;
 bool striped=false;
 if(patternId<1.5)striped=X<.16;
 else if(patternId<2.5)striped=abs(X-.205)<.09;
 else if(patternId<3.5)striped=X<.5&&mod(floor(world.x*6.)+floor(Z*6.),2.)<1.;
 else if(patternId<4.5)striped=X>.82&&abs(st.y-.56)<.086;
 else striped=mod(Z+world.x*.6,1.12)<.23;
 if(striped)base=mix(base,stripeRGB*(.7+.36*max(max(col.r,col.g),col.b)),.93);
 }
 if(st.x>=0.){
 vec3 wall=texture2D(facade,st).rgb;
 float glass=smoothstep(.04,.14,wall.b-wall.r);
 float bay=floor(st.x*12.)+floor(world.x*.04)+floor(world.y*.05);
 float level=floor(facadeHeight/3.);
 float interior=fract(sin(bay*13.7+level*4.31)*98.7);
 base*=wall;
 base+=glass*(vec3(.09,.13,.16)*smoothstep(0.,60.,facadeHeight)+vec3(.44,.29,.12)*step(.91,interior));
 }else if(st.x< -1.5){base*=texture2D(shadeTex,world*(1.48/1024.)+.5).rgb; if(st.x< -2.5)base*=texture2D(grainTex,world*.19).rgb*1.25;}if(fog<.53){gl_FragColor=vec4(base,1.);return;}gl_FragColor=vec4(mix(base,atmosphere(gl_FragCoord.xy/skyView.ww*2./vec2(skyView.z,1.)-1.),smoothstep(.53,1.,fog)),1.);}`);
g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
g.useProgram(program);g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);
const loc=k=>g.getUniformLocation(program,k),wheelbase=loc('wheelbase'),pitch=loc('pitch'),eye=loc('eye'),obj=loc('obj'),view=loc('view');
const attrs=['p','c','uv'].map(k=>g.getAttribLocation(program,k));attrs.forEach(i=>g.enableVertexAttribArray(i));
let data=[],seed=733,rand=()=> (seed=seed*16807%2147483647)/2147483647;
function mesh(){
 const buf=g.createBuffer(),n=data.length/8;g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);data=[];return {buf,n}
}
const gradeLoc=loc('grade'),poseLoc=loc('roadPose'),elevation=X=>min(14.72,max(0,(-X-128)*.115));
const flightLoc=loc('flight'),ferrisLoc=loc('ferris');
let ferrisAngle=0;
function draw(m,x=0,z=0,a=0,rigid=false,body=null){
 const trafficCut=body&&body!==air&&abs(x-64)<8&&abs(z)<56;
 const height=trafficCut?(u,v)=>trench(v):heightAt;
 g.uniform2f(flightLoc,body?.lift||0,(body?.tilt||0)*min(1,(body?.lift||0)*2));
 const slope=rigid?Math.atan((height(x+1.4,z)-height(x-1.4,z))/2.8):0;
 const rise=rigid?Math.atan((height(x,z+1.4)-height(x,z-1.4))/2.8):0;
 g.uniform2f(gradeLoc,rigid?cos(rise):0,sin(rise));
 g.uniform3f(poseLoc,cos(slope),sin(slope),rigid?height(x,z)+.045:0);
 g.uniform1f(wheelbase,1.41*fleet[selected][3]);g.bindBuffer(g.ARRAY_BUFFER,m.buf);attrs.forEach((i,j)=>g.vertexAttribPointer(i,j===2?2:3,g.FLOAT,false,32,j*12));
 g.uniform4f(obj,x,z,cos(a),sin(a));g.drawArrays(g.TRIANGLES,0,m.n)
}
let surface=-1;
function vertex(x,y,z,k,s,u=surface,v=0){data.push(x,y,z,(k>>16)*s/255,((k>>8)&255)*s/255,(k&255)*s/255,u,v)}
function box(x,y,z,w,h,d,k){
 const v=[];for(let i=0;i<8;i++)v.push([x+(i&1?w:-w)/2,y+(i&2?h:0),z+(i&4?d:-d)/2]);
 function face(a,b,c,e,s){for(const i of [a,b,c,a,c,e])vertex(...v[i],k,s)}
 face(2,3,7,6,1);if(!h)return;
 face(0,1,3,2,.86);face(4,5,7,6,.71);face(0,4,6,2,.65);face(1,5,7,3,.94)
}
function model(m,x,z,w,h,d){
 for(let i=0;i<m.length;i+=4)vertex(x+m[i]*w,m[i+1]*h,z+m[i+2]*d,m[i+3],1)
}
const dark=0x203247,white=0xfff7df,gold=0xffdd39,glass=0x44809a;
// Bake architectural details once. Each row is a six-bay facade.
function texture(unit,size,paint){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=size;
 paint(sheet.getContext('2d'),size);
 g.activeTexture(g.TEXTURE0+unit);g.bindTexture(g.TEXTURE_2D,g.createTexture());
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,sheet);g.generateMipmap(g.TEXTURE_2D);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.uniform1i(loc(['facade','grainTex','shadeTex',null,'foliage','wayfinding','metroTex'][unit]),unit)
}
texture(0,2048,q=>{
 q.scale(2,1);
 const shops=['ROASTERY  08','港町書店','FLEUR  /  花と緑','BAY  PHARMACY','鮨   潮 路','STUDIO   FORMA','横浜ベーカリー','NORTH   HOTEL','CITY   MART','海岸通り郵便局'];
 const signs=['#724837','#303951','#47684c','#147c85','#232834','#837e74','#b46639','#283742','#197459','#b73727'];
 function rect(k,x,y,w,h){q.fillStyle=k;q.fillRect(x,y,w,h)}
 for(let j=0;j<16;j++){
 const y=j*128,shop=j>=6;
 rect(['#dbd4c5','#95624d','#b7bbc1','#426079','#d5b68f','#819394','#243347','#343537'][min(j,7)],0,y,1024,128);
 for(let i=0;i<6;i++){
 const x=i*171,p=j===3||shop?3:14;
 rect('#141f2d77',x+p-3,y+8,171-2*p+7,105);
 const grad=q.createLinearGradient(0,y,0,y+112);
 grad.addColorStop(0,shop?'#34434d':'#9dbccc');grad.addColorStop(.53,'#536e80');grad.addColorStop(1,'#23394a');
 rect(grad,x+p,y+11,171-2*p,95);
 rect('#192635',x+84,y+10,4,97);rect('#293b4a',x+p,y+34,171-2*p,3);
 rect('#ffffff33',x+p,y+11,3,95);
 if((i+j)%3===1)rect('#d5dddb70',x+p,y+12,82-p,48);
 if(shop){
 const shopId=j-6;
 rect(shopId%3===0?'#ecbd84':'#b6d5d9',x+10,y+44,152,4);
 if(i===2||i===3){
 rect('#162632',x+12,y+42,147,80);rect('#63828b',x+18,y+46,135,68);
 rect('#e3d2ab',x+(i===2?137:26),y+75,5,19)
 }else{
 for(let shelf=0;shelf<3;shelf++){
 const Y=y+62+shelf*18;
 rect('#242c33',x+10,Y,150,4);
 for(let n=0;n<10;n++){
 const v=(j*7+i*3+shelf+n*5)%11;
 rect(['#e3b68e','#a96246','#b2ab89','#5e7669','#e6dace'][v%5],x+13+n*14,Y-4-v,10,4+v)
 }
 }
 }
 }
 rect('#ffffff66',x+p-3,y+107,176-p*2,4);
 rect('#0004',x,y+122,171,6)
 }
 if(shop){
 const n=j-6;
 rect(signs[n],0,y,1024,40);
 rect('#ffda9a',0,y+39,1024,2);
 q.font=(n%2?'600 30px serif':'bold 29px sans-serif');q.fillStyle='#fff6e1';q.textAlign='center';
 q.fillText(shops[n],512,y+31);
 if(n===6||n===2)for(let u=0;u<32;u++)rect(u%2?signs[n]:'#ebe2d0',32*u,y+41,32,10)
 }
 }
});
texture(1,256,(q,n)=>{
 const im=q.createImageData(n,n);
 for(let i=0;i<im.data.length;i+=4){
 const k=150+rand()*104;im.data.set([k,k,k,255],i)
 }
 q.putImageData(im,0,0)
});
const shadowList=[];
function bakeShadows(){
 texture(2,1024,(q,n)=>{
 q.fillStyle='white';q.fillRect(0,0,n,n);q.translate(512,512);q.scale(1.48,1.48);
 q.fillStyle='#a7b3c6';q.shadowBlur=4;q.shadowColor='#73899a';
 for(const [x,z,w,d,h] of shadowList){
 const u=x-w/2,v=z-d/2,A=-h*.57,B=h*.36;
 q.beginPath();q.moveTo(u,v);q.lineTo(u+w,v);q.lineTo(u+w,v+d);q.lineTo(u+w+A,v+d+B);q.lineTo(u+A,v+d+B);q.lineTo(u+A,v+B);q.closePath();q.fill()
 }
 })
}
function quad(a,b,c,d,k,s=1){
 for(const p of [a,b,c,a,c,d])vertex(...p,k,s)
}
const buildings=[];
function tower(x,z,w,d,h,k){
 const kind=buildings.length%12;
 const style=[3,0,5,4,1,2,3,5,0,2,4,3][kind],sign=6+Math.floor(rand()*10);
 const tint=[0x93dafa,0xfff0d9,0xb7dfdf,0xe9d7c2,0xffdfce,0xe0e0ed,0x849cc2,0xdceff2,0xf5ebdc,0xacc7d4,0xffd496,0x85ded3][kind];
 if(h>15&&kind===4)h=15;
 if(h>60&&kind===8)h=48;
 buildings.push({x,z,h,kind});shadowList.push([x,z,w,d,min(65,h)]);
 const steel=kind===6?0x293c55:kind===10?0xbd9262:0xc6cbca;
 const round=kind===2||kind===11;
 const level=f=>kind===1?1-.12*Math.floor(f/h*3):kind===7&&f>h*.63?.73:kind===9?1-.26*f/h:1;
 for(let f=0;f<h;f+=3){
 const scale=level(f),W=w*scale,D=d*scale;
 const j=f?style:round?5:sign;
 if(round){
 const n=12;
 for(let r=0;r<n;r++){
 const angle=r*2*PI/n;
 for(const i of [0,1,3,0,3,2]){
 const a=angle+(i&1)*2*PI/n;
 vertex(x+sin(a)*W/2,f+(i&2?3:0)+.14,z+cos(a)*D/2,f?tint:white,.83+.21*sin(angle-.8),.003+.328*(i&1),(j+(i&2?.012:.988))/16)
 }
 if(f+3===h)quad([x,h+.14,z],[x+sin(angle)*W/2,h+.14,z+cos(angle)*D/2],[x+sin(angle+PI/6)*W/2,h+.14,z+cos(angle+PI/6)*D/2],[x,h+.14,z],steel)
 }
 continue
 }
 for(let r=0;r<4;r++){
 const u=[1,0,-1,0][r],v=[0,1,0,-1][r],width=r%2?D:W,depth=r%2?W:D;
 for(const i of [0,1,3,0,3,2]){
 const t=((i&1)-.5)*width;
 vertex(x+u*t+v*depth/2,f+(i&2?3:0)+.14,z+v*t-u*depth/2,f?tint:0xffffff,[.99,1,.76,.71][r],.002+.996*(i&1),((f?j:6+(sign-6+r*3)%10)+(i&2?.012:.988))/16)
 }
 }
 if(f+3===h||level(f+3)!==scale||kind===3&&f%6===0||kind===5&&f%12===0)
 box(x,f+3,z,W+.47,.23,D+.47,steel);
 if(kind===8&&f>0)for(const s of [-1,1]){
 box(x,f+.14,z+s*(D/2+.47),W*.82,.23,1.06,white);
 box(x,f+.37,z+s*(D/2+.93),W*.82,.74,.09,0x64939e)
 }
 }
 if(!round){
 box(x,3.12,z,w+.62,.24,d+.62,0x394758);
 for(const side of [-1,1]){
 const canopy=[0x734235,0x283548,0x2f604e,0xa3b4b6,0x343132][sign%5];
 box(x,2.14,z+side*(d*.5+.55),w*.68,.11,1.28,canopy);
 // Raised storefront fascia on the outer edge of the canopy.
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1,row=6+(sign-6+(side>0?6:0))%10;
 vertex(x+side*(.5-u)*w*.68,2.21+v*.74,z+side*(d*.5+1.2),0xffffff,1.12,.003+u*.994,(row+.013+(1-v)*.29)/16)
 }
 box(x+side*(w*.5+.53),2.12,z,1.22,.11,d*.66,canopy);
 for(const j of [-1,1]){
 box(x+j*w*.472,.15,z+side*d*.497,.53,3.11,.56,steel);
 box(x+j*w*.184,.15,z+side*(d*.5+.05),.11,2.4,.18,0x243139)
 }
 }
 if(kind===6||kind===0||kind===10){
 for(let y=5;y<h-4;y+=12){
 box(x,y,z,w+.36,.36,d+.36,steel);
 box(x,y+.36,z,w+.26,.29,d+.26,0x293d48)
 }
 }
 if([0,5,6,10].includes(kind))for(const s of [-1,1])for(let t=-2;t<=2;t++){
 box(x+s*w/2,.14,z+t*d*.235,.34,h,.25,steel);
 box(x+t*w*.235,.14,z+s*d/2,.25,h,.34,steel)
 }
 }
 box(x,h+.14,z,w*.34,1.62,d*.31,0x747f89);
 if(kind===1||kind===6||kind===11){
 box(x,h+1.7,z,w*.21,3,d*.2,steel);box(x,h+4.7,z,.32,9,.32,steel);box(x,h+13.7,z,.43,.5,.43,0xff4b30)
 }
 if(kind===4){
 for(const s of [-1,1])for(let r=0;r<5;r++)box(x+s*3,h+.2+r*.65,z,4.6-r*.7,.72,d*.59,0x9e5143)
 }
 if(kind===7||kind===10){
 box(x+w*.5,6,z,.42,10,1.9,0x912b32);
 for(let j=0;j<5;j++)box(x+w*.5+.22,7+j*1.7,z,.09,.65,1.28,0xffedc3)
 }
}
function car(k,hero=false){
 surface=21;box(0,.055,0,2.18,0,4.45,0x272c35);surface=-1
 if(hero&&models.car)model(models.car,0,0,2,1.55,4.4);
 else{
 const rubber=0x191d23,trim=0x272e35;
 // Cross sections along the chassis, from diffuser to nose.
 const slices=hero?[[-2.21,.86,.87],[-2.14,.942,.956],[-2.04,.988,1.006],[-1.82,1.013,1.038],[-1.42,1.03,1.048],[-1.19,1.016,1.023],[-.91,.991,.99],[-.35,.978,.961],[.42,.982,.937],[.88,1,.92],[1.36,1.027,.91],[1.62,1.006,.87],[1.91,.963,.794],[2.09,.906,.725],[2.19,.82,.66]]:[[-2.21,.84,.87],[-1.94,1.01,1.02],[-1.34,1.03,1.04],[.87,.98,.91],[1.55,1,.87],[2.19,.82,.66]];
 function section([z,w,h],s){
 if(hero)return [[0,.18,z],[s*w*.91,.205,z],[s*w*.97,.29,z],[s*w*.99,.44,z],[s*w,.66,z],[s*w*.994,h*.89,z],[s*w*.959,h*.962,z],[s*w*.88,h,z],[s*w*.69,h+.021,z],[0,h+.034,z]];
 return [[0,.18,z],[s*w*.92,.22,z],[s*w,.53,z],[s*w*.99,h-.09,z],[s*w*.89,h,z],[0,h+.035,z]]
 }
 for(const s of [-1,1]){
 for(let i=0;i<slices.length-1;i++){
 const A=section(slices[i],s),B=section(slices[i+1],s);
 for(let j=0;j<A.length-1;j++)quad(A[j],A[j+1],B[j+1],B[j],j? k:trim,(hero?[.54,.55,.68,.81,.97,1.17,1.36,1.14,1]:[.5,.65,.83,1.18,1])[j])
 }
 for(const line of [slices[0],slices[5]]){
 const P=section(line,s);for(let i=1;i<P.length-1;i++)quad(P[0],P[i],P[i+1],P[0],k,.78)
 }
 const shoulder=[s*.91,1,-1.5],roof=[s*.68,1.47,-.58],front=[s*.68,1.47,.34],hood=[s*.86,.92,1.18];
 quad(shoulder,roof,front,hood,0x263f50);
 quad(shoulder,roof,[0,1.5,-.58],[0,1.06,-1.5],0x314858);
 quad(front,hood,[0,.965,1.18],[0,1.5,.34],0x62869b);
 quad(roof,front,[0,1.5,.34],[0,1.5,-.58],k,1.16);
 quad(shoulder,roof,[s*.58,1.49,-.58],[s*.72,1.02,-1.5],k);
 quad([s*.84,.96,-.27],[s*.69,1.48,-.27],[s*.69,1.48,-.16],[s*.84,.96,-.16],trim);
 box(s*1.02,.97,.72,.26,.12,.24,k);box(s*1.02,.99,.59,.21,.075,.02,0x90b0bf);
 if(!hero){
 box(s*.59,.64,-2.222,.55,.155,.035,0x681323);
 box(s*.59,.715,-2.244,.49,.045,.02,0xff4234);
 box(s*.57,.49,2.19,.46,.104,.04,0xe7f6ff);
 box(s*.67,.235,-2.22,.23,.1,.11,0x909596);box(s*.67,.248,-2.28,.18,.071,.02,rubber);
 }
 for(const t of [-1,1]){
 const Z=t*1.41,n=hero?40:24;
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)];
 for(let i=0;i<n;i++){
 quad(ring(i,.38,.83),ring(i,.38,1.06),ring(i+1,.38,1.06),ring(i+1,.38,.83),rubber);
 quad(ring(i,.38,1.06),ring(i,.25,1.065),ring(i+1,.25,1.065),ring(i+1,.38,1.06),trim);
 if(hero){
 quad(ring(i,.25,1.065),ring(i,.221,1.073),ring(i+1,.221,1.073),ring(i+1,.25,1.065),0xc2cbd1,.82+.27*cos(i*2*PI/n));
 quad(ring(i,.221,1.069),ring(i,0,1.069),ring(i+1,0,1.069),ring(i+1,.221,1.069),0x313944);
 surface=-4;
 if(i%[6,5,10,6,12,5,10,6,5,12][id]===0){
 const width=tall||pickup?2.3:1.1;
 quad(ring(i,.23,1.078),ring(i+width,.23,1.078),ring(i+4,.044,1.081),ring(i,.044,1.081),0xd5dadf,.81+.18*cos(i*PI/30));
 if(id===1||id===8)quad(ring(i+2,.23,1.078),ring(i+2.6,.23,1.078),ring(i+2,.075,1.081),ring(i+1,.075,1.081),0x9ba3ac)
 }
 quad(ring(i,.059,1.082),ring(i,0,1.082),ring(i+1,0,1.082),ring(i+1,.059,1.082),0x8b98a3);
 surface=-1
 }else quad(ring(i,.25,1.065),ring(i,.055,1.07),ring(i+1,.055,1.07),ring(i+1,.25,1.065),i%2?0xa9b1b8:rubber)
 }
 }
 }
 box(0,.32,-2.215,1.55,.14,.04,trim);box(0,.53,-2.232,.5,.19,.04,0xece8d9);
 for(let i=-2;i<=2;i++)box(i*.072,.578,-2.257,.036,.075,.01,trim);

 }
 return mesh()
}
// Metallic fastback. Each section describes the waist, crown and greenhouse.
// Model, class, paint, body length, roof height, acceleration, steering response.
const clampMat=n=>max(-1,min(1,n));
const fleet=[
 ['01','スポーツクーペ',0x669bc7,1,1,1,1],
 ['02','サーキット仕様',0xda302b,1.02,.92,1.23,1.08],
 ['03','ショートハッチ',0x49c9ae,.84,1.1,.86,1.19],
 ['04','スポーツセダン',0xd5d9df,1.06,1.04,1.02,.97],
 ['05','クロスオーバー',0xd57625,1.01,1.24,.89,.91],
 ['06','ロングセダン',0x323849,1.11,1.035,1.09,.88],
 ['07','オープンカー',0xf7b51e,.92,.93,1.07,1.16],
 ['08','ツーリングワゴン',0x2b6757,1.065,1.09,.97,.98],
 ['09','ミッドシップ',0x9050cb,1.035,.84,1.32,1.05],
 ['10','ピックアップ',0xc0a577,1.12,1.21,.92,.84],
];
let selected=0,garage=true,garageAngle=.86;
const cache=[];
function fastback(id){
 const [,,,length,height]=fleet[id],k=0xfdfdfd,trim=0x171e27,rubber=0x111820;
 const tall=[2,4,7].includes(id),sedan=id===3||id===5,open=id===6,pickup=id===9;
 // Each outline defines roof, shoulder, overhangs and cabin width in centimetres.
 const shapes=[null,
 [[91,97,101,105,110,119,137,145,148,146,140,126,106,95,89,80,72,65,61],85,76,64,98,78,57],
 [[103,120,141,149,151,152,153,153,153,152,149,137,115,103,99,95,90,83,77],96,89,75,96,86,71],
 [[91,96,99,100,101,108,134,147,152,151,145,130,108,98,96,90,84,79,73],88,86,69,94,85,67],
 [[110,119,139,148,151,152,153,154,154,154,152,145,122,112,110,108,105,101,96],101,99,81,99,93,89],
 [[95,99,101,102,104,117,141,149,151,151,147,132,111,102,100,97,93,89,85],91,90,73,97,90,80],
 [[84,88,91,93,94,93,92,91,90,90,91,93,93,90,87,82,76,69,62],81,77,65,90,74,56],
 [[102,116,135,145,149,151,152,153,153,152,148,135,113,102,98,94,89,83,78],96,87,76,93,82,71],
 [[91,98,103,106,108,108,115,129,140,147,149,140,115,98,88,79,70,64,59],89,74,61,103,76,54],
 [[105,108,108,108,108,110,143,151,152,152,151,146,124,112,110,109,107,105,102],101,100,82,101,94,94]
 ];
 const profile=id===0?[]:[-224,-218,-202,-179,-155,-125,-87,-55,-23,12,39,66,104,126,155,183,204,218,222].map((z,i)=>{
 const [roof,rear,front,cabin,hip,tail,nose]=shapes[id];
 const waist=rear+(front-rear)*i/18;
 const w=i<3?[tail,tail*.45+hip*.55,hip][i]:i>15?[hip*.99,(hip+front)/2,front][i-16]:
 hip+(id===8?6:4)*Math.exp(-((Math.abs(z)-142)**2)/1600);
 const belt=min(roof[i]-4,i>14?waist+(nose-waist)*(i-14)/4:waist+3);
 return [z/100,w/100,belt/100,roof[i]/100,min(w-8,cabin+max(0,abs(z)-60)*.085)/100]
 });
 function section([z,w,b,h,r],s){
 const p=(width,y)=>[width*s,y,z];
 return [p(0,.145),p(w*.87,.159),p(w*.962,.24),p(w*.989,.39),p(w*.975,.54),p(w,.72*b),p(w*1.002,.85*b),p(w*.989,.933*b),p(w*.956,b),p(w*.883,b+.01),p(r+.044,b+(h-b)*.81),p(r,h-.035),p(r*.91,h-.009),p(r*.64,h+.009),p(r*.29,h+.018),p(0,h+.019)]
 }

 if(id===0){
 const palette={paint:k,glass:0x142432,dark:trim,tire:0x202125,alloy:0xdbe0e4,disc:0x7f8489,red:0xbb291c,hub:0x444956,spoke:0xd5d9df};
 gtGeometry((point,m,n,l)=>{
 if(n)vertex(...point,palette[m],l,Math.atan2(n[2],n[0])/PI-6.5,Math.asin(n[1])+(m==='paint'?10:m==='glass'?5:0));
 else vertex(...point,palette[m],l,m==='spoke'||m==='hub'?-4:m==='paint'?20:-1)
 })
 }
 for(let i=0;i<48;i++){
 const shadow=j=>[1.08*Math.sign(cos(j*PI/24))*abs(cos(j*PI/24))**.45,.009,2.24*Math.sign(sin(j*PI/24))*abs(sin(j*PI/24))**.45];
 surface=21;quad([0,.009,0],shadow(i),shadow(i+1),[0,.009,0],0x1c2025);surface=-1
 }
 for(const s of [-1,1]){
 if(id!==0){
 // Interpolate each contour without moving the seams between body panels.
 const rows=profile.map(p=>section(p,s));
 const interp=(points,i,t)=>{
 const A=points[max(i-1,0)],B=points[i],C=points[i+1],D=points[min(i+2,points.length-1)];
 return B.map((b,k)=>{
 const c=C[k],m=(c-A[k])*.5,n=(D[k]-b)*.5;
 return b+t*(m+t*(3*(c-b)-2*m-n+t*(2*(b-c)+m+n)))
 })
 };
 const cols=3,steps=4,grid=[];
 for(let i=0;i<=(rows.length-1)*steps;i++){
 const base=min(rows.length-2,Math.floor(i/steps)),t=i/steps-base;
 const strip=rows[0].map((_,j)=>interp(rows.map(r=>r[j]),base,t));
 // Cut a curved wheel opening through the sill and lower door skin.
 const gap=abs(abs(strip[0][2])-1.41)*length;
 const lip=.385+Math.sqrt(max(0,.426**2-gap**2))-max(0,gap-.426)*6;
 if(lip>.16)for(let j=1;j<9;j++){
 strip[j][1]=lip+(strip[j][1]-.16)*(strip[8][1]-lip)/(strip[8][1]-.16);
 }
 const curve=[];
 for(let u=0;u<=(strip.length-1)*cols;u++){
 const b=min(strip.length-2,Math.floor(u/cols));
 curve.push(interp(strip,b,u/cols-b))
 }
 grid.push(curve)
 }
 const diff=(p,q)=>p.map((v,i)=>v-q[i]);
 const samples=grid.map((line,i)=>line.map((P,j)=>{
 const U=diff(line[min(j+1,line.length-1)],line[max(0,j-1)]);
 const V=diff(grid[min(grid.length-1,i+1)][j],grid[max(0,i-1)][j]);
 let nx=s*(U[1]*V[2]-U[2]*V[1]),ny=s*(U[2]*V[0]-U[0]*V[2]),nz=s*(U[0]*V[1]-U[1]*V[0]);
 if(j===line.length-1)nx=0;
 const inv=1/(hypot(nx,ny,nz)||1);
 return {P,az:Math.atan2(nz,nx)/PI-6.5,elev:Math.asin(max(-1,min(1,ny*inv))),shade:.75+.21*ny*inv+.08*(nx-nz)*inv}
 }));
 for(let m=0;m<grid.length-1;m++)for(let u=0;u<grid[0].length-1;u++){
 const i=Math.floor(m/steps),j=Math.floor(u/cols);
 if(open&&i>=5&&i<=10&&j>=9)continue;
 if(pickup&&i>=1&&i<=4&&j>=12)continue;
 const side=j===9&&i>=(tall?2:pickup?6:id===8?7:5)&&i<=11&&!(sedan||tall?m===32||tall&&m===18:false)&&!open;
 const glass=side||j>=12&&((tall?i===1||i===2:pickup?i===5:sedan?i===5||i===6:id===8?i>=6&&i<=7:i>=3&&i<=6)||i>=10&&i<=12);
 const paint=glass?0x222d36:j<2||j===9&&!side&&i>=5&&i<=11?trim:k;
 const A=samples[m],B=samples[m+1];
 for(const pt of [A[u],A[u+1],B[u+1],A[u],B[u+1],B[u]]){
 vertex(...pt.P,paint===k?0xffffff:paint,pt.shade,pt.az,pt.elev+(glass?5:paint===k?10:0))
 }
 }
 for(const i of [0,profile.length-1]){
 const P=section(profile[i],s);
 for(let j=1;j<P.length-1;j++)quad(P[0],P[j],P[j+1],P[0],k,.61)
 }
 }
 box(s*.972,.159,0,.094,.097,2.18,trim);
 box(s*.963,.78,-.55,.048,.038,.231,0xb7cfdd);
 box(s*.961,id===0?.91:.976,.694,.192,.043,.067,trim);
 box(s*1.06,id===0?.951:1.009,.696,.214,.085,.151,k);
 box(s*1.06,id===0?.952:1.01,.613,.183,.066,.023,0x526978);
 panel(s*.51,.447,2.254,.456,.124,4,450,1016,144);
 // Rolled steel exhaust tips, recessed bores and bumper vents.
 for(let i=0;i<32;i++){
 const tube=(j,r,z)=>[s*.615+.145*r*cos(j*PI/16),.268+.067*r*sin(j*PI/16),z];
 quad(tube(i,1,-2.19),tube(i+1,1,-2.19),tube(i+1,1,-2.31),tube(i,1,-2.31),0x89929a,.7+.3*sin(i*PI/16));
 quad(tube(i,1,-2.31),tube(i+1,1,-2.31),tube(i+1,.81,-2.31),tube(i,.81,-2.31),0xe6e8e9);
 quad(tube(i,.81,-2.308),tube(i+1,.81,-2.308),tube(i,0,-2.308),tube(i,0,-2.308),0x080a0e)
 }
 for(let j=0;j<5;j++)box(s*.644,.348+j*.042,-2.25,.41,.025,.045,trim);
 box(s*.653,.55,-2.254,.31,.019,.032,0xac1622);
 for(let j=0;j<5;j++)box(s*.642,.22+j*.038,2.223,.26,.025,.051,trim);
 if(id===0){
 // Wrap the light housing into the rear quarter panel.
 const path=[[.827,-2.268],[.903,-2.224],[.954,-2.157],[.982,-2.067],[1.003,-1.96]];
 for(let j=0;j<4;j++){
 const P=(i,y)=>[s*path[i][0],y+i*.012,path[i][1]];
 for(const [y,h,color] of [[.625,.128,0x301622],[.704,.018,0xff2738],[.661,.009,0xba1b27]]){
 const q=(i,t)=>{const v=P(i,t);if(y>.625){v[0]+=.003*s;v[2]-=.003}return v};
 quad(q(j,y),q(j+1,y),q(j+1,y+h),q(j,y+h),color)
 }
 }
 continue
 }
 for(const axle of [-1,1]){
 const arc=(i,r)=>[s*1.044,.38+r*sin(i*PI/24),axle*1.41+r*cos(i*PI/24)/length];
 for(let i=0;i<24;i++)quad(arc(i,.382),arc(i,.419),arc(i+1,.419),arc(i+1,.382),k,.49+.65*sin(i*PI/24))
 }
 for(const t of [-1,1]){
 const Z=t*1.41,n=60;
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)/length];
 for(let i=0;i<n;i++){
 quad(ring(i,.38,.83),ring(i,.38,1.06),ring(i+1,.38,1.06),ring(i+1,.38,.83),rubber);
 quad(ring(i,.38,1.06),ring(i,.25,1.065),ring(i+1,.25,1.065),ring(i+1,.38,1.06),trim);
 {
 quad(ring(i,.25,1.065),ring(i,.221,1.073),ring(i+1,.221,1.073),ring(i+1,.25,1.065),0xc2cbd1,.82+.27*cos(i*2*PI/n));
 quad(ring(i,.221,1.069),ring(i,0,1.069),ring(i+1,0,1.069),ring(i+1,.221,1.069),0x313944);
 quad(ring(i,.195,1.071),ring(i,.081,1.071),ring(i+1,.081,1.071),ring(i+1,.195,1.071),0x84888c,.74+.16*cos(i*PI/15));
 if(i>9&&i<21)quad(ring(i,.209,1.074),ring(i,.123,1.074),ring(i+1,.123,1.074),ring(i+1,.209,1.074),[1,3,8].includes(id)?0xbd2920:0x292d34);
 surface=-4;
 if(i%[6,5,10,6,12,5,10,6,5,12][id]===0){
 const width=tall||pickup?2.3:1.1;
 quad(ring(i,.23,1.078),ring(i+width,.23,1.078),ring(i+4,.044,1.081),ring(i,.044,1.081),0xd5dadf,.81+.18*cos(i*PI/30));
 if(id===1||id===8)quad(ring(i+2,.23,1.078),ring(i+2.6,.23,1.078),ring(i+2,.075,1.081),ring(i+1,.075,1.081),0x9ba3ac)
 }
 quad(ring(i,.059,1.082),ring(i,0,1.082),ring(i+1,0,1.082),ring(i+1,.059,1.082),0x8b98a3);
 surface=-1
 }
 }
 }
 }
 if(id===1){
 box(0,1.25,-1.989,2.13,.062,.279,trim);
 for(const s of [-1,1]){box(s*.658,1.01,-1.967,.05,.25,.12,trim);box(s*1.046,1.19,-1.998,.036,.182,.382,k)}
 }
 if(id===4||id===7)for(const s of [-1,1]){
 box(s*.62,1.535,-.58,.062,.066,1.97,trim);
 box(s*.975,.16,0,.14,.145,2.12,trim)
 }
 if(open){
 box(0,.67,-.08,1.64,.25,2.27,trim);
 for(const s of [-1,1]){box(s*.415,.81,-.46,.59,.386,.19,0x572c20);box(s*.415,1.18,-.47,.349,.176,.153,trim)}
 quad([-.86,.948,.83],[.86,.948,.83],[.69,1.386,.446],[-.69,1.386,.446],0x334e65)
 }
 if(pickup){
 box(0,.818,-1.603,1.577,.048,1.342,trim);
 for(let i=-5;i<=5;i++)box(i*.132,.86,-1.615,.045,.04,1.27,0x3f4751);
 box(0,.85,-1.25,1.58,.231,.078,trim)
 }
 if(sedan)for(const side of [-1,1])box(side*.992,.78,.41,.038,.034,.226,0xc7d5e3);
 if(id===8){
 for(let j=0;j<8;j++)box(0,1.102+j*.011,-1.95+j*.135,1.43,.026,.088,trim);
 for(const side of [-1,1])for(let j=0;j<6;j++)box(side*1.041,.39+j*.061,-.74,.028,.04,.39,trim)
 }
 if(id===2||id===7)box(0,1.46,-1.96,1.67,.059,.34,k);
 if(id===5||id===9||id===4){
 const W=id===5?.86:1.07;
 box(0,.463,2.234,W,.34,.051,trim);
 for(let j=-7;j<=7;j++)box(j*W/16,.47,2.266,.017,.32,.012,id===5?0xb5bdc6:0x464f5a)
 }
 if(id===9)for(const side of [-1,1]){
 box(side*1.033,.164,0,.165,.092,2.05,trim);
 box(side*.864,1.08,-1.6,.115,.045,1.2,trim)
 }
 box(0,.297,-2.24,1.64,.084,.077,trim);
 box(0,.18,-2.217,1.76,.052,.166,rubber);
 for(let i=-3;i<=3;i++)box(i*.118,.155,-2.217,.022,.135,.151,trim);
 if([0,3,8].includes(id))panel(0,.625,-2.275,1.69,id===8?.085:.134,4,624,1016,144,true);
 else for(const side of [-1,1]){
 const vertical=id===2||id===9;
 panel(side*(vertical?.69:.582),vertical?.49:.635,-2.275,vertical?.208:.484,vertical?.406:id===5?.098:.155,side<0?744:4,624,276,144,true)
 }
 panel(0,.369,-2.285,.529,.239,4,4,1016,264);
 panel(0,.227,2.267,.512,.223,4,4,1016,264);
 box(0,.245,2.205,1.33,.167,.065,trim);
 for(let i=0;i<4;i++)box(0,.263+i*.04,2.244,1.23,.008,.024,0x57636a);
 for(let i=0;i<data.length;i+=8){
 if(data[i+6]===-1&&data[i+3]===data[i+4]&&data[i+4]===data[i+5]&&data[i+3]>.47){
 data[i+6]=20
 }
 data[i+2]*=length;
 if(data[i+1]>.79)data[i+1]+=(height-1)*1.45*min(1,(data[i+1]-.79)/.7)
 }
 return mesh()
}
let player;const cars=[white,gold,0x3c5361,0x44618f].map((k,i)=>car(k,i===0&&!!models.car));
const blocks=[],walls=[],parks=[],N=10,L=64,B=N*L/2;
// Continuous land beneath the outlying districts. Leave the sunken road open.
surface=101;box(0,-16,0,6200,0,6200,0x556853);surface=-1;
for(const [x0,x1] of [[-332,52],[76,2732]])for(let u=x0;u<x1;u+=8)box(u+4,-.34,0,8,0,2600,0x6a795c);
for(const sign of [-1,1])box(64,-.34,sign*680,24,0,1240,0x6a795c);
surface=-3;
for(let u=-328;u<=328;u+=8)if(u<56||u>72)box(u,0,0,8,0,664,0x555960);
for(const sign of [-1,1]){
 box(64,0,sign*194,24,0,276,0x555960);
 box(64+sign*10,0,0,4,0,112,0x555960)
}
box(64,0,0,16,0,16,0x555960);surface=-1;
let under=false;
function trench(z){
 const t=max(0,min(1,(56-abs(z))/45));return -6.3*t*t*(3-2*t)
}
for(let i=-56;i<56;i++){
 const h=trench(i),H=trench(i+1);
 const band=(l,r,y,k)=>quad([l,h+y,i],[r,h+y,i],[r,H+y,i+1],[l,H+y,i+1],k);
 band(56,72,0,0x42494f);band(63.91,64.09,.036,0xf3ba4f);
 for(const side of [-1,1]){
 const X=64+side*8;
 band(X-side*1.1,X-side*.92,.04,white);
 quad([X,h,i],[X,H,i+1],[X,0,i+1],[X,0,i],i%6?0x939da0:0x879093);
 if(abs(i)<42)quad([X-side*.04,h+.48,i],[X-side*.04,H+.48,i+1],[X-side*.04,H+.7,i+1],[X-side*.04,h+.7,i],0xe5ba52)
 }
}
box(64,-.58,0,16,0,16,0x566067);
for(const side of [-1,1]){
 box(64,-.58,side*7.96,16,.58,.14,0x858f95);
 box(64,.015,side*7.96,16,.7,.17,0xb6bcc1);
 for(const sign of [-1,1])box(64+side*8.06,0,sign*32,.26,.75,48,0xa8b2b5);
 for(let i=-6;i<=6;i+=4)box(64+side*4,-.68,i,1.6,.1,.48,0xffedc1)
}
const ground=mesh();
for(const [u,v] of [[-1,-1],[3,-1],[-1,3]])vertex(u,v,0,white,1,-9,0);
const skyMesh=mesh(),skyView=loc('skyView'),skyPitch=loc('skyPitch');
// Layered sprays of leaves with a transparent silhouette.
texture(4,512,q=>{
 let seed=41;
 const random=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let j=0;j<120;j++){
 const a=random()*PI*2,r=Math.sqrt(random()),X=256+(164+26*sin(a*7))*r*sin(a),Y=256+(164+26*cos(a*5))*r*cos(a);
 q.strokeStyle='#473c2c';q.lineWidth=1.6;q.beginPath();q.moveTo(256,382);q.quadraticCurveTo(248,Y+85,X,Y);q.stroke();
 for(let k=0;k<180;k++){
 const u=random()*PI*2,d=65*Math.sqrt(random()),y=Y+sin(u)*d;
 const l=24+random()*12+(Y-y)*.16-y*.022;
 q.fillStyle='hsl('+(78+random()*25)+',36%,'+l+'%)';
 q.beginPath();q.ellipse(X+d*cos(u),y,3,8,u,0,PI*2);q.fill()
 }
 }
});
function tree(x,z){
 walls.push([x,z,.22,.22]);shadowList.push([x,z,3.8,3.8,5]);
 const H=5.4+rand()*3.2,phase=rand()*PI*2,width=H*(.22+rand()*.12);
 const tint=[0xadc47d,0xcae8b0,0xf4e895,0xc1d9ad,0xdfe6b6][Math.floor(rand()*5)];
 function branch(A,B,r,R){
 const point=(P,i,v)=>[P[0]+cos(i*PI/3)*v,P[1],P[2]+sin(i*PI/3)*v];
 for(let i=0;i<6;i++)quad(point(A,i,r),point(A,i+1,r),point(B,i+1,R),point(B,i,R),0x655345,.76+.22*cos(i*PI/3))
 }
 const fork=[x+.16*cos(phase),H*.4,z+.16*sin(phase)];
 branch([x,.08,z],fork,.193,.108);
 for(let j=0;j<8;j++){
 const angle=phase+j*2.4,r=width*(1-j/9)*.72;
 const X=x+r*cos(angle),Z=z+r*sin(angle),Y=H*(.52+j*.049);
 branch(fork,[X,Y,Z],.074,.022);
 for(let k=0;k<3;k++){
 const a=angle+k*PI/3,span=width*(.52+.18*sin(j*7+x));
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1,d=(u*2-1)*span;
 vertex(X+d*cos(a),Y+(.5-v)*span*2.16,Z+d*sin(a),tint,.83+.058*j+.12*cos(angle),4+u,v)
 }
 }
 }
}
// The same centre lines drive the road mesh, map, route and recovery.
const boulevards=[-192,0,192];
function bend(base,z){
 if(abs(z)>=256||base===0&&z<0)return base;
 const q=(z+256)/256;
 return base+(base===0?26*sin(PI*q)**2*sin(2*PI*q):base<0?24*sin(PI*q)*sin(2*PI*q):22*sin(2*PI*q)*sin(PI*q)+9*sin(4*PI*q))
}
function district(base,j){
 const z0=j*64;
 const color=base===192?0xa6aaa5:base===0?0x9e9e98:0xb1afa3;
 for(let i=0;i<32;i++){
 const z=z0+i*2,X=bend(base,z),Y=bend(base,z+2);
 function strip(l,r,L,R,h,k){
 quad([l,h,z],[r,h,z],[R,h,z+2],[L,h,z+2],k)
 }
 if(i>=4&&i<28){
 surface=-2;
 strip(base-56,X-8,base-56,Y-8,.025,color);strip(X+8,base+56,Y+8,base+56,.025,color);
 surface=-3;strip(X-8,X+8,Y-8,Y+8,.03,0x52575d);
 surface=-2;
 for(const side of [-1,1]){
 const m=X+side*7.17,n=Y+side*7.17;
 strip(m-.088,m+.088,n-.088,n+.088,.063,white);
 const a=X+side*8,b=Y+side*8;
 strip(a-.23,a+.23,b-.23,b+.23,.08,0xc7c4b8)
 }
 if(i%4<2)strip(X-.1,X+.1,Y-.1,Y+.1,.065,0xffc45a)
 }else{
 for(let side of [-1,1]){
 const e=base+side*56,t=bend(base,Math.round(z/64)*64)+side*10;
 if(i===0)quad([e,.05,z],[t,.05,z],[t,.05,z+.16],[e,.05,z+.16],0xf9cb66);
 if(i===3||i===28){const Z=z+(i===3?1:0);quad([e,.046,Z],[t,.046,Z],[t,.046,Z+.15],[e,.046,Z+.15],white)}
 }
 }
 }
 surface=-1;
 for(const sign of [-1,1]){
 for(let t of [14,26,39,51]){
 const z=z0+t,X=bend(base,z)+sign*(14+rand()*3);
 tree(X,z)
 if(t===14||t===39){
 const pole=bend(base,z)+sign*9;
 box(pole,.05,z,.15,6.8,.15,dark);box(pole-sign,6.76,z,2.14,.12,.15,dark);
 box(pole-2*sign,6.62,z,.96,.14,.39,white)
 }
 }
 // Infill between the boulevard and the outer row of towers.
 for(const t of [20,44]){
 const Z=z0+t,edge=sign>0?max(...Array.from({length:19},(_,i)=>bend(base,Z+i-9))):min(...Array.from({length:19},(_,i)=>bend(base,Z+i-9)));
 const X=edge+sign*26;
 if(sign*(X-base)>30||sign*(X-base)<5||j===1&&sign>0&&base>=0)continue;
 walls.push([X,Z,6,9]);tower(X,Z,12,18,18+3*Math.floor(rand()*19),white)
 }
 for(const t of [19,45]){
 const X=base+sign*45,Z=z0+t;
 if(abs(X-bend(base,Z))<26||((base===0||base===192)&&j===1)&&sign===1)continue;
 const h=base<0?24+3*Math.floor(rand()*17):base===0?54+3*Math.floor(rand()*34):24+3*Math.floor(rand()*21);
 walls.push([X,Z,7,8]);tower(X,Z,14,16,h,0xc8bfa7)
 }
 }
 if(base===0&&j===1){
 const X=base+43,Z=z0+32;
 box(X,.03,Z,17,.27,34,0xe0d9c9);box(X,.3,Z,16,0,33,0x489aa7);
 walls.push([X,Z,8.5,17]);
 for(let t of [-9,0,9])box(X,.32,Z+t,.24,2.2,.24,0xc7edf1)
 }
 if(base===192&&j===1){
 // Observation wheel on the promenade
 const X=base+43,Z=z0+32;
 for(const side of [-1,1]){
 for(const dist of [8,16]){
 const u=X-dist,v=Z+side*14;
 if(abs(u-bend(base,v))<11)continue;
 tree(u,v);box(u,.07,v,2,.43,2,0x938878);
 box(u,.5,v,1.8,.06,1.8,0x486339);
 walls.push([u,v,1,1])
 }
 for(let n=0;n<4;n++)box(X-10,.042,Z+side*(3+n*2),12,0,.13,0xddd4c1)
 }
 walls.push([X,Z,4,19]);box(X,.1,Z,8,.7,37,0x797f85);
 const beam=(A,B,r,k)=>{
 const dy=B[1]-A[1],dz=B[2]-A[2],l=hypot(dy,dz)||1;
 const P=(a,i)=>[a[0]+r*cos(i*PI/3),a[1]+r*sin(i*PI/3)*dz/l,a[2]-r*sin(i*PI/3)*dy/l];
 for(let i=0;i<6;i++)quad(P(A,i),P(A,i+1),P(B,i+1),P(B,i),k,.83+.16*cos(i*PI/3))
 };
 for(const side of [-1,1]){
 const P=(i,r,w=1.5)=>[X+side*w,22+r*cos(i*PI/36),Z+r*sin(i*PI/36)];
 for(const foot of [-1,1])beam([X+side*3,.6,Z+foot*10],P(0,0,2.4),.52,white);
 surface=110;
 for(let i=0;i<72;i++){
 for(const radius of [17,18])beam(P(i,radius),P(i+1,radius),.12,white);
 beam(P(i,17+i%2),P(i+1,18-i%2),.075,0xc97b53);
 if(i%2===0)beam(P(i+6,1),P(i,17),.046,0xc3ced2);
 if(side>0&&i%3===0){
 const [,y,z]=P(i,18);const start=data.length;surface=111;
 box(X,y-.1,z,3.4,.18,.19,white);
 box(X,y-2.1,z,2.35,1.94,2.09,0x284656);
 for(const h of [-2.2,-.51])box(X,y+h,z,2.51,.39,2.26,i%2?0xbd4336:0xe1a145);
 for(const t of [-1,1])box(X,y-1.9,z+t*.92,2.41,1.5,.093,white);
 for(let n=start+7;n<data.length;n+=8)data[n]=i*PI/36;surface=110
 }
 }
 surface=-1;
 }
 box(X,21,Z,5.6,2,2,0xcd4938)
 }
 blocks.push({x:base,z:z0+32,m:mesh()})
}

for(const base of boulevards)for(let j=base===0?0:-4;j<4;j++)district(base,j);
for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
 const x=i*L,z=j*L;surface=-2;
 const altered=i>=-4&&j>=-4&&i<4&&j<4&&boulevards.some(b=>(b!==0||j>=0)&&(x===b||x+64===b));
 for(let r=0;r<2;r++){
 if(r?j===5:i===5)continue;
 if(altered&&(!r||boulevards.includes(x))||r&&i===1&&(j===-1||j===0))continue;
 const line=(a,b,w,d,k)=>box(x+(r?b:a),.04,z+(r?a:b),r?d:w,0,r?w:d,k);
 for(let t=13;t<54;t+=8)line(t,0,4,.16,0xffcd73);
 for(const side of [-1,1]){
 line(32,side*7.75,48,.34,0x81878a);
 line(11,side*3.55,.35,6.6,white);
 for(let b of [18,46])line(b,side*7.38,1.1,.42,0x333b42)
 }
 for(const s of [-1,1])line(32,s*7,48,.15,white);
 for(let a of [9,55])for(let b=-6;b<=6;b+=1.5)line(a,b,2,.85,white)
 }
 surface=-1;
 if(i<5&&j<5&&!altered){
 const park=(i*5+j+40)%7===0;
 box(x+32,0,z+32,48,.14,48,park?0x81a262:0xb9b6ae);
 surface=-1;
 if(park){
 parks.push([x,z]);box(x+32,.16,z+32,5,0,48,white);box(x+32,.16,z+32,48,0,5,white);
 box(x+32,.17,z+32,15,.38,15,white);box(x+32,.56,z+32,14,0,14,0x52cddd);
 walls.push([x+32,z+32,7.5,7.5]);
 for(let a of [14,23,41,50])for(let b of [15,49])tree(x+a,z+b)
 }else for(let a of [21,43])for(let b of [21,43]){
 const X=x+a,Z=z+b,w=15+rand()*5,d=15+rand()*5,h=3*Math.floor((hypot(i+.5,j+.5)<2.6?14+rand()*24:4+rand()*15));
 const k=[0xffc28c,0xe8ebde,0xe18675,0x98c4ce,0xffe2a4,0xb1b6cd][Math.floor(rand()*6)];
 walls.push([X,Z,w/2,d/2]);
 if(models.city?.length&&a===21&&b===21)model(models.city[Math.floor(rand()*models.city.length)],X,Z,w,h,d);
 else{
 tower(X,Z,w,d,h,k)
 }
 }
 for(let t of [15,32,49])tree(x+10,z+t);
 for(let a of [10,54]){
 walls.push([x+a,z+10,.11,.11]);box(x+a,.14,z+10,.21,5,.21,dark);box(x+a,5,z+8.8,.35,.25,2.7,dark);box(x+a,4.88,z+7.6,.5,.15,1,white)
 }
 }
 blocks.push({x:x+32,z:z+32,m:mesh()})
}
// Fictional coastal motorway and mountain pass. Heights are relative to the city terrain.
const entries=[[320,0],[-320,0],[320,192],[320,-192],[-320,192]];
for(const s of [-1,1]){
 // Long continuous parapets avoid coincident faces along the perimeter.
 box(0,0,s*331,662,.65,.48,0x838c90);
 let start=-331;
 const openings=entries.filter(e=>Math.sign(e[0])===s).sort((a,b)=>a[1]-b[1]);
 for(const [X,Z] of [...openings,[0,331]]){
 const w=X?(s<0?6.5:Z===192?6:9):0,end=Z-w;
 box(s*331,0,(start+end)/2,.48,.65,end-start,0x838c90);start=Z+w
 }
}
const coast=mesh();
const routes=[],bins=new Map(),binKey=(x,z)=>Math.floor(x/40)*10000+Math.floor(z/40);
function nearest(x,z){
 let best=Infinity,result=null;
 for(const seg of bins.get(binKey(x,z))||[]){
 const {A,B,dx,dz,len,road}=seg;
 const t=max(0,min(1,((x-A.x)*dx+(z-A.z)*dz)/(len*len)));
 const X=A.x+t*dx,Z=A.z+t*dz,d=(X-x)**2+(Z-z)**2;
 if(d>=best)continue;
 best=d;result={x:X,z:Z,d:Math.sqrt(d),road,h:A.h+t*(B.h-A.h),km:A.km+t*len,heading:Math.atan2(dx,dz)}
 }
 return result
}
function onRoute(x,z){
 const n=nearest(x,z);return n&&n.d<n.road.width
}
function heightAt(x,z){
 if(under&&abs(x-64)<11&&abs(z)<56)return trench(z);
 if(abs(x)<=330)return elevation(x);
 const n=nearest(x,z);if(!n)return elevation(x);
 // Smooth tangent changes across adjacent spline samples without changing the deck.
 const list=n.road.points;
 let lo=0,hi=list.length-1;
 while(hi-lo>1){const j=(lo+hi)>>1;if(list[j].km<=n.km)lo=j;else hi=j}
 const A=list[max(0,lo-1)],B=list[lo],C=list[hi],D=list[min(list.length-1,hi+1)];
 const span=C.km-B.km,t=(n.km-B.km)/span,u=span*(C.h-A.h)/(C.km-A.km),v=span*(D.h-B.h)/(D.km-B.km);
 return elevation(x)+B.h+t*(u+t*(3*(C.h-B.h)-2*u-v+t*(u+v-2*(C.h-B.h))))
}
function makeRoute(name,mountain,knots,width){
 const points=[],road={name,mountain,points,width,length:0};routes.push(road);
 for(let j=0;j<knots.length-1;j++){
 const A=knots[max(0,j-1)],B=knots[j],C=knots[j+1],D=knots[min(j+2,knots.length-1)];
 const count=Math.ceil(hypot(C[0]-B[0],C[1]-B[1])/4);
 for(let i=0;i<count;i++){
 const t=i/count;
 const [x,z,h]=B.map((b,k)=>{
 const u=(C[k]-A[k])*.5,v=(D[k]-b)*.5,w=C[k]-b;
 return b+t*(u+t*(3*w-2*u-v+t*(u+v-2*w)))
 });
 points.push({x,z,h:max(0,h)})
 }
 }
 const [x,z,h]=knots.at(-1);points.push({x,z,h});
 for(let i=0;i<points.length;i++){
 const A=points[i],B=points[i+1]||A,P=points[i-1]||A;
 A.a=Math.atan2(B.x-P.x,B.z-P.z);A.km=road.length;
 if(A===B)break;
 const dx=B.x-A.x,dz=B.z-A.z,len=hypot(dx,dz),seg={A,B,dx,dz,len,road};
 road.length+=len;
 for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
 const key=binKey(A.x+40*u,A.z+40*v);
 if(!bins.has(key))bins.set(key,[]);
 bins.get(key).push(seg)
 }
 }
 return road
}
const express=makeRoute('蒼灯環岸線',false,[
 [332,0,0],[365,0,0],[480,0,9],[585,24,17],[660,96,21],[680,192,22],[680,300,22],[680,400,22],
 [753,620,29],[955,754,37],[1260,780,27],[1490,671,19],[1680,738,24],[1880,720,32],[2020,540,39],
 [1980,307,33],[1820,120,24],[1810,-90,22],[1970,-360,30],[1900,-628,38],[1640,-740,29],
 [1370,-663,24],[1210,-474,18],[1030,-430,25],[818,-528,32],[636,-482,24],[554,-300,17],[460,-202,8],[367,-192,0],[332,-192,0]
],9);
const ramp=makeRoute('星汀連絡ランプ',false,[[332,192,0],[363,192,0],[480,192,10],[565,200,18],[622,218,22],[664,260,22],[680,322,22]],6);
const pass=makeRoute('翠折峠',true,[
 [-332,0,0],[-380,0,0],[-460,-9,6],[-520,-64,13],[-590,-95,19],[-694,-71,25],[-746,-111,30],[-716,-165,36],
 [-582,-214,44],[-550,-268,49],[-610,-302,55],[-810,-265,66],[-913,-193,73],[-979,-70,82],[-1080,-20,90],
 [-1214,-56,99],[-1290,20,109],[-1220,114,110],[-1058,120,102],[-973,185,94],[-1020,248,87],
 [-1180,291,75],[-1214,360,69],[-1104,412,60],[-909,344,51],[-818,238,42],[-723,187,35],
 [-625,255,27],[-513,274,18],[-442,210,7],[-376,192,0],[-332,192,0]
],6.5);
// Signs use original names, artwork and route numbering.
texture(5,1024,q=>{
 const names=['蒼灯 IC   /   環岸線','星汀 IC   /   北行','凪架 IC   /   環岸線','翠折峠   /   登り口','風枝口   /   翠折峠','市街地   /   出口','この先 合流','峠頂上   125 m'];
 names.forEach((name,i)=>{
 const y=i*128;q.fillStyle=i===3||i===4||i===7?'#295377':'#14604f';q.fillRect(0,y,1024,128);
 q.strokeStyle='#eff6eb';q.lineWidth=4;q.strokeRect(9,y+6,1006,116);
 q.fillStyle='#f5f7ed';q.font='bold 68px sans-serif';q.textAlign='center';q.fillText('↑  '+name,512,y+87,960)
 })
});
function roadMesh(road){
 const {points,mountain,width:w}=road;
 const at=(p,d,y)=>[p.x+cos(p.a)*d,p.h+y,p.z-sin(p.a)*d];
 function board(p,id,reverse){
 const shift=reverse?1:-1;
 for(const s of [-1,1]){
 const [x,y,z]=at(p,s*(w-.35),0);box(x,y,z,.19,6.9,.19,0x8a9799)
 }
 const bar=(d,y)=>at(p,d,y);
 quad(bar(-w,6.6),bar(w,6.6),bar(w,6.87),bar(-w,6.87),0x697982);
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1;
 vertex(...bar(shift*(.5-u)*10,5.1+v*1.47),white,1,6.002+u*.996,(id+(v?.012:.988))/8)
 }
 }
 for(let i=0;i<points.length-1;i++){
 const A=points[i],B=points[i+1];
 const strip=(l,r,h,k,top=h)=>quad(at(A,l,h),at(A,r,top),at(B,r,top),at(B,l,h),k);
 const merge=road===ramp&&A.z>243||road===express&&A.z>235&&A.z<336&&A.x<700;
 const y=road===ramp?.026:0;
 strip(-w,w,y,mountain?0x484e52:0x434950);
 if(!merge){
 strip(-.085,.085,y+.027,mountain?0xf3a243:0xffcb53);
 if(!mountain&&w>7&&i%3===0)for(const d of [-4.2,4.2])strip(d-.09,d+.09,.034,white)
 }
 for(const side of [-1,1]){
 // Only retain an outer rail while its full segment is outside the other deck.
 if(merge){
 const other=road===ramp?express:ramp;
 const overlaps=[A,B].some(p=>{
 const [X,,Z]=at(p,side*w);
 return other.points.some(q=>abs(X-q.x)<other.width+.7&&hypot(X-q.x,Z-q.z)<other.width+.7)
 });
 if(overlaps||road===ramp&&A.z>284)continue
 }
 const edge=w*side;
 strip(edge-side*.76,edge-side*.58,y+.036,white);
 strip(edge,edge,.01,mountain?0x63716f:0x888f93,mountain?.42:1.08);
 strip(edge,edge+side*.33,mountain?.42:1.08,0xd2d4c9);
 if(mountain){
 strip(edge,edge,.59,0xb8bdba,.83);
 if(i%2===0){const [x,h,z]=at(A,edge,0);box(x,h,z,.14,.85,.14,0x626d67)}
 }else strip(edge,edge,-1.48,0x5a6369);
 if(i%5===0){const [x,h,z]=at(A,edge,mountain?.78:1.09);box(x,h,z,.21,.16,.21,0xffb342)}
 if(i%10===0&&!mountain){
 const [x,h,z]=at(A,edge,1);box(x,h,z,.14,7,.14,0x59666c);
 box(x,h+7,z,1.3,.18,.6,0xf6edd4)
 }
 }
 if(!mountain){
 strip(-w,w,-1.44,0x525963);
 if(!merge&&i%10===0&&A.h>2){box(A.x,-2,A.z,3,A.h+1,3,0x929799);box(A.x,A.h-2.4,A.z,6,1.1,6,0x838d90)}
 }else{
 for(const side of [-1,1]){
 strip(w*side,11*side,-.04,0x687952,-.6);
 strip(11*side,17*side,-.6,0x536842,-4.3);
 strip(17*side,19*side,-4.3,0x485940,-15);
 }
 }
 // A pair of cable-stayed pylons marks the high crossing.
 if(road===express&&i>=409&&i<=489){
 for(const side of [-1,1]){
 const anchor=i<449?429:469,top=points[anchor],d=side*(w+.72);
 if(i===anchor){
 const [x,h,z]=at(top,d,0);
 box(x,-2,z,1.45,h+37,1.45,0xdddcd4);
 box(x,h+35,z,1.5,.32,1.5,0xff563b);
 const edge=(s,y)=>at(top,s*(w+.72),y);
 quad(edge(-1,29),edge(1,29),edge(1,30.5),edge(-1,30.5),0xcccac5)
 }
 if(i%3===0){
 const T=at(top,d,33-abs(i-anchor)*.38),U=at(A,d,.1);
 const shift=P=>[P[0],P[1]+.21,P[2]];
 quad(U,T,shift(T),shift(U),0xd8d6cd)
 }
 }
 }
 // Short concrete avalanche gallery with open windows on the valley side.
 if(mountain&&i>=266&&i<=307){
 strip(-w-.4,w+.4,6.25,0x969996);
 strip(-w,-w,0,0x727979,6.3);
 strip(-w,-w,1.12,0xd1ad59,1.32);
 if(i%2===0){
 const [x,h,z]=at(A,w,0);box(x,h,z,.64,6.4,.64,0xb9b9af);
 const [u,v,b]=at(A,0,6.15);box(u,v,b,1.7,.11,.64,0xfff5d3)
 }
 }
 if(i===5)board(A,mountain?3:road===ramp?1:0,false);
 if(i===points.length-7&&road!==ramp)board(A,mountain?4:2,true);
 if(i===points.length-(road===ramp?34:19))board(A,road===ramp?6:5,false);
 if(i===18)board(A,5,true);
 if(road===express&&i===131)board(A,1,true);
 if(mountain&&i===Math.floor(points.length*.54))board(A,7,false);
 if(i%12===11||i===points.length-2)blocks.push({x:A.x,z:A.z,m:mesh()})
 }
}
for(const road of routes)roadMesh(road);
// Continuous ground beneath distant towers and viaducts.
for(const s of [-1,1])for(let i=-306;i<=306;i+=36){
 const z=s*392;
 box(i,-2,z,36,2,72,0x727978);
 tower(i,z,24+rand()*6,27,3*(8+Math.floor(rand()*24)),white);
 blocks.push({x:i,z,m:mesh()})
}
for(let X=430;X<2070;X+=84)for(let Z=-800;Z<860;Z+=84){
 const n=nearest(X,Z);
 if(n&&n.d<54||!n&&rand()<.68||rand()<.21)continue;
 box(X,-.4,Z,82,.4,82,0x70797a);
 box(X,.01,Z,80,.17,80,0xa3a49d);
 for(const side of [-1,1]){
 box(X+side*38,.17,Z,.56,.75,76,0xc5c6bd);
 box(X,.17,Z+side*38,76,.75,.56,0xc5c6bd)
 }
 tower(X,Z,24+rand()*16,30,3*(8+Math.floor(rand()*26)),white);
 blocks.push({x:X,z:Z,m:mesh()})
}
// A height field cut to the road shoulder, with ridges beyond the bends.
function ridge(x,z){
 const n=nearest(x,z),base=max(0,min(1,(-x-332)/940))*105;
 const raw=base+(18+33*sin(x*.018+z*.009)+22*cos(z*.031))*min(1,base/32);
 if(!n)return raw;
 const f=min(1,max(0,(n.d-18)/27));
 return (n.h-2.8-max(0,n.d-9)*.3)*(1-f)+raw*f
}
for(let X=-1676;X< -332;X+=64)for(let Z=-640;Z<768;Z+=64){
 const P=(x,z)=>[x,ridge(x,z),z];
 for(let i=0;i<8;i++)for(let j=0;j<8;j++){
 const x=X+i*8,z=Z+j*8;if(x>=-332)continue;
 const A=P(x,z),B=P(x+8,z),C=P(x+8,z+8),D=P(x,z+8);
 quad(A,B,C,D,abs(A[1]-B[1])>5?0x646959:0x486139,.88+.13*sin(z*.06)+.09*cos(x*.081))
 }
 for(let i=0;i<19;i++){
 const x=X+rand()*64,z=Z+rand()*64,n=nearest(x,z);
 if(x> -336||n&&n.d<13)continue;
 // Interpolate the same two terrain triangles used beneath this tree.
 const u=X+8*Math.floor((x-X)/8),v=Z+8*Math.floor((z-Z)/8),a=(x-u)/8,b=(z-v)/8;
 const y=(1-max(a,b))*ridge(u,v)+min(a,b)*ridge(u+8,v+8)+abs(a-b)*(a>b?ridge(u+8,v):ridge(u,v+8));
 const h=7+rand()*10;
 box(x,y-1.5,z,.34,h*.67,.34,0x524437);
 const color=[0x8fb18e,0x739d85,0xb9ca8a,0x92b593][i%4];
 for(let k=0;k<4;k++){
 const angle=x+k*PI/4;
 for(let layer=0;layer<2;layer++)for(const corner of [0,1,3,0,3,2]){
 const U=corner&1,V=corner>>1,d=(2*U-1)*h*(layer?.19:.28);
 vertex(x+d*cos(angle),y+h*(.78+layer*.29-V*.62),z+d*sin(angle),color,.8+.23*layer+.1*cos(angle),4+U,V)
 }
 }
 }
 blocks.push({x:X+32,z:Z+32,m:mesh()})
}
bakeShadows();
for(const s of [-1,1]){box(s*6,0,0,.65,6,.65,gold);box(s*6,1,0,.7,1,.7,dark)}
box(0,6,0,12.65,.8,.65,gold);for(let i=-5;i<=5;i+=2)box(i,6,-.34,1,.8,.08,dark);
const gate=mesh();
const route=[[0,96,0],[192,160,0],[192,-32,0],[32,-192,1],[-192,-96,0],[-192,160,0],[0,32,0]].map(([u,w,r])=>r?[u,w,r]:[bend(u,w),w,r]);
// Rounded rectangular routes tangent to each road, with left-hand lanes.
const traffic=[];
// Separate nested loops avoid crossing and merging conflicts.
for(const X of [64,128,256]){
 for(const dir of [-1,1]){
 const w=X+dir*3.5,h=w,R=9,A=2*(w-R),B=A,C=PI*R/2;
 const length=2*(A+B)+4*C;
 function point(distance){
 let d=(distance+length)%length;
 for(let i=0;i<4;i++){
 const side=i%2?B:A,angle=i*PI/2;
 const cx=[w-R,w-R,R-w,R-w][i],cz=[R-h,h-R,h-R,R-h][i];
 const turn=min(PI/2,max(0,(d-side)/R)),u=angle+turn;
 if(d<=side+C)return {x:cx+min(0,d-side)*cos(angle)+R*sin(u),z:cz+min(0,d-side)*sin(angle)-R*cos(u),angle:PI/2-u+(dir<0?PI:0)};
 d-=side+C
 }
 }
 const count=X/64+2,phase=rand()*length;
 for(let n=0;n<count;n++){
 const t=(phase+n*length/count)%length;
 traffic.push({...point(t),t,point,length,dir,v:9+X/80,wait:0,dx:0,dz:0,speed:0,lift:0,up:0,tilt:0})
 }
 }
}
let x=-3.5,z=0,a=0,cam=0,v=0,stage=0,time=0,done=false,paused=false,keys={},mode=2,last=0;
const map=$('map').getContext('2d'),clamp=(n,l,h)=>max(l,min(h,n));
let scale=1,slowFrames=0;
function resize(){
 canvas.width=Math.round(scale*min(innerWidth*(mode===2?min(1.5,window.devicePixelRatio||1):1),[960,560,2048][mode]));canvas.height=Math.round(canvas.width*innerHeight/innerWidth);g.viewport(0,0,canvas.width,canvas.height)
}
onresize=resize;resize();
$('quality').onclick=()=>{mode=(mode+1)%3;scale=1;slowFrames=0;$('quality').textContent=['軽量','最軽量','高画質'][mode];resize()};
function reset(){
 if(under){x=64;a=cos(a)>0?0:PI;z=clamp(z,-55,55)}
 air.lift=air.up=air.tilt=0;
document.body.classList.toggle('driver',driver);
 gear=0;clutch=0;running=true;rpm=850;noticeTime=0;
 if(!under&&done){stage=0;time=0;done=false;x=-3.5;z=0;a=0}
 else if(!under&&abs(x)>330&&nearest(x,z)){
 const n=nearest(x,z);x=n.x;z=n.z;a=n.heading+(cos(a-n.heading)<0?PI:0)
 }
 else if(!under){const roads=Array.from({length:11},(_,i)=>(i-5)*64).map(u=>boulevards.includes(u)?bend(u,clamp(z,-256,256)):u);
 const near=roads.sort((a,b)=>abs(x-a)-abs(x-b))[0];
 if(abs(x-near)<abs(z-Math.round(z/L)*L)){x=near;a=z>0?PI:0}else{z=Math.round(z/L)*L;a=x>0?-PI/2:PI/2}}
 particles.length=tracks.length=0;previousTires=null;smokeClock=hitClock=0;brakeGlow=driftGrip=v=vx=vz=yaw=wheel=impact=0;cam=a
}
// Synthesized four-stroke engine. Create the audio graph only on user request.
let audio,motor,level,filter,sound=false;
$('sound').onclick=()=>{
 if(!audio){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio){$('sound').textContent='音声非対応';return}
 audio=new Audio();motor=audio.createOscillator();filter=audio.createBiquadFilter();level=audio.createGain();
 motor.type='sawtooth';filter.type='lowpass';level.gain.value=0;
 motor.connect(filter);filter.connect(level);level.connect(audio.destination);motor.start()
 }
 audio.resume();sound=!sound;$('sound').textContent=sound?'音 ON':'音 OFF';audioUpdate()
};
function audioUpdate(){
 if(!audio)return;
 const now=audio.currentTime;
 if(mobility!=='car'){
 motor.frequency.setTargetAtTime(46+train.speed*6.6,now,.09);
 filter.frequency.setTargetAtTime(125+train.speed*12,now,.09);
 level.gain.setTargetAtTime(sound&&!paused&&mobility==='train'?.009+train.speed*.0017:0,now,.08);return
 }
 const load=keys.ArrowUp||(!manual&&keys.KeyW);
 motor.frequency.setTargetAtTime(max(23,rpm/30),now,.035);
 filter.frequency.setTargetAtTime(115+rpm*(load?.19:.08),now,.05);
 level.gain.setTargetAtTime(sound&&running&&!paused&&!garage?(load?.072:.032):0,now,.045)
}
function pause(){paused=!paused;clearInputs();$('pause').hidden=!paused;last=0;audioUpdate()}
$('pause').onclick=$('stop').onclick=pause;$('reset').onclick=reset;
onblur=()=>{if(!paused&&!garage)pause()};
// Engine torque, clutch slip and reflected wheel speed (SI units).
let manual=false,gear=0,rpm=850,running=true,clutch=0,notice='',noticeTime=0,cut=false;
const ratios=[0,3.64,2.19,1.52,1.15,.93,.76],slots={KeyQ:1,KeyA:2,KeyW:3,KeyS:4,KeyE:5,KeyD:6,KeyN:0,KeyB:-1};
const ratioOf=n=>(n<0?-3.41:ratios[n])*4.1;
const wheelRPM=(speed,n)=>speed*ratioOf(n)*60/(2*PI*.335);
function message(t){notice=t;noticeTime=1.7}
function toggleMT(){
 manual=!manual;gear=0;clutch=0;running=true;rpm=850;cut=false;
 clearInputs();message(manual?'R を押しながら Q で1速':'オートマチック');
 $('mode').textContent=manual?'MT':'AT';
 $('hint').textContent=manual?'↑ 加速  ← → 操舵  V 制動 ｜ R クラッチ  F 半クラ ｜ N 中立  B 後退':'矢印 / WASD  運転　Space ドリフト　M 変速切替　H 復帰'
}
function shift(n){
 if(n!==0&&!keys.KeyR){message('R でクラッチを切ってください');return}
 const speed=vx*sin(a)+vz*cos(a);
 if(n!==0&&((n<0&&speed>1)||(n>0&&speed< -1))){message('停止してから前後進を切替');return}
 if(wheelRPM(speed,n)>7700){message('回転数が高すぎます');return}
 gear=n;clutch=0;noticeTime=0
}
function power(dt,speed,gas){
 const ratio=ratioOf(gear),sync=wheelRPM(speed,gear);
 const target=!gear||keys.KeyR?0:keys.KeyF?.34:1;
 clutch=target===0?0:clutch+clamp(target-clutch,-dt*12,dt*7);
 if(!running){rpm=0;return speed*Math.exp(-dt*clutch*4)}
 if(rpm>7120)cut=true;else if(rpm<6800)cut=false;
 const throttle=gas&&!cut?(keys.KeyF&&!keys.KeyR?clamp((3700-rpm)/1700,.12,1):1):0;
 const idle=clamp((900-rpm)*.53,0,66);
 const torque=throttle*(158+118*Math.sin(PI*min(rpm,7800)/7800))+idle-12-rpm*.0048;
 const limit=clutch*395;
 const transfer=clamp((rpm-sync)*.65,-limit,limit);
 rpm=clamp(rpm+(torque-transfer)*dt*9.5493/.32,0,8100);
 if(rpm<450&&clutch>.48){running=false;rpm=0;message('エンスト　R を押して再始動');return speed}
 return speed+dt*clamp(transfer*ratio*.91*fleet[selected][5]/(.335*1370),-9,9)
}
function controls(code){
 if(code==='Escape'&&!$('railPanel').hidden){$('railDone').click();return}
 if(code==='KeyP'||code==='Escape'){pause();return}
 if(paused)return;
 if(code==='KeyX'){action();return}
 if(code==="KeyC"){camera();return}
 if(mobility!=='car'){keys[code]=true;return}
 if(code==='KeyM'||code==='KeyJ'){toggleMT();return}
 if(code==='KeyH'||(!manual&&code==='KeyR')){reset();return}
 keys[code]=true;
 if(manual&&code==='KeyR'){clutch=0;if(!running){running=true;rpm=900;message('再始動')}}
 if(manual&&code in slots)shift(slots[code])
}
$('mode').onclick=toggleMT;
onkeydown=e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(garage){
 if(styling){if(e.code==='Escape')setStudio(false);return}
 if(e.target?.tagName==='BUTTON'&&(e.code==='Space'||e.code==='Enter'))return;
 if(e.code==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)depart()}
 else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();choose(selected+(e.code==='ArrowLeft'?-1:1))}
 else if(/^Digit[0-9]$/.test(e.code))choose((Number(e.code.slice(-1))+9)%10);
 return
 }
 if(e.code==='KeyG'&&!paused&&mobility==='car'){enterGarage();return}
 if(e.metaKey||e.altKey||e.ctrlKey||!/^(Key[QWEASDRFVBNMJHPCX]|Arrow(Left|Right|Up|Down)|Space|Escape)$/.test(e.code))return;
 e.preventDefault();if(!e.repeat)controls(e.code)
};
onkeyup=e=>keys[e.code]=false;
const heldButtons=new Map();
function clearInputs(){
 keys={};
 for(const button of heldButtons.values())button.classList.remove('held');
 heldButtons.clear()
}
function releaseButton(e){
 const button=heldButtons.get(e.pointerId);
 if(!button)return;
 heldButtons.delete(e.pointerId);
 if(![...heldButtons.values()].includes(button)){
  button.classList.remove('held');
  keys[button.dataset.k]=false
 }
}
document.addEventListener('contextmenu',e=>{
 if(e.pointerType==='touch'||e.target.closest('#pad')||matchMedia('(pointer:coarse)').matches)e.preventDefault()
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&!garage&&!paused)pause()
});
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{
  if(paused||garage||e.button!==0)return;
  e.preventDefault();
  b.setPointerCapture(e.pointerId);
  heldButtons.set(e.pointerId,b);
  b.classList.add('held');
  keys[b.dataset.k]=true
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=releaseButton
}
function blocked(X,Z){
 if(abs(X)>330)return !onRoute(X,Z);if(abs(Z)>330)return true;
 for(const w of walls)if(abs(X-w[0])<w[2]&&abs(Z-w[1])<w[3])return true;
 return false
}
// Three overlapping discs approximate a rounded chassis. Resolve only inward velocity.
let vx=0,vz=0,wheel=0,yaw=0,impact=0,boom=8,braking=false;
// One streamed batch for skid ribbons, translucent smoke and hot fragments.
const particles=[],tracks=[],effectBuffer=g.createBuffer(),fxPass=loc('fxPass');
let smokeClock=0,hitClock=0,previousTires=null,spin=0;
function sparks(X,Z,nx,nz,speed){
 if(hitClock>0)return;
 hitClock=.105;
 const count=min([16,9,32][mode],Math.ceil(speed*1.5));
 for(let i=0;i<count;i++){
 const across=(rand()-.5)*min(21,speed),away=1+rand()*5;
 particles.push({x:X,y:.32+rand()*.36,z:Z,dx:nx*away-nz*across+vx*.22,dy:1+rand()*5,dz:nz*away+nx*across+vz*.22,age:0,life:.24+rand()*.39,hot:true})
 }
}
function updateFX(dt,sliding){
 hitClock=max(0,hitClock-dt);smokeClock-=dt;
 for(let i=particles.length-1;i>=0;i--){
 const p=particles[i];p.age+=dt;
 if(p.age>=p.life){particles.splice(i,1);continue}
 p.x+=p.dx*dt;p.z+=p.dz*dt;p.y+=p.dy*dt;
 if(p.hot){p.dy-=17*dt;if(p.y<.09){p.y=.09;p.dy=abs(p.dy)*.38;p.dx*=.65;p.dz*=.65}}
 }
 for(const line of tracks)line.age+=dt;
 while(tracks.length&&tracks[0].age>6)tracks.shift();
 if(!sliding){previousTires=null;return}
 if(smokeClock>0)return;
 smokeClock=[.046,.077,.031][mode];
 const s=sin(a),c=cos(a),tires=[];
 for(const sign of [-1,1]){
 const rear=1.41*fleet[selected][3],X=x-rear*s+sign*.92*c,Z=z-rear*c-sign*.92*s;
 const y=under?trench(Z)+.07:abs(X)>330?heightAt(X,Z)-elevation(X)+.065:boulevards.some(b=>(b!==0||Z>0)&&abs(X-b)<56)?.084:abs(X-64*Math.round(X/64))>8&&abs(Z-64*Math.round(Z/64))>8?.19:.066;
 const edges=[[X-.12*c,y,Z+.12*s],[X+.12*c,y,Z-.12*s]];
 if(previousTires)tracks.push({from:previousTires[tires.length],to:edges,age:0});
 tires.push(edges);
 particles.push({x:X,y:.26,z:Z,dx:vx*.09+rand()-.5,dy:.58+rand()*.7,dz:vz*.09+rand()-.5,life:.65+rand()*.56,age:0,hot:false})
 }
 previousTires=tires;
 while(tracks.length>[170,80,290][mode])tracks.shift()
}
function drawFX(s,c){
 if(!tracks.length&&!particles.length)return;
 // Negative u encodes a flat ribbon, positive u encodes a soft radial sprite.
 function ribbon(A,B,C,D,k,alpha){
 for(const pt of [A,B,C,A,C,D])vertex(...pt,k,1,-1,alpha)
 }
 for(const t of tracks)ribbon(t.from[0],t.from[1],t.to[1],t.to[0],0x121519,.64*min(1,6-t.age));
 for(const p of particles){
 const t=p.age/p.life,Y=p.y+heightAt(p.x,p.z)-elevation(p.x);
 if(p.hot){
 const w=.018+.014*(1-t),A=[p.x,Y,p.z],B=[p.x-p.dx*.042,Y-p.dy*.042,p.z-p.dz*.042];
 const edge=(P,k)=>[P[0]+c*w*k,P[1]+w*k*.7,P[2]-s*w*k];
 ribbon(edge(A,-1),edge(A,1),edge(B,1),edge(B,-1),t<.28?0xfff8bc:0xffa02c,1-t*t)
 }else{
 const r=.34+1.18*t;
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,b=i>>1;
 vertex(p.x+(2*u-1)*c*r,Y+(2*b-1)*r,p.z-(2*u-1)*s*r,0xe4e7eb,1,u+2*Math.floor((1-t)*32),b)
 }
 }
 }
 g.bindBuffer(g.ARRAY_BUFFER,effectBuffer);
 g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.DYNAMIC_DRAW);
 g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);
 g.uniform1f(fxPass,1);draw({buf:effectBuffer,n:data.length/8});g.uniform1f(fxPass,0);
 g.depthMask(true);g.disable(g.BLEND);data=[]
}
const roll=loc('roll');
function hit(nx,nz,depth,offset,other=null){
 const lever=offset*(cos(a)*nx-sin(a)*nz);
 const rel=(vx-(other?.dx||0))*nx+(vz-(other?.dz||0))*nz+yaw*lever;
 const push=depth;
 x+=push*nx;z+=push*nz;

 if(rel>=0)return;
 const impulse=-rel*(1+clamp((-rel-5)*.019,0,.5))/(1+lever*lever*.44);
 if(rel< -11&&air.lift===0){
 air.up=min(10,(-rel-10)*.36);air.tilt=clamp(offset*.28+lever*.13,-.46,.46);
 if(other){other.up=min(11,-rel*.37);other.tilt=-air.tilt*.86;other.speed=0}
 }
 vx+=nx*impulse;vz+=nz*impulse;
 yaw=clamp(yaw+lever*impulse*.44,-2,2);
 if(other){
 other.dx=other.dz=0;
 other.wait=.85
 }
 if(rel<-4){
 impact=max(impact,min(.22,-rel*.007));
 sparks(x+sin(a)*offset-nx*.965,z+cos(a)*offset-nz*.965,nx,nz,-rel)
 }
}
function contacts(){
 const s=sin(a),c=cos(a);
 for(let pass=0;pass<3;pass++){
 let touched=false;
 const offset=2.2*fleet[selected][3]-.99;
 for(const off of [offset,-offset,0]){
 const X=x+s*off,Z=z+c*off;
 if(under&&abs(Z)<55&&abs(X-64)>6.85)hit(-Math.sign(X-64),0,abs(X-64)-6.85,off);
 if(!under&&abs(X-64)<8.8&&abs(Z)>6.85&&abs(Z)<55){
 if(abs(z)<=8)hit(0,-Math.sign(Z),abs(Z)-6.85,off);
 else hit(Math.sign(X-64)||1,0,8.8-abs(X-64),off)
 }
 if(abs(X)>330){
 const near=nearest(X,Z);
 if(near&&near.d<=near.road.width+4){
 const depth=near.d-near.road.width+1.2;
 if(depth>0){hit((near.x-X)/near.d,(near.z-Z)/near.d,depth,off);touched=true}
 }else hit(-Math.sign(X),0,abs(X)-330,off)
 }
 if(abs(X)<=330&&abs(Z)>330)hit(0,-Math.sign(Z),abs(Z)-330,off);
 for(const w of walls){
 const u=X-w[0],q=Z-w[1];
 if(abs(u)>w[2]+1||abs(q)>w[3]+1)continue;
 const dx=u-clamp(u,-w[2],w[2]),dz=q-clamp(q,-w[3],w[3]),r=hypot(dx,dz);
 if(r>=.99)continue;
 if(r>.00001)hit(dx/r,dz/r,.99-r,off);
 else if(w[2]-abs(u)<w[3]-abs(q))hit(Math.sign(u)||1,0,w[2]-abs(u)+.99,off);
 else hit(0,Math.sign(q)||1,w[3]-abs(q)+.99,off);
 touched=true
 }
 for(const t of traffic){
 if(abs(t.x-64)<8&&abs(t.z)<50&&!under||abs(air.lift-t.lift)>1.5||abs(x-t.x)>5||abs(z-t.z)>5)continue;
 const u=x+s*off-t.x,q=z+c*off-t.z;
 const S=sin(t.angle),C=cos(t.angle),d=clamp(u*S+q*C,-1.21,1.21),dx=u-S*d,dz=q-C*d,r=hypot(dx,dz);
 if(r<1.98&&r>0){hit(dx/r,dz/r,1.98-r,off,t);touched=true}
 }
 }
 if(!touched)break
 }
}
const air={lift:0,up:0,tilt:0};
function fly(body,dt){
 body.up-=16*dt;body.lift+=body.up*dt;
 if(body.lift<=0){
 body.lift=0;body.up=body.up< -3?-body.up*.24:0;
 body.tilt*=Math.exp(-18*dt)
 }
}
function moveTraffic(dt){
 for(const t of traffic){
 fly(t,dt);
 t.wait=max(0,t.wait-dt);
 let gap=100;
 for(const o of traffic)if(o!==t&&o.point===t.point)
 gap=min(gap,((o.t-t.t)*t.dir+t.length)%t.length);
 // Look along the actual curve to detect the driver around a bend.
 if((hypot(x-t.x,z-t.z)<24||parked&&hypot(parked.x-t.x,parked.z-t.z)<24)&&air.lift<1.6){
 for(let d=1;d<=23;d+=2){
 const P=t.point(t.t+t.dir*d);
 if(!under&&abs(P.x-64)<8&&abs(P.z)<40)continue;
 if(hypot(P.x-x,P.z-z)<3.3||parked&&hypot(P.x-parked.x,P.z-parked.z)<3.3){gap=min(gap,d+2);break}
 }
 }
 const target=t.wait?0:min(t.v,max(0,(gap-6)*.93));
 t.speed+=clamp(target-t.speed,-12*dt,3.6*dt);
 const travel=min(t.speed*dt,max(0,gap-5.4));
 t.t=(t.t+t.dir*travel+t.length)%t.length;Object.assign(t,t.point(t.t));
 t.dx=sin(t.angle)*t.speed;t.dz=cos(t.angle)*t.speed
 }
}
let driver=false;
function camera(){
 if(mobility==='train'){railView=!railView;return}
 if(mobility==='platform')return;
 driver=!driver;document.body.classList.toggle('driver',driver&&mobility==='car');
 $('camera').textContent=driver?'追従 C':'視点 C'
}
$('camera').onclick=camera;
let travelIndex=0;
$('travel').onclick=()=>{
 if(mobility!=='car'){returnToCar();return}
 const [X,Z]=[...entries,[64,-64],[0,0]][travelIndex++%7];
 x=X;z=Z;a=X&&abs(X)>300?Math.sign(X)*PI/2:0;under=false;
 air.lift=air.up=air.tilt=v=vx=vz=wheel=yaw=impact=0;cam=a;boom=8;previousTires=null;particles.length=tracks.length=0;clearInputs();hud()
};
function tick(dt){
 noticeTime-=dt;
 if(mobility==='train'){railStep(dt);return}
 if(mobility!=='car'){walkStep(dt);return}
 fly(air,dt);
 const gas=(!manual&&keys.KeyW)||keys.ArrowUp,brake=(!manual&&keys.KeyS)||keys.ArrowDown||keys.KeyV,slide=keys.Space;
 const steer=Number(!!((!manual&&keys.KeyD)||keys.ArrowRight))-Number(!!((!manual&&keys.KeyA)||keys.ArrowLeft));
 if(!done&&(time||gas||brake))time+=dt;
 moveTraffic(dt);
 const s=sin(a),c=cos(a);
 let forward=vx*s+vz*c,side=vx*c-vz*s;
 braking=!!(brake||slide);
 brakeGlow+=((braking?1:0)-brakeGlow)*(1-Math.exp(-dt*32));
 driftGrip=slide?1:max(0,driftGrip-dt*2.35);
 if(air.lift<.01){
 if(manual){
 forward=power(dt,forward,gas);
 const resistance=.19+forward*forward*.00038+(brake?13:0)+(slide?2.3:0);
 forward=Math.sign(forward)*max(0,abs(forward)-dt*resistance)
 }else{
 forward+=dt*(gas?(forward<0?19:10*fleet[selected][5]):brake?(forward>0?-18:-6):0);
 forward=Math.sign(forward)*clamp(abs(forward)-dt*((slide?3.25:1.05)+forward*forward*.004),0,forward<0?11:42*fleet[selected][5]);
 rpm=850+abs(forward)*118;
 }
 if(!brake||abs(forward)>.2)forward+=dt*4.9*(heightAt(x-s,z-c)-heightAt(x+s,z+c));
 const offroad=abs(z)<256&&boulevards.some(b=>(b||z>0)&&abs(x-b)<56&&abs(x-bend(b,z))>8.5&&abs(z-64*Math.round(z/64))>8);
 if(offroad)forward*=Math.exp(-dt*.84);
 // Turn lateral momentum into forward travel as the rear tyres regain grip.
 const lateral=side;
 side*=Math.exp(-dt*(12-9.6*driftGrip));
 if(driftGrip>0&&forward>2&&!brake&&!offroad){
 const share=(slide?.64:.88)*min(1,driftGrip*3)*min(1,forward/7);
 forward=Math.sqrt(forward*forward+share*(lateral*lateral-side*side))
 }
 vx=forward*s+side*c;vz=forward*c-side*s;
 wheel+=(steer-wheel)*min(1,dt*9);
 const turn=fleet[selected][6]*wheel*clamp(forward/7,-1,1)*(slide?2.25:1.68-abs(forward)*.021);
 yaw+=(turn-yaw)*min(1,dt*8);
 }
 a+=yaw*dt;x+=vx*dt;z+=vz*dt;
 if(abs(z)>=55)under=abs(x-64)<7.8&&abs(z)<60;
 else if(abs(x-64)>10)under=false;
 contacts();v=hypot(vx,vz);
 spin=(spin+(vx*s+vz*c)*dt/.38)%(PI*2);
 updateFX(dt,!air.lift&&v>5&&(slide||abs(vx*c-vz*s)>4.2));
 cam+=(a-cam)*min(1,dt*6);impact*=Math.exp(-dt*9);
 if(!done){
 const [u,w,r]=route[stage];
 if(abs(x-u)<(r?2:6)&&abs(z-w)<(r?6:2)){stage++;done=stage===route.length}
 }
}
function hud(){
 const [u,w]=route[stage%route.length],outside=abs(x)>325;
 const scale=outside?.47:.265,px=n=>100+(n-(outside?x:0))*scale,pz=n=>100-(n-(outside?z:0))*scale;
 map.fillStyle='#183347';map.fillRect(0,0,200,200);
 map.lineWidth=2;map.strokeStyle='#91acb6';
 for(let i=-5;i<=5;i++){
 map.beginPath();map.moveTo(px(-330),pz(i*64));map.lineTo(px(330),pz(i*64));map.stroke();
 map.beginPath();for(let j=-320;j<=320;j+=8)map.lineTo(px(boulevards.includes(i*64)?bend(i*64,j):i*64),pz(j));map.stroke()
 }
 for(const road of routes){
 map.strokeStyle=road.mountain?'#a2df76':'#59e7e2';map.lineWidth=4;map.beginPath();
 for(const P of road.points)map.lineTo(px(P.x),pz(P.z));map.stroke()
 }
 for(const [X,Z] of entries){map.fillStyle='#ffe38b';map.fillRect(px(X)-3,pz(Z)-3,6,6)}
 map.font='bold 12px sans-serif';
 for(const S of stations){
 map.fillStyle='#044d63';map.fillRect(px(S.x)-6,pz(S.z)-6,13,13);
 map.fillStyle='#7cffdf';map.fillText('M',px(S.x)-5,pz(S.z)+5)
 }
 if(parked){map.fillStyle='#fac663';map.fillRect(px(parked.x)-4,pz(parked.z)-4,8,8)}
 if(!done){map.fillStyle='#ffe144';map.beginPath();map.arc(px(u),pz(w),6,0,7);map.fill()}
 map.save();map.translate(px(x),pz(z));map.rotate(a);map.beginPath();map.moveTo(0,-10);map.lineTo(7,7);map.lineTo(0,4);map.lineTo(-7,7);map.closePath();map.fillStyle='#ff502e';map.strokeStyle='white';map.lineWidth=2;map.stroke();map.fill();map.restore();
 $('gear').textContent=manual?(gear===-1?'R':gear||'N'):(vx*sin(a)+vz*cos(a)<-.3?'R':'D');
 $('rpm').textContent=Math.round(rpm/10)*10+' rpm';
 $('tach').style.width=min(100,rpm/75)+'%';
 $('tach').style.background=rpm>6300?'#ff5243':'#58e7cc';
 $('info').textContent=manual?(!running?'エンスト ｜ R 再始動':noticeTime>0?notice:keys.KeyR?'クラッチ切断':keys.KeyF?'半クラッチ':gear?'直結':'ニュートラル'):'';
 $('shift').hidden=!manual;
 $('speed').textContent=Math.round(abs(v)*3.6);
 $('action').textContent='降車 X';
 if(mobility==='walk'){
 const n=nearestStation(),S=stations[n.i],close=hypot(x-parked.x,z-parked.z)<4.5;
 $('gear').textContent='歩';$('rpm').textContent=keys.Space?'走る':'徒歩';$('tach').style.width='0%';
 $('action').textContent=n.d<4.2?'駅へ X':close?'乗車 X':'調べる X';
 $('travel').textContent='車に戻る';
 $('goal').textContent=noticeTime>0?notice:S.name+'駅　'+Math.round(n.d)+' m　'+(n.d<4.2?'X で入場':'地図の M');
 return
 }
 const n=outside?nearest(x,z):null;
 $('travel').textContent='移動 › '+['蒼灯IC','翠折峠','星汀IC','凪架IC','風枝口','地下道','市街地'][travelIndex%7];
 $('goal').textContent=noticeTime>0&&!manual?notice:under?'中央地下道':n?n.road.name+'　'+(n.km/1000).toFixed(2)+' / '+(n.road.length/1000).toFixed(2)+' km　標高 '+Math.round(heightAt(x,z))+' m':done?'完走 '+time.toFixed(2)+' 秒 ｜ H で再挑戦':'旗 '+(stage+1)+' / 7　'+Math.round(hypot(u-x,w-z))+' m　'+time.toFixed(1)+' s'
}
// One reusable atlas for lettering and lamp lenses. The two brake states
// share identical geometry and UV coordinates.
const trimSheet=document.createElement('canvas'),trimTex=g.createTexture();
trimSheet.width=trimSheet.height=1024;
const customization=['paint','pattern','accent','lens','headlight','taillight','registration','plateColor'];
let styling=false,previewBrake=false,brakeGlow=0,driftGrip=0;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function defaults(i){return {paint:hex(fleet[i][2]),pattern:'0',accent:'#fff2d1',lens:['bar','ring','fin','bar','fin','bar','ring','fin','bar','fin'][i],headlight:'#e4f7ff',taillight:'#ff2435',registration:'81-23',plateColor:'#f8f6ea'}}
const designs=fleet.map((_,i)=>{
 try{
 const saved=JSON.parse(localStorage.getItem('bayline.design.1.'+i)||'{}'),d=defaults(i);
 for(const key of customization)if(typeof saved[key]==='string')d[key]=saved[key];
 return d
 }catch{return defaults(i)}
});
const lightLoc=loc('lightLevel'),patternLoc=loc('patternId'),baseLoc=loc('paintRGB'),stripeLoc=loc('stripeRGB'),offsetLoc=loc('studioOffset');
function rgb(location,value){
 const n=parseInt(value.slice(1),16);g.uniform3f(location,(n>>16)/255,((n>>8)&255)/255,(n&255)/255)
}
function applyDesign(){
 const d=designs[selected],q=trimSheet.getContext('2d');
 q.fillStyle='#10151d';q.fillRect(0,0,1024,1024);
 // Bespoke condensed plate numerals. Each stroke uses a 60 × 100 grid.
 const digits=[
 'M30 4 Q6 4 6 29 V71 Q6 96 30 96 T54 71 V29 Q54 4 30 4 Z',
 'M12 23 L34 5 V95',
 'M6 25 Q8 4 30 4 Q54 4 54 25 Q54 39 39 55 L6 94 H55',
 'M7 15 Q15 4 30 4 Q52 4 52 26 Q52 48 29 48 H22 M29 48 Q54 48 54 72 Q54 96 30 96 Q12 96 5 81',
 'M44 95 V6 H39 L5 66 H56',
 'M52 6 H10 L7 48 Q17 40 31 40 Q54 40 54 67 Q54 96 30 96 Q12 96 6 82',
 'M49 13 Q43 4 31 4 Q6 4 6 43 V69 Q6 96 30 96 Q54 96 54 69 Q54 44 31 44 Q14 44 6 60',
 'M5 6 H54 L20 95',
 'M30 48 C-1 48 0 4 30 4 C60 4 61 48 30 48 C-3 48 -3 96 30 96 C63 96 63 48 30 48 Z',
 'M10 86 Q17 96 30 96 Q54 96 54 57 V31 Q54 4 30 4 Q6 4 6 31 Q6 56 29 56 Q46 56 54 40'
 ];
 const ink=parseInt(d.plateColor.slice(1),16);
 const darkPlate=(ink>>16)*.3+((ink>>8)&255)*.59+(ink&255)*.11<125;
 const color=darkPlate?'#f3f4ea':'#123e32';
 q.save();q.fillStyle=d.plateColor;q.fillRect(0,0,1024,272);
 q.strokeStyle=color;q.lineWidth=6;q.strokeRect(14,7,996,258);
 q.fillStyle=color;q.textAlign='center';q.textBaseline='middle';
 q.font='600 61px "Hiragino Sans",sans-serif';
 q.fillText('横 浜  3 0 1',512,48,396);
 for(const x of [111,913]){
 q.beginPath();q.ellipse(x,44,15,11,0,0,2*PI);q.fill()
 }
 const value=d.registration.normalize('NFKC');
 if(/^[0-9]{2}-?[0-9]{2}$/.test(value)){
 q.font='600 78px "Hiragino Sans",sans-serif';q.fillText('さ',115,175);
 q.fillRect(512,164,79,12);
 q.lineWidth=10;q.lineJoin='round';q.lineCap='square';
 [...value.replace('-','')].forEach((n,i)=>{
 q.save();q.translate([198,362,622,786][i],94);q.scale(2.19,1.46);
 q.stroke(new Path2D(digits[+n]));q.restore()
 })
 }else{
 q.font='600 151px "DIN Condensed","Avenir Next Condensed","Hiragino Sans",sans-serif';
 q.fillText(value,512,176,918)
 }
 q.restore();
 function lens(y,color,front,lit){
 const W=front?1024:282,H=148;
 q.save();q.translate(0,y);q.beginPath();q.rect(0,0,1024,H);q.clip();
 q.fillStyle=front?'#1c2530':'#260f19';q.fillRect(0,0,1024,H);
 q.shadowColor=color;q.shadowBlur=lit?22:7;q.fillStyle=q.strokeStyle=color;
 q.globalAlpha=lit?1:.58;
 for(const x of front?[0]:[0,1024-W]){
 if(d.lens==='ring'){
 for(const f of [.26,.74]){q.lineWidth=lit?22:12;q.beginPath();q.ellipse(x+W*f,74,W*.173,48,0,0,PI*2);q.stroke()}
 }else if(d.lens==='fin'){
 for(let j=0;j<4;j++){const X=x+W*(.08+j*.231);q.beginPath();q.moveTo(X,122);q.lineTo(X+W*.068,24);q.lineTo(X+W*.195,24);q.lineTo(X+W*.126,122);q.fill()}
 }else{
 q.fillRect(x+W*.04,32,W*.92,lit?34:21);q.fillRect(x+W*.04,89,W*.92,lit?28:12)
 }
 }
 if(!front&&d.lens==='bar')q.fillRect(W-14,36,1024-2*W+28,lit?24:13);
 if(lit&&!front){q.shadowBlur=0;q.fillStyle='#fff4df';for(const x of [18,1024-W+18])q.fillRect(x,121,W-36,9)}
 q.restore()
 }
 lens(448,d.headlight,true,true);lens(622,d.taillight,false,false);lens(798,d.taillight,false,true);
 g.activeTexture(g.TEXTURE0+3);g.bindTexture(g.TEXTURE_2D,trimTex);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,trimSheet);g.generateMipmap(g.TEXTURE_2D);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.uniform1i(loc('trimAtlas'),3);g.uniform1f(patternLoc,Number(d.pattern));
 rgb(baseLoc,d.paint);rgb(stripeLoc,d.accent);
 cards[selected].style.setProperty('--paint',d.paint)
}
function panel(x,y,z,w,h,left,top,width,height,brake=false){
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,v=i>>1;
 vertex(x+(u-.5)*w*(z>0?-1:1),y+v*h,z,white,1,(brake?14:10)+(left+u*width)/1024,(top+(1-v)*height)/1024)
 }
}
function syncSettings(){
 for(const id of customization)$(id).value=designs[selected][id];
 $('editing').textContent=fleet[selected][0];$('state').textContent='変更はこのブラウザに保存';applyDesign()
}
function setStudio(value){
 styling=value;previewBrake=false;$('testBrake').setAttribute('aria-pressed','false');
 document.body.classList.toggle('styling',value);garageAngle=.24;
 if(value)syncSettings()
}
function saveSettings(){
 const d=designs[selected];
 for(const id of customization)d[id]=$(id).value;
 try{localStorage.setItem('bayline.design.1.'+selected,JSON.stringify(d));$('state').textContent='保存しました'}catch{$('state').textContent='今回はこの画面でのみ保持'}
 applyDesign()
}
for(const id of customization){
 $(id).oninput=()=>{
 if(['headlight'].includes(id))garageAngle=PI+.12;
 if(['registration','plateColor','taillight'].includes(id))garageAngle=.09;
 saveSettings()
 }
}
$('customize').onclick=()=>setStudio(true);
$('finish').onclick=()=>setStudio(false);
$('frontView').onclick=()=>garageAngle=PI;
$('backView').onclick=()=>garageAngle=0;
$('sideView').onclick=()=>garageAngle=PI/2;
$('testBrake').onclick=()=>{garageAngle=0;previewBrake=!previewBrake;$('testBrake').setAttribute('aria-pressed',String(previewBrake))};
$('factory').onclick=()=>{designs[selected]=defaults(selected);syncSettings();saveSettings()};

const cards=[];
function choose(i){
 selected=(i+fleet.length)%fleet.length;
 const [name,kind,color,len,height,power,turn]=fleet[selected];
 if(!cache[selected])cache[selected]=fastback(selected);
 player=cache[selected];applyDesign();
 $('model').textContent=name;$('kind').textContent=kind;
 $('number').textContent=String(selected+1).padStart(2,'0')+' / '+fleet.length;
 $('power').style.width=power*73+'%';$('turn').style.width=turn*80+'%';
 cards.forEach((button,n)=>button.setAttribute('aria-pressed',String(n===selected)));
 garageAngle=.83
}
fleet.forEach(([name,kind,color],i)=>{
 const card=document.createElement('button');
 card.style.setProperty('--paint','#'+color.toString(16).padStart(6,'0'));
 card.textContent=name;card.title=kind;card.onclick=()=>choose(i);cards.push(card);$('lineup').appendChild(card)
});
function enterGarage(){
 garage=true;clearInputs();paused=false;$('pause').hidden=true;last=0;
 document.body.classList.add('choosing');audioUpdate();choose(selected)
}
function depart(){
 setMobility("car");
 air.lift=air.up=air.tilt=0;
document.body.classList.toggle('driver',driver);
 setStudio(false);g.uniform2f(offsetLoc,0,0);brakeGlow=driftGrip=0;garage=false;last=0;clearInputs();document.body.classList.remove('choosing');
 v=vx=vz=wheel=yaw=0;gear=0;rpm=850;running=true;clutch=0;previousTires=null;
 $('hint').textContent=manual?'↑ 加速  ← → 操舵  V 制動 ｜ R クラッチ  F 半クラ ｜ N 中立  B 後退':'矢印 / WASD 運転　X 降車　M印 地下鉄　H 復帰';
 hud()
}
$('go').onclick=depart;$('change').onclick=enterGarage;
$('previous').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
let dragging=false,dragX=0;
canvas.onpointerdown=e=>{if(garage||mobility==='walk'||mobility==='platform'){dragging=true;dragX=e.clientX;canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(dragging){if(garage)garageAngle+=(e.clientX-dragX)*.012;else a+=(e.clientX-dragX)*.008;dragX=e.clientX}};
canvas.onlostpointercapture=()=>dragging=false;
choose(0);
$('loading').style.display='none';
function showroom(dt){
 if(!dragging&&!styling)garageAngle+=dt*.19;
 const narrow=innerWidth<=740;
 g.uniform2f(offsetLoc,styling&&!narrow?.32:0,styling&&narrow?.37:0);
 g.uniform1f(lightLoc,previewBrake?1:0);
 const aspect=canvas.width/canvas.height,dist=styling?(narrow?max(6,4.6/aspect):max(3.8,6.6/aspect)):max(4.75,4.75/aspect),tilt=styling?.145:.23;
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,0,.77+dist*(Math.tan(tilt)-.085),-dist,200);
 g.uniform3f(view,0,1,aspect);g.uniform4f(skyView,0,1,aspect,canvas.height);g.uniform2f(skyPitch,1,0);
 g.uniform2f(roll,1,0);draw(player,0,0,garageAngle)
}

let hudTime=-100,roadPitch=0;
function frame(now){
 requestAnimationFrame(frame);if(paused||mode!==2&&last&&now-last<1000/[30,24][mode]-.8)return;
 if(mode===2&&!garage&&last){
 slowFrames=now-last>25?slowFrames+1:max(0,slowFrames-1);
 if(slowFrames>35&&scale>.62){scale=max(.62,scale*.85);slowFrames=0;resize()}
 }
 let dt=last?min(.1,(now-last)/1000):0;last=now;const dtFrame=dt;
 if(garage){showroom(dt);return}
 do{tick(min(dt,.009));dt-=.009}while(dt>0);
 ferrisAngle=(ferrisAngle+dtFrame*.14)%(PI*2);g.uniform1f(ferrisLoc,ferrisAngle);
 if(mobility==='platform'||mobility==='train'){metroFrame();return}
 const walking=mobility==='walk',inside=driver,heading=inside?a:cam,s=sin(heading),c=cos(heading),far=[220,140,365][mode];
 let back=walking?4.25:8;
 for(const w of walls){
 if(w[2]<=1||abs(x-w[0])>w[2]+9||abs(z-w[1])>w[3]+9)continue;
 const ax=(x-w[0]-w[2]-.32)/(s||1e-8),bx=(x-w[0]+w[2]+.32)/(s||1e-8);
 const az=(z-w[1]-w[3]-.32)/(c||1e-8),bz=(z-w[1]+w[3]+.32)/(c||1e-8);
 const entry=max(min(ax,bx),min(az,bz));
 if(entry>=0&&entry<=min(max(ax,bx),max(az,bz)))back=min(back,max(1,entry))
 }
 boom=min(back,boom+dtFrame*5);
 const X=inside?x+(walking?0:.36)*c:x-s*boom,Z=inside?z-(walking?0:.36)*s:z-c*boom;
 if(inside)$('rim').style.transform='translateX(-50%) rotate('+wheel*95+'deg)';
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const slopeAngle=Math.atan((heightAt(x-5*s,z-5*c)-heightAt(x+5*s,z+5*c))/10);
 roadPitch+=(slopeAngle-roadPitch)*(1-Math.exp(-dtFrame*8));
 const tilt=(inside?.055:walking?.16:Math.atan2(2.55,boom)-.18)+roadPitch;g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,X,(walking?(inside?1.65:2.05):inside?1.21*fleet[selected][4]:3.18)+air.lift*(inside?1:.48)+impact+heightAt(x,z)-roadPitch*(inside?0:-boom),Z,far);g.uniform3f(view,s,c,canvas.width/canvas.height);
 g.uniform4f(skyView,s,c,canvas.width/canvas.height,canvas.height);
 g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);draw(ground);draw(coast);
 for(const b of blocks){
 const dx=b.x-X,dz=b.z-Z;
 if(dx*s+dz*c>-48&&abs(dx*c-dz*s)<52+max(0,dx*s+dz*c+52)*canvas.width/canvas.height*.72&&dx*dx+dz*dz<(far+48)**2)draw(b.m)
 }
 if(!done){const [u,w,r]=route[stage];draw(gate,u,w,r*PI/2)}
 traffic.forEach((t,i)=>{if((t.x-x)**2+(t.z-z)**2<far*far)draw(cars[i%4],t.x,t.z,t.angle,true,t)});
 g.uniform2f(roll,cos(spin),sin(spin));g.uniform1f(lightLoc,brakeGlow);if(walking){
 draw(player,parked.x,parked.z,parked.a,true);
 if(!inside)person(x,z,a,true)
 }else if(!inside)draw(player,x,z,a,true,air);
 drawFX(s,c);audioUpdate();if(now-hudTime>90){hud();hudTime=now}
}
requestAnimationFrame(frame);
