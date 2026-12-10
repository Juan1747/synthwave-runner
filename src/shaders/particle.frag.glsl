// =====================================================================
//  PARTICLES - Fragment Shader
//  Punto circular suave con núcleo brillante (blending aditivo).
// =====================================================================
varying vec3 vColor;
varying float vAlpha;

void main() {
  if (vAlpha <= 0.001) discard;

  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;

  float core = smoothstep(0.5, 0.0, d);
  float alpha = core * core * vAlpha;

  gl_FragColor = vec4(vColor * (0.6 + core * 0.8), alpha);
}
