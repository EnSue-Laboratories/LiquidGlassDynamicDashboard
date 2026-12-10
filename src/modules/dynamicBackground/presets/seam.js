// Seam: two dark metal planes meeting at a hinge below the clock. The gap
// between them is a slit of light whose colour runs cool to warm along its
// length; the light spills down onto the brushed plate below as a soft,
// falling-off pool, and catches the lip of the plate above. The slit
// breathes open and shut and its gradient slowly drifts.
export default {
  id: "seam",
  name: "Seam",
  stillTime: 5,
  accent: [0.10, 0.80, 1.0],
  source: `
vec3 seamColor(float u, float t) {
  // Cool accent at the left end, through pink to warm orange at the right.
  float k = clamp(u, 0.0, 1.0) + 0.12 * sin(t * 0.21);
  vec3 cool = uAccent;
  vec3 pink = hueRotate(uAccent, -2.2) * 1.1;
  vec3 warm = hueRotate(uAccent, -2.9) * 1.15;
  vec3 c = mix(cool, pink, smoothstep(0.0, 0.55, k));
  return mix(c, warm, smoothstep(0.45, 1.0, k));
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  float leftEdge = -0.5 * aspect;
  float rightLimit = uCalm.z > uCalm.x ? uCalm.x - 0.06 : uText.z + 0.4;
  // Seam line just below the text block, rising slightly to the right.
  vec2 S0 = vec2(leftEdge + 0.04, uText.y - 0.16);
  vec2 S1 = vec2(max(rightLimit, uText.z + 0.1), uText.y - 0.07);
  vec2 dir = normalize(S1 - S0);
  float len = length(S1 - S0);
  vec2 nrm = vec2(-dir.y, dir.x);
  float u = dot(p - S0, dir) / len;
  float v = dot(p - S0, nrm);

  float breathe = 0.5 + 0.5 * sin(t * 0.37);
  float open = uIntro * (0.6 + 0.4 * breathe);
  float gap = (0.0025 + 0.004 * open);
  float inSpan = smoothstep(-0.02, 0.04, u) * (1.0 - smoothstep(0.92, 1.0, u));
  vec3 light = seamColor(u, t);

  vec3 col = vec3(0.0);
  float px = 1.0 / uRes.y;

  // The slit itself: a hard-edged line of light with a hot core.
  float slit = (1.0 - smoothstep(gap, gap + 1.5 * px, abs(v))) * inSpan;
  col += mix(light, vec3(1.0), 0.3) * slit * 1.3 * open;

  // Spill on the lower plate (v < 0): a wide pool that falls off with
  // distance, tinted by the slit above, with brushed grain catching it.
  float below = max(-v, 0.0);
  float fall = exp(-below / (0.035 + 0.07 * open)) * step(v, 0.0);
  // The pool fans out as it falls, so its sides soften with distance.
  float widen = below * 1.6;
  float lateral = smoothstep(-0.08 - widen, 0.10, u) * (1.0 - smoothstep(0.82, 1.02 + widen, u));
  float grain = vnoise(vec2(u * len * 900.0, v * 30.0));
  float gAA = 1.0 - smoothstep(0.4, 1.2, fwidth(u * len * 900.0));
  vec3 spill = light * fall * lateral * (0.17 + 0.10 * (grain - 0.5) * gAA);
  // A brighter glint right at the lip of the lower plate.
  spill += light * exp(-below / 0.006) * inSpan * 0.25 * step(v, 0.0);
  col += spill * open;

  // Upper plate: dark, but its front lip catches a thin rim of the light.
  float above = max(v - gap, 0.0);
  col += light * exp(-above / (1.2 * px + 0.5 * uPx)) * inSpan * 0.6 * open * step(0.0, v);
  col += light * exp(-above / 0.03) * inSpan * 0.025 * open * step(0.0, v);

  // Pointer leans the pool sideways a touch.
  col *= 1.0 + 0.15 * uPointer.x * (u - 0.5);

  // The upper plate sits a little darker than the chrome near the seam.
  gShade = mix(1.0, 0.72, step(0.0, v) * inSpan * smoothstep(0.45, 0.0, above));
  return col;
}
`,
};
