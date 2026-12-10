// Pebble: the quiet one. A near-flat graphite ground (the Ego chrome colour)
// with barely-there perspective planes, and one small softly shaded form
// above the clock as the only accent. The form slowly turns and morphs
// between a soft cushion and a stone; the pointer leans its light.
export default {
  id: "pebble",
  name: "Pebble",
  stillTime: 7,
  anchor: "clock",
  accent: [0.55, 0.42, 1.0],
  source: `
float sdPebble(vec3 q, float t) {
  q.xz = rot(t * 0.42) * q.xz;
  q.xy = rot(0.42 + 0.12 * sin(t * 0.5)) * q.xy;
  // A gentle twist keeps the silhouette changing as it turns.
  q.xz = rot(q.y * 0.55 * sin(t * 0.33)) * q.xz;
  vec3 b = vec3(0.60, 0.44, 0.60);
  float rr = 0.34;
  vec3 k = abs(q) - b + rr;
  float box = length(max(k, 0.0)) + min(max(k.x, max(k.y, k.z)), 0.0) - rr;
  float sph = length(q * vec3(1.0, 1.3, 1.0)) / 1.15 - 0.66;
  float m = 0.5 + 0.5 * sin(t * 0.29);
  float d = mix(sph, box, 0.3 + 0.45 * m);
  return d;
}

vec3 pebbleNormal(vec3 q, float t) {
  vec2 e = vec2(0.0015, -0.0015);
  return normalize(
    e.xyy * sdPebble(q + e.xyy, t) +
    e.yyx * sdPebble(q + e.yyx, t) +
    e.yxy * sdPebble(q + e.yxy, t) +
    e.xxx * sdPebble(q + e.xxx, t)
  );
}

vec3 scene(vec2 uv, vec2 p, float t) {
  // Anchor: centre (xy) and radius (z) of the form in p units, placed by
  // the controller above the clock so it never collides with text.
  vec2 c = uAnchor.xy;
  float R = max(uAnchor.z, 1e-3);

  // Ground: Ego graphite, with faint planes receding from the form.
  // The quiet scene's ground is the browser frame colour itself.
  vec3 ground = pow(uGround, vec3(2.2));
  vec2 rel = p - c;
  float ang = atan(rel.y, rel.x);
  float sectors = sin(ang * 6.0 + 0.4);
  float planes = smoothstep(-0.15, 0.15, sectors) * 2.0 - 1.0;
  float fade = smoothstep(0.05, 0.6, length(rel)) * smoothstep(2.2, 0.4, length(rel));
  ground *= 1.0 + 0.045 * planes * fade;
  // Seams between planes: hairlines a touch lighter than the ground.
  float seam = exp(-abs(sectors) / (fwidth(sectors) * 1.2 + 1e-4));
  ground += vec3(0.0022) * seam * fade;
  // Very soft light pooling around the form; deeper corners.
  ground *= 1.0 + 0.35 * exp(-dot(rel, rel) / (R * R * 9.0)) * uIntro;
  ground *= 0.82 + 0.18 * smoothstep(1.3, 0.2, length((uv - 0.5) * vec2(1.0, 1.2)));

  vec3 col = ground;
  // Soft shadow on the ground below the form.
  vec2 sh = (rel - vec2(0.0, -R * 1.3)) / (R * vec2(0.95, 0.24));
  col *= 1.0 - 0.22 * exp(-dot(sh, sh) * 1.6) * (0.8 + 0.2 * sin(t * 0.6));

  // Raymarch only inside the form's bounding circle.
  vec2 o = rel / R;
  if (dot(o, o) < 1.35 * 1.35) {
    float lift = 0.04 * sin(t * 0.6);
    vec3 ro = vec3(0.0, -lift, 4.0);
    vec3 rd = normalize(vec3(o, -3.9));
    // Lean the view slightly toward the pointer.
    rd.xz = rot(-uPointer.x * 0.10) * rd.xz;
    ro.xz = rot(-uPointer.x * 0.10) * ro.xz;
    rd.yz = rot(uPointer.y * 0.08) * rd.yz;
    ro.yz = rot(uPointer.y * 0.08) * ro.yz;
    float tm = 3.0;
    float hit = -1.0;
    float minD = 1e3;
    float minT = tm;
    for (int i = 0; i < 40; i++) {
      vec3 q = ro + rd * tm;
      float d = sdPebble(q, t);
      if (d < minD) { minD = d; minT = tm; }
      if (d < 0.0015) { hit = tm; break; }
      tm += d;
      if (tm > 5.2) break;
    }
    float px = 1.5 / (uRes.y * R);
    // A miss that grazed the surface still gets partial coverage, shaded at
    // its closest point: this anti-aliases the silhouette.
    float cover = hit > 0.0 ? 1.0 : smoothstep(px, 0.0, minD);
    if (cover > 0.0) {
      vec3 q = ro + rd * (hit > 0.0 ? hit : minT);
      vec3 n = pebbleNormal(q, t);
      vec3 v = -rd;
      // Bead-blasted titanium: a soft satin metal with a heat-tinted
      // thin film that shifts from the accent hue at grazing angles.
      vec3 lq = q;
      lq.xz = rot(t * 0.42) * lq.xz;
      float grain = vnoise(lq.xy * 34.0 + lq.z * 19.0) * 0.5 + vnoise(lq.yz * 41.0) * 0.5;
      float cosV = max(dot(n, v), 0.0);
      vec3 base = vec3(0.50, 0.50, 0.52);
      vec3 f0 = mix(base, uAccent, 0.38 + 0.25 * schlick(cosV) + 0.15 * fbm(lq.xy * 1.7 + 2.0));
      float lean = 0.4 * sin(t * 0.2) + uPointer.x * 0.35 - (1.0 - uIntro) * 0.9;
      vec3 obj = metal(n, v, f0, 0.55, vec3(0.0), 0.0, lean) * 1.8;
      obj += metal(n, v, f0, 0.12, vec3(0.0), 0.0, lean) * 0.6;
      obj += f0 * 0.02 * (0.5 + 0.5 * n.y);
      obj *= 0.88 + 0.24 * grain;
      // Cheap occlusion toward the underside.
      obj *= 0.55 + 0.45 * smoothstep(-0.9, 0.4, n.y);
      obj *= 0.55 + 0.45 * uIntro;
      col = mix(col, obj, cover);
    }
  }
  return col;
}
`,
};
