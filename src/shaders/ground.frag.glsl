// =====================================================================
//  GROUND - Fragment Shader
//  Cuadrícula de neón procedural:
//   - líneas anti-aliased con fwidth() (derivadas de pantalla)
//   - halo exponencial alrededor de cada línea (alimenta el bloom)
//   - pulso de energía que recorre la pista
//   - desvanecimiento hacia el horizonte + niebla FogExp2 de Three
// =====================================================================
#include <common>
#include <fog_pars_fragment>

uniform float uTime;
uniform float uGridOffset;      // offset del scroll envuelto (mod cellSize)
uniform float uCellSize;
uniform float uTrackHalf;
uniform vec3 uColorTrack;       // cyan
uniform vec3 uColorOuter;       // magenta
uniform vec3 uBaseColor;

varying vec3 vWorldPos;
varying float vHeight;
varying float vViewDist;

// Devuelve 1.0 sobre la línea y 0.0 fuera, con grosor constante en píxeles
float gridLine(vec2 coord, float widthPx) {
  vec2 fw = fwidth(coord);
  vec2 g = abs(fract(coord - 0.5) - 0.5) / (fw * widthPx);
  float line = 1.0 - min(min(g.x, g.y), 1.0);
  // Cuando una celda ocupa menos de ~1 píxel se produce moiré: lo atenuamos
  float aliasFade = 1.0 - smoothstep(0.25, 0.9, max(fw.x, fw.y));
  return line * aliasFade;
}

void main() {
  vec2 coord = vec2(vWorldPos.x, vWorldPos.z - uGridOffset) / uCellSize;

  float line = gridLine(coord, 1.4);

  // Halo suave alrededor de las líneas
  vec2 f = abs(fract(coord - 0.5) - 0.5);
  float halo = exp(-min(f.x, f.y) * 22.0) * 0.12 * (1.0 - smoothstep(0.1, 0.6, max(fwidth(coord).x, fwidth(coord).y)));

  // Pulso que viaja hacia la cámara
  float pulse = 0.75 + 0.25 * sin(uTime * 3.0 + (vWorldPos.z - uGridOffset) * 0.08);

  // Fade hacia el horizonte
  float distFade = 1.0 - smoothstep(30.0, 230.0, vViewDist);

  // Color: cyan sobre la pista, magenta en las montañas
  float side = smoothstep(uTrackHalf, uTrackHalf + 6.0, abs(vWorldPos.x));
  vec3 lineColor = mix(uColorTrack, uColorOuter, side);

  // Sombreado facetado del terreno a partir de derivadas de la posición
  vec3 n = normalize(cross(dFdx(vWorldPos), dFdy(vWorldPos)));
  float facet = clamp(abs(n.y), 0.0, 1.0);
  vec3 base = uBaseColor * (0.6 + 0.4 * facet) + uColorOuter * 0.0015 * vHeight;

  vec3 color = base + lineColor * (line * 1.8 + halo) * pulse * distFade;

  // Rieles luminosos en los bordes de la pista
  float rail = exp(-abs(abs(vWorldPos.x) - uTrackHalf) * 5.0);
  color += uColorOuter * rail * 1.6 * distFade;

  gl_FragColor = vec4(color, 1.0);
  #include <fog_fragment>
}
