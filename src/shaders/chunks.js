import { ShaderChunk } from 'three';

/**
 * Chunks GLSL reutilizables registrados en ShaderChunk de Three.js.
 * Cualquier shader (propio o de Three) puede usarlos con `#include <nombre>`.
 *
 * Curvatura de horizonte: en espacio de vista (cámara), cada vértice se hunde
 * en Y proporcionalmente al cuadrado de su distancia en Z:
 *     y' = y - k * z²
 * Esto simula un "planeta" curvo: lo cercano casi no cambia y lo lejano
 * cae por debajo del horizonte (los obstáculos "emergen" desde él).
 */
ShaderChunk.curvature_pars_vertex = /* glsl */ `
uniform float uCurvature;
`;

// Requiere que exista `vec4 mvPosition` (posición en espacio de vista).
ShaderChunk.curvature_vertex = /* glsl */ `
mvPosition.y -= uCurvature * mvPosition.z * mvPosition.z;
`;
