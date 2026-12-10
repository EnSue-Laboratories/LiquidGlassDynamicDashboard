// Trail: a bundle of hair-thin filaments of light running along a curved
// rail. It enters low on the left, passes under the clock, and bends up
// through the gap before the widgets, tightening and dimming into haze
// with distance. Pulses travel the filaments at different speeds.
export default {
  id: "trail",
  name: "Trail",
  stillTime: 8,
  accent: [1.0, 0.48, 0.12],
  source: `
vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  float leftEdge = -0.5 * aspect;
  // Rail from the lower-left corner, under the text block, up into the
  // space between the text and the widgets.
  float rightLimit = uCalm.z > uCalm.x ? uCalm.x - 0.04 : uText.z + 0.35;
  vec2 A = vec2(leftEdge - 0.08, -0.62);
  vec2 B = vec2(uText.z + 0.02, uText.y - 0.55);
  vec2 C = vec2(max(rightLimit, uText.z + 0.16), 0.7);
  // Sway: the whole bundle breathes a little.
  B += vec2(0.03 * sin(t * 0.23), 0.025 * sin(t * 0.31));
  vec2 sd = bezierSD(p, A, B, C);
  float s = sd.y;

  vec3 col = vec3(0.0);
  float px = 1.0 / uRes.y;
  // Perspective: the bundle is wide near the viewer and tightens away.
  float spread = mix(0.075, 0.012, smoothstep(0.0, 1.0, s));
  float haze = smoothstep(0.35, 1.0, s);
  float reveal = smoothstep(uIntro * 1.25 - 0.05, uIntro * 1.25 - 0.3, s);
  float endFade = smoothstep(0.0, 0.04, s) * (1.0 - smoothstep(0.86, 1.0, s));

  vec3 warm = uAccent;
  vec3 hot = mix(uAccent, vec3(1.0, 0.92, 0.78), 0.7);
  const int N = 18;
  // Most of the screen is far from the bundle: skip the filament loop there.
  bool near = abs(sd.x) < spread + 0.05;
  for (int i = 0; i < N; i++) {
    if (!near) break;
    float fi = float(i);
    float r1 = hash12(vec2(fi, 1.7));
    float r2 = hash12(vec2(fi, 9.1));
    float off = (fi / float(N - 1) - 0.5) * 2.0 + (r1 - 0.5) * 0.15;
    float d = abs(sd.x - off * spread);
    float w = (0.55 + 0.9 * haze) * px + 0.35 * uPx;
    float core = exp(-d / w);
    float glow = exp(-d / (w * 7.0 + 0.004 * haze));
    // Travelling pulses along the filament.
    float speed = 0.25 + 0.35 * r2;
    float pulse = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(s * (9.0 + 7.0 * r1) - t * speed * 6.0 + fi), 3.0);
    float bright = (0.25 + 0.75 * r2) * pulse;
    col += hot * core * bright * 0.9;
    col += warm * glow * bright * 0.10;
  }
  col *= endFade * reveal * (1.0 - 0.65 * haze);
  // Faint fog where the bundle bends away.
  vec2 fog = (p - mix(B, C, 0.75)) / vec2(0.35, 0.22);
  col += warm * 0.035 * exp(-dot(fog, fog)) * uIntro;
  // Keep the brightest light off the digits: dim inside the text block.
  vec2 tc = 0.5 * (uText.xy + uText.zw);
  vec2 th = 0.5 * (uText.zw - uText.xy) + 0.03;
  vec2 tq = abs(p - tc) - th;
  float inText = 1.0 - smoothstep(0.0, 0.05, max(tq.x, tq.y));
  col *= 1.0 - 0.6 * inText;
  return col;
}
`,
};
