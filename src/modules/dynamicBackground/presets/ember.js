// Ember: soft matte forms in near-black slate (a large sphere rising out of
// a low swell, a second form hanging from the top left, a third peeking in
// at the bottom right) with firelight pooled in the valleys between them.
// The forms slowly swell and lean, the glow drifts along its channels, and
// the cool rim light slides around the sphere.
export default {
  id: "ember",
  name: "Ember",
  stillTime: 0,
  // The drifts below are written slow; this is the pace they play at.
  timeScale: 1.8,
  fullFrame: true,
  source: `
// Outlines as polar radius tables (64 knots around each form's centre) and,
// for the long top edge of the swell, a height table over x.
const float EM_U[64] = float[64](0.3905, 0.3926, 0.3984, 0.4046, 0.4112, 0.4177, 0.4214, 0.4224, 0.4212, 0.4173, 0.4114, 0.4019, 0.3882, 0.3764, 0.3651, 0.3498, 0.3354, 0.3249, 0.3149, 0.3065, 0.3031, 0.3072, 0.3183, 0.3365, 0.3612, 0.3951, 0.4367, 0.4874, 0.5471, 0.6142, 0.7153, 0.8000, 0.8000, 0.7800, 0.7200, 0.6400, 0.5600, 0.5000, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4700, 0.4579, 0.4361, 0.4190, 0.4045, 0.3932);
const float EM_B[64] = float[64](0.6756, 0.6368, 0.5972, 0.5604, 0.5284, 0.5030, 0.4854, 0.4750, 0.4738, 0.4822, 0.5016, 0.5300, 0.5600, 0.6000, 0.6600, 0.7400, 0.7900, 0.8039, 0.8157, 0.8360, 0.8659, 0.9071, 0.9622, 1.0349, 1.1314, 1.2610, 1.4400, 1.6971, 1.6236, 1.5675, 1.5294, 1.5073, 1.5000, 1.5073, 1.2000, 0.8000, 0.5000, 0.3899, 0.3491, 0.3291, 0.3180, 0.3142, 0.3159, 0.3236, 0.3371, 0.3586, 0.3873, 0.4269, 0.4756, 0.5294, 0.5849, 0.6406, 0.6893, 0.7302, 0.7641, 0.7876, 0.8033, 0.8116, 0.8130, 0.8071, 0.7934, 0.7723, 0.7449, 0.7118);
const float EM_R[64] = float[64](0.4560, 0.4595, 0.4629, 0.4662, 0.4695, 0.4728, 0.4759, 0.4787, 0.4812, 0.4836, 0.4859, 0.4878, 0.4893, 0.4904, 0.4913, 0.4920, 0.4922, 0.4920, 0.4913, 0.4904, 0.4893, 0.4878, 0.4859, 0.4836, 0.4812, 0.4787, 0.4759, 0.4728, 0.4695, 0.4662, 0.4629, 0.4595, 0.4560, 0.4526, 0.4494, 0.4464, 0.4439, 0.4414, 0.4381, 0.4339, 0.4296, 0.4259, 0.4230, 0.4210, 0.4197, 0.4189, 0.4188, 0.4191, 0.4201, 0.4214, 0.4229, 0.4241, 0.4252, 0.4265, 0.4280, 0.4299, 0.4321, 0.4345, 0.4372, 0.4400, 0.4429, 0.4461, 0.4493, 0.4526);
const float EM_T[20] = float[20](0.4440, 0.4400, 0.4360, 0.4320, 0.4290, 0.4290, 0.4300, 0.4340, 0.4400, 0.4480, 0.4590, 0.4700, 0.4820, 0.4940, 0.5060, 0.5140, 0.5160, 0.5090, 0.4900, 0.4590);

float emRingU(float a) {
  float u = a * (64.0 / TAU);
  int i = int(floor(u)) & 63;
  return crom(EM_U[(i + 63) & 63], EM_U[i], EM_U[(i + 1) & 63], EM_U[(i + 2) & 63], fract(u));
}
float emRingB(float a) {
  float u = a * (64.0 / TAU);
  int i = int(floor(u)) & 63;
  return crom(EM_B[(i + 63) & 63], EM_B[i], EM_B[(i + 1) & 63], EM_B[(i + 2) & 63], fract(u));
}
float emRingR(float a) {
  float u = a * (64.0 / TAU);
  int i = int(floor(u)) & 63;
  return crom(EM_R[(i + 63) & 63], EM_R[i], EM_R[(i + 1) & 63], EM_R[(i + 2) & 63], fract(u));
}
float emTop(float x) {
  float u = clamp((x + 0.05) / 0.05, 0.0, 18.999);
  int i = int(floor(u));
  return crom(EM_T[max(i - 1, 0)], EM_T[i], EM_T[min(i + 1, 19)], EM_T[min(i + 2, 19)], fract(u));
}

float emAngle(vec2 v) {
  float a = atan(v.y, v.x);
  return a < 0.0 ? a + TAU : a;
}
// Implicit value to approximate distance, in frame units.
float emSd(float f, float qpx) {
  return f / max(length(vec2(dFdx(f), dFdy(f))), 1e-7) * qpx;
}
// Distance to a polar outline r = R(a), given R at the angle and at a small
// step either side: first order at the outline, well behaved deep inside.
float emSdPolar(float r, float R, float Rm, float Rp) {
  float slope = (Rp - Rm) / (2.0 * 0.03 * R);
  return (r - R) * inversesqrt(1.0 + slope * slope);
}
// A drifting wave that is exactly 0 at t = 0.
float emWave(float x, float t, float w, float ph) {
  return sin(x + t * w + ph) - sin(x + ph);
}
// Two such waves at unrelated rates, scaled to stay within -1..1: an
// unhurried swing that never quite repeats.
float emSwing(float t, float w1, float ph1, float w2, float ph2) {
  return (emWave(0.0, t, w1, ph1) + 0.5 * emWave(0.0, t, w2, ph2)) / 3.0;
}
vec3 emRgb(float r, float g, float b) {
  return vec3(r, g, b) / 255.0;
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec2 q = frame16x9(p);
  float qpx = fwidth(q.x);
  float aa = 0.75 * qpx;
  float rimW = 1.4 * qpx + 0.0011;

  // ---- motion -------------------------------------------------------------
  // The whole group sways, nearer forms a little further than the ones
  // behind, and each form also leans about the point where it comes closest
  // to its neighbour: far ends swing wide while the narrow gaps between
  // forms never close. Everything painted on a form moves with it. A slow,
  // long-wavelength drift on top keeps the outlines soft and alive.
  float settle = 1.0 - uIntro;
  vec2 par = uPointer * 0.004;
  vec2 sway = vec2(0.036 * emSwing(t, 0.45, 0.4, 0.26, 2.0), 0.020 * emSwing(t, 0.36, 1.7, 0.49, 0.3));
  // The two big forms share most of their lean (their hinges sit side by
  // side, so the gap between them holds) and each adds a little of its own.
  float leanBoth = 0.040 * emSwing(t, 0.41, 2.9, 0.22, 1.1);
  float leanB = leanBoth + 0.022 * emSwing(t, 0.33, 5.1, 0.57, 0.6);
  float leanU = leanBoth + 0.026 * emSwing(t, 0.36, 0.9, 0.50, 3.6);
  float leanR = 0.050 * emSwing(t, 0.47, 4.2, 0.28, 0.2);

  const vec2 hingeU = vec2(0.86, 0.45);
  float ampU = 0.0025 + 0.0110 * smoothstep(0.75, 0.15, q.x);
  vec2 qU = hingeU + rot(leanU) * (q - hingeU) + sway + par * 1.6 + ampU * vec2(
    emWave(q.y * 2.1, t, 0.23, 0.3) + 0.6 * emWave(q.x * 1.7, t, -0.17, 1.9),
    emWave(q.x * 2.4, t, 0.19, 4.1) + 0.6 * emWave(q.y * 1.3, t, -0.29, 2.2));
  qU = vec2(0.45, -0.1) + (qU - vec2(0.45, -0.1)) * (1.0 + 0.05 * settle);

  const vec2 hingeB = vec2(0.80, 0.52);
  vec2 cS = vec2(1.43, 0.47);
  vec2 qLean = hingeB + rot(leanB) * (q - hingeB);
  float ampB = 0.0025 + 0.0100 * smoothstep(1.15, 1.6, q.x) * smoothstep(0.95, 0.6, q.y);
  vec2 qB = qLean + 0.7 * sway - par + ampB * vec2(
    emWave(q.y * 1.6, t, -0.21, 2.6) + 0.6 * emWave(q.x * 1.2, t, 0.27, 0.8),
    emWave(q.x * 1.9, t, 0.16, 1.4) + 0.6 * emWave(q.y * 2.2, t, -0.24, 3.3));
  // The sphere breathes, and bulges travel slowly around it.
  vec2 vBreathe = qB - cS;
  float aBreathe = atan(vBreathe.y, vBreathe.x);
  float breathe = 0.030 * emSwing(t, 0.39, 0.7, 0.21, 2.4) - 0.035 * settle
    + 0.012 * emWave(2.0 * aBreathe, t, 0.31, 1.0) + 0.008 * emWave(3.0 * aBreathe, t, -0.27, 4.0);
  qB -= vBreathe * breathe * smoothstep(0.62, 0.30, length(vBreathe));

  // The small form rides the swell's lean and adds its own.
  const vec2 hingeR = vec2(1.47, 1.08);
  vec2 qR = hingeR + rot(leanR) * (qLean - hingeR) + 1.0 * sway + par * 2.4 + 0.0025 * vec2(
    emWave(q.y * 1.8, t, 0.25, 5.0) + 0.6 * emWave(q.x * 1.4, t, -0.2, 0.9),
    emWave(q.x * 2.0, t, -0.18, 2.4) + 0.6 * emWave(q.y * 1.5, t, 0.31, 4.4));
  qR = vec2(1.9, 1.2) + (qR - vec2(1.9, 1.2)) * (1.0 + 0.05 * settle);
  float glow = mix(0.35, 1.0, uIntro);

  // ---- outlines -----------------------------------------------------------
  vec2 vU = qU - vec2(0.60, 0.10);
  float aU = emAngle(vU);
  float dU = emSdPolar(length(vU), emRingU(aU), emRingU(mod(aU - 0.03 + TAU, TAU)), emRingU(mod(aU + 0.03, TAU)));

  vec2 vB = qB - vec2(1.10, 0.70);
  float aB = emAngle(vB);
  float dP = emSdPolar(length(vB), emRingB(aB), emRingB(mod(aB - 0.03 + TAU, TAU)), emRingB(mod(aB + 0.03, TAU)));
  float dT = emSd(emTop(qB.x) - qB.y, qpx);
  float dB = min(dP, max(dT, qB.x - 0.80));

  vec2 vR = qR - vec2(1.85, 1.30);
  float aR = emAngle(vR);
  float dR = emSdPolar(length(vR), emRingR(aR), emRingR(mod(aR - 0.03 + TAU, TAU)), emRingR(mod(aR + 0.03, TAU)));

  // ---- ground and the warm gaps between forms -----------------------------
  vec2 vS = qB - cS;
  float angS = atan(vS.y, vS.x);
  // The cool key light swings slowly around the sphere.
  float lightA = -0.64 + 0.28 * emWave(0.0, t, 0.24, 2.0) + 0.10 * uPointer.x;
  float face = pow(max(cos(angS - lightA), 0.0), 2.1);

  vec3 col = emRgb(9.0, 9.0, 16.0);
  col += emRgb(15.0, 17.0, 22.0) * exp(-max(dB, 0.0) / 0.13) * pow(max(cos(angS - lightA - 0.29), 0.0), 1.5);
  float gapTop = exp(-(max(dU, 0.0) + max(dB, 0.0)) / 0.10)
    * smoothstep(0.12, 0.45, q.x)
    * (1.0 - smoothstep(0.90, 1.25, q.x + max(0.45 - q.y, 0.0)));
  col += emRgb(118.0, 44.0, 30.0) * gapTop * glow;
  col += emRgb(70.0, 28.0, 26.0) * exp(-(max(dB, 0.0) + max(dR, 0.0)) / 0.09) * glow;

  // ---- the swell and the sphere -------------------------------------------
  {
    float e = max(-dB, 0.0);
    // Firelight: a ridge of heat running down the valley, sharp toward the
    // sphere near the top and spreading into a long red tail lower down.
    float yy = qB.y - 0.5;
    float xc = 0.56 + 0.62 * yy - 0.12 * yy * yy
      + 0.045 * emWave(qB.y * 3.0, t, 0.33, 1.2) + 0.006 * uPointer.x;
    float dx = qB.x - xc;
    float ax = abs(dx);
    float wl = mix(0.30, 0.205, smoothstep(0.55, 0.65, qB.y)) + 0.07 * smoothstep(0.85, 1.05, qB.y);
    float hl = exp(-pow(ax / wl, mix(2.0, 3.0, smoothstep(0.55, 0.65, qB.y))));
    float y2 = qB.y - 0.85;
    float wo = max(0.2, 0.225 + 0.6 * y2 + 3.2 * y2 * abs(y2));
    float hg = exp(-pow(ax / 0.272, mix(4.0, 2.5, smoothstep(0.62, 0.75, qB.y))));
    float hr = mix(hg, 1.0 / (1.0 + dx * dx / (wo * wo)), smoothstep(0.75, 0.87, qB.y));
    float heat = dx < 0.0 ? hl : hr;
    float edgeHeat = mix(0.36, 0.6, smoothstep(0.0, 0.35, qB.x)) * exp(-e / 0.05)
      * (1.0 - smoothstep(0.45, 0.8, qB.x)) * (1.0 - smoothstep(0.5, 0.62, qB.y));
    heat += (1.0 - heat) * edgeHeat;
    // The fire breathes in slow pulses that travel down the valley.
    heat *= glow * (1.0 + 0.11 * emWave(qB.y * 5.0, t, -0.45, 0.4) + 0.04 * emWave(0.0, t, 0.37, 1.0));

    // Cool slate on the left flank, near-black toward the sphere.
    float S = 0.1
      + smoothstep(-0.1, 0.55, qB.x) * (0.75 + 0.25 * smoothstep(0.75, 1.1, qB.y))
      + 1.1 * exp(-pow((qB.y - 0.58) / 0.13, 2.0)) * smoothstep(0.55, 0.0, qB.x);
    S *= 1.0 - smoothstep(-0.05, 0.3, dx);
    vec3 dark = emRgb(15.0, 14.0, 22.0);
    vec3 base = dark + emRgb(40.0, 40.0, 52.0) * S;
    base += emRgb(0.0, 8.0, 24.0) * edgeHeat;
    // The sphere: a cool haze under its lit rim, a faint sheen on its
    // shoulder, a warm breath under the tan arc.
    base += emRgb(116.0, 124.0, 137.0) * face * exp(-pow(e / 0.17, 1.6));
    vec2 pt = (qB - vec2(1.06, 0.47)) / vec2(0.19, 0.21);
    base += emRgb(23.0, 24.0, 27.0) * exp(-dot(pt, pt));
    // Angle around the sphere, cut at its lower left so the arc from the
    // fillet up over the top is continuous.
    float deg = degrees(angS);
    if (deg > 100.0) deg -= 360.0;
    float arc = smoothstep(-200.0, -150.0, deg) * (1.0 - smoothstep(-100.0, -70.0, deg));
    base += emRgb(20.0, 17.0, 18.0) * arc * exp(-e / 0.08);

    vec3 c = mix(base, dark, heat * heat);
    c += vec3(200.0 * pow(heat, 0.85), 58.0 * pow(heat, 1.8), 0.0) / 255.0;
    c += emRgb(14.0, 23.0, 10.0) * heat * heat * smoothstep(0.78, 0.5, qB.y);

    // Rim: firelit along the top edge, tan up the left of the sphere, cool
    // around its right, dull red down the lower fillet.
    float topW = (1.0 - smoothstep(0.82, 0.98, qB.x)) * (1.0 - smoothstep(0.55, 0.62, qB.y));
    vec3 rimArc = emRgb(215.0, 160.0, 120.0);
    rimArc = mix(rimArc, emRgb(165.0, 170.0, 192.0) * (0.35 + 0.65 * face), smoothstep(-110.0, -75.0, deg));
    rimArc = mix(rimArc, emRgb(150.0, 78.0, 68.0) * 0.55, smoothstep(20.0, 50.0, deg));
    vec3 rimTop = mix(emRgb(190.0, 105.0, 110.0) * 0.75, emRgb(255.0, 178.0, 78.0), smoothstep(0.1, 0.4, qB.x));
    vec3 rimCol = mix(rimArc, rimTop, topW);
    float warmTop = smoothstep(0.25, 0.48, qB.x) * (1.0 - smoothstep(0.72, 0.92, qB.x)) * (1.0 - smoothstep(0.55, 0.62, qB.y));
    c += emRgb(255.0, 140.0, 40.0) * 0.16 * exp(-e / 0.025) * warmTop;
    float fillet = smoothstep(0.70, 0.86, qB.x) * (1.0 - smoothstep(-110.0, -75.0, deg)) * (1.0 - smoothstep(0.56, 0.64, qB.y));
    c += emRgb(150.0, 85.0, 50.0) * 0.28 * exp(-e / 0.008) * fillet;
    c = mix(c, rimCol, exp(-e / (rimW * (1.0 + 1.3 * warmTop + 0.5 * fillet))));

    col = mix(col, c, smoothstep(aa, -aa, dB));
  }

  // ---- the form hanging from the top left ---------------------------------
  {
    float e = max(-dU, 0.0);
    float xr = 0.605 - 0.25 * qU.y - 0.7 * qU.y * qU.y + 0.024 * emWave(qU.y * 4.0, t, -0.29, 2.5);
    float dx = qU.x - xr;
    float wl = 0.12 + 0.06 * smoothstep(0.15, 0.35, qU.y);
    float wr = 0.13 + 0.01 * smoothstep(0.05, 0.25, qU.y) + 0.03 * smoothstep(0.25, 0.38, qU.y);
    float heat = dx < 0.0 ? exp(-pow(-dx / wl, 2.2)) : exp(-pow(dx / wr, 3.0));
    heat *= mix(0.9, 1.0, smoothstep(0.0, 0.25, qU.y));
    heat *= glow * (1.0 + 0.11 * emWave(qU.y * 6.0, t, 0.41, 3.0) + 0.04 * emWave(0.0, t, 0.31, 2.0));

    float a = smoothstep(-0.05, 0.30, qU.y);
    float b = smoothstep(0.0, 0.42, qU.x);
    vec3 dark = emRgb(17.0, 12.0, 18.0);
    vec3 base = emRgb(9.0, 8.0, 14.0) + emRgb(52.0, 27.0, 44.0) * a * (0.75 + 0.25 * b) + emRgb(33.0, 31.0, 46.0) * b * (1.0 - a);
    base = mix(base, dark, smoothstep(0.0, 0.15, dx));
    float aUs = atan(vU.y, vU.x);
    float faceU = smoothstep(0.75, 0.2, aUs) * smoothstep(-1.6, -0.6, aUs);
    base += emRgb(84.0, 92.0, 112.0) * faceU * exp(-pow(e / 0.085, 1.2));

    vec3 c = mix(base, dark * 0.6, heat * heat);
    c += vec3(212.0 * pow(heat, 0.9), mix(48.0, 34.0, smoothstep(0.1, 0.35, qU.y)) * heat * heat, 0.0) / 255.0;
    c += emRgb(230.0, 60.0, 20.0) * 0.10 * exp(-e / 0.03) * smoothstep(0.2, 0.35, qU.x) * (1.0 - smoothstep(0.55, 0.75, qU.x));
    vec3 rimCol = mix(emRgb(255.0, 150.0, 80.0), emRgb(200.0, 135.0, 100.0), smoothstep(0.5, 0.75, qU.x))
      * smoothstep(0.05, 0.3, qU.x) * (1.0 - 0.4 * smoothstep(0.7, 0.95, qU.x));
    rimCol = mix(rimCol, emRgb(140.0, 145.0, 170.0) * 0.6, faceU);
    float under = smoothstep(0.2, 0.4, qU.x) * (1.0 - faceU) * smoothstep(0.2, 0.32, qU.y);
    c += emRgb(170.0, 95.0, 60.0) * 0.45 * exp(-e / 0.014) * under;
    c = mix(c, rimCol, exp(-e / (rimW * (1.0 + 1.2 * under))));

    col = mix(col, c, smoothstep(aa, -aa, dU));
  }

  // ---- the form at the bottom right ---------------------------------------
  {
    float e = max(-dR, 0.0);
    float hx = min(qR.x - (1.97 - 0.9 * (qR.y - 0.95)), 0.0) / 0.115;
    float heat = exp(-hx * hx) * glow * (1.0 + 0.06 * emWave(0.0, t, 0.34, 4.0));
    vec3 dark = mix(emRgb(31.0, 19.0, 31.0), emRgb(27.0, 23.0, 44.0), smoothstep(1.5, 1.72, qR.x));
    vec3 base = dark;
    float faceR = pow(max(dot(normalize(qR - vec2(1.85, 1.335)), normalize(vec2(-0.5, -0.87))), 0.0), 2.0);
    base += emRgb(100.0, 96.0, 118.0) * faceR * exp(-pow(e / 0.034, 1.2));
    vec3 c = mix(base, emRgb(20.0, 14.0, 20.0), heat * heat);
    float low = smoothstep(0.93, 1.06, qR.y);
    c += vec3(mix(195.0, 150.0, low) * pow(heat, 0.85), mix(60.0, 22.0, low) * pow(heat, 1.6), 0.0) / 255.0;
    float warm = smoothstep(1.70, 1.90, qR.x);
    c += emRgb(255.0, 140.0, 90.0) * 0.26 * exp(-e / 0.03) * warm;
    vec3 rimCol = mix(emRgb(170.0, 165.0, 190.0), emRgb(255.0, 165.0, 110.0), warm);
    rimCol = mix(emRgb(230.0, 130.0, 70.0), rimCol, smoothstep(1.46, 1.56, qR.x));
    c = mix(c, rimCol, exp(-e / rimW));
    col = mix(col, c, smoothstep(aa, -aa, dR));
  }

  return fromDisplay(col);
}
`,
};
