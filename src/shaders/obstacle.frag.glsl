// =====================================================================
//  OBSTACLE - Fragment Shader
//  Holograma de neón: bordes de caja calculados analíticamente,
//  rim light (fresnel) y una línea de escaneo animada.
// =====================================================================
#include <common>
#include <fog_pars_fragment>

uniform vec3 uColor;
uniform vec3 uHalfSize;     // media extensión de la geometría (caja)
uniform float uEdgeAmount;  // 0 = sin bordes analíticos (geometrías no-caja)
uniform float uTime;

varying vec3 vLocal;
varying vec3 vNormalV;
varying vec3 vViewDir;

void main() {
  // Distancia a cada par de caras. Sobre una cara una componente ≈ 0;
  // en una ARISTA, dos componentes ≈ 0 → usamos la componente intermedia.
  vec3 d = uHalfSize - abs(vLocal);
  float mn = min(min(d.x, d.y), d.z);
  float mx = max(max(d.x, d.y), d.z);
  float mid = d.x + d.y + d.z - mn - mx;

  float edge = (1.0 - smoothstep(0.03, 0.12, mid)) * uEdgeAmount;
  float edgeGlow = exp(-mid * 5.0) * 0.6 * uEdgeAmount;

  float fresnel = pow(1.0 - clamp(dot(normalize(vNormalV), normalize(vViewDir)), 0.0, 1.0), 2.5);

  float scan = smoothstep(0.93, 1.0, sin(vLocal.y * 5.0 - uTime * 6.0) * 0.5 + 0.5);

  vec3 color = uColor * 0.05
             + uColor * fresnel * 1.3
             + uColor * (edge * 3.2 + edgeGlow)
             + uColor * scan * 0.7;

  gl_FragColor = vec4(color, 1.0);
  #include <fog_fragment>
}
