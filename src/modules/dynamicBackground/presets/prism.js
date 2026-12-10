// Prism: the bold one. A large glossy black triangular ring rising from the
// bottom of the screen between the clock and the widgets, slowly turning,
// with hot red and cool white studio strips sliding across its bevels.
export default {
  id: "prism",
  name: "Prism",
  stillTime: 4,
  source: `
// Signed distance to an equilateral triangle (2D), negative inside.
float sdTri(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

float sdPrismRing(vec3 q, float t) {
  // Tube with a rounded-square section swept along a triangle path.
  // Offsetting outward rounds the triangle's corners.
  float ring = sdTri(q.xy, 0.58) - 0.16;
  vec2 sec = vec2(ring, q.z);
  vec2 b = vec2(0.13, 0.17);
  vec2 d = abs(sec) - b + 0.07;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.07;
}

mat3 objectFrame(float t) {
  float a = 0.35 * sin(t * 0.21) + 0.25;
  float b = t * 0.16;
  float c = 0.25 * sin(t * 0.13);
  mat3 rx = mat3(1.0, 0.0, 0.0, 0.0, cos(a), sin(a), 0.0, -sin(a), cos(a));
  mat3 ry = mat3(cos(c), 0.0, -sin(c), 0.0, 1.0, 0.0, sin(c), 0.0, cos(c));
  mat3 rz = mat3(cos(b), sin(b), 0.0, -sin(b), cos(b), 0.0, 0.0, 0.0, 1.0);
  return rx * ry * rz;
}

float mapPrism(vec3 p, mat3 m, float t) {
  return sdPrismRing(m * p, t);
}

vec3 prismNormal(vec3 p, mat3 m, float t) {
  vec2 e = vec2(0.002, -0.002);
  return normalize(
    e.xyy * mapPrism(p + e.xyy, m, t) +
    e.yyx * mapPrism(p + e.yyx, m, t) +
    e.yxy * mapPrism(p + e.yxy, m, t) +
    e.xxx * mapPrism(p + e.xxx, m, t)
  );
}

// Studio environment: black room with two long soft strips.
vec3 studio(vec3 r, float t) {
  float slide = 0.25 * sin(t * 0.27) + uPointer.x * 0.25;
  vec3 col = vec3(0.0);
  // Strips are long in one direction and narrow in the other.
  vec3 wd = normalize(vec3(-0.8 + slide, 0.15, 0.58));
  vec3 wa = normalize(vec3(0.15, 1.0, 0.1));
  float wAlong = dot(r, wa);
  float warm = smoothstep(0.80, 0.985, dot(normalize(r - wa * wAlong), wd)) * smoothstep(0.9, 0.2, abs(wAlong));
  col += vec3(3.0, 0.28, 0.14) * warm;
  vec3 cd = normalize(vec3(0.75 + slide, 0.45 + uPointer.y * 0.2, 0.5));
  vec3 ca = normalize(vec3(-0.5, 0.2, 0.85));
  float cAlong = dot(r, ca);
  float cool = smoothstep(0.86, 0.99, dot(normalize(r - ca * cAlong), cd)) * smoothstep(0.95, 0.3, abs(cAlong));
  col += vec3(2.0, 2.1, 2.3) * cool;
  col += vec3(0.03, 0.032, 0.04) * pow(smoothstep(-0.1, 1.0, r.y), 2.0);
  return col;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec3 col = vec3(0.0005, 0.0005, 0.0007);
  // Low warm glow behind the object so the black has depth.
  vec2 g = p - vec2(0.0, -0.42);
  col += vec3(0.007, 0.0012, 0.0016) * exp(-dot(g, g) / 0.15) * uIntro;

  // Object lives in a bounding circle centred low between the columns.
  float scale = 0.52;
  vec2 o = (p - vec2(0.0, -0.40 - (1.0 - uIntro) * 0.12)) / scale;
  if (dot(o, o) < 1.3) {
    mat3 m = objectFrame(t);
    vec3 ro = vec3(0.0, 0.0, 5.0);
    vec3 rd = normalize(vec3(o, -4.6));
    float tm = 3.6;
    float hit = -1.0;
    float minD = 1e3;
    float minT = tm;
    for (int i = 0; i < 64; i++) {
      float d = mapPrism(ro + rd * tm, m, t);
      if (d < minD) { minD = d; minT = tm; }
      if (d < 0.001) { hit = tm; break; }
      tm += d * 0.9;
      if (tm > 6.6) break;
    }
    float px = 1.5 / (uRes.y * scale);
    float cover = hit > 0.0 ? 1.0 : smoothstep(px, 0.0, minD);
    if (cover > 0.0) {
      vec3 q = ro + rd * (hit > 0.0 ? hit : minT);
      vec3 n = prismNormal(q, m, t);
      vec3 v = -rd;
      vec3 r = reflect(rd, n);
      float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 5.0);
      vec3 obj = vec3(0.0015, 0.0015, 0.002);
      obj += studio(r, t) * (0.10 + 0.9 * fres);
      // Thin bright rim where the bevel turns away.
      float rim = pow(1.0 - max(dot(n, v), 0.0), 6.0);
      obj += vec3(0.06, 0.012, 0.012) * rim;
      col = mix(col, obj * (0.4 + 0.6 * uIntro), cover);
    }
  }
  return col;
}
`,
};
