import * as THREE from 'three';
import { SceneManager } from './core/SceneManager.js';
import { InputHandler } from './core/InputHandler.js';
import { GameLoop } from './core/GameLoop.js';
import { Environment } from './entities/Environment.js';
import { Player } from './entities/Player.js';
import { ObstacleManager } from './entities/ObstacleManager.js';
import { ParticleSystem } from './effects/ParticleSystem.js';
import { EngineTrail } from './effects/EngineTrail.js';
import { Explosion } from './effects/Explosion.js';
import { HUD } from './ui/HUD.js';

const MENU_SPEED = 22;
const BASE_SPEED = 30;
const MAX_SPEED = 95;
const ACCELERATION = 0.9; // unidades/s²
const CRASH_DELAY = 1.4;  // segundos entre el choque y el overlay
const BEST_KEY = 'synthwave-runner-best';

const State = { MENU: 'menu', PLAYING: 'playing', CRASHING: 'crashing', GAME_OVER: 'gameover' };

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    /* almacenamiento no disponible */
  }
}

export class Game {
  constructor(container) {
    this.sceneManager = new SceneManager(container);
    const scene = this.sceneManager.scene;

    this.input = new InputHandler(window);
    this.hud = new HUD();

    this.environment = new Environment(scene);
    this.player = new Player(scene);
    this.obstacles = new ObstacleManager(scene);

    this.particles = new ParticleSystem(4000);
    scene.add(this.particles.points);
    this.trail = new EngineTrail(this.particles);
    this.explosion = new Explosion(this.particles, scene);

    this.sceneManager.onResize((sm) => {
      this.particles.setViewport(window.innerHeight, sm.baseFov, sm.renderer.getPixelRatio());
    });

    this.state = State.MENU;
    this.speed = MENU_SPEED;
    this.distance = 0;
    this.score = 0;
    this.best = loadBest();
    this.crashTimer = 0;

    this.input.onAction(() => {
      if (this.state === State.MENU || this.state === State.GAME_OVER) this.startRun();
    });

    this.loop = new GameLoop((dt, t) => this.update(dt, t));
  }

  start() {
    this.hud.setBest(this.best);
    this.hud.showMenu();
    this.hud.showHUD(false);
    this.loop.start();
  }

  startRun() {
    this.obstacles.reset();
    this.particles.clear();
    this.player.reset();
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.score = 0;
    this.state = State.PLAYING;
    this.hud.hideOverlay();
    this.hud.showHUD(true);
  }

  crash(obstacle) {
    this.state = State.CRASHING;
    this.obstacles.remove(obstacle);
    this.crashTimer = 0;
    this.player.setVisible(false);
    this.explosion.trigger(this.player.group.position);
    this.sceneManager.addShake(1.6);
  }

  gameOver() {
    this.state = State.GAME_OVER;
    const newRecord = this.score > this.best;
    if (newRecord) {
      this.best = this.score;
      saveBest(this.best);
      this.hud.setBest(this.best);
    }
    this.hud.showGameOver(this.score, this.best, newRecord);
  }

  /** 0 al inicio de la partida → 1 a velocidad máxima */
  get difficulty() {
    return THREE.MathUtils.clamp((this.speed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED), 0, 1);
  }

  update(dt, time) {
    let axis = 0;

    switch (this.state) {
      case State.PLAYING:
        axis = this.input.axis;
        this.speed = Math.min(MAX_SPEED, this.speed + ACCELERATION * dt);
        this.distance += this.speed * dt;
        this.score = Math.floor(this.distance * 0.5);
        break;

      case State.CRASHING:
        this.speed = THREE.MathUtils.damp(this.speed, 0, 7, dt);
        this.crashTimer += dt;
        if (this.crashTimer >= CRASH_DELAY) this.gameOver();
        break;

      case State.GAME_OVER:
        this.speed = THREE.MathUtils.damp(this.speed, MENU_SPEED * 0.4, 1, dt);
        break;

      case State.MENU:
        // Modo "attract": la nave serpentea sola
        axis = Math.sin(time * 0.8) * 0.5;
        this.speed = MENU_SPEED;
        break;
    }

    this.player.update(dt, axis, time, this.speed);
    this.obstacles.update(dt, this.speed, this.difficulty, time, this.state === State.PLAYING);

    if (this.state === State.PLAYING) {
      const hit = this.obstacles.checkCollision(this.player.hitbox);
      if (hit) this.crash(hit);
    }

    this.environment.update(dt, this.speed, time);
    this.trail.update(dt, this.player, this.speed, this.player.visible);
    this.particles.update(dt);
    this.explosion.update(dt);

    const speedFactor = this.state === State.PLAYING ? this.difficulty : 0;
    this.sceneManager.updateCamera(dt, this.player, speedFactor);

    this.hud.update(this.score, this.speed);
    this.sceneManager.render();
  }
}
