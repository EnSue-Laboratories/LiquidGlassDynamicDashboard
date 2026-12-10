// Carbon: a blue-grey graphite sheet with fine diagonal ribbing, folded
// into one broad wave with a deep shadow tucked under the crest.
export default {
  id: "carbon",
  name: "Carbon",
  stillTime: 6,
  source: `
// Height of the folded sheet. The crest follows a long S-curve that sweeps
// from the upper left across the middle of the screen; a slow travelling
// swell runs along it so the fold visibly breathes.
float crestY(float x, float t) {
  float settle = (1.0 - uIntro) * 0.06;
  float drift = 0.03 * sin(t * 0.31) + 0.018 * sin(t * 0.19 + 1.3) + settle;
  return 0.06 + drift - 0.34 * tanh((x + 0.30) * 1.45) + 0.09 * x * x
    + 0.03 * sin(x * 2.2 - t * 0.55);
}

float sheet(vec2 p, float t) {
  float cy = crestY(p.x, t);
  float e = 0.002;
  float slope = (crestY(p.x + e, t) - crestY(p.x - e, t)) / (2.0 * e);
  float s = (cy - p.y) / sqrt(1.0 + slope * slope);
  float breathe = 1.0 + 0.1 * sin(t * 0.37);
  // Rolled crest: long rise from above, rounded top, steep drop below.
  float w = s < 0.0 ? 0.42 * breathe : 0.085;
  float crest = 0.22 * exp(-(s * s) / (w * w));
  float under = -0.07 * exp(-pow((s - 0.2) / 0.12, 2.0));
  float drape = 0.04 * sin(p.x * 1.3 - p.y * 0.9 + 0.4 + t * 0.21);
  return crest + under + drape + 0.06 * p.y;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float h = sheet(p, t);
  float e = 1.5 / uRes.y;
  vec2 grad = vec2(
    sheet(p + vec2(e, 0.0), t) - sheet(p - vec2(e, 0.0), t),
    sheet(p + vec2(0.0, e), t) - sheet(p - vec2(0.0, e), t)
  ) / (2.0 * e);
  vec3 n = normalize(vec3(-grad * 1.8, 1.0));

  // Fine weave: ribs run diagonally and bend with the surface. They are
  // band-limited (faded out as they approach the pixel grid) so the weave
  // never shimmers or moires.
  vec2 ribDir = normalize(vec2(0.86, 0.52));
  float period = 7.0 * uPx;
  float phase = (dot(p, ribDir) + h * 0.3) / period * TAU;
  float fw = fwidth(phase);
  float ribAA = 1.0 - smoothstep(0.7, 1.6, fw);
  float rib = sin(phase);
  vec3 tangent = normalize(vec3(ribDir, -dot(ribDir, grad)));
  vec3 nr = normalize(n + tangent * rib * 0.5 * ribAA);

  // Light sweeps on during the intro, then glides; the pointer leans it.
  float sweep = (1.0 - uIntro) * 0.7;
  vec3 light = normalize(vec3(
    -0.22 + 0.16 * sin(t * 0.23) - sweep + uPointer.x * 0.14,
    0.62 + uPointer.y * 0.10,
    0.72
  ));
  vec3 view = normalize(vec3(uPointer * 0.05, 1.0));
  vec3 hv = normalize(light + view);

  float ndl = dot(n, light);
  float diff = pow(max(ndl, 0.0), 2.2);
  float sheen = pow(max(dot(n, hv), 0.0), 60.0);
  float glint = pow(max(dot(nr, hv), 0.0), 18.0) * ribAA * ribAA;

  // Ambient occlusion pooled in the trough just below the crest.
  float s = crestY(p.x, t) - p.y;
  float ao = 1.0 - 0.88 * exp(-pow((s - 0.12) / 0.08, 2.0)) * smoothstep(0.0, 0.05, s);
  ao *= 1.0 - 0.6 * smoothstep(0.05, 0.6, -s);

  vec3 albedo = vec3(0.024, 0.031, 0.047);
  vec3 col = albedo * (0.16 + 1.5 * diff) * ao;
  col += vec3(0.22, 0.28, 0.38) * sheen * ao;
  col += vec3(0.05, 0.065, 0.09) * glint * ao;

  // Ribs read as alternating light and dark threads even in shadow.
  col *= 1.0 + 0.38 * rib * ribAA;

  // Lower right falls away from the light, like the sheet turning under.
  col *= 1.0 - 0.7 * smoothstep(0.05, 0.35, s) * smoothstep(0.45, 1.0, uv.x);
  float vig = smoothstep(1.25, 0.15, length((uv - vec2(0.32, 0.5)) * vec2(0.9, 1.3)));
  col *= (0.4 + 0.6 * vig) * (0.55 + 0.45 * uIntro);
  return col;
}
`,
};
