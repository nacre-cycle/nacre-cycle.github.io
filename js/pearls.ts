// Le collier de perles de l'accueil (0.159) : une vraie scène 3D (WebGL2, sans bibliothèque, sans réseau), une perle par jour du cycle en cours.
// Il se pose sur le cercle simple, qui reste dessous pour le clavier et les lecteurs d'écran, et reprend sa place si le téléphone ne sait pas dessiner en 3D.
// Aucun calcul de cycle ici : les jours et leurs couleurs viennent de ringtouch.ts.
import { S, on, commit, onLock, onRender, render } from './app.ts';
import { ringCommit, ringLive, ringNow, type RingNow } from './ringtouch.ts';

let ok: boolean | null = null;
export const canPearl = () => { if (ok === null) { try { ok = typeof WebGL2RenderingContext !== 'undefined'; } catch { ok = false; } } return ok; };
/** Pour les essais : fait croire que la 3D est disponible, ou non. */
export const setPearl = (v: boolean | null) => { ok = v; };
/** Avec les deux plus grandes tailles de texte, le cercle simple reste : le chiffre doit tenir en entier. */
export const pearly = () => canPearl() && S.state?.settings.ring !== 'simple' && (S.state?.settings.textSize || 0) < 3;
on('set-ring', () => commit((s) => { if (s.settings.ring === 'simple') delete s.settings.ring; else s.settings.ring = 'simple'; }));

/** Un collier à regarder, sans jour à choisir (grossesse, plaquette) : today.ts le pose avant chaque dessin de l'accueil, ou null. `today` à -1 : aucun jour marqué, toutes les perles pareilles. */
export interface Show { key: string; kinds: string[]; today: number }
let show: Show | null = null;
export const setShow = (x: Show | null) => { show = x; return !!x && pearly(); };
type Now = Omit<RingNow, 'kinds'> & { kinds: string[]; show?: boolean };

type Shape = (u: number, v: number) => number[][];
type Mesh = { vao: WebGLVertexArrayObject; n: number };
const TAU = Math.PI * 2, mod = (a: number, n: number) => ((a % n) + n) % n;
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let cv: HTMLCanvasElement | null = null, gl: WebGL2RenderingContext;

/* ---------- Matières et lumière ---------- */
const COMMON=`#version 300 es
precision highp float;precision highp sampler2DShadow;
uniform sampler2DShadow uS;uniform vec3 uL;uniform float uDark;
const vec2 P[12]=vec2[](vec2(-.33,-.41),vec2(-.84,-.07),vec2(-.7,.46),vec2(-.2,.62),vec2(.96,-.19),vec2(.47,-.48),vec2(.52,.77),vec2(.19,-.89),vec2(.51,.06),vec2(-.32,-.93),vec2(-.79,-.6),vec2(-.02,.05));
float shade(vec3 s,float r,float b){float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283,c=cos(a),d=sin(a),t=0.;
 for(int i=0;i<12;i++)t+=texture(uS,vec3(s.xy+mat2(c,d,-d,c)*P[i]*r,s.z-b));return t/12.;}
`;
const VS=`#version 300 es
in vec3 p;in vec3 n;uniform mat4 uM,uG,uVP,uSM;uniform mat3 uR;out vec3 vN,vW,vG,vO,vS;out vec3 vNg;
void main(){vec4 g=uM*vec4(p,1);vec4 w=uG*g;vec3 ng=normalize(uR*(n));vNg=ng;vN=mat3(uG)*ng;vW=w.xyz;vG=g.xyz;vO=p;vec4 s=uSM*g;vS=s.xyz*.5+.5;gl_Position=uVP*w;}`;
const FS=COMMON+`in vec3 vN,vW,vG,vO,vS,vNg;uniform vec3 uC,uEye;uniform float uNacre,uRough,uFloor;out vec4 o;
vec3 env(vec3 d,float r){ // un studio : ciel doux, grande fenêtre, mur lilas
 vec3 c=mix(vec3(.50,.40,.50),vec3(.98,.95,.97),smoothstep(-.7-r*.3,.8+r*.2,d.y));
 c+=vec3(.05,.02,.14)*smoothstep(.1,1.,d.x)+vec3(.16,.05,.06)*smoothstep(.1,1.,-d.x)*.6;
 float w=smoothstep(.93-r*.55,1.02-r*.02,dot(d,normalize(vec3(-.5,.75,.62))));c+=vec3(1.25,1.18,1.12)*w*mix(1.5,.75,r);
 c+=vec3(2.6,2.5,2.45)*(1.-r)*(1.-r)*smoothstep(.945,.965,dot(d,normalize(vec3(-.42,.62,.66))));
 return c*mix(1.,.72,uDark);}
float ns(vec3 q){return sin(q.x*3.1+sin(q.y*4.3+q.z*2.))*.5+sin(q.y*5.2+sin(q.z*3.7+q.x*2.6)*1.4)*.5;}
void main(){vec3 N=normalize(vN),V=normalize(uEye-vW),L=uL;float nv=clamp(dot(N,V),0.,1.),nl=dot(N,L);
 float s=shade(vS,.010,.004+.006*(1.-max(nl,0.)));
 float wrap=clamp((nl+.35)/1.35,0.,1.);wrap*=wrap;float lit=wrap*mix(.18,1.,s);
 float h=clamp((vG.z-uFloor)/.22,0.,1.),ao=mix(.52,1.,smoothstep(-.9,.7,normalize(vNg).z+h*.6));
 vec3 amb=env(N,1.)*.46*ao;
 vec3 c=uC;float t=nv*1.15+ns(vO)*.13;
 vec3 iri=.5+.5*cos(6.283*(t*1.05+vec3(.02,.36,.66)));
 c=mix(c,c*(.80+.42*iri),uNacre);
 vec3 warm=mix(c,c*c,.45);                         // la lumière entre un peu dans la matière
 vec3 col=warm*amb+mix(warm*1.12,c,s)*lit*vec3(1.12,1.06,1.0)*mix(.60,.52,uDark);
 float gl=1.-uRough,F=.03+.15*gl*gl+.7*pow(1.-nv,5.);vec3 R=reflect(-V,N);
 col+=env(R,uRough)*F*ao*mix(1.,.8+.5*iri.b,uNacre);
 vec3 Hh=normalize(L+V);float nh=clamp(dot(N,Hh),0.,1.);col+=(pow(nh,mix(40.,340.,gl))*mix(.1,1.5,gl*gl)+pow(nh,26.)*.16*gl)*s*vec3(1.,.98,.97);
 col+=(iri*.5+.5)*pow(1.-nv,2.6)*.16*uNacre*ao;
 col=col/(1.+col*.16);o=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);}`;
const FT=COMMON+`in vec3 vN,vW,vG,vO,vS,vNg;uniform vec4 uB[90];uniform int uN;uniform float uFloor;out vec4 o;
void main(){vec2 q=vG.xy;float r=length(q),a=0.;for(int i=0;i<uN;i++){vec3 d=uB[i].xyz-vec3(q,uFloor);float l=dot(d,d);a+=uB[i].w*uB[i].w*d.z/(l*sqrt(l));}
 a=1.-exp(-a*.85);a+=.5*smoothstep(.74,.62,r);
 float s=1.-shade(vS,.022,.002);float m=smoothstep(1.42,1.05,r)*smoothstep(0.,34.,gl_FragCoord.y);
 float k=clamp(s*mix(.26,.5,uDark)+a*mix(.22,.42,uDark),0.,.8)*m;
 o=vec4(mix(vec3(.30,.14,.30),vec3(.015,.008,.03),uDark)*k,k);}`;
const FD=`#version 300 es
precision mediump float;void main(){}`;
const prog=(v: string,f: string)=>{const p=gl.createProgram()!;for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t as number)!;gl.shaderSource(h,s as string);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h)||'');gl.attachShader(p,h)}
 gl.bindAttribLocation(p,0,'p');gl.bindAttribLocation(p,1,'n');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p)||'');const c: any={};return{p,u:(n: string)=>n in c?c[n]:c[n]=gl.getUniformLocation(p,n)}};
/* ---------- Volumes : une grille (u, v) donne un point et sa normale ---------- */
const mesh=(nu: number,nv: number,fn: Shape)=>{const a: number[]=[],ix: number[]=[];for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const[p,n]=fn(i/nu,j/nv);a.push(...p,...n)}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const k=i*(nv+1)+j;ix.push(k,k+nv+1,k+1,k+1,k+nv+1,k+nv+2)}
 const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);
 for(const l of[0,1]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,24,l*12)}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(ix),gl.STATIC_DRAW);return{vao,n:ix.length}};
const sph: Shape=(u,v)=>{const a=u*Math.PI,b=v*TAU,n=[Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)];return[n,n]};
const wire = (ra: number): Shape => (u, v) => { const t = u * TAU, b = v * TAU, R = [Math.sin(t), Math.cos(t)], q = 1 + Math.cos(b) * ra; return [[R[0] * q, R[1] * q, Math.sin(b) * ra], [R[0] * Math.cos(b), R[1] * Math.cos(b), Math.sin(b)]]; };
// plateau central : galet plat aux bords ronds, à peine bombé
const plate=(R: number,h: number): Shape=>(u,v)=>{const b=v*TAU,f=.62;let r,z,nr,nz;if(u<f){const x=u/f;r=(R-h)*x;z=h+.018*(1-x*x);nr=.036*x/(R-h);nz=1}else{const q=(u-f)/(1-f)*Math.PI;r=R-h+Math.sin(q)*h;z=Math.cos(q)*h;nr=Math.sin(q);nz=Math.cos(q)}
 const l=Math.hypot(nr,nz);return[[r*Math.cos(b),r*Math.sin(b),z],[nr/l*Math.cos(b),nr/l*Math.sin(b),nz/l]]};
/* ---------- Matrices (en colonnes) ---------- */
const mul=(a: Float32Array,b: Float32Array)=>{const o=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
const TS=(x: number,y: number,z: number,s: number)=>new Float32Array([s,0,0,0,0,s,0,0,0,0,s,0,x,y,z,1]),ID=TS(0,0,0,1),I3=new Float32Array([1,0,0,0,1,0,0,0,1]);
const RX=(a: number)=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1])},RY=(a: number)=>{const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1])};
/** Distance de l'œil, demi-largeur visible, hauteur du sol, inclinaison (radians : 0 = tout à fait de face). */
const D = 5.2, HALF = 1.25, UP = 0.065, FLOOR = -0.115, TILT = 0.2, SZ = 1024;
const lin = (h: string) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const PEARL = lin('#F1E7E6');
const tones = (per: string, pre: string, fer: string, ovu: string): Record<string, number[]> => ({ period: lin(per), bleed: lin(per), predicted: lin(pre), fertile: lin(fer), ovulation: lin(ovu), done: lin(fer) });
/** Les perles suivent les couleurs choisies dans Affichage, comme la bande et la légende (0.166 ; mêmes sens que --k-… dans styles.css). */
const TONES: Record<string, Record<string, number[]>> = { perle: tones('#D8708F', '#EDB9C7', '#A890EA', '#7D5FDB'), lagon: tones('#E0675E', '#F2B8B0', '#58BBB6', '#23807E'), sauge: tones('#C46A4E', '#E9BFB0', '#8DB699', '#4C7A5B'), aurore: tones('#D2557A', '#F0B6C8', '#E0B554', '#A8760F'), nuit: tones('#D35D8A', '#F0B8CE', '#83A3EA', '#3F68C6') };
let COL = TONES.perle;
const tint = () => { COL = TONES[document.documentElement.dataset.palette || ''] || TONES.perle; };
const PLATE = lin('#FDF6F5'), PLATE_D = lin('#EDE2F6'), WIRE = lin('#EFE3E6'), INK = lin('#3A3342'), WHITE = lin('#FBF3F1');
let G: Record<string, ReturnType<typeof prog>>, M: Record<string, Mesh>, sdw: WebGLTexture, fbo: WebGLFramebuffer, ready = false;
function init() {
  G = { a: prog(VS, FS), t: prog(VS, FT), d: prog(VS, FD) };
  M = { s: mesh(32, 44, sph), q: mesh(1, 1, (u, v) => [[(v * 2 - 1) * 1.6, (u * 2 - 1) * 1.6, 0], [0, 0, 1]]), pl: mesh(40, 72, plate(0.64, 0.055)), st: mesh(120, 8, wire(0.009)), h: mesh(64, 12, wire(0.034)) } as any;
  sdw = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, sdw); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SZ, SZ);
  for (const [k, v] of [[gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  fbo = gl.createFramebuffer()!; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sdw, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.enable(gl.DEPTH_TEST); ready = true;
}

/* ---------- État : `cur` est la position (en jours, avec décimales) de la perle de devant ---------- */
let now: Now | null = null, L = 28, cur = 0, vel = 0, target = 0, yaw = 0, tY = 0, sway = 0, rx = 0, ry = 0, lean = 0, raf = 0, last = 0, seen = false, q = 0, slow = 0, frames = 0;
/** Au repos : `clock` avance seulement quand on regarde, `awake` est le dernier geste, `tired` : ce téléphone peine, il reste immobile. */
let clock = 0, awake = 0, drawn = 0, tired = false;
/** Un nouveau cycle commence : le collier fait un demi-tour, lentement, et se pose sur le premier jour (0.165). */
let turning = false;
export const newCycle = (a: Now | null, b: Now): boolean => !!a && !a.show && !b.show && b.today < 7 && Date.parse(b.key) - Date.parse(a.key) >= 15 * 864e5;
const near = (i: number) => mod(i - cur + L / 2, L) - L / 2;
interface Bead { i: number; r: number; x: number; y: number; z: number }
/** Une perle par jour ; celle de devant grossit, se soulève et écarte ses voisines. Cycle long : des perles plus petites. */
function beads(): Bead[] {
  const step = TAU / L, plain = now!.today < 0, k = Math.min(1, 28 / L), o: Bead[] = [], head = (clock / 12) * L;
  for (let i = 0; i < L; i++) {
    const d = near(i), g = plain ? 0 : Math.exp(-(d * d) / 0.42), b = (COL[now!.kinds[i]] || plain ? 0.088 : 0.07) * k, w = sway * Math.exp(-((mod(i - head + L / 2, L) - L / 2) ** 2) / (L * 0.16)), r = (b + (0.168 - b) * g) * (1 + 0.06 * w * (1 - g) + 0.018 * sway * g * Math.sin(clock * 1.5));
    const f = plain ? step * i : step * d + (0.224 - step * 0.42) * Math.tanh(d / 0.8) * (1 - Math.abs(d) / (L / 2));
    o.push({ i, r, x: Math.sin(f), y: -Math.cos(f), z: g * 0.1 + (r - 0.088) * 0.35 + 0.05 * w * k });
  }
  return o;
}
const pose = () => mul(RX(-(TILT + lean + ry)), RY(yaw + rx));
const box = () => cv!.parentElement as HTMLElement;
function draw() {
  if (!ready || !now || !cv?.isConnected) return;
  const W = cv.width, H = cv.height, G4 = pose(); G4[13] = UP;
  const dk = document.documentElement.dataset.theme === 'dark' ? 1 : 0;
  const w0 = [-0.46, 0.62, 0.64], l = Math.hypot(...w0), Lw = w0.map((x) => x / l), z = [0, 1, 2].map((i) => G4[i * 4] * Lw[0] + G4[i * 4 + 1] * Lw[1] + G4[i * 4 + 2] * Lw[2]);
  const F = D / HALF, zn = 2, zf = 9, VP = new Float32Array([F, 0, 0, 0, 0, F * W / H, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]); VP[14] += -D * VP[10]; VP[15] = D;
  // la lumière, vue depuis le collier
  const xl = Math.hypot(z[1], z[2]) || 1, X = [0, z[2] / xl, -z[1] / xl], Y = [z[1] * X[2] - z[2] * X[1], z[2] * X[0] - z[0] * X[2], z[0] * X[1] - z[1] * X[0]], s = 1 / 1.6, zs = -1 / 2.2;
  const SM = new Float32Array([X[0] * s, Y[0] * s, z[0] * zs, 0, X[1] * s, Y[1] * s, z[1] * zs, 0, X[2] * s, Y[2] * s, z[2] * zs, 0, 0, 0, 0, 1]);
  const B = beads(), T = B[now.today], items: [Mesh, Float32Array, Float32Array, number[], number, number][] = [
    [M.pl, TS(0, 0, FLOOR + 0.052, now.today < 0 ? 1.2 : 1), I3, dk ? PLATE_D : PLATE, 0.5, 0.3], [M.st, ID, I3, WIRE, 0, 0.6]];
  if (T) items.push([M.h, TS(T.x, T.y, T.z, T.r * 1.2 + 0.012), I3, dk ? WHITE : INK, 0, 0.6]);
  for (const b of B) {
    const c = Math.cos(b.i * 2 + clock * 0.22), d = Math.sin(b.i * 2 + clock * 0.22), col = COL[now.kinds[b.i]];
    items.push([M.s, new Float32Array([c * b.r, d * b.r, 0, 0, -d * b.r, c * b.r, 0, 0, 0, 0, b.r, 0, b.x, b.y, b.z, 1]), new Float32Array([c, d, 0, -d, c, 0, 0, 0, 1]), col || PEARL, col ? 0.7 : 1, 0.1]);
  }
  const pass = (P: any) => { for (const [g, m, R, c, na, ro] of items) { gl.uniformMatrix4fv(P.u('uM'), false, m); if (P === G.a) { gl.uniformMatrix3fv(P.u('uR'), false, R); gl.uniform3fv(P.u('uC'), c); gl.uniform1f(P.u('uNacre'), na); gl.uniform1f(P.u('uRough'), ro); } gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, gl.UNSIGNED_SHORT, 0); } };
  // 1. les ombres
  gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(G.d.p);
  gl.uniformMatrix4fv(G.d.u('uG'), false, ID); gl.uniformMatrix4fv(G.d.u('uVP'), false, SM); pass(G.d);
  // 2. l'image
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, sdw);
  for (const P of [G.t, G.a]) {
    gl.useProgram(P.p); gl.uniformMatrix4fv(P.u('uG'), false, G4); gl.uniformMatrix4fv(P.u('uVP'), false, VP); gl.uniformMatrix4fv(P.u('uSM'), false, SM); gl.uniform1i(P.u('uS'), 0); gl.uniform3fv(P.u('uL'), Lw); gl.uniform1f(P.u('uDark'), dk); gl.uniform1f(P.u('uFloor'), FLOOR);
    if (P === G.t) { gl.uniformMatrix4fv(P.u('uM'), false, TS(0, 0, FLOOR, 1)); gl.uniformMatrix3fv(P.u('uR'), false, I3); gl.uniform4fv(P.u('uB'), new Float32Array(B.flatMap((b) => [b.x, b.y, b.z, b.r]))); gl.uniform1i(P.u('uN'), L); gl.depthMask(false); gl.bindVertexArray(M.q.vao); gl.drawElements(gl.TRIANGLES, M.q.n, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); }
    else { gl.uniform3f(P.u('uEye'), 0, 0, D); pass(P); }
  }
  // Le chiffre est posé sur le plateau, avec la même perspective.
  const disc = document.getElementById('rdisc'), K = box().offsetWidth / 2 / HALF;
  if (disc) disc.style.transform = `translate(-50%, -50%) perspective(${D * K}px) translateY(${-UP * K}px) rotateX(${TILT + lean + ry}rad) rotateY(${yaw + rx}rad) translateZ(${(FLOOR + 0.12) * K}px)`;
}

/* ---------- Mouvement : de l'élan, puis la perle se pose sur un jour ; au repos, plus rien ne se calcule ---------- */
let g: { id: number; how: 'ring' | 'turn'; x: number; y: number; a: number; m: number; t: number; i: number } | null = null;
const wake = () => { if (!raf && ready) { last = 0; raf = requestAnimationFrame(tick); } };
function tick(t: number) {
  raf = 0;
  if (!now || !cv?.isConnected) return;
  const dt = Math.min(0.033, last ? (t - last) / 1000 : 0.016), calm = still(); let live = !!g;
  // Un téléphone qui peine : une image un peu moins fine plutôt qu'un collier qui saccade.
  if (last) { frames++; if (t - last > 40) slow++; if (frames >= 24) { if (slow > 12) { if (q < 2) { q++; size(); } else tired = true; } frames = slow = 0; } }
  last = t;
  if (g?.how !== 'ring') {
    if (calm) { cur = target; vel = 0; }
    else { for (let i = 0; i < 4; i++) { const h = dt / 4; vel += ((target - cur) * (turning ? 16 : 95) - vel * (turning ? 7.2 : 17)) * h; cur += vel * h; } if (Math.abs(target - cur) < 0.0008 && Math.abs(vel) < 0.004) { cur = target; vel = 0; turning = false; } else live = true; }
  }
  const e = 1 - Math.exp(-dt * (g ? 20 : 5)); yaw += (tY - yaw) * e; lean += (0 - lean) * e; if (Math.abs(tY - yaw) + Math.abs(lean) > 0.0006) live = true;
  // Au repos, le collier respire : il se balance un peu et une vague douce passe de perle en perle. 30 images par seconde suffisent.
  // Rien ne tourne caché par une fiche ou hors de l'écran ; au bout d'une minute sans geste, il s'endort jusqu'au prochain.
  const moving = live, idle = !calm && !tired && !g && t - awake < 60000;
  if (!moving && idle && hidden()) return;
  clock += dt; sway += ((idle ? 1 : 0) - sway) * (1 - Math.exp(-dt * 1.4)); rx = Math.sin(clock * 0.95) * 0.065 * sway; ry = Math.cos(clock * 0.7) * 0.022 * sway;
  if (idle || sway > 0.004) live = true; else sway = rx = ry = 0;
  if (moving || !live || t - drawn > 30) { drawn = t; draw(); }
  if (live && !raf) raf = requestAnimationFrame(tick);
}
const hidden = () => { if (S.sheets.length || document.hidden) return true; const b = cv!.getBoundingClientRect(); return b.bottom < 20 || b.top > innerHeight; };
const stir = () => { awake = performance.now(); if (cv?.isConnected) wake(); };
for (const n of ['pointerdown', 'scroll', 'visibilitychange', 'keydown']) document.addEventListener(n, stir, { passive: true });
function size() {
  const b = box().getBoundingClientRect(), dpr = Math.min([2.5, 1.6, 1][q], window.devicePixelRatio || 1), w = Math.max(1, Math.round(b.width * dpr)), h = Math.max(1, Math.round(b.height * dpr));
  if (cv!.width !== w || cv!.height !== h) { cv!.width = w; cv!.height = h; }
}
function off() { cv?.remove(); if (raf) cancelAnimationFrame(raf); raf = 0; g = null; now = null; }
const fail = () => { ok = false; ready = false; off(); render(); };
onLock(() => { off(); seen = false; if (ready) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT); } });
onRender(() => {
  const host = document.getElementById('ring');
  if (!host?.classList?.contains('pearls') || S.locked) { if (cv) off(); return; }
  const n: Now | null = show ? { ...show, sel: Math.max(0, show.today), show: true } : ringNow(); if (!n) { if (cv) off(); return; }
  if (!cv) {
    cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    try { gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }) as WebGL2RenderingContext; if (gl) init(); } catch { ready = false; }
    if (!ready) { cv = null; setTimeout(fail, 0); return; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; if (raf) cancelAnimationFrame(raf); raf = 0; });
    cv.addEventListener('webglcontextrestored', () => { try { init(); wake(); } catch { fail(); } });
  }
  const same = !!now && now.key === n.key && now.kinds.length === n.kinds.length;
  const fresh = !same && !still() && newCycle(now, n);
  now = n; L = n.kinds.length; tint();
  host.prepend(cv); size();
  if (fresh) { vel = 0; target = n.sel; cur = n.sel - L / 2; turning = true; g = null; awake = performance.now(); }
  else if (!same) { vel = 0; turning = false; target = n.sel; cur = !seen && !still() ? n.sel - Math.min(7, L / 4) : n.sel; if (!seen) { seen = true; lean = -0.12; yaw = -0.14; } awake = performance.now(); }
  else if (!g) target = cur + near(n.sel);
  draw(); wake();
});
window.addEventListener('resize', () => { if (cv?.isConnected && ready) { size(); wake(); } });

/* ---------- Doigt : le rayon part de l'œil et touche le plan du collier ---------- */
function ray(e: PointerEvent) {
  const b = cv!.getBoundingClientRect(), K = b.width / 2 / HALF, m = pose(), d = [(e.clientX - b.left - b.width / 2) / K, -(e.clientY - b.top - b.height / 2) / K, -D], o = [0, -UP, D], n = [m[8], m[9], m[10]];
  const t = -(o[0] * n[0] + o[1] * n[1] + o[2] * n[2]) / (d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), p = [0, 1, 2].map((i) => o[i] + d[i] * t);
  const x = p[0] * m[0] + p[1] * m[1] + p[2] * m[2], y = p[0] * m[4] + p[1] * m[5] + p[2] * m[6];
  return { x, y, a: Math.atan2(x, y) };
}
document.addEventListener('pointerdown', (e) => {
  const at = e.target as Element;
  if (g || !now || !cv?.isConnected || !at.closest?.('#ring.pearls') || e.button > 0) return;
  const how = now.show || at.closest('#rdisc') ? 'turn' : 'ring';
  if (how === 'ring' && !at.closest('.phit')) return;
  turning = false; g = { id: e.pointerId, how, x: e.clientX, y: e.clientY, a: ray(e).a, m: 0, t: performance.now(), i: now.sel };
  if (how === 'ring') { e.preventDefault(); vel = 0; target = cur; try { at.setPointerCapture(e.pointerId); } catch {} }
  wake();
});
document.addEventListener('pointermove', (e) => {
  if (!g || e.pointerId !== g.id || !now) return;
  g.m = Math.max(g.m, Math.hypot(e.clientX - g.x, e.clientY - g.y));
  if (g.how === 'turn') { tY = 0.2 * Math.tanh((e.clientX - g.x) / 110); wake(); return; }
  const a = ray(e).a, t = performance.now(), s = (mod(a - g.a + Math.PI, TAU) - Math.PI) / (TAU / L), h = Math.max(0.004, (t - g.t) / 1000);
  g.a = a; g.t = t; cur += s; vel = vel * 0.6 + (s / h) * 0.4;
  const i = mod(Math.round(cur), L);
  if (i !== g.i && g.m > 6) { g.i = i; ringLive(i); try { navigator.vibrate?.(3); } catch {} }
  wake();
});
const done = (e: PointerEvent) => {
  if (!g || e.pointerId !== g.id) return;
  const { how, m, t, i } = g, cancel = e.type === 'pointercancel';
  g = null; tY = 0;
  if (!now || !cv?.isConnected) return;
  if (how === 'turn') {
    // Le centre a été tourné, pas touché : le clic qui suit n'ouvre rien.
    if (m > 8 && !cancel) { const no = (c: Event) => { c.stopPropagation(); c.preventDefault(); }; document.addEventListener('click', no, { capture: true, once: true }); setTimeout(() => document.removeEventListener('click', no, true), 60); }
    wake(); return;
  }
  let to = i;
  if (m < 7 && !cancel) { const p = ray(e); vel = 0; to = beads().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0].i; try { navigator.vibrate?.(6); } catch {} }
  else { if (cancel || performance.now() - t > 90) vel = 0; vel = Math.max(-40, Math.min(40, vel)); to = mod(Math.round(cur + vel * 0.2), L); }
  target = cur + (mod(to - (cur + vel * 0.2) + L / 2, L) - L / 2) + vel * 0.2;
  ringCommit(to);
};
document.addEventListener('pointerup', done);
document.addEventListener('pointercancel', done);

/* ---------- Une seule grande perle (respiration, périnée) : la même matière, dans son propre canevas. Le style de la fiche la fait grandir et rétrécir ; ici elle tourne doucement, et le doigt la fait rouler. ---------- */
const keep = () => ({ gl, G, M, sdw, fbo, ready });
const use = (c: ReturnType<typeof keep>) => { ({ gl, G, M, sdw, fbo, ready } = c); };
const BIG = lin('#FFF6F6');
let big: { cv: HTMLCanvasElement; c: ReturnType<typeof keep>; ball: Mesh } | null = null, bigRaf = 0, bigAt = 0, bigUp = 0, ax = 0.35, ay = 0, wx = 0, wy = 0, hold: { id: number; x: number; y: number } | null = null, noBig = false;
function bigInit(cv: HTMLCanvasElement) {
  const was = keep();
  try {
    gl = cv.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true }) as WebGL2RenderingContext;
    if (!gl) return null;
    init();
    const ball = mesh(72, 96, sph);
    // Rien ne lui fait d'ombre : la carte des ombres reste vide.
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.clear(gl.DEPTH_BUFFER_BIT); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { cv, c: keep(), ball };
  } catch { return null; } finally { use(was); }
}
function bigDraw(col: number[]) {
  const was = keep(); use(big!.c);
  const { cv, ball } = big!, half = 1.03, F = D / half, zn = 2, zf = 9, VP = new Float32Array([F, 0, 0, 0, 0, F, 0, 0, 0, 0, (zf + zn) / (zn - zf), -1, 0, 0, 2 * zf * zn / (zn - zf), 0]); VP[14] += -D * VP[10]; VP[15] = D;
  const l = Math.hypot(0.46, 0.62, 0.64), m = mul(RX(ax), RY(ay)), P = G.a;
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindTexture(gl.TEXTURE_2D, sdw); gl.useProgram(P.p);
  gl.uniformMatrix4fv(P.u('uG'), false, ID); gl.uniformMatrix4fv(P.u('uVP'), false, VP); gl.uniformMatrix4fv(P.u('uSM'), false, TS(0, 0, 0, 0.5)); gl.uniform1i(P.u('uS'), 0); gl.uniform3f(P.u('uL'), -0.46 / l, 0.62 / l, 0.64 / l);
  gl.uniform1f(P.u('uDark'), document.documentElement.dataset.theme === 'dark' ? 1 : 0); gl.uniform1f(P.u('uFloor'), -3); gl.uniform3f(P.u('uEye'), 0, 0, D);
  gl.uniformMatrix4fv(P.u('uM'), false, m); gl.uniformMatrix3fv(P.u('uR'), false, new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]])); gl.uniform3fv(P.u('uC'), col); gl.uniform1f(P.u('uNacre'), 0.62); gl.uniform1f(P.u('uRough'), 0.36);
  gl.bindVertexArray(ball.vao); gl.drawElements(gl.TRIANGLES, ball.n, gl.UNSIGNED_SHORT, 0);
  use(was);
}
function bigTick(t: number) {
  bigRaf = 0;
  const host = big?.cv.parentElement;
  if (!host?.isConnected || document.hidden) return;
  // Hors d'une fiche (respiration), elle s'endort après une minute sans toucher, comme le collier (0.168).
  if (!hold && t - bigUp > 60000 && !host.closest('.sheet')) return;
  if (t - bigAt > 30) {
    const dt = Math.min(0.06, (t - bigAt) / 1000), calm = still(), e = Math.exp(-dt * 1.6); bigAt = t;
    if (!hold) { ax += wx * dt; ay += wy * dt; wx *= e; wy = calm ? wy * e : 0.32 + (wy - 0.32) * e; }
    bigDraw(host.dataset.pearl === 'lilac' ? COL.fertile : BIG);
    if (calm && !hold && Math.abs(wx) + Math.abs(wy) < 0.01) return;
  }
  bigRaf = requestAnimationFrame(bigTick);
}
const bigWake = () => { bigUp = performance.now(); if (!bigRaf && big?.cv.isConnected) bigRaf = requestAnimationFrame(bigTick); };
onRender(() => {
  const host = document.querySelector<HTMLElement>('[data-pearl]');
  if (!host?.prepend || noBig || !canPearl() || S.state?.settings.ring === 'simple') { big?.cv.remove(); return; }
  if (!big) {
    const cv = document.createElement('canvas'); big = bigInit(cv);
    if (!big) { noBig = true; return; }
    cv.addEventListener('webglcontextlost', () => { noBig = true; cv.parentElement?.classList.remove('p3'); cv.remove(); big = null; });
  }
  const n = Math.round(host.offsetWidth * Math.min(2.5, window.devicePixelRatio || 1)) || 300;
  if (big.cv.width !== n) big.cv.width = big.cv.height = n;
  host.classList.add('p3'); host.prepend(big.cv); bigDraw(host.dataset.pearl === 'lilac' ? COL.fertile : BIG); bigWake();
});
document.addEventListener('visibilitychange', bigWake);
document.addEventListener('pointerdown', (e) => { if (!hold && (e.target as Element).closest?.('[data-pearl].p3')) { hold = { id: e.pointerId, x: e.clientX, y: e.clientY }; wx = wy = 0; bigWake(); } });
document.addEventListener('pointermove', (e) => { if (hold?.id !== e.pointerId) return; const dx = e.clientX - hold.x, dy = e.clientY - hold.y; hold.x = e.clientX; hold.y = e.clientY; ay += dx * 0.014; ax += dy * 0.014; wy = wy * 0.5 + dx * 0.4; wx = wx * 0.5 + dy * 0.4; bigWake(); });
for (const k of ['pointerup', 'pointercancel']) document.addEventListener(k, (e) => { if (hold?.id === (e as PointerEvent).pointerId) hold = null; });
