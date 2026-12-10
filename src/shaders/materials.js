import * as THREE from 'three';
import './chunks.js';
import { curvatureUniform } from './curvature.js';

import groundVert from './ground.vert.glsl?raw';
import groundFrag from './ground.frag.glsl?raw';
import obstacleVert from './obstacle.vert.glsl?raw';
import obstacleFrag from './obstacle.frag.glsl?raw';
import particleVert from './particle.vert.glsl?raw';
import particleFrag from './particle.frag.glsl?raw';
import sunVert from './sun.vert.glsl?raw';
import sunFrag from './sun.frag.glsl?raw';

/** Uniforms de niebla de Three (fogColor, fogDensity...) para ShaderMaterial con fog: true. */
const fogUniforms = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

export function createGroundMaterial({ trackHalf, cellSize }) {
  return new THREE.ShaderMaterial({
    vertexShader: groundVert,
    fragmentShader: groundFrag,
    fog: true,
    uniforms: {
      ...fogUniforms(),
      uCurvature: curvatureUniform,
      uTime: { value: 0 },
      uOffset: { value: 0 },
      uGridOffset: { value: 0 },
      uCellSize: { value: cellSize },
      uTrackHalf: { value: trackHalf },
      uMountainHeight: { value: 42 },
      uColorTrack: { value: new THREE.Color(0.0, 0.95, 1.0) },
      uColorOuter: { value: new THREE.Color(1.0, 0.1, 0.85) },
      uBaseColor: { value: new THREE.Color(0.018, 0.004, 0.035) },
    },
  });
}

/**
 * @param {THREE.Color} color   color de neón
 * @param {THREE.Vector3} halfSize media extensión de la caja (para bordes)
 * @param {number} edgeAmount  1 = dibujar aristas analíticas, 0 = solo fresnel
 */
export function createObstacleMaterial(color, halfSize, edgeAmount = 1) {
  return new THREE.ShaderMaterial({
    vertexShader: obstacleVert,
    fragmentShader: obstacleFrag,
    fog: true,
    uniforms: {
      ...fogUniforms(),
      uCurvature: curvatureUniform,
      uColor: { value: color },
      uHalfSize: { value: halfSize },
      uEdgeAmount: { value: edgeAmount },
      uTime: { value: 0 },
    },
  });
}

export function createParticleMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: particleVert,
    fragmentShader: particleFrag,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uCurvature: curvatureUniform,
      uPixelRatio: { value: 1 },
      uScale: { value: 500 },
    },
  });
}

export function createSunMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: sunVert,
    fragmentShader: sunFrag,
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uTopColor: { value: new THREE.Color(1.0, 0.85, 0.2) },
      uBottomColor: { value: new THREE.Color(1.0, 0.05, 0.6) },
    },
  });
}
