// Frasco de vidro desenhado por raymarching: casca, cavidade, base grossa, líquido que balança,
// válvula e tampa. A forma é definida por números, então um frasco vira o outro sem trocar de modelo.
export const FRASCO = `#version 300 es
precision highp float; precision highp sampler2D;
in vec2 uv; out vec4 cor;
uniform sampler2D uCena, uTexto;
uniform vec4 uQuadro;            // retângulo do frasco na tela, em uv: x, y, largura, altura
uniform vec2 uJanela;            // metade da largura e altura vistas, em unidades do frasco
uniform vec3 uCaixa, uTampaDim;  // metade das medidas do corpo e da tampa
uniform vec4 uTipo;              // arredondamento, cilindro, disco, facetado
uniform vec3 uTampaTipo;         // esfera, facetada, arredondamento
uniform vec3 uLiq, uTampaCor, uFundo, uTexCor;
uniform vec2 uTampaMat;          // metal, aspereza
uniform vec2 uGiro, uOnda;       // rotação y/x; inclinação do líquido
uniform float uCheio, uTampa, uAperto, uEspelho, uPx, uOpaco, uSombra;
#define PAR .055

float caixa(vec3 p, vec3 b, float r){ vec3 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r; }
float cil(vec3 p, float a, float h, float r){ vec2 q=vec2(length(p.xz)-a+r,abs(p.y)-h+r); return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float oct(vec3 p, vec3 b, float r){
  vec3 q=abs(p); float k=(q.x/b.x+q.z/b.z-1.42)*.7*min(b.x,b.z);
  float t=(q.y/b.y+max(q.x/b.x,q.z/b.z)-1.72)*.6*min(b.x,b.y);
  return max(max(max(q.x-b.x,q.z-b.z),max(k,t)),q.y-b.y)-.012*r;
}
float forma(vec3 p, float e){
  float w=1.-uTipo.y-uTipo.z-uTipo.w, d=0.; vec3 b=uCaixa;
  if(w>.001) d+=w*caixa(p,b,uTipo.x);
  if(uTipo.y>.001) d+=uTipo.y*cil(p,b.x,b.y,.09);
  if(uTipo.z>.001) d+=uTipo.z*cil(p.xzy,b.y,b.z,.12);
  if(uTipo.w>.001) d+=uTipo.w*oct(p,b,1.);
  return d+e;
}
float dentro(vec3 p){ return max(forma(p,PAR+.02),-(p.y+uCaixa.y-.17)); }

float hh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gran(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float yTopo(){ return uCaixa.y; }
vec2 menor(vec2 a, vec2 b){ return a.x<b.x?a:b; }
// Peças opacas: 1 colar, 2 bico, 3 tampa
vec2 pecas(vec3 p){
  float y=yTopo();
  vec2 r=vec2(cil(p-vec3(0,y+.045,0),.155,.065,.02),1.);
  float ap=uAperto*.055;
  vec3 b=p-vec3(0,y+.215-ap,0);
  r=menor(r,vec2(cil(b,.095,.105,.025),2.));
  r=menor(r,vec2(length(b-vec3(.095*uEspelho,.035,0))-.018,4.));
  vec3 t=p-vec3(-.62*uTampa*uTampa*uEspelho,y+.03+uTampaDim.y+uTampa*.62,-.1*uTampa);
  float a=-.55*uTampa*uEspelho, c=cos(a), s=sin(a); t.xy=mat2(c,s,-s,c)*t.xy;
  float q=mix(caixa(t,uTampaDim,uTampaTipo.z),cil(t,uTampaDim.x,uTampaDim.y,uTampaTipo.z),1.-step(.5,uTampaTipo.y));
  if(uTampaTipo.x>.5) q=max(length(t-vec3(0,.02,0))-uTampaDim.x,-(t.y+uTampaDim.y));
  if(uTampaTipo.y>1.5) q=oct(t,uTampaDim,1.);
  return menor(r,vec2(q,3.));
}
vec3 nForma(vec3 p){ vec2 e=vec2(.0022,-.0022); return normalize(e.xyy*forma(p+e.xyy,0.)+e.yyx*forma(p+e.yyx,0.)+e.yxy*forma(p+e.yxy,0.)+e.xxx*forma(p+e.xxx,0.)); }
vec3 nDentro(vec3 p){ vec2 e=vec2(.004,-.004); return normalize(e.xyy*dentro(p+e.xyy)+e.yyx*dentro(p+e.yyx)+e.yxy*dentro(p+e.yxy)+e.xxx*dentro(p+e.xxx)); }
vec3 nPecas(vec3 p){ vec2 e=vec2(.002,-.002); return normalize(e.xyy*pecas(p+e.xyy).x+e.yyx*pecas(p+e.yyx).x+e.yxy*pecas(p+e.yxy).x+e.xxx*pecas(p+e.xxx).x); }

mat3 gira(vec2 g){ float a=cos(g.x),b=sin(g.x),c=cos(g.y),d=sin(g.y);
  return mat3(a,0,-b, 0,1,0, b,0,a)*mat3(1,0,0, 0,c,d, 0,-d,c); }

float painel(vec3 d, vec3 c, vec3 u, vec3 v, vec2 t, float f){
  float k=dot(d,c); if(k<=0.) return 0.; vec3 q=d/k; vec2 o=abs(vec2(dot(q,u),dot(q,v)))-t;
  return smoothstep(f,-f,max(o.x,o.y));
}
// Estúdio: rebatedor largo à esquerda, faixa fina à direita, teto e o fundo da página ao redor.
vec3 estudio(vec3 d, float f){
  vec3 c=uFundo*mix(.32,1.12,smoothstep(-.7,.8,d.y));
  c=mix(c,uFundo*.22,smoothstep(.1,.9,-d.z)*.35);
  c+=vec3(1.,.97,.92)*1.75*painel(d,normalize(vec3(-.95,.25,.62)),vec3(.55,0,.835),vec3(0,1,0),vec2(.3,.95),.05+f);
  c+=vec3(.93,.97,1.)*1.5*painel(d,normalize(vec3(.95,.1,.4)),vec3(-.39,0,.92),vec3(0,1,0),vec2(.09,1.1),.03+f);
  c+=vec3(1.)*.95*painel(d,vec3(0,1,0),vec3(1,0,0),vec3(0,0,1),vec2(.8,.45),.12+f);
  return c;
}
vec3 cena(vec2 q){ return texture(uCena,clamp(q,.002,.998)).rgb; }

void main(){
  vec2 s=(uv*2.-1.)*uJanela; s.y+=uJanela.y-uCaixa.y-.34;
  mat3 R=gira(uGiro);
  vec3 ro=vec3(0,.35,7.5), rd=normalize(vec3(s,0.)-ro);
  vec3 o=ro*R, d=rd*R; o-=vec3(0,0,0);
  // corpo
  float t=6., tg=-1., mg=1e3, x;
  for(int i=0;i<56;i++){ x=forma(o+d*t,0.); mg=min(mg,x); if(x<.0012){ tg=t; break; } t+=x*.92; if(t>9.3) break; }
  if(tg<0.&&t<9.3&&x<.012) tg=t;  // raio rasante que gastou os passos na quina
  // peças
  float tp=-1., id=0., mp=1e3; t=6.; vec2 r;
  if(s.y>uCaixa.y-.22) for(int i=0;i<44;i++){ r=pecas(o+d*t); mp=min(mp,r.x); if(r.x<.0012){ tp=t; id=r.y; break; } t+=r.x*.9; if(t>9.3) break; }
  vec4 res=vec4(0);
  vec2 q0=uQuadro.xy+uv*uQuadro.zw;
  float uni=uQuadro.w/(2.*uJanela.y), unx=uQuadro.z/(2.*uJanela.x);

  if(tp>0. && (tg<0. || tp<tg)){
    vec3 p=o+d*tp, n=nPecas(p), v=-d, rf=reflect(d,n);
    vec3 nm=R*n, rm=R*rf; float fr=pow(1.-max(dot(n,v),0.),5.);
    vec3 base=uTampaCor; float metal=uTampaMat.x, asp=uTampaMat.y;
    if(id<2.5){ base=vec3(.80,.77,.72); metal=1.; asp=.12; } if(id>3.5){ base=vec3(.05); metal=0.; asp=.6; }
    float dif=max(dot(nm,normalize(vec3(-.55,.65,.6))),0.)*.95+.28+.2*max(nm.y,0.);
    vec3 refl=min(estudio(rm,asp*.9),vec3(1.2));
    vec3 c=mix(base*dif*mix(vec3(1),uFundo+.45,.35),refl*base*1.05,metal);
    c+=refl*(fr*.6+.045)*(1.-asp*.75)*(1.-metal);
    if(id>2.5&&id<3.5&&asp>.5){ float gr=asp>.95?gran(p*34.)*.6+gran(p*90.)*.4:gran(vec3(p.x*38.,p.y*2.4,p.z*38.))*.7+gran(vec3(p.x*95.,p.y*6.,p.z*95.))*.3; c*=.78+.4*gr; }
    c*=mix(.62,1.,smoothstep(0.,.12,p.y-yTopo()+.02));
    res=vec4(c,1.);
  } else if(tg>0.){
    vec3 p=o+d*tg, n=nForma(p), v=-d; float cs=max(dot(n,v),0.), fr=.04+.96*pow(1.-cs,5.);
    vec3 refl=estudio(R*reflect(d,n),0.);
    vec3 d1=refract(d,n,1./1.46);
    // sai pelo outro lado
    float ts=.03; for(int i=0;i<34;i++){ x=-forma(p+d1*ts,0.); if(x<.0015&&ts>.05) break; ts+=max(x,.004); if(ts>3.4) break; }
    // cavidade
    float ti=0., te=0.; bool tem=false; t=.0;
    for(int i=0;i<30;i++){ x=dentro(p+d1*t); if(x<.0015){ ti=t; tem=true; break; } t+=x*.95; if(t>ts) break; }
    float comp=0., brilho=0.; vec3 lustre=vec3(0);
    if(tem){
      t=ti+.02; for(int i=0;i<28;i++){ x=-dentro(p+d1*t); if(x<.002) break; t+=max(x,.004); } te=min(t,ts);
      float nivel=mix(-uCaixa.y+.17,uCaixa.y-.2,uCheio);
      vec3 pl=vec3(-uOnda.x,1.,-uOnda.y);
      float h0=dot(p+d1*ti,pl)-nivel, h1=dot(p+d1*te,pl)-nivel;
      if(h0<0.&&h1<0.) comp=te-ti; else if(h0*h1<0.){ float k=h0/(h0-h1); comp=(te-ti)*(h0<0.?k:1.-k); brilho=1.; }
      brilho*=.22+.6*exp(-abs(min(abs(h0),abs(h1)))*26.);
      brilho+=.9*exp(-abs(h0)*70.);
      vec3 ni=nDentro(p+d1*ti); float fi=pow(1.-abs(dot(ni,d1)),3.);
      lustre=estudio(R*reflect(d1,ni),.12)*(.05+.42*fi);
    }
    vec3 ps=p+d1*ts, n2=nForma(ps);
    vec3 d2=refract(d1,-n2,1.46); bool tir=dot(d2,d2)<.01; if(tir) d2=reflect(d1,-n2);
    vec3 w2=R*d2, wp=R*ps;
    vec2 qs=vec2(q0.x+((wp.x+w2.x*1.5)-(R*p).x)*unx, q0.y+((wp.y+w2.y*1.5)-(R*p).y)*uni);
    vec3 atras=cena(qs), est=estudio(w2,.34)*.8;
    float desvio=smoothstep(.45,.95,length(w2.xy)); if(tir) desvio=.85;
    vec3 c=mix(atras,est,desvio);
    vec3 abs1=exp(-(1.-uLiq)*comp*2.7);
    c*=abs1*exp(-vec3(.16,.1,.12)*(ts-comp)*.9);
    float escuro=1.-smoothstep(.12,.6,dot(uFundo,vec3(.3,.6,.1)));
    c+=uLiq*mix(uLiq,vec3(1),.15)*(1.-exp(-comp*1.5))*(.14+.5*escuro)*(.55+.45*smoothstep(-.8,.7,R[0][0]*p.x+.6*p.y));  // luz espalhada no líquido
    c+=brilho*mix(uLiq,vec3(1),.35)*.4+lustre;
    float ys=ps.y+uCaixa.y; c+=uLiq*exp(-ys*9.)*.38*(.4+.6*max(w2.y+.4,0.));  // luz presa na base
    // texto gravado na face da frente
    vec2 l=uTipo.y>.5?vec2(atan(p.x,p.z)*uCaixa.x,p.y):p.xy; vec2 lt=l/vec2(uCaixa.x*.86,uCaixa.x*.43)*.5+vec2(.5,.52);
    if(p.z>0.&&n.z>.3&&lt.x>0.&&lt.x<1.&&lt.y>0.&&lt.y<1.){
      float m=texture(uTexto,lt).a, m2=texture(uTexto,lt+vec2(.006,-.012)).a;
      c=mix(c,uTexCor*(.82+.18*refl),m*.93); c*=1.-.35*clamp(m2-m,0.,1.);
    }
    c=mix(c,refl,clamp(fr*1.05+.035,0.,1.)*smoothstep(0.,.1,cs));
    c+=pow(max(dot(R*reflect(d,n),normalize(vec3(-.5,.55,.7))),0.),180.)*1.2;
    res=vec4(c,1.);
  }
  float cob=1.; float m=min(mg,s.y>uCaixa.y-.22?mp:1e3);
  if(res.a<.5){
    // sombra e luz colorida no chão
    vec2 k=vec2(s.x,(s.y+uCaixa.y+.03)*3.4); float a=length(k-vec2(.16*uEspelho,-.05))/(uCaixa.x*1.35);
    float som=exp(-a*a*1.7)*.42*uSombra; float luz=exp(-pow(length(k-vec2(.42*uEspelho,-.16))/(uCaixa.x*1.1),2.)*2.4)*.34*uSombra;
    float claro=dot(uFundo,vec3(.3,.6,.1)); vec3 cs=mix(uFundo*.15,uLiq*.75,luz/(luz+som+1e-3));
    float as=clamp(som*mix(1.2,.75,claro)+luz*.7,0.,.8)*smoothstep(0.,.09,uv.y)*smoothstep(0.,.1,uv.x)*smoothstep(1.,.9,uv.x);
    res=vec4(cs*as,as);
    float borda=smoothstep(uPx,0.,m); vec3 cb=mix(uFundo*.5,uLiq*.5,.3);
    res=mix(res,vec4(cb,1.),borda*.55);
  }
  cor=res*uOpaco;
}`
