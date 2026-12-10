import * as THREE from 'three';
import { applyCurvature } from '../shaders/curvature.js';

const X_LIMIT = 8;
const HOVER_Y = 1.0;
const MAX_ROLL = 0.65;

/**
 * Nave geométrica low-poly con aristas de neón.
 * Jerarquía:  group (posición / yaw)  →  ship (roll / pitch)  →  piezas
 */
export class Player {
  constructor(scene) {
    this.group = new THREE.Group();
    this.ship = new THREE.Group();
    this.group.add(this.ship);
    scene.add(this.group);

    this._build();

    this.velocityX = 0;
    this.roll = 0;
    this.hitbox = new THREE.Box3();
    this.hitboxSize = new THREE.Vector3(2.5, 0.9, 2.4);
    // Toberas en coordenadas locales de la nave (para la estela de partículas)
    this.engineOffsets = [new THREE.Vector3(-0.42, 0.05, 1.35), new THREE.Vector3(0.42, 0.05, 1.35)];
    this._tmp = new THREE.Vector3();

    this.reset();
  }

  _build() {
    const bodyMat = applyCurvature(
      new THREE.MeshStandardMaterial({ color: 0x14102a, metalness: 0.85, roughness: 0.3, flatShading: true })
    );
    const edgeCyan = applyCurvature(new THREE.LineBasicMaterial({ color: new THREE.Color(0.2, 2.6, 3.0) }));
    const edgeMagenta = applyCurvature(new THREE.LineBasicMaterial({ color: new THREE.Color(3.0, 0.3, 2.4) }));

    const addPart = (geometry, material, edgeMaterial, position, rotation) => {
      const mesh = new THREE.Mesh(geometry, material);
      if (position) mesh.position.copy(position);
      if (rotation) mesh.rotation.copy(rotation);
      if (edgeMaterial) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 15), edgeMaterial));
      this.ship.add(mesh);
      return mesh;
    };

    // Fuselaje: pirámide alargada apuntando hacia -Z
    const fuselage = new THREE.ConeGeometry(0.55, 3.2, 4);
    fuselage.rotateX(-Math.PI / 2);
    fuselage.rotateZ(Math.PI / 4);
    fuselage.scale(1, 0.55, 1);
    addPart(fuselage, bodyMat, edgeCyan);

    // Alas en delta (extrusión de una forma 2D)
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.9);
    shape.lineTo(2.3, -1.2);
    shape.lineTo(1.9, -1.45);
    shape.lineTo(0.5, -1.0);
    shape.lineTo(-0.5, -1.0);
    shape.lineTo(-1.9, -1.45);
    shape.lineTo(-2.3, -1.2);
    shape.closePath();
    const wings = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
    wings.rotateX(-Math.PI / 2);
    wings.translate(0, -0.1, 0.35);
    addPart(wings, bodyMat, edgeMagenta);

    // Cabina
    const cockpit = new THREE.OctahedronGeometry(0.32, 0);
    cockpit.scale(0.9, 0.6, 2.0);
    addPart(cockpit, applyCurvature(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 2.2, 3.0) })), null,
      new THREE.Vector3(0, 0.28, -0.25));

    // Aletas traseras
    const fin = new THREE.BoxGeometry(0.06, 0.6, 0.8);
    addPart(fin, bodyMat, edgeCyan, new THREE.Vector3(-0.55, 0.3, 1.0), new THREE.Euler(0, 0, 0.35));
    addPart(fin, bodyMat, edgeCyan, new THREE.Vector3(0.55, 0.3, 1.0), new THREE.Euler(0, 0, -0.35));

    // Toberas brillantes (valores HDR > 1 → bloom)
    const engineMat = applyCurvature(new THREE.MeshBasicMaterial({ color: new THREE.Color(4.0, 0.6, 3.2) }));
    const nozzle = new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8);
    nozzle.rotateX(Math.PI / 2);
    addPart(nozzle, engineMat, null, new THREE.Vector3(-0.42, 0.05, 1.2));
    addPart(nozzle, engineMat, null, new THREE.Vector3(0.42, 0.05, 1.2));

    this.ship.scale.setScalar(0.85);

    // Luz cyan que viaja con la nave e ilumina los obstáculos cercanos
    this.light = new THREE.PointLight(0x00e5ff, 6, 14, 1.6);
    this.light.position.set(0, 1.2, 0);
    this.group.add(this.light);
  }

  reset() {
    this.group.position.set(0, HOVER_Y, 0);
    this.group.rotation.set(0, 0, 0);
    this.ship.rotation.set(0, 0, 0);
    this.velocityX = 0;
    this.roll = 0;
    this.setVisible(true);
  }

  setVisible(visible) {
    this.group.visible = visible;
  }

  get visible() {
    return this.group.visible;
  }

  /**
   * @param axis       -1..1 entrada lateral
   * @param gameSpeed  velocidad de avance (la maniobrabilidad escala con ella)
   */
  update(dt, axis, time, gameSpeed) {
    const maxLateral = 15 + gameSpeed * 0.14;

    // Aceleración lateral suavizada (inercia)
    this.velocityX = THREE.MathUtils.damp(this.velocityX, axis * maxLateral, axis !== 0 ? 9 : 6, dt);
    const pos = this.group.position;
    pos.x += this.velocityX * dt;
    if (Math.abs(pos.x) > X_LIMIT) {
      pos.x = Math.sign(pos.x) * X_LIMIT;
      this.velocityX = 0;
    }

    // Roll proporcional a la velocidad lateral, yaw leve, flotación
    const n = this.velocityX / maxLateral;
    this.roll = THREE.MathUtils.damp(this.roll, -n * MAX_ROLL, 8, dt);
    this.ship.rotation.z = this.roll;
    this.ship.rotation.x = Math.sin(time * 2.1) * 0.03;
    this.group.rotation.y = THREE.MathUtils.damp(this.group.rotation.y, -n * 0.18, 6, dt);
    pos.y = HOVER_Y + Math.sin(time * 3.0) * 0.08;

    this.hitbox.setFromCenterAndSize(pos, this.hitboxSize);
  }

  /** Posiciones de mundo de las toberas. */
  getEngineWorldPositions(out) {
    this.ship.updateWorldMatrix(true, false);
    for (let i = 0; i < this.engineOffsets.length; i++) {
      out[i] = (out[i] || new THREE.Vector3()).copy(this.engineOffsets[i]).applyMatrix4(this.ship.matrixWorld);
    }
    return out;
  }
}
