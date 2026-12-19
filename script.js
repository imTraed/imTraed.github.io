/* "PORTFOLIO" — escena 3D dibujada en tinta.
   La escena se pinta en grises normales y un filtro final (INK_SHADER) la convierte
   en dibujo: contornos temblorosos, sombras en guiones, relleno de crayón y grano. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {moving, RADIUS, POCKETS, HEAD_X} from './physics.js';
import {Game, predict, aiPlan, WIN} from './pool.js';

const T = window.T, P = window.PORTFOLIO;
const $ = s => document.querySelector(s);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width:760px)').matches;

/* ───────────── renderer ───────────── */
// Calidad según el equipo: en móvil se dibuja a 1 píxel por píxel CSS (el grano lo disimula)
// y la resolución baja sola si los fotogramas tardan demasiado.
const touch = matchMedia('(pointer:coarse)').matches;
const lowEnd = mobile || touch || (navigator.hardwareConcurrency || 8) <= 4;
let quality = lowEnd ? Math.min(devicePixelRatio, 1.3) : Math.min(devicePixelRatio, 1.35);
// nunca por debajo de esto: más bajo el dibujo deja de reconocerse
const MIN_QUALITY = touch ? .9 : .7;
let renderer;
try { renderer = new THREE.WebGLRenderer({antialias: false, powerPreference: 'high-performance', stencil: false}); }
catch (e) { window.portfolioFailure(); throw e; }
renderer.setPixelRatio(quality);
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = lowEnd ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // la sombra se recalcula solo cuando algo se mueve
$('#scene').append(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); window.portfolioFailure(); });

const scene = new THREE.Scene();
scene.background = new THREE.Color(1, 1, 1);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, .1, 60);
// en pantallas verticales la cámara se aleja y abre el ángulo para que quepa todo
let fit = 1;
function fitView() {
  const a = innerWidth / innerHeight;
  camera.fov = a < 1 ? 52 : 42; camera.aspect = a; camera.updateProjectionMatrix();
  fit = Math.min(1.4, Math.pow(Math.max(1, 1.2 / a), .45)); // en vertical: cerca, y se arrastra para recorrer
}
fitView();

scene.add(new THREE.HemisphereLight('#ffffff', '#8a8a8a', 1.5));
const sun = new THREE.DirectionalLight('#ffffff', 2.4);
sun.position.set(7, 13, 9);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(lowEnd ? 1024 : 2048);
Object.assign(sun.shadow.camera, {left: -12, right: 12, top: 11, bottom: -11, near: 4, far: 32});
sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
scene.add(sun);

/* ───────────── pases de render ─────────────
   1) la escena en grises a una textura (con profundidad)
   2) INK_SHADER la convierte en dibujo.
   Si nada se mueve, solo se repite el paso 2 al ritmo del "temblor" (7 fps). */
function targets() {
  const w = Math.max(1, Math.floor(innerWidth * quality)), h = Math.max(1, Math.floor(innerHeight * quality));
  const color = new THREE.WebGLRenderTarget(w, h, {depthBuffer: true, stencilBuffer: false});
  color.depthTexture = new THREE.DepthTexture(w, h);
  return {color, w, h};
}
let rt = targets();

const INK_SHADER = {
  uniforms: {
    tColor: {value: null}, tDepth: {value: null},
    res: {value: new THREE.Vector2()}, boil: {value: 0}, flicker: {value: 1},
    near: {value: camera.near}, far: {value: camera.far}, scale: {value: 1}, lineK: {value: 1},
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D tColor, tDepth;
    uniform vec2 res; uniform float boil, flicker, near, far, scale, lineK;

    float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
    float noise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f*f*(3.-2.*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }

    float invDepth(vec2 uv){ float z = texture2D(tDepth, uv).x*2.-1.;
      return (far + near - z*(far-near)) / (2.*near*far); }
    float greenOf(vec3 c){ return clamp((c.g - max(c.r, c.b))*2., 0., 1.); }
    float lumAt(vec2 uv){ vec3 c = texture2D(tColor, uv).rgb; return mix(dot(c, vec3(.2126, .7152, .0722)), .9, greenOf(c)); }

    /* contornos: saltos y pliegues de profundidad + cambios de luz entre caras */
    float edgeAt(vec2 uv, float d, float c){
      vec2 ox = vec2(d/res.x, 0.), oy = vec2(0., d/res.y);
      float l = invDepth(uv-ox), r = invDepth(uv+ox), u = invDepth(uv+oy), b = invDepth(uv-oy);
      float de = (abs(l+r-2.*c) + abs(u+b-2.*c)) / max(c, 1e-4);
      float le = abs(lumAt(uv-ox)-lumAt(uv+ox)) + abs(lumAt(uv+oy)-lumAt(uv-oy));
      return max(smoothstep(.035, .1, de), smoothstep(.16, .34, le));
    }

    float hatch(vec2 p, float ang, float sp, float t){
      float s = sin(ang), c = cos(ang);
      vec2 r = vec2(c*p.x - s*p.y, s*p.x + c*p.y);
      float id = floor(r.y/sp);
      float len = 8. + hash(vec2(id, t))*16.;
      float along = r.x/len + hash(vec2(id, 9.+t))*20.;
      float dash = step(.32, fract(along));
      float d = abs(fract(r.y/sp)-.5)*sp;
      return smoothstep(1.25, .45, d) * dash;
    }

    void main(){
      vec2 fc = gl_FragCoord.xy;
      float t = boil;
      vec2 wob = vec2(noise(fc/(55.*scale) + t*1.7), noise(fc/(55.*scale) + vec2(17.3, 4.1) + t*1.3)) - .5;
      vec2 uv = vUv + wob*2.6*scale/res;

      float grain = noise(fc/(1.2*scale) + t*11.);
      float grain2 = .62*noise(fc/(3.5*scale) + t*3.) + .38*noise(fc/(1.7*scale) - t*5.);

      vec3 col0 = texture2D(tColor, uv).rgb;
      float lum = mix(dot(col0, vec3(.2126, .7152, .0722)), .9, greenOf(col0));
      float c = invDepth(uv);

      /* contorno: grosor variable y bordes de crayón */
      float w = lineK*scale*(1.4 + 1.3*noise(fc/(30.*scale) + t*.9));
      float e = edgeAt(uv, w, c);
      float line = smoothstep(.3, .55, e*(.45 + .9*grain2) + (grain-.5)*.18);

      /* relleno */
      float red = col0.r - max(col0.g, col0.b);
      float acc = smoothstep(.1, .2, red);
      float dark = smoothstep(.05, .025, lum);
      float darkInk = dark * step(.2, grain*.55 + grain2*.65);

      vec2 hc = (fc + wob*7.*scale) / scale;
      float sparse = smoothstep(.3, .22, lum);
      float dense = smoothstep(.13, .08, lum);
      float hatchInk = 0.;
      if (sparse > 0.) hatchInk = max(hatch(hc, .8, 6.5, t)*sparse, dense > 0. ? hatch(hc, -.75, 5.5, t+3.)*dense : 0.);
      hatchInk *= (1.-dark) * (1.-acc*.75) * step(.22, grain2 + .25);
      float stip = step(.955, hash(floor(hc/1.8) + t)) * smoothstep(.5, .36, lum) * (1.-sparse);

      vec3 paper = vec3(.957, .937, .886) * (.965 + .06*noise(fc/(240.*scale) + 3.));
      paper -= .04*smoothstep(.7, 1., noise(fc/(2.6*scale) + 50.));
      vec3 inkC = vec3(.07, .063, .055);
      vec3 redC = vec3(.66, .96, .02) * (.88 + .18*grain2);

      vec3 col = mix(paper, redC, acc*step(.18, grain + .12));
      col = mix(col, inkC, max(max(line, darkInk), max(hatchInk, stip)));
      vec3 cc = texture2D(tColor, vUv).rgb;
      col = mix(col, inkC, smoothstep(.15, .55, cc.g - max(cc.r, cc.b)) * (.88 + .12*grain));

      /* película antigua: polvo, rayas, viñeta, parpadeo */
      col = mix(col, inkC, step(.99993, hash(floor(fc/(2.2*scale)) + t*.37)));
      float sx = hash(vec2(t, 1.));
      float scratch = step(.82, hash(vec2(t, 7.))) * smoothstep(1.3, 0., abs(vUv.x - sx)*res.x) * step(.35, noise(vec2(vUv.y*14., t)));
      col = mix(col, inkC, scratch*.45);
      vec2 v = vUv - .5;
      float vg = length(v*vec2(1., .85))*1.3;
      col *= 1. - .32*vg*vg*vg;
      gl_FragColor = vec4(col*flicker, 1.);
    }`,
};
const ink = new THREE.ShaderMaterial({...INK_SHADER, depthTest: false, depthWrite: false});
const quadScene = new THREE.Scene();
const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ink); quad.frustumCulled = false;
quadScene.add(quad);
function bindTargets() {
  ink.uniforms.tColor.value = rt.color.texture;
  ink.uniforms.tDepth.value = rt.color.depthTexture;
  ink.uniforms.res.value.set(rt.w, rt.h);
  ink.uniforms.scale.value = Math.max(.8, Math.min(rt.w, rt.h * 1.4) / 1000);
}
bindTargets();
let sceneDirty = true, shadowDirty = true;
const dirty = () => { sceneDirty = true; };

/* ───────────── helpers de modelado ───────────── */
const matCache = new Map();
function gray(l) {
  const k = l.toFixed(2);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({color: new THREE.Color().setRGB(l, l, l, THREE.SRGBColorSpace)}));
  return matCache.get(k);
}
const RED = new THREE.MeshLambertMaterial({color: new THREE.Color().setRGB(.9, .16, .1, THREE.SRGBColorSpace)});
function add(geo, l, x, y, z, parent = scene) {
  const m = new THREE.Mesh(geo, typeof l === 'number' ? gray(l) : l);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (w, h, d, l, x, y, z, p, r = 0) => add(r ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d), l, x, y, z, p);
const cyl = (rt_, rb, h, l, x, y, z, p, seg = 20) => add(new THREE.CylinderGeometry(rt_, rb, h, seg), l, x, y, z, p);
const ball = (r, l, x, y, z, p) => add(new THREE.SphereGeometry(r, 20, 14), l, x, y, z, p);
const capsule = (r, len, l, x, y, z, p) => add(new THREE.CapsuleGeometry(r, len, 6, 14), l, x, y, z, p);
const canvasTextures = [];
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.userData.draw = draw; canvasTextures.push(t); return t;
}
function decal(w, h, tex, x, y, z, p = scene, transparent = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: tex, transparent, alphaTest: transparent ? .4 : 0}));
  m.position.set(x, y, z); p.add(m); return m;
}
const stripesTex = (rep = 1) => {
  const t = canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
    for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64 + 32, 0); c.lineTo(i * 64 + 32 + 128, 128); c.lineTo(i * 64 + 128, 128); c.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, 1); return t;
};
const zones = {}; // grupos clicables
function zoneGroup(name, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); g.userData.zone = name; scene.add(g); zones[name] = g; return g; }

/* ───────────── el garaje ───────────── */
function buildRoom() {
  box(16.4, .25, 12.4, .93, 0, -.125, 0);                      // suelo
  for (const x of [-4, 0, 4]) box(.035, .012, 12, .05, x, .006, 0); // juntas del hormigón
  for (const z of [-2, 2]) box(16, .012, .035, .05, 0, .006, z);
  box(16.4, 4.6, .3, .96, 0, 2.3, -6.35);                        // pared del fondo
  box(.3, 4.6, 12.4, .86, -8.35, 2.3, 0);                        // pared izquierda
  box(16, .22, .06, .55, 0, .11, -6.17);                         // zócalo
  box(.06, .22, 12, .55, -8.17, .11, 0);

  // portón enrollable en la pared izquierda
  const door = new THREE.Group(); door.position.set(-8.15, 0, 1.4); scene.add(door);
  for (let i = 0; i < 7; i++) box(.08, .5, 4, .9, 0, .3 + i * .52, 0, door, .02);
  const stripe = new THREE.MeshBasicMaterial({map: stripesTex(6)});
  const stripeV = new THREE.MeshBasicMaterial({map: stripesTex(5)});
  add(new THREE.BoxGeometry(.12, .28, 4.6), stripe, .02, 3.86, 0, door);
  add(new THREE.BoxGeometry(.12, 3.8, .28), stripeV, .02, 1.9, -2.15, door);
  add(new THREE.BoxGeometry(.12, 3.8, .28), stripeV, .02, 1.9, 2.15, door);
  box(.12, .12, .4, .05, .1, 1.1, 1.5, door, .03); // tirador

  // texto grande en la pared
  const title = canvasTex(2048, 340, (c, w, h) => {
    c.fillStyle = '#111'; c.font = '700 300px "Helvetica Neue",Helvetica,Arimo,Arial'; c.textBaseline = 'middle';
    c.fillText('"PORTFOLIO"', 10, h / 2 + 10, w - 20);
  });
  decal(6.4, 1.07, title, 3.8, 3.98, -6.18);
  const tag = canvasTex(800, 120, (c, w, h) => {
    c.fillStyle = '#111'; c.font = '700 54px "Helvetica Neue",Helvetica,Arimo,Arial'; c.fillText('c/o JOSHUA JACOME    ©2026', 10, 80);
  });
  decal(2.6, .39, tag, 1.6, 3.22, -6.18);

  // bombillas colgando
  for (const [x, z] of [[-4.6, -3.6], [3, -3.2], [-1, 2.5]]) {
    cyl(.012, .012, 1.4, .05, x, 4.6, z, scene, 6);
    cyl(.05, .07, .14, .05, x, 3.88, z);
    ball(.11, new THREE.MeshBasicMaterial({color: '#fff'}), x, 3.74, z);
  }

  // escalera apoyada en la pared
  const ladder = new THREE.Group(); ladder.position.set(7.78, 0, -5.9); ladder.rotation.x = -.18; scene.add(ladder);
  for (const x of [-.32, .32]) box(.08, 3.8, .08, .75, x, 1.9, 0, ladder);
  for (let i = 0; i < 9; i++) box(.64, .05, .06, .75, 0, .35 + i * .4, 0, ladder);

  // neumáticos apilados
  for (let i = 0; i < 3; i++) { const t = add(new THREE.TorusGeometry(.34, .15, 14, 30), .07, -7.2, .15 + i * .3, -3.95); t.rotation.x = Math.PI / 2; }
  // conos
  const coneTex = new THREE.MeshLambertMaterial({map: stripesTex(3)});
  for (const [x, z] of [[-2.9, 4.4], [-3.6, 4.9]]) {
    box(.55, .06, .55, .1, x, .03, z, scene, .02);
    add(new THREE.CylinderGeometry(.05, .22, .75, 24), coneTex, x, .43, z);
  }
  // banco de herramientas
  box(2.2, .9, .7, .62, -7.7, .45, -5.2, scene, .03);
  box(2.3, .07, .8, .35, -7.7, .93, -5.2);
  for (let i = 0; i < 3; i++) cyl(.12, .12, .25 + i * .05, [.9, .15, .7][i], -8.2 + i * .45, 1.1 + i * .02, -5.25);
  const board = canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
    for (let x = 16; x < w; x += 32) for (let y = 16; y < h; y += 32) { c.beginPath(); c.arc(x, y, 3.5, 0, 7); c.fill(); }
    c.lineWidth = 12; c.lineCap = 'round'; c.strokeStyle = '#111';
    [[80, 40, 80, 210], [170, 50, 140, 200], [260, 40, 260, 180], [360, 60, 420, 200]].forEach(([a, b, d, e]) => { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); });
    c.beginPath(); c.arc(260, 200, 26, 0, 7); c.stroke();
  });
  decal(2, 1, board, -8.18, 2, -5.2, scene, false).rotation.y = Math.PI / 2;
}

/* ── escritorio (Sobre mí) ── */
const steam = [], beps = []; let phone = null;
function buildDesk() {
  const g = zoneGroup('desk', -4.4, 0, -5.4);
  box(2.6, .09, 1.05, .55, 0, .8, 0, g, .03);
  for (const [x, z] of [[-1.2, -.42], [1.2, -.42], [-1.2, .42], [1.2, .42]]) box(.08, .76, .08, .2, x, .38, z, g);
  box(.6, .55, .9, .45, .85, .45, 0, g, .03);                    // cajonera
  for (let i = 0; i < 2; i++) box(.2, .04, .02, .05, .85, .3 + i * .28, .46, g);
  // monitor
  box(.1, .3, .1, .15, -.1, .99, -.15, g); box(.4, .03, .25, .15, -.1, .86, -.15, g);
  const screen = canvasTex(1024, 600, (c, w, h) => {
    const F = '"Helvetica Neue",Helvetica,Arimo,Arial';
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#00ff00';
    c.fillRect(0, 0, w, 64); c.fillStyle = '#f4f0e6'; c.font = '700 34px ' + F; c.fillText('JOSHUA.EXE', 36, 44);
    c.fillStyle = '#00ff00';
    c.font = '700 96px ' + F; c.fillText(T('"ABOUT ME"', '"SOBRE MÍ"'), 50, 210);
    c.font = '400 40px ' + F; c.fillText(T('Who I am, tools and contact.', 'Quién soy, herramientas y contacto.'), 54, 290);
    c.lineWidth = 6; c.strokeStyle = '#00ff00'; c.strokeRect(54, 380, 420, 110);
    c.font = '700 46px ' + F; c.fillText(T('OPEN  →', 'ABRIR  →'), 96, 452);
  });
  const scr = decal(1.12, .64, screen, -.1, 1.45, -.165, g, false);
  // la pantalla es un objeto: dentro del escritorio, clic aquí abre "Sobre mí"
  const pc = new THREE.Group(); g.add(pc); pc.userData.item = 'about'; pc.userData.tip = ['02', T('ABOUT ME', 'SOBRE MÍ'), T('Click the screen to see who I am.', 'Clic en la pantalla para ver quién soy.')];
  scr.removeFromParent(); pc.add(scr); pc.add(box(1.25, .74, .06, .04, -.1, 1.45, -.2, g, .03).removeFromParent());
  const note = canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#111';
    c.font = '700 46px "Helvetica Neue",Arimo,Arial'; c.fillText(T('"HELLO"', '"HOLA"'), 30, 110); c.fillText(T('→ CLICK', '→ CLIC'), 30, 190);
  });
  decal(.22, .22, note, .58, 1.25, -.16, g, false).rotation.z = -.1;
  box(.9, .04, .3, .85, -.1, .86, .22, g, .015);                 // teclado
  const mouse3d = ball(.05, .85, .52, .875, .24, g); mouse3d.scale.set(1, .45, 1.45);          // ratón
  box(.006, .004, .2, .15, .52, .862, .02, g);                                                    // cable
  cyl(.06, .055, .14, .92, -.85, .92, .15, g);                   // taza
  // vapor de la taza: tres bocanadas que suben a saltos (stop-motion)
  for (let i = 0; i < 3; i++) { const p = ball(.03, .97, -.85, 1.05 + i * .09, .15, g); p.castShadow = false; p.userData.keep = true; steam.push(p); }
  // el celular: vibra con un "BEP BEP" y al tocarlo abre una notificación (contacto)
  phone = new THREE.Group(); phone.position.set(.78, .855, .12); phone.rotation.y = -.35; g.add(phone);
  phone.userData.item = 'phone'; phone.userData.tip = ['SMS', T('1 NEW MESSAGE', '1 MENSAJE NUEVO'), T('Someone is texting you. Click to read it.', 'Te están escribiendo. Clic para leerlo.')];
  box(.11, .015, .2, .04, 0, 0, 0, phone, .012);
  const pscr = canvasTex(128, 232, (c, w, h) => {
    c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#00ff00';
    c.font = '700 26px "Helvetica Neue",Arimo,Arial'; c.textAlign = 'center'; c.fillText('09:41', w / 2, 52);
    c.fillRect(14, 100, w - 28, 62); c.fillStyle = '#f4f0e6'; c.font = '700 18px "Helvetica Neue",Arimo,Arial'; c.fillText(T("LET'S TALK?", '¿HABLAMOS?'), w / 2, 138);
  });
  const ps = decal(.09, .17, pscr, 0, .009, 0, phone, false); ps.rotation.x = -Math.PI / 2; ps.userData.keep = true;
  const bep = canvasTex(256, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.fillStyle = '#e0281a'; c.font = '700 58px "Helvetica Neue",Arimo,Arial'; c.textAlign = 'center'; c.fillText('BEP BEP', w / 2, 66);
    c.strokeStyle = '#111'; c.lineWidth = 5; c.lineCap = 'round';
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { c.beginPath(); c.arc(w / 2 + sx * 4, 50, 112 + k * 14, sx < 0 ? Math.PI * .9 : -Math.PI * .1, sx < 0 ? Math.PI * 1.1 : Math.PI * .1); c.stroke(); }
  });
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({map: bep, transparent: true, depthTest: false}));
    sp.scale.set(.5, .19, 1); sp.visible = false; sp.userData.keep = true; g.add(sp); beps.push(sp);
  }
  // lámpara
  cyl(.12, .14, .04, .1, -1.05, .86, -.25, g);
  const arm = cyl(.018, .018, .6, .1, -1.05, 1.15, -.25, g, 8); arm.rotation.z = .25;
  const shade = cyl(.04, .16, .2, .1, -.95, 1.45, -.2, g); shade.rotation.z = -.6;
  // silla
  const chair = new THREE.Group(); chair.position.set(-.1, 0, .9); chair.rotation.y = .35; g.add(chair);
  box(.62, .1, .58, .12, 0, .55, 0, chair, .05);
  box(.62, .75, .09, .12, 0, 1.0, .3, chair, .05);
  cyl(.04, .04, .45, .2, 0, .3, 0, chair, 10);
  for (let i = 0; i < 5; i++) { const leg = box(.36, .04, .06, .2, 0, .08, 0, chair); leg.rotation.y = i / 5 * Math.PI * 2; leg.translateX(.17); }
  // estante con libros sobre el escritorio
  box(2.2, .05, .32, .45, 0, 2.35, -.6, g);
  const books = [.12, .9, .3, .08, .85, .5, .15];
  books.forEach((l, i) => box(.1, .32 + (i % 3) * .05, .24, l, -.9 + i * .13, 2.55, -.6, g));
  const frame = box(.5, .36, .05, .08, .6, 2.6, -.66, g); frame.rotation.z = .05;
}

/* ── galería de proyectos ── */
const frames = [];
function buildGallery() {
  const g = zoneGroup('gallery', 0, 0, 0);
  const wall = P.projects.map((p, i) => ({...p, i})).filter(p => p.wall).slice(0, 7);
  const cards = [...wall, {more: true, count: P.projects.length, i: -1, title: 'more'}];
  const W = 1.62, H = W * 672 / 1024, gap = .2, x0 = 3.8 - (W * 4 + gap * 3) / 2 + W / 2;
  cards.forEach((p, k) => {
    const col = k % 4, row = Math.floor(k / 4);
    const f = new THREE.Group(); f.position.set(x0 + col * (W + gap), 2.38 - row * (H + .2), -6.15);
    f.rotation.z = ((k * 37) % 7 - 3) * .006; f.userData.project = p.i; g.add(f);
    f.userData.item = p.i < 0 ? 'projects' : 'project:' + p.i;
    f.userData.tip = p.i < 0 ? ['→', T('SEE ALL', 'VER TODOS'), T(`All ${P.projects.length} GitHub repos.`, `Los ${P.projects.length} repos de GitHub.`)] : [p.n, p.title.toUpperCase(), T('Click to open the project.', 'Clic para abrir el proyecto.')];
    box(W + .05, H + .05, .04, .95, 0, 0, 0, f, .01);
    const tex = canvasTex(1024, 672, (c, w, h) => window.drawCard(c, p, w, h, '#00ff00'));
    decal(W, H, tex, 0, 0, .03, f, false).userData.keep = true;
    box(.28, .07, .012, .1, 0, H / 2 - .01, .045, f).rotation.z = .08;      // cinta
    frames.push(f);
  });
}

/* ── quad (Motor) ── */
function buildTrophies() {
  const g = new THREE.Group(); g.position.set(-7.85, 0, -1.95); g.rotation.y = Math.PI / 2; g.userData.zone = 'quad'; scene.add(g); zones.trophies = g;
  for (const x of [-.85, .85]) box(.06, 2.2, .45, .35, x, 1.1, 0, g);
  for (const y of [.15, .85, 1.55, 2.2]) box(1.76, .05, .45, .45, 0, y, 0, g);
  const cup = (x, y, s, l, k) => {
    const t = new THREE.Group(); g.add(t);
    box(.2 * s, .08 * s, .2 * s, .1, x, y + .04 * s, 0, t);
    cyl(.025 * s, .04 * s, .16 * s, l, x, y + .16 * s, 0, t, 12);
    cyl(.13 * s, .06 * s, .22 * s, l, x, y + .35 * s, 0, t, 20);
    for (const sx of [-1, 1]) { const h = add(new THREE.TorusGeometry(.06 * s, .015 * s, 6, 14, Math.PI), l, x + sx * .13 * s, y + .37 * s, 0, t); h.rotation.z = -sx * Math.PI / 2; }
  };
  cup(0, 1.575, 1.3, .12); cup(-.58, .875, .95, .12); cup(.58, .875, .95, .12);

  P.achievements.slice(0, 3).forEach((a, i) => {
    const fr = new THREE.Group(); fr.position.set((i - (Math.min(P.achievements.length, 3) - 1) / 2) * .55, 1.08, -.06); fr.rotation.x = -.1; g.add(fr);   // en la repisa del medio
    fr.userData.item = 'logro:' + i; fr.userData.tip = ['★︎', a.title.toUpperCase(), T('Click to see the certificate.', 'Clic para ver el certificado.')];
    const frame = box(.48, .36, .03, .5, 0, 0, 0, fr); frame.material = RED; frame.userData.keep = true;   // marco de color (se pinta verde)
    const t = canvasTex(512, 380, (c, w, h) => {
      c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#00ff00'; c.textAlign = 'center';
      c.font = '700 38px "Helvetica Neue",Helvetica,Arimo,Arial'; c.fillText('"CERTIFICATE"', w / 2, 80);
      c.font = '700 40px "Helvetica Neue",Helvetica,Arimo,Arial'; const words = a.title.split(' '); let line = '', y = 170;
      for (const wd of words) { const t2 = line ? line + ' ' + wd : wd; if (c.measureText(t2).width > w - 60) { c.fillText(line, w / 2, y); y += 50; line = wd; } else line = t2; }
      c.fillText(line, w / 2, y); c.font = '30px "Helvetica Neue",Helvetica,Arimo,Arial'; c.fillText('JOSHUA JACOME', w / 2, h - 82); c.fillText(a.year.toUpperCase(), w / 2, h - 40);
    });
    decal(.41, .3, t, 0, 0, .02, fr, false).userData.keep = true;
  });
  const sign = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#00ff00'; c.font = '700 72px "Helvetica Neue",Helvetica,Arimo,Arial'; c.textAlign = 'center'; c.fillText(T('"AWARDS"', '"LOGROS"'), w / 2, 92); });
  decal(.9, .225, sign, 0, 2.42, .05, g, false).userData.keep = true;
}

function buildQuad() {
  const g = zoneGroup('quad', -5, 0, 2.2); g.rotation.y = .55;
  const wheel = (x, z, r, w) => {
    const t = cyl(r, r, w, .04, x, r, z, g); t.rotation.x = Math.PI / 2;
    const hub = cyl(r * .5, r * .5, w + .02, .9, x, r, z, g, 20); hub.rotation.x = Math.PI / 2;
    const nut = cyl(r * .14, r * .14, w + .05, .05, x, r, z, g, 10); nut.rotation.x = Math.PI / 2;
  };
  wheel(-.7, .55, .36, .32); wheel(-.7, -.55, .36, .32);
  wheel(.78, .5, .3, .24); wheel(.78, -.5, .3, .24);
  box(.4, .1, .9, .1, -.7, .36, 0, g); box(.3, .08, .85, .1, .78, .3, 0, g); // ejes
  box(1.1, .35, .4, .05, 0, .52, 0, g, .06);                                    // motor
  box(1.5, .14, .5, .9, 0, .72, 0, g, .06);                                     // chasis
  box(.95, .1, 1.35, .95, -.68, .84, 0, g, .05);                                // guardabarros traseros
  box(.75, .1, 1.2, .95, .78, .78, 0, g, .05);                                  // delanteros
  box(.55, .32, .5, .95, .3, .95, 0, g, .1);                                    // depósito
  box(.85, .16, .38, .07, -.35, 1.02, 0, g, .07);                               // asiento
  const post = cyl(.04, .04, .5, .1, .62, 1.1, 0, g, 10); post.rotation.z = .5;
  const bar = cyl(.03, .03, .85, .1, .5, 1.33, 0, g, 10); bar.rotation.x = Math.PI / 2;
  for (const z of [-.42, .42]) { const grip = cyl(.045, .045, .14, .05, .5, 1.33, z, g, 10); grip.rotation.x = Math.PI / 2; }
  for (const z of [-.16, .16]) ball(.08, .98, 1.08, .78, z, g);                 // faros
  const ex = cyl(.07, .07, .7, .8, -.75, .7, .3, g, 14); ex.rotation.z = Math.PI / 2 + .25;
  const plate = canvasTex(256, 160, (c, w, h) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '700 110px "Helvetica Neue",Helvetica,Arimo,Arial'; c.fillText('450', 22, 120); });
  const pl = decal(.42, .26, plate, 1.17, .98, 0, g, false); pl.rotation.y = Math.PI / 2;
  pl.userData.keep = true;
  // plaza de aparcamiento a rayas
  const bay = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .22), new THREE.MeshLambertMaterial({map: stripesTex(8)}));
  bay.rotation.x = -Math.PI / 2;
  for (const z of [-1.2, 1.2]) { const b = bay.clone(); b.position.set(0, .015, z); b.receiveShadow = true; g.add(b); b.userData.keep = true; }
}

/* ── el socio: mapache detective ── */
let buddy, buddyHead, buddyTail;
function buildBuddy() {
  // el perro del garaje: sentado, orejas caídas, sombrero de detective y cola que se mueve
  buddy = zoneGroup('buddy', -1.2, 0, 1.4); buddy.rotation.y = .6;
  const g = buddy;
  ball(.3, .92, -.04, .42, 0, g).scale.set(1.15, 1.2, .85);                       // cuerpo sentado
  ball(.16, .92, .14, .62, 0, g).scale.set(.9, 1.2, 1);                          // pecho
  for (const z of [-.12, .12]) { capsule(.055, .22, .92, .2, .2, z, g); ball(.075, .92, .25, .04, z, g).scale.set(1.5, .6, 1); }   // patas delanteras
  for (const z of [-.24, .24]) ball(.15, .92, -.12, .14, z, g).scale.set(1.3, .8, .7);  // patas traseras
  const collar = cyl(.15, .17, .05, .1, .1, .8, 0, g, 18); collar.rotation.z = -.3;     // collar
  ball(.035, .9, .21, .74, 0, g);                                                // chapa
  buddyHead = new THREE.Group(); buddyHead.position.set(.08, .98, 0); g.add(buddyHead);
  const h = buddyHead;
  ball(.24, .93, 0, 0, 0, h).scale.set(1.05, .95, 1);                            // cabeza
  ball(.12, .93, .24, -.08, 0, h).scale.set(1.5, .8, .85);                        // hocico largo
  ball(.05, .03, .41, -.04, 0, h).scale.set(1, .8, 1.2);                          // nariz
  for (const z of [-.09, .09]) { ball(.05, new THREE.MeshBasicMaterial({color: '#fff'}), .19, .06, z, h); ball(.022, .02, .232, .06, z, h); }
  for (const z of [-.2, .2]) {                                                    // orejas caídas
    const ear = ball(.1, .08, -.02, -.06, z, h); ear.scale.set(.75, 1.7, .35); ear.rotation.x = z > 0 ? -.25 : .25;
  }
  // sombrero de detective
  cyl(.34, .34, .03, .04, -.02, .19, 0, h, 32);
  cyl(.18, .21, .19, .04, -.02, .3, 0, h, 28);
  cyl(.215, .215, .05, .92, -.02, .23, 0, h, 28);
  // cola
  buddyTail = new THREE.Group(); buddyTail.position.set(-.38, .22, 0); g.add(buddyTail);
  const tail = capsule(.04, .26, .92, -.1, .12, 0, buddyTail); tail.rotation.z = .9;
}

/* ── billar ── */
const TABLE_POS = new THREE.Vector3(3.2, 0, 1.2), TS = .62, TOP = .84;
const table = new THREE.Group(); table.position.copy(TABLE_POS); scene.add(table);
const pt = new THREE.Group(); pt.position.y = TOP; pt.scale.setScalar(TS); table.add(pt);
let game = new Game(true); const ballMeshes = [];
const cue = new THREE.Group(), guide = new THREE.Group();
const INKB = new THREE.MeshBasicMaterial({color: 0x000000});
const REDB = new THREE.MeshBasicMaterial({color: new THREE.Color().setRGB(.9, .12, .08, THREE.SRGBColorSpace)});
const unitBar = new THREE.BoxGeometry(1, .01, 1); unitBar.translate(.5, 0, 0);
const gLine = new THREE.Mesh(unitBar, INKB), gObj = new THREE.Mesh(unitBar, REDB), gCue = new THREE.Mesh(unitBar, INKB);
const gRing = new THREE.Mesh(new THREE.TorusGeometry(RADIUS, .011, 6, 36), INKB); gRing.rotation.x = Math.PI / 2;
function buildPool() {
  table.userData.zone = 'pool'; zones.pool = table;
  box(3.96, .1, 2, .8, 0, -.05, 0, pt);                                        // paño
  box(.02, .004, 1.88, .3, HEAD_X, .002, 0, pt).castShadow = false;             // línea de saque
  ball(.025, .05, .6, .0, 0, pt).scale.y = .1;                                  // punto del triángulo
  for (const z of [-1.05, 1.05]) box(4.3, .16, .22, .3, 0, .02, z, pt, .04);   // bandas
  for (const x of [-2.04, 2.04]) box(.22, .16, 2.32, .3, x, .02, 0, pt, .04);
  for (const [x, z] of POCKETS) {
    const px = x * 1.04, pz = z * 1.06;
    cyl(.16, .16, .03, .65, px, .1, pz, pt, 24).castShadow = false;           // aro
    cyl(.125, .125, .04, .0, px, .105, pz, pt, 24).castShadow = false;        // agujero negro
  }
  for (const x of [-1.4, -.95, -.48, .48, .95, 1.4]) for (const z of [-1.08, 1.08]) ball(.02, .95, x, .105, z, pt).castShadow = false; // diamantes
  box(4.2, .55, 2.25, .28, 0, -.38, 0, pt, .06);
  for (const [x, z] of [[-1.7, -.8], [1.7, -.8], [-1.7, .8], [1.7, .8]]) {
    cyl(.17, .12, .78, .28, x, -1.02, z, pt);
    ball(.17, .06, x, -1.38, z, pt).scale.y = .5;
  }
  for (let n = 0; n < 16; n++) {
    const tex = canvasTex(256, 128, (c, w, h) => {
      const solid = n > 0 && n < 9;
      c.fillStyle = solid ? '#141414' : '#f4f0e6'; c.fillRect(0, 0, w, h);
      if (n > 8) { c.fillStyle = '#141414'; c.fillRect(0, h * .28, w, h * .44); }
      if (n) for (const x of [w * .25, w * .75]) {
        c.fillStyle = n === 8 ? '#e0281a' : '#f4f0e6'; c.beginPath(); c.arc(x, h / 2, n === 8 ? 30 : 24, 0, 7); c.fill();
        c.fillStyle = n === 8 ? '#f4f0e6' : '#111'; c.font = '900 30px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, x, h / 2 + 2);
      }
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(RADIUS, 18, 12), new THREE.MeshLambertMaterial({map: tex}));
    m.castShadow = !lowEnd; m.userData.keep = true; m.rotation.x = -Math.PI / 2; pt.add(m); ballMeshes[n] = m;
  }
  // taco
  const stick = new THREE.Group(); cue.add(stick); stick.rotation.z = .05;
  const shaft = cyl(.022, .045, 2.6, .85, -1.45, 0, 0, stick, 14); shaft.rotation.z = Math.PI / 2;
  const butt = cyl(.046, .05, .8, .05, -2.55, 0, 0, stick, 14); butt.rotation.z = Math.PI / 2;
  const tip = cyl(.022, .022, .05, .05, -.135, 0, 0, stick, 10); tip.rotation.z = Math.PI / 2;
  pt.add(cue);
  for (const m of [gLine, gObj, gCue]) { m.scale.set(1, 1, .022); guide.add(m); }
  gObj.scale.z = .03;
  guide.add(gRing); guide.position.y = RADIUS * .4; pt.add(guide);
  cue.traverse(o => { o.userData.keep = true; o.castShadow = false; }); guide.traverse(o => o.userData.keep = true);
}

buildRoom(); buildTrophies(); buildDesk(); buildGallery(); buildQuad(); zones.quad.userData.zone = undefined; zones.quad = zones.trophies; delete zones.trophies; buildBuddy(); buildPool();

/* ───────────── cámara y zonas ───────────── */
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const views = {
  intro: {pos: V(17, 9, 19), look: V(0, 1.4, -1)},
  overview: {pos: V(9.5, 7.5, 12), look: V(-.3, .8, -.8)},
  gallery: {pos: V(3.8, 1.85, -.15), look: V(3.8, 1.85, -6.15)},
  desk: {pos: V(-4.3, 2.35, -2.3), look: V(-4.45, 1.3, -5.6)},
  pool: {pos: V(mobile ? 3.2 : 3.75, mobile ? 4.6 : 3.4, mobile ? 4.6 : 3.7), look: V(mobile ? 3.2 : 3.8, .7, 1.25)},
  quad: {pos: V(-3.75, 1.55, -1.95), look: V(-7.85, 1.2, -1.95)},
};
const INFO = {
  overview: null,
  gallery: null,
  galleryInfo: {n: '01', title: '"PROYECTOS"', text: `Mis proyectos destacados. Clic en una ficha para abrirla, o mira los ${P.projects.length} repos.`, actions: [[`"VER LOS ${P.projects.length}"`, 'projects', true]]},
  desk: null,
  pool: null,
  quad: null,
};
const LABELS = [
  ['gallery', '01', T('PROJECTS', 'PROYECTOS'), V(3.8, 3.05, -6)],
  ['desk', '02', T('ABOUT ME', 'SOBRE MÍ'), V(-4.4, 2.95, -5.4)],
  ['pool', '03', T('POOL', 'BILLAR'), V(3.2, 1.35, 1.2)],
  ['quad', '04', T('AWARDS', 'LOGROS'), V(-7.8, 2.75, -1.95)],
  ['buddy', '?', T('HELLO?', '¿HOLA?'), V(-1.2, 1.3, 1.4)],   // el del perro es solo un "?" pequeño, pegado a su cabeza
];
const labelEls = LABELS.map(([zone, n, text, pos]) => {
  const b = document.createElement('button'); b.className = 'label z-' + zone; b.dataset.go = zone; b.setAttribute('aria-label', text);
  b.innerHTML = `<b>${n}</b><span>"${text}"</span>`; $('#labels').append(b);
  return {el: b, pos, zone};
});

let state = 'overview';
const camPos = views.intro.pos.clone(), camLook = views.intro.look.clone();
camera.position.copy(camPos); camera.lookAt(camLook);
let yaw = 0, pitch = 0, zoom = 1;

function go(zone) {
  if (zone === 'buddy') return talk();
  if (!views[zone]) return;
  state = zone; yaw = pitch = 0; zoom = 1; sceneDirty = true;
  setHover(null); hideTip();
  document.body.classList.toggle('zoomed', zone !== 'overview');
  $('#back').hidden = zone === 'overview';
  document.querySelectorAll('#nav button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.zone === zone)));
  const info = INFO[zone], card = $('#zone');
  card.hidden = !info;
  if (info) {
    $('#zone-n').textContent = info.n; $('#zone-title').textContent = info.title; $('#zone-text').textContent = info.text;
    $('#zone-actions').innerHTML = info.actions.map(([t, panel, main]) => `<button class="${main ? 'big-btn small' : 'tag-btn'}" data-panel="${panel}">${t}</button>`).join('');
    card.style.animation = 'none'; card.offsetHeight; card.style.animation = '';
  }
  $('#pool').hidden = zone !== 'pool';
  if (zone === 'pool') card.hidden = true;
  $('#hint').textContent = (T({overview: 'DRAG TO LOOK · CLICK AN OBJECT', pool: 'ESC TO EXIT', desk: 'CLICK THE SCREEN', gallery: 'CLICK A PROJECT', quad: 'CLICK THE CERTIFICATE'}, {overview: 'ARRASTRA PARA MIRAR · CLIC EN UN OBJETO', pool: 'ESC PARA SALIR', desk: 'CLIC EN LA PANTALLA', gallery: 'CLIC EN UN PROYECTO', quad: 'CLIC EN EL CERTIFICADO'})[zone]) || T('ESC TO GO BACK', 'ESC PARA VOLVER');
  document.body.classList.toggle('aiming', zone === 'pool');
  document.body.classList.toggle('pooling', zone === 'pool');
  document.body.classList.toggle('walling', zone === 'gallery'); swipeUI();
  if (zone === 'pool') {
    hudKey = ''; lastMsg = 0; gap = null;
    // el perro saluda al entrar a la partida
    game.say(T('WOOF WOOF!', '¡GUAU GUAU!'), game.over ? T('Rematch? Press "NEW GAME".', '¿Revancha? Pulsa "NUEVA PARTIDA".') : T('The dog is ready to play.', 'El perro está listo para jugar.'));
    const pl = $('#pl1'); pl.classList.remove('bark'); pl.offsetWidth; pl.classList.add('bark');
  }
  ink.uniforms.lineK.value = zone === 'pool' ? .7 : 1;
}

/* bocadillo del mapache */
const lines = T(['Woof. The projects are on the wall.', "I didn't touch the pool table. I swear.", 'Joshua will be back in 5 minutes.', 'All of this is hand-drawn. Well, almost.', 'Want to hire him? Check the phone on the desk.'],
  ['Guau. Los proyectos están en la pared.', 'Yo no toqué el billar. Lo juro.', 'Joshua vuelve en 5 minutos.', 'Todo esto está dibujado a mano. Bueno, casi.', '¿Quieres contratarlo? Mira el celular del escritorio.']);
let lineIdx = 0, talkUntil = 0;
const bubble = document.createElement('div'); bubble.className = 'bubble'; bubble.hidden = true; $('#labels').append(bubble);
function talk() { bubble.innerHTML = `<b>${T('"DOG"', '"PERRO"')}</b><span>"${lines[lineIdx++ % lines.length]}"</span>`; bubble.hidden = false; talkUntil = performance.now() + 3800; sceneDirty = true; }

/* ───────────── interacción ───────────── */
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let hovered = null, down = null, dragging = false;
const clickables = () => state === 'pool' ? [] : Object.values(zones);
function pick(e) {
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  const hit = ray.intersectObjects(clickables(), true)[0];
  if (!hit) return null;
  let o = hit.object, item = null;
  while (o && !o.userData.zone) { if (!item && o.userData.item) item = o; o = o.parent; }
  if (!o) return null;
  const inside = state === o.userData.zone;
  if (state !== 'overview' && !inside) return {zone: o.userData.zone, group: null, out: true};
  if (inside && !item) return {zone: o.userData.zone, group: null};
  return {zone: o.userData.zone, group: inside ? item : o, item: inside ? item.userData.item : null, tip: inside ? item.userData.tip : null};
}
const TIPS = {
  gallery: ['01', T('PROJECTS', 'PROYECTOS'), T(`My ${P.projects.length} GitHub repos. Click to go to the wall.`, `Mis ${P.projects.length} repos de GitHub. Clic para ir a la pared.`)],
  desk: ['02', T('ABOUT ME', 'SOBRE MÍ'), T('Who I am, my tools and how to reach me.', 'Quién soy, mis herramientas y cómo contactarme.')],
  pool: ['03', T('POOL', 'BILLAR'), T('Pool against the dog. Drag to shoot.', 'Billar contra el perro. Arrastra para tirar.')],
  quad: ['04', T('AWARDS', 'LOGROS'), T('My certificates and trophies.', 'Mis certificados y trofeos.')],
  buddy: ['?', T('HELLO?', '¿HOLA?'), T('The dog has something to tell you.', 'El perro tiene algo que decirte.')],
};
const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; document.body.append(tip);
function hideTip() { tip.hidden = true; }
function showTip(h, e) {
  const t = h.tip || (state === 'overview' ? TIPS[h.zone] : null);
  if (!t) return hideTip();
  if (tip.dataset.k !== t[1]) { tip.innerHTML = `<b>${t[0]}</b><strong>"${t[1]}"</strong><span>${t[2]}</span>`; tip.dataset.k = t[1]; }
  tip.hidden = false;
  tip.style.transform = `translate(${Math.min(e.clientX + 18, innerWidth - tip.offsetWidth - 10)}px, ${Math.min(e.clientY + 18, innerHeight - tip.offsetHeight - 10)}px)`;
}
function setHover(h) {
  const g = h?.group || null;
  if (hovered === g) return;
  if (hovered) hovered.traverse(m => { if (m.userData.orig) { m.material = m.userData.orig; delete m.userData.orig; } });
  hovered = g;
  if (g) g.traverse(m => { if (m.isMesh && !m.userData.keep && !m.material.map && m.material !== RED && m.material.isMeshLambertMaterial) { m.userData.orig = m.material; m.material = RED; } });
  document.body.classList.toggle('hovering', !!g); sceneDirty = true;
  labelEls.forEach(l => l.el.classList.toggle('hot', !!h && l.zone === h.zone));
}
const canvas = renderer.domElement;

/* toque en una zona donde no hay nada: un globito corto (broma o pista), sin sacarte de la zona */
const pokeEl = document.createElement('div'); pokeEl.className = 'poke'; pokeEl.hidden = true; document.body.append(pokeEl);
const JOKES = T(['NOTHING HERE.', 'NOPE.', 'JUST DUST.', '*TAP TAP*', 'NOT THAT ONE.'], ['AQUÍ NO HAY NADA.', 'NOP.', 'SOLO POLVO.', '*TOC TOC*', 'ESO NO.']);
const HINTS = T({desk: 'TRY THE SCREEN', gallery: 'TRY A CARD', quad: 'TRY THE CERTIFICATE'}, {desk: 'PRUEBA LA PANTALLA', gallery: 'PRUEBA UNA TARJETA', quad: 'PRUEBA EL CERTIFICADO'});
let pokes = 0, pokeTimer;
function poke(e) {
  const hint = HINTS[state];
  pokeEl.textContent = `"${hint && pokes % 2 ? hint : JOKES[pokes % JOKES.length]}"`; pokes++;
  pokeEl.hidden = false;
  const half = pokeEl.offsetWidth / 2 + 10;                         // que nunca se corte en los bordes
  pokeEl.style.left = Math.min(innerWidth - half, Math.max(half, e.clientX)) + 'px'; pokeEl.style.top = Math.max(60, e.clientY) + 'px';
  pokeEl.classList.remove('show'); pokeEl.offsetWidth; pokeEl.classList.add('show');
  clearTimeout(pokeTimer); pokeTimer = setTimeout(() => { pokeEl.hidden = true; }, 1300);
}

/* ── punteros: en el billar apuntan / mueven la blanca; fuera, giran la cámara y eligen objetos ── */
let aimAngle = 0, power = 0, acc = 0, dragCue = false, charging = 0;
const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(TOP + RADIUS * TS)), hitPt = new THREE.Vector3();
function tablePoint(e) {
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(mouse, camera);
  if (!ray.ray.intersectPlane(plane, hitPt)) return null;
  return {x: (hitPt.x - TABLE_POS.x) / TS, z: (hitPt.z - TABLE_POS.z) / TS};
}
const myTurn = () => state === 'pool' && !game.over && !game.busy && (!game.vsAI || game.turn === 0);
let pull = null;
function poolDown(e) {
  if (!myTurn()) return;
  const p = tablePoint(e); if (!p) return;
  const c = game.ball(0);
  if (game.inHand && Math.hypot(p.x - c.x, p.z - c.z) < RADIUS * 3.2) { dragCue = true; return; }
  if (e.pointerType !== 'mouse') { aimAt = true; aimTo(p, c); return; }   // táctil: apunta hacia el dedo
  pull = {x: e.clientX, y: e.clientY, clientX: e.clientX, clientY: e.clientY, mouse: true};
}
let aimAt = false;
function aimTo(p, c) { if (Math.hypot(p.x - c.x, p.z - c.z) > RADIUS * 1.5) aimAngle = Math.atan2(p.z - c.z, p.x - c.x); }
function poolMove(e) {
  if (!myTurn()) return;
  const c = game.ball(0);
  if (dragCue) { const p = tablePoint(e); if (p && game.canPlaceCue(p.x, p.z)) { c.x = p.x; c.z = p.z; } return; }
  if (aimAt) { const p = tablePoint(e); if (p) aimTo(p, c); return; }
  if (pull) {
    const dx = e.clientX - pull.x, dy = e.clientY - pull.y, len = Math.hypot(dx, dy);
    if (!pull.mouse && len > 14) { // táctil: tirachinas, el tiro sale al lado contrario del arrastre
      const a = tablePoint(pull), b = tablePoint(e);
      if (a && b) aimAngle = Math.atan2(a.z - b.z, a.x - b.x);
    }
    // zona muerta: los primeros ~45 px solo apuntan; la fuerza empieza a contar después.
    // Volver el dedo al punto de inicio deja la fuerza a 0 (se cancela el tiro).
    const dead = pull.mouse ? 12 : 45;
    power = THREE.MathUtils.clamp((len - dead) / (Math.min(innerWidth, innerHeight) * .34), 0, 1); renderPower();
    return;
  }
  if (e.pointerType === 'mouse') { const p = tablePoint(e); if (p && Math.hypot(p.x - c.x, p.z - c.z) > RADIUS) aimAngle = Math.atan2(p.z - c.z, p.x - c.x); }
}
function poolRelease(cancel) {
  dragCue = false; aimAt = false;
  if (!pull) return;
  const min = pull.mouse ? .05 : .1;                     // en táctil hace falta un arrastre claro para tirar
  pull = null;
  if (!cancel && power >= min) shoot(); else { power = 0; renderPower(); }
}
function shoot(p = power) {
  if (!myTurn() || p < .04) return;
  game.shoot(aimAngle, p);
  power = 0; renderPower();
}

canvas.addEventListener('pointerdown', e => {
  down = {x: e.clientX, y: e.clientY, yaw, pitch}; dragging = false; try { canvas.setPointerCapture(e.pointerId); } catch {}
  if (state === 'pool') poolDown(e);
});
canvas.addEventListener('pointermove', e => {
  if (state === 'pool') { poolMove(e); return; }
  if (down) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) > 5) dragging = true;
    if (dragging) {
      const portrait = innerWidth < innerHeight;
      const lim = state === 'overview' ? (portrait ? 1.15 : .75) : state === 'gallery' && portrait ? .4 : .22;
      yaw = THREE.MathUtils.clamp(down.yaw - dx * .004, -lim, lim);
      pitch = THREE.MathUtils.clamp(down.pitch + dy * .003, -.25, .3);
      if (state === 'gallery') swipeUI();
    }
  } else if (e.pointerType === 'mouse') pendingHover = e;
});
canvas.addEventListener('pointerup', e => {
  const wasDrag = dragging; down = null; dragging = false;
  if (state === 'pool') { poolRelease(false); return; }
  if (wasDrag) return;
  const h = pick(e);
  hideTip();
  if (state === 'overview') { if (h) go(h.zone); return; }      // 1er clic: ir a la zona
  if (!h || h.out || !h.item) return poke(e);                       // clic fuera: un detalle, no te saca de la zona
  window.openPortfolioPanel(h.item);                                 // 2º clic: el objeto abre su panel
});
canvas.addEventListener('pointercancel', () => { down = null; dragging = false; if (state === 'pool') poolRelease(true); });
canvas.addEventListener('wheel', e => { if (state === 'overview') zoom = THREE.MathUtils.clamp(zoom + e.deltaY * .0008, .55, 1.25); }, {passive: true});

document.addEventListener('click', e => {
  const z = e.target.closest('[data-zone],[data-go]');
  if (z) go(z.dataset.zone || z.dataset.go);
});
$('#back').onclick = () => go('overview');
window.portfolioGo = zone => { if (views[zone] && state !== zone) go(zone); };
canvas.addEventListener('pointerleave', () => { hideTip(); setHover(null); });
// al cerrar el panel de una zona se vuelve directo al portfolio

addEventListener('keydown', e => {
  if ($('#panel').open) return;
  if (e.key === 'Escape' && state !== 'overview') go('overview');
  if (state !== 'pool') return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { aimAngle -= e.shiftKey ? .002 : .012; e.preventDefault(); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { aimAngle += e.shiftKey ? .002 : .012; e.preventDefault(); }
  if (e.key === ' ') { if (!e.repeat && myTurn()) charging = performance.now(); e.preventDefault(); }
});
addEventListener('keyup', e => {
  if (e.key === ' ' && charging) { charging = 0; shoot(); }
});

/* ── barra "desliza" de la pared de proyectos (móvil): posición y flechas de hasta dónde queda ── */
const swipeEl = $('#swipe');
function swipeUI() {
  const k = THREE.MathUtils.clamp(yaw / .4, -1, 1);                // -1 izquierda del todo, 1 derecha del todo
  swipeEl.style.setProperty('--k', ((k + 1) / 2).toFixed(3));
  swipeEl.classList.toggle('at-l', k < -.95); swipeEl.classList.toggle('at-r', k > .95);
  if (Math.abs(k) > .3) swipeEl.classList.add('used');
}
/* ── medidor de fuerza: con ratón solo muestra; en táctil es el palo que se baja para tirar ── */
const powerEl = $('#power');
let powerDrag = null;
const powerTrack = $('#power-track');
powerTrack.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' || !myTurn()) return;
  e.preventDefault(); try { powerTrack.setPointerCapture(e.pointerId); } catch {}
  powerDrag = {y: e.clientY, h: powerTrack.getBoundingClientRect().height};
});
powerTrack.addEventListener('pointermove', e => {
  if (!powerDrag) return;
  power = THREE.MathUtils.clamp((e.clientY - powerDrag.y) / (powerDrag.h * .85), 0, 1); renderPower();
});
const powerUp = cancel => { if (!powerDrag) return; powerDrag = null; if (!cancel && power >= .04) shoot(); else { power = 0; renderPower(); } };
powerTrack.addEventListener('pointerup', () => powerUp(false));
powerTrack.addEventListener('pointercancel', () => powerUp(true));
function renderPower() { powerEl.style.setProperty('--p', power.toFixed(3)); $('#power-out').textContent = Math.round(power * 100) + '%'; }

$('#pool-exit').onclick = () => go('overview');   // salir del billar al garaje
$('#reset').onclick = () => { game.reset(); aimAngle = 0; power = 0; ai = null; renderPower(); hudKey = ''; };

/* ── marcador ── */
let hudKey = '', lastMsg = 0;
const pip = id => `<i class="${id === 8 ? 'b8' : id < 8 ? 'solid' : 'stripe'}${game.ball(id).active ? '' : ' in'}"></i>`;
function renderHUD() {
  const key = JSON.stringify([game.turn, game.score, game.over, game.inHand, game.busy, game.balls.map(b => b.active), game.vsAI]);
  if (key !== hudKey) {
    hudKey = key;
    [0, 1].forEach(p => {
      $(`#pl${p}`).classList.toggle('on', game.turn === p && !game.over);
      $(`#pl${p} b`).textContent = `"${game.names[p]}"`;
      $(`#grp${p}`).textContent = `${game.score[p]} / ${WIN} ${T('BALLS', 'BOLAS')}`;
      $(`#pips${p}`).innerHTML = Array.from({length: WIN}, (_, k) => `<i class="${k < game.score[p] ? 'solid' : ''}"></i>`).join('');
    });
    $('#pool-hint').textContent = game.over ? T('Press "NEW GAME" for a rematch.', 'Pulsa "NUEVA PARTIDA" para la revancha.')
      : !myTurn() ? (game.busy ? '' : T(`${game.names[game.turn]}'s turn…`, `Turno de ${game.names[game.turn]}…`))
      : game.inHand ? T('Ball in hand: drag the cue ball anywhere. Then shoot.', 'Bola en mano: arrastra la blanca a donde quieras. Luego tira.')
      : touch ? T('Touch the table to aim. Pull the cue down on the left bar and let go to shoot.', 'Toca la mesa para apuntar. Baja el palo en la barra de la izquierda y suelta para tirar.') : T('Aim with the mouse. Click and drag to charge power; release to shoot.', 'Apunta con el ratón. Haz clic y arrastra para cargar la fuerza; suelta para tirar.');
    $('#power').classList.toggle('off', !myTurn());
  }
  if (game.msg.at !== lastMsg) {
    lastMsg = game.msg.at;
    const m = $('#pool-msg');
    m.innerHTML = `<b>${game.msg.big}</b>${game.msg.small ? `<span>${game.msg.small}</span>` : ''}`;
    m.classList.remove('show'); m.offsetWidth; m.classList.add('show');
  }
}

/* ── el mapache juega ── */
let ai = null;
function runAI(now) {
  if (!ai) { ai = {t: now, phase: 'think'}; return; }
  if (ai.phase === 'think' && now - ai.t > 900) { ai.plan = aiPlan(game); ai.from = aimAngle; ai.t = now; ai.phase = 'aim'; }
  if (ai.phase === 'aim') {
    const k = Math.min(1, (now - ai.t) / 800), e = k * k * (3 - 2 * k);
    let d = ai.plan.angle - ai.from; d = Math.atan2(Math.sin(d), Math.cos(d));
    aimAngle = ai.from + d * e;
    if (k >= 1) { ai.t = now; ai.phase = 'pull'; }
  }
  if (ai.phase === 'pull') {
    power = Math.min(ai.plan.power, (now - ai.t) / 600); renderPower();
    if (power >= ai.plan.power) { game.shoot(aimAngle, power); power = 0; renderPower(); ai = null; }
  }
}

/* ── simulación y dibujo de la mesa ── */
const tmpAxis = new THREE.Vector3();
function updatePool(dt, now) {
  acc = Math.min(acc + dt, .1);
  while (acc >= 1 / 120) { game.update(1 / 120); acc -= 1 / 120; }
  for (const b of game.balls) {
    const m = ballMeshes[b.id];
    m.visible = b.active; m.position.set(b.x, RADIUS, b.z);
    const sp = Math.hypot(b.vx, b.vz);
    if (sp > .001) { tmpAxis.set(b.vz, 0, -b.vx).normalize(); m.rotateOnWorldAxis(tmpAxis, sp * dt / RADIUS); }
  }
  if (state !== 'pool') { cue.visible = guide.visible = false; return; }
  if (charging) { power = Math.min(1, (now - charging) / 1300); renderPower(); }
  if (!game.busy && !game.over && game.vsAI && game.turn === 1) runAI(now);
  const c = game.ball(0), show = !game.busy && !game.over && c.active;
  cue.visible = show; guide.visible = show && (!game.vsAI || game.turn === 0);
  if (show) {
    cue.position.set(c.x, RADIUS, c.z); cue.rotation.y = -aimAngle;
    cue.children[0].position.x = -(.03 + power * .5);
  }
  if (guide.visible) {
    const p = predict(game.balls, aimAngle), dx = Math.cos(aimAngle), dz = Math.sin(aimAngle);
    gLine.position.set(c.x + dx * RADIUS, 0, c.z + dz * RADIUS); gLine.rotation.y = -aimAngle; gLine.scale.x = Math.max(.001, p.dist - RADIUS);
    gRing.position.set(p.gx, 0, p.gz);
    gObj.visible = gCue.visible = !!p.hit;
    if (p.hit) {
      gObj.position.set(p.hit.x, 0, p.hit.z); gObj.rotation.y = -Math.atan2(p.oz, p.ox); gObj.scale.x = .25 + .55 * p.cut;
      gCue.position.set(p.gx, 0, p.gz); gCue.rotation.y = -Math.atan2(p.tz, p.tx); gCue.scale.x = .35 * (1 - p.cut) + .02;
      // si la bola apuntada no es tuya, la guía se pone roja
      const legal = !!p.hit;
      gRing.material = gLine.material = legal ? INKB : REDB;
    } else gRing.material = gLine.material = INKB;
  }
  renderHUD();
}

/* vista cenital: la mesa entera llena la pantalla, girada en vertical en el móvil */
/* galería: la pared de fichas cabe a lo ancho; en vertical se ven 2 columnas y se arrastra de lado */
const galV = {pos: new THREE.Vector3(), look: new THREE.Vector3()};
function galleryView() {
  const a = innerWidth / innerHeight, t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), portrait = a < 1;
  const halfW = portrait ? 2.05 : 4.15, halfH = 1.55;
  const d = Math.max(halfH / t, halfW / (t * a));
  const pan = portrait ? THREE.MathUtils.clamp(yaw * 5, -1.9, 1.9) : 0;   // como un carrusel: deslizar a la izquierda muestra lo de la derecha
  galV.look.set(3.8 + pan, 1.72, -6.15); galV.pos.set(3.8 + pan, 1.78, -6.15 + d);
  return galV;
}
const poolV = {pos: new THREE.Vector3(), look: new THREE.Vector3(), up: new THREE.Vector3()};
function poolView() {
  const a = innerWidth / innerHeight, portrait = a < 1;
  if (portrait) return poolViewTall();
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const W = 4.5 * TS, D = 2.55 * TS;
  const spanV = (portrait ? W : D) * (portrait ? 1.46 : 1.6), spanH = (portrait ? D : W) * (portrait ? 1.45 : 1.38);
  const h = Math.max(spanV / 2 / t, spanH / 2 / (t * a));
  poolV.look.set(TABLE_POS.x, TOP, TABLE_POS.z + (portrait ? 0 : -.04));
  poolV.pos.set(TABLE_POS.x, TOP + h, TABLE_POS.z + .001);
  poolV.up.set(portrait ? 1 : 0, 0, portrait ? 0 : -1);
  return poolV;
}

// hueco libre de la pantalla, medido una vez al entrar al billar o al girar el móvil
let gap = null;
function poolGap() {
  if (gap) return gap;
  const r = s => document.querySelector(s).getBoundingClientRect();
  // abajo: el menú y la línea de ayuda (que cambia de texto; se reserva sitio para dos líneas)
  return gap = {top: r('.pool-hud').bottom + 10, bottom: Math.max(innerHeight - r('#nav').top + 10, 134), left: r('#power').right + 6, right: innerWidth - r('#reset').left + 6};
}
// móvil en vertical: la mesa entera en el hueco que dejan el marcador (arriba), la fuerza (izq.),
// "NUEVA PARTIDA" (der.) y la ayuda + menú (abajo)
function poolViewTall() {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), a = innerWidth / innerHeight;
  const {top, bottom, left, right} = poolGap();
  const availW = innerWidth - left - right, availH = innerHeight - top - bottom;
  const W = 4.5 * TS * 1.13, D = 2.55 * TS * 1.24;               // largo / ancho con bandas y troneras
  const h = Math.max(W * innerHeight / (2 * t * availH), D * innerWidth / (2 * t * a * availW));
  const wpp = 2 * h * t / innerHeight;                            // mundo por píxel
  const cx = (left + innerWidth - right) / 2 - innerWidth / 2, cy = (top + innerHeight - bottom) / 2 - innerHeight / 2;
  // vista cenital con "arriba" = +x: derecha de pantalla = +z, abajo = -x
  const x = TABLE_POS.x + cy * wpp, z = TABLE_POS.z - cx * wpp;
  poolV.look.set(x, TOP, z); poolV.pos.set(x, TOP + h, z + .001); poolV.up.set(1, 0, 0);
  return poolV;
}

/* ───────────── bucle ─────────────
   Solo se vuelve a pintar la escena cuando algo cambia (cámara, bolas, hover, mapache).
   Quieto, el dibujo "tiembla" a 7 fps repitiendo solo el filtro de tinta, que es barato. */
const clock = new THREE.Clock(), tmp = new THREE.Vector3(), off = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
let lastBoil = -1, perfSum = 0, perfN = 0, lastT = performance.now(), pendingHover = null;
const lastCam = new THREE.Vector3(); let lastMove = 0, lastRender = 0, poolKey = "", perfWindow = 12, slowStreak = 0, downgraded = false;
const panelEl = $('#panel');
const MAX_QUALITY = quality;

function updateLabels() {
  for (const l of labelEls) {
    tmp.copy(l.pos).project(camera);
    if (!l.w) l.w = l.el.offsetWidth;                                   // ancho medido una vez (se borra al redimensionar)
    const half = l.w / 2 + 8, sx = Math.min(innerWidth - half, Math.max(half, (tmp.x * .5 + .5) * innerWidth));   // nunca se sale de la pantalla
    l.el.style.transform = `translate(${sx}px, ${(-tmp.y * .5 + .5) * innerHeight - 30}px) translate(-50%,-100%)`;
    l.el.style.visibility = tmp.z < 1 ? '' : 'hidden';
  }
  if (!bubble.hidden) { tmp.set(-1.2, 2.05, 1.4).project(camera); bubble.style.transform = `translate(${(tmp.x * .5 + .5) * innerWidth}px, ${(-tmp.y * .5 + .5) * innerHeight}px) translate(-20%,-100%)`; }
}
function resizeTargets() {
  renderer.setPixelRatio(quality); renderer.setSize(innerWidth, innerHeight);
  rt.color.depthTexture.dispose(); rt.color.dispose();
  rt = targets(); bindTargets(); sceneDirty = true;
}

function frame(now) {
  requestAnimationFrame(frame);
  // tope de 60 fps: en pantallas de 120/144 Hz no se dibuja de más
  if (now - lastRender < 12) return;
  lastRender = now;
  const dt = Math.min(clock.getDelta(), .05);
  const panelOpen = panelEl.open;
  if (pendingHover) { const h = panelOpen ? null : pick(pendingHover); setHover(h); h ? showTip(h, pendingHover) : hideTip(); pendingHover = null; }

  // cámara
  const v = state === 'pool' ? poolView() : state === 'gallery' ? galleryView() : views[state], upT = state === 'pool' ? v.up : UP;
  if (state === 'pool' || state === 'gallery') tmp.copy(v.pos);
  else {
    off.copy(v.pos).sub(v.look).applyAxisAngle(UP, yaw);
    off.y += pitch * off.length(); off.multiplyScalar(zoom * (state === 'desk' ? Math.sqrt(fit) : fit));
    tmp.copy(v.look).add(off);
  }
  if (camPos.distanceToSquared(tmp) + camLook.distanceToSquared(v.look) + camera.up.distanceToSquared(upT) > 1e-6) {
    const k = reduced ? 1 : 1 - Math.pow(.025, dt);
    camPos.lerp(tmp, k); camLook.lerp(v.look, k); camera.up.lerp(upT, k).normalize();
    camera.position.copy(camPos); camera.lookAt(camLook);
    sceneDirty = true;
  }

  // billar
  if (moving(game.balls)) { sceneDirty = true; shadowDirty = !lowEnd; }
  updatePool(dt, now);
  if (state === 'pool') {
    const c = game.balls[0];
    const key = `${aimAngle.toFixed(4)}|${power.toFixed(3)}|${c.x.toFixed(4)},${c.z.toFixed(4)}|${game.turn}|${game.busy}|${ai ? ai.phase : ''}`;
    if (key !== poolKey) { poolKey = key; sceneDirty = true; }
  }

  // temblor del dibujo + mapache en "stop motion"
  const boil = reduced ? 0 : Math.floor(now / 1000 * 7) % 64;
  const boilChanged = boil !== lastBoil && !panelOpen;
  if (boilChanged) {
    lastBoil = boil;
    ink.uniforms.boil.value = boil;
    ink.uniforms.flicker.value = reduced ? 1 : .985 + ((Math.sin(boil * 12.9898) * 43758.5453) % 1 + 1) % 1 * .03;
    // los muñecos solo se animan donde se ven (garaje y escritorio); en el resto solo tiembla el trazo
    if (!reduced && (state === 'overview' || state === 'desk')) {
      const t = now / 1000;
      buddy.children[0].scale.y = 1.15 + Math.sin(t * 2.2) * .025;
      buddyHead.rotation.z = Math.sin(t * .9) * .08; buddyHead.rotation.y = Math.sin(t * .5) * .25;
      buddyTail.rotation.y = Math.sin(t * 1.6) * .35;
      buddyHead.position.y = now < talkUntil ? .98 + (boil % 2) * .035 : .98;
      // vapor: sube, se ensancha y vuelve a empezar
      steam.forEach((p, i) => { const k = ((t * .45 + i / 3) % 1); p.position.y = 1.02 + k * .32; p.position.x = -.85 + Math.sin(t * 2 + i * 2) * .025; p.scale.setScalar(.6 + k * 1.3); p.visible = k < .9; });
      // celular: "BEP BEP" cada 1,5 s
      const ring = (t % 1.5) < .55;   // un BEP BEP cada 1,5 s
      if (phone) { const j = ring ? (boil % 2 ? 1 : -1) : 0; phone.position.x = .78 + j * .014; phone.position.z = .12; phone.rotation.y = -.35 + j * .08; }
      beps.forEach((sp, i) => {
        const on = ring && i < 2 && ((boil + i) % 2 === 0);
        sp.visible = on;
        if (on) {
          const r = Math.sin((boil + 1) * (i + 3) * 12.9898) * 43758.5453, f = r - Math.floor(r);
          sp.position.set(.78 + (f - .5) * .12, 1.06 + i * .1, .12);
          sp.material.rotation = (f - .5) * .2; sp.scale.set(.46, .17, 1);
        }
      });
      sceneDirty = true;
    }
  }
  if (!bubble.hidden && now > talkUntil) bubble.hidden = true;

  if (sceneDirty) {
    if (shadowDirty) { renderer.shadowMap.needsUpdate = true; shadowDirty = false; }
    renderer.setRenderTarget(rt.color); renderer.render(scene, camera);
    updateLabels();
  }
  if (sceneDirty || boilChanged) { renderer.setRenderTarget(null); renderer.render(quadScene, quadCam); }

  // calidad adaptativa: si va lento mientras se mueve, baja la resolución
  if (sceneDirty) {
    const ft = now - lastT;
    if (ft < 120 && ft > 0) { perfSum += ft; perfN++; }
    if (perfN >= perfWindow) {
      const avg = perfSum / perfN; perfSum = perfN = 0; perfWindow = 40;
      // solo si va de verdad lento (<~25 fps); muchos móviles van a 30 fps fijos en ahorro de batería
      if (avg > 40 && quality > MIN_QUALITY) { quality = Math.max(MIN_QUALITY, quality * .8); resizeTargets(); slowStreak++; downgraded = true; }
      // si aun al mínimo va lento: sombras más simples y sin sombras de bolas
      if (slowStreak >= 3 && quality <= MIN_QUALITY && renderer.shadowMap.type !== THREE.BasicShadowMap) {
        renderer.shadowMap.type = THREE.BasicShadowMap; sun.shadow.mapSize.setScalar(1024); sun.shadow.map?.dispose(); sun.shadow.map = null;
        ballMeshes.forEach(m => m.castShadow = false); shadowDirty = true; sceneDirty = true;
      }
    }
  }
  // con la cámara quieta, vuelve a la nitidez completa (el dibujo quieto cuesta poco)
  // "quieta" = la cámara no se ha movido (los muñecos del garaje se animan siempre, eso no cuenta)
  if (camera.position.distanceToSquared(lastCam) > 1e-6 || dragging || game.busy) { lastMove = now; lastCam.copy(camera.position); }
  else if (quality < MAX_QUALITY && now - lastMove > 1200) { quality = MAX_QUALITY; resizeTargets(); perfSum = perfN = 0; }
  sceneDirty = false; lastT = now;
}

document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, {passive: false});
let lastTouchEnd = 0;
document.addEventListener('touchend', e => { const n = Date.now(); if (n - lastTouchEnd < 320 && !e.target.closest('a,button,input,textarea')) e.preventDefault(); lastTouchEnd = n; }, {passive: false});
let resizeTimer;
addEventListener('resize', () => {
  fitView(); labelEls.forEach(l => { l.w = 0; }); gap = null;
  renderer.setSize(innerWidth, innerHeight); sceneDirty = true;
  clearTimeout(resizeTimer); resizeTimer = setTimeout(resizeTargets, 150);
});
document.addEventListener('visibilitychange', () => { clock.getDelta(); sceneDirty = true; });

// la letra manuscrita llega después: se repintan las texturas cuando esté lista
function redrawHand() {
  for (const t of canvasTextures) { const c = t.image; t.userData.draw(c.getContext('2d'), c.width, c.height); t.needsUpdate = true; }
  sceneDirty = true;
}
document.fonts.addEventListener?.('loadingdone', redrawHand);
redrawHand();

go('overview');
window.portfolioReady = true;
requestAnimationFrame(t => { frame(t); $('#loading').classList.add('done'); });
