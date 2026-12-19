/* Billar: gana quien meta más bolas.
   - Todas las bolas valen igual (lisas, rayadas y la 8): 1 punto cada una.
   - Si metes alguna, sigues tirando.
   - Falta (blanca dentro o no tocar nada): turno para el rival con bola en mano.
   - Gana el primero en llegar a 8 (más de la mitad de 15); si se acaban, gana quien tenga más. */
import {rack, step, moving, respawnCue, free, RADIUS, LIMIT_X, LIMIT_Z, POCKETS, HEAD_X} from './physics.js';

export const MAX_SPEED = 5.6;
export const WIN = 8;
const T = (en, es) => (globalThis.LANG === 'es' ? es : en);

export class Game {
  constructor(vsAI = true) { this.vsAI = vsAI; this.reset(); }
  reset() {
    this.balls = rack();
    this.turn = 0;
    this.score = [0, 0]; this.potted = [[], []];
    this.over = false; this.winner = null;
    this.inHand = 'kitchen';
    this.shot = null; this.events = [];
    this.say(T('YOUR BREAK', 'SACAS TÚ'), T('Most balls potted wins. First to ' + WIN + '.', 'Gana quien meta más bolas. Primero a ' + WIN + '.'));
  }
  get names() { return [T('YOU', 'TÚ'), this.vsAI ? T('DOG', 'PERRO') : T('PLAYER 2', 'JUGADOR 2')]; }
  say(big, small = '') { this.msg = {big, small, at: performance.now()}; }
  ball(id) { return this.balls.find(b => b.id === id); }
  targets() { return this.balls.filter(b => b.active && b.id !== 0); }
  get busy() { return !!this.shot; }

  canPlaceCue(x, z) {
    if (!this.inHand) return false;
    if (this.inHand === 'kitchen' && x > HEAD_X) return false;
    return free(this.balls, x, z, 0);
  }
  shoot(angle, power) {
    if (this.over || this.shot || !this.ball(0).active) return false;
    const s = Math.max(.08, power) * MAX_SPEED;
    const c = this.ball(0); c.vx = Math.cos(angle) * s; c.vz = Math.sin(angle) * s;
    this.shot = {first: null, pots: []};
    this.events = []; this.inHand = false;
    return true;
  }
  update(dt) {
    step(this.balls, dt, this.events);
    if (!this.shot) { this.events.length = 0; return; }
    for (const e of this.events) {
      if (e.type === 'hit' && this.shot.first === null && (e.a === 0 || e.b === 0)) this.shot.first = e.a === 0 ? e.b : e.a;
      if (e.type === 'pot') this.shot.pots.push(e.id);
    }
    this.events.length = 0;
    if (!moving(this.balls)) this.resolve();
  }
  resolve() {
    const s = this.shot; this.shot = null;
    const me = this.turn, other = 1 - me, name = this.names[me];
    const cueIn = s.pots.includes(0), objects = s.pots.filter(id => id !== 0);
    this.score[me] += objects.length; this.potted[me].push(...objects);
    if (cueIn) respawnCue(this.balls);
    const left = this.targets().length;
    if (this.score[me] >= WIN || this.score[other] >= WIN || left === 0) {
      this.over = true;
      this.winner = this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1;
      return this.say(this.winner === -1 ? T('DRAW', 'EMPATE') : this.winner === 0 ? T('YOU WIN!', '¡GANASTE!') : (this.vsAI ? T('THE DOG WINS', 'GANA EL PERRO') : T(`${this.names[this.winner]} WINS`, `GANA ${this.names[this.winner]}`)),
        `${this.score[0]} — ${this.score[1]}`);
    }
    const foul = cueIn ? T('Cue ball potted.', 'La blanca se coló.') : s.first === null ? T('No ball was hit.', 'No tocó ninguna bola.') : '';
    if (foul) {
      this.turn = other; this.inHand = 'table';
      this.say(T('FOUL!', '¡FALTA!'), T(`${foul} Ball in hand for ${this.names[other]}.`, `${foul} Bola en mano para ${this.names[other]}.`));
    } else if (objects.length) {
      this.say(objects.length > 1 ? `+${objects.length}!` : T('IN!', '¡DENTRO!'), T(`${name} keeps shooting.`, `Sigue tirando ${name}.`));
    } else {
      this.turn = other;
      this.say(T(`TURN: ${this.names[other]}`, `TURNO: ${this.names[other]}`), '');
    }
  }
}

/* ── predicción: dónde choca la blanca y hacia dónde sale la bola tocada ── */
export function predict(balls, angle) {
  const c = balls[0], dx = Math.cos(angle), dz = Math.sin(angle), R2 = (2 * RADIUS) ** 2;
  let best = Infinity, hit = null;
  for (const b of balls) {
    if (!b.active || b.id === 0) continue;
    const fx = c.x - b.x, fz = c.z - b.z, bq = fx * dx + fz * dz, disc = bq * bq - (fx * fx + fz * fz - R2);
    if (disc < 0) continue;
    const t = -bq - Math.sqrt(disc);
    if (t > 0 && t < best) { best = t; hit = b; }
  }
  const bx = LIMIT_X - RADIUS, bz = LIMIT_Z - RADIUS;
  const tw = Math.min(dx > 0 ? (bx - c.x) / dx : dx < 0 ? (-bx - c.x) / dx : Infinity, dz > 0 ? (bz - c.z) / dz : dz < 0 ? (-bz - c.z) / dz : Infinity);
  if (!hit || best > tw) return {gx: c.x + dx * tw, gz: c.z + dz * tw, dist: tw, hit: null};
  const gx = c.x + dx * best, gz = c.z + dz * best;
  let ox = hit.x - gx, oz = hit.z - gz; const ol = Math.hypot(ox, oz); ox /= ol; oz /= ol;
  const cut = dx * ox + dz * oz; // 1 = de lleno, 0 = rozando
  let tx = dx - ox * cut, tz = dz - oz * cut; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
  return {gx, gz, dist: best, hit, ox, oz, tx, tz, cut};
}

/* ── el mapache: busca la mejor tronera para alguna de sus bolas ── */
function clear(balls, ax, az, bx, bz, skip) {
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1e-6) return true;
  const ux = dx / L, uz = dz / L;
  return balls.every(b => {
    if (!b.active || skip.includes(b.id)) return true;
    const t = (b.x - ax) * ux + (b.z - az) * uz; if (t < 0 || t > L) return true;
    return Math.hypot(ax + ux * t - b.x, az + uz * t - b.z) > RADIUS * 2.02;
  });
}
function bestShot(game, cx, cz) {
  const balls = game.balls; let best = null;
  for (const t of game.targets()) for (const [px, pz] of POCKETS) {
    let dx = px - t.x, dz = pz - t.z; const d2 = Math.hypot(dx, dz); dx /= d2; dz /= d2;
    const gx = t.x - dx * RADIUS * 2, gz = t.z - dz * RADIUS * 2;
    let vx = gx - cx, vz = gz - cz; const d1 = Math.hypot(vx, vz); if (d1 < RADIUS) continue; vx /= d1; vz /= d1;
    const cut = vx * dx + vz * dz; if (cut < .25) continue;
    if (!clear(balls, cx, cz, gx, gz, [0, t.id]) || !clear(balls, t.x, t.z, px, pz, [0, t.id])) continue;
    const score = cut * cut / (d1 + d2 * 1.6);
    if (!best || score > best.score) best = {score, angle: Math.atan2(vz, vx), power: Math.min(.95, .32 + (d1 + d2 * 1.4) * .14)};
  }
  return best;
}
export function aiPlan(game) {
  const c = game.ball(0);
  if (game.inHand) {
    let top = null;
    for (let i = 0; i < 90; i++) {
      const x = -1.8 + Math.random() * (game.inHand === 'kitchen' ? .75 : 3.6), z = (Math.random() - .5) * 1.7;
      if (!game.canPlaceCue(x, z)) continue;
      const s = bestShot(game, x, z); if (s && (!top || s.score > top.s.score)) top = {x, z, s};
    }
    if (top) { c.x = top.x; c.z = top.z; }
  }
  let plan = bestShot(game, c.x, c.z);
  if (!plan) { // sin tiro claro: golpea la bola suya más cercana
    const t = game.targets(1).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))[0];
    plan = {angle: t ? Math.atan2(t.z - c.z, t.x - c.x) : Math.PI, power: .55};
  }
  if (game.inHand === 'kitchen') plan = {angle: Math.atan2(-c.z, .6 - c.x), power: .95}; // saque
  plan.angle += (Math.random() - .5) * .035; // el mapache no es perfecto
  return plan;
}
