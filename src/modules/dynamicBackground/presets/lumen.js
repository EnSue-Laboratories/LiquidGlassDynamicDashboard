// Lumen: near-black overlapping lobes, each traced by a thin violet rim
// light with a soft glow just inside the edge.
export default {
  id: "lumen",
  name: "Lumen",
  stillTime: 4,
  source: `
// A lobe is a wobbly disc: its radius ripples slowly around the edge.
float lobe(vec2 p, vec2 c, float r, float wob, float seed, float t) {
  vec2 d = p - c;
  float a = atan(d.y, d.x);
  float rr = r * (1.0
    + wob * sin(2.0 * a + seed + t * 0.11)
    + wob * 0.6 * sin(3.0 * a - seed * 1.7 - t * 0.08));
  return length(d) - rr;
}

// Shades one lobe over whatever is behind it.
vec3 layer(vec3 under, vec2 p, float d, vec3 rimA, vec3 rimB, float hueShift, float t) {
  float px = 1.0 / uRes.y;
  float aa = max(fwidth(d), px) * 0.9;
  // Soft shadow the lobe casts onto layers behind it.
  under *= 1.0 - 0.85 * exp(-max(d, 0.0) / 0.04);

  vec2 g = vec2(dFdx(d), dFdy(d));
  vec2 dir = g / max(length(g), 1e-5);
  // Light rakes in from the upper left; the rim is hottest where it faces it.
  vec2 lightDir = normalize(vec2(-0.55 + 0.25 * sin(t * 0.07), 0.85));
  float facing = 0.5 + 0.5 * dot(dir, lightDir);
  float along = 0.5 + 0.5 * sin(dot(p, vec2(2.3, 1.7)) + hueShift + t * 0.09);
  vec3 rimCol = mix(rimA, rimB, along);

  float inside = smoothstep(aa, -aa, d);
  float depth = max(-d, 0.0);
  vec3 body = vec3(0.0009, 0.0005, 0.0013);
  body += rimCol * 0.045 * exp(-depth / 0.03) * (0.1 + 0.9 * facing * facing);
  body += rimCol * 0.012 * exp(-depth / 0.16) * facing;
  vec3 col = mix(under, body, inside);

  float lw = 0.7 * px + 0.6 * uPx;
  float rim = exp(-abs(d + lw) / lw);
  float halo = exp(-abs(d) / 0.010);
  float lit = 0.03 + 0.97 * pow(facing, 3.0);
  col += rimCol * (rim * 2.2 + halo * 0.07) * lit;
  return col;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  vec3 col = vec3(0.0);
  // Faint violet haze in the upper left so the black never looks flat.
  col += vec3(0.010, 0.003, 0.014) * pow(smoothstep(1.3, 0.0, length(uv - vec2(0.0, 1.0))), 2.0);
  col += vec3(0.003, 0.001, 0.005) * smoothstep(0.9, 0.0, length(uv - vec2(0.75, 0.25)));

  vec3 violet = vec3(0.42, 0.22, 0.95);
  vec3 magenta = vec3(0.85, 0.16, 0.75);
  vec3 lilac = vec3(0.62, 0.52, 1.0);

  float sx = aspect * 0.5;
  float br = 1.0 + 0.02 * sin(t * 0.12);
  vec2 drift = vec2(sin(t * 0.05), cos(t * 0.04)) * 0.02;

  float d0 = lobe(p, vec2(sx * 0.55, 0.02) + drift, 0.62 * br, 0.05, 0.3, t);
  col = layer(col, p, d0, violet, lilac, 0.0, t);

  float d1 = smin(
    lobe(p, vec2(-sx * 0.15, -0.55) - drift, 0.48, 0.07, 1.4, t),
    lobe(p, vec2(sx * 0.25, -0.35) + drift.yx, 0.36, 0.05, 2.2, t),
    0.18
  );
  col = layer(col, p, d1, lilac, violet, 1.5, t);

  float d2 = lobe(p, vec2(-sx * 0.42, -0.78) + drift * 0.7, 0.42 * br, 0.05, 3.1, t);
  col = layer(col, p, d2, violet, magenta, 2.6, t);

  float d3 = lobe(p, vec2(sx * 0.78, -0.62) - drift.yx, 0.5, 0.06, 4.2, t);
  col = layer(col, p, d3, magenta, violet, 3.7, t);

  return col;
}
`,
};
