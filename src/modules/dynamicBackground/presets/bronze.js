// Bronze: a fan of dark rounded blades on black, each edged by a fine
// bronze rim light that slides as the fan slowly breathes open and shut.
export default {
  id: "bronze",
  name: "Bronze",
  stillTime: 2,
  source: `
// Blade: a paddle that widens from the pivot to a rounded tip.
float blade(vec2 p, float len, float r0, float r1) {
  // Uneven capsule along +y (iq's formulation).
  p.x = abs(p.x);
  float b = (r0 - r1) / len;
  float a = sqrt(1.0 - b * b);
  float k = dot(p, vec2(-b, a));
  if (k < 0.0) return length(p) - r0;
  if (k > a * len) return length(p - vec2(0.0, len)) - r1;
  return dot(p, vec2(a, b)) - r0;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  // Rooted below the open area beside the clock.
  vec2 pivot = vec2(uHero.x, -0.78);
  vec3 col = vec3(0.0);
  col += vec3(0.002, 0.0012, 0.0006) * smoothstep(1.0, 0.0, length(p - vec2(0.1, 0.0)));

  vec3 gold = vec3(1.0, 0.62, 0.30);
  vec2 lightDir = normalize(vec2(-0.15 + 0.4 * sin(t * 0.2) + uPointer.x * 0.35, 0.9 + uPointer.y * 0.2));
  float breathe = sin(t * 0.33) + (1.0 - uIntro) * 3.0;

  const int N = 7;
  // Back to front: the rightmost blade sits furthest back.
  for (int i = N - 1; i >= 0; i--) {
    float fi = float(i);
    float ang = 0.30 - fi * 0.205 - breathe * 0.02 * fi;
    vec2 q = rot(ang) * (p - pivot);
    float len = 1.08 - fi * 0.055;
    float d = blade(q, len, 0.015, 0.20 - fi * 0.006);
    float aa = max(fwidth(d), px);

    // Shadow from this blade onto those behind (and onto the ground).
    float sh = 1.0 - 0.75 * exp(-max(d, 0.0) / 0.04);
    col *= sh;
    gShade *= mix(1.0, sh, 0.5);

    vec2 g = vec2(dFdx(d), dFdy(d));
    vec2 nrm = g / max(length(g), 1e-5);
    float facing = max(dot(nrm, lightDir), 0.0);
    float cover = smoothstep(aa, -aa, d);
    float depth = max(-d, 0.0);
    vec3 body = vec3(0.0);
    body += gold * 0.035 * exp(-depth / 0.03) * facing * facing;
    body += gold * 0.0008 * smoothstep(0.0, 1.0, q.y / len);
    col = mix(col, body, cover);
    gShade = mix(gShade, 0.55, cover);

    float lw = 0.9 * px + 0.6 * uPx;
    float rim = exp(-abs(d + lw) / lw);
    float sweep = 0.65 + 0.35 * sin(q.y * 3.0 - t * 0.6 + fi * 0.7);
    col += gold * rim * (0.25 + 9.0 * pow(facing, 2.5)) * sweep;
    col += gold * exp(-abs(d) / 0.006) * 0.05 * facing * sweep;
  }

  col *= 0.65 + 0.35 * smoothstep(1.3, 0.2, length(uv - vec2(0.5, 0.45)));
  return col;
}
`,
};
