// Câmera de cinema feita de pontos, desenhada aqui mesmo em WebGL, sem biblioteca. Ela olha para o mouse e, com `mergulho`, a pessoa entra pela lente.
const VS = `attribute vec3 p;attribute vec3 n;attribute vec4 r;uniform float f,t,w,k;uniform vec2 g,m,a;uniform vec3 c;varying vec4 v;
mat3 ry(float x){float s=sin(x),o=cos(x);return mat3(o,0.,-s,0.,1.,0.,s,0.,o);}mat3 rx(float x){float s=sin(x),o=cos(x);return mat3(1.,0.,0.,0.,o,s,0.,-s,o);}
void main(){float e=clamp(f*1.7-r.x*.7,0.,1.);e=1.-pow(1.-e,3.);mat3 R=rx(g.y)*ry(g.x);
vec3 o=p;if(r.w>1.5){float g=t*.22+sin(t*.7)*.25,S=sin(g),K=cos(g);o.xy=mat2(K,S,-S,K)*o.xy;}vec3 q=R*o,N=R*n;vec3 s=vec3(r.y-.5,r.z-.5,r.w-.5)*vec3(9.,6.,7.);q=mix(s,q,e);q+=N*(sin(t*1.3+r.x*40.)*.004+max(0.,sin(t*.8-p.z*3.+p.y*2.)-.93)*1.1*r.y);
vec3 d=q-c;float z=-d.z;vec2 u=d.xy*2.35/max(z,.05);u.x/=a.x;vec2 h=u-m;h.x*=a.x;float l=length(h);u+=vec2(h.x/a.x,h.y)/max(l,.001)*k*.07*exp(-l*l*26.)*(.4+r.y);
gl_Position=vec4(u+vec2(0.,c.y*0.),clamp(z*.05-.2,-1.,1.),1.);if(z<.06)gl_Position=vec4(9.);
float L=max(dot(N,normalize(vec3(-.55,.75,.6))),0.),B=pow(max(dot(N,normalize(vec3(.95,.15,.1))),0.),2.),T=smoothstep(-.02,.22,dot(N,normalize(-d)));
vec3 C=mix(vec3(.24,.11,.56),vec3(1.,.97,1.),pow(L,1.1))+vec3(.55,.22,1.)*B*.95;C=mix(C,vec3(.72,.45,1.),(1.-e)*.8);
if(r.w>1.5){float y=r.w-2.;C=mix(vec3(.45,.20,1.),vec3(1.,.72,.95),y)*(0.75+.5*sin(t*.8+y*9.+r.x*4.));T=max(T,.35);}
v=vec4(C,mix(.5,T,e)*(.7+.3*r.x)*smoothstep(.06,.5,z));gl_PointSize=clamp(w*(.7+r.x*.7)/z,1.,w*1.6);}`;
const FS = `precision mediump float;varying vec4 v;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q);if(d>.25)discard;gl_FragColor=vec4(v.rgb,1.)*v.a*smoothstep(.25,.1,d);}`;
const sorte = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
function modelo(Q) {
  const P = [], V = (x, y, z, a, b, c, luz) => P.push(x, y, z, a, b, c, sorte(), sorte(), sorte(), luz === undefined ? sorte() : 2 + luz);
  const caixa = (x0, x1, y0, y1, z0, z1, D = 1) => {
    const S = [x1 - x0, y1 - y0, z1 - z0], O = [x0, y0, z0];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 2, 0]]) for (const lado of [0, 1]) { const N = [0, 0, 0]; N[k] = lado ? 1 : -1; const n = Math.round(S[i] * S[j] * Q * D); for (let q = 0; q < n; q++) { const p = [0, 0, 0]; p[i] = O[i] + sorte() * S[i]; p[j] = O[j] + sorte() * S[j]; p[k] = O[k] + lado * S[k]; V(...p, ...N); } }
    for (const [i, j, k] of [[0, 1, 2], [1, 0, 2], [2, 0, 1]]) for (const a of [0, 1]) for (const b of [0, 1]) { const n = Math.round(S[i] * Q * .16); for (let q = 0; q < n; q++) { const p = [0, 0, 0], N = [0, 0, 0]; p[i] = O[i] + q / n * S[i]; p[j] = O[j] + a * S[j]; p[k] = O[k] + b * S[k]; N[j] = (a - .5) * 1.414; N[k] = (b - .5) * 1.414; V(...p, ...N); } }
  };
  // Tubo ao longo de z, com raio que muda de r0 para r1 e, se `d`, ranhuras de pegada.
  const tubo = (X, Y, r0, r1, z0, z1, D = 1, dente = 0, dentro = 1) => { const c = Math.hypot(z1 - z0, r1 - r0), n = Math.round(6.28 * (r0 + r1) / 2 * c * Q * D), nz = -(r1 - r0) / c, nr = (z1 - z0) / c; for (let q = 0; q < n; q++) { let a = sorte() * 6.2832; if (dente) a = Math.round(a / 6.2832 * dente) / dente * 6.2832 + (sorte() - .5) * .03; const t = sorte(), r = r0 + (r1 - r0) * t; V(X + Math.cos(a) * r, Y + Math.sin(a) * r, z0 + (z1 - z0) * t, Math.cos(a) * nr * dentro, Math.sin(a) * nr * dentro, nz * dentro); } };
  const aro = (X, Y, r, z, D = 1, luz) => { const n = Math.round(6.28 * r * Q * .2 * D); for (let q = 0; q < n; q++) { const a = q / n * 6.2832; V(X + Math.cos(a) * r, Y + Math.sin(a) * r, z, Math.cos(a) * .5, Math.sin(a) * .5, .7, luz); } };
  const disco = (X, Y, r0, r1, z, D = 1) => { const n = Math.round(3.14 * (r1 * r1 - r0 * r0) * Q * D); for (let q = 0; q < n; q++) { const a = sorte() * 6.2832, r = Math.sqrt(r0 * r0 + sorte() * (r1 * r1 - r0 * r0)); V(X + Math.cos(a) * r, Y + Math.sin(a) * r, z, 0, 0, 1); } };
  caixa(-.6, .6, -.52, .52, -1.05, .05, 1.1); caixa(-.5, .5, -.4, .4, -1.45, -1.05, .9); caixa(.6, .66, -.3, .32, -.85, -.2, 1.5);
  tubo(0, 0, .5, .46, .05, .2, 1.4); tubo(0, 0, .44, .44, .2, 1.02, .8); tubo(0, 0, .5, .5, .3, .46, 1.7, 84); tubo(0, 0, .52, .52, .6, .78, 1.7, 96); tubo(0, 0, .46, .54, .86, 1.08, 1.4);
  for (const z of [.2, .3, .46, .6, .78, .86]) aro(0, 0, z > .5 && z < .8 ? .52 : .5, z, 1.6); aro(0, 0, .54, 1.08, 2.6);
  disco(0, 0, .46, .54, 1.08, 2.4); tubo(0, 0, .46, .33, 1.07, .84, 1.6, 0, -1);
  // Vidro: anéis finos com brilho próprio e as lâminas do diafragma.
  for (let i = 0; i < 26; i++) { const r = .02 + i * .0125; aro(0, 0, r, .84 + Math.cos(r * 4.4) * .07, 1.35, i / 26); }
  for (let b = 0; b < 9; b++) for (let q = 0; q < Q * .055; q++) { const t = q / (Q * .055), a = b / 9 * 6.2832 + t * 1.15, r = .1 + t * .22; V(Math.cos(a) * r, Math.sin(a) * r, .93, 0, 0, 1, .95); }
  // Para-sol, alça, visor, microfone, trilhos e tripé.
  for (const [x0, x1, y0, y1] of [[-.74, .74, .56, .6], [-.74, .74, -.6, -.56], [-.78, -.74, -.6, .6], [.74, .78, -.6, .6]]) caixa(x0, x1, y0, y1, 1.0, 1.34, 1.2);
  caixa(-.07, .07, .78, .9, -.95, .1, 1.5); caixa(-.05, .05, .52, .78, -.9, -.78, 1.2); caixa(-.05, .05, .52, .78, -.08, .04, 1.2);
  caixa(-1.02, -.68, .2, .5, -.62, .02, 1.1); tubo(-.85, .35, .13, .17, -.62, -.92, 1.3, 0, -1); caixa(-.7, -.6, .3, .4, -.4, -.25, 1);
  tubo(.78, .62, .07, .07, -.55, .75, 1.5, 26); aro(.78, .62, .07, .75, 3); caixa(.6, .8, .5, .56, -.2, -.1, 1);
  for (const x of [-.24, .24]) tubo(x, -.68, .032, .032, -1.1, 1.3, 1.6);
  caixa(-.36, .36, -.84, -.74, -.75, .1, 1.1); caixa(-.2, .2, -1.05, -.84, -.55, -.1, 1);
  for (const [dx, dz] of [[-.95, .35], [.95, .35], [0, -1.15]]) for (let q = 0; q < Q * 1.3; q++) { const t = sorte(), a = sorte() * 6.28, r = .045; V(dx * t + Math.cos(a) * r, -1.05 - 2.6 * t, -.32 + dz * t + Math.sin(a) * r, Math.cos(a), 0, Math.sin(a)); }
  return new Float32Array(P);
}
const passo = (v) => (v = Math.min(1, Math.max(0, v)), v * v * (3 - 2 * v));
export function camera3d(tela, { x = 0, y = 0, longe = 5, giro = -.62, parada = matchMedia("(prefers-reduced-motion:reduce)").matches } = {}) {
  const gl = tela.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" }); if (!gl) return null;
  const leve = innerWidth < 800, D = modelo(leve ? 2600 : 6400), som = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = gl.createProgram();
  gl.attachShader(pr, som(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, som(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW); [["p", 3, 0], ["n", 3, 12], ["r", 4, 24]].forEach(([k, q, o]) => { const i = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, q, gl.FLOAT, false, 40, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); const U = Object.fromEntries([..."ftwkgmac"].map((k) => [k, gl.getUniformLocation(pr, k)]));
  let mx = 0, my = 0, ax = 0, ay = 0, tx = 9, ty = 9, forca = 0, z = 0, alvo = 0, visto = true, vivo = false, ini = 0, W = 1, H = 1; const dpr = Math.min(devicePixelRatio || 1, leve ? 2 : 1.75);
  const medir = () => { const b = tela.getBoundingClientRect(); W = tela.width = Math.max(1, Math.round(tela.clientWidth * dpr)); H = tela.height = Math.max(1, Math.round(tela.clientHeight * dpr)); gl.viewport(0, 0, W, H); if (parada) pinta(9e4); return b; };
  const pinta = (agora) => {
    ini ||= agora; const s = parada ? 9 : (agora - ini) / 1000; ax += (mx - ax) * .06; ay += (my - ay) * .06; z += (alvo - z) * (parada ? 1 : .14); forca *= .96;
    const e = passo(z / .85), r = 1 - e, estreita = W / H < .8, dist = estreita ? longe * 1.42 : longe;
    gl.uniform1f(U.f, Math.min(1, s / 2.1)); gl.uniform1f(U.t, s); gl.uniform1f(U.w, H / 128 * (1 - e * .25)); gl.uniform1f(U.k, forca * r);
    gl.uniform2f(U.g, (giro + ax * .45 + Math.sin(s * .42) * .34) * r, (.16 - ay * .28 + Math.sin(s * .55) * .07) * r); gl.uniform2f(U.m, tx, ty); gl.uniform2f(U.a, W / H, 1);
    gl.uniform3f(U.c, -x * r, -(estreita ? y + .95 : y) * r, dist + (.95 - dist) * e);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.POINTS, 0, D.length / 10);
  };
  const roda = (t) => { if (!visto || document.hidden) { vivo = false; return; } pinta(t); requestAnimationFrame(roda); }, acorda = () => { if (!vivo && !parada && visto) { vivo = true; requestAnimationFrame(roda); } };
  if (!parada) addEventListener("pointermove", (ev) => { const b = tela.getBoundingClientRect(); mx = (ev.clientX - b.left) / b.width * 2 - 1; my = 1 - (ev.clientY - b.top) / b.height * 2; if (ev.pointerType !== "touch") { tx = mx; ty = my; forca = 1; } }, { passive: true });
  new ResizeObserver(medir).observe(tela); new IntersectionObserver(([e]) => { visto = e.isIntersecting; acorda(); }).observe(tela); document.addEventListener("visibilitychange", acorda); medir(); acorda();
  tela.addEventListener("webglcontextlost", (e) => { e.preventDefault(); visto = false; });
  return { mergulho: (v) => { alvo = v; } };
}
