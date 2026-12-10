import * as THREE from 'three';

const PALETTE = [
  new THREE.Color(1.6, 0.15, 1.3), // magenta
  new THREE.Color(0.1, 1.3, 1.6), // cyan
  new THREE.Color(1.8, 0.6, 0.1), // naranja
  new THREE.Color(1.5, 1.5, 1.5), // blanco
];

/**
 * Explosión de choque: ráfaga esférica de chispas rápidas + brasas lentas
 * y un destello de luz puntual.
 */
export class Explosion {
  constructor(particles, scene) {
    this.particles = particles;
    this.flash = new THREE.PointLight(0xff3cc8, 0, 40, 1.5);
    scene.add(this.flash);
    this._dir = new THREE.Vector3();
    this._vel = new THREE.Vector3();
  }

  trigger(position) {
    this.flash.position.copy(position);
    this.flash.intensity = 40;

    // Chispas rápidas
    for (let i = 0; i < 450; i++) {
      this._dir.randomDirection();
      this._dir.y = Math.abs(this._dir.y) * 0.8 + 0.1;
      const speed = 8 + Math.random() * 26;
      this._vel.copy(this._dir).multiplyScalar(speed);
      const color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
      this.particles.emit(position, this._vel, color, 0.18 + Math.random() * 0.3, 0.6 + Math.random() * 1.0, 1.8, -14);
    }

    // Brasas / humo de neón grandes y lentas
    for (let i = 0; i < 60; i++) {
      this._dir.randomDirection();
      this._vel.copy(this._dir).multiplyScalar(3 + Math.random() * 7);
      const color = PALETTE[Math.floor(Math.random() * 2)];
      this.particles.emit(position, this._vel, color, 0.5 + Math.random() * 0.6, 1.0 + Math.random() * 1.2, 1.2, 1.5);
    }
  }

  update(dt) {
    if (this.flash.intensity > 0.01) {
      this.flash.intensity = THREE.MathUtils.damp(this.flash.intensity, 0, 5, dt);
    } else {
      this.flash.intensity = 0;
    }
  }
}
