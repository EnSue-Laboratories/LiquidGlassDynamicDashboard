// Halo: a polished ring of heat-tinted titanium hanging around the clock.
// The text sits in its open centre; the band slowly precesses and spins,
// and studio strips run along the tube as fine coloured lines.
export default {
  id: "halo",
  name: "Halo",
  stillTime: 6,
  anchor: "text",
  accent: [0.15, 0.42, 1.0],
  source: `
float sdTorus(vec3 q, vec2 tr) {
  vec2 d = vec2(length(q.xz) - tr.x, q.y);
  return length(d) - tr.y;
}

mat3 ringFrame(float t) {
  // Mostly facing the viewer (so the clock stays inside the hole), tilted
  // and precessing slowly; the pointer leans it a little.
  float tilt = 1.18 + 0.08 * sin(t * 0.23) + uPointer.y * 0.06;
  float prec = 0.25 * sin(t * 0.17) + uPointer.x * 0.08 - (1.0 - uIntro) * 0.5;
  float ca = cos(tilt), sa = sin(tilt);
  float cb = cos(prec), sb = sin(prec);
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, ca, sa, 0.0, -sa, ca);
  mat3 ry = mat3(cb, 0.0, -sb, 0.0, 1.0, 0.0, sb, 0.0, cb);
  return rx * ry;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 col = vec3(0.0011, 0.0011, 0.0016);
  // Faint coloured glow just outside the band so the black has depth.
  vec2 c = uAnchor.xy;
  float S = max(uAnchor.z, 0.08);
  vec2 o = (p - c) / S;
  float ell = length(o * vec2(1.0, 1.0 / 0.62));
  col += uAccent * 0.012 * exp(-pow((ell - 1.0) / 0.35, 2.0)) * uIntro;

  if (ell > 0.55 && ell < 1.5) {
    mat3 m = ringFrame(t);
    vec3 ro = vec3(0.0, 0.0, 6.0);
    vec3 rd = normalize(vec3(o, -6.0));
    // Start near the ring's bounding sphere.
    float b = dot(ro, rd);
    float cc = dot(ro, ro) - 1.15 * 1.15;
    float disc = b * b - cc;
    if (disc > 0.0) {
      float tm = max(-b - sqrt(disc), 0.0);
      float tEnd = -b + sqrt(disc);
      float hit = -1.0;
      float minD = 1e3;
      float minT = tm;
      vec2 tr = vec2(1.0, 0.06);
      for (int i = 0; i < 48; i++) {
        float d = sdTorus(m * (ro + rd * tm), tr);
        if (d < minD) { minD = d; minT = tm; }
        if (d < 0.0008) { hit = tm; break; }
        tm += d;
        if (tm > tEnd) break;
      }
      float px = 1.5 / (uRes.y * S);
      float cover = hit > 0.0 ? 1.0 : smoothstep(px, 0.0, minD);
      if (cover > 0.0) {
        vec3 X = ro + rd * (hit > 0.0 ? hit : minT);
        vec3 q = m * X;
        vec2 e = vec2(0.001, -0.001);
        vec3 nl = normalize(
          e.xyy * sdTorus(q + e.xyy, tr) + e.yyx * sdTorus(q + e.yyx, tr) +
          e.yxy * sdTorus(q + e.yxy, tr) + e.xxx * sdTorus(q + e.xxx, tr));
        vec3 n = transpose(m) * nl;
        vec3 v = -rd;
        // Heat tint flows around the band: accent through warm gold.
        float around = atan(q.z, q.x);
        float heat = 0.5 + 0.5 * sin(around * 1.0 - t * 0.35);
        vec3 tintA = uAccent;
        vec3 tintB = hueRotate(uAccent, 2.6) * 1.1;
        vec3 f0 = mix(tintA, tintB, heat) * 0.95 + 0.04;
        vec3 F = fresnelMetal(f0, dot(n, v));
        vec3 r = reflect(-v, n);
        float lean = 0.3 * sin(t * 0.19) + uPointer.x * 0.3;
        vec3 k1 = normalize(vec3(-0.35 + lean, 0.55, 0.75));
        vec3 k2 = normalize(vec3(0.85 + lean * 0.5, -0.1, 0.5));
        float s1 = pow(max(dot(r, k1), 0.0), 160.0);
        float s1w = pow(max(dot(r, k1), 0.0), 12.0);
        float s2 = pow(max(dot(r, k2), 0.0), 90.0);
        vec3 obj = F * (s1 * 5.0 + s1w * 0.45 + s2 * 2.0) + f0 * 0.03;
        gShade = mix(gShade, 0.5, cover);
        obj += F * 0.03 * smoothstep(-0.3, 0.8, r.y);
        col = mix(col, obj * (0.35 + 0.65 * uIntro), cover);
      }
    }
  }
  return col;
}
`,
};
