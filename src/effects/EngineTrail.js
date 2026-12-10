import * as THREE from 'three';

const CYAN = new THREE.Color(0.1, 0.9, 1.3);
const MAGENTA = new THREE.Color(1.3, 0.1, 1.0);

/**
 * Estela de propulsión: emite partículas desde las toberas de la nave.
 * Como el mundo se desplaza hacia +Z, las partículas reciben esa velocidad
 * y "se quedan atrás" respecto a la nave.
 */
export class EngineTrail {
  constructor(particles, rate = 90) {
    this.particles = particles;
    this.rate = rate; // partículas por segundo y por tobera
    this.accumulator = 0;
    this._engines = [];
    this._vel = new THREE.Vector3();
    this._col = new THREE.Color();
  }

  update(dt, player, speed, active) {
    if (!active) {
      this.accumulator = 0;
      return;
    }

    this.accumulator += dt * this.rate * (0.6 + Math.min(speed / 60, 1));
    const count = Math.floor(this.accumulator);
    if (count === 0) return;
    this.accumulator -= count;

    const engines = player.getEngineWorldPositions(this._engines);
    for (let n = 0; n < count; n++) {
      for (const p of engines) {
        this._vel.set(
          (Math.random() - 0.5) * 1.2 - player.velocityX * 0.15,
          (Math.random() - 0.5) * 1.2,
          speed * 0.55 + 6 + Math.random() * 4
        );
        this._col.copy(CYAN).lerp(MAGENTA, Math.random());
        this.particles.emit(p, this._vel, this._col, 0.22 + Math.random() * 0.2, 0.22 + Math.random() * 0.25, 1.5);
      }
    }
  }
}
