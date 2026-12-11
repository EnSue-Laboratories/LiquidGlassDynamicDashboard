// Dusk: translucent sheets sweeping up to the right. Deep navy, blue and
// olive drapes on the left; a black seam climbing diagonally through the
// frame; beyond it a blazing orange field under a blue-to-coral sky, a
// red-orange sheet on the right, and thin red and black ribbons sliding
// into a dark maroon fold at the bottom right. The stack sways like
// hanging fabric: one shared swing felt more by nearer sheets, each sheet
// turning slightly about its own hinge, the seam flexing and the ribbons
// fanning; the pointer adds a little parallax and a new tab sweeps the
// sheets up into place as the light spreads out from the seam.
export default {
  id: "dusk",
  name: "Dusk",
  stillTime: 0,
  fullFrame: true,
  source: `
// All geometry lives in frame pixels: X 0..2000 left to right, Y 0..1125
// top to bottom. Edges are Catmull-Rom splines through fixed knots.

// Knots every 100 px in X (0..2000).
const float S1K[21] = float[21](355., 295.8, 258.1, 235.5, 221.3, 212.5, 204.5, 196.2, 185., 170.8, 152.3, 126.9, 100., 50., -5., -60., -115., -170., -225., -280., -335.);
const float S2K[21] = float[21](594.2, 586.8, 575., 552., 528., 492., 452., 392., 352., 287.5, 229.5, 160., 85., 10., -65., -140., -215., -290., -365., -440., -515.);
const float S3K[21] = float[21](792., 775., 755., 735., 712., 672., 630., 575., 515., 455., 390., 325., 260., 195., 130., 65., 0., -65., -130., -195., -260.);
const float SKYK[21] = float[21](160., 160., 160., 160., 160., 160., 160., 160., 160., 160., 160., 158., 150., 128., 83., 48., 23., -2., -32., -57., -75.);
const float ARCK[21] = float[21](955., 900., 845., 790., 735., 680., 625., 570., 515., 460., 410., 368., 311.2, 271.5, 240., 223.5, 213.8, 216., 227., 244., 262.5);
const float FAK[21] = float[21](1360., 1300., 1240., 1180., 1120., 1060., 1000., 944., 892., 850., 811., 786., 773., 772., 795., 831., 900., 990., 1090., 1190., 1290.);
const float D1K[21] = float[21](1850., 1810., 1770., 1720., 1670., 1610., 1545., 1480., 1415., 1255., 1129., 1065., 1006., 951., 905., 858., 815., 749., 709., 678., 657.);
const float D2K[21] = float[21](1830., 1790., 1750., 1700., 1650., 1590., 1525., 1460., 1395., 1235., 1109., 1045., 986., 931., 885., 838., 800., 770., 745., 727., 720.);
// Red sheet boundary, knots every 50 px in X (0..2000).
const float RK[41] = float[41](1300., 1280., 1260., 1240., 1220., 1200., 1180., 1160., 1118., 1100., 1093., 1067.3, 1044.1, 1022.2, 1001.2, 981.2, 962.3, 944., 926.3, 909.1, 892.1, 874.9, 856.7, 837.3, 816., 792.3, 763.4, 729.5, 688., 636.5, 572.8, 494.2, 398.8, 335.3, 298.8, 277.1, 265.2, 259.5, 259.2, 263.1, 270.1);
// Seam, knots every 100 px in Y (-100..1200): left edge, black width,
// brown strip width, and the shadow ramps on its right side.
const float SGK[14] = float[14](1480., 1343., 1207., 1101., 1016., 941., 875., 815., 754., 684., 607., 513., 390., 220.);
const float SWK[14] = float[14](0., 0., 51., 59., 56., 46., 30., 12., 5., 2.5, 2.5, 13., 28., 36.);
const float STK[14] = float[14](0., 0., 0., 0., 4., 12., 18., 25., 32., 35., 38., 33., 10., 0.);
const float LRR[14] = float[14](12., 15., 45., 50., 47., 48., 38., 18., 8., 11., 8., 3., 4., 4.);
const float LGR[14] = float[14](15., 20., 46., 42., 60., 43., 36., 34., 33., 29., 18., 25., 25., 25.);
const float LBR[14] = float[14](20., 20., 26., 30., 15., 12., 5., 5., 5., 5., 5., 5., 5., 5.);
const float OGR[14] = float[14](0., 5., 18., 14., 2., 6., 0., 0., 14., 26., 38., 38., 40., 40.);

float PXR;
vec2 OFF;  // pointer parallax + entrance offset, per unit depth
vec2 SW;   // shared swing, per unit depth

// A layer's own coordinates: pushed by the shared swing and offset in
// proportion to its depth, then turned by a small angle about a hinge
// placed where it sits closest to its neighbours.
vec2 lay(vec2 P, float d, vec2 h, float a) {
  vec2 q = P - (OFF + SW) * d - h;
  float c = cos(a), s = sin(a);
  return h + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
}

// Spline lookups; beyond the end knots they continue straight, so a layer
// pushed past the frame edge keeps its slope instead of kinking.
float k21(float K[21], float x) {
  float v = x * 0.01;
  float u = clamp(v, 0.0, 19.999);
  int i = int(u);
  return crom(K[max(i - 1, 0)], K[i], K[i + 1], K[min(i + 2, 20)], u - float(i))
       + min(v, 0.0) * (K[1] - K[0]) + max(v - 20.0, 0.0) * (K[20] - K[19]);
}
float k41(float K[41], float x) {
  float v = x * 0.02;
  float u = clamp(v, 0.0, 39.999);
  int i = int(u);
  return crom(K[max(i - 1, 0)], K[i], K[i + 1], K[min(i + 2, 40)], u - float(i))
       + min(v, 0.0) * (K[1] - K[0]) + max(v - 40.0, 0.0) * (K[40] - K[39]);
}
float k14(float K[14], float y) {
  float v = y * 0.01 + 1.0;
  float u = clamp(v, 0.0, 12.999);
  int i = int(u);
  return crom(K[max(i - 1, 0)], K[i], K[i + 1], K[min(i + 2, 13)], u - float(i))
       + min(v, 0.0) * (K[1] - K[0]) + max(v - 13.0, 0.0) * (K[13] - K[12]);
}

// Signed distance (frame px) from a level-set value using its screen gradient.
float sdn(float d) {
  vec2 g = vec2(dFdx(d), dFdy(d));
  return d * PXR / max(length(g), 1e-3 * PXR);
}
float cover(float sd, float w) {
  w = max(w, 0.75 * PXR);
  return smoothstep(-w, w, sd);
}

vec3 bandU(float s, float n) {
  return vec3(251.6, 33.6, -1.4)
       + vec3(9.5, 44.3, 0.2) * n
       + vec3(-16.6, -36.5, 14.5) * (n * n)
       + vec3(9.2, 10.2, -11.8) * (n * n * n)
       + vec3(-0.8, -25.5, -9.0) * s
       + vec3(-3.6, -44.8, -15.0) * (s * n)
       + vec3(3.9, 48.7, 0.7) * (s * n * n)
       + vec3(3.8, 47.2, 19.1) * (s * s)
       + vec3(-1.2, -74.2, -0.9) * (s * s * n)
       + vec3(3.3, 63.2, 7.7) * (s * s * s);
}
vec3 bandL(float s, float n) {
  return vec3(252.1, 50.0, -1.3)
       + vec3(-7.8, -40.7, 18.4) * n
       + vec3(4.5, 43.0, -53.6) * (n * n)
       + vec3(-61.2, -23.5, 44.9) * (n * n * n)
       + vec3(21.5, -8.4, -5.5) * s
       + vec3(-72.1, 15.3, -2.9) * (s * n)
       + vec3(71.3, -12.5, -1.9) * (s * n * n)
       + vec3(-6.3, -13.7, 21.5) * (s * s)
       + vec3(81.2, 16.5, 4.1) * (s * s * n)
       + vec3(-19.5, 45.6, -17.0) * (s * s * s);
}

// Bounded drift that is exactly zero at t = 0 and averages to zero: two
// standing waves along x, out of step in time, so a boundary ripples and
// travels instead of sliding rigidly.
float flow(float x, float t, float A, float L, float T, float ph) {
  float k = 6.2832 / L;
  float w = 6.2832 / T;
  return A * (sin(w * t) * sin(k * x + ph) + 0.6 * sin(0.71 * w * t) * cos(k * x + ph));
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec2 P = frame16x9(p) * 1000.0;
  PXR = length(vec2(dFdx(P.x), dFdy(P.x)));
  // Every layer samples the frame at its own depth: the pointer gives a
  // small parallax, and on a new tab the sheets sweep up into place.
  float e = 1.0 - clamp(uIntro, 0.0, 1.0);
  e *= e;
  OFF = vec2(uPointer.x, -uPointer.y) * 12.0 + e * vec2(-80.0, 50.0);
  // The whole stack sways like hanging fabric: one swing, felt more by the
  // nearer sheets. Periods of about 8 to 14 s, zero at t = 0.
  SW = vec2(15.0 * sin(t * 0.6) + 6.0 * sin(t * 0.97), 20.0 * sin(t * 0.74) + 7.0 * sin(t * 0.45));
  vec2 Q;

  // ---- left: navy ground and three soft drapes -------------------------
  Q = lay(P, 0.2, vec2(1000.0, 0.0), 0.0);
  float pur = clamp((Q.x - 500.0) / 600.0, 0.0, 1.0) * clamp((Q.y + 50.0) / 200.0, 0.0, 1.0);
  vec3 col = mix(vec3(1., 0., 31.), vec3(15., 0., 39.), pur);

  Q = lay(P, 0.5, vec2(1150.0, 120.0), 0.028 * sin(t * 0.66));
  float yA = k21(S1K, Q.x) + flow(Q.x, t, 16.0, 1700.0, 19.0, 0.4) + 9.0 * sin(t * 0.27);
  float dA = max(Q.y - yA, 0.0);
  float xa = clamp(Q.x / 900.0, 0.0, 1.0);
  vec3 cA = vec3(mix(22., 9., xa), min(mix(14., 22., xa) + 0.06 * dA, 31.), max(mix(63., 50., xa) - 0.07 * dA, 38.));
  col = mix(col, cA, cover(sdn(Q.y - yA), 1.5));

  Q = lay(P, 0.65, vec2(1000.0, 240.0), -0.03 * sin(t * 0.58));
  float yB = k21(S2K, Q.x) + flow(Q.x, t, 22.0, 1400.0, 16.0, 1.7) + 8.0 * sin(t * 0.37);
  float dB = max(Q.y - yB, 0.0);
  float xb = smoothstep(300.0, 700.0, Q.x);
  vec3 cB = vec3(mix(27., 31., xb), mix(30., 27., xb), clamp(32. - 0.07 * dB, 18., 32.));
  col = mix(col, cB, cover(sdn(Q.y - yB), 8.0));

  Q = lay(P, 0.8, vec2(850.0, 490.0), 0.032 * sin(t * 0.71));
  float yC = k21(S3K, Q.x) + flow(Q.x, t, 26.0, 1900.0, 13.0, 2.9) + 10.0 * sin(t * 0.31);
  float dC = max(Q.y - yC, 0.0);
  vec3 cC = mix(vec3(35., 30., 12.), vec3(63., 55., 18.) * (1.0 + 0.07 * sin(t * 0.55)), smoothstep(0.0, 100.0, dC));
  cC = mix(cC, vec3(37., 34., 17.), smoothstep(100.0, 340.0, dC));
  col = mix(col, cC, cover(sdn(Q.y - yC), 12.0));

  // ---- the seam: it flexes like a held fold -----------------------------
  Q = lay(P, 1.0, vec2(450.0, 1110.0), 0.018 * sin(t * 0.52));
  float sy = (Q.y + 100.0) / 1325.0;
  float gS = k14(SGK, Q.y) + 24.0 * sin(t * 0.37) * sin(3.1416 * sy) + 11.0 * sin(t * 0.58) * sin(6.2832 * sy);
  float wS = max(k14(SWK, Q.y), 0.0) * (1.0 + 0.18 * sin(t * 0.69) * cos(5.0 * sy));
  float stw = max(k14(STK, Q.y), 0.0) * (1.0 + 0.15 * sin(t * 0.5));
  float sX = Q.x, sY = Q.y;
  // Shadow cast on the left drapes as they fall toward the seam.
  col *= mix(0.55, 1.0, smoothstep(0.0, 160.0, gS - stw - sX));
  // Brown ribbon along the seam's left side.
  vec3 cSt = vec3(k14(float[14](23.,23.,23.,23.,25.,36.,74.,122.,138.,110.,89.,69.,49.,45.), Q.y),
                  k14(float[14](17.,17.,17.,17.,17.,15.,26.,40.,41.,40.,36.,28.,27.,26.), Q.y),
                  k14(float[14](27.,27.,27.,27.,27.,30.,24.,18.,3.,6.,4.,8.,13.,13.), Q.y));
  col = mix(col, cSt, cover(sdn(sX - (gS - stw)), 1.2) * smoothstep(300.0, 420.0, Q.y));

  // ---- right: sky and the orange field --------------------------------
  Q = lay(P, 0.3, vec2(1300.0, 0.0), 0.0);
  float u = clamp((Q.y - k21(SKYK, Q.x) - 16.0 * sin(t * 0.3)) / 290.0, 0.0, 1.0);
  vec3 sky = vec3(255.0 * u, 30.0 + 36.0 * (1.0 - exp(-u / 0.17)), 77.0 - 22.0 * u * u);

  Q = lay(P, 0.55, vec2(1000.0, 410.0), -0.026 * sin(t * 0.63));
  float yArc = k21(ARCK, Q.x) + flow(Q.x, t, 20.0, 1500.0, 15.0, 0.8) + 8.0 * sin(t * 0.42);
  float dArc = sdn(Q.y - yArc);
  float da = max(dArc, 0.0);
  float oG = 88.0 + 0.06 * (P.y - 450.0) + 0.02 * (P.x - 1100.0);
  vec3 cO = vec3(mix(sky.r * 0.93, 255.0, smoothstep(0.0, 250.0, da)), max(83.0, oG),
                 54.0 * (1.0 - smoothstep(0.0, mix(150.0, 260.0, smoothstep(1000.0, 1500.0, Q.x)), da)));
  vec3 rc = mix(sky, cO, cover(dArc, 6.0));

  // Red sheet edge (needed by the glow under the faint arc).
  vec2 QR = lay(P, 0.85, vec2(600.0, 1050.0), -0.03 * sin(t * 0.63) + 0.01 * sin(t * 0.41));
  Q = QR;
  float yR = k41(RK, Q.x - 18.0 * sin(t * 0.34)) + flow(Q.x, t, 18.0, 1300.0, 18.0, 1.1);
  float sdR = sdn(Q.y - yR);

  // A faint arc of lighter sheet, glowing yellow where it meets the red.
  Q = lay(P, 0.7, vec2(900.0, 850.0), 0.025 * sin(t * 0.77));
  float yFa = k21(FAK, Q.x) + 14.0 * sin(t * 0.52) + flow(Q.x, t, 10.0, 1200.0, 11.0, 2.2);
  float dFa = sdn(Q.y - yFa);
  float v = clamp(max(dFa, 0.0) / (max(dFa, 0.0) + max(-sdR, 0.0) + 1.0), 0.0, 1.0);
  rc.g += 28.0 * (1.0 + 0.18 * sin(t * 0.6)) * pow(v, 1.5) * step(0.0, dFa)
        * smoothstep(1500.0, 1250.0, Q.x) * smoothstep(650.0, 900.0, Q.x);
  rc.g -= 6.0 * exp(-dFa * dFa / 20.0) * smoothstep(1350.0, 1200.0, Q.x);

  // ---- red sheet: crisp edge, warmer and a touch violet along its top --
  Q = QR;
  float topR = exp(-max(Q.y - yR, 0.0) / 45.0) * smoothstep(1600.0, 1750.0, Q.x);
  vec3 cR = vec3(255.0, clamp(38.0 + 0.055 * (Q.x - 1600.0) + 0.012 * (Q.y - 300.0) - 10.0 * topR, 28.0, 64.0),
                 16.0 * smoothstep(1300.0, 1000.0, Q.x) + 22.0 * topR);
  // Three straight ribbons cross it: a thin red line, a faint light line and
  // a dark line. Each slides and tilts on its own; the bands between them
  // carry colour fields cubic in (along, across).
  Q = lay(P, 1.2, vec2(500.0, 1110.0), 0.02 * sin(t * 0.69));
  float yLr = 1024.0 - 0.413 * (Q.x - 700.0) + 12.0 * sin(t * 0.6) + 7.0 * sin(t * 0.39) * (Q.x - 1300.0) / 700.0;
  float yLl = 1040.0 - 0.535 * (Q.x - 1000.0) - 9.0 * sin(t * 0.48) + 6.0 * sin(t * 0.29) * (Q.x - 1400.0) / 600.0;
  float yLk = 599.0 + 0.475 * (2000.0 - Q.x) + 10.0 * sin(t * 0.43) - 6.0 * sin(t * 0.26) * (Q.x - 1500.0) / 500.0;
  float sU = (clamp(Q.x, 560.0, 2000.0) - 1400.0) / 600.0;
  float sL = (clamp(Q.x, 900.0, 2000.0) - 1400.0) / 600.0;
  vec3 cU = bandU(sU, clamp((Q.y - yLr) / max(yLl - yLr, 4.0), 0.0, 1.0));
  vec3 cL = bandL(sL, clamp((Q.y - yLl) / max(yLk - yLl, 4.0), 0.0, 1.0));
  vec3 cK = mix(cR, vec3(195.0, 14.0, 16.0), smoothstep(1700.0, 1550.0, Q.x));
  float dLr = sdn(Q.y - yLr), dLl = sdn(Q.y - yLl), dLk = sdn(Q.y - yLk);
  vec3 band = mix(cU, cL, cover(dLl, 1.5));
  band = mix(band, cK, cover(dLk, 1.0));
  cR = mix(cR, band, cover(dLr, 1.5));
  float inR = cover(sdR, 1.4);
  rc = mix(rc, cR, inR);
  float inR2 = cover(sdR + 4.0, 2.0);
  rc.gb *= 1.0 - 0.7 * exp(-dLr * dLr / 18.0) * inR2;
  rc.g += 10.0 * exp(-dLl * dLl / 4.0) * smoothstep(900.0, 1000.0, Q.x) * smoothstep(1900.0, 1750.0, Q.x) * inR;
  rc = mix(rc, vec3(mix(195.0, 5.0, clamp((Q.x - 1550.0) / 450.0, 0.0, 1.0)), 3.0, 5.0), 0.95 * exp(-dLk * dLk / 14.0) * inR);

  // ---- a dim lens on the right, then the maroon fold with a lit lip ---
  vec2 Q1 = lay(P, 1.0, vec2(1100.0, 1045.0), -0.03 * sin(t * 0.56));
  Q = Q1;
  float y1 = k21(D1K, Q.x) + flow(Q.x, t, 12.0, 1100.0, 17.0, 0.5);
  float t1 = Q.y - y1;
  Q = lay(P, 1.3, vec2(1100.0, 1045.0), -0.026 * sin(t * 0.61));
  float y2 = k21(D2K, Q.x) + flow(Q.x, t, 16.0, 1600.0, 21.0, 2.0) + 6.0 * sin(t * 0.33);
  t1 = clamp(t1 / max(y2 - y1, 1.0), 0.0, 1.0);
  rc *= 1.0 - cover(sdn(Q1.y - y1), 1.0) * (0.3 + 0.3 * t1);
  float s2 = sdn(Q.y - y2);
  rc *= 1.0 - 0.3 * exp(min(s2, 0.0) / 14.0) * smoothstep(1300.0, 1450.0, Q.x) * smoothstep(1800.0, 1650.0, Q.x);
  vec3 cM = vec3(27., 6., 4.);
  cM = mix(cM, vec3(49., 10., 8.), smoothstep(45.0, 30.0, s2) * smoothstep(1500.0, 1350.0, Q.x));
  cM = mix(cM, vec3(18., 2., 5.), smoothstep(1020.0, 1110.0, Q.y) * smoothstep(1750.0, 1500.0, Q.x));
  rc = mix(rc, cM, cover(s2, 1.0));

  // ---- seam shadow on the right: red leads, green lags; on a new tab the
  // light spreads out from the seam.
  float tR = max(sX - gS - wS, 0.0);
  float grow = 1.0 + 3.0 * e;
  float lr = max(k14(LRR, sY), 2.0) * grow;
  float lg = max(k14(LGR, sY), 2.0) * grow;
  float og = max(k14(OGR, sY), 0.0);
  float lb = max(k14(LBR, sY), 2.0) * grow;
  vec3 sh = vec3(1.0 - exp(-tR / lr), 1.0 - exp(-max(tR - og, 0.0) / lg), 1.0 - exp(-tR / lb));
  rc *= sh;

  col = mix(col, rc, cover(sdn(sX - gS), 1.0));
  col *= 1.0 - 0.5 * e;
  return fromDisplay(clamp(col / 255.0, 0.0, 1.0));
}
`,
};
