// =====================================================================
//  PARTICLES - Vertex Shader
//  Tamaño en unidades de mundo con atenuación por perspectiva.
// =====================================================================
#include <curvature_pars_vertex>

attribute vec3 aColor;
attribute float aSize;
attribute float aAlpha;

uniform float uPixelRatio;
uniform float uScale;       // (alto del viewport / 2) / tan(fov / 2)

varying vec3 vColor;
varying float vAlpha;

void main() {
  vColor = aColor;
  vAlpha = aAlpha;

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  #include <curvature_vertex>

  gl_PointSize = aSize * uPixelRatio * uScale / max(-mvPosition.z, 0.1);
  gl_Position = projectionMatrix * mvPosition;
}
