import * as THREE from 'three';
import { createGroundMaterial, createSunMaterial } from '../shaders/materials.js';

export const TRACK_HALF = 9.6;
const CELL_SIZE = 4;

/**
 * Suelo infinito con cuadrícula de neón (shader propio), sol retro y estrellas.
 * El suelo NO se mueve: el avance se simula desplazando la cuadrícula y el
 * ruido de las montañas en el shader mediante uniforms.
 */
export class Environment {
  constructor(scene) {
    this.offset = 0;

    // ---------- Suelo ----------
    const groundGeo = new THREE.PlaneGeometry(280, 360, 140, 180);
    groundGeo.rotateX(-Math.PI / 2);
    groundGeo.translate(0, 0, -140); // de z = +40 a z = -320
    this.groundMaterial = createGroundMaterial({ trackHalf: TRACK_HALF, cellSize: CELL_SIZE });
    this.ground = new THREE.Mesh(groundGeo, this.groundMaterial);
    this.ground.frustumCulled = false; // los vértices se desplazan en GPU
    scene.add(this.ground);

    // ---------- Sol ----------
    this.sunMaterial = createSunMaterial();
    this.sun = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), this.sunMaterial);
    this.sun.position.set(0, 22, -480);
    this.sun.renderOrder = -1;
    scene.add(this.sun);

    // ---------- Estrellas ----------
    const count = 600;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 1400;
      pos[i * 3 + 1] = 15 + Math.random() * 420;
      pos[i * 3 + 2] = -520 - Math.random() * 80;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xffd6ff,
        size: 1.6,
        sizeAttenuation: false,
        fog: false,
        transparent: true,
        opacity: 0.85,
      })
    );
    this.stars.renderOrder = -2;
    scene.add(this.stars);
  }

  update(dt, speed, time) {
    this.offset += speed * dt;
    const u = this.groundMaterial.uniforms;
    u.uTime.value = time;
    u.uOffset.value = this.offset;
    u.uGridOffset.value = this.offset % CELL_SIZE;
    this.sunMaterial.uniforms.uTime.value = time;
  }
}
