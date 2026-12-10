// =====================================================================
//  SUN - Fragment Shader
//  Sol retro con degradado vertical, franjas horizontales animadas
//  en la mitad inferior y halo exterior.
// =====================================================================
uniform float uTime;
uniform vec3 uTopColor;
uniform vec3 uBottomColor;

varying vec2 vUv;

void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p);

  float aa = fwidth(r) * 1.5;
  float disc = 1.0 - smoothstep(0.62 - aa, 0.62, r);

  // Coordenada vertical dentro del disco (0 abajo, 1 arriba)
  float y = clamp((p.y / 0.62) * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.0, 1.0, y));

  // Franjas: más gruesas cuanto más abajo, desplazándose hacia abajo
  float zone = 1.0 - smoothstep(0.0, 0.55, y);
  float s = fract(y * 12.0 + uTime * 0.35);
  float stripe = step(zone * 0.75, s);

  // Halo exterior
  float glow = exp(-max(r - 0.62, 0.0) * 9.0) * (1.0 - disc) * 0.3;

  vec3 color = col * 0.95 * disc * stripe + uBottomColor * glow;
  float alpha = disc * stripe + glow;

  gl_FragColor = vec4(color, alpha);
}
