'use strict';
const $=id=>document.getElementById(id),canvas=$('scene'),g=canvas.getContext('webgl',{alpha:true,antialias:true});
if(typeof window.addEventListener==='function')window.addEventListener('error',event=>{
 $('loading').style.display='none';const msg=$('pause');msg.hidden=false;msg.style.zIndex=50;msg.textContent='読み込みエラー　'+event.message
});
if(!g){$('loading').style.display='none';$('pause').hidden=false;$('pause').textContent='WebGL を有効にしてください';throw Error('WebGL unavailable')}
const {sin,cos,PI,abs,min,max,hypot}=Math,program=g.createProgram();
function shader(type,src){
 const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
 if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)
}
shader(g.VERTEX_SHADER,`
attribute vec3 p,c; attribute vec2 uv; varying mediump vec2 st,world; varying mediump float fog; uniform vec4 eye,obj; uniform vec3 view;uniform vec2 pitch; uniform vec2 roll;uniform float wheelbase;uniform vec2 studioOffset;uniform vec3 paintRGB; varying lowp vec3 col;
void main(){
 if(uv.x < -8.5){gl_Position=vec4(p.xy,.99999,1.);st=uv;col=c;world=p.xy;fog=0.;return;}
 vec3 q=p;
 if(uv.x < -3.5&&uv.x> -5.){
   vec2 hub=vec2(.385,sign(p.z)*wheelbase);
   vec2 r=p.yz-hub;
   q.yz=hub+vec2(r.x*roll.x-r.y*roll.y,r.x*roll.y+r.y*roll.x);
 }
 vec3 a=vec3(q.x*obj.z+q.z*obj.w,q.y,q.z*obj.z-q.x*obj.w)+vec3(obj.x,0.,obj.y)-eye.xyz;
 if(uv.x<100.)a.y+=clamp((-a.x-eye.x-128.)*.115,0.,14.72);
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
 vec3 tint=mix(vec3(.28,.29,.3),vec3(.87,.88,.9),sky);
 col=(painted?paintRGB*c.r:c)*(.84+.23*sky)+tint*(.045+rim*.28+sky*(pane?.21:.047)+.1*line)+vec3(1.,.97,.91)*glint*.76;
 }
 st=uv.x < -3.5||uv.x>100.?vec2(-1.,0.):uv;world=p.xz;fog=z/eye.w;
 if(uv.x< -5.&&uv.y>8.)st=vec2(-.5,p.y);
 if(uv.x==20.){col=c.r*paintRGB;st=vec2(-1.,0.);}
}`);
shader(g.FRAGMENT_SHADER,`precision mediump float; varying lowp vec3 col; varying mediump vec2 st,world; varying mediump float fog; uniform sampler2D facade,grainTex,shadeTex;uniform float fxPass,lightLevel,patternId;uniform sampler2D trimAtlas;uniform vec3 stripeRGB;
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
 if(st.x>=0.)base*=texture2D(facade,st).rgb;else if(st.x< -1.5){base*=texture2D(shadeTex,world*(1.84/1024.)+.5).rgb; if(st.x< -2.5)base*=texture2D(grainTex,world*.19).rgb*1.25;}if(fog<.53){gl_FragColor=vec4(base,1.);return;}gl_FragColor=vec4(mix(base,atmosphere(gl_FragCoord.xy/skyView.ww*2./vec2(skyView.z,1.)-1.),smoothstep(.53,1.,fog)),1.);}`);
g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));
g.useProgram(program);g.enable(g.DEPTH_TEST);g.clearColor(0,0,0,0);
const loc=k=>g.getUniformLocation(program,k),wheelbase=loc('wheelbase'),pitch=loc('pitch'),eye=loc('eye'),obj=loc('obj'),view=loc('view');
const attrs=['p','c','uv'].map(k=>g.getAttribLocation(program,k));attrs.forEach(i=>g.enableVertexAttribArray(i));
let data=[],seed=733,rand=()=> (seed=seed*16807%2147483647)/2147483647;
function mesh(){
 const buf=g.createBuffer(),n=data.length/8;g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW);data=[];return {buf,n}
}
function draw(m,x=0,z=0,a=0){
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
 g.uniform1i(loc(['facade','grainTex','shadeTex'][unit]),unit)
}
texture(0,1024,q=>{
 function rect(k,x,y,w,h){q.fillStyle=k;q.fillRect(x,y,w,h)}
 for(let j=0;j<8;j++){
 const y=j*128,shop=j>=6;
 rect(['#dbd4c5','#95624d','#b7bbc1','#426079','#d5b68f','#819394','#243347','#343537'][j],0,y,1024,128);
 for(let i=0;i<6;i++){
 const x=i*171,p=j===3||shop?3:14;
 rect('#141f2d77',x+p-3,y+8,171-2*p+7,105);
 const grad=q.createLinearGradient(0,y,0,y+112);
 grad.addColorStop(0,shop?'#34434d':'#9dbccc');grad.addColorStop(.53,'#536e80');grad.addColorStop(1,'#23394a');
 rect(grad,x+p,y+11,171-2*p,95);
 rect('#192635',x+84,y+10,4,97);rect('#293b4a',x+p,y+34,171-2*p,3);
 rect('#ffffff33',x+p,y+11,3,95);
 if((i+j)%3===1)rect('#d5dddb70',x+p,y+12,82-p,48);
 if(shop){rect('#f3d39a',x+19,y+56,49,5);rect('#ddb47b',x+99,y+56,43,5)}
 rect('#ffffff66',x+p-3,y+107,176-p*2,4);
 rect('#0004',x,y+122,171,6)
 }
 if(shop){
 rect(j===6?'#13675f':'#a54630',0,y+1,1024,43);
 q.font='bold 31px sans-serif';q.fillStyle='#fff9de';q.textAlign='center';
 q.fillText(j===6?'sIOkAzE city     •     COFFEE   &   ROASTERY':'HARBOR    /    MARKET      24 H',512,y+34)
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
 q.fillStyle='white';q.fillRect(0,0,n,n);q.translate(512,512);q.scale(1.84,1.84);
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
 const style=[3,0,5,4,1,2,3,5,0,2,4,3][kind],sign=6+Math.floor(rand()*2);
 const tint=[0x93dafa,0xfff0d9,0xb7dfdf,0xe9d7c2,0xffdfce,0xe0e0ed,0x849cc2,0xdceff2,0xf5ebdc,0xacc7d4,0xffd496,0x85ded3][kind];
 if(h>15&&kind===4)h=15;
 if(h>60&&kind===8)h=48;
 buildings.push({x,z,h,kind});shadowList.push([x,z,w,d,min(65,h)]);
 const steel=kind===6?0x293c55:kind===10?0xbd9262:0xc6cbca;
 const round=kind===2||kind===11;
 const level=f=>kind===1?1-.12*Math.floor(f/h*3):kind===7&&f>h*.63?.73:kind===9?1-.26*f/h:1;
 for(let f=0;f<h;f+=3){
 const scale=level(f),W=w*scale,D=d*scale;
 const j=f?style:sign;
 if(round){
 const n=12;
 for(let r=0;r<n;r++){
 const angle=r*2*PI/n;
 for(const i of [0,1,3,0,3,2]){
 const a=angle+(i&1)*2*PI/n;
 vertex(x+sin(a)*W/2,f+(i&2?3:0)+.14,z+cos(a)*D/2,f?tint:white,.83+.21*sin(angle-.8),.003+.328*(i&1),(j+(i&2?.012:.988))/8)
 }
 if(f+3===h)quad([x,h+.14,z],[x+sin(angle)*W/2,h+.14,z+cos(angle)*D/2],[x+sin(angle+PI/6)*W/2,h+.14,z+cos(angle+PI/6)*D/2],[x,h+.14,z],steel)
 }
 continue
 }
 for(let r=0;r<4;r++){
 const u=[1,0,-1,0][r],v=[0,1,0,-1][r],width=r%2?D:W,depth=r%2?W:D;
 for(const i of [0,1,3,0,3,2]){
 const t=((i&1)-.5)*width;
 vertex(x+u*t+v*depth/2,f+(i&2?3:0)+.14,z+v*t-u*depth/2,f?tint:0xffffff,[.99,1,.76,.71][r],.002+.996*(i&1),(j+(i&2?.012:.988))/8)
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
 box(0,.055,0,2.18,0,4.45,0x272c35);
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
 const Z=t*1.41,n=hero?40:10;
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)];
 for(let i=0;i<n;i++){
 quad(ring(i,.38,.83),ring(i,.38,1.06),ring(i+1,.38,1.06),ring(i+1,.38,.83),rubber);
 quad(ring(i,.38,1.06),ring(i,.25,1.065),ring(i+1,.25,1.065),ring(i+1,.38,1.06),trim);
 if(hero){
 quad(ring(i,.25,1.065),ring(i,.221,1.073),ring(i+1,.221,1.073),ring(i+1,.25,1.065),0xc2cbd1,.82+.27*cos(i*2*PI/n));
 quad(ring(i,.221,1.069),ring(i,0,1.069),ring(i+1,0,1.069),ring(i+1,.221,1.069),0x313944);
 surface=-4;
 if(i%[6,5,10,6,12,5,10,6,5,12][id]===0)quad(ring(i,.23,1.078),ring(i+1,.23,1.078),ring(i+3,.044,1.081),ring(i,.044,1.081),0xd5dadf);
 quad(ring(i,.059,1.082),ring(i,0,1.082),ring(i+1,0,1.082),ring(i+1,.059,1.082),0x8b98a3);
 surface=-1
 }else quad(ring(i,.25,1.065),ring(i,.055,1.07),ring(i+1,.055,1.07),ring(i+1,.25,1.065),i%2?0xa9b1b8:rubber)
 }
 }
 }
 box(0,.32,-2.215,1.55,.14,.04,trim);box(0,.53,-2.232,.5,.19,.04,0xece8d9);
 for(let i=-2;i<=2;i++)box(i*.072,.578,-2.257,.036,.075,.01,trim);
 box(0,.64,-2.227,.099,.089,.03,0xc3cbd1);
 }
 return mesh()
}
// Metallic fastback. Each section describes the waist, crown and greenhouse.
// Model, class, paint, body length, roof height, acceleration, steering response.
const clampMat=n=>max(-1,min(1,n));
const fleet=[
 ['car1y','スポーツクーペ',0x669bc7,1,1,1,1],
 ['car2y','サーキット仕様',0xda302b,1.02,.92,1.23,1.08],
 ['car3y','ショートハッチ',0x49c9ae,.84,1.1,.86,1.19],
 ['car4y','スポーツセダン',0xd5d9df,1.06,1.04,1.02,.97],
 ['car5y','クロスオーバー',0xd57625,1.01,1.24,.89,.91],
 ['car6y','ロングセダン',0x323849,1.11,1.035,1.09,.88],
 ['car7y','オープンカー',0xf7b51e,.92,.93,1.07,1.16],
 ['car8y','ツーリングワゴン',0x2b6757,1.065,1.09,.97,.98],
 ['car9y','ミッドシップ',0x9050cb,1.035,.84,1.32,1.05],
 ['car10y','ピックアップ',0xc0a577,1.12,1.21,.92,.84]
];
let selected=0,garage=true,garageAngle=.86;
const cache=[];
function fastback(id){
 const [,,,length,height]=fleet[id],k=0xfdfdfd,trim=0x171e27,rubber=0x111820;
 const tall=[2,4,7].includes(id),sedan=id===3||id===5,open=id===6,pickup=id===9;
 const profile=[
 [-2.24,.805,.86,.895,.66],[-2.18,.907,.925,.955,.72],[-2.02,.984,.978,1.01,.76],
 [-1.79,1.019,1.004,1.057,.775],[-1.55,1.035,1.014,1.119,.77],[-1.25,1.02,.994,1.236,.747],
 [-.87,.982,.966,1.384,.716],[-.55,.963,.954,1.469,.69],[-.23,.954,.949,1.502,.684],
 [.12,.951,.94,1.493,.68],[.39,.962,.938,1.449,.69],[.66,.98,.924,1.317,.734],
 [1.04,1.008,.907,1.067,.795],[1.26,1.02,.902,.961,.807],[1.55,1.018,.874,.907,.786],
 [1.83,.99,.821,.849,.754],[2.04,.937,.759,.789,.722],[2.18,.85,.682,.703,.68],[2.22,.766,.589,.616,.66]];
 for(const [i,P] of profile.entries()){
 if(tall&&i>=1&&i<9){P[3]=i===1?1.12:i===2?1.39:1.49;P[4]=.77}
 if(sedan&&i<7)P[3]=[.9,.957,1.015,1.025,1.036,1.083,1.31][i];
 if(pickup&&i<9){P[3]=i<6?1.02:i===6?1.37:1.49;P[4]=.782}
 if(id===8&&i<7){P[3]=1.01+i*.046;P[1]*=1.03}
 if(open&&i<11)P[3]=P[2]+.041;
 if(id===4||pickup)P[2]*=1.06;
 P[3]=max(P[3],P[2]+.044)
 }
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
 box(0,.054,0,2.13,0,4.48,0x21262b);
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
 if(open&&i>=5&&i<=10&&j>=10)continue;
 if(pickup&&i>=1&&i<=4&&j>=12)continue;
 const side=j===9&&i>=(tall?2:pickup?6:5)&&i<=11&&i!==7&&!open;
 const glass=side||j>=12&&((tall?i===1||i===2:pickup?i===5:sedan?i===5||i===6:i>=3&&i<=6)||i>=10&&i<=12);
 const paint=glass?0x222d36:j<2||j===9&&i===7?trim:k;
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
 box(s*.615,.21,-2.24,.327,.114,.073,0x9caab0);
 box(s*.615,.225,-2.281,.277,.081,.018,rubber);
 if(id===0)continue;
 for(const axle of [-1,1]){
 const arc=(i,r)=>[s*1.044,.38+r*sin(i*PI/24),axle*1.41+r*cos(i*PI/24)];
 for(let i=0;i<24;i++)quad(arc(i,.382),arc(i,.419),arc(i+1,.419),arc(i+1,.382),k,.49+.65*sin(i*PI/24))
 }
 for(const t of [-1,1]){
 const Z=t*1.41,n=60;
 const ring=(i,r,w)=>[s*w,.385+r*cos(i*PI*2/n),Z+r*sin(i*PI*2/n)];
 for(let i=0;i<n;i++){
 quad(ring(i,.38,.83),ring(i,.38,1.06),ring(i+1,.38,1.06),ring(i+1,.38,.83),rubber);
 quad(ring(i,.38,1.06),ring(i,.25,1.065),ring(i+1,.25,1.065),ring(i+1,.38,1.06),trim);
 {
 quad(ring(i,.25,1.065),ring(i,.221,1.073),ring(i+1,.221,1.073),ring(i+1,.25,1.065),0xc2cbd1,.82+.27*cos(i*2*PI/n));
 quad(ring(i,.221,1.069),ring(i,0,1.069),ring(i+1,0,1.069),ring(i+1,.221,1.069),0x313944);
 surface=-4;
 if(i%[6,5,10,6,12,5,10,6,5,12][id]===0)quad(ring(i,.23,1.078),ring(i+1,.23,1.078),ring(i+3,.044,1.081),ring(i,.044,1.081),0xd5dadf);
 quad(ring(i,.059,1.082),ring(i,0,1.082),ring(i+1,0,1.082),ring(i+1,.059,1.082),0x8b98a3);
 surface=-1
 }
 }
 }
 }
 if(id===1||id===8){
 box(0,1.25,-1.989,2.13,.062,.279,trim);
 for(const s of [-1,1]){box(s*.658,1.01,-1.967,.05,.25,.12,trim);box(s*1.046,1.19,-1.998,.036,.182,.382,k)}
 }
 if(tall)for(const s of [-1,1]){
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
 box(0,.297,-2.24,1.64,.084,.077,trim);
 box(0,.18,-2.217,1.76,.052,.166,rubber);
 for(let i=-3;i<=3;i++)box(i*.118,.155,-2.217,.022,.135,.151,trim);
 panel(0,.625,-2.275,1.69,.134,4,624,1016,144,true);
 panel(0,.765,-2.264,.361,.088,524,292,496,131);
 panel(0,.432,2.26,.318,.094,4,292,496,131);
 panel(0,.382,-2.285,.574,.167,4,4,1016,264);
 panel(0,.227,2.267,.536,.158,4,4,1016,264);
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
const blocks=[],walls=[],parks=[],N=8,L=64,B=N*L/2;
surface=101;box(0,-1.8,0,1400,0,1400,0x517985);surface=-3;for(let u=-264;u<=264;u+=8)box(u,0,0,8,0,536,0x555960);surface=-1;
const ground=mesh();
for(const [u,v] of [[-1,-1],[3,-1],[-1,3]])vertex(u,v,0,white,1,-9,0);
const skyMesh=mesh(),skyView=loc('skyView'),skyPitch=loc('skyPitch');
function tree(x,z){
 walls.push([x,z,.22,.22]);shadowList.push([x,z,2.7,2.7,5]);
 box(x,.1,z,.39,3.6,.39,0x685444);
 const n=8,H=5.3+rand()*2;
 function pt(i,j){
 const angle=i*PI*2/n+j*.34,r=[.18,1.75,1.46,.12][j]*(1+.13*sin(i*7+j));
 return [x+sin(angle)*r,2+(H-2)*[0,.23,.75,1][j],z+cos(angle)*r]
 }
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)quad(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),[0x355739,0x517b43,0x80a053][j],.76+rand()*.29);
}
// The same centre lines drive the road mesh, map, route and recovery.
const boulevards=[-192,0,192];
function bend(base,z){
 if(base===0&&z<0)return 0;
 const q=(z+256)/256;
 return base+(base===0?26*sin(PI*q)**2*sin(2*PI*q):base<0?24*sin(PI*q)*sin(2*PI*q):22*sin(2*PI*q)*sin(PI*q)+9*sin(4*PI*q))
}
function district(base,j){
 const z0=j*64;
 const color=base===192?0x90a584:base===0?0x749560:0x829359;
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
 }
 for(const t of [19,45]){
 const X=base+sign*45,Z=z0+t;
 if(abs(X-bend(base,Z))<26||(base===0||base===192&&j===1)&&sign===1)continue;
 const h=base<0?9+3*Math.floor(rand()*6):base===0?30+3*Math.floor(rand()*22):12+3*Math.floor(rand()*12);
 walls.push([X,Z,7,8]);tower(X,Z,14,16,h,0xc8bfa7)
 }
 }
 if(base===0){
 const X=base+43,Z=z0+32;
 box(X,.03,Z,17,.27,34,0xe0d9c9);box(X,.3,Z,16,0,33,0x489aa7);
 walls.push([X,Z,8.5,17]);
 for(let t of [-9,0,9])box(X,.32,Z+t,.24,2.2,.24,0xc7edf1)
 }
 if(base===192&&j===1){
 // Observation wheel on the promenade
 const X=base+43,Z=z0+32;
 walls.push([X,Z,4,13]);box(X,.12,Z,1,17,1,0xeae2ce);
 for(let i=0;i<32;i++){
 const P=(n,r)=>[X,17+r*cos(n*PI/16),Z+r*sin(n*PI/16)];
 quad(P(i,13),P(i,13.6),P(i+1,13.6),P(i+1,13),0xf1e9d9);
 if(i%2===0){
 const [,y,z]=P(i,13);
 quad([X,17,Z],[X,17.16,Z],P(i+.09,13),P(i,13),white);
 box(X,y-1,z,2.1,1.65,1.72,i%4?0xcf5036:0xffbc45)
 }
 }
 }
 blocks.push({x:base,z:z0+32,m:mesh()})
}

for(const base of boulevards)for(let j=base===0?0:-4;j<4;j++)district(base,j);
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
 const x=i*L,z=j*L;surface=-2;
 const altered=i<4&&j<4&&boulevards.some(b=>(b!==0||j>=0)&&(x===b||x+64===b));
 for(let r=0;r<2;r++){
 if(r?j===4:i===4)continue;
 if(altered&&(!r||boulevards.includes(x)))continue;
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
 if(i<4&&j<4&&!altered){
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
for(const s of [-1,1]){
 box(0,0,s*267,534,.85,.55,white);box(s*267,0,0,.55,.85,534,white);
 for(let i=-250;i<=250;i+=50){box(i,-1,s*345,42,12+rand()*35,52,0x729faf);box(s*349,-1,i,58,14+rand()*24,40,0x729faf)}
}
const coast=mesh();bakeShadows();
for(const s of [-1,1]){box(s*6,0,0,.65,6,.65,gold);box(s*6,1,0,.7,1,.7,dark)}
box(0,6,0,12.65,.8,.65,gold);for(let i=-5;i<=5;i+=2)box(i,6,-.34,1,.8,.08,dark);
const gate=mesh();
const route=[[0,96,0],[192,160,0],[192,-32,0],[32,-192,1],[-192,-96,0],[-192,160,0],[0,32,0]].map(([u,w,r])=>r?[u,w,r]:[bend(u,w),w,r]);
const traffic=Array.from({length:24},(_,i)=>({r:i%2,s:i%4<2?1:-1,l:(i%2?(i%9-4):[-4,-2,-1,1,2,4][(i>>1)%6])*64,t:rand()*512-256,v:8+rand()*6}));
let x=-3.5,z=0,a=0,cam=0,v=0,stage=0,time=0,done=false,paused=false,keys={},mode=2,last=0;
const map=$('map').getContext('2d'),clamp=(n,l,h)=>max(l,min(h,n));
let scale=1,slowFrames=0;
function resize(){
 canvas.width=Math.round(scale*min(innerWidth*(mode===2?min(1.5,window.devicePixelRatio||1):1),[960,560,2048][mode]));canvas.height=Math.round(canvas.width*innerHeight/innerWidth);g.viewport(0,0,canvas.width,canvas.height)
}
onresize=resize;resize();
$('quality').onclick=()=>{mode=(mode+1)%3;scale=1;slowFrames=0;$('quality').textContent=['軽量','最軽量','高画質'][mode];resize()};
function reset(){
 gear=0;clutch=0;running=true;rpm=850;noticeTime=0;
 if(done){stage=0;time=0;done=false;x=-3.5;z=0;a=0}
 else{const roads=Array.from({length:9},(_,i)=>(i-4)*64).map(u=>boulevards.includes(u)?bend(u,clamp(z,-256,256)):u);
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
 const now=audio.currentTime,load=keys.ArrowUp||(!manual&&keys.KeyW);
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
 if(code==='KeyP'||code==='Escape'){pause();return}
 if(paused)return;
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
 if(e.code==='KeyG'&&!paused){enterGarage();return}
 if(e.metaKey||e.altKey||e.ctrlKey||!/^(Key[QWEASDRFVBNMJHP]|Arrow(Left|Right|Up|Down)|Space|Escape)$/.test(e.code))return;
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
 if(abs(X)>265||abs(Z)>265)return true;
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
 const y=boulevards.some(b=>(b!==0||Z>0)&&abs(X-b)<56)?.084:abs(X-64*Math.round(X/64))>8&&abs(Z-64*Math.round(Z/64))>8?.19:.066;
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
 const t=p.age/p.life;
 if(p.hot){
 const w=.018+.014*(1-t),A=[p.x,p.y,p.z],B=[p.x-p.dx*.042,p.y-p.dy*.042,p.z-p.dz*.042];
 const edge=(P,k)=>[P[0]+c*w*k,P[1]+w*k*.7,P[2]-s*w*k];
 ribbon(edge(A,-1),edge(A,1),edge(B,1),edge(B,-1),t<.28?0xfff8bc:0xffa02c,1-t*t)
 }else{
 const r=.34+1.18*t;
 for(const i of [0,1,3,0,3,2]){
 const u=i&1,b=i>>1;
 vertex(p.x+(2*u-1)*c*r,p.y+(2*b-1)*r,p.z-(2*u-1)*s*r,0xe4e7eb,1,u+2*Math.floor((1-t)*32),b)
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
 const push=depth*(other?.5:1);
 x+=push*nx;z+=push*nz;
 if(other){other.x-=push*nx;other.z-=push*nz}
 if(rel>=0)return;
 const impulse=-rel/(1+lever*lever*.44+(other?1:0));
 vx+=nx*impulse;vz+=nz*impulse;
 yaw=clamp(yaw+lever*impulse*.44,-2,2);
 if(other){
 other.dx-=nx*impulse;other.dz-=nz*impulse;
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
 if(abs(X)>265.7)hit(-Math.sign(X),0,abs(X)-265.7,off);
 if(abs(Z)>265.7)hit(0,-Math.sign(Z),abs(Z)-265.7,off);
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
 if(abs(x-t.x)>5||abs(z-t.z)>5)continue;
 const u=x+s*off-t.x,q=z+c*off-t.z;
 const dx=t.r?u-clamp(u,-1.21,1.21):u,dz=t.r?q:q-clamp(q,-1.21,1.21),r=hypot(dx,dz);
 if(r<1.98&&r>0){hit(dx/r,dz/r,1.98-r,off,t);touched=true}
 }
 }
 if(!touched)break
 }
}
function moveTraffic(dt){
 for(const t of traffic){
 const lane=t.l+(t.r?1:-1)*3.5*t.s;
 if(t.x===undefined){t.x=t.r?t.t:lane;t.z=t.r?lane:t.t;t.dx=t.r?t.s*t.v:0;t.dz=t.r?0:t.s*t.v;t.wait=0}
 const along=(t.r?x-t.x:z-t.z)*t.s;
 const stop=abs(t.r?z-t.z:x-t.x)<2.25&&along>0&&along<9;
 t.wait=max(0,t.wait-dt);
 const follow=t.wait?0:stop?0:t.s*t.v;
 const cross=t.wait?0:clamp((lane-(t.r?t.z:t.x))*1.6,-3,3);
 const gain=min(1,dt*(stop||t.wait?6:1.7));
 t.dx+=((t.r?follow:cross)-t.dx)*gain;t.dz+=((t.r?cross:follow)-t.dz)*gain;
 t.x+=t.dx*dt;t.z+=t.dz*dt;
 if((t.r?t.x:t.z)*t.s>264){if(t.r)t.x=-264*t.s;else t.z=-264*t.s}
 }
}
function tick(dt){
 noticeTime-=dt;
 const gas=(!manual&&keys.KeyW)||keys.ArrowUp,brake=(!manual&&keys.KeyS)||keys.ArrowDown||keys.KeyV,slide=keys.Space;
 const steer=Number(!!((!manual&&keys.KeyD)||keys.ArrowRight))-Number(!!((!manual&&keys.KeyA)||keys.ArrowLeft));
 if(!done&&(time||gas||brake))time+=dt;
 moveTraffic(dt);
 const s=sin(a),c=cos(a);
 let forward=vx*s+vz*c,side=vx*c-vz*s;
 braking=!!(brake||slide);
 brakeGlow+=((braking?1:0)-brakeGlow)*(1-Math.exp(-dt*32));
 driftGrip=slide?1:max(0,driftGrip-dt*2.35);
 if(manual){
 forward=power(dt,forward,gas);
 const resistance=.19+forward*forward*.00038+(brake?13:0)+(slide?2.3:0);
 forward=Math.sign(forward)*max(0,abs(forward)-dt*resistance)
 }else{
 forward+=dt*(gas?(forward<0?19:10*fleet[selected][5]):brake?(forward>0?-18:-6):0);
 forward=Math.sign(forward)*clamp(abs(forward)-dt*((slide?3.25:1.05)+forward*forward*.004),0,forward<0?11:42*fleet[selected][5]);
 rpm=850+abs(forward)*118;
 }
 if(x< -128&&x> -256&&(!brake||abs(forward)>.2))forward+=dt*1.12*s;
 const offroad=boulevards.some(b=>(b||z>0)&&abs(x-b)<56&&abs(x-bend(b,z))>8.5&&abs(z-64*Math.round(z/64))>8);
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
 a+=yaw*dt;x+=vx*dt;z+=vz*dt;
 contacts();v=hypot(vx,vz);
 spin=(spin+(vx*s+vz*c)*dt/.38)%(PI*2);
 updateFX(dt,v>5&&(slide||abs(vx*c-vz*s)>4.2));
 cam+=(a-cam)*min(1,dt*6);impact*=Math.exp(-dt*9);
 if(!done){
 const [u,w,r]=route[stage];
 if(abs(x-u)<(r?2:6)&&abs(z-w)<(r?6:2)){stage++;done=stage===route.length}
 }
}
function hud(){
 const [u,w]=route[stage%route.length],px=n=>100+n*.36;
 map.fillStyle='#183347';map.fillRect(0,0,200,200);map.fillStyle='#427c69';
 for(const [X,Z] of parks)map.fillRect(px(X),px(-Z-64),23,23);
 map.fillStyle='#8399a3';for(let i=-4;i<=4;i++){if(!boulevards.includes(i*64))map.fillRect(px(i*64)-2,6,4,188);
 else{map.beginPath();map.strokeStyle='#a7c4ca';map.lineWidth=4;for(let j=-256;j<=256;j+=4)map.lineTo(px(bend(i*64,j)),px(-j));map.stroke()}map.fillRect(6,px(i*64)-2,188,4)}
 if(!done){map.fillStyle='#ffe144';map.beginPath();map.arc(px(u),px(-w),7,0,7);map.fill()}
 map.save();map.translate(px(x),px(-z));map.rotate(a);map.beginPath();map.moveTo(0,-10);map.lineTo(7,7);map.lineTo(0,4);map.lineTo(-7,7);map.closePath();map.fillStyle='#ff502e';map.strokeStyle='white';map.lineWidth=2;map.fill();map.stroke();map.restore();
 $('gear').textContent=manual?(gear===-1?'R':gear||'N'):(vx*sin(a)+vz*cos(a)<-.3?'R':'D');
 $('rpm').textContent=Math.round(rpm/10)*10+' rpm';
 $('tach').style.width=min(100,rpm/75)+'%';
 $('tach').style.background=rpm>6300?'#ff5243':'#58e7cc';
 $('info').textContent=manual?(!running?'エンスト ｜ R 再始動':noticeTime>0?notice:keys.KeyR?'クラッチ切断':keys.KeyF?'半クラッチ':gear?'直結':'ニュートラル'):'';
 $('shift').hidden=!manual;
 $('speed').textContent=Math.round(abs(v)*3.6);
 $('goal').textContent=done?'完走 '+time.toFixed(2)+' 秒 ｜ H で再挑戦':'旗 '+(stage+1)+' / 7　'+Math.round(hypot(u-x,w-z))+' m　'+time.toFixed(1)+' s'
}
// One reusable atlas for lettering and lamp lenses. The two brake states
// share identical geometry and UV coordinates.
const trimSheet=document.createElement('canvas'),trimTex=g.createTexture();
trimSheet.width=trimSheet.height=1024;
const customization=['paint','pattern','accent','nose','tail','badge','lens','headlight','taillight','registration','plateColor'];
let styling=false,previewBrake=false,brakeGlow=0,driftGrip=0;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function defaults(i){return {paint:hex(fleet[i][2]),pattern:'0',accent:'#fff2d1',nose:'s',tail:'sIOkAzE city',badge:'#e6e9ed',lens:'bar',headlight:'#e4f7ff',taillight:'#ff2435',registration:'81-23',plateColor:'#f8f6ea'}}
const designs=fleet.map((_,i)=>{
 try{return {...defaults(i),...JSON.parse(localStorage.getItem('bayline.design.1.'+i)||'{}')}}catch{return defaults(i)}
});
const lightLoc=loc('lightLevel'),patternLoc=loc('patternId'),baseLoc=loc('paintRGB'),stripeLoc=loc('stripeRGB'),offsetLoc=loc('studioOffset');
function rgb(location,value){
 const n=parseInt(value.slice(1),16);g.uniform3f(location,(n>>16)/255,((n>>8)&255)/255,(n&255)/255)
}
function applyDesign(){
 const d=designs[selected],q=trimSheet.getContext('2d');
 q.fillStyle='#10151d';q.fillRect(0,0,1024,1024);
 function label(x,y,w,h,text,color,background){
 q.fillStyle=background;q.fillRect(x,y,w,h);q.fillStyle=color;
 q.font='900 '+Math.floor(h*.73)+'px sans-serif';q.textBaseline='middle';q.textAlign='center';
 q.fillText(text,x+w/2,y+h*.54,w*.91)
 }
 const ink=parseInt(d.plateColor.slice(1),16);
 const darkPlate=(ink>>16)*.3+((ink>>8)&255)*.59+(ink&255)*.11<125;
 label(0,0,1024,272,d.registration,darkPlate?'#ffffff':'#102f2a',d.plateColor);
 label(0,288,504,139,d.nose,d.badge,'#151d26');
 label(520,288,504,139,d.tail,d.badge,'#151d26');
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
 if(['nose','headlight'].includes(id))garageAngle=PI+.12;
 if(['tail','registration','plateColor','taillight'].includes(id))garageAngle=.09;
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
 $('number').textContent=String(selected+1).padStart(2,'0')+' / 10';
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
 setStudio(false);g.uniform2f(offsetLoc,0,0);brakeGlow=driftGrip=0;garage=false;last=0;clearInputs();document.body.classList.remove('choosing');
 v=vx=vz=wheel=yaw=0;gear=0;rpm=850;running=true;clutch=0;previousTires=null;
 $('hint').textContent=manual?'↑ 加速  ← → 操舵  V 制動 ｜ R クラッチ  F 半クラ ｜ N 中立  B 後退':'矢印 / WASD  運転　Space ドリフト　G 車種変更　H 復帰';
 hud()
}
$('go').onclick=depart;$('change').onclick=enterGarage;
$('previous').onclick=()=>choose(selected-1);$('next').onclick=()=>choose(selected+1);
let dragging=false,dragX=0;
canvas.onpointerdown=e=>{if(garage){dragging=true;dragX=e.clientX;canvas.setPointerCapture(e.pointerId)}};
canvas.onpointermove=e=>{if(dragging){garageAngle+=(e.clientX-dragX)*.012;dragX=e.clientX}};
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

let hudTime=-100;
function frame(now){
 requestAnimationFrame(frame);if(paused||mode!==2&&last&&now-last<1000/[30,24][mode]-.8)return;
 if(mode===2&&!garage&&last){
 slowFrames=now-last>25?slowFrames+1:max(0,slowFrames-1);
 if(slowFrames>35&&scale>.62){scale=max(.62,scale*.85);slowFrames=0;resize()}
 }
 let dt=last?min(.1,(now-last)/1000):0;last=now;const dtFrame=dt;
 if(garage){showroom(dt);return}
 do{tick(min(dt,.009));dt-=.009}while(dt>0);
 const s=sin(cam),c=cos(cam),far=[220,140,365][mode];
 let back=8;
 for(const w of walls){
 if(w[2]<=1||abs(x-w[0])>w[2]+9||abs(z-w[1])>w[3]+9)continue;
 const ax=(x-w[0]-w[2]-.32)/(s||1e-8),bx=(x-w[0]+w[2]+.32)/(s||1e-8);
 const az=(z-w[1]-w[3]-.32)/(c||1e-8),bz=(z-w[1]+w[3]+.32)/(c||1e-8);
 const entry=max(min(ax,bx),min(az,bz));
 if(entry>=0&&entry<=min(max(ax,bx),max(az,bz)))back=min(back,max(1,entry))
 }
 boom=min(back,boom+dtFrame*5);
 const X=x-s*boom,Z=z-c*boom;
 g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
 const tilt=Math.atan2(2.55,boom)-.18;g.uniform2f(pitch,cos(tilt),sin(tilt));g.uniform4f(eye,X,3.18+impact+clamp((-X-128)*.115,0,14.72),Z,far);g.uniform3f(view,s,c,canvas.width/canvas.height);
 g.uniform4f(skyView,s,c,canvas.width/canvas.height,canvas.height);
 g.uniform2f(skyPitch,cos(tilt),sin(tilt));
 g.disable(g.DEPTH_TEST);draw(skyMesh);g.enable(g.DEPTH_TEST);draw(ground);draw(coast);
 for(const b of blocks){
 const dx=b.x-X,dz=b.z-Z;
 if(dx*s+dz*c>-48&&abs(dx*c-dz*s)<52+max(0,dx*s+dz*c+52)*canvas.width/canvas.height*.72&&dx*dx+dz*dz<(far+48)**2)draw(b.m)
 }
 if(!done){const [u,w,r]=route[stage];draw(gate,u,w,r*PI/2)}
 traffic.forEach((t,i)=>{if((t.x-x)**2+(t.z-z)**2<far*far)draw(cars[i%4],t.x,t.z,(t.r?PI/2:0)+(t.s<0?PI:0))});
 g.uniform2f(roll,cos(spin),sin(spin));g.uniform1f(lightLoc,brakeGlow);draw(player,x,z,a);drawFX(s,c);audioUpdate();if(now-hudTime>90){hud();hudTime=now}
}
requestAnimationFrame(frame);
