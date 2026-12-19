// Metros y segundos. Pasos fijos para que el juego no dependa de los fps.
// step() puede apuntar lo que pasa en `events`: choques ('hit') y bolas entroneradas ('pot').
export const RADIUS = .067;
export const LIMIT_X = 1.92;
export const LIMIT_Z = .94;
export const POCKETS = [[-1.91,-.94],[0,-.99],[1.91,-.94],[-1.91,.94],[0,.99],[1.91,.94]];
export const HEAD_X = -1.05; // línea de saque: la blanca se coloca a la izquierda en el saque

export function rack() {
  const balls = [{id:0,x:HEAD_X,z:0,vx:0,vz:0,active:true}];
  // la 8 en el centro, una lisa y una rayada en las esquinas traseras
  const order = [1,9,2,10,8,3,11,4,12,5,6,13,14,7,15];
  let i = 0;
  for (let row = 0; row < 5; row++) for (let col = 0; col <= row; col++)
    balls.push({id:order[i++], x:.6 + row*RADIUS*1.76, z:(col - row/2)*RADIUS*2.04, vx:0, vz:0, active:true});
  return balls;
}
export function moving(balls) { return balls.some(b => b.active && Math.hypot(b.vx, b.vz) > .015); }

export function step(balls, dt, events) {
  for (const b of balls) {
    if (!b.active) continue;
    b.x += b.vx*dt; b.z += b.vz*dt;
    const speed = Math.hypot(b.vx, b.vz), next = Math.max(0, speed - (.3 + speed*.12)*dt);
    if (speed > 0) { b.vx *= next/speed; b.vz *= next/speed; }
    if (POCKETS.some(([x, z]) => Math.hypot(b.x - x, b.z - z) < .15)) {
      b.active = false; b.vx = b.vz = 0; events?.push({type:'pot', id:b.id}); continue;
    }
    const bx = LIMIT_X - RADIUS, bz = LIMIT_Z - RADIUS;
    if (Math.abs(b.x) > bx && b.x*b.vx > 0) { b.x = Math.sign(b.x)*bx; b.vx *= -.8; b.vz *= .96; events?.push({type:'rail', id:b.id}); }
    if (Math.abs(b.z) > bz && b.z*b.vz > 0) { b.z = Math.sign(b.z)*bz; b.vz *= -.8; b.vx *= .96; events?.push({type:'rail', id:b.id}); }
  }
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], b = balls[j]; if (!a.active || !b.active) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= RADIUS*2) continue;
    const nx = d > 1e-8 ? dx/d : 1, nz = d > 1e-8 ? dz/d : 0, overlap = (RADIUS*2 - d)/2 + .000001;
    a.x -= nx*overlap; a.z -= nz*overlap; b.x += nx*overlap; b.z += nz*overlap;
    const approach = (a.vx - b.vx)*nx + (a.vz - b.vz)*nz;
    if (approach > 0) {
      const impulse = approach*.96;
      a.vx -= impulse*nx; a.vz -= impulse*nz; b.vx += impulse*nx; b.vz += impulse*nz;
      events?.push({type:'hit', a:a.id, b:b.id});
    }
  }
}

export function free(balls, x, z, skip = 0) {
  if (Math.abs(x) > LIMIT_X - RADIUS || Math.abs(z) > LIMIT_Z - RADIUS) return false;
  if (POCKETS.some(([px, pz]) => Math.hypot(x - px, z - pz) < .2)) return false;
  return balls.every(b => b.id === skip || !b.active || Math.hypot(b.x - x, b.z - z) > RADIUS*2.05);
}
export function respawnCue(balls) {
  const cue = balls[0];
  for (let x = HEAD_X; x > -1.8; x -= .12) for (const z of [0, .15, -.15, .3, -.3, .45, -.45, .6, -.6])
    if (free(balls, x, z)) { Object.assign(cue, {x, z, vx:0, vz:0, active:true}); return; }
  for (let x = -1.7; x < 1.7; x += .1) for (let z = -.8; z < .8; z += .1)
    if (free(balls, x, z)) { Object.assign(cue, {x, z, vx:0, vz:0, active:true}); return; }
}
