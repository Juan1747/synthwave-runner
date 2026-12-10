import * as THREE from 'three';
import { createParticleMaterial } from '../shaders/materials.js';

/**
 * Sistema de partículas genérico sobre un único THREE.Points.
 * Usa un buffer circular de capacidad fija (sin asignaciones por frame):
 * cuando se llena, las partículas nuevas reemplazan a las más antiguas.
 */
export class ParticleSystem {
  constructor(capacity = 4000) {
    this.capacity = capacity;
    this.cursor = 0;

    this.position = new Float32Array(capacity * 3);
    this.velocity = new Float32Array(capacity * 3);
    this.color = new Float32Array(capacity * 3);
    this.size = new Float32Array(capacity);
    this.alpha = new Float32Array(capacity);
    this.baseSize = new Float32Array(capacity);
    this.life = new Float32Array(capacity);
    this.maxLife = new Float32Array(capacity);
    this.drag = new Float32Array(capacity);
    this.gravity = new Float32Array(capacity);

    const geometry = new THREE.BufferGeometry();
    const attr = (array, itemSize) => new THREE.BufferAttribute(array, itemSize).setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', attr(this.position, 3));
    geometry.setAttribute('aColor', attr(this.color, 3));
    geometry.setAttribute('aSize', attr(this.size, 1));
    geometry.setAttribute('aAlpha', attr(this.alpha, 1));

    this.material = createParticleMaterial();
    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 10;
  }

  /** Ajusta la escala de tamaño según viewport y FOV de la cámara. */
  setViewport(height, fov, pixelRatio) {
    this.material.uniforms.uScale.value = (height * 0.5) / Math.tan(THREE.MathUtils.degToRad(fov) * 0.5);
    this.material.uniforms.uPixelRatio.value = pixelRatio;
  }

  /**
   * @param p   posición (Vector3)
   * @param v   velocidad (Vector3)
   * @param c   color (THREE.Color, admite HDR > 1)
   */
  emit(p, v, c, size, life, drag = 0, gravity = 0) {
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.capacity;
    const i3 = i * 3;
    this.position[i3] = p.x;
    this.position[i3 + 1] = p.y;
    this.position[i3 + 2] = p.z;
    this.velocity[i3] = v.x;
    this.velocity[i3 + 1] = v.y;
    this.velocity[i3 + 2] = v.z;
    this.color[i3] = c.r;
    this.color[i3 + 1] = c.g;
    this.color[i3 + 2] = c.b;
    this.baseSize[i] = size;
    this.size[i] = size;
    this.alpha[i] = 1;
    this.life[i] = life;
    this.maxLife[i] = life;
    this.drag[i] = drag;
    this.gravity[i] = gravity;
  }

  update(dt) {
    for (let i = 0; i < this.capacity; i++) {
      if (this.life[i] <= 0) continue;

      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.alpha[i] = 0;
        this.size[i] = 0;
        continue;
      }

      const i3 = i * 3;
      const damping = Math.exp(-this.drag[i] * dt);
      this.velocity[i3] *= damping;
      this.velocity[i3 + 1] = this.velocity[i3 + 1] * damping + this.gravity[i] * dt;
      this.velocity[i3 + 2] *= damping;

      this.position[i3] += this.velocity[i3] * dt;
      this.position[i3 + 1] += this.velocity[i3 + 1] * dt;
      this.position[i3 + 2] += this.velocity[i3 + 2] * dt;

      const t = this.life[i] / this.maxLife[i];
      this.alpha[i] = t;
      this.size[i] = this.baseSize[i] * (0.35 + 0.65 * t);
    }

    const attrs = this.points.geometry.attributes;
    attrs.position.needsUpdate = true;
    attrs.aColor.needsUpdate = true;
    attrs.aSize.needsUpdate = true;
    attrs.aAlpha.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    this.alpha.fill(0);
    this.size.fill(0);
  }
}
