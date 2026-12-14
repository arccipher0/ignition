import * as T from "three";
const vert = `
attribute vec2 kind; varying vec2 m; varying vec3 P,N,L;varying vec2 tex;
void main(){
m=kind; L=position;tex=uv;
mat3 rot=mat3(instanceMatrix);
vec3 scale=vec3(dot(rot[0],rot[0]),dot(rot[1],rot[1]),dot(rot[2],rot[2]));
N=normalize(rot*(normal/max(scale,vec3(1e-15))));
P=(instanceMatrix*vec4(position,1.)).xyz;
gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const frag = `
varying vec2 m; varying vec3 P,N,L;varying vec2 tex;
uniform float cut,heat,time,beat;
uniform vec3 blast;
uniform sampler2D shade,badge;
uniform mat4 shadowVP;
float shadeAt(vec3 p,vec3 n){
 vec4 q=shadowVP*vec4(p+n*.006,1.);
 vec3 u=q.xyz*.5+.5;
 if(max(abs(u.x-.5),abs(u.y-.5))>.49)return 1.;
 float oc=0.;
 for(int i=0;i<12;i++){
  float j=float(i);vec2 r=vec2(cos(j*2.4),sin(j*2.4))*(.00047+.00035*j);
  float depth=texture2D(shade,u.xy+r).r;
  oc+=smoothstep(.00015,.00161+.00015*j,u.z-depth);
 }
 return 1.-oc/12.;
}
float hash(vec3 p){
p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float band(float x,float c,float w,float blur){return 1.-smoothstep(w,w+blur,abs(x-c));}
vec3 light(vec3 R,float r,vec3 P){
vec3 D=normalize(R+vec3(.095,.033,.08)*P);
float h=D.y,x=D.x,z=D.z;
float e=r*.386+.013;
vec3 b=vec3(.011,.013,.019)+vec3(.059,.08,.113)*smoothstep(.05,.91,h);
b+=vec3(1.,.982,.947)*3.7*band(x,-.38,.225,e)*smoothstep(.36,.64,h)*band(z,.1,.65,e);
b+=vec3(.69,.858,1.)*3.62*band(z,-.57,.15,e)*smoothstep(.05,.3,h);
b+=vec3(1.,.91,.8)*1.72*band(z,.54,.034,e)*smoothstep(.1,.42,h);
b+=vec3(.53,.68,1.)*1.84*band(x,.31,.049,e)*smoothstep(.15,.56,h);
b+=vec3(.85,.93,1.)*3.3*band(h,.085,.058,e)*smoothstep(.4,.7,abs(x));
b+=vec3(.76,.84,1.)*.56*band(h,-.36,.16,e);
b+=vec3(1.,.61,.26)*(.67+heat*2.)*band(h,-.33,.021,e)*smoothstep(.02,.25,x);
b+=vec3(.67,.784,1.)*1.2*band(h,.06,.014,e)*smoothstep(.35,.55,z);
b+=vec3(.016,.021,.029)*smoothstep(.45,.9,z);
 float drift=cos(time*.91);
 b+=vec3(1.,.73,.437)*band(x,-.57+.134*drift,.026,e)*smoothstep(-.04,.52,z)*2.9;
 b+=vec3(.82,.89,1.)*band(x,.72+.146*drift,.031,e)*smoothstep(.14,.74,z)*3.31;
 b+=vec3(.77,.86,1.)*.82*pow(max(.0,dot(D,normalize(vec3(.82,.29,.41)))),31.);
 b+=vec3(.97,.72,.44)*.42*pow(max(.0,dot(D,normalize(vec3(-.86,-.19,.32)))),48.);
return b;}
float haze(vec3 v){
 vec3 i=floor(v),d=fract(v);d=d*d*(3.-2.*d);
 vec2 z=vec2(0.,1.);
 return mix(mix(mix(hash(i),hash(i+z.yxx),d.x),mix(hash(i+z.xyx),hash(i+z.yyx),d.x),d.y),
 mix(mix(hash(i+z.xxy),hash(i+z.yxy),d.x),mix(hash(i+z.xyy),hash(i+1.),d.x),d.y),d.z);
}
void main(){
 if(m.y>.5&&P.z<cut)discard;
 int id=int(m.x+.5);
 vec3 v=normalize(cameraPosition-P),n=normalize(N);if(dot(n,v)<0.)n=-n;
 float h=hash(floor(L*vec3(571.,1534.,474.)))-.5;
 float brush=hash(vec3(floor(L.y*1361.),floor(L.x*9.),floor(L.z*4.)))-.5;
 vec3 base=vec3(.247,.279,.32);float r=.29,metal=1.;
 if(id==1){base=vec3(.566,.59,.63);r=.39;}
 if(id==2){base=vec3(.032,.037,.046);r=.28;}
 if(id==3){base=vec3(.44,.008,.001);r=.53;metal=.07;}
 if(id==4){base=vec3(.868,.492,.169);r=.27;}
 if(id==5||id==17||id==13||id==14){
  float dist=id==17?tex.x:(id==5?.35:.01);
  float stain=dist+.019*haze(P*22.)+.005*h;
  float pat=haze(P*8.)-.5;
  float speck=haze(P*79.);
  float scar=smoothstep(.67,.925,speck)*.29;
  vec3 oxide=mix(vec3(.225,.098,.037),vec3(.135,.058,.167),smoothstep(.016,.057,stain));
  oxide=mix(oxide,vec3(.048,.125,.182),smoothstep(.056,.092,stain));
  base=mix(oxide,vec3(.387,.262,.16),smoothstep(.082,.178,stain));
  base*=.984+.32*pat-scar;
  n=normalize(n+.018*vec3(pat,pat*2.,speck)+h*.013);
  if(id==17)r=.43+pat*.16+scar;
  if(id!=17)r=.438+.17*haze(P*18.);
  if(id==5){base=vec3(.22,.153,.098);r=.58;}
  if(id==13||id==14){
    float weld=.51+.46*cos(tex.x*245.044+tex.y*6.283);
    base=vec3(.35,.232,.142)*(.64+.346*weld);
    r=.56+.123*weld;
  }
 }
 if(id==19){base=vec3(.24,.138,.083);r=.407;}
 if(id==15){
  float a=length(L.xz),groove=cos(371.*a);
  n=normalize(n+vec3(L.x,0.,L.z)*.018*groove);base=vec3(.376,.355,.319)*(.95+.054*groove);r=.31;
 }
 if(id==18){
  float patina=haze(P*29.)+.55*haze(P*108.);
  r=.34+.158*patina;base=vec3(.41,.39,.36)*(.86+.112*patina);
  n=normalize(n+vec3(.027*h,.034*patina,.027*brush));
 }
 if(id==6){base=vec3(.012,.015,.019);r=.82;metal=.01;}
 if(id==7){base=vec3(.88,.91,.96);r=.106;}
 if(id==12){
  float noise=haze(L*4.+vec3(time*3.,0.,time*1.21))*.62+.38*haze(L*11.-time*4.);
  float f=abs(L.y)+noise*.53;
  float m=abs(length(L.xz)-.75);
  if(f<.42)discard;
  vec3 hue=mix(vec3(6.1,1.43,.05),vec3(.44,.041,.006),smoothstep(.14,.78,noise));
  gl_FragColor=vec4(hue*(.167+.676*smoothstep(.72,1.,f)),1.);return;
 }
 if(id==9){
 float f=haze(L*vec3(6.,3.,6.)+vec3(0.,time*5.,0.));
 float c=1.-abs(dot(n,v));
 gl_FragColor=vec4(mix(vec3(21.,9.,2.),vec3(2.7,.24,.015),smoothstep(.18,.78,c+f*.64))*(.121+1.37*f),1.);return;
 }
 n=normalize(n+vec3(h,brush,h*.54)*r*(id==3?.135:.048));
 float F=pow(max(0.,1.-dot(v,n)),4.);
 if(id==10){
  vec3 ink=texture2D(badge,vec2(.5+L.x/1.092,.5+L.y/.423)).rgb;
  base=mix(vec3(.016,.018,.022),vec3(1.,.736,.318),ink.r);
  r=.231;
 }
 vec3 R=reflect(-v,n);
 float key=clamp(dot(n,normalize(vec3(-.6,1.,.56)))*.72+.26,.02,1.);
 float ambient=.46+.52*smoothstep(-.57,2.4,P.y);
 vec3 c=base*(.08+key*.69)*(1.-metal)+light(R,r,P)*mix(mix(vec3(.039),base,metal),vec3(.91),F)*(1.-.67*r)+base*(.009+key*.059)*metal;
 float shadow=shadeAt(P,n);
 float cavity=(1.-smoothstep(.36,1.56,abs(P.x)))*(1.-smoothstep(2.4,3.,abs(P.z)))*(1.-smoothstep(.2,1.65,P.y));
 c*=ambient*(1.+h*.092+brush*.08)*(.21+.79*shadow)*(1.-cavity*.58);
 c*=.56+.32*smoothstep(.1,.83,F);
 if(id==10)c+=.61*base;
 if(id==3)c*=1.96;
 if(id==1||id==0||id==7){
  float marks=abs(fract(L.y*121.+.006*sin(414.*L.x))-.5);
  c*=.94+.08*smoothstep(.01,.136,marks);
 }
 c*=.85+.18*smoothstep(-.7,2.9,P.y);
 c+=vec3(.134,.274,.56)*pow(max(0.,1.-abs(dot(v,n))),3.)*.32;
 if(time>4.5&&time<5.56){
  float z=2.94-(time-4.5)*4.27;
  c+=vec3(.378,.242,.115)*(.083+.55*F)*exp(-abs(P.z-z)*3.)*smoothstep(.54,1.27,P.y);
 }
 float dist=length(P-blast);
 c+=vec3(1.,.325,.05)*(beat*(.09/(dist*dist+.018)+.38*F/(.22+dist*dist)));
 if(id==5||id==17||id==13||id==14){
 // The heat front moves from the ports down towards the exhaust collector.
 float seed=haze(P*4.8)-.5;
 float grain=.237*seed+.129*(haze(P*24.)-.5)+.061*(haze(P*91.)-.5)+.059*h;
 float zone=1.-smoothstep(-.12,1.38,P.y);
 float ripple=sin(time*10.-P.z*2.18+P.y*3.);
 float line=id==17?(1.-smoothstep(.01,.053,tex.x))*.122:0.;
 float heatwave=smoothstep(.347+zone*.19,.663+zone*.19,heat);
 float fired=.066*cos(6.83*(P.z+.112*sign(P.x))-time*13.)*smoothstep(.27,1.14,P.y);
 float energy=heat*(.832+.209*heatwave+.037*ripple+fired-line)*(.637+.383*smoothstep(-.15,1.49,P.y)+grain+.04*sin(4.4*P.z+P.x*2.));
 if(id==13||id==14)energy*=.747;
 if(id==5)energy*=.791;
 float q=max(energy-.106,0.)*1.19;
 c*=1.-.85*smoothstep(.18,.76,energy);
 c+=vec3(3.54,.515,.034)*pow(vec3(q),vec3(3.24,6.05,9.3))*(.46+.54*abs(dot(n,v)));
 }
 if(id!=5&&id!=17){
  float d=length(vec2(abs(P.x)-2.16,P.y-.72));
  c+=vec3(1.,.226,.035)*pow(heat,3.)*.98*exp(-max(d-.32,.0)*2.9)*(.251+.749*max(.0,dot(n,normalize(vec3(sign(P.x)*2.16-P.x,.72-P.y,.001)))))*(1.-smoothstep(2.,2.65,P.z));
 }
 if(m.y>.5)c+=vec3(.28,1.58,2.81)*band(P.z,cut,.012,.12);
 gl_FragColor=vec4(c,1.);
}`;
export function materials(U) {
  const mat = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: vert,
    fragmentShader: frag,
    side: T.DoubleSide,
  });
  const wire = new T.ShaderMaterial({
    uniforms: U,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float cut,time; varying vec3 p;void main(){if(p.z>cut)discard;gl_FragColor=vec4(.15,.65,.91,.049*(1.-.82*smoothstep(17.08,17.805,time)+.61*smoothstep(18.38,18.834,time))+.15*exp(-abs(cut-p.z)*4.));}`,
  });
  return [mat, wire];
}
const pass = `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
export function output(renderer, view, U, w, h) {
  const rt = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    samples: 4,
  });
  rt.depthTexture = new T.DepthTexture(w, h);
  const low = new T.WebGLRenderTarget(Math.floor(w / 4), Math.floor(h / 4), {
      type: T.HalfFloatType,
    }),
    blur = low.clone();
  const plane = new T.PlaneGeometry(2, 2),
    cam = new T.Camera();
  function quad(f, uniforms) {
    return new T.Mesh(
      plane,
      new T.ShaderMaterial({
        uniforms: { ...U, ...uniforms },
        vertexShader: pass,
        fragmentShader:
          "varying vec2 v;uniform sampler2D src;uniform float time,heat,beat,cut; uniform vec2 px;\n" +
          f,
        depthTest: false,
        depthWrite: false,
      }),
    );
  }
  const sm = `uniform vec2 dir;void main(){vec3 c=vec3(0.);float norm=0.;for(int i=-8;i<=8;i++){float j=float(i),a=exp(-j*j*.043);c+=min(vec3(10.),texture2D(src,v+dir*j).rgb)*a;norm+=a;}gl_FragColor=vec4(c/norm,1.);}`;
  const x = quad(sm, {
      src: { value: rt.texture },
      dir: { value: new T.Vector2(5 / w, 0) },
    }),
    y = quad(sm, {
      src: { value: low.texture },
      dir: { value: new T.Vector2(0, 5 / h) },
    });
  const end = quad(
    `
 uniform sampler2D depth,glow;
 uniform float fade,zoom,flare,phase,load,mixWeight,focus,aperture,hotDepth,rack,slot;
 uniform vec3 hotspot;
 vec3 aura(vec2 pt) {
   float hot=smoothstep(17.,22.,time);
   float level=smoothstep(8.95,10.05,time)*(1.-smoothstep(19.12,20.13,time))+.42*smoothstep(24.,25.,time)*(1.-smoothstep(28.2,29.38,time));
   vec2 q=pt*vec2(1.77778,1.);
   float radius=length(q);
   float angle=atan(q.y,q.x)/6.2831853+.5;
   float seg=fract(angle*12.+.5)-.5;
   float n=floor(angle*12.+.5);
   float d=mod(phase-n+24.,12.);
   float glint=exp(-d*.89)*.88;
   float spin=.017*time+.035*load;
   float bend=.0045*sin(75.3982*angle+time*2.3)+.013*load*sin(37.6991*angle-time*4.);
   float size=.436+.039*load;
   float f=0.;
   for(int j=0;j<4;j++){
    float fi=float(j);
    float r=abs(radius-size-fi*.014-(.36+fi)*bend);
    float env=.54+.44*sin(6.283*(angle*3.+spin*7.+fi*.16));
    f+=env*(.038*exp(-r*95.)+.28*(1.-smoothstep(.00036,.00186,r)))*(.51+.48*cos(fi*2.));
   }
   float u=abs(radius-size-.034);
   float gate=(1.-smoothstep(.326,.356,abs(seg)));
   float lit=glint*gate*(.6*(1.-smoothstep(.0005,.003,u))+.127*exp(-85.*u));
   float ticks=(1.-smoothstep(.031,.19,abs(fract(angle*144.+.5)-.5)))*(1.-smoothstep(.003,.006+gate*.004,abs(radius-size-.095)));
   vec3 col=mix(vec3(.082,.466,.94),vec3(1.6,.433,.083),hot);
   return level*(col*(f+ticks*.091+lit)+vec3(1.,.37,.093)*lit*1.7);
 }
 float rnd(vec2 p);float specks(vec2 pt){
   float f=0.;
   for(int i=0;i<3;i++){
    float fi=float(i);
    vec2 q=(pt*vec2(1.778,1.)+vec2(.0126,-.031)*time*(.8+fi*.441))*(13.-fi*3.);
    vec2 cell=floor(q);
    float seed=rnd(cell+fi*103.);
    vec2 uv=fract(q)-.19-.6*vec2(seed,rnd(cell.yx+5.));
    f+=(.5+.5*sin(time*1.62+seed*52.))*(1.-smoothstep(.0,.017+fi*.005,length(uv)))*step(.57,seed);
   }
   return f;
 }
 float readZ(vec2 uv){return .28/(1.-.9965*texture2D(depth,uv).r);}
 float rnd(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 void main(){
 vec2 u=v-.5;
 float t=rnd(gl_FragCoord.xy),d=readZ(v);
 vec2 ray=v;
 if(time>22.&&time<28.&&heat>.44){
  vec3 near=texture2D(glow,v-vec2(.0,.064)).rgb;
  float hot=smoothstep(.22,1.17,near.r-1.9*near.g);
  float a=v.x*57.+v.y*39.-time*7.4;
  float wave=sin(a+1.7*sin(v.x*71.-time*4.91))+.53*sin(v.x*193.-v.y*120.+time*12.);
  ray+=vec2(wave,cos(a*1.66+wave))*.0018*hot*heat;
 }
 vec3 C=texture2D(src,ray).rgb;
 vec3 B=texture2D(glow,v).rgb;
 float occ=0.;
 if(d<63.){
 vec2 a=vec2(cos(6.283*t),sin(6.283*t));
 for(int j=1;j<=16;j++){
 a=mat2(-.7374,.6755,-.6755,-.7374)*a;
 float sc=(.55+float(j)*.105)*float(j)*zoom/d;
 float dz=d-readZ(v+px*a*sc);
 occ+=smoothstep(.007,.049,dz)*(1.-smoothstep(.09,.88,dz));
 }
 C*=exp(-occ*.168);
  float coc=clamp((d-focus)/d,-.68,.63);
  float blur=abs(coc)*aperture*23.*zoom;
  if(blur>1.1){
   vec3 acc=C*1.8;
   float sw=1.8;
   vec2 a=vec2(cos(t*6.283),sin(t*6.283));
   for(int i=1;i<=22;i++){
    a=mat2(-.7374,.6755,-.6755,-.7374)*a;
    vec2 uv=v+px*a*blur*sqrt(float(i)/22.);
    vec3 c=texture2D(src,uv).rgb;
    float other=readZ(uv);
    float wt=(1.-smoothstep(.25,1.46,abs(other-d)))*(.8+.49*min(3.,c.g));
    acc+=c*wt;sw+=wt;
   }
   C=mix(C,acc/sw,smoothstep(1.1,4.7,blur)*.946);
  }
 }else{
 float grad=exp(-6.*dot(u-vec2(-.18,.29),u-vec2(-.18,.29)));
 float cool=smoothstep(8.97,10.3,time)*(1.-smoothstep(19.14,20.,time));
 float slide=.32*sin(.46*time)-.095;
 float sky=pow(max(.0,v.y),1.3);
 vec3 fog=mix(vec3(.029,.054,.086),vec3(.048,.054,.078),smoothstep(18.,22.,time));
 C+=vec3(.004,.006,.009)+fog*(.224*grad+sky*(.18+exp(-36.*pow(abs(u.x-slide+.24*u.y),2.))*.53));
 C+=vec3(.092,.017,.002)*heat*heat*exp(-18.*dot(u-vec2(.27,-.025),u-vec2(.27,-.025)));
 C+=vec3(.016,.042,.06)*cool*grad;
 }
 if(d>63.)C+=aura(u)*(1.-.875*smoothstep(16.7,17.5,time)*(1.-smoothstep(19.1,19.94,time)));
 C+=vec3(.088,.102,.111)*specks(u)*(.26+.74*smoothstep(9.,13.,time))*(1.-smoothstep(29.,31.,time));
 if(time>=10.&&time<19.93){
   vec2 diff=(v-(hotspot.xy*.5+.5))*vec2(1.77778,1.);
   float r=length(diff);
   float vis=smoothstep(hotDepth-1.85,hotDepth-.082,readZ(hotspot.xy*.5+.5));
   float flash=rack*.76+.24;
   float a=exp(-abs(diff.y)*419.-abs(diff.x)*6.2)*.56+exp(-r*43.)*.768;
   C+=vec3(1.,.344,.048)*beat*a*vis*flash;
 }
 C+=B*.095+vec3(1.,.412,.126)*flare*.036;
 C*=max(.3,1.099-.946*dot(u,u));
 C=max(vec3(0.),C-.003);
 C=C*(2.51*C+.03)/(C*(2.43*C+.59)+.14);
 C=pow(C,vec3(.485,.48,.475));
 C+=.019*(rnd(gl_FragCoord.xy+fract(time)*321.)-.5);
 gl_FragColor=vec4(C*fade*mixWeight,mixWeight);
 }`,
    {
      src: { value: rt.texture },
      depth: { value: rt.depthTexture },
      glow: { value: blur.texture },
      px: { value: new T.Vector2(1 / w, 1 / h) },
    },
  );
  const hull = new T.WebGLRenderTarget(w / 2, h / 2);
  hull.depthTexture = new T.DepthTexture(w / 2, h / 2);
  U.castZ = { value: hull.depthTexture };
  const silhouette = new T.ShaderMaterial({
    uniforms: {},
    vertexShader: vert,
    side: T.DoubleSide,
    fragmentShader: `void main(){gl_FragColor=vec4(1.);}`,
  });
  const shadow = new T.WebGLRenderTarget(1536, 1536);
  shadow.depthTexture = new T.DepthTexture(1536, 1536);
  const lamp = new T.OrthographicCamera(-6, 6, 6, -6, 0.3, 36);
  const caster = new T.ShaderMaterial({
    uniforms: U,
    vertexShader: vert,
    fragmentShader: `varying vec2 m;varying vec3 P; uniform float cut;void main(){if(m.y>.5&&P.z<cut)discard;gl_FragColor=vec4(1.);}`,
  });
  U.shade = { value: shadow.depthTexture };
  U.shadowVP = { value: new T.Matrix4() };
  const accum = new T.WebGLRenderTarget(w, h, {
    type: T.HalfFloatType,
    depthBuffer: false,
  });
  const resolve = quad(
    `void main(){gl_FragColor=vec4(texture2D(src,v).rgb,1.);}`,
    { src: { value: accum.texture } },
  );
  end.material.transparent = true;
  end.material.premultipliedAlpha = true;
  end.material.blending = T.AdditiveBlending;
  return (sc, sub, count) => {
    lamp.position.set(5 * Math.cos(0.61 * U.time.value), 10, 5);
    lamp.lookAt(0, 1, 0);
    lamp.updateMatrixWorld();
    U.shadowVP.value.multiplyMatrices(
      lamp.projectionMatrix,
      lamp.matrixWorldInverse,
    );
    sc.overrideMaterial = caster;
    renderer.setRenderTarget(shadow);
    const extras = sc.children.slice(-3),
      state = extras.map((o) => o.visible);
    for (let o of extras) o.visible = false;
    renderer.render(sc, lamp);
    if (U.time.value > 16.59 && U.time.value < 19.93) {
      sc.overrideMaterial = silhouette;
      renderer.setRenderTarget(hull);
      renderer.render(sc, view);
    }
    extras.forEach((o, i) => (o.visible = state[i]));
    sc.overrideMaterial = null;
    renderer.setRenderTarget(rt);
    renderer.render(sc, view);
    renderer.setRenderTarget(low);
    renderer.render(x, cam);
    renderer.setRenderTarget(blur);
    renderer.render(y, cam);
    renderer.setRenderTarget(count > 1 ? accum : null);
    renderer.autoClear = sub === 0;
    renderer.render(end, cam);
    renderer.autoClear = true;
    if (count > 1 && sub === count - 1) {
      renderer.setRenderTarget(null);
      renderer.render(resolve, cam);
    }
  };
}
