// =====================================================================
//  OBSTACLE - Vertex Shader
//  Curvatura de horizonte en eje Z + datos para fresnel y bordes.
// =====================================================================
#include <common>
#include <fog_pars_vertex>
#include <curvature_pars_vertex>

varying vec3 vLocal;
varying vec3 vNormalV;
varying vec3 vViewDir;

void main() {
  vLocal = position;

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  #include <curvature_vertex>

  vNormalV = normalize(normalMatrix * normal);
  vViewDir = normalize(-mvPosition.xyz);

  #include <fog_vertex>
  gl_Position = projectionMatrix * mvPosition;
}
