// Terrace: thick plates of bead-blasted graphite stacked like contour
// lines, rising toward the open space beside the clock. Each plate has a
// real edge face with a soft bevel highlight and drops a contact shadow on
// the plate below; the stack slowly reshapes as if breathing. Matte, cool,
// almost colourless: the quiet scene that continues the browser chrome.
export default {
  id: "terrace",
  name: "Terrace",
  stillTime: 4,
  accent: [0.55, 0.62, 0.78],
  source: `
// Height field the terraces are cut from: a soft mound centred on the
// hero area, with slow drifting lobes so contours keep changing shape.
float mound(vec2 p, float t) {
  vec2 h = uHero.xy;
  float R = max(uHero.z, 0.25);
  vec2 q = (p - h) / R;
  q += 0.12 * vec2(sin(q.y * 2.3 + t * 0.21), cos(q.x * 1.9 - t * 0.17));
  float f = exp(-dot(q, q) * 0.85);
  f += 0.35 * exp(-dot(q - vec2(-0.7 + 0.1 * sin(t * 0.13), 0.75), q - vec2(-0.7 + 0.1 * sin(t * 0.13), 0.75)) * 1.6);
  f += 0.30 * exp(-dot(q - vec2(0.2, -0.95 + 0.1 * cos(t * 0.11)), q - vec2(0.2, -0.95 + 0.1 * cos(t * 0.11))) * 1.4);
  f += 0.04 * sin(q.x * 3.1 + q.y * 2.2 + t * 0.3);
  return f;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float e = 1.0 / uRes.y;
  float f = mound(p, t);
  vec2 g = vec2(mound(p + vec2(e, 0.0), t) - f, mound(p + vec2(0.0, e), t) - f) / e;
  float gl = max(length(g), 1e-4);
  vec2 gdir = g / gl;

  float steps = 7.0;
  float settle = (1.0 - uIntro) * 0.35;
  float lv = f * steps - settle;
  float level = floor(lv);
  float frac = lv - level;
  // Distance (p units) up to this plate's edge and down to the next one.
  float toEdge = frac / (steps * gl);
  float toUpper = (1.0 - frac) / (steps * gl);

  // Light from upper left; it drifts and leans with the pointer.
  vec2 L2 = normalize(vec2(-0.55 + 0.25 * sin(t * 0.19) + uPointer.x * 0.3, 0.8 + uPointer.y * 0.2));
  vec3 L = normalize(vec3(L2, 0.9));

  // Plate top: matte, lit a little more the higher it is.
  float height = clamp(level / steps, 0.0, 1.0);
  vec3 slate = mix(vec3(0.020, 0.022, 0.027), uAccent * 0.075, 0.55);
  vec3 col = slate * (0.55 + 0.9 * height);

  // Edge face: a narrow band where the plate turns down (bevel). Its
  // normal leans outward (down the gradient), so faces toward the light
  // catch a soft highlight and faces away fall dark.
  float bevelW = 7.0 * uPx;
  float bevel = 1.0 - smoothstep(0.0, bevelW, toEdge);
  vec3 nb = normalize(vec3(-gdir * 0.95, 0.35));
  float bl = max(dot(nb, L), 0.0);
  vec3 lit = slate * 2.2 + uAccent * 0.02;
  col = mix(col, lit * (0.25 + 1.6 * bl * bl), bevel);
  // Fine bright lip where the top meets the bevel.
  float lip = exp(-abs(toEdge - bevelW) / (0.9 * uPx + 0.6 / uRes.y));
  col += uAccent * 0.10 * lip * pow(bl, 3.0) * (0.3 + 0.7 * height);

  // Contact shadow cast by the plate above, offset away from the light.
  float side = max(dot(-gdir, L2), 0.0);
  float shadow = exp(-toUpper / (0.018 + 0.03 * side)) * (0.5 + 0.5 * side);
  col *= 1.0 - 0.75 * shadow;

  // Bead-blasted grain, barely there.
  col *= 0.94 + 0.12 * hash12(floor(p * uRes.y * 0.9));

  // The stack fades out toward the widgets and the edges.
  float reach = smoothstep(0.05, 0.4, f);
  col *= reach;
  gShade = mix(1.0, 0.6 + 0.4 * (1.0 - shadow), reach);
  col *= 0.4 + 0.6 * uIntro;
  return col;
}
`,
};
