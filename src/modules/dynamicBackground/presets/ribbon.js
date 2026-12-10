// Ribbon: sheets of lacquered metal pouring in from the left edge in long
// curving bands. Each band is lit across its width, from deep, almost
// black colour to a hot leading edge with a specular streak, and the hue
// travels band to band (violet, crimson, orange, gold). The bands taper
// and thin out before the widget column.
export default {
  id: "ribbon",
  name: "Ribbon",
  stillTime: 3,
  accent: [1.0, 0.05, 0.22],
  source: `
float halfW0(float fi, float t) {
  return 0.075 + 0.025 * sin(fi * 1.7 + t * 0.2);
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 col = vec3(0.0);
  vec2 h = uHero.xy;
  float R = max(uHero.z, 0.3);
  // Bands flow from the left edge across the hero area and fade before
  // the calm region on the right.
  float leftEdge = -0.5 * uRes.x / uRes.y;
  float span = (h.x + R * 1.05) - leftEdge;
  float x01 = clamp((p.x - leftEdge) / max(span, 0.2), 0.0, 1.2);
  float taper = 1.0 - smoothstep(0.65, 1.05, x01);

  vec2 L2 = normalize(vec2(-0.3 + uPointer.x * 0.3 + 0.2 * sin(t * 0.17), 1.0 + uPointer.y * 0.2));
  const int N = 6;
  for (int i = N - 1; i >= 0; i--) {
    float fi = float(i);
    // Centre line of band i: a slow travelling wave.
    // Three bands flow above the clock and greeting, three below, so the
    // text sits in a dark channel between them.
    float above = step(fi, 2.5);
    float k = above > 0.5 ? fi : fi - 3.0;
    float base = above > 0.5
      ? uText.w + 0.10 + (2.0 - k) * 0.16
      : uText.y - 0.10 - k * 0.16;
    // Swing is gentler where the bands pass the text block.
    float inX = smoothstep(uText.x - 0.35, uText.x, p.x) * (1.0 - smoothstep(uText.z, uText.z + 0.35, p.x));
    float swing = 1.0 - 0.6 * inX;
    float wave = (0.11 * sin(p.x * 2.1 + fi * 0.9 - t * 0.42)
      + 0.05 * sin(p.x * 3.7 - fi * 1.3 + t * 0.31)) * swing
      + (1.0 - uIntro) * 0.12 * (above > 0.5 ? 1.0 : -1.0);
    float cy = base + wave;
    float slope = (0.11 * 2.1 * cos(p.x * 2.1 + fi * 0.9 - t * 0.42)
      + 0.05 * 3.7 * cos(p.x * 3.7 - fi * 1.3 + t * 0.31)) * swing;
    float halfW = halfW0(fi, t) * taper;
    float d = (p.y - cy) / sqrt(1.0 + slope * slope);
    // Above this band, or well below its shadow: nothing to draw.
    if (d > halfW + 0.004 || d < -halfW - 0.14 || halfW < 0.001) continue;
    float across = d / max(halfW, 1e-4); // -1..1 inside the band
    float aa = 1.2 / (uRes.y * max(halfW, 1e-4));
    float cover = smoothstep(1.0 + aa, 1.0 - aa, abs(across)) * step(0.001, halfW);

    // Hue travels band to band from the accent toward gold.
    vec3 hue = hueRotate(uAccent, -0.55 + fi * 0.32);
    // A curved sheet: normal tilts across the band; the top edge leads.
    vec3 n = normalize(vec3(-slope * 0.3, across * 0.9, 1.0 - 0.6 * across * across));
    vec3 v = vec3(0.0, 0.0, 1.0);
    vec3 L = normalize(vec3(L2, 0.7));
    float diff = max(dot(n, L), 0.0);
    float lead = smoothstep(-0.2, 0.95, across);
    vec3 body = hue * (0.008 + 0.32 * pow(lead, 2.2) * (0.35 + 0.65 * diff));
    vec3 hv = normalize(L + v);
    float spec = pow(max(dot(n, hv), 0.0), 80.0);
    body += mix(hue, vec3(1.0), 0.55) * spec * 0.9;
    // Thin hot rim on the leading edge.
    float rim = exp(-abs(across - 0.94) / 0.05) * lead;
    body += mix(hue, vec3(1.0, 0.85, 0.6), 0.35) * rim * 0.45;
    body *= 0.35 + 0.65 * uIntro;

    // Shadow from this band onto those beneath (below it on screen).
    float below = -d - halfW;
    col *= 1.0 - 0.6 * exp(-max(below, 0.0) / 0.03) * step(0.0, below) * taper;
    col = mix(col, body, cover);
  }
  return col;
}
`,
};
