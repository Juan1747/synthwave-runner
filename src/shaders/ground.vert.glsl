// =====================================================================
//  GROUND - Vertex Shader
//  - Desplaza los vértices fuera de la pista para formar montañas
//    procedurales (fBm de value noise) que se desplazan con el avance.
//  - Aplica curvatura de horizonte en espacio de vista.
// =====================================================================
#include <common>
#include <fog_pars_vertex>
#include <curvature_pars_vertex>

uniform float uOffset;          // distancia recorrida (scroll del mundo)
uniform float uTrackHalf;       // media anchura de la pista plana
uniform float uMountainHeight;

varying vec3 vWorldPos;
varying float vHeight;
varying float vViewDist;

// Hash sin funciones trigonométricas (estable con coordenadas grandes)
float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);   // interpolación suave (Hermite)
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    v += amp * valueNoise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return v;
}

float terrainHeight(vec2 xz) {
  float ax = abs(xz.x);
  // 0 sobre la pista, 1 lejos de ella
  float side = smoothstep(uTrackHalf + 4.0, uTrackHalf + 34.0, ax);
  float n = fbm(vec2(xz.x * 0.035, (xz.y - uOffset) * 0.035));
  return side * n * n * uMountainHeight * (0.5 + ax * 0.012);
}

void main() {
  vec4 worldPos = modelMatrix * vec4(position, 1.0);
  float h = terrainHeight(worldPos.xz);
  worldPos.y += h;

  vWorldPos = worldPos.xyz;
  vHeight = h;

  vec4 mvPosition = viewMatrix * worldPos;
  #include <curvature_vertex>

  vViewDist = -mvPosition.z;
  #include <fog_vertex>

  gl_Position = projectionMatrix * mvPosition;
}
