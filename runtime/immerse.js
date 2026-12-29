// Scenes, live backdrops and the site-wide immersive settings. No dependencies, no tracking.
// The page underneath is ordinary HTML. This adds the movement, and only for visitors who have not asked for less of it.
(function () {
'use strict';
const D = document, R = D.documentElement, W = window, EDIT = R.classList.contains('ps-edit');
const $ = (s, r) => (r || D).querySelector(s), $$ = (s, r) => [...(r || D).querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const store = (s, k, v) => { try { const b = W[s]; if (v === undefined) return b.getItem(k); if (v === null) b.removeItem(k); else b.setItem(k, v); } catch (e) { return null; } };
let moving = R.classList.contains('imm'), thumb = false, scenes = [], lives = [], T = 0, last = 0, running = false;
// The pointer, from -1 to 1 across the screen, with a smoothed copy that trails it.
const P = { x: 0, y: 0, sx: 0, sy: 0, px: innerWidth / 2, py: innerHeight / 2, at: -9e9 };

/* ---------- WebGL: one context, shared by every backdrop and object on the page ---------- */
const HEAD = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;uniform vec2 R;uniform vec2 M;uniform float T,S,K,Z;uniform vec3 A,B,C,E;
float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
`;
// A background, B text, C accent, E second accent. K strength, Z scale, S scroll, M pointer.
const BACK = {
  mist: [0.4, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;u.y+=S*.25;vec2 q=vec2(fb(u*1.6+T*.05),fb(u*1.6+vec2(5.2,1.3)-T*.04));q+=M*.12;float f=fb(u*1.9+q*1.9+vec2(T*.06,0));f=smoothstep(.22,.9,f);vec3 c=mix(A,mix(A,B,.62),f*K);c+=C*pow(max(0.,q.x-.45),2.)*1.4*K;c+=(h1(gl_FragCoord.xy+T)-.5)*.02;gl_FragColor=vec4(c,1.);}`],
  liquid: [0.4, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z*1.5;u+=M*.12;u.y+=S*.5;for(int i=1;i<5;i++){float n=float(i);u.x+=.55/n*sin(n*1.7*u.y+T*.35+n*1.3);u.y+=.5/n*cos(n*1.5*u.x+T*.28+n*2.1);}float a=.5+.5*sin(u.x*1.6+u.y),b=.5+.5*sin(u.y*1.8-u.x*.7+2.);vec3 c=mix(A,C,smoothstep(.25,.95,a)*K);c=mix(c,E,smoothstep(.45,1.,b)*K);c+=.09*K*pow(max(0.,sin((a+b)*6.)),6.);gl_FragColor=vec4(c,1.);}`],
  contour: [1, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;vec2 m=M*vec2(R.x/R.y,1.)*.5/Z;float d=length(u-m);float f=fb(u*1.15+vec2(T*.02,S*.35-T*.012))*2.2+.55*exp(-d*d*9.);float v=f*4.5;
#ifdef GL_OES_standard_derivatives
float w=fwidth(v);
#else
float w=.03;
#endif
float l=1.-smoothstep(0.,w*1.5,abs(fract(v)-.5)-w*.15);float big=1.-smoothstep(0.,w*2.2,abs(fract(v/5.)-.5)*5.-w*.4);vec3 c=mix(A,B,l*.34*K);c=mix(c,C,big*.9*K);gl_FragColor=vec4(c,1.);}`],
  stars: [1, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;vec3 c=A;float neb=fb(u*1.4/Z+vec2(T*.01,S*.2));c=mix(c,mix(A,C,.5),smoothstep(.45,.95,neb)*.5*K);for(int i=0;i<4;i++){float n=float(i)+1.;vec2 p=u*(5.+n*4.)/Z+M*(.5/n)*-1.+vec2(n*7.3+T*.02/n,S*(4./n)*2.);vec2 g=floor(p),f=fract(p)-.5;float r=h1(g+n);vec2 o=(vec2(h1(g+2.*n),h1(g+5.*n))-.5)*.7;float s=smoothstep(.10/n+.015,0.,length(f-o))*step(.62,r);s*=.55+.45*sin(T*(1.+r*2.)+r*40.);c=mix(c,mix(B,C,step(.94,r)),s*K);}gl_FragColor=vec4(c,1.);}`],
  dither: [1, `float by(vec2 p){p=mod(floor(p),4.);float a=mod(p.x,2.)*2.+mod(p.y,2.)*3.-4.*mod(p.x,2.)*mod(p.y,2.);vec2 q=floor(p/2.);float b=q.x*2.+q.y*3.-4.*q.x*q.y;return (a*4.+b+.5)/16.;}void main(){float px=max(2.,floor(R.y/230.*Z));vec2 g=floor(gl_FragCoord.xy/px);vec2 u=(g*px-.5*R)/R.y/Z;vec2 m=M*vec2(R.x/R.y,1.)*.5/Z;float d=length(u-m);u.y+=S*.5;float w=fb(u*1.5+vec2(T*.07,sin(T*.1)))*1.25;w+=.32*sin(u.x*3.+fb(u*2.)*5.+T*.3);w+=.4*exp(-d*d*12.);w=mix(0.,w,.45+.6*K)-.12;float v=step(by(g),w),v2=step(by(g+2.),w-.55);gl_FragColor=vec4(mix(mix(A,C,v),B,v2),1.);}`],
  hills: [0.8, `void main(){vec2 u=gl_FragCoord.xy/R;float asp=R.x/R.y;vec3 sky=mix(mix(E,A,.12),mix(E,B,.45),pow(1.-u.y,1.6));float cl=smoothstep(.5,.85,fb(vec2(u.x*asp*2.+T*.015,u.y*5.)/Z));sky=mix(sky,B,cl*.35*u.y*K);vec2 su=vec2(.72+M.x*.02,.74-S*.25);float sd=length((u-su)*vec2(asp,1.));sky+=mix(B,C,.4)*.35*exp(-sd*5.)*K;vec3 c=sky;for(int i=0;i<4;i++){float n=float(i);float x=u.x*asp/Z*(1.7-n*.22)+n*3.7+M.x*(.02+.03*n)+T*.004*(n+1.);float h=.47-n*.115+S*(.05+.07*n)+(ns(vec2(x,n))*.16+ns(vec2(x*2.3,n+4.))*.045)*(1.+n*.12);float e=smoothstep(0.,.003,h-u.y);float dep=(h-u.y);float fur=.5+.5*sin((dep*(150.-n*24.)+ns(vec2(x*1.3,n))*18.)/Z);float lit=ns(vec2(x*1.1+.7,n+9.));vec3 g=mix(mix(C,A,.28+.13*n),mix(C,B,.3),smoothstep(.25,.85,lit)*(1.-smoothstep(0.,.26,dep)));g*=.86+.22*fur*K;g=mix(g,A,smoothstep(.0,.55,dep)*.55);g=mix(g,sky,(3.-n)*.1);c=mix(c,g,e);}c+=(h1(gl_FragCoord.xy)-.5)*.025;gl_FragColor=vec4(c,1.);}`],
  floor: [1, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;u.x+=M.x*-.04;float hz=.06+M.y*.02;vec3 c=mix(A,mix(A,E,.6),exp(-abs(u.y-hz)*5.)*K);vec2 s=u-vec2(0.,hz+.17);float r=.24*min(1.4,Z);float sun=smoothstep(r,r-.004,length(s));float cut=step(.0,sin((s.y+T*.01)*120./Z)+s.y*9.+.5);c=mix(c,mix(E,C,smoothstep(-.2,.25,s.y)),sun*cut*step(hz,u.y));if(u.y<hz){float z=.22/(hz-u.y);vec2 p=vec2(u.x*z*4.,z*2.2+T*.6+S*22.)/Z;vec2 g=abs(fract(p)-.5);float wd=.02+z*.012;float l=max(smoothstep(.5-wd*1.5,.5,g.x),smoothstep(.5-wd*1.5,.5,g.y));c=mix(c,C,l*exp(-z*.11)*K);}gl_FragColor=vec4(c,1.);}`],
  static: [0.6, `void main(){vec2 u=gl_FragCoord.xy/R;float t=floor(T*18.);float px=2.*Z;vec2 g=floor(gl_FragCoord.xy/vec2(px*2.,px));float n=h1(g+t*1.7);float band=smoothstep(.35,.75,fb(vec2(floor(u.y*70./Z)*.13,T*.7)));float tear=step(.86,h1(vec2(floor(u.y*46.),t)));float v=n*(.25+.75*band)+tear*.35*h1(vec2(floor(u.x*24.)+t,floor(u.y*46.)));vec3 c=mix(A,B,clamp(v*K*1.15,0.,1.));float sc=.88+.12*sin(gl_FragCoord.y*1.6);gl_FragColor=vec4(c*sc,1.);}`],
  // The visitor's own hour. Scrolling moves the day along.
  daylight: [0.7, `uniform float H;void main(){vec2 u=gl_FragCoord.xy/R;float asp=R.x/R.y;float t=mod(H+S*5.,24.);float el=sin((t-6.)/12.*3.14159);float day=smoothstep(-.12,.35,el),dusk=exp(-el*el*14.);vec3 dT=vec3(.16,.42,.78),dB=vec3(.68,.85,.95),nT=vec3(.015,.025,.075),nB=vec3(.06,.09,.2);vec3 top=mix(nT,dT,day),bot=mix(nB,dB,day);top=mix(top,mix(vec3(.28,.2,.45),E,.25),dusk*.65);bot=mix(bot,mix(vec3(1.,.52,.28),C,.35),dusk*.9);vec3 c=mix(bot,top,pow(u.y,.75));vec2 q=vec2(u.x*asp,u.y);float ang=(t-6.)/12.*3.14159;vec2 sp=vec2(asp*.5-cos(ang)*asp*.42,.12+sin(ang)*.68);float d=length(q-sp);c+=mix(vec3(1.,.55,.25),vec3(1.,.95,.8),day)*(smoothstep(.052,.046,d)+.35*exp(-d*5.))*smoothstep(-.3,.0,el);vec2 mp2=vec2(asp*.5+cos(ang)*asp*.42,.12-sin(ang)*.68);float m=smoothstep(.042,.038,length(q-mp2))*smoothstep(.030,.036,length(q-mp2-vec2(.016,.01)));c+=vec3(.9,.92,1.)*(m+.12*exp(-length(q-mp2)*7.))*(1.-day);for(int i=0;i<3;i++){float n=float(i)+1.;vec2 g=q*(16.+n*13.)+n*7.;vec2 k=floor(g);float r=h1(k);c+=smoothstep(.09,.0,length(fract(g)-.5-(vec2(h1(k+3.),h1(k+8.))-.5)*.7))*step(.8,r)*(1.-day)*(.5+.5*sin(T*1.5+r*50.))*u.y;}float cl=fb(vec2(q.x*1.6+T*.018+M.x*.03,q.y*3.4)/Z+3.);float cv=smoothstep(.5,.86,cl)*K;vec3 cc=mix(mix(vec3(.1,.12,.2),vec3(1.),day),mix(vec3(1.,.6,.45),C,.2),dusk*.7);c=mix(c,cc,cv*.75);c+=(h1(gl_FragCoord.xy)-.5)*.02;gl_FragColor=vec4(c,1.);}`],
  // Not everything is space. These are rooms, weather and materials.
  gradient: [0.35, `void main(){vec2 u=gl_FragCoord.xy/R,s=vec2(R.x/R.y,1.);float t=T*.13;vec2 a=vec2(.28+.26*sin(t),.72+.2*cos(t*1.3))+M*.07,b=vec2(.76+.2*cos(t*.9),.26+.24*sin(t*1.1))-M*.05,d=vec2(.5+.4*sin(t*.7+2.),.1+S*.3);vec3 c=mix(A,mix(A,B,.1),u.y);c=mix(c,C,K*exp(-pow(length((u-a)*s)*1.7/Z,2.)));c=mix(c,E,K*exp(-pow(length((u-b)*s)*1.6/Z,2.)));c=mix(c,mix(C,E,.5),K*.6*exp(-pow(length((u-d)*s)*2./Z,2.)));c+=(h1(gl_FragCoord.xy)-.5)*.03;gl_FragColor=vec4(c,1.);}`],
  clouds: [0.7, `float cl(vec2 p){return smoothstep(.42,.86,fb(p));}void main(){vec2 u=gl_FragCoord.xy/R;vec2 p=vec2(u.x*R.x/R.y,u.y*1.5)/Z*1.7+vec2(T*.03,-S*.7)+M*.05;vec3 sky=mix(mix(E,vec3(1.),.62),mix(E,vec3(.16,.42,.8),.35),smoothstep(0.,1.,u.y));float a=cl(p),b=cl(p+vec2(-.09,.13));float lit=clamp(.62+(a-b)*.9,0.,1.);vec3 c=mix(sky,mix(mix(E,vec3(.62,.68,.78),.6),vec3(1.),lit),a*min(1.,K*1.35));float a2=smoothstep(.5,.9,fb(p*2.3+9.+T*.02));c=mix(c,vec3(1.),a2*.35*K);c+=(h1(gl_FragCoord.xy)-.5)*.018;gl_FragColor=vec4(c,1.);}`],
  sea: [0.8, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;float hz=.16+S*.12+M.y*.015;vec3 sky=mix(mix(C,vec3(1.),.45),mix(E,vec3(1.),.3),clamp((u.y-hz)*2.2,0.,1.));vec3 c=sky;float sx=u.x-.22-M.x*.03;c+=vec3(1.,.9,.7)*.35*exp(-length(vec2(sx,u.y-hz-.1))*5.);if(u.y<hz){float z=.16/(hz-u.y+.004);vec2 p=vec2(u.x*z*2.2,z*1.5)/Z;float w=fb(p*1.6+vec2(T*.12,T*.25))+.5*ns(p*5.+vec2(-T*.4,T*.55));float g=smoothstep(.75,1.15,w);vec3 deep=mix(E,A,.55);c=mix(deep,sky,.25+.5*exp(-(hz-u.y)*4.));c=mix(c,mix(E,vec3(1.),.35),g*.5*K);float path=exp(-pow(sx/(.05+.35*(hz-u.y)),2.));c+=vec3(1.,.9,.72)*path*smoothstep(.72,1.05,w)*.75*K;c=mix(c,sky,exp(-(hz-u.y)*26.)*.7);}c+=(h1(gl_FragCoord.xy)-.5)*.02;gl_FragColor=vec4(c,1.);}`],
  leaves: [0.6, `float lf(vec2 p,float n){vec2 g=floor(p),f=fract(p);float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y));float r=h1(g+o+n*7.),q=h1(g+o+n*13.+4.);if(r<.3)continue;vec2 d=o+vec2(r,q)*.8+.1-f;float a=q*6.283+sin(T*(.5+r*.5)+q*9.)*.22;d=mat2(cos(a),-sin(a),sin(a),cos(a))*d;float w=.2*(1.-pow(abs(d.x)/.62,2.));s=max(s,smoothstep(w+.09,w-.06,abs(d.y))*step(abs(d.x),.62));}return s;}void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;u+=M*.03+vec2(sin(T*.35)*.02,S*.3);u=mat2(.94,.34,-.34,.94)*u;float edge=smoothstep(-.75,.75,u.x*.8+u.y*.6+.25*sin(u.y*2.));float s=max(lf(u*3.1,1.),lf(u*2.2+5.,2.)*.85);s*=mix(.35,1.,edge);vec3 w=mix(A,mix(A,vec3(1.,.93,.8),.5),.5);vec3 sh=mix(A*.62,E*.55,.28);vec3 c=mix(w,sh,s*K);c*=.96+.05*ns(gl_FragCoord.xy*.35);c+=(h1(gl_FragCoord.xy)-.5)*.02;gl_FragColor=vec4(c,1.);}`],
  paper: [1, `float fo(vec2 p){float s=0.;for(int i=0;i<6;i++){float n=float(i);float a=h1(vec2(n,3.))*3.14;float d=dot(p,vec2(cos(a),sin(a)))+h1(vec2(n,9.))*1.4-.7;s+=(h1(vec2(n,5.))>.5?1.:-1.)*(abs(d)*.5-exp(-abs(d)*46.)*.035);}return s;}void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;u.y-=S*.4;vec2 e=vec2(.004,0.);float h=fo(u);vec2 g=vec2(fo(u+e)-h,fo(u+e.yx)-h)/.004;vec3 n=normalize(vec3(-g*.6,1.));vec3 l=normalize(vec3(-.5+M.x*.5,.6+M.y*.4,1.));float d=dot(n,l);vec3 c=A*(1.+(d-.76)*1.15*K);float fi=ns(u*vec2(260.,90.))*.5+ns(u*vec2(80.,300.))*.5;c*=1.+(fi-.5)*.09*K;c=mix(c,mix(A,B,.5),step(.985,h1(floor(u*420.)))*.12*K);gl_FragColor=vec4(c,1.);}`],
  velvet: [0.6, `void main(){vec2 u=gl_FragCoord.xy/R;float x=u.x*R.x/R.y/Z;float sw=sin(T*.35+u.y*2.)*.02*(1.-u.y)+M.x*.03*(1.-u.y);x+=sw;float f=sin(x*15.+sin(x*4.3)*1.7+sin(u.y*3.+x*2.)*.25);float g=sin(x*31.+1.+sin(x*7.)*1.2);float v=.5+.36*f+.14*g;v=pow(v,1.5);vec3 c=mix(C*.13,C*1.05,v);c=mix(c,mix(C,vec3(1.),.4),pow(v,7.)*.42*K);c=mix(A,c,min(1.,K*1.4));c*=.62+.5*smoothstep(-.1,.75,1.-abs(u.x-.5-M.x*.12)*1.3)*(.55+.45*u.y);c*=.96+.06*ns(gl_FragCoord.xy*.8);gl_FragColor=vec4(c,1.);}`],
  rays: [1, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y;u-=vec2(0.,-.18)+M*.04;float a=atan(u.y,u.x)+T*.06+S*.5;float n=floor(22./Z)*1.;float s=sin(a*n);float w=n*1.6/(R.y*max(length(u),.02));float k=smoothstep(-w,w,s);float r=length(u);vec3 c=mix(A,mix(A,C,.85),k*K);c=mix(c,E,(1.-smoothstep(.0,.9,r))*.35*K);c*=1.+.05*(ns(gl_FragCoord.xy*.5)-.5);gl_FragColor=vec4(c,1.);}`],
  spots: [1, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;u.y-=S*.4;u=mat2(.966,.259,-.259,.966)*u;float g=.085;vec2 i=floor(u/g),f=(u/g-i-.5)*g;vec2 m=M*vec2(R.x/R.y,1.)*.5/Z;m=mat2(.966,.259,-.259,.966)*(m-vec2(0.,S*.4));float wv=.5+.5*sin(length(i*g-m)*9.-T*1.3);float r=g*(.12+.3*wv);float px=1.2/R.y/Z;float d=smoothstep(r+px,r-px,length(f));vec3 k=mod(i.x+i.y,3.)<1.?E:C;gl_FragColor=vec4(mix(A,k,d*K),1.);}`],
  bokeh: [0.5, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;vec3 c=mix(A,mix(A,E,.18),.5+.5*u.y);for(int i=0;i<34;i++){float n=float(i)+1.,r1=h1(vec2(n*1.7,1.3)),r2=h1(vec2(n*2.3,7.1)),r3=h1(vec2(n*3.1,13.7));float dp=.35+r3;vec2 p=vec2((r1-.5)*2.6+sin(T*.09*(1.+r2)+n)*.09,fract(r2+T*.008*(.5+r3)+S*.12*dp)*1.7-.85)+M*.07*dp;float rr=.03+.11*r3*r3;float d=length(u-p);float k=smoothstep(rr,rr-.008-.02*r3,d)*(.32+.3*smoothstep(rr*.7,rr,d));vec3 q=r1<.4?C:r1<.72?E:mix(B,C,.35);c+=q*k*K*(.65+.35*sin(T*.5*(1.+r1)+n*2.))*1.15;}c+=(h1(gl_FragCoord.xy)-.5)*.03;gl_FragColor=vec4(c,1.);}`],
  ripple: [0.7, `void main(){vec2 u=(gl_FragCoord.xy-.5*R)/R.y/Z;vec2 m=M*vec2(R.x/R.y,1.)*.5/Z;float v=0.;v+=sin(length(u-m)*38.-T*4.)*exp(-length(u-m)*3.2)*1.5;for(int i=0;i<4;i++){float n=float(i);float tt=T*.35+n*.25;float k=floor(tt),f=fract(tt);vec2 o=(vec2(h1(vec2(k,n)),h1(vec2(n,k+3.)))-.5)*vec2(R.x/R.y,1.)/Z;float d=length(u-o);v+=sin((d-f*1.2)*46.)*exp(-abs(d-f*1.2)*13.)*(1.-f);}v+=(fb(u*3.+T*.1)-.5)*.7;vec3 c=mix(A,mix(A,E,.7),.35+.35*v*K);c+=mix(B,C,.4)*pow(max(0.,v),2.5)*.35*K;gl_FragColor=vec4(c,1.);}`]
};
// Objects are drawn by marching rays through a distance field, on a transparent square that sits over the giant words.
const SHAPE = {
  tile: 'vec3 q=abs(p)-vec3(.78,.78,.24)+.2;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.2;', ball: 'return length(p)-.88;', ring: 'return length(vec2(length(p.xy)-.62,p.z))-.27;',
  gem: 'vec3 q=abs(p);float d=dot(q,normalize(vec3(1.,.9,1.)))-.72;d=max(d,dot(q,normalize(vec3(.35,1.5,.35)))-.8);d=max(d,dot(q,normalize(vec3(1.5,.15,.4)))-.78);d=max(d,dot(q,normalize(vec3(.4,.15,1.5)))-.78);return d-.02;',
  blob: 'return (length(p)-.68-.13*sin(3.1*p.x+T*.9)*sin(2.7*p.y+T*.7)*sin(3.3*p.z+T)-.05*sin(6.*p.y+T*1.3))*.75;', coin: 'vec2 d=abs(vec2(length(p.xy),p.z))-vec2(.84,.1)+.05;float e=length(max(d,0.))+min(max(d.x,d.y),0.)-.05;float r=abs(length(p.xy)-.74)-.02;return min(e,max(r,abs(p.z)-.12));',
  knot: 'float a=atan(p.y,p.x);vec2 q=vec2(length(p.xy)-.6,p.z);float c=cos(a*1.5),s=sin(a*1.5);q=mat2(c,-s,s,c)*q;q.x=abs(q.x)-.21;return (length(q)-.135)*.62;',
  chain: 'float d=9.;for(int i=0;i<3;i++){float n=float(i)-1.;vec3 q=p-vec3(0.,n*.68,0.);if(i==1)q=q.zyx;q.y=max(abs(q.y)-.2,0.);d=min(d,length(vec2(length(q.xy)-.26,q.z))-.095);}return d;'
};
const MAT = {
  glass: 'vec3 rf=refract(rd,n,.76);vec2 o=(rf.xy-rd.xy)*1.15+n.xy*-.16;vec3 g;g.r=bg(uv+o*.93).r;g.g=bg(uv+o).g;g.b=bg(uv+o*1.08).b;vec3 e=env(reflect(rd,n));float f=.05+.95*pow(1.-nv,3.6);c=g*mix(vec3(1.),mix(vec3(1.),C,.35),.5)+B*.02;c=mix(c,c*.72+e*.55,f);c+=e*e*.16;c+=pow(max(0.,dot(reflect(rd,n),normalize(vec3(-.5,.75,.6)))),90.)*.38;',
  chrome: 'vec3 r=reflect(rd,n);vec3 e=env(r);float b=smoothstep(-.12,.12,sin(r.y*5.+r.x*2.+sin(r.x*3.)));c=mix(vec3(.04),vec3(.93),b*.65+.12)*.62+e*.62;c=mix(c,c*mix(vec3(1.),C*1.5,.75),.35);c+=pow(1.-nv,4.)*mix(B,E,.6)*.5;',
  film: 'vec3 r=reflect(rd,n);float tf=nv*2.4+.35*sin(p.x*3.+T*.4)+.3*sin(p.y*4.-T*.3);vec3 ir=.5+.5*cos(6.283*(tf+vec3(0.,.33,.67)));vec3 g=bg(uv+n.xy*-.09);float f=.18+.82*pow(1.-nv,1.7);c=mix(g,mix(ir,mix(C,E,.5+.5*sin(tf*4.)),.35)*1.05,f*.92);c+=env(r)*.3;c+=pow(max(0.,dot(r,normalize(vec3(-.5,.75,.6)))),60.)*.5;',
  clay: 'vec3 l=normalize(vec3(-.55,.8,.7));float d=clamp(dot(n,l)*.5+.5,0.,1.);float sh=1.;float tt=.06;for(int i=0;i<12;i++){float hh=mp(p+N*l*tt);sh=min(sh,9.*hh/tt);tt+=clamp(hh,.03,.16);}sh=clamp(sh,0.,1.);c=mix(mix(C,A,.55)*.62,C,d*d*(.45+.55*sh));c+=E*pow(1.-nv,3.)*.55;c+=.12*pow(max(0.,dot(reflect(rd,n),l)),14.);',
  dots: 'vec3 l=normalize(vec3(-.55,.8,.7));float d=clamp(dot(n,l)*.55+.45,0.,1.);d=pow(d,1.2);float px=max(5.,W/84.);mat2 m=mat2(.83,-.56,.56,.83);vec2 g=m*gl_FragCoord.xy/px;float r=length(fract(g)-.5);float v=smoothstep(.06,-.06,r-(1.-d)*.78);c=mix(mix(A,E,.12),C,v);c=mix(c,B,smoothstep(.32,.0,nv)*.9);'
};
const OBJ = (f, m) => `uniform mat3 N;uniform vec4 Q;uniform sampler2D U,L;uniform float W,HL;
float mp(vec3 p){${SHAPE[f] || SHAPE.tile}}
vec3 nm(vec3 p){vec2 e=vec2(.0016,0.);return normalize(vec3(mp(p+e.xyy)-mp(p-e.xyy),mp(p+e.yxy)-mp(p-e.yxy),mp(p+e.yyx)-mp(p-e.yyx)));}
vec3 bg(vec2 u){return texture2D(U,clamp(Q.xy+(u*.5+.5)*Q.zw,0.,1.)).rgb;}
vec3 env(vec3 d){float y=d.y*.5+.5;vec3 c=mix(vec3(.03),vec3(.3),y);c+=smoothstep(.5,.72,d.y)*smoothstep(-.9,-.2,d.z+d.x*.3)*1.25;c+=smoothstep(.16,.02,abs(d.x+.66))*smoothstep(.85,.2,abs(d.y))*1.1;c+=C*smoothstep(.3,.0,abs(d.x-.78))*.85;c+=E*smoothstep(-.35,-.95,d.y)*.8;return c;}
void main(){vec2 uv=gl_FragCoord.xy/W*2.-1.;vec3 ro=vec3(0.,0.,3.8),rd=normalize(vec3(uv*1.32/3.8,-1.));vec3 ro2=N*ro,r2=N*rd;float t=2.2,mn=9.,h=1.;bool hit=false;for(int i=0;i<72;i++){h=mp(ro2+r2*t);if(h<.0012){hit=true;break;}mn=min(mn,h/t);t+=h;if(t>5.8)break;}
float a=hit?1.:1.-smoothstep(0.,2.4/W,mn);if(a<.003){gl_FragColor=vec4(0.);return;}
if(!hit){t=2.2;float bt=t,bh=9.;for(int i=0;i<48;i++){h=mp(ro2+r2*t);if(h<bh){bh=h;bt=t;}t+=max(h,.02);if(t>5.6)break;}t=bt;}
vec3 p=ro2+r2*t,no=nm(p);vec3 n=normalize(no*N);if(dot(n,rd)>0.)n=normalize(n-rd*dot(n,rd)*1.02);float nv=clamp(-dot(n,rd),0.,1.);vec3 c;${MAT[m] || MAT.glass}
if(HL>.5&&abs(no.z)>.86){vec2 q=p.xy/1.16*vec2(sign(p.z),1.)+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 g=texture2D(L,q);c=mix(c,g.rgb/max(g.a,.001)*(.78+.3*nv)+env(reflect(rd,n))*.12,g.a);}}
gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`;
const GL = (() => {
  let cv, gl, dead = false, lost = false, buf; const progs = {}, tex = {};
  const ready = () => { gl.getExtension('OES_standard_derivatives'); buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); };
  const start = () => {
    if (gl || dead || lost) return !!gl;
    cv = D.createElement('canvas'); cv.width = cv.height = 16; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' }); } catch (e) { gl = null; }
    if (!gl) { dead = true; return false; }
    ready();
    // A phone can take the graphics away for a moment. The last picture stays up until they come back.
    if (!cv.wired) { cv.wired = true; const mine = cv, ctx = gl; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (cv === mine) { gl = null; lost = true; } }); cv.addEventListener('webglcontextrestored', () => { if (dead) return; for (const k in progs) delete progs[k]; for (const k in tex) delete tex[k]; lost = false; gl = ctx; ready(); }); }
    return true;
  };
  const make = (k, src) => {
    if (k in progs) return progs[k]; const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}'], [gl.FRAGMENT_SHADER, HEAD + src]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn('Scene shader', k, gl.getShaderInfoLog(o)); return (progs[k] = null); } gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'v'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return (progs[k] = null);
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return (progs[k] = { p, u });
  };
  const soon = [], later = W.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 1500 }) : (f) => setTimeout(f, 200);
  return {
    ok: start,
    // Prepares a scene's program while nothing is happening, so reaching the scene does not stall the page.
    warm(k, src) { soon.push([k, src]); if (soon.length === 1) later(function go() { const [a, b] = soon[0]; if (start()) make(a, b); soon.shift(); if (soon.length) later(go); }); },
    // Draws one shader at w by h and copies it onto a canvas. False when WebGL is missing.
    draw(k, src, w, h, val, to, pics) {
      if (!start()) return lost ? null : false; const g = make(k, src); if (!g) return false;
      if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      gl.useProgram(g.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      for (const n in val) { const l = g.u[n]; if (!l) continue; const v = val[n]; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.a) gl['uniform' + v.n + 'fv'](l, v.a); else if (v.length === 9) gl.uniformMatrix3fv(l, false, v); else gl['uniform' + v.length + 'fv'](l, v); }
      let i = 0; for (const n in pics || {}) {
        const q = pics[n]; if (!q || !g.u[n]) continue; let t = tex[q.id]; gl.activeTexture(gl.TEXTURE0 + i);
        if (!t) { t = tex[q.id] = { t: gl.createTexture(), v: -1 }; gl.bindTexture(gl.TEXTURE_2D, t.t); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); } else gl.bindTexture(gl.TEXTURE_2D, t.t);
        if (t.v !== q.v) { t.v = q.v; try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, q.src); } catch (e) { return false; } }
        gl.uniform1i(g.u[n], i++);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (to.width !== w || to.height !== h) { to.width = w; to.height = h; } const c = to.getContext('2d'); c.clearRect(0, 0, w, h); c.drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); return true;
    },
    free() { if (gl) { const x = gl.getExtension('WEBGL_lose_context'); gl = null; dead = true; if (x) x.loseContext(); } }
  };
})();
const rgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec((h || '').trim()); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255) : [0.5, 0.5, 0.5]; };
const inks = (el) => { const s = getComputedStyle(el), g = (k) => rgb(s.getPropertyValue(k)); return { A: g('--bg'), B: g('--fg'), C: g('--a1'), E: g('--a2') }; };
// Quality drops by itself on slower machines, so scrolling stays smooth.
// It settles: a level that proved too much is not tried again, so the picture never pumps between sharp and soft.
let quality = 1, slow = 0, fast = 0, top = 1, warm = 0;
const pace = (dt) => { if (dt > 0.6) { warm = 0; return; } if (++warm < 45) return; if (dt > 0.03) { fast = 0; slow += dt > 0.07 ? 5 : 1; if (slow > 24 && quality > 0.3) { if (pace.up) top = quality * 0.99 / 1.15; pace.up = false; quality *= 0.75; slow = 0; } } else { slow = Math.max(0, slow - 1); if (++fast > 600 && quality * 1.15 <= top + 0.001) { quality = Math.min(1, quality * 1.15); pace.up = true; fast = 0; } } };

function live(el) {
  const cv = $('canvas', el), k = el.dataset.live, b = BACK[k], host = el.closest('.s') || D.body, world = el.classList.contains('x-world'); if (!b) return null;
  const o = { el, cv, t: 3 + Math.random() * 20, ink: inks(host), drawn: false };
  o.step = (dt) => {
    const r = cv.getBoundingClientRect(); if (r.bottom < -40 || r.top > innerHeight + 40 || r.width < 2) return;
    if (!o.drawn || T - (o.ck || 0) > 1) { o.ink = inks(host); o.ck = T; }
    o.t += dt * (+el.dataset.v / 100); const q = b[0] * Math.min(1.5, devicePixelRatio || 1) * quality, m = Math.min(1, 1500 / (r.width * q)), w = Math.max(2, Math.round(r.width * q * m)), h = Math.max(2, Math.round(r.height * q * m));
    const s = world ? scrollY / Math.max(1, innerHeight) : -el.getBoundingClientRect().top / Math.max(1, innerHeight);
    o.drawn = GL.draw(k, b[1], w, h, { ...o.ink, R: [w, h], M: [P.sx, -P.sy], T: o.t, S: s * 0.4, H: new Date().getHours() + new Date().getMinutes() / 60, K: +el.dataset.k / 100, Z: +el.dataset.z / 100 }, cv);
  };
  return o;
}

/* ---------- scenes ---------- */
const S = {};
// Parts of a scene that its Features menu has switched off. Drawn scenes read them as F_name, 1 or 0.
const has = (el, k) => !el.classList.contains('xno-' + k), DRAWN = ['lights', 'moon', 'towns', 'glow', 'shine', 'sky', 'glint', 'table', 'shadows'];
const flags = (el) => DRAWN.map((k) => `#define F_${k} ${has(el, k) ? '1.' : '0.'}\n`).join(''), tag = (el) => DRAWN.filter((k) => !has(el, k)).join('.');
const prep = (el, key, src) => GL.warm(key + tag(el), flags(el) + EYE + src);
const full = (im) => !!im && im.hasAttribute('data-whole'); // This picture should show all of itself.
const cover = (ctx, im, w, h, whole) => { const iw = im.naturalWidth || im.videoWidth, ih = im.naturalHeight || im.videoHeight; if (!iw) return; const k = (whole || full(im) ? Math.min : Math.max)(w / iw, h / ih), f = (getComputedStyle(im).objectPosition.match(/[\d.]+%/g) || ['50%', '50%']).map(parseFloat); ctx.drawImage(im, (w - iw * k) * f[0] / 100, (h - ih * k) * f[1] / 100, iw * k, ih * k); };
const size = (cv, k = 1) => { const r = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1) * k, w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return [w, h, d]; };
// Scenes that play by themselves keep their own place, o.at, and the page does not move. Reaching for one holds it for a moment.
const nudge = (o, px) => { if (!o.auto) { scrollBy({ top: px, behavior: 'instant' }); return; } o.at = clamp(o.at + px / (o.long * innerHeight)); o.hold = T + 4; o.back = false; };
const player = (o) => {
  const d = o.el.dataset; if (EDIT || !d.auto || !o.el.classList.contains('x-trk')) return; o.auto = true; o.at = 0; o.hold = 0; o.long = Math.max(0.5, parseFloat(o.el.style.getPropertyValue('--len')) || 3); o.secs = o.long * 3 / ((+d.pace || 100) / 100); if (thumb) { o.auto = false; return; }
};
const play = (o, dt, r) => {
  const near = r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.6; if (near && T >= o.hold) {
    if (o.back) { o.at -= dt / 0.9; if (o.at <= 0) { o.at = 0; o.back = false; o.hold = T + 0.3; } } // Rewinds before it starts over.
    else if (o.at < 1) { o.at = Math.min(1, o.at + dt / o.secs); o.end = T; } else if (o.el.dataset.auto === 'loop') { if (T - o.end > 2.5) o.back = true; }
  } return clamp(o.at);
};
const jump = (o, f) => { if (o.auto) { o.at = clamp(f); o.hold = T + 4; o.back = false; return; } const r = o.el.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + f * (r.height - innerHeight) + 1, behavior: 'smooth' }); };
const index = (o, n) => { const b = $$('.x-idx button', o.el); b.forEach((x) => x.addEventListener('click', () => jump(o, n > 1 ? +x.dataset.to / (n - 1) : 0))); let cur = -1; return (i) => { if (i === cur) return; cur = i; b.forEach((x, j) => (j === i ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'))); }; };
let picId = 0;

S.object = (o) => {
  const { el } = o, d = el.dataset, cv = $('.x-obj canvas', el), box = $('.x-obj', el), stg = $('.x-stg', el), words = $('.x-giant', el), sec = el.closest('.s'), key = 'o:' + d.form + d.mat, src = OBJ(d.form, d.mat);
  const back = D.createElement('canvas'), ctx = back.getContext('2d'), pic = { id: 'b' + picId++, v: 0, src: back }; let logo = null, look = '', ink = inks(el), a = 0, rx = 0, ry = 0, ck = -9;
  if (d.logo) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { const s = D.createElement('canvas'), q = s.getContext('2d'); s.width = s.height = 512; const k = Math.min(512 / im.naturalWidth, 512 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; q.drawImage(im, (512 - w) / 2, (512 - h) / 2, w, h); logo = { id: 'l' + picId++, v: 1, src: s }; }; im.src = d.logo; }
  // The giant words fill the width, whatever the typeface.
  const low = el.classList.contains('xo-low'), side = el.classList.contains('xo-side'); let fitted = '';
  const fit = () => { if (!words || !moving) return; const w = stg.clientWidth, h = stg.clientHeight, k = [w, h, words.innerText, D.fonts && D.fonts.status].join(); if (k === fitted) return; fitted = k; words.style.setProperty('font-size', '100px', 'important'); const rg = D.createRange(); rg.selectNodeContents(words); const r = rg.getBoundingClientRect(), phone = w < 721; if (r.width) words.style.setProperty('font-size', Math.min(100 * w * (side && !phone ? 0.52 : 0.93) / r.width, 100 * h * (side ? (phone ? 0.34 : 0.56) : low ? 0.42 : 0.72) / r.height) + 'px', 'important'); };
  // What the object bends: the live backdrop, if there is one, and the giant words in the site's own type.
  const paint = () => {
    const r = stg.getBoundingClientRect(), k = Math.min(1, 1100 / r.width), w = Math.round(r.width * k), h = Math.round(r.height * k), lv = $('.x-live canvas', sec) || $('.x-world canvas'), cs = words && getComputedStyle(words), wr = words && words.getBoundingClientRect();
    const now = [w, h, words && words.innerText, cs && cs.fontSize + cs.fontFamily + cs.color, D.fonts && D.fonts.status, ink.A].join(); if (now === look && !(lv && moving)) return; look = now;
    if (back.width !== w || back.height !== h) { back.width = w; back.height = h; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgb(${ink.A.map((v) => Math.round(v * 255))})`; ctx.fillRect(0, 0, w, h); if (lv && lv.width > 2) ctx.drawImage(lv, 0, 0, w, h);
    if (words) {
      ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = cs.color; ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const rg = D.createRange(); rg.selectNodeContents(words); const tr = rg.getBoundingClientRect(), lines = words.innerText.split('\n').filter((x) => x), lh = tr.height / Math.max(1, lines.length), up = cs.textTransform; const left = cs.textAlign === 'left' || cs.textAlign === 'start'; ctx.textAlign = left ? 'left' : 'center'; ctx.textBaseline = 'alphabetic';
      lines.forEach((t, i) => { const m = ctx.measureText(t), asc = m.fontBoundingBoxAscent || lh * 0.8, dsc = m.fontBoundingBoxDescent || lh * 0.2; ctx.fillText(up === 'uppercase' ? t.toUpperCase() : up === 'lowercase' ? t.toLowerCase() : t, (left ? tr.left : tr.left + tr.width / 2) - r.left, tr.top - r.top + i * lh + (lh + asc - dsc) / 2); });
    }
    pic.v++;
  };
  o.run = (p, dt) => {
    if (T - ck > 1) { ink = inks(el); ck = T; } fit(); paint();
    a += dt * (+d.spin / 100); const f = 'follow' in d && moving ? 1 : 0, flat = d.form === 'tile' || d.form === 'coin'; rx = lerp(rx, -P.y * 0.5 * f, 0.07); ry = lerp(ry, P.x * 0.75 * f, 0.07);
    const sp = -o.rect.top / innerHeight, y = ry + (flat ? Math.sin(a * 0.7) * 0.5 : a * 0.5) + sp * 1.6, x = rx + (flat ? Math.sin(a * 0.5 + 1) * 0.16 : 0.35 + Math.sin(a * 0.4) * 0.2) + sp * 0.5, z = Math.sin(a * 0.4) * 0.06;
    const cx = Math.cos(x), sx = Math.sin(x), cy = Math.cos(y), sy = Math.sin(y), cz = Math.cos(z), sz = Math.sin(z);
    // Rows of the inverse rotation, written column by column as WebGL wants them.
    const N = [cy * cz, -cy * sz, sy, cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy, sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy];
    const r = box.getBoundingClientRect(), s = stg.getBoundingClientRect(), g = r.width * (+d.size / 100) * 1.25, w = Math.round(Math.min(820, g * Math.min(1.5, devicePixelRatio || 1)) * (0.45 + 0.55 * quality)), X = r.left + r.width / 2 - g / 2 - s.left, Y = r.top + r.height / 2 - g / 2 - s.top;
    cv.style.cssText = `position:absolute;left:50%;top:50%;width:${g}px;height:${g}px;margin:${-g / 2}px 0 0 ${-g / 2}px`;
    GL.draw(key, src, w, w, { ...ink, R: [w, w], W: w, T, S: 0, K: 1, Z: 1, M: [P.sx, P.sy], N, Q: [X / s.width, 1 - (Y + g) / s.height, g / s.width, g / s.height], HL: logo ? 1 : 0 }, cv, { U: pic, L: logo || pic });
  };
};

S.reveal = (o) => {
  const { el } = o, d = el.dataset, cv = $('canvas', el), a = $('.x-a img,.x-a video', el), b = $('.x-b img,.x-b video', el); if (!b || !cv || EDIT) return; const c = cv.getContext('2d'); let pts = [], idle = 0, px = null;
  const add = (x, y) => { if (px && Math.hypot(x - px[0], y - px[1]) < 6) return; const n = px ? Math.min(12, Math.ceil(Math.hypot(x - px[0], y - px[1]) / 18)) : 1, f = px || [x, y]; for (let i = 1; i <= n; i++) pts.push([lerp(f[0], x, i / n), lerp(f[1], y, i / n), T, Math.random() * 6]); px = [x, y]; if (pts.length > 260) pts = pts.slice(-260); };
  el.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); idle = T; add(e.clientX - r.left, e.clientY - r.top); }); idle = -9;
  o.run = () => {
    const [w, h, k] = size(cv), r = cv.getBoundingClientRect(), life = +d.linger, br = +d.brush / 100 * Math.min(r.width, r.height * 1.4);
    if (T - idle > 2.2 && has(el, 'demo')) add(r.width * (0.5 + 0.27 * Math.sin(T * 0.62) + 0.06 * Math.sin(T * 1.7)), r.height * (0.45 + 0.24 * Math.sin(T * 0.9 + 1))); // Shows what it does until someone takes over, and on phones.
    pts = pts.filter((p) => T - p[2] < life); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); if (!pts.length) return;
    c.save(); c.setTransform(k, 0, 0, k, 0, 0); c.beginPath(); for (const p of pts) { const t = 1 - (T - p[2]) / life, q = br * Math.pow(t, 0.6) * (0.86 + 0.14 * Math.sin(p[3] + T * 3)); c.moveTo(p[0] + q, p[1]); c.arc(p[0], p[1], q, 0, 7); } c.clip(); if ('whole' in d || full(b)) { c.fillStyle = getComputedStyle(el.closest('.s')).backgroundColor; c.fillRect(0, 0, r.width, r.height); } cover(c, b, r.width, r.height, 'whole' in d || full(b)); c.restore();
  };
};

S.chapters = (o) => {
  const l = $$('.x-ch', o.el), n = l.length, mark = index(o, n);
  o.run = (p) => { const at = p * (n - 1); let on = 0; l.forEach((x, i) => { const e = i ? clamp((at - i + 0.85) / 0.7) : 1, q = clamp(at - i), t = clamp(1 - Math.abs(at - i) * 2.6); if (e > 0.5) on = i; x.style.setProperty('--e', ease(e).toFixed(4)); x.style.setProperty('--q', q.toFixed(4)); x.style.setProperty('--t', ease(t).toFixed(3)); x.style.visibility = e <= 0 || q >= 1 ? 'hidden' : ''; }); mark(Math.round(at)); };
};

S.words = (o) => {
  const l = $$('.x-wd', o.el), n = l.length, say = $('.x-say', o.el), stg = $('.x-stg', o.el), zoom = o.el.classList.contains('xw-zoom'); if (EDIT) return; const held = $$('.ul[data-hold]', o.el).map((u) => [u, $$('.x-wd', u).map((x) => l.indexOf(x))]);
  o.run = (p) => { if (zoom) { const w = say.scrollWidth, v = stg.clientWidth; say.style.transform = `translate3d(${lerp(v * 0.7, -w + v * 0.35, p)}px,0,0) skewX(${clamp((o.goal - p) * -140, -12, 12)}deg)`; return; } const q = clamp((p - 0.04) / 0.82) * (n + 3); l.forEach((x, i) => x.style.setProperty('--w', clamp((q - i) / 3).toFixed(3))); held.forEach(([u, a]) => { u.arrived = clamp((q - a[0] - 2) / (a.length + 1)); }); if (held.length && W.psMarks) W.psMarks(); };
};

S.flight = (o) => {
  const { el } = o, l = $$('.x-fp', el), n = l.length, kind = el.dataset.kind, sp = +el.dataset.spread / 100, mid = $('.x-mid', el), end = $('.x-end', el), sky = $('.x-sky', el);
  o.run = (p) => {
    const vw = innerWidth, vh = $('.x-stg', el).clientHeight, tail = end ? 0.86 : 1;
    if (kind === 'wall') {
      const cols = Math.max(3, Math.min(5, Math.ceil(n / 2))), cw = vw * (vw < 721 ? 0.42 : 0.26), ch = cw * 0.72, rows = 4; const total = cols * rows;
      if (l.length && l.length < total && !o.filled) { o.filled = true; for (let i = n; i < total; i++) { const x = l[i % n].cloneNode(true); x.setAttribute('aria-hidden', 'true'); x.tabIndex = -1; sky.appendChild(x); l.push(x); $$('.wv', x).forEach((w) => dispatchEvent(new CustomEvent('ps-film', { detail: w }))); } }
      l.forEach((x, i) => { const c = i % cols, r = Math.floor(i / cols), dir = c % 2 ? -1 : 1, span = rows * ch, y = ((r * ch + dir * (p * 2.4 + T * 0.012) * ch) % span + span) % span - span / 2 + ch / 2; x.style.transform = `rotateX(${24 - p * 24 + P.sy * -4}deg) rotateZ(${-9 + p * 9}deg) rotateY(${P.sx * 5}deg) translate3d(${(c - (cols - 1) / 2) * cw * sp}px,${y}px,${-520 + p * 900}px)`; x.style.opacity = (0.35 + 0.65 * p).toFixed(3); });
    } else {
      const gap = 620, cam = p / tail * (n * gap + 500) - 200;
      l.forEach((x, i) => { const z = -i * gap - 300 + cam, a = i * 2.39996, helix = kind === 'helix', rad = (helix ? 0.34 : 0.3 + 0.12 * (i % 3)) * sp, an = helix ? i * 0.8 + p * 2 : a, X = Math.cos(an) * rad * vw * 1.25, Y = Math.sin(an) * rad * vh * 1.05, v = z < 850 && z > -3600; x.style.visibility = v ? '' : 'hidden'; if (!v) return; x.style.zIndex = Math.round(4000 + z); x.style.transform = `translate3d(${X + P.sx * -26}px,${Y + P.sy * -20}px,${z}px) rotateY(${helix ? Math.cos(an) * -32 : 0}deg) rotateZ(${helix ? 0 : ((i * 37) % 9) - 4}deg)`; x.style.opacity = clamp((z + 3600) / 1400) * clamp((850 - z) / 260); });
    }
    if (mid) { const k = clamp(1 - (p - 0.03) / 0.16); mid.style.opacity = k; mid.style.transform = `scale(${1 + (1 - k) * 0.5})`; mid.style.visibility = k ? '' : 'hidden'; }
    if (end && !EDIT) { const k = clamp((p - 0.86) / 0.1); end.style.opacity = k; end.style.visibility = k ? 'visible' : 'hidden'; end.style.transform = `scale(${0.7 + 0.3 * ease(k)})`; }
  };
};

S.grow = (o) => { o.run = (p) => { const inside = p > 0.55; if (inside !== o.in) { o.in = inside; if (inside) o.el.dataset.ink = 'light'; else delete o.el.dataset.ink; dispatchEvent(new Event('ps-tint')); } o.el.style.setProperty('--p', ease(clamp((p - 0.04) / 0.62)).toFixed(4)); o.el.style.setProperty('--o', ease(clamp((p - 0.66) / 0.2)).toFixed(3)); const d = $('.x-win>i', o.el); if (d) d.style.opacity = clamp((p - 0.5) / 0.3) * (o.dim ??= +d.style.opacity || 0.3); }; };

S.reel = (o) => {
  const { el } = o, kind = el.dataset.kind, n = +el.dataset.n, bend = +el.dataset.bend / 100, cards = $$('.x-card', el), ghosts = $$('.x-ghost span', el), says = $$('.x-says p', el), mark = index(o, n), stg = $('.x-stg', el), cv = $('canvas', el); let drag = null, moved = 0;
  // Dragging across the scene moves the page, so scrolling and dragging never disagree.
  if (!EDIT) { stg.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('.x-idx')) return; drag = [e.clientX, e.clientY]; moved = 0; }); addEventListener('pointermove', (e) => { if (!drag) return; const dx = drag[0] - e.clientX, dy = drag[1] - e.clientY; drag = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy); nudge(o, (kind === 'drum' ? dy : dx) * 1.6); }); addEventListener('pointerup', () => { drag = null; }); stg.addEventListener('click', (e) => { if (moved > 8) { e.preventDefault(); e.stopPropagation(); } moved = 0; }, true); stg.addEventListener('dragstart', (e) => e.preventDefault()); }
  let hits = []; if (cv && kind === 'lens') { const at = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = Math.abs(e.clientY - r.top - r.height / 2); return hits.find((q) => x >= q.a && x <= q.b && y < r.height * 0.42); }; cv.addEventListener('click', (e) => { const q = at(e), a = q && cards[q.i]; if (a && a.href) a.click(); }); cv.addEventListener('pointermove', (e) => { const q = at(e); cv.style.cursor = q && cards[q.i].href ? 'pointer' : 'grab'; }); }
  o.run = (p) => {
    const at = p * (n - 1), on = Math.round(at), vh = stg.clientHeight, vw = stg.clientWidth; mark(on); says.forEach((x, i) => x.classList.toggle('on', i === on));
    ghosts.forEach((x, i) => { const k = i - at; x.style.transform = kind === 'drum' ? `translateX(${k * Math.max(vw * 0.95, x.offsetWidth * 1.04)}px)` : `translateY(${k * 1.05}em)`; x.style.opacity = Math.max(0.0, (kind === 'lens' ? 1 : 0.55) - Math.abs(k) * (kind === 'drum' ? 0.38 : 1)); });
    if (kind === 'lens') {
      const [w, h, d] = size(cv, quality < 0.6 ? 0.6 : 1), c = cv.getContext('2d'), H = Math.min(vh * 0.5, vw * 0.85), gap = vw * 0.02; let x = 0; const its = cards.map((k, i) => { const im = $('.x-pic img,.x-pic video', k), iw = im ? im.naturalWidth || im.videoWidth || 3 : 3, ih = im ? im.naturalHeight || im.videoHeight || 2 : 2, ww = H * (full(im) ? clamp(iw / ih, 0.35, 3) : clamp(iw / ih, 0.65, 1.7)), q = { i, im, iw, ih, x, w: ww }; x += ww + gap; return q; });
      const mid = (i) => its[i].x + its[i].w / 2, f = Math.floor(at), off = lerp(mid(f), mid(Math.min(n - 1, f + 1)), at - f), st = Math.max(2, Math.round(vw / (480 * Math.max(0.45, quality)))); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, vw, vh); c.save(); c.translate(vw / 2, vh / 2); c.rotate(-0.05 * bend + P.sx * 0.015); c.translate(-vw / 2, -vh / 2); hits = [];
      for (let sx = -40; sx < vw + 40; sx += st) {
        const nx = (sx / vw - 0.5) * 2, k = 1 + bend * 1.25 * nx * nx, wx = off + (nx * vw / 2) / (1 + bend * 0.55 * nx * nx), ww = st / (1 + bend * 0.55 * nx * nx), it = its.find((q) => wx >= q.x && wx < q.x + q.w); if (!it) continue; let hh = hits[hits.length - 1]; if (!hh || hh.i !== it.i) hits.push(hh = { i: it.i, a: sx, b: sx }); hh.b = sx + st;
        const y = vh * 0.47 - H * k / 2 + Math.sin(nx * 1.6 + T * 0.35) * vh * 0.012; if (!it.im || !(it.im.naturalWidth || it.im.videoWidth)) { c.fillStyle = 'rgba(128,128,128,.4)'; c.fillRect(sx, y, st + 1, H * k); continue; }
        const r = it.w / H, ir = it.iw / it.ih, sw = ir > r ? it.ih * r : it.iw, sh = ir > r ? it.ih : it.iw / r; c.drawImage(it.im, clamp((it.iw - sw) / 2 + (wx - it.x) / it.w * sw, 0, it.iw - 1), (it.ih - sh) / 2, Math.max(0.5, ww / it.w * sw), sh, sx, y, st + 1, H * k);
      }
      c.restore(); return;
    }
    const drum = kind === 'drum', step = drum ? 38 - bend * -14 : 360 / Math.max(n, 7), ch = cards[0].offsetHeight, cw = cards[0].offsetWidth, rad = drum ? (ch * 1.12) / (2 * Math.tan(step * Math.PI / 360)) : (cw * (1.05 + (1 - bend) * 0.4)) / (2 * Math.tan(step * Math.PI / 360));
    cards.forEach((x, i) => { const a = (i - at) * step, v = Math.abs(a) < (drum ? 100 : 179); x.style.visibility = v ? '' : 'hidden'; if (!v) return; const back = Math.cos(a * Math.PI / 180); x.style.transform = drum ? `translateZ(${-rad}px) rotateX(${-a + P.sy * -3}deg) rotateY(${P.sx * 4}deg) translateZ(${rad}px)` : `translateZ(${-rad}px) rotateX(${-4 + P.sy * -3}deg) rotateY(${a + P.sx * 6}deg) translateZ(${rad}px)`; x.style.filter = `brightness(${0.35 + 0.65 * clamp(back * 1.1)})`; x.style.setProperty('--on', i === on ? 1 : 0); x.style.zIndex = Math.round(back * 100) + 100; x.style.pointerEvents = back > 0.3 ? '' : 'none'; if (!drum) x.style.backfaceVisibility = 'visible'; });
  };
};

S.deck = (o) => { const l = $$('.x-dc', o.el), toss = o.el.classList.contains('xk-toss'); if (EDIT) return; l.forEach((x, i) => x.style.setProperty('--r', ((i * 47) % 7) - 3)); o.run = () => { const h = innerHeight, r = l.map((x) => x.getBoundingClientRect().top); l.forEach((x, i) => { x.style.setProperty('--q', (l[i + 1] ? clamp(1 - (r[i + 1] - h * 0.14) / (h * 0.8)) : 0).toFixed(3)); if (toss) x.style.setProperty('--e', ease(clamp((h * 1.02 - r[i]) / (h * 0.8))).toFixed(3)); }); }; };

S.sideways = (o) => { const row = $('.x-row', o.el), l = $$('.x-pan', o.el); if (EDIT) return; const fitLen = () => { if (o.el.classList.contains('x-auto')) return; const w = row.scrollWidth - innerWidth; o.el.style.height = w > 0 ? `${w * 1.05 + innerHeight}px` : ''; }; fitLen(); addEventListener('resize', fitLen); addEventListener('load', fitLen); if (D.fonts) D.fonts.ready.then(fitLen);
  o.run = (p) => { row.style.transform = `translate3d(${-p * Math.max(0, row.scrollWidth - innerWidth)}px,0,0)`; if ('drift' in o.el.dataset) l.forEach((x) => { const r = x.getBoundingClientRect(); if (r.right > 0 && r.left < innerWidth) x.style.setProperty('--d', (((r.left + r.width / 2) / innerWidth - 0.5) * -2).toFixed(3)); }); };
  row.addEventListener('focusin', (e) => { const x = e.target.closest('.x-pan'), w = row.scrollWidth - innerWidth; if (x && w > 0) { $('.x-stg', o.el).scrollLeft = 0; jump(o, clamp((x.offsetLeft - 60) / w)); } }); };

S.orbit = (o) => {
  const { el } = o, l = $$('.x-op', el), n = l.length, d = el.dataset, stg = $('.x-stg', el), tip = +d.tip * Math.PI / 180;
  o.run = (p) => { const w = stg.clientWidth, h = stg.clientHeight, A = Math.min(w * 0.42, h * 0.95), F = h * (0.2 + P.sy * 0.05), c = Math.cos(tip), s = Math.sin(tip), t = (moving && !EDIT ? T : 4) / +d.speed * 6.283 + P.sx * 0.25; el.style.setProperty('--ow', A * 2 + 'px'); el.style.setProperty('--oh', F * 2 + 'px');
    l.forEach((x, i) => { const a = t + i / n * 6.283, z = Math.sin(a), X = Math.cos(a) * A, Y = z * F, k = 0.62 + 0.42 * (z * 0.5 + 0.5) * 1.3; x.style.transform = `translate3d(${X * c - Y * s}px,${X * s + Y * c}px,0) scale(${k.toFixed(3)}) rotate(${(Math.cos(a) * 8).toFixed(1)}deg)`; x.parentNode.style.zIndex = ''; x.style.zIndex = Math.round(50 + z * 40); x.style.opacity = 0.45 + 0.55 * (z * 0.5 + 0.5); x.style.filter = z < -0.2 ? `blur(${(-z * 2.4).toFixed(1)}px)` : ''; }); };
};

S.desktop = (o) => {
  const { el } = o, glass = $('.x-glass', el), clock = $('.x-clock', el); let top = 20;
  const tick = () => { if (clock) clock.textContent = new Date().toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }); }; tick(); o.every = tick;
  const icon = (w) => $(`[data-win="${w.id}"]`, el), open = (w, on, quiet) => { w.classList.toggle('on', on); const b = icon(w); if (b) b.setAttribute('aria-expanded', on); if (on) { w.style.zIndex = ++top; if (!quiet) { tone(520, 0.05); $('.x-x', w).focus({ preventScroll: true }); } } else if (!quiet && b) b.focus({ preventScroll: true }); };
  const wins = $$('.x-w', el); wins.filter((w) => 'open' in w.dataset).forEach((w) => open(w, true, true)); if (EDIT) return;
  const grab = (h, x, tap) => h.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('.x-x')) return; if (x.classList.contains('x-w')) x.style.zIndex = ++top; const g = glass.getBoundingClientRect(), r = x.getBoundingClientRect(), dx = e.clientX, dy = e.clientY, l0 = +(x.dataset.l || 0), t0 = +(x.dataset.t || 0); let far = false;
    const mv = (m) => { if (!far && Math.hypot(m.clientX - dx, m.clientY - dy) < 5) return; far = true; const X = clamp(m.clientX - dx, g.left - r.left - r.width * 0.6, g.right - r.right + r.width * 0.6), Y = clamp(m.clientY - dy, g.top + 34 - r.top, g.bottom - r.top - 34); x.dataset.l = l0 + X; x.dataset.t = t0 + Y; x.style.translate = `${l0 + X}px ${t0 + Y}px`; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (far && tap) { const stop = (c) => { c.preventDefault(); c.stopPropagation(); }; h.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => h.removeEventListener('click', stop, true), 60); } }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  wins.forEach((w) => { grab($('header', w), w); w.addEventListener('pointerdown', () => { w.style.zIndex = ++top; }); $('.x-x', w).addEventListener('click', () => open(w, false)); w.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); open(w, false); } }); });
  $$('.x-ic', el).forEach((b) => { grab(b, b, true); b.addEventListener('dragstart', (e) => e.preventDefault()); if (b.dataset.win) b.addEventListener('click', () => { const w = D.getElementById(b.dataset.win); open(w, !w.classList.contains('on') || +w.style.zIndex !== top); }); });
};

S.listen = (o) => {
  const { el } = o, cv = $('canvas', el), kind = el.dataset.kind, rows = $$('.x-t', el), au = new Audio(), N = 96, lv = new Float32Array(N); let an = null, bins = null, cur = null, ink = inks(el), ck = -9; const hist = [];
  const hook = () => { if (an) return; const c = audio(); if (!c) return; try { const s = c.createMediaElementSource(au); an = c.createAnalyser(); an.fftSize = 512; an.smoothingTimeConstant = 0.78; bins = new Uint8Array(an.frequencyBinCount); s.connect(an); an.connect(c.destination); } catch (e) { an = null; } };
  const play = (r) => { if (cur === r && !au.paused) return au.pause(); if (cur !== r) { cur = r; au.src = r.dataset.src; } hook(); hush(true); au.play().catch(() => {}); };
  const show = () => rows.forEach((r) => { const on = r === cur && !au.paused; r.classList.toggle('on', on); const b = $('.x-play', r); b.setAttribute('aria-label', b.getAttribute('aria-label').replace(/^\w+/, on ? 'Pause' : 'Play')); }); au.addEventListener('play', show); au.addEventListener('pause', () => { show(); hush(false); }); au.addEventListener('ended', () => { const n = rows.slice(rows.indexOf(cur) + 1).find((r) => r.dataset.src); if (n) play(n); });
  rows.forEach((r) => { if (!r.dataset.src || EDIT) return; $('.x-play', r).addEventListener('click', () => play(r)); $('.x-seek', r).addEventListener('click', (e) => { const b = e.currentTarget.getBoundingClientRect(); if (au.duration) au.currentTime = (e.clientX - b.left) / b.width * au.duration; }); });
  o.off = () => au.pause();
  o.run = () => {
    if (T - ck > 1) { ink = inks(el); ck = T; } const [w, h] = size(cv, 0.75), c = cv.getContext('2d'), css = (v, a) => `rgba(${v.map((x) => Math.round(x * 255))},${a})`; if (cur && au.duration) cur.style.setProperty('--s', au.currentTime / au.duration);
    const on = an && !au.paused; if (on) an.getByteFrequencyData(bins); for (let i = 0; i < N; i++) { const v = on ? Math.pow(bins[Math.floor(Math.pow(i / N, 1.6) * bins.length * 0.72)] / 255, 1.5) : 0.1 + 0.09 * Math.sin(i * 0.33 + T * 1.1) * Math.sin(i * 0.11 - T * 0.7); lv[i] += (v - lv[i]) * (on ? 0.4 : 0.05); }
    c.clearRect(0, 0, w, h); let bass = 0; for (let i = 0; i < 10; i++) bass += lv[i] / 10;
    if (kind === 'bars') { const m = 48, bw = w / m; for (let i = 0; i < m; i++) { const v = lv[Math.floor(i / m * N)], n = Math.round(v * 26) + 1; for (let k = 0; k < n; k++) { c.fillStyle = css(k > 17 ? ink.E : ink.C, 0.25 + 0.65 * (k / 26)); c.fillRect(i * bw + bw * 0.12, h - (k + 1) * h / 27, bw * 0.76, h / 27 * 0.72); } } }
    else if (kind === 'wave') { if (!o.n || T - o.n > 0.05) { o.n = T; hist.unshift(Float32Array.from(lv)); if (hist.length > 30) hist.pop(); } for (let r = hist.length - 1; r >= 0; r--) { const z = r / 30, y = h * (0.94 - z * 0.62), W2 = w * (1.5 - z * 0.95), x0 = (w - W2) / 2, q = hist[r]; c.beginPath(); c.moveTo(x0, y); for (let i = 0; i < N; i++) { const s = i < N / 2 ? N / 2 - i : i - N / 2; c.lineTo(x0 + i / (N - 1) * W2, y - q[Math.floor(s * 1.6)] * h * 0.34 * (1 - z * 0.6)); } c.lineTo(x0 + W2, y); c.fillStyle = css(ink.A, 0.85); c.fill(); c.strokeStyle = css(z < 0.2 ? ink.C : ink.E, 0.95 - z * 0.75); c.lineWidth = Math.max(1, w / 900); c.stroke(); } }
    else { const cx = w * (w > h ? 0.62 : 0.5), cy = h * (w > h ? 0.33 : 0.27), r0 = Math.min(w, h) * (0.17 + bass * 0.07); c.save(); c.translate(cx, cy); c.rotate(T * 0.06); for (let i = 0; i < N * 2; i++) { const v = lv[i < N ? i : N * 2 - 1 - i], a = i / (N * 2) * 6.2832; c.strokeStyle = css(i % 2 ? ink.C : ink.E, 0.9); c.lineWidth = r0 * 0.02; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * (r0 * 1.03 + v * r0 * 1.7), Math.sin(a) * (r0 * 1.03 + v * r0 * 1.7)); c.stroke(); } c.beginPath(); c.arc(0, 0, r0 * 0.9, 0, 7); const g = c.createRadialGradient(0, 0, 0, 0, 0, r0); g.addColorStop(0, css(ink.C, 0.15 + bass)); g.addColorStop(1, css(ink.E, 0.05)); c.fillStyle = g; c.fill(); c.restore(); }
  };
};

/* ---------- Diorama's own scenes ---------- */
S.theatre = (o) => {
  const { el } = o, ly = $$('.x-ly,.x-tt', el), n = ly.length, cu = $$('.x-cu>i', el), lamp = $('.x-lamp', el), sh = ly.map((x) => $('.sh', x)), cap = $('.x-cap', el), tt = $('.x-tt', el); let lx = 0, ly2 = -0.4;
  o.run = (p) => {
    const open = cu.length ? ease(clamp(p / 0.24)) : 1, w = cu.length ? clamp((p - 0.12) / 0.88) : p; if ('lamp' in el.dataset) { lx = lerp(lx, P.x, 0.08); ly2 = lerp(ly2, P.y, 0.08); }
    // Near layers grow faster than far ones as the camera walks in, and shadows fall away from the lamp.
    ly.forEach((x, i) => { const d = (i + 1) / n, z = 1 + w * (0.08 + d * d * 0.95); x.style.transform = `translate3d(${-lx * d * d * 46}px,${-ly2 * d * 14 + w * d * d * 130}px,0) scale(${z.toFixed(4)})`; if (sh[i]) sh[i].style.transform = `translate(${(-lx * 16 * (0.4 + d)).toFixed(1)}px,${(9 - ly2 * 12 * (0.4 + d)).toFixed(1)}px)`; });
    cu.forEach((x, i) => { x.style.transform = `translateX(${(i ? 1 : -1) * open * 93}%) skewX(${(i ? -1 : 1) * Math.sin(open * 3.14) * 5}deg)`; });
    lamp.style.setProperty('--lx', (50 + lx * 46).toFixed(1) + '%'); lamp.style.setProperty('--ly', (46 + ly2 * 40).toFixed(1) + '%'); lamp.style.opacity = 0.35 + 0.65 * (1 - open * 0.35); if (cap) cap.style.opacity = EDIT ? 1 : clamp((p - 0.55) / 0.2); if (tt) tt.style.opacity = clamp(open * 1.6 - 0.3);
  };
};

S.darkroom = (o) => {
  const { el } = o, cv = $('canvas', el), n = +el.dataset.n, pr = $$('.x-pr', el), pic = pr.map((x) => $('img,video', x)), wire = $('.x-wire', el), tray = $('.x-tray', el), safe = $('.x-safe', el), tip = $('.x-tip', el), GW = 40, GH = 28, grit = Array.from({ length: GW * GH }, (_, i) => 0.5 + 0.28 * Math.sin(i * 0.37 + Math.floor(i / GW)) * Math.sin(Math.floor(i / GW) * 0.6 + i % GW * 0.21) + (Math.random() - 0.5) * 0.16), dev = pr.map(() => new Float32Array(GW * GH)), mk = D.createElement('canvas'), mc = mk.getContext('2d'), sheet = D.createElement('canvas'), sc = sheet.getContext('2d'); mk.width = GW; mk.height = GH; const im = mc.createImageData(GW, GH); let rock = 0, px = 0, py = 0, tilt = 0;
  pr.forEach((x, i) => { const s = D.createElement('span'); s.className = 'x-peg'; s.style.setProperty('--i', i); if (pic[i]) { const k = pic[i].cloneNode(); k.removeAttribute('style'); k.className = ''; k.alt = ''; k.loading = 'eager'; s.append(k); } wire.append(s); }); const pegs = [...wire.children];
  tray.addEventListener('pointermove', (e) => { const d = Math.hypot(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; rock = Math.min(1.6, rock + d / 260); });
  o.run = (p, dt) => {
    const at = Math.min(n - 0.001, p * n), i = Math.floor(at), q = at - i, [w, h, d] = size(cv), c = cv.getContext('2d'), W2 = w / d, H2 = h / d, r = cv.getBoundingClientRect(); rock = Math.max(0, rock - dt * 0.8); tilt = lerp(tilt, P.x * (0.4 + rock), 0.08); tray.style.transform = `perspective(1300px) rotateY(${tilt * 4}deg) rotateX(${8 - P.sy * 3}deg)`;
    pegs.forEach((x, k) => { x.classList.toggle('up', k < i || (k === i && k < n - 1 && q > 0.93)); x.style.rotate = `${Math.sin(T * 1.1 + k * 1.7) * 1.6}deg`; }); pr.forEach((x, k) => x.classList.toggle('on', k === i && q > 0.3)); if (tip) tip.style.opacity = p < 0.06 ? 1 : 0;
    // Each spot develops at its own speed. Scrolling keeps it moving, and rocking the tray hurries the part under the pointer.
    const g = dev[i], lift = i === n - 1 ? 0 : clamp((q - 0.86) / 0.12); // The last print stays in the tray when the lights come on.
    const mx = (P.px - r.left) / r.width * GW, my = (P.py - r.top) / r.height * GH, want = clamp((q - 0.06) / 0.52); for (let k = 0; k < g.length; k++) { const X = k % GW, Y = Math.floor(k / GW), near = Math.exp(-((X - mx) ** 2 + (Y - my) ** 2) / 46), t = clamp((want * 1.7 - grit[k] * 0.7) + near * rock * 0.5); g[k] = q < 0.04 ? 0 : EDIT ? t : Math.max(g[k] * (want < 0.05 ? 0.94 : 1), lerp(g[k], t, 0.07)); im.data[k * 4 + 3] = Math.pow(g[k], 1.25) * 255; } mc.putImageData(im, 0, 0);
    const a = pic[i], pw = Math.min(W2 * 0.8, H2 * 0.8 * 1.42), ph = pw / 1.42, x0 = (W2 - pw) / 2, y0 = (H2 - ph) / 2 - lift * H2 * 1.1, m = pw * 0.045; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W2, H2); const sw = Math.max(2, Math.round(pw * d)), hh = Math.max(2, Math.round(ph * d)); if (sheet.width !== sw || sheet.height !== hh) { sheet.width = sw; sheet.height = hh; }
    sc.globalCompositeOperation = 'source-over'; sc.clearRect(0, 0, sw, hh); if (a && wide(a)) { sc.save(); if ('mono' in el.dataset && 'filter' in sc) sc.filter = `grayscale(1) contrast(${1.1 + 0.25 * (1 - want)})`; const k = (full(a) ? Math.min : Math.max)(sw / wide(a), hh / high(a)); sc.drawImage(a, (sw - wide(a) * k) / 2, (hh - high(a) * k) / 2, wide(a) * k, high(a) * k); sc.restore(); sc.globalCompositeOperation = 'destination-in'; sc.imageSmoothingEnabled = true; sc.imageSmoothingQuality = 'high'; sc.drawImage(mk, 0, 0, sw, hh); }
    sc.globalCompositeOperation = 'destination-over'; sc.fillStyle = '#f4f1ea'; sc.fillRect(0, 0, sw, hh);
    const wet = has(el, 'ripple') ? 1 : 0, amp = wet * (1 - lift) * (1.6 + rock * 7), st = 3; c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 26; c.shadowOffsetY = 12; c.fillStyle = '#f4f1ea'; c.fillRect(x0 - m, y0 - m, pw + 2 * m, ph + 2 * m); c.restore(); for (let y = 0; y < ph; y += st) { const s = Math.sin(y * 0.034 + T * 2.1) * amp + Math.sin(y * 0.011 - T * 1.3) * amp * 1.4; c.drawImage(sheet, 0, y * d, sw, st * d, x0 + s, y0 + y, pw, st + 0.6); }
    c.globalAlpha = wet * (0.05 + rock * 0.06) * (1 - lift); c.strokeStyle = '#fff'; c.lineWidth = 1.5; for (let k = 0; k < 9; k++) { c.beginPath(); for (let x = 0; x <= W2; x += 18) { const y = H2 * (k + 0.5) / 9 + Math.sin(x * 0.012 + T * (0.9 + k * 0.13) + k * 2) * (8 + rock * 16) + Math.sin(x * 0.03 - T * 1.7 + k) * 4; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); } c.globalAlpha = 1;
    safe.style.opacity = 1 - ease(clamp((p * n - (n - 0.22)) / 0.2)); // Lights on, once the last print is fixed.
  };
};

let hiss = null; const setHiss = (v) => { if (!sounding) { if (hiss) hiss.gain.value = 0; return; } const c = audio(); if (!c) return; if (!hiss) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(); hiss = c.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.5; hiss.gain.value = 0; s.connect(f); f.connect(hiss); hiss.connect(c.destination); s.start(); } hiss.gain.value += (v * 0.09 - hiss.gain.value) * 0.2; };
S.dial = (o) => {
  const { el } = o, n = +el.dataset.n, F = el.dataset.f.split(',').map(Number), st = $$('.x-st', el), im = st.map((x) => $('.x-sp:not(.film) img', x)), txt = st.map((x) => $$('.h1,.lead,.x-fq', x).map((q) => [q, q.innerHTML, q.textContent])), band = $('.x-band', el), dial = $('.x-dl', el), cv = $('canvas', el), bt = $$('.x-pre button', el), GAP = 210, lo = Math.floor(Math.min(...F)) - 4, hi = Math.ceil(Math.max(...F)) + 4, PX = 34, G = '/\\|-_=+*:.<>'; let clr = -1, drag = null, was = -1; void GAP;
  let h = ''; for (let f = lo; f <= hi; f += 0.5) h += `<i style="left:${(f - lo) * PX}px"${f % 1 ? '' : f % 2 ? ' class="m"' : ' class="b"'}>${f % 2 ? '' : `<span>${f}</span>`}</i>`; F.forEach((f, i) => { h += `<u style="left:${(f - lo) * PX}px">${i + 1}</u>`; }); band.innerHTML = h;
  bt.forEach((b) => b.addEventListener('click', () => jump(o, n > 1 ? +b.dataset.to / (n - 1) : 0))); if (!EDIT) { dial.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = e.clientX; dial.setPointerCapture(e.pointerId); }); dial.addEventListener('pointermove', (e) => { if (drag === null) return; const dx = drag - e.clientX; drag = e.clientX; const r = el.getBoundingClientRect(), span = (Math.max(...F) - Math.min(...F)) * PX || 1; nudge(o, dx / span * (o.auto ? o.long * innerHeight : r.height - innerHeight)); }); const end = () => { drag = null; }; dial.addEventListener('pointerup', end); dial.addEventListener('pointercancel', end); }
  const noise = D.createElement('canvas'), nx = noise.getContext('2d'); noise.width = 220; noise.height = 124; const nd = nx.createImageData(220, 124);
  o.run = (p) => {
    const at = p * (n - 1), i = Math.round(at), off = Math.abs(at - i), clear = 1 - ease(clamp((off - 0.12) / 0.26)), f0 = Math.floor(at), fr = lerp(F[f0], F[Math.min(n - 1, f0 + 1)], at - f0); band.style.transform = `translateX(${-(fr - lo) * PX}px)`; setHiss(o.rect.top < innerHeight * 0.6 && o.rect.bottom > innerHeight * 0.4 ? 1 - clear : 0);
    const [w, hh, d] = size(cv, 0.8), c = cv.getContext('2d'); c.clearRect(0, 0, w, hh); const a = im[i]; if (a && a.naturalWidth) { const k = (full(a) ? Math.min : Math.max)(w / a.naturalWidth, hh / a.naturalHeight), sw = w / k, sh2 = hh / k, sx = (a.naturalWidth - sw) / 2, sy = (a.naturalHeight - sh2) / 2; if (clear > 0.985) c.drawImage(a, sx, sy, sw, sh2, 0, 0, w, hh); else { const rows = 60, q = Math.floor(T * 14); for (let y = 0; y < rows; y++) { const s = (Math.sin(y * 0.7 + q * 1.9) * Math.sin(y * 0.23 - q) * (1 - clear) * 0.28 + (at - i) * 0.3) * w; c.drawImage(a, sx, sy + y * sh2 / rows, sw, sh2 / rows, s, y * hh / rows, w, hh / rows + 1); } } }
    if (clear < 0.99 || Math.random() < 0.3) { for (let k = 0; k < nd.data.length; k += 4) { const v = Math.random() * 255; nd.data[k] = nd.data[k + 1] = nd.data[k + 2] = v; nd.data[k + 3] = 255; } nx.putImageData(nd, 0, 0); } c.globalAlpha = has(el, 'noise') ? 0.05 + (1 - clear) * 0.85 : 0; c.imageSmoothingEnabled = false; c.drawImage(noise, 0, 0, w, hh); c.globalAlpha = 1;
    if (i !== was) { was = i; st.forEach((x, k) => x.classList.toggle('on', k === i)); bt.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); clr = -1; }
    const q = Math.round(clear * 12) / 12; if (!EDIT && (q !== clr || q < 1)) { const settled = q === 1; if (!settled || clr !== 1) txt[i].forEach(([x, html, t]) => { if (settled) x.innerHTML = html; else x.textContent = !has(el, 'scramble') ? t : [...t].map((ch) => (/\s/.test(ch) || Math.random() < clear ? ch : G[Math.floor(Math.random() * G.length)])).join(''); }); clr = q; } st[i].style.opacity = EDIT ? 1 : 0.25 + 0.75 * clear; st[i].style.setProperty('--cl', EDIT ? 1 : clear.toFixed(3));
  };
};

S.table = (o) => {
  const { el } = o, wd = $('.x-top2', el), it = $$('.x-it', el), n = it.length, path = $('.x-str path', el), fin = $('.x-fin', el), stg = $('.x-stg', el), mess = +el.dataset.mess / 100; let pos = [], key = '', len = 0, box = null;
  const lay = () => { const vw = stg.clientWidth, vh = stg.clientHeight, k = [vw, vh, D.fonts && D.fonts.status].join(); if (k === key) return; key = k; const phone = vw < 721, U = Math.min(vw, vh * 1.5); let a = 0.4, R = 0; pos = it.map((x, i) => { const wide = x.dataset.k === 'words' ? U * 0.9 : x.dataset.k === 'note' ? U * (phone ? 0.7 : 0.4) : U * (phone ? 0.82 : 0.56) * Math.min(1, Math.sqrt(+x.style.getPropertyValue('--ar') || 1.4) / 1.2); x.style.width = wide + 'px'; if (i) { R = U * (0.86 + 0.15 * i); a += (U * 1.02) / R; } const j = Math.sin(i * 12.9) * mess, r = i ? (Math.sin(i * 7.7) * 13 + Math.cos(i * 3.1) * 9) * mess : 0; return { x: Math.cos(a) * R * 1.12 + j * U * 0.16, y: Math.sin(a) * R * 0.88 + Math.cos(i * 5.3) * mess * U * 0.12, r, w: wide, h: 0 }; }); pos.forEach((q, i) => { it[i].style.transform = `translate(-50%,-50%) translate(${q.x}px,${q.y}px) rotate(${q.r}deg)`; q.h = it[i].offsetHeight; }); const x0 = Math.min(...pos.map((q) => q.x - q.w / 2)), x1 = Math.max(...pos.map((q) => q.x + q.w / 2)), y0 = Math.min(...pos.map((q) => q.y - q.h / 2)), y1 = Math.max(...pos.map((q) => q.y + q.h / 2)); box = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: 0, s: Math.min(vw / (x1 - x0), vh / (y1 - y0)) * (fin ? 0.74 : 0.86) }; if (fin) box.y += (vh * 0.07) / box.s; pos.forEach((q) => { q.s = Math.min((vw * (phone ? 0.86 : 0.62)) / q.w, (vh * 0.7) / Math.max(1, q.h), 1.5); });
    // The string hangs a little between pins.
    const pin = (q) => [q.x + Math.sin(q.r * Math.PI / 180) * (q.h / 2 - 10), q.y - Math.cos(q.r * Math.PI / 180) * (q.h / 2 - 10)]; if (path) { path.setAttribute('d', pos.map((q, i) => { const [x, y] = pin(q); if (!i) return `M${x} ${y}`; const [a2, b2] = pin(pos[i - 1]); return `Q${(x + a2) / 2} ${(y + b2) / 2 + U * 0.09} ${x} ${y}`; }).join('')); len = path.getTotalLength(); path.style.strokeDasharray = len; } };
  o.run = (p) => {
    lay(); const all = 0.88, u = EDIT ? 1 : clamp(p / all) * (n - 1), out = EDIT ? 1 : ease(clamp((p - all) / 0.1)), i = Math.min(n - 1, Math.floor(u)), t = ease(clamp(((u - i) - 0.2) / 0.8)), A = pos[i], B = pos[Math.min(n - 1, i + 1)], dip = 1 - Math.sin(t * Math.PI) * 0.42; let c = { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), r: lerp(A.r, B.r, t), s: lerp(A.s, B.s, t) * dip }; if (out) c = { x: lerp(c.x, box.x, out), y: lerp(c.y, box.y, out), r: lerp(c.r, 0, out), s: Math.exp(lerp(Math.log(c.s), Math.log(box.s), out)) };
    wd.style.transform = `perspective(1600px) rotateX(${(1 - out) * (4 + Math.sin(t * Math.PI) * 9) - P.sy * 1.5}deg) rotateY(${P.sx * 1.5}deg) scale(${c.s}) rotate(${-c.r}deg) translate(${-c.x}px,${-c.y}px)`; if (path) path.style.strokeDashoffset = len * (1 - clamp((u + 0.9) / n + out)); if (fin) fin.style.opacity = EDIT ? 0 : clamp((p - 0.95) / 0.04);
  };
};

S.letters = (o) => {
  const { el } = o, d = el.dataset, h = $('.x-giant', el), stg = $('.x-stg', el), tidy = $('.x-tidy', el); if (!h) return; let fitted = '', L = [], on = false, back = 0, hold = null, ly = scrollY;
  const fit = () => { const w = stg.clientWidth, k = [w, stg.clientHeight, D.fonts && D.fonts.status].join(); if (k === fitted) return; fitted = k; on = false; L.forEach((q) => { q.el.style.transform = ''; }); h.style.setProperty('font-size', '100px', 'important'); const g = D.createRange(); g.selectNodeContents(h); const r = g.getBoundingClientRect(); h.style.setProperty('font-size', Math.min(100 * w * 0.9 / r.width, 100 * stg.clientHeight * 0.62 / r.height) + 'px', 'important'); home(); };
  const cut = (n) => { for (const k of [...n.childNodes]) { if (k.nodeType === 1 && k.tagName !== 'BR') cut(k); if (k.nodeType !== 3) continue; const f = D.createDocumentFragment(); for (const ch of k.data) { if (/\s/.test(ch)) { f.append(ch); continue; } const s = D.createElement('span'); s.className = 'x-l'; s.textContent = ch; f.append(s); L.push({ el: s, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 }); } k.replaceWith(f); } };
  if (EDIT) { o.run = fit; } else { h.setAttribute('aria-label', h.innerText.replace(/\s+/g, ' ').trim()); cut(h); const k0 = inks(el), far = (a) => Math.abs(a[0] - k0.A[0]) + Math.abs(a[1] - k0.A[1]) + Math.abs(a[2] - k0.A[2]) > 0.55, C = ['var(--fg)', far(k0.C) ? 'var(--a1)' : 'var(--fg)', far(k0.E) ? 'var(--a2)' : 'var(--fg)']; /* never a color that would vanish into the section */ L.forEach((q, i) => { if ('mix' in d) q.el.style.color = C[(i * 5 + (i >> 2)) % 3]; q.el.setAttribute('aria-hidden', 'true'); }); }
  function home() { const s = stg.getBoundingClientRect(); L.forEach((q) => { const r = q.el.getBoundingClientRect(); q.hx = r.left - s.left + r.width / 2; q.hy = r.top - s.top + r.height / 2; q.r = Math.max(10, Math.min(r.width * 0.56, r.height * 0.36)); }); }
  if (EDIT) return; const fall = (x, y) => { if (on) return; on = true; back = 0; tidy.hidden = false; L.forEach((q) => { const dx = (q.hx - x) || 1; q.vx = clamp(9e3 / dx, -160, 160) + (Math.random() - 0.5) * 120; q.vy = -Math.random() * 160; q.va = (Math.random() - 0.5) * 3; }); tone(300, 0.2); void y; };
  tidy.addEventListener('click', () => { on = false; back = 1; tidy.hidden = true; });
  L.forEach((q) => { q.el.addEventListener('pointerdown', (e) => { e.preventDefault(); const s = stg.getBoundingClientRect(); fall(e.clientX - s.left); hold = { q, x: e.clientX, y: e.clientY }; }); }); addEventListener('pointermove', (e) => { if (hold) { hold.x = e.clientX; hold.y = e.clientY; } }); const drop = () => { hold = null; }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  if (d.when === 'touch') h.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.classList.contains('x-l') && !on && !back) { const s = stg.getBoundingClientRect(); fall(e.clientX - s.left); } });
  o.run = (p, dt) => {
    fit(); o.age = (o.age || 0) + dt; if (d.when === 'start' && o.age > 1.8 && !o.once) { o.once = true; fall(stg.clientWidth / 2); } if (d.when === 'scroll' && !o.once && o.rect.top < -30) { o.once = true; fall(stg.clientWidth / 2); }
    const W2 = stg.clientWidth, H2 = stg.clientHeight, gy = { earth: 2300, moon: 420, up: -1500, none: 0 }[d.grav], sv = clamp((scrollY - ly) / Math.max(dt, 0.008), -2500, 2500); ly = scrollY;
    if (on) { const N = 3, s = Math.min(dt, 0.033) / N, r0 = stg.getBoundingClientRect(); for (let k = 0; k < N; k++) { for (const q of L) { if (hold && hold.q === q) { const tx = hold.x - r0.left - q.hx, ty = hold.y - r0.top - q.hy; q.vx = clamp((tx - q.x) * 16, -2600, 2600); q.vy = clamp((ty - q.y) * 16, -2600, 2600); } else q.vy += gy * s - sv * s * 1.6; q.vx *= 1 - s * 0.35; q.x += q.vx * s; q.y += q.vy * s; q.a += q.va * s; let X = q.hx + q.x, Y = q.hy + q.y; const e = d.grav === 'none' ? 0.9 : 0.42; if (Y > H2 - q.r) { q.y -= Y - H2 + q.r; q.vy *= -e; if (gy > 0) { q.vx *= 1 - s * 3; q.va = lerp(q.va, q.vx / q.r, 0.2); } } if (Y < q.r) { q.y += q.r - Y; q.vy *= -e; if (gy < 0) { q.vx *= 1 - s * 3; q.va = lerp(q.va, -q.vx / q.r, 0.2); } } if (X < q.r) { q.x += q.r - X; q.vx *= -e; } if (X > W2 - q.r) { q.x -= X - W2 + q.r; q.vx *= -e; } }
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j], dx = B.hx + B.x - A.hx - A.x, dy = B.hy + B.y - A.hy - A.y, m = A.r + B.r, dd = dx * dx + dy * dy; if (dd >= m * m || !dd) continue; const l = Math.sqrt(dd), nx = dx / l, ny = dy / l, pen = (m - l) / 2; A.x -= nx * pen; A.y -= ny * pen; B.x += nx * pen; B.y += ny * pen; const v = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (v < 0) { const f = -v * 0.68; A.vx -= f * nx; A.vy -= f * ny; B.vx += f * nx; B.vy += f * ny; const t = ((B.vx - A.vx) * -ny + (B.vy - A.vy) * nx) * 0.0016; A.va += t; B.va += t; } } } for (const q of L) { q.va *= 1 - Math.min(0.9, dt * 0.6); } }
    else if (back) { let far = 0; for (const q of L) { q.x *= 0.86; q.y *= 0.86; q.a = Math.atan2(Math.sin(q.a), Math.cos(q.a)) * 0.86; far = Math.max(far, Math.abs(q.x), Math.abs(q.y)); } if (far < 0.4) { back = 0; L.forEach((q) => { q.x = q.y = q.a = q.vx = q.vy = q.va = 0; }); } }
    el.classList.toggle('x-loose', !!(on || back)); if (on || back || o.was) for (const q of L) q.el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0) rotate(${q.a.toFixed(3)}rad)`; o.was = on || back;
  };
};

S.wall = (o) => {
  const { el } = o, ks = $$('.x-key', el), loop = $('.x-loop', el), KEYS = 'asdfghjkl;qwertyuiopzxcv', SC = { penta: [0, 3, 5, 7, 10], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], whole: [0, 2, 4, 6, 8, 10] }[el.dataset.key], voice = el.dataset.voice; let log = [], tm = null, rec = 0, armed = false; if (EDIT) return;
  const note = (i) => {
    const c = audio(); if (!c) return; const t = c.currentTime + 0.005, f = 174.61 * Math.pow(2, (SC[i % SC.length] + 12 * Math.floor(i / SC.length)) / 12), g = c.createGain(), env = (v, s) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + s); }, osc = (ty, fr, to, s) => { const q = c.createOscillator(); q.type = ty; q.frequency.setValueAtTime(fr, t); q.connect(to); q.start(t); q.stop(t + s); return q; }; g.connect(c.destination);
    if (voice === 'drum') { const k = i % 4; if (k === 0) { env(0.7, 0.35); osc('sine', 150, g, 0.4).frequency.exponentialRampToValueAtTime(42, t + 0.12); } else { const len = [0, 0.05, 0.2, 0.32][k], b = c.createBuffer(1, c.sampleRate * len, c.sampleRate), q = b.getChannelData(0); for (let j = 0; j < q.length; j++) q[j] = Math.random() * 2 - 1; const s = c.createBufferSource(), fl = c.createBiquadFilter(); s.buffer = b; fl.type = k === 2 ? 'bandpass' : 'highpass'; fl.frequency.value = k === 2 ? 1700 : 7200; s.connect(fl); fl.connect(g); env(k === 2 ? 0.5 : 0.2, len); s.start(t); if (k === 2) osc('triangle', 190, g, 0.12); } return; }
    if (voice === 'bell') { env(0.16, 1.9); osc('sine', f * 2, g, 2); osc('sine', f * 5.42, g, 0.5); osc('sine', f * 2.01, g, 2); } else if (voice === 'organ') { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.09); g.gain.setTargetAtTime(0.0001, t + 0.4, 0.22); [1, 2, 3].forEach((m, k) => { const w = c.createGain(); w.gain.value = [1, 0.4, 0.15][k]; w.connect(g); osc('sine', f * m, w, 2); }); } else { env(0.24, 0.9); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.35); lp.connect(g); osc('sawtooth', f, lp, 1); osc('triangle', f * 1.004, lp, 1); }
  };
  const hit = (i, own = true) => { const k = ks[i]; if (!k) return; note(i); k.classList.remove('hit'); void k.offsetWidth; k.classList.add('hit'); const cols = getComputedStyle(k.parentNode).gridTemplateColumns.split(' ').length; ks.forEach((x, j) => { const dd = Math.hypot(j % cols - i % cols, Math.floor(j / cols) - Math.floor(i / cols)); if (dd && dd < 3.2 && has(el, 'ring')) { const a = x.animate([{ transform: 'none' }, { transform: `scale(${1 - 0.09 / dd})` }, { transform: 'none' }], { duration: 420, delay: dd * 75, easing: 'ease-out' }); void a; } }); if (own) { const n = performance.now(); if (n - rec > 5000) log = []; rec = n; log.push([n, i]); if (log.length > 64) log.shift(); loop.disabled = log.length < 2; } };
  ks.forEach((k, i) => { k.addEventListener('pointerdown', (e) => { if (e.button) return; armed = true; if (e.pointerType === 'touch') k.releasePointerCapture(e.pointerId); hit(i); }); k.addEventListener('click', (e) => { if (e.detail === 0) hit(i); }); k.addEventListener('pointerenter', (e) => { if (armed && (e.buttons || e.pointerType === 'mouse')) hit(i); }); });
  addEventListener('keydown', (e) => { if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || !o.seen || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || $('dialog[open]')) return; const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0 && i < ks.length) { armed = true; hit(i); } });
  const stop = () => { clearInterval(tm); (o.q || []).forEach(clearTimeout); tm = null; loop.setAttribute('aria-pressed', 'false'); loop.textContent = 'Loop what I played'; }; loop.addEventListener('click', () => { if (tm) return stop(); const l = log.slice(), t0 = l[0][0], beat = 125, ev = l.map(([t, i]) => [Math.round((t - t0) / beat) * beat, i]), span = Math.max(1000, Math.ceil((ev[ev.length - 1][0] + beat) / 1000) * 1000); const go = () => { o.q = ev.map(([t, i]) => setTimeout(() => hit(i, false), t)); }; go(); tm = setInterval(go, span); loop.setAttribute('aria-pressed', 'true'); loop.textContent = 'Stop the loop'; });
  o.off = stop; o.every = () => { if (tm && !o.seen) stop(); };
  o.run = () => {};
};

/* ---------- Diorama's own scenes, in three dimensions ---------- */
const v3 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, mix: (a, b, t) => a.map((x, i) => lerp(x, b[i], t)) };
// A camera at o looking at t: right, up and back, as the columns of a matrix.
const aim = (o, t, up = [0, 1, 0]) => { const z = v3.unit(v3.sub(o, t)), x = v3.unit(v3.cross(up, z)); return [...x, ...v3.cross(z, x), ...z]; };
const EYE = 'uniform vec3 O;uniform mat3 N;uniform float F;vec3 ray(){return N*normalize(vec3((gl_FragCoord.xy-.5*R)/R.y*2.,-F));}\n';
const view = (cv, key, src, val, pics, max = 1600) => { const r = cv.getBoundingClientRect(), k = Math.min(Math.max(1.25, Math.min(1.5, devicePixelRatio || 1)) * quality, max / Math.max(r.width, r.height, 1)), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); const el = cv.closest('.x-scn'), ok = GL.draw(key + tag(el), flags(el) + EYE + src, w, h, { R: [w, h], T, S: 0, K: 1, Z: 1, M: [P.sx, -P.sy], ...val }, cv, pics); if (ok === false) flat(cv.closest('.x-scn')); return ok; };
// Without WebGL these scenes go back to their plain layout.
const flat = (el) => { if (el.dataset.tone) delete el.dataset.ink; el.classList.remove('x-trk'); el.classList.add('x-flat'); }, solid = (o) => { if (GL.ok()) { if (o.el.dataset.tone) shade(o.el, o.el.dataset.tone); return true; } flat(o.el); return false; };
// The header takes its colors from the scene, but only while the scene is what is showing.
const shade = (el, v) => { if (v) el.dataset.ink = v; else delete el.dataset.ink; dispatchEvent(new Event('ps-tint')); };
// True when the section has something of its own to show behind the scene: a picture, a video or a live backdrop.
const open = (el) => { const s = el.closest('.s'); if (!s) return 0; if (s.matches('.has-bg,.x-has')) return 1; return D.body.classList.contains('x-wl') && /^(transparent|rgba\(0, 0, 0, 0\))$/.test(getComputedStyle(s).backgroundColor) ? 1 : 0; };
const wide = (a) => a.naturalWidth || a.videoWidth || 0, high = (a) => a.naturalHeight || a.videoHeight || 0;
// Video in a drawn scene is the real player, standing in the same space behind the drawing. The drawing leaves a window
// where it shows and shades it, so a YouTube or Vimeo video hangs on a wall as well as an uploaded one does.
const windows = (cv) => {
  const box = D.createElement('div'); box.className = 'x-holes'; box.setAttribute('aria-hidden', 'true'); cv.before(box);
  return {
    add(pic, ar) { const h = D.createElement('div'); h.className = 'x-hole'; h.style.cssText = `width:900px;height:${900 / ar}px;margin:${-450 / ar}px 0 0 -450px`; const l = EDIT ? [...pic.children].map((x) => x.cloneNode(true)) : [...pic.children]; h.append(...l); box.append(h); return h; },
    // Center, right and up in the scene, and the width there, seen by the camera the drawing uses.
    place(h, C, Rv, Up, w, O, N, F, on = true) {
      h.style.visibility = on ? '' : 'hidden'; if (!on) return; const d = F * cv.clientHeight / 2, k = 900 / w, X = N.slice(0, 3), Y = N.slice(3, 6), Z = N.slice(6, 9), c = v3.sub(C, O), v = (a) => [v3.dot(a, X), v3.dot(a, Y), v3.dot(a, Z)], r = v(Rv), u = v(Up), t = v(c), f = v3.cross(r, u);
      box.style.perspective = d + 'px'; h.style.transform = `matrix3d(${[r[0], -r[1], r[2], 0, -u[0], u[1], -u[2], 0, f[0], -f[1], f[2], 0, t[0] * k, -t[1] * k, t[2] * k + d, 1].map((x) => +x.toFixed(5)).join(',')})`;
    }
  };
};
// Players on parts of the scene that nobody can see are paused, so a scene full of video stays smooth.
let watched = 0;
const rest = (now) => { if (now - watched < 350 || EDIT) return; watched = now; for (const o of scenes) for (const v of $$('video[autoplay]', o.el)) { const r = v.getBoundingClientRect(), on = o.seen && r.bottom > -80 && r.top < innerHeight + 80 && r.right > -80 && r.left < innerWidth + 80 && getComputedStyle(v).visibility !== 'hidden'; if (on && v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else if (!on && !v.paused) v.pause(); } };
const pull = (img, cb) => { if (!img) return; const im = new Image(); if (full(img)) im.setAttribute('data-whole', ''); im.crossOrigin = 'anonymous'; im.onload = () => cb(im); im.src = img.currentSrc || img.src; };
const surface = (w, h) => { const c = D.createElement('canvas'); c.width = w; c.height = h; return { id: 't' + picId++, v: 0, src: c, x: c.getContext('2d', { willReadFrequently: w <= 16 }) }; };
const fill = (x, im, X, Y, w, h) => { if (full(im)) { const k = Math.min(w / im.naturalWidth, h / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; x.drawImage(im, X + (w - a) / 2, Y + (h - b) / 2, a, b); return; } const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), sw = w / k, sh = h / k; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, X, Y, w, h); };
// Dragging sideways moves the page, as it does on the reel.
const pullPage = (o, el, k = 1.6) => { if (EDIT) return; let at = null, far = 0; el.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button || e.target.closest('a,.x-idx,.btns')) return; at = e.clientX; far = 0; }); addEventListener('pointermove', (e) => { if (at === null) return; const d = at - e.clientX; at = e.clientX; far += Math.abs(d); nudge(o, d * k); }); addEventListener('pointerup', () => { at = null; }); el.addEventListener('dragstart', (e) => e.preventDefault()); };
const lines = (h) => { const cs = getComputedStyle(h), t = h.innerText || h.textContent, up = cs.textTransform; return { font: (px) => `${cs.fontWeight} ${px}px ${cs.fontFamily}`, l: (up === 'uppercase' ? t.toUpperCase() : up === 'lowercase' ? t.toLowerCase() : t).split('\n').map((x) => x.trim()).filter(Boolean) }; };

/* The words become a map of distances, which the shader reads as towers. */
const CITY = `uniform sampler2D U;uniform vec2 D;uniform float H,Q,W,J;uniform vec3 X,Y,V,L;uniform float BG;
const float c=.34;
float tx(vec2 p){vec2 q=vec2(.5+p.x/D.x*.5,.5-p.y/D.y*.5),k=clamp(q,0.,1.);return (texture2D(U,k).r-.5)*2.*Q+length((q-k)*2.*D);}
float lo(vec2 p,out float h){vec2 id=floor(p/c),m=(id+.5)*c;float r=h1(id);h=.05+.3*r*r;if(tx(m)<c*.74||r<.1||(abs(m.x)<c&&m.y>0.))h=-1.;vec2 q=abs(p-m);return max(q.x,q.y);}
float tr;float mp(vec3 p){float a=tx(p.xz);vec2 w=vec2(a,p.y-H);float d=min(max(w.x,w.y),0.)+length(max(w,0.));tr=d;if(p.y>.37)return min(d,p.y-.345);float h,q=lo(p.xz,h);if(h>0.){vec2 e=vec2(q-c*.35,p.y-h);d=min(d,min(max(e.x,e.y),0.)+length(max(e,0.)));}tr=d;return min(d,max(c*.5-q,0.)+.012);}
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 s=mix(X,Y,1.-exp(-y*3.2));if(W*F_moon>.3){vec3 m=normalize(vec3(-.45,.32,-1.));s+=vec3(.9,.92,1.)*smoothstep(.9988,.9992,dot(d,m))+.1*pow(max(0.,dot(d,m)),40.);vec2 g=d.xy/max(.2,-d.z)*34.;vec2 i=floor(g);s+=smoothstep(.09,.0,length(fract(g)-.5))*step(.86,h1(i))*W*.8;}return s;}
void main(){vec3 d=ray(),p;float t=0.,h=1.;bool hit=false,tired=true;
if(O.y>H+.1&&d.y<0.)t=max(0.,(H+.06-O.y)/d.y);
for(int i=0;i<170;i++){p=O+d*t;if(p.y<.0){tired=false;break;}h=mp(p);if(h<.0014*(1.+t*.5)){hit=true;tired=false;break;}t+=h*.92;if(t>34.||(p.y>1.7&&d.y>0.)){tired=false;break;}}
vec3 s=sky(d),col=s;float px=t/R.y*2./F,al=BG>.5?0.:1.;if(tired){gl_FragColor=vec4(X,1.);return;} // Too far down a street to follow: the haze takes over.
if(hit||(d.y<0.&&t<34.)){al=1.;if(!hit){t=-O.y/d.y;p=O+d*t;}
 float a=tx(p.xz);bool big=a<.03&&p.y>.001;vec3 n=vec3(0.,1.,0.);
 if(p.y<.002&&!hit){ // the street
  col=V*mix(.86,.34,smoothstep(.1,.6,W));vec2 g=p.xz/c;vec2 e=abs(fract(g+.5)-.5);float lamp=0.;
  for(int k=0;k<2;k++){float ln=k==0?p.z/c:p.x/c,al=k==0?p.x:p.z,row=floor(ln+.5),f=(ln-row)*c,side=sign(f),r=h1(vec2(row,side+float(k)*7.));float on=smoothstep(.006+px,.001,abs(abs(f)-.024));float q=fract(al*(.5+r*.7)*side-T*(.12+.16*r)+r*9.);float car=smoothstep(.93,.985,q)*step(q,.99)*on;col+=(W>.3?1.:.45)*J*car*mix(vec3(1.,.93,.75),mix(C,vec3(1.,.15,.08),.4),step(0.,side*(k==0?1.:-1.)*-d.x*0.+side))*1.6*step(.05,a);lamp+=J*W*.05*exp(-abs(f)*40.);}
  col+=lamp*vec3(1.,.7,.4);if(a<c*1.2)col+=C*W*.22*exp(-max(a,0.)*9.);
 }else{
  vec2 e=vec2(.004,0.);n=normalize(vec3(mp(p+e.xyy)-mp(p-e.xyy),mp(p+e.yxy)-mp(p-e.yxy),mp(p+e.yyx)-mp(p-e.yyx)));
  vec3 base=big?mix(V,C,W>.3?.2:.88):V;
  float roof=smoothstep(.6,.8,n.y);float df=clamp(dot(n,L),0.,1.);
  float u=abs(n.x)>abs(n.z)?p.z:p.x;vec2 wn=vec2(u/.052,p.y/.062);vec2 id=floor(wn),f=fract(wn);float r=h1(id+step(abs(n.z),abs(n.x))*17.);
  float fr=step(.2,f.x)*step(f.x,.78)*step(.22,f.y)*step(f.y,.8),lod=smoothstep(.007,.026,px);
  float lit=F_lights*mix(fr*step(big?.38:.62,r)*(.55+.45*h1(id+3.)),big?.3:.16,lod);
  float ao=mix(.82,.45,smoothstep(.1,.6,W));ao+=(1.-ao)*smoothstep(0.,.35,p.y);col=base*mix(mix(.62,1.08,df),mix(.42,.95,df)*.5,smoothstep(.1,.6,W))*ao;
  if(W<.3)col*=1.-.16*mix(fr,.33,lod)*(1.-roof);
  col+=(1.-roof)*W*lit*mix(vec3(1.,.72,.36),big?mix(C,vec3(1.,.8,.5),.45):vec3(.75,.85,1.),big?.6:step(.9,r))*(big?1.25:.62);
  if(big&&roof>.1){float rim=smoothstep(.035,.008,-a);col=mix(col,mix(C*(W>.3?1.:.96),mix(C,vec3(1.),.55),rim*(W>.3?1.:.5)),roof);}
  else if(roof>.1){vec2 q=fract(p.xz/c*3.)-.5;col*=.8+.35*step(max(abs(q.x),abs(q.y)),.26)*step(.6,h1(floor(p.xz/c*3.)));}
 }
 if(W<.75){float sh=1.,k=.02;for(int i=0;i<22;i++){float m=mp(p+n*.012+L*k);sh=min(sh,7.*tr/k);k+=clamp(m,.015,.12);if(k>1.8||sh<.02)break;}col*=mix(vec3(.5,.54,.66),vec3(1.),clamp(sh,0.,1.));}
 float fog=1.-exp(-max(0.,t-2.)*.085);if(O.y>2.)fog*=.7;col=mix(col,X,clamp(fog,0.,1.));
}
col+=(h1(gl_FragCoord.xy)-.5)*.016;gl_FragColor=vec4(col*al,al);}`;
S.city = (o) => {
  if (!solid(o)) return; const { el } = o, d = el.dataset, cv = $('canvas', el), h = $('.x-ghosted', el), intro = $('.x-intro', el), cap = $('.x-cap', el); let map = null, key = '', D2 = [2, 1], Q = 0.7, half = [1, 1], ink = inks(el), ck = 0;
  // Exact distances to the edge of every letter, inside and out, in two passes over a small grid.
  const far = (f, n, st, off) => { const v = new Int32Array(n), z = new Float64Array(n + 1), g = new Float64Array(n); let k = 0; for (let i = 0; i < n; i++) g[i] = f[off + i * st]; v[0] = 0; z[0] = -1e20; z[1] = 1e20; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = 1e20; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const r = v[k]; f[off + q * st] = (q - r) * (q - r) + g[r]; } };
  const survey = () => {
    if (!h) return; const t = lines(h), k = [t.l.join('/'), t.font(1), D.fonts && D.fonts.status].join(); if (k === key || !t.l.length) return; key = k; map = map || surface(4, 4); const x = map.x; x.font = t.font(100); const ms = t.l.map((s) => x.measureText(s)), wide = Math.max(...ms.map((m) => m.width)), asc = Math.max(...ms.map((m) => m.actualBoundingBoxAscent)), dsc = Math.max(...ms.map((m) => m.actualBoundingBoxDescent)), lh = (asc + dsc) * 1.2, pad = 60, W2 = wide + pad * 2, H2 = lh * t.l.length + pad * 2;
    const s = Math.min(1, Math.sqrt(150000 / (W2 * H2)), 900 / W2), w = Math.round(W2 * s), hh = Math.round(H2 * s), un = 1 / (asc + dsc); map.src.width = w; map.src.height = hh; x.fillStyle = '#000'; x.fillRect(0, 0, w, hh); x.setTransform(s, 0, 0, s, 0, 0); x.fillStyle = '#fff'; x.font = t.font(100); x.textAlign = 'center'; t.l.forEach((q, i) => x.fillText(q, W2 / 2, pad + lh * i + asc + (lh - asc - dsc) / 2)); x.setTransform(1, 0, 0, 1, 0, 0);
    const im = x.getImageData(0, 0, w, hh), n = w * hh, a = new Float64Array(n), b = new Float64Array(n); for (let i = 0; i < n; i++) { const v = im.data[i * 4] / 255; a[i] = v >= 1 ? 0 : v <= 0 ? 1e10 : (0.5 - v > 0 ? (0.5 - v) ** 2 : 0); b[i] = v <= 0 ? 0 : v >= 1 ? 1e10 : (v - 0.5 > 0 ? (v - 0.5) ** 2 : 0); } for (const f of [a, b]) { for (let i = 0; i < w; i++) far(f, hh, w, i); for (let j = 0; j < hh; j++) far(f, w, 1, j * w); }
    for (let i = 0; i < n; i++) { const m = (Math.sqrt(a[i]) - Math.sqrt(b[i])) / s * un; im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = Math.round(clamp(0.5 + m / Q / 2) * 255); } x.putImageData(im, 0, 0); D2 = [W2 * un / 2, H2 * un / 2]; half = [wide * un / 2, lh * t.l.length * un / 2]; map.v++;
  };
  prep(el, 'city', CITY); const n1 = (a, b, t) => v3.mix(a, b, t);
  o.run = (p) => {
    survey(); if (!map) return; if (T - ck > 1) { ink = inks(el); ck = T; } const sky = d.sky, H = +d.tall / 100, asp = cv.clientWidth / Math.max(1, cv.clientHeight), F = 1.7;
    const top = Math.max(half[0] * F / asp, half[1] * F * 1.15) * 1.22 + H, e = ease(clamp((p - 0.12) / 0.72)), roll = clamp(p / 0.3), z0 = half[1] + 3.1 - roll * 1.5;
    // Down the avenue first, then up and over until the streets can be read.
    const lift = Math.pow(e, 1.7), Ob = [P.sx * (0.12 + e * 0.35), lerp(0.13, top, lift), lerp(z0, top * 0.22, e)], Tb = [P.sx * 0.2 * (1 - e), lerp(0.42 + P.sy * -0.1, 0, e), lerp(0, -half[1] * 0.02, e)];
    const C2 = { night: { X: n1([0.05, 0.06, 0.13], ink.E, 0.22), Y: [0.012, 0.016, 0.045], V: [0.17, 0.18, 0.27], W: 1 }, dusk: { X: n1([1, 0.56, 0.36], ink.C, 0.35), Y: n1([0.2, 0.16, 0.38], ink.E, 0.25), V: [0.5, 0.4, 0.48], W: 0.5 }, day: { X: [0.86, 0.91, 0.94], Y: [0.42, 0.64, 0.86], V: [0.86, 0.85, 0.82], W: 0 }, model: { X: [0.93, 0.92, 0.9], Y: [0.86, 0.85, 0.83], V: [0.97, 0.96, 0.94], W: 0 } }[sky];
    view(cv, 'city', CITY, { ...ink, ...C2, O: Ob, N: aim(Ob, Tb, [0, 1 - e, -e]), F, D: D2, H, Q, J: 'cars' in d ? 1 : 0, BG: open(el), L: v3.unit(sky === 'dusk' ? [-0.8, 0.34, 0.3] : [-0.6, 0.85, 0.5]) }, { U: map }, 1500);
    if (intro) intro.style.opacity = EDIT ? 0 : clamp(1 - (p - 0.06) / 0.1); if (cap) { const k = EDIT ? 1 : clamp((p - 0.8) / 0.12); cap.style.opacity = k; cap.style.visibility = k ? '' : 'hidden'; }
  };
};

const PLANET = `uniform vec3 V;uniform mat3 G;uniform float J,H,Q,BG,ST;uniform vec2 X;
float n3(vec3 p){float k=floor(p.z),f=fract(p.z);f=f*f*(3.-2.*f);return mix(ns(p.xy+k*17.3),ns(p.xy+(k+1.)*17.3),f);}
float f3(vec3 p){return n3(p)*.55+n3(p*2.1+4.)*.28+n3(p*4.3+9.)*.17;}
float land(vec3 d){float f=f3(d*1.9+J*3.7+9.)-H;return f<0.?0.:min(1.,f*3.4);}
float step2(float l){float k=l*7.;return l<=0.?0.:(floor(k)+smoothstep(0.,.18,fract(k)))/7.;}
vec2 sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;if(h<0.)return vec2(-1.);h=sqrt(h);return vec2(-b-h,-b+h);}
void main(){vec2 uv=(gl_FragCoord.xy-.5*R)/R.y*2.-X;vec3 d=normalize(vec3(uv,-F));vec3 o=O;float al=BG>.5?0.:1.;vec3 col=A*al;
 if(ST>.5&&BG<.5){vec2 g=(uv+vec2(T*.002,0.))*13.;for(int i=0;i<2;i++){vec2 k=floor(g);float r=h1(k+float(i)*9.);col=mix(col,B,smoothstep(.07,.0,length(fract(g)-.5-(vec2(h1(k+2.),h1(k+5.))-.5)*.6))*step(.8,r)*(.35+.4*sin(T+r*60.)));g=g*1.7+3.;}}
 float b=dot(o,d);float m=sqrt(max(0.,dot(o,o)-b*b));vec3 cl=normalize(o-d*b);float day0=F_glow*smoothstep(-.5,.7,dot(cl,V));if(b<0.)col+=mix(E,B,.35)*exp(-max(0.,m-1.)*9.)*.55*day0*step(1.,m+.2);al=max(al,max(col.r,max(col.g,col.b))*step(.5,BG)+al*(1.-BG));
 vec2 s=sph(o,d,1.13);if(s.x>0.){vec2 q=sph(o,d,1.);float t0=s.x,t1=q.x>0.?q.x:s.y,dt=(t1-t0)/44.,t=t0,h=0.;bool hit=q.x>0.;float th=t1;vec3 p;
  for(int i=0;i<44;i++){p=o+d*t;h=step2(land(G*normalize(p)))*.13;if(length(p)-1.<h){hit=true;th=t;break;}t+=dt;}
  if(hit){al=1.;if(th<t1){float a=th-dt,c=th;for(int i=0;i<5;i++){float k=(a+c)*.5;p=o+d*k;if(length(p)-1.<step2(land(G*normalize(p)))*.13)c=k;else a=k;}th=c;}
   p=o+d*th;vec3 n=normalize(p),w=G*n;float l=land(w),lv=step2(l);float day=smoothstep(-.18,.32,dot(n,V)),df=max(0.,dot(n,V));vec3 k;
   if(l<=0.){float sh=smoothstep(.0,.05,H-f3(w*1.9+J*3.7+9.));k=mix(mix(E,B,.45),E,smoothstep(0.,1.,sh));float wv=n3(w*30.+T*.35);k+=.09*step(.66,wv)*(1.-sh*.4);vec3 hv=normalize(V-d);k+=vec3(1.)*pow(max(0.,dot(n,hv)),50.)*.45;}
   else{float r=floor(l*7.)/6.;k=mix(C,mix(C,B,.72),clamp(r*1.05,0.,1.));k*=.9+.2*n3(w*22.);vec3 e=V-n*dot(n,V);float up=step2(land(normalize(w+G*e*.045)));k*=1.-.42*clamp((up-lv)*7.,0.,1.);if(fract(l*7.)<.18&&l*7.>1.)k*=.72;}
   k*=mix(.13,1.,day)*(.55+.55*df);k=mix(k,k*vec3(1.25,.8,.62),smoothstep(.35,.0,abs(dot(n,V)-.06))*.7);
   if(l>.0){vec3 z=w*34.;vec3 id=floor(z);float tn=F_towns*step(.8,h1(id.xy+id.z*3.7))*step(.5,n3(w*5.+20.));k+=vec3(1.,.74,.38)*tn*smoothstep(.34,.1,length(fract(z)-.5))*(1.-day)*1.5;}
   col=k+mix(E,B,.5)*pow(1.-max(0.,-dot(n,d)),3.)*.5*day0;}}
 if(Q>.5){vec2 c=sph(o,d,1.2);if(c.x>0.&&(m>1.||true)){vec3 p=normalize(o+d*c.x),w=G*p;w.xz=mat2(cos(T*.02),-sin(T*.02),sin(T*.02),cos(T*.02))*w.xz;float f=f3(w*2.6+40.);float a=smoothstep(.585,.6,f);float lt=smoothstep(-.2,.5,dot(p,V));vec3 k=mix(mix(E,A,.5),mix(vec3(1.),B,.3),lt)*(f>.655?1.:.93);float ca=a*.94*smoothstep(1.,.75,m/1.2*.99);col=mix(col,k,ca);al=mix(al,1.,ca);}}
 gl_FragColor=vec4(col,al);}`;
S.planet = (o) => {
  if (!solid(o)) return; const { el } = o, d = el.dataset, n = +d.n, cv = $('canvas', el), pins = $$('.x-pin', el), pl = $$('.x-plc', el), first = $('.x-lead0', el), big = el.classList.contains('xe-big'); let ink = inks(el), ck = 0, near = 0; prep(el, 'planet', PLANET);
  const spot = pins.map((_, i) => ({ lon: i * 2.39996, lat: Math.sin(i * 1.9 + 0.6) * 0.42 })), to = (i) => (i + 0.7) / n; pins.forEach((b, i) => b.addEventListener('click', () => jump(o, to(i)))); pullPage(o, $('.x-stg', el), 2);
  o.run = (p) => {
    if (T - ck > 1) { ink = inks(el); ck = T; } const a = p * n - 0.7, i = Math.max(0, Math.min(n - 1, Math.floor(a))), f = a < 0 ? 0 : ease(clamp((a - i - 0.2) / 0.6)), on = a < -0.36 ? -1 : Math.min(n - 1, Math.max(0, Math.round(a))), intro = clamp(-a / 0.7), s0 = spot[i], s1 = spot[Math.min(n - 1, i + 1)];
    near = lerp(near, on < 0 ? 0 : 1, 0.05); if (EDIT) near = 0; const W2 = cv.clientWidth, H2 = cv.clientHeight, phone = W2 < 721, lon = lerp(s0.lon, s1.lon, f) - intro * 1.5 + P.sx * 0.22, lat = lerp(s0.lat, s1.lat, f) * (1 - intro) + P.sy * 0.12;
    // World to view: turn the place to face the camera, then tip it up or down.
    const cl = Math.cos(lon), sl = Math.sin(lon), ct = Math.cos(lat), st = Math.sin(lat), G = [cl, 0, -sl, -st * sl, ct, -st * cl, ct * sl, st, ct * cl];
    const F = 2, dist = phone ? 5.6 : big ? 2.75 : 4.1 - near * 0.5, X = phone ? [0, 0.42] : big ? [0, -0.85] : [(W2 / H2) * 0.4, 0], ta = [0, 0, dist];
    view(cv, 'planet', PLANET, { ...ink, O: ta, F, X, G, V: v3.unit([-0.55, 0.42, 0.72]), J: +d.seed, H: 0.3 + d.sea / 100 * 0.32, Q: 'clouds' in d ? 1 : 0, ST: 'stars' in d ? 1 : 0, BG: open(el) }, null);
    const scr = (v) => { const z = dist - v[2]; return [W2 / 2 + (v[0] / z * F + X[0]) * H2 / 2, H2 / 2 - (v[1] / z * F + X[1]) * H2 / 2]; };
    pins.forEach((b, k) => { const q = spot[k], w = [Math.cos(q.lat) * Math.sin(q.lon), Math.sin(q.lat), Math.cos(q.lat) * Math.cos(q.lon)], v = [0, 1, 2].map((c) => G[c * 3] * w[0] + G[c * 3 + 1] * w[1] + G[c * 3 + 2] * w[2]), A = scr(v.map((x) => x * 1.05)), B = scr(v.map((x) => x * 1.42)), vis = v[2] > 0.16; b.style.visibility = vis ? '' : 'hidden'; if (!vis) return; const half = Math.min(90, W2 * 0.17), dx = clamp(B[0], Math.min(half, A[0]), Math.max(W2 - half, A[0])) - A[0], dy = B[1] - A[1] - 26; b.style.transform = `translate(${A[0]}px,${A[1]}px)`; b.style.setProperty('--len', Math.hypot(dx, dy) + 'px'); b.style.setProperty('--ang', Math.atan2(dx, -dy) + 'rad'); b.style.setProperty('--dx', dx + 'px'); b.style.setProperty('--dy', dy + 'px'); b.classList.toggle('on', k === on); });
    first.classList.toggle('on', on < 0 || EDIT); pl.forEach((x, k) => x.classList.toggle('on', k === on && !EDIT));
  };
};

// Numbers on standing stones. The towers are exact boxes and cylinders rather than a marched field, so their edges hold still.
const MONUMENTS = `uniform sampler2D U;uniform vec4 P4[8],K4[8],T4[8];uniform float J,Q,BG;uniform vec3 SUN;uniform float FL;const float HW=.62;
float gI;vec3 gN,gL;
vec2 hitBox(vec3 o,vec3 d,float h,out vec3 n){vec3 b=vec3(HW,h*.5,HW*.8),m=1./(abs(d)+1e-6)*(step(0.,d)*2.-1.),q=m*(o-vec3(0.,h*.5,0.)),k=abs(m)*b,a=-q-k,c=-q+k;float x=max(max(a.x,a.y),a.z),y=min(min(c.x,c.y),c.z);n=-(step(0.,d)*2.-1.)*step(a.yzx,a.xyz)*step(a.zxy,a.xyz);return vec2(x,y);}
vec2 hitCyl(vec3 o,vec3 d,float h,out vec3 n){float a=max(dot(d.xz,d.xz),1e-6),b=dot(o.xz,d.xz),c=dot(o.xz,o.xz)-HW*HW,q=b*b-a*c;n=vec3(0.,1.,0.);if(q<0.)return vec2(1.,-1.);q=sqrt(q);float dy=abs(d.y)<1e-5?1e-5:d.y,t1=-o.y/dy,t2=(h-o.y)/dy,x=(-b-q)/a,y=(-b+q)/a,lo=min(t1,t2),hi=max(t1,t2);if(x>lo)n=vec3((o.xz+d.xz*x)/HW,0.).xzy;else n=vec3(0.,dy<0.?1.:-1.,0.);return vec2(max(x,lo),min(y,hi));}
float trace(vec3 o,vec3 d){float t=1e5;gI=-1.;for(int i=0;i<8;i++){if(float(i)>=J)break;vec4 p=P4[i];if(p.z<.004)continue;float c=cos(p.w),s=sin(p.w);vec3 a=o-vec3(p.x,0.,p.y);a.xz=vec2(c*a.x-s*a.z,s*a.x+c*a.z);vec3 e=d;e.xz=vec2(c*d.x-s*d.z,s*d.x+c*d.z);vec3 n;vec2 h=Q>.5?hitCyl(a,e,p.z,n):hitBox(a,e,p.z,n);if(h.x<h.y&&h.x>.001&&h.x<t){t=h.x;gI=float(i);gN=n;gL=a+e*h.x;}}return t;}
// How much light reaches a point: soft where a ray only grazes the edge of a tower.
float light(vec3 o,vec3 d,float me){float r=1.;for(int i=0;i<8;i++){if(float(i)>=J)break;if(float(i)==me)continue;vec4 p=P4[i];float c=cos(p.w),s=sin(p.w);vec3 a=o-vec3(p.x,0.,p.y);a.xz=vec2(c*a.x-s*a.z,s*a.x+c*a.z);vec3 e=d;e.xz=vec2(c*d.x-s*d.z,s*d.x+c*d.z);vec3 n;vec2 h=Q>.5?hitCyl(a,e,p.z,n):hitBox(a,e,p.z,n);if(h.y>max(h.x,0.))r*=1.-smoothstep(0.,.42,h.y-max(h.x,0.));}return r;}
float near(vec3 p){float r=1.;for(int i=0;i<8;i++){if(float(i)>=J)break;vec4 q=P4[i];float c=cos(q.w),s=sin(q.w);vec2 a=p.xz-q.xy;a=vec2(c*a.x-s*a.y,s*a.x+c*a.y);vec2 e=abs(a)-vec2(HW,HW*.8);float d=Q>.5?length(a)-HW:length(max(e,0.));r*=1.-.5*exp(-max(d,0.)*5.)*min(1.,q.z*2.);}return r;}
vec3 face(float px){vec4 k=vec4(0.),x=vec4(0.),p=vec4(0.);for(int i=0;i<8;i++)if(float(i)==gI){k=K4[i];x=T4[i];p=P4[i];}
 vec3 l=gL,n=gN;float c=cos(p.w),s=sin(p.w);vec3 w=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);vec3 q=vec3(c*l.x+s*l.z+p.x,l.y,-s*l.x+c*l.z+p.y);
 float sh=mix(1.,light(q+w*.002,SUN,gI),F_shadows),df=max(0.,dot(w,SUN));bool solid=FL<.5;vec3 b=solid?(n.y>.5?mix(k.rgb,vec3(1.),.2):(Q>.5||n.z>.5)?k.rgb:k.rgb*.74):k.rgb*(.52+.62*df*sh);if(solid&&Q>.5&&n.y<.5)b*=1.-.3*smoothstep(.35,1.,abs(l.x)/HW);
 vec2 u;bool f;float sz;if(Q>.5){float a=atan(l.x,l.z);u=vec2(a/1.12,0.);sz=HW*2.24;f=abs(a)<1.12&&n.y<.5;}else{u=vec2(l.x/HW,0.);sz=HW*2.;f=n.z>.5;}
 float v=(p.z-l.y)/sz;if(f&&v<1.){vec2 g=vec2((mod(gI,4.)+.5+u.x*.496)/4.,1.-(floor(gI/4.)+.004+v*.992)/2.);vec2 m=texture2D(U,g).rg;b=mix(b,solid?x.rgb:x.rgb*(.72+.42*df*sh),clamp(m.r+m.g,0.,1.));}
 if(!f&&n.y<.5){float y=fract((p.z-l.y)/.25),e=smoothstep(.05+px*4.,.05,abs(y-.5));if(!solid)b*=1.-.2*e*step(Q>.5?-2.:abs(l.z),HW*.45);}
 float ed=Q>.5?min(p.z-l.y,9.):n.y>.5?min(HW-abs(l.x),HW*.8-abs(l.z)):min(p.z-l.y,n.z>.5?HW-abs(l.x):HW*.8-abs(l.z));if(!solid)b=(b+.16*smoothstep(.022+px,.004,ed)*(n.y>.5?.5:1.))*mix(.66,1.,smoothstep(0.,.55,l.y));
 return mix(A,b,k.a);}
vec3 back(vec3 d){return FL<.5?A:mix(mix(A,E,.1),mix(A,B,.07),smoothstep(-.1,.7,d.y));}
void main(){vec3 d=ray();float t=trace(O,d),g=d.y<-1e-4?-O.y/d.y:1e6;vec3 far=back(d);float al=1.;vec3 c;
 if(t<1e4&&t<g){c=face(t/R.y*2./F);if(FL>.5)c=mix(c,far,(1.-exp(-max(0.,t-6.)*.045))*(1.-BG));}
 else if(g<200.){vec3 p=O+d*g;float sh=mix(1.,light(p+vec3(0.,.001,0.),SUN,-1.),F_shadows),ao=mix(1.,near(p),F_shadows);if(FL<.5){sh=1.-(1.-sh)*.45;ao=1.-(1.-ao)*.4;}vec3 f=FL<.5?A:mix(A,B,.06)*(1.+.1*exp(-dot(p.xz-O.xz,p.xz-O.xz)*.02));f*=mix(.62,1.,sh)*ao;float w=0.;vec3 r=vec3(0.);
  if(FL>1.5){vec3 e=reflect(d,vec3(0.,1.,0.));float q=trace(p+vec3(0.,.002,0.),e);if(q<1e4){r=face(.004);w=(.16+.5*pow(1.-abs(d.y),4.))*exp(-gL.y*.75);}}
  float z=exp(-max(0.,g-7.)*.075);c=mix(f,r,w);if(BG>.5){float a=(1.-mix(.62,1.,sh)*ao)*.75;al=(1.-(1.-a)*(1.-w))*z;c=r*w*z;}else c=mix(far,c,z);}
 else{c=far;if(BG>.5){c=vec3(0.);al=0.;}}
 gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)*.012*al*step(.5,FL),al);}`;
S.monuments = (o) => {
  const { el } = o, d = el.dataset, cv = $('canvas', el), at = $$('.x-stt', el), n = at.length, first = $('.x-lead0', el), val = at.map((x) => $('.h1', x)), lab = at.map((x) => $('.h3', x)); if (!solid(o)) return;
  prep(el, 'monuments', MONUMENTS); const face = surface(2048, 1024), ring = d.kind === 'ring', round = d.kind === 'columns', over = has(el, 'over') || EDIT, focus = has(el, 'focus') && !EDIT, rise = has(el, 'rise'), count = has(el, 'count') && !EDIT; let ink = inks(el), ck = -9, key = '', drawn = -9, Pv = null, nums = [], hs = [];
  const words = (x) => (x ? (x.innerText || x.textContent).replace(/\s+/g, ' ').trim() : '');
  const wrap = (x, t, w) => { const l = []; for (const q of t.split(' ')) { const k = l.length ? l[l.length - 1] + ' ' + q : q; if (l.length && x.measureText(k).width <= w) l[l.length - 1] = k; else l.push(q); } return l; };
  const paint = (now) => {
    const x = face.x; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024); x.textAlign = round ? 'center' : 'left'; x.fillStyle = '#f00';
    nums.forEach((q, i) => {
      const X = (i % 4) * 512, Y = Math.floor(i / 4) * 512, big = val[i] && lines(val[i]), sm = lab[i] ? lines(lab[i]) : big, M = round ? 92 : 44, W2 = 512 - M * 2, X0 = round ? X + 256 : X + M, Y0 = Y + 44; let t = now[i]; if (!big) return; if (getComputedStyle(val[i]).textTransform === 'uppercase') t = t.toUpperCase();
      // Sized for the final number, so nothing shifts while it counts.
      x.font = big.font(200); const px = Math.min(210, 200 * W2 / Math.max(1, x.measureText(q.s).width)); x.font = big.font(px); x.textBaseline = 'alphabetic'; x.fillText(t, X0, Y0 + 170, W2);
      let lt = words(lab[i]); if (!lt) return; if (getComputedStyle(lab[i]).textTransform === 'uppercase') lt = lt.toUpperCase(); let s = 58, l; do { x.font = sm.font(s); l = wrap(x, lt, W2); s -= 4; } while ((l.length > 3 || l.some((y) => x.measureText(y).width > W2)) && s > 26); l.slice(0, 4).forEach((y, k) => x.fillText(y, X0, Y0 + 170 + (s + 4) * (1.35 + k * 1.14), W2));
    }); face.v++;
  };
  const R2 = Math.max(1.5, n * 1.75 / 6.283), place = (i) => { if (ring) { const a = i / n * 6.2832; return [Math.sin(a) * R2, Math.cos(a) * R2, a]; } return [(i - (n - 1) / 2) * 1.72, n > 1 ? (i % 2 ? -0.38 : 0.3) : 0, 0]; }, pos = at.map((_, i) => place(i));
  const text = () => { nums = val.map((x) => reading(words(x))); const mx = Math.max(...nums.map((q) => (q.v > 0 ? q.v : 0))) || 1; hs = nums.map((q, i) => ('byval' in d && Number.isFinite(q.v) ? 1.5 + 1.75 * Math.sqrt(Math.max(0, q.v) / mx) : 1.9 + 0.55 * Math.sin(i * 2.1 + 1)) * (0.45 + 0.55 * d.tall / 100)).map((h) => Math.max(1.42, h)); };
  o.run = (p, dt) => {
    if (T - ck > 1) { ink = inks(el); ck = T; text(); Pv = at.map((x) => { const s = getComputedStyle(x); return [rgb(s.getPropertyValue('--k')), rgb(s.getPropertyValue('--t'))]; }); }
    const end = over ? 1.05 : 0, u = p * (n - 0.1 + 0.75 + end) - 1.15, k = clamp(Math.round(u), 0, n - 1), all = EDIT ? 1 : over ? ease(clamp((u - (n - 1) - 0.42) / 0.62)) : 0, intro = EDIT ? 0 : ease(clamp((-0.12 - u) / 0.62)), asp = cv.clientWidth / Math.max(1, cv.clientHeight), tall = asp < 1;
    const up = (i) => (EDIT || !rise ? 1 : Math.max(0.035, ease(clamp((u - i + 0.98) / 0.7)))), done = (i) => (count ? 1 - Math.pow(1 - clamp((u - i + 0.62) / 0.5), 3) : 1);
    const now = nums.map((q, i) => (q.say ? (done(i) >= 1 ? q.s : q.say(done(i))) : q.s)), look = now.join('|') + lab.map(words).join('|') + (D.fonts && D.fonts.status) + (val[0] ? getComputedStyle(val[0]).fontFamily : ''); if (look !== key && (T - drawn > 0.045 || EDIT)) { key = look; drawn = T; paint(now); }
    const H = hs.map((h, i) => h * up(i)), a4 = new Float32Array(32), k4 = new Float32Array(32), t4 = new Float32Array(32); pos.forEach((q, i) => { a4.set([q[0], q[1], H[i], q[2]], i * 4); k4.set([...Pv[i][0], focus ? lerp(0.2 + 0.8 * clamp(1.45 - Math.abs(u - i) * 1.9), 1, Math.max(all, intro)) : 1], i * 4); t4.set([...Pv[i][1], 1], i * 4); });
    // Stand in front of a tower at the height of its number, a little to one side, then move on to the next.
    const F = 1.75, dist = tall ? 3.1 / Math.max(0.42, asp) * 0.62 : 3.35, stand = (i) => { const q = pos[i], a = q[2] + (ring ? 0.2 : i % 2 ? -0.3 : 0.3), y = Math.max(0.85, hs[i] - 0.62), sx = tall ? 0 : ring ? 0 : 0.0; return { t: [q[0] + sx, y - (tall ? 0.42 : 0.12), q[1]], a, r: dist, e: y + 0.18 }; };
    const f = clamp(u, 0, n - 1), i0 = Math.floor(f), g = ease(clamp((f - i0 - 0.22) / 0.56)), A0 = stand(i0), B0 = stand(Math.min(n - 1, i0 + 1)), mixv = (a, b, t) => ({ t: v3.mix(a.t, b.t, t), a: lerp(a.a, b.a, t), r: lerp(a.r, b.r, t), e: lerp(a.e, b.e, t) }); let c = mixv(A0, B0, g); c.r += Math.sin(g * Math.PI) * (ring ? 0.5 : 0.7);
    const span = ring ? R2 * 2 + 1.6 : n * 1.72 + 0.6, hi = Math.max(...hs), fit = Math.max(span / 2 * F / Math.max(0.3, asp) * (ring ? 1.12 : tall ? 0.74 : 1.02), hi * F * (ring ? 0.7 : 0.95)) + (ring ? 1 : 1.6), spin = (o.spin = ring && all && !EDIT ? (o.spin || 0) + dt * 0.07 * all : 0);
    const whole = { t: [0, hi * (EDIT ? 0.2 : 0.34), 0], a: ring ? pos[n - 1][2] + 0.5 + spin : tall ? 0.62 : 0.24, r: fit, e: ring ? hi + fit * 0.42 : hi * 0.8 + fit * (tall ? 0.34 : 0.16) }, open2 = { t: [ring ? 0 : pos[0][0] + (tall ? 0.4 : 1.6), 1.35, 0], a: ring ? 0.25 : -0.5, r: Math.max(6.4, tall ? 9 : 0), e: 0.55 };
    if (all) c = mixv(c, whole, all); if (intro) c = mixv(c, open2, intro);
    const an = c.a + P.sx * 0.16, Ob = [c.t[0] + Math.sin(an) * c.r, Math.max(0.12, c.e - P.sy * 0.28), c.t[2] + Math.cos(an) * c.r];
    view(cv, 'monuments', MONUMENTS, { ...ink, O: Ob, N: aim(Ob, c.t), F, J: n, Q: round ? 1 : 0, FL: { solid: 0, shaded: 1, polished: 2 }[d.floor] || 0, SUN: ((b) => v3.unit([Math.sin(b) * 0.7, 0.72, Math.cos(b) * 0.7]))(ring ? an - 0.75 : -0.72), BG: open(el), 'P4[0]': { n: 4, a: a4 }, 'K4[0]': { n: 4, a: k4 }, 'T4[0]': { n: 4, a: t4 } }, { U: face }, 1700);
    if (EDIT) return; const l0 = clamp((-0.18 - u) / 0.3); first.style.opacity = l0; first.style.visibility = l0 ? '' : 'hidden'; at.forEach((x, i) => x.classList.toggle('on', i === k && Math.abs(u - i) < 0.36 && !all && !intro));
  };
};

// "$4.2M" counts from $0.0M, "1,200+" from 0+. Words stay as they are.
const reading = (s) => { const m = /-?\d[\d,]*(?:\.\d+)?/.exec(s); if (!m) return { s, v: NaN }; const t = m[0].replace(/,/g, ''), dp = (t.split('.')[1] || '').length; return { s, v: +t, say: (k) => s.slice(0, m.index) + (+t * k).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp, useGrouping: m[0].includes(',') }) + s.slice(m.index + m[0].length) }; };
S.figures = (o) => {
  const { el } = o; if (EDIT && !thumb) return; el.classList.add('x-go2'); const n = +el.dataset.n, kind = el.dataset.kind, it = $$('.x-fg', el), dots = $$('.x-fp2 i', el), stg = $('.x-stg', el), box = $('.x-fgs', el), count = has(el, 'count') && !thumb, draw = has(el, 'draw');
  const num = it.map((x) => { const e = $('.x-fnum', x); return e && { e, html: e.innerHTML, r: reading(e.textContent), done: true }; }), focus = has(el, 'focus'); let was = '';
  // Charts draw and numbers count by the clock, from the moment their stat lights up, so none of it is over before anybody sees it.
  const drawn = it.map(() => 0);
  o.run = (p, dt) => {
    const at = Math.min(n - 0.001, p * n), i = Math.floor(at), q = at - i, vh = stg.clientHeight, here = thumb || (o.rect.top < innerHeight * 0.55 && o.rect.bottom > innerHeight * 0.45);
    it.forEach((x, k) => {
      // e: how far in it has come. d: how much of its chart is drawn. m: how close it is to being the one in the middle.
      const a = at - k, fl = el.classList.contains('flood') || kind === 'cards', e = k ? ease(clamp(fl ? (a + 0.2) / 0.32 : (a + 0.05) / 0.16)) : 1, out = k < n - 1 ? ease(clamp(fl ? (a - 0.8) / 0.32 : (a - 0.85) / 0.15)) : 0, d = (drawn[k] = thumb ? 1 : a < -0.12 || (!k && o.rect.top > innerHeight) ? 0 : a >= 0.02 && here ? Math.min(1, drawn[k] + dt / 1.5) : drawn[k]), on = Math.min(e, 1 - out);
      x.style.setProperty('--e', e.toFixed(4)); x.style.setProperty('--q', out.toFixed(4)); x.style.setProperty('--on', (focus || kind === 'stage' ? on : kind === 'wheel' ? on : 1).toFixed(3)); x.style.setProperty('--det', on.toFixed(3)); x.style.setProperty('--d', draw ? (1 - Math.pow(1 - d, 3)).toFixed(4) : 1); x.classList.toggle('on', on > 0.5); x.classList.toggle('drawn', d >= 1); if (kind === 'stage') x.style.visibility = e <= 0 || out >= 1 ? 'hidden' : '';
      if (kind === 'wheel') { const g = clamp(at - 0.5, 0, n - 1), f0 = Math.floor(g), t = f0 + ease(clamp((g - f0 - 0.36) / 0.28)), w = (k - t) * 24, v = x.firstChild; v.style.transform = `translateY(-50%) rotateX(${-w}deg)`; v.style.visibility = w < (stg.clientWidth < 721 ? 18 : 80) && w > -80 ? '' : 'hidden'; }
      const c = num[k]; if (!c || !c.r.say || !count) return; const full = d >= 1; if (full && !c.done) { c.e.innerHTML = c.html; c.done = true; } else if (!full && a > -0.05) { const s = c.r.say(1 - Math.pow(1 - d, 3)); if (c.e.textContent !== s) c.e.textContent = s; c.done = false; }
    });
    // A list or a wall taller than the screen slides so that the lit one stays in view.
    if (kind === 'list' || kind === 'cards') { const over = box.scrollHeight - (vh - box.offsetTop - 40); const x = it[i], y = it[Math.min(n - 1, i + 1)], mid = (z) => z.offsetTop + z.offsetHeight / 2, m = lerp(mid(x), mid(y), ease(clamp((q - 0.8) / 0.2))); const y0 = over > 0 ? clamp(m - (vh - box.offsetTop) * 0.45, 0, over) : 0; box.style.transform = y0 ? `translateY(${-y0}px)` : ''; box.style.clipPath = y0 ? `inset(${y0 - 6}px -60px -999px -60px)` : ''; }
    if (el.classList.contains('flood')) { const nx = it[i + 1], hd = getComputedStyle(at - i > 0.98 && nx ? nx : it[i]).getPropertyValue('--t'); if (hd !== o.hd) { o.hd = hd; el.style.setProperty('--hd', hd); } }
    const key = i + ''; if (key !== was) { was = key; dots.forEach((x, k) => x.classList.toggle('on', k === i)); }
  };
};

// Graphs are projected here and painted flat, so every line and bar is the palette color to the digit.
S.graph = (o) => {
  const { el } = o, d = el.dataset, g = JSON.parse(d.g), cv = $('canvas', el), stg = $('.x-stg', el), first = $('.x-lead0', el), n = +d.n, kind = d.kind, bars = kind.startsWith('bars'), flatG = kind === 'flat' || kind === 'bars', L = g.l, over = has(el, 'over') || EDIT, focus = has(el, 'focus') && !EDIT; let ink = inks(el), ck = -9, fam = '';
  const all = L.flatMap((l) => l.v), zero = 'zero' in d || bars, lo0 = Math.min(...all, ...(zero ? [0] : [])), hi0 = Math.max(...all, ...(zero ? [0] : [])), step = (() => { const r = (hi0 - lo0 || 1) / 4, m = 10 ** Math.floor(Math.log10(r)); return [1, 2, 2.5, 5, 10].find((k) => k * m >= r * 0.999) * m; })(), lo = Math.floor(lo0 / step + 1e-9) * step, hi = Math.ceil(hi0 / step - 1e-9) * step || step, ticks = []; for (let v = lo; v <= hi + step * 0.01; v += step) ticks.push(v);
  const DX = clamp(9 / (n - 1), 0.42, 1.7), WW = (n - 1) * DX, HH = 2.3, Y = (v) => (v - lo) / (hi - lo) * HH, base = Y(clamp(0, lo, hi)), DZ = 0.62, order = L.map((l, j) => [l.v.reduce((a, b) => a + b, 0) / l.v.length, j]).sort((a, b) => a[0] - b[0]), depth = L.map((_, j) => order.findIndex((q) => q[1] === j) * -DZ), rgbs = L.map((l) => rgb(l.k));
  const say = (v, dp = g.dp) => (v < 0 ? '-' : '') + g.b + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }) + g.a, tdp = Math.min(3, (String(+step.toFixed(6)).split('.')[1] || '').length);
  // Curves pass through every point and never swing past one, so the line does not claim values nobody gave.
  const slope = L.map((l) => { const v = l.v, m = v.length, s = v.slice(1).map((x, i) => x - v[i]); return v.map((_, i) => { if (!i) return s[0]; if (i === m - 1) return s[m - 2]; return s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]); }); });
  const val = (j, x) => { const v = L[j].v, m = v.length - 1; x = clamp(x, 0, m); const i = Math.min(m - 1, Math.floor(x)), t = x - i; if (!('smooth' in d)) return lerp(v[i], v[i + 1], t); const a = slope[j][i], b = slope[j][i + 1], t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * a + (3 * t2 - 2 * t3) * v[i + 1] + (t3 - t2) * b; };
  const panel = D.createElement('div'); panel.className = 'x-gv' + (L.length > 1 ? ' many' : ''); panel.setAttribute('aria-hidden', 'true'); panel.innerHTML = '<p class="x-gx h3"></p>' + L.map(() => '<p class="x-gr"><i></i><b class="h1"></b><span></span></p>').join('') + '<p class="x-gn lead"></p>'; if (!EDIT) stg.append(panel);
  const px = $('.x-gx', panel), pr = $$('.x-gr', panel), pn = $('.x-gn', panel); L.forEach((l, j) => { pr[j].style.setProperty('--k', l.k); $('span', pr[j]).textContent = l.t; }); if (L.length < 2 && !L[0].t) $('span', pr[0]).remove();
  o.run = (p) => {
    if (T - ck > 1) { ink = inks(el); ck = T; fam = getComputedStyle(stg).fontFamily; } const [w, h, dpr] = size(cv, quality < 0.5 ? 0.75 : 1), c = cv.getContext('2d'), W2 = w / dpr, H2 = h / dpr, phone = W2 < 721; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W2, H2); c.lineJoin = c.lineCap = 'round';
    const tail = over ? 1 : 0.3, u = EDIT ? n : p * (n - 1 + 0.75 + tail) - 0.75, all1 = EDIT ? 1 : over ? ease(clamp((u - (n - 1) - 0.35) / 0.5)) : 0, intro = EDIT ? 0 : ease(clamp(-(u + 0.1) / 0.5)), f = clamp(u, 0, n - 1), i0 = Math.min(n - 2, Math.floor(f)), at = i0 + ease(clamp((f - i0 - 0.24) / 0.52)), near = Math.round(at), here = 1 - clamp(Math.abs(at - near) / 0.3), grown = EDIT ? n - 1 : at, start = EDIT ? 1 : clamp((u + 0.42) / 0.42);
    const css = (v, a = 1) => `rgba(${v.map((q) => Math.round(clamp(q) * 255))},${a})`, dim = (v, k) => v3.mix(ink.A, v, k), F = 2.1;
    // Flat graphs are seen straight on and whole. The others are followed from close by, then seen whole from a little to one side.
    let O, t, F2 = F, cx, cy; const asp = W2 / H2;
    if (flatG) { const room = phone ? { x: 0.5, y: 0.66, w: 0.8, h: 0.34 } : { x: 0.655, y: 0.52, w: 0.5, h: 0.52 }, wide1 = phone ? { ...room, y: 0.55, h: 0.42 } : { x: L.length > 1 && !bars ? 0.47 : 0.5, y: 0.54, w: L.length > 1 && !bars ? 0.74 : 0.8, h: 0.56 }, r = Object.fromEntries(Object.keys(room).map((k) => [k, lerp(room[k], wide1[k], all1)])); o.fit = { x: W2 * (r.x - r.w / 2), y: H2 * (r.y + r.h / 2), kx: W2 * r.w / (WW + (bars ? DX : 0)), ky: H2 * r.h / HH }; c.font = `${phone ? 12 : 14}px ${fam}`; const need = has(el, 'grid') ? Math.max(c.measureText(say(ticks[0], tdp)).width, c.measureText(say(ticks[ticks.length - 1], tdp)).width) + 20 : 0; if (o.fit.x < need) { o.fit.kx *= (W2 * r.w - need + o.fit.x) / (W2 * r.w); o.fit.x = need; } }
    else { const z = (L.length - 1) * -DZ / 2, mean = L.reduce((a, l, j) => a + Y(val(j, at)), 0) / L.length, dist = phone ? 5.6 : 4.6, a = -0.42 + P.sx * 0.1, tx = at * DX, whole = Math.max((WW + 1.6) / 2 * F / Math.max(0.36, asp) * (phone ? 0.82 : 1.06), HH * F * 1.02) + 1, b = lerp(a, phone ? -0.62 : -0.34 + P.sx * 0.1, all1), rr = lerp(dist + intro * 1.5, whole, all1); t = v3.mix([tx, mean * 0.55 + 0.5, z], [WW / 2, HH * 0.46, z], all1); O = [t[0] + Math.sin(b) * rr, t[1] + lerp(0.85, whole * 0.2, all1) - P.sy * 0.25, t[2] + Math.cos(b) * rr]; }
    cx = W2 * lerp(phone ? 0.5 : 0.63, 0.5, all1); cy = H2 * lerp(phone ? 0.64 : 0.52, phone ? 0.5 : 0.52, all1); const N = O && aim(O, t), X = N && N.slice(0, 3), U = N && N.slice(3, 6), Z = N && N.slice(6, 9);
    const pr3 = (x, y, z = 0) => { if (flatG) return [o.fit.x + (x + (bars ? DX / 2 : 0)) * o.fit.kx, o.fit.y - y * o.fit.ky, 1]; const v = [x - O[0], y - O[1], z - O[2]], q = -v3.dot(v, Z); if (q < 0.12) return null; const k = F2 / q * H2 / 2; return [cx + v3.dot(v, X) * k, cy - v3.dot(v, U) * k, k / 100]; };
    const poly = (l, col) => { const s = l.map((q) => pr3(...q)); if (s.some((q) => !q)) return; c.beginPath(); s.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = col; c.lineWidth = 1.1; c.stroke(); };
    const seg = (a, b, col, wd) => { const s = pr3(...a), e = pr3(...b); if (!s || !e) return; c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(e[0], e[1]); c.strokeStyle = col; c.lineWidth = wd; c.stroke(); };
    const zb = (L.length - 1) * -DZ - 0.32, x0 = bars ? -DX / 2 : flatG ? 0 : -0.4, x1 = WW + (bars ? DX / 2 : flatG ? 0 : 0.4), small = phone ? 12 : 14, lit = (i) => (focus && !all1 ? lerp(0.38, 1, clamp(1.15 - Math.abs(i - at) * 1.6)) : focus ? lerp(clamp(1.15 - Math.abs(i - at) * 1.6) * 0.62 + 0.38, 1, all1) : 1), faint = css(dim(ink.B, 0.16));
    if (has(el, 'grid')) ticks.forEach((v) => { const y = Y(v); if (flatG) seg([x0, y], [x1, y], faint, 1); else { const m = Math.ceil((x1 - x0) / 0.8); for (let i = 0; i < m; i++) seg([x0 + (x1 - x0) * i / m, y, zb], [x0 + (x1 - x0) * (i + 1) / m, y, zb], faint, 1); } if (flatG) { const s = pr3(x0, y); c.font = `${small}px ${fam}`; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = css(dim(ink.B, 0.72)); c.fillText(say(v, tdp), s[0] - 12, s[1]); } });
    const every = Math.max(1, Math.ceil(n / (flatG ? Math.max(2, Math.floor(o.fit.kx * WW / (phone ? 52 : 74))) : all1 > 0.5 ? (phone ? 5 : 12) : 60))); if (has(el, 'axis')) { c.textBaseline = 'top'; c.textAlign = 'center'; const taken = []; g.x.map((s, i) => [s, i]).sort((a, b) => Math.abs(a[1] - near) - Math.abs(b[1] - near)).forEach(([s, i]) => { if (!s) return; const me = i === near && !all1 && !EDIT; if (!me && (i % every || (flatG && every > 1 && !all1 && Math.abs(i - near) < every))) return; const q = pr3(i * DX, lo < 0 && !flatG ? 0 : 0, flatG ? 0 : 0.34); if (!q || q[0] < -80 || q[0] > W2 + 80) return; const fs = flatG ? small : clamp(q[2] * 17, 10, 21); c.font = `${me ? 700 : 400} ${me ? fs * 1.12 : fs}px ${fam}`; const tw = c.measureText(s).width / 2 + 5; if (taken.some(([a, b]) => q[0] + tw > a && q[0] - tw < b)) return; taken.push([q[0] - tw, q[0] + tw]); c.fillStyle = css(dim(ink.B, me ? 1 : 0.72)); c.fillText(s, q[0], q[1] + (flatG ? 14 : 8)); }); }
    const back = L.map((_, j) => j).sort((a, b) => depth[a] - depth[b]), SUB = Math.max(3, Math.min(16, Math.round(220 / n)));
    if (bars) {
      const wd = DX * 0.72 / L.length, cell = Array.from({ length: n }, (_, i) => i); if (!flatG) cell.sort((a, b) => Math.abs(b * DX - O[0]) - Math.abs(a * DX - O[0]));
      cell.forEach((i) => { const up = EDIT ? 1 : has(el, 'rise') ? ease(clamp((grown - i + 0.75) / 0.7)) * (i ? 1 : start) : 1; const js = L.map((_, j) => j); if (!flatG && i * DX > O[0]) js.reverse(); js.forEach((j) => { const v = L[j].v[i]; if (v === undefined) return; const a = i * DX - DX * 0.36 + j * wd + wd * 0.04, b = a + wd * 0.92, y = base + (Y(v) - base) * up, k = lit(i), col = rgbs[j], hz = Math.min(0.3, wd * 0.46); if (Math.abs(y - base) < 0.004) return; const tp = Math.max(y, base), bt = Math.min(y, base);
        if (!flatG) { const side = css(dim(v3.mix(col, [0, 0, 0], 0.26), k)); if (O[0] > b) poly([[b, bt, hz], [b, bt, -hz], [b, tp, -hz], [b, tp, hz]], side); if (O[0] < a) poly([[a, bt, hz], [a, bt, -hz], [a, tp, -hz], [a, tp, hz]], side); if (O[1] > tp) poly([[a, tp, hz], [b, tp, hz], [b, tp, -hz], [a, tp, -hz]], css(dim(v3.mix(col, [1, 1, 1], 0.22), k))); poly([[a, bt, hz], [b, bt, hz], [b, tp, hz], [a, tp, hz]], css(dim(col, k))); } else poly([[a, bt], [b, bt], [b, tp], [a, tp]], css(dim(col, k))); }); });
    } else back.forEach((j) => {
      const m = L[j].v.length - 1, end = Math.min(m, has(el, 'rise') || EDIT ? grown : m), z = flatG ? 0 : depth[j], hw = 0.13, col = rgbs[j], cuts = [], glow = !EDIT && !thumb && has(el, 'pulse') ? (T / 2.6 + j * 0.23) % 1.3 - 0.1 : -1; for (let i = 0; i < m && i < end; i++) for (let s = 0; s < SUB; s++) { const a = i + s / SUB, b = Math.min(end, i + (s + 1) / SUB); if (b > a + 1e-6) cuts.push([a, b]); } if (!flatG) cuts.sort((a, b) => Math.abs((b[0] + b[1]) / 2 * DX - O[0]) - Math.abs((a[0] + a[1]) / 2 * DX - O[0]));
      if (flatG) { const strip = (a, b, k, hue = col, wd = phone ? 4 : 6) => { c.beginPath(); let on = false; for (let x = a; ; x = Math.min(b, x + 1 / SUB)) { const s = pr3(x * DX, Y(val(j, x))); if (on) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); on = true; if (x >= b) break; } c.strokeStyle = css(dim(hue, k)); c.lineWidth = wd; c.stroke(); }; if (end > 0) { strip(0, end, focus ? lerp(0.45, 1, all1) : 1); if (focus && all1 < 1) strip(Math.max(0, Math.min(end, at) - 0.8), end, 1); if (glow > -0.5) { const q = glow * end, w = Math.min(0.5, end * 0.12); for (let s = 0; s < 9; s++) { const e = 1 - Math.abs(s - 4) / 5, a = q + (s / 9 - 0.5) * w * 2, b = a + w * 2 / 9; if (b > 0 && a < end) strip(Math.max(0, a), Math.min(end, b), 1, v3.mix(col, [1, 1, 1], 0.75 * e), (phone ? 4 : 6) + 4 * e); } } } }
      else cuts.forEach(([a, b]) => { const xa = a * DX, xb = b * DX, ya = Y(val(j, a)), yb = Y(val(j, b)), k = focus ? Math.max(lerp(0.45, 1, all1), clamp(1.5 - Math.abs((a + b) / 2 - at) * 0.9)) : 1, th = kind === 'area' ? 0 : 0.07;
        if (kind === 'area') poly([[xa, base, z + hw], [xb, base, z + hw], [xb, yb, z + hw], [xa, ya, z + hw]], css(dim(col, k * 0.8))); else poly([[xa, ya - th, z + hw], [xb, yb - th, z + hw], [xb, yb, z + hw], [xa, ya, z + hw]], css(dim(v3.mix(col, [0, 0, 0], 0.22), k))); const lit9 = glow < -0.5 ? 0 : 0.8 * Math.exp(-(((a + b) / 2 - glow * end) ** 2) / Math.max(0.004, (Math.min(0.32, end * 0.06)) ** 2)); poly([[xa, ya, z + hw], [xb, yb, z + hw], [xb, yb, z - hw], [xa, ya, z - hw]], css(dim(v3.mix(col, [1, 1, 1], lit9), Math.max(k, lit9)))); });
      if (!flatG && end >= m && kind === 'area') { const y = Y(val(j, m)); if (O[0] > m * DX) poly([[m * DX, base, z + hw], [m * DX, base, z - hw], [m * DX, y, z - hw], [m * DX, y, z + hw]], css(dim(v3.mix(col, [0, 0, 0], 0.22), 1))); }
      if (has(el, 'dots')) L[j].v.forEach((v, i) => { if (i > end + 0.02) return; const s = pr3(i * DX, Y(v), z + (flatG ? 0 : hw)); if (!s) return; const me = clamp(1 - Math.abs(at - i) * 2.4) * (1 - all1) * start, r = (flatG ? (phone ? 4 : 6) : clamp(s[2] * 5.5, 2.5, 9)) * (1 + me * 0.9); const last = glow > -0.5 && all1 > 0.5 && i === m; if (last) { const w = (T * 0.7) % 1; c.beginPath(); c.arc(s[0], s[1], r * (1 + w * 2.6), 0, 7); c.strokeStyle = css(col, (1 - w) * all1); c.lineWidth = 2.5; c.stroke(); } if (me > 0.02) { c.beginPath(); c.arc(s[0], s[1], r * (1.9 + 0.25 * Math.sin(T * 3)), 0, 7); c.strokeStyle = css(col, me); c.lineWidth = 2.5; c.stroke(); } c.beginPath(); c.arc(s[0], s[1], r, 0, 7); c.fillStyle = css(ink.A); c.fill(); c.strokeStyle = css(dim(col, focus ? lerp(Math.max(0.6, me), 1, all1) : 1)); c.lineWidth = flatG ? 3.5 : clamp(s[2] * 3, 2, 5); c.stroke(); });
    });
    if (!bars && has(el, 'guide') && !all1 && !EDIT) { const top1 = Math.max(...L.map((l, j) => Y(val(j, at)))), s = pr3(at * DX, 0, flatG ? 0 : 0.3), e = pr3(at * DX, top1, flatG ? 0 : depth[back[back.length - 1]] + 0.13); if (s && e) { c.setLineDash([3, 7]); c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(e[0], e[1] + (flatG ? 16 : 10)); c.strokeStyle = css(dim(ink.B, 0.6), start); c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); } }
    // Names at the ends of the lines, once there is room for them.
    if (L.length > 1 && !bars && (all1 > 0.6 || EDIT)) { c.font = `600 ${phone ? 12 : 16}px ${fam}`; c.textBaseline = 'middle'; const ends = L.map((l, j) => ({ l, j, s: pr3((l.v.length - 1) * DX, Y(l.v[l.v.length - 1]), flatG ? 0 : depth[j]) })).filter((q) => q.s && q.l.t).sort((x, y) => x.s[1] - y.s[1]); let last = -99; ends.forEach(({ l, j, s }) => { const y = Math.max(s[1], last + (phone ? 15 : 21)), out = s[0] + 18 + c.measureText(l.t).width < W2 - 8; last = y; c.textAlign = out ? 'left' : 'right'; c.fillStyle = css(rgbs[j], EDIT ? 1 : (all1 - 0.6) / 0.4); const X9 = out ? s[0] + 18 : Math.min(W2 - 10, s[0] + 6), Y9 = out ? y : y - 18; if (!out) { const f9 = c.fillStyle; c.strokeStyle = css(ink.A, EDIT ? 1 : (all1 - 0.6) / 0.4); c.lineWidth = 5; c.strokeText(l.t, X9, Y9); c.fillStyle = f9; } c.fillText(l.t, X9, Y9); }); }
    // The value stands on clear ground: a graph seen from close by fades out before it reaches it.
    if (!flatG) { const g0 = phone || EDIT ? '' : `linear-gradient(90deg,transparent ${lerp(33, -20, all1)}%,#000 ${lerp(46, 0, all1)}%)`; if (g0 !== o.mask) { o.mask = g0; cv.style.maskImage = cv.style.webkitMaskImage = g0; } }
    if (EDIT) return; const l0 = clamp((-0.3 - u) / 0.25); first.style.opacity = l0; first.style.visibility = l0 ? '' : 'hidden'; const k = clamp((u + 0.3) / 0.25) * (1 - clamp(all1 * 3)); panel.style.opacity = k; panel.style.visibility = k ? '' : 'hidden';
    const count = has(el, 'count'), xs = g.x[near] || ''; if (px.textContent !== xs) px.textContent = xs; L.forEach((l, j) => { const b = $('b', pr[j]), v = l.v[near], s = v === undefined ? '' : say(count && here < 1 ? val(j, at) : v); if (b.textContent !== s) b.textContent = s; }); const nt = g.n[near] || ''; if (pn.textContent !== nt) pn.textContent = nt; pn.style.opacity = here;
  };
};

const MUSEUM = `uniform sampler2D U,Y;uniform vec3 V,X;uniform float J,L,H;
const float WX=1.75,WY=3.4,G=4.2,DW=.82,DH=2.35;
float gls,ho;vec3 nn;vec3 hp;float em;
float torch(vec3 p,vec3 n){vec3 v=p-O;float l=length(v);v/=l;float a=dot(v,V);float spot=smoothstep(.9,.955,a)*(.75+.25*smoothstep(.96,.995,a))+.2*smoothstep(.7,.95,a);return spot*3.3/(1.+l*l*.14)*(.35+.65*max(0.,dot(n,-v)));}
vec3 look(vec3 o,vec3 d){em=0.;gls=0.;ho=0.;
 float sx=d.x<0.?-1.:1.,tw=(sx*WX-o.x)/(abs(d.x)<1e-4?1e-4*sx:d.x),ty=((d.y>0.?WY:0.)-o.y)/(abs(d.y)<1e-4?(d.y<0.?-1e-4:1e-4):d.y);float t=min(tw,ty);int k=tw<ty?0:d.y>0.?1:2;nn=k==0?vec3(-sx,0.,0.):vec3(0.,k==1?-1.:1.,0.);
 float sz=d.z<0.?-1.:1.,cell=floor(-o.z/G+.5);
 if(abs(d.z)>1e-3)for(int i=0;i<7;i++){float q=cell+(sz<0.?float(i)-.5:.5-float(i));if(q<0.||q>J)continue;float z=-q*G,t1=(z-sz*.13-o.z)/d.z,t2=(z+sz*.13-o.z)/d.z;if(t2<1e-3)continue;if(t1>t)break;
  if(t1>1e-3){vec3 p=o+d*t1;bool op=abs(p.x)<DW&&p.y<DH;if(!op){t=t1;k=3;nn=vec3(0.,0.,-sz);break;}}
  if(t2>1e-3){float tj=(sx*DW-o.x)/(abs(d.x)<1e-4?1e-4*sx:d.x),tk=(DH-o.y)/(abs(d.y)<1e-4?1e-4:d.y);float lo=max(t1,1e-3);bool hj=tj>lo&&tj<t2,hk=tk>lo&&tk<t2;if(hj&&(!hk||tj<tk)){t=tj;k=4;nn=vec3(-sx,0.,0.);break;}if(hk){t=tk;k=4;nn=vec3(0.,-1.,0.);break;}}}
 vec3 p=o+d*t;hp=p;float room=floor(-p.z/G+.5);vec3 c;
 if(-p.z/G>J-.49){em=1.;return mix(vec3(1.,.93,.82),C,.12);}
 vec3 wall=X;float amb=L>1.5?.62:L>.5?.085:.075;float lt=0.;
 float side=mod(room,2.)<.5?-1.:1.;bool has=room>=0.&&room<J-.5;vec3 y=has?texture2D(Y,vec2((room+.5)/16.,.5)).rgb:vec3(0.);float asp=y.r*3.,hh=min(.93,1.42/max(asp,.1)),hw=hh*asp;float zz=p.z+room*G;
 if(k==0||k==3||k==4){c=wall*(.93+.1*fb(vec2(p.z+p.x,p.y)*vec2(1.3,2.)));if(p.y<.95&&k!=4)c*=.72;float mold=smoothstep(.02,.0,abs(p.y-.95))+smoothstep(.13,.12,p.y)*.8+smoothstep(.03,.0,abs(p.y-3.12))*.8;c=mix(c,mix(wall,vec3(.95,.9,.8),.45),clamp(mold,0.,1.)*.7);
  if(k==3){float e=max(abs(p.x)-DW,p.y-DH);if(e<.13)c=mix(wall,vec3(.95,.9,.8),.55)*(e<.03||e>.1?.8:1.);}if(k==4)c=mix(wall,vec3(.95,.9,.8),.4)*.8;
  if(k==0&&has&&sign(p.x)==side){vec2 q=vec2(zz*side,p.y-1.66);vec2 e=abs(q)-vec2(hw,hh);float m=max(e.x,e.y);
   if(m<0.){vec2 a=(q/vec2(hw,hh))*.5+.5;float cl=mod(room,4.),rw=floor(room/4.);c=texture2D(U,vec2((cl+.004+a.x*.992)/4.,1.-(rw+1.-(.004+a.y*.992))/3.)).rgb;c*=1.-.35*smoothstep(-.05,0.,m);gls=.05;if(y.b>.5){c=vec3(1.-.35*smoothstep(-.05,0.,m));ho=1.;gls=0.;}}
   else if(m<.105){float r=m/.105;c=mix(vec3(.30,.18,.06),vec3(.93,.70,.34),.5+.5*sin(r*9.+1.));gls=.12;}
   else{c*=1.-.42*exp(-max(0.,max(e.x-.105,abs(q.y+.05)-hh-.1))*13.);vec2 b=abs(vec2(q.x-hw-.34,q.y+.32))-vec2(.11,.075);if(max(b.x,b.y)<0.)c=vec3(.9)*(.75+.25*step(.3,fract(q.y*46.)));}
   lt+=y.g*1.5*exp(-(q.x*q.x*.5+(q.y-.35)*(q.y-.35)*.34));}}
 else if(k==2){vec2 q=p.xz*vec2(2.6,2.6);q=mat2(.7071,-.7071,.7071,.7071)*q;vec2 g=floor(q);float a=mod(g.x+g.y,2.);vec2 u=a<.5?q:q.yx;vec2 pl=vec2(floor(u.x*3.),floor(u.y));float r=h1(pl+a*7.);c=mix(vec3(.24,.13,.07),vec3(.42,.25,.13),r)*(.85+.3*ns(u*vec2(26.,2.)));c*=.72+.28*smoothstep(.0,.06,min(fract(u.x*3.),1.-fract(u.x*3.)));gls=.34*F_shine;if(has)lt+=y.g*.42*exp(-(zz*zz*.5+(p.x-side*1.1)*(p.x-side*1.1)*.8));}
 else{c=vec3(.5,.48,.46);float sl=F_sky*smoothstep(.62,.6,abs(p.x))*smoothstep(1.62,1.6,abs(zz));if(sl>.0){vec2 b=abs(fract(vec2(p.x/.62*1.5,zz/.8))-.5);float bar=step(max(b.x,b.y),.46);c=mix(c,mix(vec3(.05,.07,.14),E,.18),sl);if(bar>.5){em=sl*.9;c=L>1.5?vec3(.85,.93,1.):mix(vec3(.07,.1,.2),E,.16)*(.8+.5*fb(p.xz*2.+T*.03));}}}
 if(em>.0)return c;
 float moon=L>1.5?0.:F_sky*.2*smoothstep(1.2,.2,abs(p.x+.5-(p.y)*.3))*smoothstep(1.7,1.2,abs(zz));
 return c*(amb*mix(vec3(1.),mix(vec3(.55,.68,1.),E,.2),L>1.5?0.:1.)*(L>1.5?.75+.35*nn.y:1.)+moon*vec3(.6,.75,1.2)+lt*vec3(1.,.84,.62)+(L<1.?H:0.)*torch(p,nn)*vec3(1.,.93,.8));}
void main(){vec3 d=ray();vec3 c=look(O,d);float g=gls,e=em,wn=ho;if(e>.95){gl_FragColor=vec4(c,1.);return;}vec3 p=hp,n=nn;if(g>.0&&e<.5){float f=g*(.25+.75*pow(1.-abs(dot(n,d)),3.));vec3 r=reflect(d,n);if(n.y>.5)r=normalize(r+vec3(ns(p.xz*30.)-.5,0.,ns(p.zx*30.)-.5)*.025);c+=look(p+n*.004,r)*f;}
 float t=length(p-O);c=mix(c,L>1.5?X*.7:vec3(.012,.014,.025),1.-exp(-t*.035));c=c/(1.+max(0.,max(c.r,max(c.g,c.b))-.8)*.6);if(wn>.5){gl_FragColor=vec4(0.,0.,0.,1.-clamp(max(c.r,max(c.g,c.b)),0.,1.));return;}c+=(h1(gl_FragCoord.xy+T)-.5)*.018;gl_FragColor=vec4(c,1.);}`;
S.museum = (o) => {
  if (!solid(o)) return; const { el } = o, d = el.dataset, n = +d.n, cv = $('canvas', el), ex = $$('.x-exh', el), first = $('.x-lead0', el), fin = $('.x-out', el), tip = $('.x-tip2', el), at = surface(2048, 1536), info = surface(16, 1), G = 4.2; let ink = inks(el), ck = 0, V = null, lamp = new Float32Array(n), shown = -2; prep(el, 'museum', MUSEUM); const hole = windows(cv), tv = [];
  const ars = ex.map((x) => +$('.x-pic', x).dataset.ar); at.x.fillStyle = '#8b8378'; at.x.fillRect(0, 0, 2048, 1536); ex.forEach((x, i) => { const X = (i % 4) * 512, Y = Math.floor(i / 4) * 512; at.x.fillStyle = i % 2 ? '#a39a8c' : '#7f8a8c'; at.x.fillRect(X, Y, 512, 512); const film = $('.x-pic.film', x); if (film) { at.x.fillStyle = '#20242c'; at.x.fillRect(X, Y, 512, 512); tv[i] = hole.add(film, ars[i]); } else pull($('img', x), (im) => { const s = at.x; s.save(); s.beginPath(); s.rect(X, Y, 512, 512); s.clip(); const w = im.naturalWidth, h = im.naturalHeight, r = ars[i], sw = w / h > r ? h * r : w, sh = w / h > r ? h : w / r; s.drawImage(im, (w - sw) / 2, (h - sh) / 2, sw, sh, X, Y, 512, 512); s.restore(); at.v++; }); });
  o.run = (p, dt) => {
    if (T - ck > 1) { ink = inks(el); ck = T; } const a = p * (n + 0.6), k = Math.min(n - 1, Math.floor(a)), f = clamp(a - k - 0.5, -0.5, 1.1), over = Math.max(0, a - n), w = ease(1 - clamp((Math.abs(f) - 0.16) / 0.27)), side = k % 2 ? 1 : -1, asp = cv.clientWidth / Math.max(1, cv.clientHeight), F = 1.45 * Math.min(1, asp * 1.05);
    const z = -(k + (over ? 0.5 : Math.sign(f) * 0.5 * Math.pow(Math.min(1, 2 * Math.abs(f)), 1.9))) * G - over * G * 0.9, bob = Math.sin(z * 4.4) * 0.018 * (1 - w), O = [-side * w * 0.95, 1.62 + bob, z + w * (asp < 1 ? 0.12 : 0.45)], fw = [P.sx * 0.35 * (1 - w), -0.05 - P.sy * 0.12 * (1 - w), -1], ar = [side * 1.75 - O[0] + 0, 0.03 - P.sy * 0.1, -k * G - O[2] + P.sx * 0.16 * -side], dir = v3.mix(v3.unit(fw), v3.unit(ar), w), Tg = O.map((v, i) => v + dir[i]), N = aim(O, Tg);
    // The torch hangs a little behind the hand that points it.
    const X = [P.x * asp * 0.8, -P.y * 0.8, -F], q = [0, 1, 2].map((i) => N[i] * X[0] + N[3 + i] * X[1] + N[6 + i] * X[2]), aimed = T - P.at < 6 && !EDIT ? q : dir.map((v, i) => v + 0.12 * Math.sin(T * (0.7 + i * 0.2) + i)); V = V && o.v ? v3.unit(v3.mix(V, v3.unit(aimed), 1 - Math.pow(0.002, dt))) : v3.unit(dir); o.v = true;
    const im = info.x.getImageData(0, 0, 16, 1); for (let i = 0; i < n; i++) { const want = d.lit === 'open' ? 0.35 : d.lit === 'lamps' || EDIT ? clamp(1.5 - Math.abs(a - 0.5 - i) * 1.9) : 0.1 * clamp(1.4 - Math.abs(a - 0.5 - i) * 2); lamp[i] = EDIT ? want : lerp(lamp[i], want, 0.09); im.data[i * 4] = Math.round(ars[i] / 3 * 255); im.data[i * 4 + 1] = Math.round(clamp(lamp[i]) * 255); im.data[i * 4 + 2] = tv[i] ? 255 : 0; im.data[i * 4 + 3] = 255; if (tv[i]) { const s = i % 2 ? 1 : -1, hh = Math.min(0.93, 1.42 / ars[i]); hole.place(tv[i], [s * 1.75, 1.66, -i * G], [0, 0, s], [0, 1, 0], hh * ars[i] * 2.03, O, N, F, Math.abs(a - 0.5 - i) < 2.2); } } info.x.putImageData(im, 0, 0); info.v++;
    view(cv, 'museum', MUSEUM, { ...ink, X: d.wall ? rgb(d.wall) : v3.mix(ink.C, [0.2, 0.18, 0.17], 0.25), O, N, F, V, J: n, H: d.lit === 'torch' ? 1 : 0.22, L: { torch: 0, lamps: 0.6, open: 2 }[d.lit] }, { U: at, Y: info }, 1900);
    const on = w > 0.55 && !over && !EDIT ? k : -1; if (on !== shown) { shown = on; ex.forEach((x, i) => x.classList.toggle('on', i === on)); } first.style.opacity = EDIT ? 0 : clamp(1 - (a - 0.05) / 0.16); if (tip) tip.style.opacity = a < 0.16 && !EDIT ? 1 : 0; if (fin) fin.style.opacity = EDIT ? 0 : clamp((over - 0.12) / 0.2); if (EDIT) first.style.opacity = 1; const out = over > 0.2; if (out !== o.lit) { o.lit = out; shade(el, out ? 'dark' : 'light'); }
  };
};

const GLOBE = (k) => `uniform sampler2D U;uniform float J,H,BG;float ho=0.;
float bx(vec3 p,vec3 b){p=abs(p)-b;return length(max(p,0.))+min(max(p.x,max(p.y,p.z)),0.);}
float hut(vec3 p,float s){p/=s;float d=bx(p-vec3(0.,.17,0.),vec3(.24,.17,.18));vec3 q=p-vec3(0.,.34,0.);float r=max(dot(vec2(abs(q.z),q.y),vec2(.64,.77))-.175,abs(q.x)-.285);r=max(r,-q.y-.02);d=min(d,r);d=min(d,bx(p-vec3(.13,.5,.06),vec3(.035,.13,.035)));return d*s;}
float tree(vec3 p,float s){p/=s;float d=9.,r=length(p.xz);for(int i=0;i<3;i++){float n=float(i);float y=p.y-.1-n*.15,w=.2-n*.045;d=min(d,max(dot(vec2(r,y),vec2(.77,.64))-w*.77,-y));}d=min(d,max(r-.03,abs(p.y-.05)-.08));return d*s*.85;}
float gnd(vec3 p){return (p.y+.5+.045*sin(p.x*4.+1.)*cos(p.z*3.6)+.16*dot(p.xz,p.xz)*.2)*.9;}
vec2 mp(vec3 p){vec2 m=vec2(gnd(p),1.);float d;
${{ house: 'd=hut(p-vec3(.02,-.5,-.05),1.15);if(d<m.x)m=vec2(d,2.);d=min(tree(p-vec3(-.5,-.52,.02),.9),min(tree(p-vec3(.5,-.53,-.18),1.15),tree(p-vec3(-.28,-.52,-.5),1.2)));if(d<m.x)m=vec2(d,3.);', forest: 'for(int i=0;i<8;i++){float n=float(i),a=n*2.4,r=.18+.075*n;d=tree(p-vec3(cos(a)*r,-.53,sin(a)*r-.08),.85+.75*fract(n*.37));if(d<m.x)m=vec2(d,3.);}', town: 'for(int i=0;i<6;i++){float n=float(i),a=n*1.05+.4,r=.46;vec3 q=p-vec3(cos(a)*r,-.52,sin(a)*r-.05);float c=cos(a),s=sin(a);q.xz=mat2(s,c,-c,s)*q.xz;d=hut(q,.62+.2*fract(n*.6));if(d<m.x)m=vec2(d,2.);}d=tree(p-vec3(0.,-.52,-.05),1.35);if(d<m.x)m=vec2(d,3.);', picture: 'd=bx(p-vec3(0.,-.06,-.12),vec3(min(.62,.42*J),min(.42,.62/J),.012));if(d<m.x)m=vec2(d,4.);d=min(tree(p-vec3(-.62,-.53,.12),.8),tree(p-vec3(.6,-.53,.2),.7));if(d<m.x)m=vec2(d,3.);' }[k]}
return m;}
vec3 back(vec3 d){float y=d.y*.5+.5;vec3 c=mix(mix(A,E,.16),mix(A,E,.42),smoothstep(.2,.9,y));return c+B*.05*exp(-length(d.xy)*3.);}
vec3 lit(vec3 p,float id,vec3 d){vec2 e=vec2(.002,0.);vec3 n=normalize(vec3(mp(p+e.xyy).x-mp(p-e.xyy).x,mp(p+e.yxy).x-mp(p-e.yxy).x,mp(p+e.yyx).x-mp(p-e.yyx).x));vec3 l=normalize(vec3(-.5,.8,.55));float df=max(0.,dot(n,l)),sh=1.,t=.03;for(int i=0;i<14;i++){float h=mp(p+n*.01+l*t).x;sh=min(sh,9.*h/t);t+=clamp(h,.02,.12);}sh=clamp(sh,0.,1.);
 vec3 sn=mix(vec3(.95,.97,1.),B,.12),c;float top=smoothstep(.25,.6,n.y);
 if(id<1.5)c=sn;else if(id<2.5){c=mix(C,vec3(1.),.05);vec3 q=p;if(n.y<.2){vec2 u=vec2(abs(n.x)>.5?p.z:p.x,p.y);float g=abs(fract(u.x*5.6)-.5);float y=abs(p.y+${k === 'town' ? '.405),hf=.036' : '.29),hf=.055'},w=step(g,.2)*step(.022,g)*step(y,hf)*step(.005,y);c=mix(c,vec3(1.7,1.15,.5),w);if(w>.5)return c*(.85+.15*sin(T*3.));}c=mix(c,sn,top);}
 else if(id<3.5){c=mix(mix(E,vec3(.05,.2,.14),.6),sn,smoothstep(.35,.62,n.y+.25*ns(p.xy*30.)));}
 else{vec2 hf=vec2(min(.62,.42*J),min(.42,.62/J));vec2 u=(p.xy-vec2(0.,-.06))/hf*.5+.5;c=n.z>.6?texture2D(U,clamp(u,0.,1.)).rgb*1.1:vec3(.93);if(H>.5&&n.z>.6){ho=1.;c=vec3(1.);}}
 c*=mix(vec3(.42,.48,.66),vec3(1.05,1.,.94),df*sh)+.1;if(id<1.5&&${k === 'house' || k === 'town' ? '1' : '0'}==1)c+=vec3(1.,.55,.2)*.35*exp(-length(p.xz)*4.);return c;}
void main(){vec3 d=ray(),o=O;float b=dot(o,d),h=b*b-dot(o,o)+1.;bool in_=dot(o,o)<1.;vec3 c;
 // the table and the stand
 float tb=(-1.02-o.y)/d.y;vec3 bg=back(d);float bt=1e5,ba=1.;if(BG>.5){bg=vec3(0.);ba=0.;}if(!in_){if(d.y<0.&&tb>0.&&F_table>.5){vec3 p=o+d*tb;float r=length(p.xz);vec3 w=mix(A,E,.2)*(.72+.12*ns(vec2(p.x*1.5,p.z*22.)));w*=1.-.65*smoothstep(1.35,.55,r);if(BG>.5)ba=.6*smoothstep(1.35,.55,r);else{w+=mix(vec3(1.),C,.25)*.3*exp(-pow(length(p.xz-vec2(.55,-.5))*2.4,2.));bg=mix(w,bg,1.-exp(-tb*.05));}}
  float t=max(0.,-b-1.6);for(int i=0;i<40;i++){vec3 p=o+d*t;float r=length(p.xz);float y=p.y+.84;float s=max(abs(y)-.18,r-.74-.05*cos(y*22.)-smoothstep(.02,-.2,y)*.12);if(s<.002){bt=t;ba=1.;vec3 n=normalize(vec3(p.x,.25*sin(y*22.),p.z));vec3 bc=mix(C,A,.25);float gd=smoothstep(.022,.016,abs(y-.09));bc=mix(bc,vec3(.95,.74,.38),gd);bg=bc*(.25+.85*max(0.,dot(n,normalize(vec3(-.5,.8,.55)))))+.35*pow(max(0.,dot(reflect(d,n),normalize(vec3(-.5,.6,.6)))),24.);break;}t+=s*.7;if(t>-b+2.)break;}}
 if(h<0.||(!in_&&-b-sqrt(max(h,0.))>bt)){gl_FragColor=vec4(bg+(h1(gl_FragCoord.xy)-.5)*.02*ba,ba);return;}
 h=sqrt(h);vec3 n=vec3(0.),r=d,p=o;float fr=0.;if(!in_){p=o+d*(-b-h);n=normalize(p);fr=pow(1.-max(0.,-dot(n,d)),3.2);r=normalize(mix(d,refract(d,n,.8),.55));}
 float b2=dot(p,r),far=-b2+sqrt(max(0.,b2*b2-dot(p,p)+1.)),t=.01;vec2 m;bool hit=false;for(int i=0;i<80;i++){m=mp(p+r*t);if(m.x<.0015){hit=true;break;}t+=m.x;if(t>far)break;}
 vec3 air=mix(mix(A,E,.5),mix(E,vec3(1.),.5),smoothstep(-.5,.7,r.y));float al=1.;if(hit){float f=1.-exp(-t*.22);vec3 q=lit(p+r*t,m.y,r);if(ho>.5){al=1.-clamp(max(q.r,max(q.g,q.b)),0.,1.)*(1.-f);c=air*f;}else c=mix(q,air,f);}else if(BG>.5&&!in_){c=air*.42;al=.42;}else c=in_?mix(air,back(r),.25):mix(back(r),air,.62);
 if(!in_){vec3 q=reflect(d,n);float win=smoothstep(.12,.1,abs(q.x+.42))*smoothstep(.2,.18,abs(q.y-.62))*step(.004,abs(q.x+.42)-.004)*step(0.,q.z);c+=vec3(1.)*win*.5*F_glint;c=mix(c,back(q)*1.2+vec3(.3)*smoothstep(.2,.9,q.y),fr*.75);c+=.6*pow(max(0.,dot(q,normalize(vec3(-.5,.7,.6)))),120.);al=mix(al,1.,fr*.75);al=mix(ba,al,smoothstep(0.,.05,h));c=mix(bg,c,smoothstep(0.,.05,h));}
 c=min(c,vec3(1.));al=max(al,max(c.r,max(c.g,c.b))*step(al,.999));gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)*.014*al,al);}`;
S.globe = (o) => {
  if (!solid(o)) return; const { el } = o, d = el.dataset, cv = $('canvas', el), fl = $('.x-flk', el), stg = $('.x-stg', el), first = $('.x-lead0', el), cap = $('.x-cap', el), fin = $('.x-out', el), film = $('.x-pic.film', el), img = film ? null : $('.x-pic img', el), pic = surface(8, 8), src = GLOBE(d.in), N0 = has(el, 'flakes') ? Math.round(420 * d.much / 100) : 0; let ink = inks(el), ck = 0, J = 1.4, wild = EDIT || thumb ? 0.6 : 1, off = [0, 0], ov = [0, 0], wind = [0, 0, 0], grab = null, lx = null;
  prep(el, 'globe' + d.in, src); if (film) J = +film.dataset.ar; const hole = film && windows(cv), tv = film && hole.add(film, J);
  pic.x.fillStyle = '#9aa7b0'; pic.x.fillRect(0, 0, 8, 8); pull(img, (im) => { const r0 = im.naturalWidth / im.naturalHeight; J = full(im) ? clamp(r0, 0.35, 3) : clamp(r0, 0.55, 1.9); const w = 900; pic.src.width = w; pic.src.height = Math.round(w / J); fill(pic.x, im, 0, 0, pic.src.width, pic.src.height); pic.v++; });
  const L = Array.from({ length: N0 }, (_, i) => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 0.85; return { x: Math.cos(a) * r, y: Math.random() * 1.2 - 0.5, z: Math.sin(a) * r, u: 0, v: 0, w: 0, s: 0.5 + Math.random(), h: i % 3, q: Math.random() * 6.28 }; });
  const shake = (x, y) => { wild = Math.min(1.6, wild + Math.hypot(x, y) * 0.0016); wind[0] = clamp(wind[0] + x * 0.012, -4, 4); wind[1] = clamp(wind[1] - y * 0.012, -4, 4); };
  if (!EDIT) { stg.style.touchAction = 'pan-y'; stg.addEventListener('pointerdown', (e) => { if (e.target.closest('a,button')) return; grab = [e.clientX, e.clientY]; stg.classList.add('held'); shake(0, -240); }); const drop = () => { grab = null; stg.classList.remove('held'); }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('pointermove', (e) => { if (!o.seen) return; const x = e.clientX, y = e.clientY; if (lx) { const dx = x - lx[0], dy = y - lx[1]; if (grab) { off[0] = clamp(off[0] + dx, -260, 260); off[1] = clamp(off[1] + dy, -160, 160); shake(dx * 1.3, dy * 1.3); } else if (Math.hypot(dx, dy) < 200) shake(dx * 0.22, dy * 0.22); } lx = [x, y]; }); stg.addEventListener('dragstart', (e) => e.preventDefault()); }
  o.run = (p, dt) => {
    if (T - ck > 1) { ink = inks(el); ck = T; } const W2 = cv.clientWidth, H2 = cv.clientHeight, asp = W2 / Math.max(1, H2), F = 2, e = ease(clamp((p - 0.12) / 0.68)), away = Math.max(3.9, 2.55 / Math.min(1, asp)) + (asp < 1 ? 0.4 : 0), r = lerp(away, 0.97, e), yaw = P.sx * 0.35 + Math.sin(T * 0.12) * 0.12 - e * 0.35;
    if (!grab) for (const i of [0, 1]) { ov[i] = (ov[i] - off[i] * dt * 90) * Math.pow(0.02, dt); off[i] += ov[i] * dt; } else ov = [0, 0]; const sc = r / F * 2 / Math.max(1, H2), sx = off[0] * sc * (1 - e), sy = off[1] * sc * (1 - e);
    const O = [Math.sin(yaw) * r - sx, lerp(0.42 - P.sy * 0.25, -0.24, e) + sy, Math.cos(yaw) * r], Tg = [-sx, lerp(asp < 1 ? 0.1 : 0.2, 0.2, e) + sy, 0], N = aim(O, Tg); view(cv, 'globe' + d.in, src, { ...ink, O, N, F, J, H: film ? 1 : 0, BG: open(el) }, { U: pic }, 1500); if (tv) hole.place(tv, [0, -0.06, -0.108], [1, 0, 0], [0, 1, 0], Math.min(0.62, 0.42 * J) * 2 * lerp(1.19, 1.02, clamp((2.4 - r) / 1.4)), O, N, F);
    // Real flakes in real space, seen through the same camera.
    const [w, h, k] = size(fl), c = fl.getContext('2d'), sp = Math.min(dt, 0.05); wild = Math.max(0.06, wild - dt * 0.16); wind = wind.map((v) => v * Math.pow(0.12, dt)); c.clearRect(0, 0, w, h); const col = d.flake === 'petals' ? [ink.C, ink.E, ink.C] : [[1, 1, 1]], G2 = { snow: 0.34, glitter: 0.22, petals: 0.26 }[d.flake], dist2 = (v) => v[0] * N[6] + v[1] * N[7] + v[2] * N[8];
    c.fillStyle = '#fff'; for (const q of L) {
      const t = T * 1.3 + q.q, sw = wild * 2.4; q.u += (Math.sin(q.y * 5 + t) * sw + wind[0] - q.z * wild * 2.5 - q.u * 2) * sp; q.w += (Math.cos(q.x * 5 - t) * sw + q.x * wild * 2.5 - q.w * 2) * sp; q.v += (-G2 * q.s - q.v * 1.4 + Math.sin(q.x * 4 + q.z * 5 + t) * sw * 0.8 + wind[1] * 1.2) * sp; q.x += q.u * sp; q.y += q.v * sp; q.z += q.w * sp;
      const R2 = Math.hypot(q.x, q.y, q.z); if (R2 > 0.95) { const m = 0.95 / R2; q.x *= m; q.y *= m; q.z *= m; q.u *= -0.3; q.w *= -0.3; } if (q.y < -0.47) { q.y = -0.47; q.u *= 0.8; q.w *= 0.8; q.v = wild > 0.25 ? wild * (0.3 + Math.random() * 0.8) : 0; if (Math.random() < sp * 0.22) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * 0.6; q.x = Math.cos(a) * rr; q.z = Math.sin(a) * rr; q.y = 0.7; q.v = 0; } }
      if (q.y <= -0.47) continue; const v = [q.x - O[0], q.y - O[1], q.z - O[2]], z = -dist2(v); if (z < 0.03) continue; const X = w / 2 + v3.dot(v, N) / z * F * h / 2, Y = h / 2 - v3.dot(v, N.slice(3, 6)) / z * F * h / 2, sr = Math.min(h * 0.05, (0.0085 * q.s / z) * F * h / 2); if (X < -20 || X > w + 20 || Y < -20 || Y > h + 20) continue;
      if (d.flake === 'snow') { c.globalAlpha = clamp((z - 0.03) * 8) * (sr > h * 0.012 ? 0.5 : 0.95); c.beginPath(); c.arc(X, Y, sr, 0, 6.29); c.fill(); } else { const tw = Math.sin(T * 4 * q.s + q.q * 9), cc = d.flake === 'glitter' ? (q.h ? [1, 0.82, 0.42] : ink.C) : col[q.h]; c.globalAlpha = d.flake === 'glitter' ? 0.35 + 0.65 * Math.abs(tw) : 0.95; c.fillStyle = `rgb(${cc.map((x) => Math.round(x * 255))})`; c.save(); c.translate(X, Y); c.rotate(q.q + T * q.s); c.scale(1, Math.max(0.15, Math.abs(tw))); c.beginPath(); if (d.flake === 'glitter') c.rect(-sr, -sr, sr * 2, sr * 2); else c.ellipse(0, 0, sr * 2, sr * 1.2, 0, 0, 6.29); c.fill(); c.restore(); }
    } c.globalAlpha = 1; void k;
    const f0 = EDIT ? 1 : clamp(1 - (p - 0.04) / 0.14); first.style.opacity = f0; if (cap) { cap.style.opacity = f0; cap.style.visibility = f0 ? '' : 'hidden'; } if (fin) fin.style.opacity = EDIT ? 0 : clamp((p - 0.82) / 0.1);
  };
};

S.popup = (o) => {
  const { el } = o, n = +el.dataset.n, stg = $('.x-stg', el), book = $('.x-book', el), cov = $('.x-cov', el), sp = $$('.x-spr', el).map((x) => ({ l: $('.x-pg.l', x), r: $('.x-pg.r', x), pop: $$('.x-pp3', x), el: x }));
  // Print on a small page is too small to read on a phone, so there the words sit below the book.
  const says = sp.map((s) => { const c = D.createElement('div'); c.className = 'x-under'; for (const x of [...s.l.children, ...s.r.children]) { const k = x.cloneNode(true); k.removeAttribute('data-e'); k.removeAttribute('data-r'); c.append(k); } stg.append(c); return c; });
  o.run = (p) => {
    const vw = stg.clientWidth, vh = stg.clientHeight, phone = vw < 721, H = phone ? Math.min(vw * 0.62, vh * 0.42) : Math.min(vh * 0.74, vw * 0.4), W3 = H * (phone ? 0.76 : 0.86), at = p * (n + 0.4), open = ease(clamp(at / 0.52)), TH = H * 0.018;
    book.style.cssText = `width:${W3 * 2}px;height:${H}px;margin:${-H / 2}px 0 0 ${-W3}px;--pw:${W3}px;font-size:${W3 / 24}px;transform:translate3d(${(open - 1) * W3 / 2}px,${vh * lerp(0.02, phone ? 0.02 : 0.16, open)}px,0) rotateX(${lerp(34, 50, open) + P.sy * -4}deg) rotateZ(${lerp(-7, 0, open) + P.sx * -2.5}deg)`;
    const turn = (k) => ease(clamp((at - k - (k ? 0.1 : 0)) / (k ? 0.44 : 0.52))) * 180; cov.style.transform = `translateZ(${n * TH}px) rotateY(${-turn(0)}deg)`; cov.style.visibility = turn(0) > 92 ? 'hidden' : '';
    sp.forEach((s, k) => {
      const a = turn(k), b = k < n - 1 ? turn(k + 1) : 0; s.l.style.transform = `translateZ(${lerp(n - k, k, a / 180) * TH}px) rotateY(${180 - a}deg)`; s.r.style.transform = `translateZ(${lerp(n - k - 1, k + 1, b / 180) * TH}px) rotateY(${-b}deg)`; s.l.style.visibility = a > 88 && (k === n - 1 || turn(k + 1) < 179.5) ? '' : 'hidden'; s.r.style.visibility = b < 92 && a > 0.5 ? '' : 'hidden'; s.r.style.setProperty('--sh', clamp(b / 90) * 0.5); s.l.style.setProperty('--sh', clamp((180 - a) / 90) * 0.5);
      // Paper stands up as its page lands and folds flat before the next one lifts.
      const up = ease(clamp((at - k - 0.44) / 0.26)) * (k < n - 1 ? 1 - ease(clamp((at - k - 1 + 0.04) / 0.18)) : 1); s.pop.forEach((x) => { const ar = +x.dataset.ar || 0, h = H * x.dataset.h * (ar ? 1.08 : 1), w = ar ? Math.min(W3 * 1.5, h * ar) : W3 * 1.92, h2 = ar ? w / ar : h; x.style.cssText = `width:${w}px;height:${h2}px;left:${W3 - w / 2}px;top:${H * x.dataset.y - h2}px;visibility:${up > 0.01 ? 'visible' : 'hidden'};transform:translateZ(${(Math.max(n - k, k + 1)) * TH + 2.5}px) rotateX(${-86 * up}deg);--up:${up}`; }); s.el.classList.toggle('on', up > 0.5); says[k].classList.toggle('on', up > 0.5);
    });
  };
};

const BURIED = `uniform sampler2D U,Y,X;uniform vec3 V;uniform vec2 H,L;uniform float J,Q;
float sand(vec2 u){return texture2D(U,u).r*1.5;}
float rip(vec2 u){vec2 q=u*H;float w=ns(q*1.3)*.6+ns(q*2.9+4.)*.35;return (.5+.5*sin(q.y*30.+w*13.+q.x*4.))*.05+w*.1;}
float word(vec2 u){return smoothstep(.12,.75,texture2D(X,u).r)*.42;}
float top(vec2 u,out float m){float s=sand(u);s=s*(.9+rip(u)*min(1.,s*2.)*1.4)-.05;float w=word(u);m=s>max(w,.012)?1.:w>.02?2.:0.;return max(max(s,w),0.);}
void main(){vec2 u=gl_FragCoord.xy/R,q=u;vec2 v=(vec2(.06,.05)*vec2(M.x,M.y)+(u-.5)*.05)/H*H.y;float m,h=0.;
 for(int i=0;i<10;i++){float z=1.3*(1.-float(i)/9.);q=u-v*z;h=top(q,m);if(h>=z)break;}
 float k;vec2 e=vec2(.0032,0.)*H.y/H.x,f=vec2(0.,.0032);float hx=top(q+e,k)-top(q-e,k),hy=top(q+f,k)-top(q-f,k);vec3 n=normalize(vec3(-hx*7.5,-hy*7.5,1.));
 vec3 l=normalize(vec3(L,.62));float sh=1.;for(int i=1;i<9;i++){float t=float(i)*.0115;float g=top(q+l.xy*t/H*H.y,k);sh=min(sh,1.-smoothstep(0.,.12,g-h-t*7.));}
 float df=max(0.,dot(n,l));vec3 c;
 if(m>.5&&m<1.5){float g=h1(gl_FragCoord.xy);vec3 s=V*(J>.5?.96+.05*g:.88+.18*g)*(.93+.16*fb(q*H*4.));c=s*mix(vec3(.4,.42,.56),vec3(1.16,1.08,.98),df*sh*1.15);c+=vec3(1.)*step(.985,g)*df*sh*(J>.5?.5:.16);}
 else if(m>1.5){c=mix(C,vec3(1.),.05)*(.9+.12*ns(q*H*30.));c*=mix(vec3(.38,.4,.5),vec3(1.12,1.07,1.),df*sh*1.2);c+=.16*pow(max(0.,dot(reflect(vec3(0.,0.,-1.),n),l)),12.);}
 else if(Q>.5){float s=sand(q);if(s<.06&&h1(floor(gl_FragCoord.xy/2.))>.72&&s>.004)c=V*.7;else{gl_FragColor=vec4(0.,0.,0.,1.-mix(.42,1.,sh));return;}}
 else{c=texture2D(Y,clamp(q,0.,1.)).rgb;float s=sand(q);c*=mix(.42,1.,sh);c=mix(c,V*.8,smoothstep(.0,.06,s)*step(.72,h1(floor(gl_FragCoord.xy/2.)))*.85);}
 gl_FragColor=vec4(c,1.);}`;
S.buried = (o) => {
  if (!solid(o)) return; const { el } = o, d = el.dataset, cv = $('canvas', el), h = $('.x-ghosted', el), stg = $('.x-stg', el), tip = $('.x-tip2', el), film = $('.x-pic.film', el), img = film ? null : $('.x-pic img', el), W3 = 200, H3 = 120, g = new Float32Array(W3 * H3), hs = surface(W3, H3), pic = surface(8, 8), wd = surface(8, 8), im = hs.x.createImageData(W3, H3); let ink = inks(el), ck = 0, key = '', src = null, touched = false, idle = -9, lx = null, busy = 0;
  const base = (i) => { const x = i % W3, y = Math.floor(i / W3); return 0.8 + 0.1 * Math.sin(x * 0.07 + 1) * Math.cos(y * 0.09) + 0.06 * Math.sin(x * 0.19 + y * 0.13); }; for (let i = 0; i < g.length; i++) g[i] = base(i);
  const lay = () => { const w = cv.clientWidth, hh = cv.clientHeight, t = h ? lines(h) : null, k = [w, hh, t && t.l.join('/'), t && t.font(1), D.fonts && D.fonts.status, !!src].join(); if (k === key) return; key = k; const s = Math.min(1, 1400 / w), W4 = Math.round(w * s), H4 = Math.round(hh * s); pic.src.width = wd.src.width = W4; pic.src.height = wd.src.height = H4; const x = pic.x; { const a = x.createLinearGradient(0, 0, 0, H4), f = (c) => `rgb(${c.map((v) => Math.round(v * 255))})`; a.addColorStop(0, f(ink.E)); a.addColorStop(1, f(v3.mix(ink.E, ink.A, 0.6))); x.fillStyle = a; x.fillRect(0, 0, W4, H4); if (src) fill(x, src, 0, 0, W4, H4); } pic.v++;
    const y = wd.x; y.fillStyle = '#000'; y.fillRect(0, 0, W4, H4); if (t && t.l.length) { y.font = t.font(100); const ww = Math.max(...t.l.map((q) => y.measureText(q).width)), px = Math.min(100 * W4 * 0.86 / ww, H4 * 0.56 / t.l.length); y.font = t.font(px); y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillStyle = '#fff'; if ('filter' in y) y.filter = `blur(${Math.max(1, px * 0.02)}px)`; t.l.forEach((q, i) => y.fillText(q, W4 / 2, H4 * 0.48 + (i - (t.l.length - 1) / 2) * px * 0.98)); y.filter = 'none'; } wd.v++; };
  prep(el, 'buried', BURIED); pull(img, (q) => { src = q; });
  const dig = (x, y, dx, dy, k = 1) => { const asp = cv.clientWidth / Math.max(1, cv.clientHeight), cx = x * W3, cy = y * H3, r = d.brush / 100 * W3 / Math.max(1, asp / 1.3), l = Math.hypot(dx, dy) || 1, ry = r * asp * H3 / W3; for (let j = Math.max(0, Math.floor(cy - ry * 2)); j < Math.min(H3, cy + ry * 2); j++) for (let i = Math.max(0, Math.floor(cx - r * 2)); i < Math.min(W3, cx + r * 2); i++) { const u = (i - cx) / r, v = (j - cy) / ry, q = u * u + v * v; if (q > 4) continue; const n = j * W3 + i; g[n] = Math.max(0, g[n] - Math.exp(-q * 2.2) * 0.34 * k); const e = Math.exp(-((Math.sqrt(q) - 1.35) ** 2) * 14) * (0.55 + 0.45 * (u * dx + v * dy) / l); g[n] = Math.min(1.42, g[n] + e * 0.05 * k); } busy = 1; };
  const stroke = (x, y, k) => { if (lx) { const dx = x - lx[0], dy = y - lx[1], m = Math.min(14, Math.ceil(Math.hypot(dx, dy) / 0.02)); for (let i = 1; i <= m; i++) dig(lx[0] + dx * i / m, lx[1] + dy * i / m, dx, dy, k); } lx = [x, y]; };
  if (!EDIT) { stg.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); if (!touched) { touched = true; lx = null; if (tip) tip.style.opacity = 0; } idle = T; stroke((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, 1); }); stg.addEventListener('pointerleave', () => { lx = null; }); stg.style.touchAction = 'pan-y'; }
  for (let i = 0; i < (EDIT ? 90 : 60); i++) dig((EDIT ? 0.12 : 0.24) + i / 118, 0.48 + Math.sin(i * 0.33) * (EDIT ? 0.16 : 0.07), 1, 0, 1); // A first pass, so that something shows.
  o.run = (p, dt) => {
    if (T - ck > 1) { ink = inks(el); ck = T; } lay(); if (!EDIT && T - idle > 5 && has(el, 'demo')) { if (idle > 0) { idle = -9; lx = null; touched = false; } const q = T * 0.55; stroke(0.5 + 0.36 * Math.sin(q), 0.48 + 0.2 * Math.sin(q * 2.3 + 1), 0.8); }
    const back = +d.wind && !EDIT ? dt / d.wind * 2.2 : 0; if (back || busy) { for (let j = 0; j < H3; j++) for (let i = 0; i < W3; i++) { const n = j * W3 + i; if (i < W3 - 1) { const e = g[n] - g[n + 1]; if (e > 0.13 || e < -0.13) { const m = (e - Math.sign(e) * 0.13) * 0.24; g[n] -= m; g[n + 1] += m; } } if (j < H3 - 1) { const e = g[n] - g[n + W3]; if (e > 0.13 || e < -0.13) { const m = (e - Math.sign(e) * 0.13) * 0.24; g[n] -= m; g[n + W3] += m; } } if (back) g[n] += (base(n) - g[n]) * back * (0.6 + 0.4 * Math.sin(i * 0.15 - T)); } busy *= 0.96; if (busy < 0.02) busy = 0; }
    for (let i = 0; i < g.length; i++) { im.data[i * 4] = clamp(g[i] / 1.5) * 255; im.data[i * 4 + 3] = 255; } hs.x.putImageData(im, 0, 0); hs.v++; const a = 0.75 + P.sx * 0.5;
    view(cv, 'buried', BURIED, { ...ink, V: { sand: [0.86, 0.68, 0.44], snow: [0.93, 0.96, 1], soil: [0.3, 0.21, 0.15], theme: ink.C }[d.dirt], C: d.dirt === 'theme' ? ink.B : ink.C, H: [cv.clientWidth / Math.max(1, cv.clientHeight), 1], L: [-Math.sin(a) * 0.9, Math.cos(a) * 0.75], J: d.dirt === 'snow' ? 1 : 0, Q: film ? 1 : 0, O: [0, 0, 0], N: [1, 0, 0, 0, 1, 0, 0, 0, 1], F: 1 }, { U: hs, Y: pic, X: wd }, 1500);
  };
};

S.shards = (o) => {
  const { el } = o, d = el.dataset, n = +d.n, stg = $('.x-stg', el), room = $('.x-room3', el), it = $$('.x-shp', el), PV = 1500, bt = $$('.x-idx button', el); let key = ''; bt.forEach((b) => b.addEventListener('click', () => jump(o, (+b.dataset.to + 0.5) / n))); pullPage(o, stg, 1.8);
  const cut = it.map((x, k) => {
    const box = $('.x-pic', x), film = $('video', box), web = $('.wv', box), yt = web && /embed\/([\w-]{11})/.exec(web.dataset.src || ''); let im = web || film ? null : $('img', box); if (yt) { im = new Image(); im.src = `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`; } if (!im && !film && !web) return null; if (film || web) box.classList.add('live'); const ar = +box.dataset.ar, cx = +d.cuts, cy = Math.max(2, Math.round(cx / ar)), r = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7 + k * 19.3) * 43758.5453; return v - Math.floor(v) - 0.5; }, P2 = (i, j) => [i === 0 || i === cx ? i / cx : (i + r(i, j, 1) * 0.66) / cx, j === 0 || j === cy ? j / cy : (j + r(i, j, 2) * 0.66) / cy], l = []; box.classList.add('x-cutup');
    for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) { const q = [P2(i, j), P2(i + 1, j), P2(i + 1, j + 1), P2(i, j + 1)], m = [q.reduce((a, b) => a + b[0], 0) / 4, q.reduce((a, b) => a + b[1], 0) / 4], s = D.createElement('div'), c = im ? im.cloneNode() : D.createElement(film ? 'canvas' : 'i'); c.removeAttribute('id'); c.className = ''; if (im) { c.alt = ''; c.loading = 'eager'; } if (film) { c.width = 480; c.height = Math.round(480 / ar); } s.className = 'x-sd'; s.setAttribute('aria-hidden', 'true'); s.style.clipPath = `polygon(${q.map(([a, b]) => `${((a + (a - m[0]) * 0.012) * 100).toFixed(2)}% ${((b + (b - m[1]) * 0.012) * 100).toFixed(2)}%`).join(',')})`; s.append(c); box.append(s); l.push({ s, z: r(i, j, 3) * 2, m, c: film && c.getContext('2d') }); }
    return { box, l, ar, film, live: film || web };
  });
  o.run = (p) => {
    const vw = stg.clientWidth, vh = stg.clientHeight, a = p * n - 0.5, k2 = [vw, vh].join(), deep = Math.min(vw, vh) * d.deep / 100 * 0.62; if (key !== k2) { key = k2; cut.forEach((c) => { if (!c) return; const w = Math.min(vw * 0.74, vh * 0.66 * c.ar); c.box.style.width = w + 'px'; c.box.style.height = w / c.ar + 'px'; c.box.style.margin = `${-w / c.ar / 2}px 0 0 ${-w / 2}px`; c.l.forEach((q) => { const z = q.z * deep; q.s.style.transform = `translateZ(${z}px) scale(${(PV - z) / PV})`; q.s.style.transformOrigin = '50% 50%'; }); }); }
    // Every piece is sized for one viewpoint. Away from it, the picture is a cloud of splinters.
    const on = clamp(Math.round(a), 0, n - 1); it.forEach((x, k) => { const f = clamp(a, -0.5, n - 1) - k, m = Math.abs(f), t = clamp((m - 0.13) / 0.55), vis = m < 0.74, c = cut[k]; x.style.visibility = vis ? '' : 'hidden'; x.classList.toggle('on', k === on && m < 0.2); if (!vis || !c) return; const g = Math.sign(f) * (t * t * 1.25 + t * 0.15) * 74; c.box.style.transform = `translateZ(${-t * 260}px) rotateX(${P.sy * -4 + t * 16}deg) rotateY(${g + P.sx * 5}deg)`; c.box.style.setProperty('--o', clamp((0.74 - m) / 0.2).toFixed(3)); if (c.live) { const al = clamp((0.17 - m) / 0.05); c.box.style.setProperty('--al', al.toFixed(3)); c.live.style.transform = `translateZ(${deep + 4}px) scale(${(PV - deep - 4) / PV})`; if (c.film && al < 1 && c.film.readyState > 1) for (const q of c.l) { const w = c.film.videoWidth, h = c.film.videoHeight, k3 = Math.max(480 / w, q.c.canvas.height / h); q.c.drawImage(c.film, (480 - w * k3) / 2, (q.c.canvas.height - h * k3) / 2, w * k3, h * k3); } } x.style.zIndex = k === on ? 2 : 1; });
    bt.forEach((b, i) => (i === on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
  };
};

/* ---------- sound ---------- */
let AC = null, snd = null, sounding = false;
const audio = () => { if (!AC) { const C = W.AudioContext || W.webkitAudioContext; if (!C) return null; try { AC = new C(); } catch (e) { return null; } } if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; };
const tone = (f, len) => { if (!sounding || !snd || !('ticks' in snd.dataset)) return; const c = audio(); if (!c) return; const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f, c.currentTime); o.frequency.exponentialRampToValueAtTime(f * 0.6, c.currentTime + len); g.gain.setValueAtTime(0.05, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + len); o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + len); };
let bed = null;
function makeBed() {
  const vol = +snd.dataset.v / 100;
  if (snd.dataset.src) { const a = new Audio(snd.dataset.src); a.loop = true; a.volume = 0; const at = +(store('sessionStorage', 'ps-sat') || 0); if (at) a.addEventListener('loadedmetadata', () => { a.currentTime = at % (a.duration || 1e9); }, { once: true }); addEventListener('pagehide', () => store('sessionStorage', 'ps-sat', String(a.currentTime))); let t; const fade = (to, done) => { clearInterval(t); t = setInterval(() => { const d = to - a.volume; if (Math.abs(d) < 0.02) { a.volume = to; clearInterval(t); if (done) done(); } else a.volume = clamp(a.volume + d * 0.12); }, 40); }; return { on: () => a.play().then(() => fade(vol)), off: () => fade(0, () => a.pause()) }; }
  // The built-in tone: five soft notes, each swelling at its own pace, through a slow filter.
  const c = audio(); if (!c) return { on: () => Promise.reject(), off() {} }; const out = c.createGain(), lp = c.createBiquadFilter(); out.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(out); out.connect(c.destination); const sw = c.createOscillator(), sg = c.createGain(); sw.frequency.value = 0.04; sg.gain.value = 320; sw.connect(sg); sg.connect(lp.frequency); sw.start();
  [98, 146.8, 196, 246.9, 329.6].forEach((f, i) => { for (const dt of [-4, 5]) { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; o.detune.value = dt; g.gain.value = 0.055 / (1 + i * 0.4); l.frequency.value = 0.03 + i * 0.017; lg.gain.value = 0.045 / (1 + i * 0.4); l.connect(lg); lg.connect(g.gain); o.connect(g); g.connect(lp); o.start(); l.start(); } });
  const to = (v, s) => { out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(v, c.currentTime, s); }; return { on: () => { audio(); to(vol * 0.9, 1.2); return Promise.resolve(); }, off: () => to(0, 0.25) };
}
const sound = (on, keep = true) => { if (!snd) return; if (on) { if (!bed) bed = makeBed(); bed.on().then(() => { sounding = true; paintSnd(); }, () => { sounding = false; paintSnd(); }); } else { if (bed) bed.off(); sounding = false; paintSnd(); } if (keep) store('sessionStorage', 'ps-snd', on ? '1' : '0'); };
const paintSnd = () => { snd.setAttribute('aria-pressed', sounding); $('span', snd).textContent = sounding ? 'Sound on' : 'Sound off'; };
let hushed = false; const hush = (h) => { if (!snd) return; if (h && sounding) { hushed = true; sound(false, false); } else if (!h && hushed) { hushed = false; sound(true, false); } };

/* ---------- the whole site ---------- */
function gate() {
  const g = $('.x-gate'); if (!g) return R.classList.remove('x-gated'); const kind = g.dataset.gate, done = 'once' in g.dataset && store('sessionStorage', 'ps-in'); if (done) { g.remove(); return R.classList.remove('x-gated'); }
  g.showModal(); R.classList.add('x-gated'); let gone = false; requestAnimationFrame(() => R.classList.remove('x-turn'));
  const enter = (on) => { if (gone) return; gone = true; store('sessionStorage', 'ps-in', '1'); if (on && snd) sound(true); R.classList.remove('x-gated'); if (!moving) { g.close(); g.remove(); return; } g.classList.add('out'); setTimeout(() => { g.close(); g.remove(); dispatchEvent(new Event('ps-enter')); }, kind === 'start' ? 480 : 780); };
  g.addEventListener('cancel', (e) => { e.preventDefault(); enter(false); }); $$('[data-go]', g).forEach((b) => { if (kind !== 'hold') b.addEventListener('click', () => enter(b.dataset.go === 'on')); });
  if (kind === 'start') g.addEventListener('keydown', (e) => { if (!['Tab', 'Shift', 'Escape', 'Meta', 'Control', 'Alt'].includes(e.key) && !e.target.closest('.xg-no')) { e.preventDefault(); enter(true); } });
  if (kind === 'hold') {
    const b = $('.xg-go', g); if (!moving) return b.addEventListener('click', () => enter(true)); let f = 0, down = false, t = 0; const loop = (n) => { if (gone) return; const dt = t ? Math.min(0.25, (n - t) / 1000) : 0; t = n; f = clamp(f + (down ? dt / 1.1 : -dt * 1.8)); g.style.setProperty('--f', f.toFixed(3)); if (f >= 1) return enter(true); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    b.addEventListener('pointerdown', (e) => { if (!e.button) down = true; }); addEventListener('pointerup', () => { down = false; }); addEventListener('pointercancel', () => { down = false; }); b.addEventListener('contextmenu', (e) => e.preventDefault()); g.addEventListener('keydown', (e) => { if ([' ', 'Enter'].includes(e.key)) { e.preventDefault(); down = true; } }); g.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); down = false; });
    b.addEventListener('click', (e) => { if (e.detail === 0 && !down && f < 0.05) enter(true); }); // Switches and screen readers press rather than hold.
  }
}
function pages() {
  const v = $('.x-page'); if (!v) return R.classList.remove('x-turn'); const kind = v.dataset.change, ms = { fade: 380, curtain: 620, iris: 620, blocks: 660, static: 420 }[kind]; let noise = null;
  const fill = () => { if (kind === 'blocks' && !v.firstChild) for (let i = 0; i < 40; i++) { const c = D.createElement('i'); c.style.setProperty('--n', ((i * 17) % 40 / 40).toFixed(2)); v.appendChild(c); } if (kind === 'static') { const c = v.firstChild || v.appendChild(D.createElement('canvas')); c.width = 160; c.height = 90; const x = c.getContext('2d'), im = x.createImageData(160, 90); clearInterval(noise); const go = () => { for (let i = 0; i < im.data.length; i += 4) { const n = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = n; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); }; go(); noise = setInterval(go, 45); } };
  const clear = () => { clearInterval(noise); v.className = v.className.replace(/ (in|out)\b/g, ''); };
  if (R.classList.contains('x-turn') || W.PS_STILL) { fill(); store('sessionStorage', 'ps-pt', null); if (moving) { v.classList.add('out'); setTimeout(clear, ms + 250); } requestAnimationFrame(() => R.classList.remove('x-turn')); }
  if (W.PS_STILL || !moving) return;
  D.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; const a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return; let u; try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (u.origin !== location.origin || !/^(https?|file):$/.test(u.protocol) || (u.pathname === location.pathname && u.search === location.search) || /\.\w{2,5}$/.test(u.pathname.replace(/\.html?$/, ''))) return;
    e.preventDefault(); fill(); clear(); if (kind === 'static') fill(); v.classList.add('in'); store('sessionStorage', 'ps-pt', '1'); setTimeout(() => { location.href = u.href; }, ms);
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { clear(); store('sessionStorage', 'ps-pt', null); } });
}
function cursor() {
  const c = $('.x-cur'); if (!c || !moving || !matchMedia('(hover:hover) and (pointer:fine)').matches) return; const cross = c.classList.contains('xc-cross'), light = c.classList.contains('xc-light'), lab = 'label' in c.dataset, b = $('b', c), lag = c.classList.contains('xc-ring') ? 0.2 : c.classList.contains('xc-invert') ? 0.28 : 0.55; let x = P.px, y = P.py, seen = false;
  if (!light) D.body.classList.add('x-nocur');
  // Dialogs sit above everything else on the page, so the cursor moves into one while it is open.
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; const top = $('dialog[open]') || D.body; if (c.parentNode !== top) top.appendChild(c); if (!seen) { seen = true; x = e.clientX; y = e.clientY; c.classList.add('live'); } if (cross) { b.textContent = `${Math.round(e.clientX)}, ${Math.round(e.clientY)}`; return; } const t = e.target.closest ? e.target : D.body, link = t.closest('a,button,summary,.lb,label,[data-win]'), card = t.closest('a.x-card,a.x-pan,a.x-fp,a.pj,.lb,a.im'), play = t.closest('.yt,.x-play'), drag = !link && t.closest('.x-reel .x-stg,.x-w>header,.strip'); const say = !lab ? '' : play ? 'Play' : card ? 'View' : drag ? 'Drag' : ''; c.classList.toggle('link', !!link); c.classList.toggle('lab', !!say); if (say) b.textContent = say; });
  D.addEventListener('mouseleave', () => { c.classList.remove('live'); seen = false; });
  ticks.push(() => { x = lerp(x, P.px, lag); y = lerp(y, P.py, lag); c.style.transform = `translate3d(${x}px,${y}px,0)`; });
}
function headings() {
  const kind = (/\bxh-(\w+)/.exec(D.body.className) || [])[1]; if (!kind || !moving || EDIT) return; const hs = $$('main .h1,main .h2').filter((h) => !h.closest('.x-scn,.lbx,dialog,.g') && h.textContent.trim()); let n = 0;
  const cut = (node) => { for (const k of [...node.childNodes]) { if (k.nodeType === 1 && k.tagName !== 'BR') cut(k); if (k.nodeType !== 3) continue; const f = D.createDocumentFragment(); for (const w of k.data.split(/(\s+)/)) { if (!w) continue; if (/^\s+$/.test(w)) { f.append(w); continue; } const s = D.createElement('span'); s.className = 'xw'; for (const ch of kind === 'letters' ? [...w] : [w]) { const q = D.createElement('span'); q.className = 'xc'; q.style.setProperty('--n', n++); q.textContent = ch; s.append(q); } f.append(s); } k.replaceWith(f); } };
  const decode = (h) => { const l = $$('.xc', h).map((q) => [q, q.textContent]), t0 = performance.now(), G = '#/\\<>+=*%&@01'; l.forEach(([q]) => { q.parentNode.style.minWidth = q.offsetWidth + 'px'; }); const go = (t) => { const p = (t - t0) / 900; l.forEach(([q, w], i) => { const k = clamp(p * 1.6 - i * 0.12); q.textContent = k >= 1 ? w : [...w].map((ch, j) => (j / w.length < k ? ch : G[Math.floor(Math.random() * G.length)])).join(''); }); if (p < 1.4) requestAnimationFrame(go); else l.forEach(([q, w]) => { q.textContent = w; }); }; requestAnimationFrame(go); };
  // The words are read out whole, whatever is happening to the letters.
  hs.forEach((h) => { n = 0; if (kind !== 'split') { const say = h.innerText.replace(/\s+/g, ' ').trim(); cut(h); if (/^H\d$/.test(h.tagName) && (kind === 'letters' || kind === 'decode')) { h.setAttribute('aria-label', say); } } h.classList.add('x-wait'); });
  // Marks are measured and drawn once the words have come to rest.
  const landed = (h) => { if (!$('.ul', h)) return; const l = $$('.xc', h).length, ms = { rise: 900 + l * 55, letters: 600 + l * 22, focus: 1100 + l * 70, split: 800, decode: 1300 }[kind] || 1000; setTimeout(() => { h.classList.add('x-landed'); dispatchEvent(new CustomEvent('ps-marks', { detail: h })); }, ms + 40); };
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting || R.classList.contains('x-gated')) return; io.unobserve(e.target); e.target.classList.remove('x-wait'); e.target.classList.add('x-go'); if (kind === 'decode') decode(e.target); landed(e.target); }), { rootMargin: '0px 0px -8% 0px' }); const go = () => hs.forEach((h) => io.observe(h)); if (R.classList.contains('x-gated')) addEventListener('ps-enter', go, { once: true }); else go();
}
const ticks = [];
function smooth() {
  if (!moving || EDIT || !D.body.classList.contains('x-smooth')) return; let to = scrollY, cur = to, own = false; R.style.scrollBehavior = 'auto';
  const inner = (n, dy) => { for (; n && n !== D.body; n = n.parentElement) { const s = getComputedStyle(n).overflowY; if ((s === 'auto' || s === 'scroll') && n.scrollHeight > n.clientHeight + 1 && (dy > 0 ? n.scrollTop + n.clientHeight < n.scrollHeight - 1 : n.scrollTop > 0)) return true; } return false; };
  addEventListener('wheel', (e) => { if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY) || $('dialog[open]') || D.body.classList.contains('menu-open') || inner(e.target, e.deltaY)) return; e.preventDefault(); if (!own) cur = to = scrollY; own = true; to = clamp(to + e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1), 0, R.scrollHeight - innerHeight); }, { passive: false });
  addEventListener('keydown', () => { own = false; }); addEventListener('pointerdown', () => { own = false; }); addEventListener('ps-jump', () => { own = false; });
  ticks.push((dt) => { if (!own) return; cur = lerp(cur, to, 1 - Math.pow(0.0012, dt)); if (Math.abs(to - cur) < 0.4) { cur = to; own = false; } scrollTo({ top: cur, behavior: 'instant' }); });
}
function site() {
  snd = $('.x-snd'); if (snd) { snd.addEventListener('click', () => sound(!sounding)); D.addEventListener('pointerover', (e) => { if (sounding && e.pointerType !== 'touch' && e.target.closest('a,button') && !e.target.closest('a,button').contains(e.relatedTarget)) tone(880, 0.045); }); D.addEventListener('click', (e) => { if (e.target.closest('a,button')) tone(440, 0.08); });
    // Sound carries over to the next page, as soon as the browser allows it there.
    if (store('sessionStorage', 'ps-snd') === '1') { const go = () => { removeEventListener('pointerdown', go); removeEventListener('keydown', go); if (!sounding && store('sessionStorage', 'ps-snd') === '1') sound(true); }; if (snd.dataset.src) sound(true); addEventListener('pointerdown', go); addEventListener('keydown', go); } }
  gate(); pages(); cursor(); headings(); smooth();
  const bar = $('.x-bar'); if (bar) { const f = () => bar.style.setProperty('--sp', scrollY / Math.max(1, R.scrollHeight - innerHeight)); addEventListener('scroll', f, { passive: true }); f(); }
}
function hud() { const h = $('.x-hud'); if (!h) return; const tz = h.dataset.tz, z = (n) => String(Math.round(n)).padStart(3, '0'); let t; try { t = new Date().toLocaleTimeString('en-US', { timeZone: tz && tz !== 'UTC' ? tz : undefined, hour: '2-digit', minute: '2-digit', hour12: false }); } catch (e) { t = new Date().toTimeString().slice(0, 5); } $$('[data-t]', h).forEach((s) => { const v = s.dataset.t.replace('{time}', t).replace('{scroll}', Math.round(100 * scrollY / Math.max(1, R.scrollHeight - innerHeight)) + '%').replace('{x}', z(P.px)).replace('{y}', z(P.py)); if (s.textContent !== v) s.textContent = v; }); }

/* ---------- the clock everything runs on ---------- */
function step(dt) {
  for (const l of lives) l.step(dt);
  for (const o of scenes) {
    const r = (o.rect = o.el.getBoundingClientRect()); if (!o.run || r.bottom < -100 || r.top > innerHeight + 100) { o.seen = false; continue; }
    const trk = o.el.classList.contains('x-trk'), goal = o.auto && trk ? play(o, dt, r) : EDIT || !trk ? (trk || o.type === 'grow' ? o.still : 0) : clamp(-r.top / Math.max(1, r.height - innerHeight)); o.goal = goal; o.p = o.seen ? lerp(o.p, goal, 1 - Math.pow(0.0008, dt)) : goal; o.seen = true; if (Math.abs(o.p - goal) < 0.0002) o.p = goal; if (has(o.el, 'pointer')) o.run(o.p, dt); else { const was = { ...P }; Object.assign(P, { x: 0, y: 0, sx: 0, sy: 0, at: -9e9 }); try { o.run(o.p, dt); } finally { Object.assign(P, was); } }
  }
}
let slowTick = 0;
function frame(now) {
  if (!running) return; requestAnimationFrame(frame); if (D.hidden) { last = now; return; } const dt = Math.min(0.1, (now - last) / 1000 || 0.016); if (lives.length || scenes.length) pace((now - last) / 1000); last = now; T += dt;
  const k = 1 - Math.pow(0.004, dt); P.sx = lerp(P.sx, P.x, k); P.sy = lerp(P.sy, P.y, k); for (const f of ticks) f(dt); if (!R.classList.contains('x-gated')) step(dt); // Nothing is drawn behind a closed entrance.
  rest(now); if (now - slowTick > 200) { slowTick = now; hud(); for (const o of scenes) if (o.every && now - (o.ev || 0) > 5000) { o.ev = now; o.every(); } }
}
// Finds scenes and backdrops that are new on the page and lets go of ones that have left it.
function scan(isThumb) {
  thumb = !!isThumb; scenes = scenes.filter((o) => o.el.isConnected || (o.off && o.off(), false)); lives = lives.filter((o) => o.el.isConnected);
  $$('.x-live').forEach((el) => { if (!el.x) { el.x = true; const o = live(el); if (o) lives.push(o); } });
  if (moving) $$('.x-scn').forEach((el) => { if (el.x) return; el.x = true; const o = { el, type: el.dataset.scene, still: +el.dataset.still, p: 0, rect: el.getBoundingClientRect() }; if (S[o.type]) { S[o.type](o); player(o); scenes.push(o); } });
  // Thumbnails draw a few frames, then stop, so a page full of them stays light.
  if (thumb) { running = false; let n = 0; const go = () => { T += 0.6; quality = 0.6; try { step(0.4); } catch (e) {} if (++n < 7) setTimeout(go, n < 3 ? 60 : 450); else GL.free(); }; setTimeout(go, 80); return; }
  const need = scenes.length || lives.length || ticks.length || $('.x-hud');
  if (!moving) { quality = 1; lives.forEach((l) => l.step(0)); hud(); if (lives.length && !scan.calm) { scan.calm = true; let t; const again = () => { clearTimeout(t); t = setTimeout(() => lives.forEach((l) => l.step(0)), 120); }; addEventListener('scroll', again, { passive: true }); addEventListener('resize', again); } return; }
  if (need && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
}
addEventListener('pointermove', (e) => { P.px = e.clientX; P.py = e.clientY; P.x = e.clientX / innerWidth * 2 - 1; P.y = e.clientY / innerHeight * 2 - 1; P.at = T; }, { passive: true });
W.Immerse = { scan };
let begun = false; function begin() { if (begun) return; begun = true; site(); scan(); }
if (EDIT) scan();
// A page behind a password arrives in two steps, and site.js says when the real one is in place.
else { addEventListener('ps-page', () => { begun = false; begin(); }); if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', begin); else begin(); }
})();
