// Eclipse: two vast glossy bodies on black, a burnt-orange one with a hot
// rim and a dark teal one catching the orange along its upper edge.
export default {
  id: "eclipse",
  name: "Eclipse",
  stillTime: 3,
  source: `
// Ellipsoid body in screen space: returns signed distance (approx) and a
// sphere-like normal so the surface reads as a huge curved 3D form.
vec4 body(vec2 p, vec2 c, vec2 radii, float ang) {
  vec2 q = rot(ang) * (p - c);
  vec2 k = q / radii;
  float r = length(k);
  float d = (r - 1.0) * min(radii.x, radii.y);
  float z = sqrt(max(1.0 - r * r, 0.0));
  vec3 n = normalize(vec3(k * vec2(1.0), z * 1.0));
  n.xy = transpose(rot(ang)) * n.xy;
  return vec4(n, d);
}

vec3 scene(vec2 uv, vec2 p, float t) {
  float aspect = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  float sx = aspect * 0.5;
  vec3 col = vec3(0.0004, 0.0003, 0.0003);

  float sway = sin(t * 0.06);
  float sway2 = sin(t * 0.045 + 1.7);

  // Orange body, upper left, edge sweeping from top centre to lower left.
  vec4 o = body(p, vec2(-sx * 0.55 + 0.03 * sway, 0.55), vec2(1.18, 0.98), -0.35 + 0.03 * sway2);
  // Teal body, lower right.
  vec4 tl = body(p, vec2(sx * 0.95, -1.25 + 0.02 * sway2), vec2(1.55, 1.05), 0.12);

  vec3 key = normalize(vec3(0.75 + 0.15 * sway, 0.55, 0.35));
  vec3 view = vec3(0.0, 0.0, 1.0);

  // --- orange body ---
  {
    float aa = max(fwidth(o.w), px);
    float cover = smoothstep(aa, -aa, o.w);
    vec3 n = o.xyz;
    float fres = pow(1.0 - n.z, 5.0);
    float facing = max(dot(n, key), 0.0);
    float rimMask = smoothstep(-0.2, 0.75, dot(normalize(n.xy + 1e-4), normalize(key.xy)));
    vec3 deep = vec3(0.0025, 0.0003, 0.0001);
    vec3 ember = vec3(0.30, 0.040, 0.004);
    vec3 hot = vec3(1.5, 0.48, 0.07);
    vec3 c = deep;
    c += ember * pow(facing, 4.0) * 0.30;
    c += ember * pow(1.0 - n.z, 2.0) * rimMask * 1.1;
    c += hot * pow(1.0 - n.z, 10.0) * rimMask * rimMask * 4.0;
    // Specular sweep sliding slowly along the rim.
    vec3 hv = normalize(key + view);
    float spec = pow(max(dot(n, hv), 0.0), 60.0);
    c += hot * spec * 0.35;
    // Thin cool edge where the surface turns fully away.
    float edge = exp(-abs(o.w + 1.2 * px) / (1.4 * px + 0.4 * uPx));
    c += vec3(0.75, 0.80, 0.85) * edge * rimMask * 0.9;
    col = mix(col, c, cover);
    col += vec3(0.5, 0.12, 0.02) * exp(-max(o.w, 0.0) / 0.025) * rimMask * 0.08 * (1.0 - cover);
  }

  // --- teal body ---
  {
    float aa = max(fwidth(tl.w), px);
    float cover = smoothstep(aa, -aa, tl.w);
    vec3 n = tl.xyz;
    float fres = pow(1.0 - n.z, 2.5);
    vec3 fill = normalize(vec3(-0.4, 0.8, 0.45));
    float facing = max(dot(n, fill), 0.0);
    vec3 c = vec3(0.0002, 0.0009, 0.0012);
    c += vec3(0.002, 0.016, 0.022) * pow(facing, 4.0);
    vec3 hv = normalize(fill + view);
    c += vec3(0.05, 0.16, 0.19) * pow(max(dot(n, hv), 0.0), 40.0) * 0.4;
    // Orange bounce from the other body along the top rim.
    float top = smoothstep(0.1, 0.9, n.y);
    c += vec3(0.9, 0.25, 0.03) * pow(1.0 - n.z, 18.0) * top * 1.4;
    c += vec3(0.02, 0.07, 0.085) * pow(1.0 - n.z, 4.0) * 0.6;
    float edge = exp(-abs(tl.w + 1.0 * px) / (1.0 * px + 0.5 * uPx));
    c += vec3(1.5, 0.45, 0.07) * edge * top * 2.2;
    col = mix(col, c, cover);
  }

  // Gentle falloff so the composition settles into black at the edges.
  col *= 0.6 + 0.4 * smoothstep(1.4, 0.2, length((uv - vec2(0.5, 0.5)) * vec2(1.0, 0.8)));
  return col;
}
`,
};
