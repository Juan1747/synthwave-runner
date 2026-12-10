import * as THREE from 'three';
import { ObjectPool } from '../core/ObjectPool.js';
import { createObstacleMaterial } from '../shaders/materials.js';
import { applyCurvature } from '../shaders/curvature.js';

const LANES = [-7.2, -3.6, 0, 3.6, 7.2];
const SPAWN_Z = -230;
const DESPAWN_Z = 20;

/** Definición de cada tipo de obstáculo (geometría y material compartidos). */
function createTypes() {
  const box = (w, h, d, color) => {
    const geometry = new THREE.BoxGeometry(w, h, d);
    geometry.computeBoundingBox();
    return { geometry, material: createObstacleMaterial(color, new THREE.Vector3(w / 2, h / 2, d / 2), 1) };
  };

  const pillar = box(2.2, 6, 2.2, new THREE.Color(1.0, 0.1, 0.85));
  const wall = box(6.0, 1.8, 1.2, new THREE.Color(0.0, 0.9, 1.0));

  const mineGeo = new THREE.OctahedronGeometry(1.3, 0);
  const mineColor = new THREE.Color(1.0, 0.45, 0.05);

  return {
    pillar: { ...pillar, y: 3.0, collider: 'box' },
    wall: { ...wall, y: 0.9, collider: 'box' },
    mine: {
      geometry: mineGeo,
      material: createObstacleMaterial(mineColor, new THREE.Vector3(1, 1, 1), 0),
      edges: new THREE.EdgesGeometry(mineGeo),
      edgeMaterial: applyCurvature(new THREE.LineBasicMaterial({ color: mineColor.clone().multiplyScalar(3) })),
      y: 1.3,
      collider: 'sphere',
      radius: 1.05,
    },
  };
}

/**
 * Genera filas de obstáculos lejos, los mueve hacia la cámara y los recicla
 * con Object Pooling. Colisiones: Box3 (pilares, muros) y Bounding Sphere (minas).
 */
export class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.types = createTypes();
    this.active = [];
    this.pools = {};

    for (const [name, type] of Object.entries(this.types)) {
      this.pools[name] = new ObjectPool(() => this._create(name, type), 12);
    }

    this.reset();
  }

  _create(name, type) {
    const mesh = new THREE.Mesh(type.geometry, type.material);
    mesh.frustumCulled = false; // la curvatura en GPU desplaza el objeto respecto a su bounding sphere
    mesh.visible = false;
    if (type.edges) mesh.add(new THREE.LineSegments(type.edges, type.edgeMaterial));
    this.scene.add(mesh);
    return {
      name,
      type,
      mesh,
      box: new THREE.Box3(),
      sphere: new THREE.Sphere(new THREE.Vector3(), type.radius || 1),
      phase: 0,
    };
  }

  reset() {
    for (const o of this.active) this._release(o);
    this.active.length = 0;
    this.distanceSinceRow = 0;
    this.nextGap = 60;
    this.freeLane = 2;
  }

  _spawn(name, x, z) {
    const o = this.pools[name].acquire();
    o.mesh.position.set(x, o.type.y, z);
    o.mesh.rotation.set(0, 0, 0);
    o.mesh.visible = true;
    o.phase = Math.random() * Math.PI * 2;
    this.active.push(o);
  }

  _release(o) {
    o.mesh.visible = false;
    this.pools[o.name].release(o);
  }

  /**
   * Fila procedural garantizando SIEMPRE un carril libre alcanzable
   * (a máximo 2 carriles del carril libre anterior).
   */
  _spawnRow(difficulty, z) {
    const shift = Math.floor(Math.random() * 5) - 2;
    this.freeLane = THREE.MathUtils.clamp(this.freeLane + shift, 0, LANES.length - 1);

    const maxBlocked = Math.min(4, 1 + Math.round(difficulty * 3));
    const count = 1 + Math.floor(Math.random() * maxBlocked);

    const candidates = [0, 1, 2, 3, 4].filter((l) => l !== this.freeLane);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const blocked = candidates.slice(0, count).sort((a, b) => a - b);

    for (let i = 0; i < blocked.length; i++) {
      const lane = blocked[i];
      const jitter = (Math.random() - 0.5) * 4;
      // Dos carriles contiguos bloqueados → a veces un muro ancho
      if (i + 1 < blocked.length && blocked[i + 1] === lane + 1 && Math.random() < 0.4) {
        this._spawn('wall', (LANES[lane] + LANES[lane + 1]) / 2, z + jitter);
        i++;
        continue;
      }
      const mineChance = 0.2 + difficulty * 0.2;
      this._spawn(Math.random() < mineChance ? 'mine' : 'pillar', LANES[lane], z + jitter);
    }
  }

  /**
   * @param spawn  false en menú / tras el choque (solo mueve lo existente)
   */
  update(dt, speed, difficulty, time, spawn = true) {
    const move = speed * dt;

    if (spawn) {
      this.distanceSinceRow += move;
      if (this.distanceSinceRow >= this.nextGap) {
        this.distanceSinceRow -= this.nextGap;
        this._spawnRow(difficulty, SPAWN_Z + this.distanceSinceRow);
        // Separación medida en TIEMPO para que la dificultad escale de forma justa
        const timeGap = THREE.MathUtils.lerp(1.0, 0.48, difficulty);
        this.nextGap = Math.max(14, speed * timeGap);
      }
    }

    for (let i = this.active.length - 1; i >= 0; i--) {
      const o = this.active[i];
      const m = o.mesh;
      m.position.z += move;

      if (o.type.collider === 'sphere') {
        m.rotation.y += dt * 2.2;
        m.rotation.x += dt * 1.3;
        m.position.y = o.type.y + Math.sin(time * 3 + o.phase) * 0.35;
        o.sphere.center.copy(m.position);
      } else {
        // AABB exacto (sin rotación) + barrido en Z del movimiento de este frame
        o.box.copy(o.type.geometry.boundingBox).translate(m.position);
        o.box.min.z -= move;
      }

      if (m.position.z > DESPAWN_Z) {
        this._release(o);
        this.active[i] = this.active[this.active.length - 1];
        this.active.pop();
      }
    }

    for (const type of Object.values(this.types)) type.material.uniforms.uTime.value = time;
  }

  /** Retira un obstáculo concreto (p.ej. el que fue destruido en el choque). */
  remove(o) {
    const i = this.active.indexOf(o);
    if (i === -1) return;
    this._release(o);
    this.active[i] = this.active[this.active.length - 1];
    this.active.pop();
  }

  /** Devuelve el obstáculo que colisiona con la hitbox del jugador, o null. */
  checkCollision(playerBox) {
    for (const o of this.active) {
      const hit = o.type.collider === 'sphere' ? playerBox.intersectsSphere(o.sphere) : playerBox.intersectsBox(o.box);
      if (hit) return o;
    }
    return null;
  }
}
