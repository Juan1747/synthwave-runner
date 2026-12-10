import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const FOG_COLOR = 0x1a0530;

const CAMERA_OFFSET = new THREE.Vector3(0, 4.2, 9);
const LOOK_OFFSET = new THREE.Vector3(0, 1.4, -12);

/**
 * Renderer, escena, cámara, luces y cadena de post-procesado
 * (RenderPass → UnrealBloomPass → OutputPass).
 */
export class SceneManager {
  constructor(container) {
    this.container = container;
    this._resizeListeners = [];

    // ---------- Renderer ----------
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    // ---------- Escena + niebla ----------
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(FOG_COLOR);
    this.scene.fog = new THREE.FogExp2(FOG_COLOR, 0.0095);

    // ---------- Cámara ----------
    this.baseFov = 68;
    this.camera = new THREE.PerspectiveCamera(this.baseFov, window.innerWidth / window.innerHeight, 0.1, 1200);
    this.camera.position.copy(CAMERA_OFFSET);
    this.lookTarget = LOOK_OFFSET.clone();
    this.camera.lookAt(this.lookTarget);
    this.shake = 0;

    // ---------- Luces ----------
    this.scene.add(new THREE.HemisphereLight(0x9a5cff, 0x12001f, 0.9));
    const key = new THREE.DirectionalLight(0xff4fd8, 1.6);
    key.position.set(-6, 10, -8);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x00e5ff, 1.4);
    rim.position.set(6, 4, 10);
    this.scene.add(rim);

    // ---------- Post-procesado ----------
    const size = this._drawingSize();
    // Render target con MSAA (el antialias del canvas no aplica al composer)
    const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, target);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.85, 0.45, 0.6);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    window.addEventListener('resize', () => this._onResize());
  }

  onResize(callback) {
    this._resizeListeners.push(callback);
    callback(this);
  }

  addShake(amount) {
    this.shake = Math.max(this.shake, amount);
  }

  /**
   * Cámara de seguimiento: se desplaza lateralmente con la nave, se inclina
   * con el roll y amplía el FOV con la velocidad para reforzar la sensación.
   */
  updateCamera(dt, player, speedFactor) {
    const cam = this.camera;
    const px = player.group.position.x;

    cam.position.x = THREE.MathUtils.damp(cam.position.x, px * 0.7, 5, dt);
    cam.position.y = THREE.MathUtils.damp(cam.position.y, CAMERA_OFFSET.y + speedFactor * 0.4, 3, dt);
    cam.position.z = CAMERA_OFFSET.z;

    this.lookTarget.x = THREE.MathUtils.damp(this.lookTarget.x, px * 0.85, 7, dt);
    this.lookTarget.y = LOOK_OFFSET.y;
    this.lookTarget.z = LOOK_OFFSET.z;
    cam.lookAt(this.lookTarget);
    cam.rotateZ(player.roll * 0.3);

    if (this.shake > 0.001) {
      const s = this.shake;
      cam.position.x += (Math.random() - 0.5) * s;
      cam.position.y += (Math.random() - 0.5) * s;
      cam.rotateZ((Math.random() - 0.5) * s * 0.05);
      this.shake = THREE.MathUtils.damp(this.shake, 0, 4, dt);
    }

    const targetFov = this.baseFov + speedFactor * 16;
    if (Math.abs(cam.fov - targetFov) > 0.01) {
      cam.fov = THREE.MathUtils.damp(cam.fov, targetFov, 2, dt);
      cam.updateProjectionMatrix();
    }
  }

  render() {
    this.composer.render();
  }

  _drawingSize() {
    const pr = this.renderer.getPixelRatio();
    return new THREE.Vector2(Math.floor(window.innerWidth * pr), Math.floor(window.innerHeight * pr));
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    for (const cb of this._resizeListeners) cb(this);
  }
}
