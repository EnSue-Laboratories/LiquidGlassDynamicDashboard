// Redline: glossy black concentric bands separated by thin neon-red rim
// lines, with a cool blue softbox sheen sliding across their curvature.
export default {
  id: "redline",
  name: "Redline",
  stillTime: 5,
  source: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  vec2 c = vec2(aspect * 0.5 + 0.9, -1.35);
  vec2 d = p - c;
  float a = atan(d.y, d.x);
  // Slow breathing ripple so the bands are not perfect circles.
  float r = length(d) + 0.015 * sin(a * 3.0 + t * 0.07) + 0.01 * sin(a * 5.0 - t * 0.05);
  float r0 = r - t * 0.004;

  float width = 0.50;
  float f = r0 / width;
  float idx = floor(f);
  float x = fract(f);
  float w = 1.0 + 0.25 * (hash12(vec2(idx, 3.0)) - 0.5);

  // Each band is a rounded glossy ridge; its cross-section tilts the normal
  // outward on the outer half and inward on the inner half.
  float profile = x * 2.0 - 1.0;
  float bulge = sqrt(max(1.0 - pow(abs(profile), 3.0), 0.0));
  vec2 radial = d / max(length(d), 1e-4);
  vec3 n = normalize(vec3(radial * profile * 0.9 * w, bulge + 0.25));
  vec3 view = vec3(0.0, 0.0, 1.0);

  // Large cool softbox up and to the left; it slides as the light orbits.
  vec3 refl = reflect(-view, n);
  vec2 box = normalize(vec2(-0.75 + 0.2 * sin(t * 0.05), 0.65));
  float sheen = pow(smoothstep(0.45, 0.98, dot(refl.xy, box)), 2.0) * smoothstep(-0.2, 0.6, refl.z);
  float tight = pow(max(dot(refl, normalize(vec3(box, 0.55))), 0.0), 70.0);

  // The softbox only reaches the upper-left part of the scene.
  float reach = smoothstep(1.1, 0.1, length((uv - vec2(0.2, 0.75)) * vec2(0.8, 1.0)));
  vec3 col = vec3(0.0004, 0.0005, 0.0008);
  col += vec3(0.035, 0.07, 0.13) * sheen * reach;
  col += vec3(0.20, 0.32, 0.48) * tight * reach * 0.5;
  col += vec3(0.004, 0.008, 0.014) * sheen;

  // Crevice between bands: dark gap with a neon rim on the outer lip.
  float gapDist = min(x, 1.0 - x) * width;
  float crevice = smoothstep(0.0, 0.035, gapDist);
  col *= 0.25 + 0.75 * crevice;
  float lipDist = abs(r0 - (idx + 1.0) * width + 0.006);
  float lw = 1.3 * px + 0.9 * uPx;
  float neonPulse = 0.85 + 0.15 * sin(a * 6.0 - t * 0.12 + idx);
  vec3 red = vec3(1.0, 0.03, 0.05);
  col += red * exp(-lipDist / lw) * 1.8 * neonPulse;
  col += red * exp(-lipDist / 0.025) * 0.07 * neonPulse;
  // A dimmer reflection of the neon on the next band's inner lip.
  float innerLip = abs(r0 - idx * width - 0.012);
  col += vec3(0.6, 0.02, 0.03) * exp(-innerLip / 0.015) * 0.06;

  float vig = smoothstep(1.4, 0.2, length((uv - vec2(0.45, 0.6)) * vec2(1.0, 0.9)));
  col *= 0.35 + 0.65 * vig;
  return col;
}
`,
};
