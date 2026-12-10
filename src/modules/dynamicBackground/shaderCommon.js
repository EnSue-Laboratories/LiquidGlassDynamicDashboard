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
uniform float uDim;
uniform float uPx;
uniform float uIntro;
uniform vec2 uPointer;
uniform vec3 uAnchor;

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

// Soft filmic shoulder that keeps highlights from clipping to flat white.
vec3 tonemap(vec3 c) {
  c = max(c, 0.0);
  return c * (1.0 + c / 9.0) / (1.0 + c);
}
`;

const FOOTER = `
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 col = scene(uv, p, uTime);
  col = tonemap(col) * (1.0 - uDim);
  col = pow(col, vec3(1.0 / 2.2));
  float n = ign(gl_FragCoord.xy) + ign(gl_FragCoord.xy + vec2(37.0, 17.0)) - 1.0;
  col += n / 255.0;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export function buildFragmentShader(sceneSource) {
  return `${HEADER}\n${sceneSource}\n${FOOTER}`;
}
