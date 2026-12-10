// Satin: black cloth in long flowing folds, lit by silver specular sweeps.
export default {
  id: "satin",
  name: "Satin",
  stillTime: 8,
  source: `
// Cloth height: long folds that bend into a slow swirl right of centre.
// The swirl is a smooth rotation field, so there is no pinch point.
float cloth(vec2 p, float t) {
  vec2 c = vec2(0.30, 0.05);
  vec2 d = p - c;
  float twist = 1.35 * exp(-dot(d, d) / 0.22) + 0.06 * sin(t * 0.05);
  vec2 q = c + rot(twist) * d;
  q += 0.05 * vec2(sin(q.y * 2.6 + t * 0.06), sin(q.x * 1.9 - t * 0.05 + 1.1));
  float bend = 0.55 * sin(q.x * 1.6 + 0.4) + 0.25 * sin(q.x * 3.1 - t * 0.04);
  float ph = (q.y + bend * 0.35) * 14.0 + t * 0.06;
  // Folds have broad rounded crests and tighter valleys.
  float f1 = 1.0 - pow(abs(cos(ph * 0.5)), 1.6);
  float amp = 0.020 + 0.018 * sin(q.x * 2.2 - q.y * 1.3 + t * 0.03);
  float h = f1 * amp;
  h += 0.012 * sin(q.x * 6.0 + q.y * 9.0 + t * 0.07);
  h += 0.08 * exp(-dot(d, d) / 0.12);
  return h;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float e = 1.0 / uRes.y;
  float h = cloth(p, t);
  vec2 g = vec2(
    cloth(p + vec2(e, 0.0), t) - h,
    cloth(p + vec2(0.0, e), t) - h
  ) / e;
  vec3 n = normalize(vec3(-g * 2.2, 1.0));
  vec3 view = vec3(0.0, 0.0, 1.0);

  vec3 key = normalize(vec3(0.30 + 0.15 * sin(t * 0.04), 0.80, 0.45));
  vec3 back = normalize(vec3(-0.75, -0.35, 0.40));

  vec3 hv = normalize(key + view);
  float ndh = max(dot(n, hv), 0.0);
  float tight = pow(ndh, 90.0);
  float broad = pow(ndh, 12.0);
  float rim = pow(max(dot(n, normalize(back + view)), 0.0), 40.0);
  float diff = max(dot(n, key), 0.0);

  vec3 silver = vec3(0.50, 0.53, 0.60);
  vec3 col = vec3(0.0003, 0.0003, 0.0004) + vec3(0.004, 0.004, 0.005) * diff * diff;
  col += silver * (tight * 1.5 + broad * 0.08);
  col += vec3(0.18, 0.20, 0.25) * rim * 0.4;

  float vig = smoothstep(1.0, 0.2, length((uv - vec2(0.58, 0.5)) * vec2(0.8, 1.3)));
  col *= vig * vig;
  return col;
}
`,
};
