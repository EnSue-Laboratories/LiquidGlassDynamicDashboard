// Shared GLSL for dynamic background presets.
//
// Every preset supplies one function:
//
//   vec3 scene(vec2 uv, vec2 p, float t)
//
// uv is 0..1 across the canvas (y up), p is centred and divided by the
// canvas height (so x spans +-aspect/2 and y spans +-0.5), and t is the
// animation time in seconds after the speed setting is applied. The
// function returns linear RGB; the shared main() handles dimming, gamma,
// and dithering so banding stays out of the large dark gradients.
//
// Other inputs available to scenes:
//   uIntro    0 -> 1 over the first ~1.6 s of a new tab (eased). Scenes use
//             it to sweep the light on or let folds settle. 1 when still.
//   uPointer  smoothed pointer offset in -1..1 (critically damped, eases
//             back to 0 when the pointer rests or leaves). Scenes nudge the
//             light / view angle with it; never the geometry under text.
//   uPx       one CSS pixel in p units, for sizing rims and fine detail.
//   uAnchor   focal point for object scenes: xy centre and z radius in p
//             units, measured from the clock so objects sit beside text,
//             never under it. (0,0,0) for presets that do not use it.
//   uAccent   linear RGB accent colour: the preset's own by default, or the
//             Accent setting. Vibrant scenes derive their palette from it.
//   uHero     where the scene's energy belongs: xy centre and z radius (p
//             units) of the open area beside the clock, away from widgets.
//   uCalm     xmin, ymin, xmax, ymax (p units) of the widget column. main()
//             calms the scene there (dimmer, less saturated, still with
//             gradient for glass to refract). Empty when widgets are hidden.
//   uText     xmin, ymin, xmax, ymax (p units) of the clock + greeting
//             block. Bright features should pass beside, above or below it.
//   uGround   the browser frame colour (display-encoded RGB, default Ego's
//             #1e1e1e). Scenes keep their own deep, neutral blacks; main()
//             only eases the darks toward this colour in a narrow band along
//             the viewport edges so the page meets the browser chrome
//             without a seam.
//   uEdge     strength of that edge ease, 0 (off) to 1.
//
// The shared metal library below gives every scene the same studio and the
// same Fresnel / anisotropic specular model, so the presets read as one
// family of materials rather than unrelated pictures.

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}
`;

const HEADER = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uBrightness;
uniform float uPx;
uniform float uIntro;
uniform vec2 uPointer;
uniform vec3 uAnchor;
uniform vec3 uAccent;
uniform vec3 uHero;
uniform vec4 uCalm;
uniform vec3 uGround;
uniform vec4 uText;
uniform float uEdge;

out vec4 outColor;

const float PI = 3.14159265359;
const float TAU = 6.28318530718;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
    mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * vnoise(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    amp *= 0.5;
  }
  return sum;
}

mat2 rot(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// Interleaved gradient noise: cheap, well-distributed dither source.
float ign(vec2 frag) {
  return fract(52.9829189 * fract(dot(frag, vec2(0.06711056, 0.00583715))));
}

// ---- metal library ------------------------------------------------------

float schlick(float cosT) {
  float m = 1.0 - clamp(cosT, 0.0, 1.0);
  float m2 = m * m;
  return m2 * m2 * m;
}

vec3 fresnelMetal(vec3 f0, float cosT) {
  return f0 + (1.0 - f0) * schlick(cosT);
}

// Rounded rectangle in (azimuth, elevation) space, soft-edged.
float softRect(vec2 s, vec2 c, vec2 halfSize, float soft) {
  vec2 q = abs(s - c) - halfSize;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-soft, soft, d);
}

// Procedural studio: black room, a large soft overhead box, a long low
// key strip, a narrow vertical rim strip and a faint floor bounce. y is up,
// +z points back toward the viewer. lean rotates the rig around y (slow
// light motion plus the pointer); rough widens every light.
vec3 studio(vec3 r, float lean, float rough) {
  r = normalize(r);
  float az = atan(r.x, r.z) + lean;
  az = mod(az + PI, TAU) - PI;
  float el = asin(clamp(r.y, -1.0, 1.0));
  vec2 s = vec2(az, el);
  float soft = 0.05 + rough * 0.45;
  vec3 col = vec3(0.0);
  col += vec3(0.80, 0.82, 0.86) * softRect(s, vec2(0.2, 1.15), vec2(0.9, 0.22), soft * 1.6);
  col += vec3(1.25, 1.25, 1.28) * softRect(s, vec2(-0.85, 0.32), vec2(0.75, 0.035), soft);
  col += uAccent * 1.1 * softRect(s, vec2(1.35, 0.15), vec2(0.04, 0.55), soft);
  col += vec3(0.05, 0.052, 0.06) * smoothstep(-0.1, 0.7, el);
  col += vec3(0.008) * smoothstep(0.0, -0.8, el);
  return col;
}

// Metal reflection. Anisotropic finishes average the studio along the
// brush direction t, which stretches highlights the way brushed or
// lathe-turned metal does.
vec3 metal(vec3 n, vec3 v, vec3 f0, float rough, vec3 t, float aniso, float lean) {
  vec3 r = reflect(-v, n);
  vec3 f = fresnelMetal(f0, dot(n, v));
  if (aniso <= 0.0) return f * studio(r, lean, rough);
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = -3; i <= 3; i++) {
    float k = float(i) / 3.0;
    float w = 1.0 - 0.6 * k * k;
    acc += studio(r + t * k * aniso, lean, rough) * w;
    wsum += w;
  }
  return f * acc / wsum;
}

// Signed distance to a quadratic Bezier (A, B, C) and the closest curve
// parameter (after iq). Sign is positive on the left of travel.
vec2 bezierSD(vec2 pos, vec2 A, vec2 B, vec2 C) {
  vec2 a = B - A;
  vec2 b = A - 2.0 * B + C;
  vec2 c = a * 2.0;
  vec2 d = A - pos;
  float kk = 1.0 / max(dot(b, b), 1e-6);
  float kx = kk * dot(a, b);
  float ky = kk * (2.0 * dot(a, a) + dot(d, b)) / 3.0;
  float kz = kk * dot(d, a);
  float p = ky - kx * kx;
  float q = kx * (2.0 * kx * kx - 3.0 * ky) + kz;
  float h = q * q + 4.0 * p * p * p;
  float tt;
  if (h >= 0.0) {
    h = sqrt(h);
    vec2 x = (vec2(h, -h) - q) / 2.0;
    vec2 uvr = sign(x) * pow(abs(x), vec2(1.0 / 3.0));
    tt = clamp(uvr.x + uvr.y - kx, 0.0, 1.0);
  } else {
    float z = sqrt(-p);
    float v = acos(clamp(q / (p * z * 2.0), -1.0, 1.0)) / 3.0;
    float m = cos(v);
    float n = sin(v) * 1.732050808;
    vec3 t3 = clamp(vec3(m + m, -n - m, n - m) * z - kx, 0.0, 1.0);
    vec2 q1 = d + (c + b * t3.x) * t3.x;
    vec2 q2 = d + (c + b * t3.y) * t3.y;
    tt = dot(q1, q1) < dot(q2, q2) ? t3.x : t3.y;
  }
  vec2 P = mix(mix(A, B, tt), mix(B, C, tt), tt);
  vec2 tg = normalize(2.0 * (1.0 - tt) * (B - A) + 2.0 * tt * (C - B) + 1e-6);
  return vec2(tg.x * (pos.y - P.y) - tg.y * (pos.x - P.x), tt);
}

// Hue rotation in YIQ space (keeps luminance): handy for deriving a
// scene's secondary colours from the accent.
vec3 hueRotate(vec3 c, float a) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * c;
  float h = atan(yiq.z, yiq.y) + a;
  float ch = length(yiq.yz);
  return max(toRGB * vec3(yiq.x, ch * cos(h), ch * sin(h)), 0.0);
}

// Thin-film interference tint (anodized / heat-tinted metal): the colour
// shifts with viewing angle and film thickness around a base hue.
vec3 thinFilm(float cosT, float thickness, vec3 base) {
  float ph = thickness * (1.4 - 0.6 * cosT);
  vec3 film = 0.5 + 0.5 * cos(TAU * (ph + vec3(0.0, 0.33, 0.67)));
  return mix(base, base * 0.35 + film * film * 0.9, 0.55);
}

// Soft filmic shoulder that keeps highlights from clipping to flat white.
vec3 tonemap(vec3 c) {
  c = max(c, 0.0);
  return c * (1.0 + c / 9.0) / (1.0 + c);
}

// ---- scenes composed on a fixed 16:9 frame -------------------------------

// Frame coordinates for scenes laid out as one fixed picture: x runs 0..2
// left to right, y runs 0..1.125 top to bottom. The frame always covers the
// canvas; other aspect ratios crop it around the centre.
vec2 frame16x9(vec2 p) {
  float s = min(1.0, (16.0 / 9.0) / (uRes.x / uRes.y));
  return vec2(1.0 + p.x * s * 1.125, 0.5625 - p.y * s * 1.125);
}

// Catmull-Rom segment from b to c (a and d are the neighbouring knots).
float crom(float a, float b, float c, float d, float f) {
  return b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a)));
}

// Display colour (0..1, as it should reach the screen) to the linear value
// scene() returns: the inverse of main()'s tonemap and gamma. Lets a scene
// paint and blend in display space with an exact palette.
vec3 fromDisplay(vec3 d) {
  vec3 l = pow(clamp(d, 0.0, 1.0), vec3(2.2));
  vec3 b = 1.0 - l;
  return 4.5 * (sqrt(b * b + l * (4.0 / 9.0)) - b);
}
`;

const FOOTER = `
float calmMask(vec2 p) {
  if (uCalm.z <= uCalm.x) return 0.0;
  vec2 c = 0.5 * (uCalm.xy + uCalm.zw);
  vec2 hs = 0.5 * (uCalm.zw - uCalm.xy);
  vec2 q = abs(p - c) - hs;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-0.06, 0.24, d);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 col = scene(uv, p, uTime);
  // Behind the widget column: calmer, darker metal, but never flat.
  float calm = calmMask(p);
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(col, mix(vec3(lum), col, 0.45) * 0.5, calm * 0.85);
  // Background brightness: below 0 darkens the scene; above 0 raises its
  // floor toward (and past) the frame grey, screen-style, so darks lift
  // while highlights keep their range instead of greying over.
  col = tonemap(col) * (1.0 + min(uBrightness, 0.0));
  col = pow(col, vec3(1.0 / 2.2));
  vec3 floorC = uGround * max(uBrightness, 0.0) * 1.5;
  col = floorC + col * (1.0 - floorC);
  // Edge ease: only darks are lifted, only near the border, in display
  // space so the falloff is perceptually even; lit features keep their light.
  vec2 edgeDist = min(uv, 1.0 - uv) * uRes / uRes.y;
  float band = 1.0 - smoothstep(0.0, 0.06, min(edgeDist.x, edgeDist.y));
  band *= band;
  col = mix(col, max(col, uGround), band * uEdge);
  float n = ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(37.0, 17.0)) - 1.0;
  col += n / 255.0;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function buildFragmentShader(sceneSource) {
  return `${HEADER}\n${sceneSource}\n${FOOTER}`;
}
