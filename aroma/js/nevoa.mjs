// Shaders da névoa. A perfumaria não usa biblioteca: é um simulador de fluido pequeno (velocidade,
// pressão e duas densidades) e uma composição em que a densidade serve de máscara para a foto.
const topo = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 cor;
`

export const VERTICE = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`

const RUIDO = `
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<4;i++){ s+=a*ruido(p); p=p*2.03+17.1; a*=.5; } return s; }
`

// Leva a velocidade adiante e soma forças: redemoinho, brisa, empuxo da névoa e os jatos do borrifador.
export const VELOCIDADE = topo + RUIDO + `
uniform sampler2D uVel, uDens; uniform vec2 uTexel; uniform float uDt, uT, uAspecto;
uniform vec4 uJato[2]; uniform vec3 uForca[2];
float rot(vec2 q){ return texture(uVel,q+vec2(uTexel.x,0)).y-texture(uVel,q-vec2(uTexel.x,0)).y
  -texture(uVel,q+vec2(0,uTexel.y)).x+texture(uVel,q-vec2(0,uTexel.y)).x; }
void main(){
  vec2 q=uv-uDt*texture(uVel,uv).xy*uTexel;
  vec2 v=texture(uVel,q).xy/(1.+.55*uDt);
  float c=rot(uv);
  vec2 g=vec2(abs(rot(uv+vec2(0,uTexel.y)))-abs(rot(uv-vec2(0,uTexel.y))),
              abs(rot(uv-vec2(uTexel.x,0)))-abs(rot(uv+vec2(uTexel.x,0))));
  v+=g/(length(g)+1e-3)*c*vec2(1.,-1.)*5.*uDt;
  vec2 d=texture(uDens,uv).xy; float m=min(d.x+d.y,1.6);
  vec2 s=vec2(uv.x*uAspecto,uv.y)*2.6;
  float e=.02;
  vec2 brisa=vec2(fbm(s+vec2(0,e)+uT*.07)-fbm(s-vec2(0,e)+uT*.07),fbm(s-vec2(e,0)+uT*.07)-fbm(s+vec2(e,0)+uT*.07))/e;
  v+=(brisa*9.+vec2(0.,5.))*m*uDt;
  for(int i=0;i<2;i++){ vec2 o=(uv-uJato[i].xy)*vec2(uAspecto,1.); float w=exp(-dot(o,o)/uJato[i].z); v+=(uForca[i].xy-v)*w*uJato[i].w; }
  cor=vec4(clamp(v,-900.,900.),0,1);
}`

export const DIVERGENCIA = topo + `
uniform sampler2D uVel; uniform vec2 uTexel;
void main(){
  float l=texture(uVel,uv-vec2(uTexel.x,0)).x, r=texture(uVel,uv+vec2(uTexel.x,0)).x;
  float b=texture(uVel,uv-vec2(0,uTexel.y)).y, t=texture(uVel,uv+vec2(0,uTexel.y)).y;
  cor=vec4(.5*(r-l+t-b),0,0,1);
}`

export const PRESSAO = topo + `
uniform sampler2D uP, uDiv; uniform vec2 uTexel;
void main(){
  float s=texture(uP,uv-vec2(uTexel.x,0)).x+texture(uP,uv+vec2(uTexel.x,0)).x+texture(uP,uv-vec2(0,uTexel.y)).x+texture(uP,uv+vec2(0,uTexel.y)).x;
  cor=vec4((s-texture(uDiv,uv).x)*.25,0,0,1);
}`

export const GRADIENTE = topo + `
uniform sampler2D uP, uVel; uniform vec2 uTexel;
void main(){
  vec2 g=vec2(texture(uP,uv+vec2(uTexel.x,0)).x-texture(uP,uv-vec2(uTexel.x,0)).x,texture(uP,uv+vec2(0,uTexel.y)).x-texture(uP,uv-vec2(0,uTexel.y)).x);
  cor=vec4(texture(uVel,uv).xy-.5*g,0,1);
}`

// Densidade: canal x é o perfume A, y é o B. Cada um tem uma "reserva" elíptica que o mantém no ar.
export const DENSIDADE = topo + RUIDO + `
uniform sampler2D uVel, uDens; uniform vec2 uTexel; uniform float uDt, uT, uAspecto;
uniform vec4 uJato[2]; uniform vec3 uForca[2];
uniform vec4 uNuvem[2]; uniform vec2 uNivel, uSome;
float reserva(int i){
  vec2 o=(uv-uNuvem[i].xy)/max(uNuvem[i].zw,vec2(.001));
  float l=length(o), r=l+(fbm(vec2(uv.x*uAspecto,uv.y)*3.1+float(i)*9.+vec2(uT*.045,-uT*.06))-.5)*1.15*smoothstep(0.,.7,l);
  return smoothstep(1.12,.35,r);
}
void main(){
  vec2 q=uv-uDt*texture(uVel,uv).xy*uTexel;
  vec2 d=texture(uDens,q).xy/(1.+uSome*uDt);
  for(int i=0;i<2;i++){ vec2 o=(uv-uJato[i].xy)*vec2(uAspecto,1.); float w=exp(-dot(o,o)/uJato[i].z)*uJato[i].w; d+=w*uForca[i].xy; }
  vec2 alvo=vec2(reserva(0),reserva(1))*uNivel*1.9;
  d+=max(alvo-d,0.)*min(1.,.95*uDt);
  cor=vec4(min(d,vec2(3.2)),0,1);
}`

export const COMPOSICAO = topo + RUIDO + `
uniform sampler2D uDens, uFotoA, uFotoB; uniform vec2 uTexel, uTela; uniform vec3 uFundo, uPigA, uPigB;
uniform vec4 uCorteA, uCorteB; uniform vec4 uAbrigo[6]; uniform float uT, uVeu, uTemA, uTemB;
void main(){
  vec2 px=uv*uTela; float protege=1., rasgo=(fbm(px/170.+vec2(uT*.04,uT*.03))-.5)*1.5;
  for(int i=0;i<6;i++){ vec4 a=uAbrigo[i]; if(a.z<=0.) continue;
    vec2 k=max(abs(px-a.xy)-a.zw,0.); protege*=smoothstep(-.1,1.,length(k)/uVeu*(1.+rasgo)); }
  vec2 d=texture(uDens,uv).xy*protege;
  vec2 gx=texture(uDens,uv+vec2(uTexel.x*1.5,0)).xy-texture(uDens,uv-vec2(uTexel.x*1.5,0)).xy;
  vec2 gy=texture(uDens,uv+vec2(0,uTexel.y*1.5)).xy-texture(uDens,uv-vec2(0,uTexel.y*1.5)).xy;
  vec2 g=vec2(gx.x+gx.y,gy.x+gy.y)*protege;
  d*=.72+.56*fbm(vec2(uv.x*uTela.x/uTela.y,uv.y)*6.+g*1.5+vec2(uT*.05,-uT*.07));
  float s=d.x+d.y, a=1.-exp(-s*1.35), w=smoothstep(.32,.68,d.y/max(s,1e-4));
  vec2 dob=-g*.028;
  vec3 fa=mix(uPigA,texture(uFotoA,(uv+dob)*uCorteA.xy+uCorteA.zw).rgb,uTemA);
  vec3 fb=mix(uPigB,texture(uFotoB,(uv+dob)*uCorteB.xy+uCorteB.zw).rgb,uTemB);
  vec3 foto=mix(fa,fb,w), pig=mix(uPigA,uPigB,w);
  float claro=dot(uFundo,vec3(.3,.6,.1));
  vec3 c=uFundo*(1.+.05*(ruido(uv*3.)-.5));
  c=mix(c,mix(pig,uFundo,.18),smoothstep(0.,.5,a)*.86);
  c=mix(c,foto,smoothstep(.3,.8,a));
  float luz=dot(g,vec2(-.62,.78));
  c+=luz*mix(.16,.07,claro)*(1.-smoothstep(.72,1.,a))*mix(pig+.35,vec3(1.),.4);
  c+=(h2(px+fract(uT)*61.)-.5)/90.;
  cor=vec4(c,1.);
}`

export const GOTAS_V = `#version 300 es
in vec4 g; uniform vec2 uTela; uniform float uDpr; out float vida;
void main(){ vida=g.w; gl_Position=vec4(g.x/uTela.x*2.-1.,1.-g.y/uTela.y*2.,0.,1.); gl_PointSize=g.z*uDpr; }`
export const GOTAS_F = `#version 300 es
precision highp float; in float vida; out vec4 cor; uniform vec3 uCor;
void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float a=(1.-r)*vida*.8; cor=vec4(uCor*a,a); }`
export const COPIA = topo + `uniform sampler2D uTex; void main(){ cor=texture(uTex,uv); }`
