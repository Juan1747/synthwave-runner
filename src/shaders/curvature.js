import './chunks.js';

/** Uniform compartido: todos los materiales curvos referencian el MISMO objeto. */
export const curvatureUniform = { value: 0.0007 };

/**
 * Inyecta la curvatura de horizonte en un material estándar de Three.js
 * (MeshStandardMaterial, MeshBasicMaterial, LineBasicMaterial...) usando
 * onBeforeCompile para modificar su vertex shader.
 */
export function applyCurvature(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCurvature = curvatureUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n#include <curvature_pars_vertex>')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\n#include <curvature_vertex>\ngl_Position = projectionMatrix * mvPosition;'
      );
  };
  material.customProgramCacheKey = () => 'curved';
  return material;
}
