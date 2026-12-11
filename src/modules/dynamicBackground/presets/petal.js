// Petal: soft translucent petals on black. A dark red band drapes across
// the top with a pale rim along its lower edge; a large crimson petal fills
// the right with a tan lobe tucked in its upper corner and a darker fold
// through its middle; a pink blob enters from the left; a smoky hill and a
// pink ribbon sit along the bottom. Every edge is a spline, and each petal is
// coloured from its depth below its own rim and from where it sits, so the
// rims glow and fade inward. In motion the whole stack sways together,
// nearer petals further, while each petal swings gently about the point
// where it meets its neighbour, its rim undulates like a soft fabric hem and
// the light slides along it, so the overlaps shift as the layers move.
export default {
  id: "petal",
  name: "Petal",
  stillTime: 0,
  fullFrame: true,
  source: `
// Geometry is laid out in frame pixels: x 0..2000, y 0..1125 (top down).

// A, the top band: lower edge y(x), x from -150 every 50.
const float KA[47] = float[47](
  114.4, 136.2, 157.9, 179.7, 199.0, 210.8, 217.9, 223.7, 230.1, 239.9, 259.1, 309.1, 381.0,
  418.9, 439.5, 447.2, 448.6, 451.4, 462.7, 483.4, 509.7, 539.6, 570.8, 601.2, 628.7, 652.6,
  671.6, 683.9, 688.8, 686.9, 679.9, 669.9, 658.3, 647.6, 638.6, 630.4, 622.8, 616.1, 611.1,
  608.1, 607.4, 609.3, 614.7, 623.0, 632.3, 641.7, 651.0
);
// B, the big right petal: left edge in a frame turned 45 degrees, v(u), u from 350 every 40.
const float KB[53] = float[53](
  -560.7, -543.0, -525.3, -507.7, -488.6, -470.6, -456.9, -446.1, -438.0, -432.0, -429.8,
  -432.3, -437.7, -443.2, -444.7, -440.0, -424.5, -395.2, -364.1, -334.2, -305.4, -282.1,
  -261.1, -244.6, -232.4, -224.3, -220.2, -219.9, -224.8, -232.8, -243.0, -255.3, -270.0,
  -286.6, -305.8, -327.3, -351.2, -379.1, -408.2, -437.0, -463.3, -486.6, -507.0, -524.0,
  -537.4, -546.2, -554.7, -565.3, -575.8, -586.3, -596.8, -607.4, -617.9
);
// B1, the tan lobe inside B: lower edge y(x), x from 950 every 50.
const float KB1[25] = float[25](
  -78.0, -54.0, -30.0, -6.0, 17.6, 49.7, 97.2, 154.3, 208.1, 249.9, 284.0, 313.2, 337.8, 357.7,
  372.0, 380.1, 380.5, 375.4, 367.9, 354.9, 336.5, 315.4, 293.8, 272.1, 250.5
);
// C, the left blob: radius about (0, 700) per angle, from -110 degrees every 5.
const float KC[49] = float[49](
  560.0, 550.0, 540.0, 530.0, 520.0, 510.0, 500.0, 490.0, 480.0, 470.0, 460.0, 450.0, 440.0,
  430.0, 420.0, 409.0, 398.0, 384.0, 381.0, 380.9, 385.7, 393.6, 404.2, 415.9, 427.6, 437.8,
  444.6, 446.9, 444.8, 435.7, 420.9, 402.8, 384.2, 365.9, 349.8, 336.6, 326.2, 319.3, 315.6,
  315.3, 318.8, 322.0, 326.0, 331.0, 336.0, 343.0, 350.0, 357.5, 365.0
);
// D, the hill: radius about (650, 1300) per angle, from 0 degrees every 5.
const float KD[38] = float[38](
  397.8, 407.8, 417.7, 427.7, 440.3, 458.0, 480.4, 498.8, 513.8, 526.1, 533.1, 537.5, 541.6,
  550.3, 570.8, 600.7, 622.4, 621.7, 609.7, 594.3, 578.4, 563.5, 550.6, 540.0, 532.7, 527.2,
  523.8, 523.1, 527.1, 538.1, 557.9, 588.7, 631.3, 676.7, 752.2, 841.1, 957.2, 1077.0
);
// E, the front ribbon: upper edge y(x), x from 150 every 50.
const float KE[30] = float[30](
  650.0, 705.0, 760.0, 815.0, 872.0, 918.9, 927.2, 928.0, 925.5, 921.2, 917.9, 917.0, 921.9,
  939.1, 996.1, 1052.6, 1068.1, 1073.2, 1074.1, 1073.4, 1075.1, 1077.7, 1081.1, 1087.9, 1099.1,
  1115.9, 1137.0, 1162.0, 1190.0, 1218.0
);

// Colour fields, in display RGB. Each region is a quartic in position plus,
// for every rim that lights it, glow terms exp(-depth / width) whose
// strength and tint vary along that rim (a quartic in the position along the
// edge, kept within the stretch of rim the region actually has) with a small
// planar tilt.
const vec3 CO[290] = vec3[290](
  vec3(.6520,.1404,.1021), vec3(-.3081,-.0936,-.1167), vec3(.3075,.1533,.1502),
  vec3(-.2959,-.0129,.1811), vec3(.0503,-.4514,-.3651), vec3(-.5842,.1852,.1648),
  vec3(-.0931,.0257,-.2074), vec3(-.4505,-.0729,-.0817), vec3(.2094,-.2139,-.1078),
  vec3(.1923,.0778,.0733), vec3(-.3201,-.0025,.0117), vec3(.2370,.0588,-.0684),
  vec3(.1880,.0684,-.1626), vec3(-.3980,.0586,-.0391), vec3(.4628,-.0928,-.0164),
  vec3(.0625,.1865,.1545), vec3(.0236,.0034,.0558), vec3(-.0074,-.0597,-.0844),
  vec3(-.0425,.0434,.0266), vec3(-.0216,-.0583,-.0673), vec3(-.0002,-.0461,-.0012),
  vec3(.0541,.0123,.0160), vec3(.0569,.1154,.1592), vec3(.0666,.0210,-.0237),
  vec3(-.0420,-.0772,-.0245), vec3(.0251,.0105,-.0329), vec3(-.0765,-.0306,-.0399),
  vec3(.0311,-.0155,-.0588), vec3(-.0161,.1028,.1075), vec3(.2984,.1284,.0861),
  vec3(-.1752,.0447,-.0137), vec3(-.2646,-.2652,-.1323), vec3(.4655,-.1150,.0710),
  vec3(-.5868,-.0615,-.1294), vec3(.0315,-.0488,.0073), vec3(.0302,.0843,-.0823),
  vec3(.4631,.1072,.1164), vec3(.1383,.0050,-.0077), vec3(.5323,.3499,.1841),
  vec3(.1000,.0713,.1201), vec3(.0313,-.0006,.0457), vec3(.0442,.2043,.0850),
  vec3(.7649,.1917,.1549), vec3(-.1339,-.0865,-.0542), vec3(.0267,-.0128,.0190),
  vec3(-.0254,.0066,-.0179), vec3(-.0715,.0238,-.0134), vec3(-.0986,.0641,-.0146),
  vec3(-.1076,.0527,-.0252), vec3(.0748,.0174,.0279), vec3(.1039,.0228,.0177),
  vec3(.0936,.0524,.0413), vec3(.0022,.0571,.0152), vec3(-.0236,.0732,.0018),
  vec3(-.0079,-.0330,-.0109), vec3(-.0304,-.0237,-.0095), vec3(-.1392,-.0038,-.0281),
  vec3(-.0602,-.0778,-.0152), vec3(-.1301,.0139,-.0276), vec3(.1247,-.0123,.0226),
  vec3(.0086,.0176,-.0007), vec3(-.0936,-.0496,-.0221), vec3(-.1417,-.0746,-.0413),
  vec3(-.1758,-.0457,-.0432), vec3(.0298,.0128,.0086), vec3(-.0364,-.0261,-.0135),
  vec3(.1417,.0204,.0240), vec3(-.0032,.0360,.0055), vec3(-.1204,-.0442,-.0409),
  vec3(.5100,.3363,.1900), vec3(-.0654,-.0870,-.0468), vec3(.1083,.0986,.0557),
  vec3(.0818,-.1209,-.0401), vec3(.0087,.0050,-.0061), vec3(-.2252,-.2544,-.1075),
  vec3(-.0173,.0306,.0070), vec3(.3377,.2265,.1482), vec3(-.1233,-.0091,-.0253),
  vec3(.2652,.1751,.1128), vec3(.0333,.0512,.0209), vec3(.0683,.0662,.0351),
  vec3(.4108,.4736,.2793), vec3(-.0999,-.0780,-.0375), vec3(.1077,.1688,.0771),
  vec3(.0731,.0605,.0454), vec3(-.0626,-.0546,-.0350), vec3(-.0351,-.0395,-.0253),
  vec3(-.0480,-.0272,-.0117), vec3(.0051,-.0001,-.0012), vec3(-.0655,-.0565,-.0367),
  vec3(.0622,.0498,.0363), vec3(.0381,.0254,.0212), vec3(-.0087,.0034,.0006),
  vec3(-.0167,-.0083,-.0035), vec3(-.0123,.0063,.0091), vec3(-.0040,.0041,.0036),
  vec3(-.0127,.0007,-.0013), vec3(.0821,.0596,.0426), vec3(.5634,.0551,.0937),
  vec3(-.3116,-.1297,-.0555), vec3(.3556,.1639,.0412), vec3(.0305,.1877,.0673),
  vec3(.0635,-.3862,-.0718), vec3(-.0318,.0675,-.0551), vec3(.0464,-.2104,-.0448),
  vec3(-.2745,.3752,.2492), vec3(.1487,.0245,.0174), vec3(-.0308,-.0041,-.0211),
  vec3(-.1209,.1181,-.0225), vec3(-.0271,-.1422,-.2031), vec3(-.0113,-.1091,.0710),
  vec3(-.0590,.0726,.0057), vec3(.0691,-.0398,.0198), vec3(.0804,.1630,.2555),
  vec3(-.0397,-.0829,-.1267), vec3(-.0023,.0150,-.0337), vec3(.0105,.0190,.0411),
  vec3(-.0171,-.0202,-.0440), vec3(-.0637,-.1127,-.2036), vec3(.0173,.0047,.0617),
  vec3(.0127,.1308,.0377), vec3(.0248,-.0836,-.0276), vec3(.0141,.0358,-.0273),
  vec3(.0268,-.0164,.0501), vec3(.0053,.0146,-.0271), vec3(.0219,-.1235,-.0601),
  vec3(.0087,.0232,.0404), vec3(-.0152,.0152,-.0021), vec3(-.0050,-.0125,-.0194),
  vec3(.0174,-.0067,.0347), vec3(-.0434,.0078,-.0288), vec3(.0011,.0162,.0150),
  vec3(-.0056,-.0111,-.0182), vec3(-.0011,-.0047,.0055), vec3(-.0324,-.0039,-.0230),
  vec3(-.0179,.0112,-.0214), vec3(.0202,-.0145,.0305), vec3(-.0526,-.0180,-.0375),
  vec3(-.0191,.0380,.0105), vec3(-.0192,.0096,-.0210), vec3(.0038,-.0395,-.0531),
  vec3(.3651,.0855,.1644), vec3(.1117,.0487,.0861), vec3(-.4311,-.1554,-.2424),
  vec3(.1834,.0381,.0559), vec3(.3068,-.0134,.0047), vec3(.3245,.1324,.1805),
  vec3(.0225,.0596,.0846), vec3(-.0284,.0563,.0808), vec3(.1008,.0771,.0937),
  vec3(.0735,-.0240,-.0407), vec3(.0824,.0156,.0293), vec3(-.0585,-.0368,-.0448),
  vec3(-.2815,-.0408,-.0360), vec3(-.4320,-.0528,-.0540), vec3(-.1832,-.0133,-.0018),
  vec3(.0102,-.0023,-.0056), vec3(.0278,.0020,-.0010), vec3(.0291,-.0021,-.0012),
  vec3(.0437,.0197,.0235), vec3(.0370,.0078,.0085), vec3(-.0155,.0125,.0146),
  vec3(-.0036,.0020,.0092), vec3(.0245,.0032,.0025), vec3(.0035,-.0078,-.0078),
  vec3(-.0142,-.0067,-.0061), vec3(-.0561,-.0106,-.0098), vec3(-.0254,.0025,.0051),
  vec3(-.0270,.0051,.0048), vec3(-.0172,-.0029,-.0034), vec3(.1599,.0777,.1046),
  vec3(-.0669,-.0413,-.0225), vec3(-.2921,-.1075,-.1720), vec3(.5926,.1930,.4162),
  vec3(.3541,.1278,.1848), vec3(.3359,.2261,.1929), vec3(.1902,.0120,.2020),
  vec3(-.5148,-.4360,-.3735), vec3(.3149,.2589,.0668), vec3(-.1448,-.2377,-.0412),
  vec3(-.0145,-.0656,-.0236), vec3(-.3400,-.3598,-.4166), vec3(.0322,.1803,-.0231),
  vec3(.2244,.2312,.1622), vec3(-.2015,-.0692,-.0316), vec3(.2792,.3528,.2499),
  vec3(-.0714,-.1301,-.0736), vec3(-.0485,-.0348,-.0115), vec3(.1279,.1109,.1044),
  vec3(.0064,-.0536,-.0482), vec3(.1497,.2461,.1483), vec3(-.0530,-.0976,-.0485),
  vec3(-.0374,.0405,.0653), vec3(-.2649,-.2644,-.1746), vec3(-.1355,-.1702,-.1674),
  vec3(.0478,-.0287,-.0307), vec3(-.1104,-.0644,-.0592), vec3(.0442,.0327,.0295),
  vec3(.0507,.0354,.0370), vec3(.0467,.0175,-.0030), vec3(.1572,.0987,.0892),
  vec3(.0013,.0073,.0131), vec3(.0790,.0725,.0740), vec3(-.1126,-.1000,-.0737),
  vec3(-.0236,-.0194,-.0500), vec3(.1479,.0870,.0811), vec3(.0380,.0312,.0314),
  vec3(-.0014,.0224,.0154), vec3(.0494,.0581,.0495), vec3(.0420,.0430,.0309),
  vec3(.0223,.0224,.0232), vec3(-.0086,-.0364,-.0187), vec3(-.0068,.0198,.0107),
  vec3(-.0007,-.0096,-.0032), vec3(-.0522,-.0659,-.0464), vec3(-.2249,-.1269,-.1340),
  vec3(-.1280,-.0687,-.0735), vec3(-.0547,-.0507,-.0543), vec3(.0088,.0058,-.0007),
  vec3(.0418,.0138,-.0087), vec3(-.1035,-.0551,-.0597), vec3(.0701,.0837,.0582),
  vec3(-.0240,-.0387,-.0428), vec3(.0690,.0618,.0419), vec3(.0071,-.0047,.0060),
  vec3(.6713,.1906,.3328), vec3(.1417,.0476,.0866), vec3(-.3155,-.1499,-.2105),
  vec3(-.0691,-.0410,-.1179), vec3(.1331,.0057,-.0336), vec3(-.1225,-.0514,-.0898),
  vec3(-.2384,-.0938,-.0876), vec3(.1765,.1586,.4085), vec3(-.1449,-.0905,-.1323),
  vec3(.0380,.0536,.0581), vec3(.1344,-.0058,-.1148), vec3(.2134,.1218,.1450),
  vec3(-.0932,-.0384,.0351), vec3(.0545,.0322,.0608), vec3(.0070,.0066,.0422),
  vec3(.0251,.0024,-.0279), vec3(.0150,.0097,.0197), vec3(.0037,-.0018,-.0193),
  vec3(-.0016,.0048,.0214), vec3(-.0096,-.0076,-.0232), vec3(.0014,-.0034,-.0158),
  vec3(.0065,.0025,-.0146), vec3(.0478,.0067,-.0397), vec3(.0289,.0120,.0029),
  vec3(.0630,.0198,-.0086), vec3(.0304,.0185,.0397), vec3(.0585,.0183,-.0004),
  vec3(-.0307,-.0126,-.0073), vec3(.0178,.0127,.0150), vec3(.0287,.0189,.0242),
  vec3(-.0470,-.0285,-.0386), vec3(.0569,.0298,.0504), vec3(.0251,.0087,.0095),
  vec3(.0011,.0003,.0029), vec3(-.0243,-.0139,-.0196), vec3(.0110,.0090,.0283),
  vec3(.0232,.0184,.0704), vec3(-.0329,-.0146,-.0242), vec3(-.0732,-.0348,-.0236),
  vec3(.1674,.0740,.0906), vec3(-.1382,-.0646,-.1003), vec3(-.0210,-.0064,.0099),
  vec3(-.0225,-.0045,.0109), vec3(.6440,.1251,.2867), vec3(-.0525,-.0444,-.0539),
  vec3(.0924,.0247,.0520), vec3(-.0084,.0058,.0039), vec3(.0154,-.0030,.0020),
  vec3(-.0383,-.0125,-.0193), vec3(.0011,.0033,.0013), vec3(-.0163,-.0052,-.0122),
  vec3(.0227,.0067,.0116), vec3(.0009,.0015,-.0020), vec3(-.0118,-.0041,-.0093),
  vec3(.0116,.0052,.0070), vec3(-.0151,-.0053,-.0101), vec3(.0027,.0002,.0023),
  vec3(-.0071,-.0018,-.0038), vec3(.1111,.0066,.0373), vec3(-.0301,-.0090,-.0169),
  vec3(-.0256,.0027,.0005), vec3(-.0190,.0001,-.0049), vec3(-.0133,-.0019,-.0099),
  vec3(-.0244,-.0062,-.0126), vec3(.0843,.0241,.0389)
);

const int BA_NXY = 0;
const int O_A = 0;
const vec4 BOX_A = vec4(700.0, 300.0, 700.0, 300.0);
const vec2 SR_A_0 = vec2(21.5, 1013.4);
const int O_BA = 29;
const vec4 BOX_BA = vec4(1400.0, 300.0, 700.0, 330.0);
const vec2 SR_BA_0 = vec2(511.9, 1163.2);
const vec2 SR_BA_1 = vec2(1050.5, 1980.5);
const vec2 SR_BA_2 = vec2(1122.5, 1980.5);
const int O_B1 = 69;
const vec4 BOX_B1 = vec4(1600.0, 180.0, 450.0, 200.0);
const vec2 SR_B1_0 = vec2(1141.5, 1981.5);
const int O_Bw = 98;
const vec4 BOX_Bw = vec4(1500.0, 850.0, 500.0, 280.0);
const vec2 SR_Bw_0 = vec2(1194.3, 2117.9);
const vec2 SR_Bw_1 = vec2(1053.8, 1980.5);
const int O_C = 141;
const vec4 BOX_C = vec4(200.0, 700.0, 220.0, 330.0);
const vec2 SR_C_0 = vec2(-24.3, 87.0);
const int O_Dh = 170;
const vec4 BOX_Dh = vec4(750.0, 850.0, 320.0, 200.0);
const vec2 SR_Dh_0 = vec2(30.8, 122.9);
const vec2 SR_Dh_1 = vec2(360.5, 1050.2);
const int O_DE = 225;
const vec4 BOX_DE = vec4(550.0, 1000.0, 520.0, 150.0);
const vec2 SR_DE_0 = vec2(24.2, 164.2);
const vec2 SR_DE_1 = vec2(355.5, 1049.5);
const int O_E = 268;
const vec4 BOX_E = vec4(1250.0, 1100.0, 250.0, 60.0);
const vec2 SR_E_0 = vec2(1073.5, 1406.5);

// Bounded drift that is exactly zero at t = 0.
float osc(float t, float period, float phase) {
  return sin(TAU * t / period + phase) - sin(phase);
}

// Two travelling waves along a curve's knots: (amp, wavenumber per knot) x2
// in a, (angular speed, phase) x2 in w. Zero at t = 0.
vec4 drift(vec4 j, vec4 a, vec4 w, float t) {
  vec4 p1 = a.y * j + w.y;
  vec4 p2 = -a.w * j + w.w;
  return a.x * (sin(w.x * t + p1) - sin(p1)) + a.z * (sin(w.z * t + p2) - sin(p2));
}

// Catmull-Rom value and slope (per knot step) between k.y and k.z.
vec2 crd(vec4 k, float f) {
  float c1 = k.z - k.x;
  float c2 = 2.0 * k.x - 5.0 * k.y + 4.0 * k.z - k.w;
  float c3 = 3.0 * (k.y - k.z) + k.w - k.x;
  return vec2(k.y + 0.5 * f * (c1 + f * (c2 + f * c3)), 0.5 * (c1 + f * (2.0 * c2 + 3.0 * f * c3)));
}

vec2 ka(float s, vec4 a, vec4 w, float t) {
  s = (s - (-150.0)) / 50.0;
  float c = clamp(s, 0.0, 46.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KA[max(i - 1, 0)], KA[i], KA[i + 1], KA[min(i + 2, 46)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 50.0);
}
vec2 kb(float s, vec4 a, vec4 w, float t) {
  s = (s - (350.0)) / 40.0;
  float c = clamp(s, 0.0, 52.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KB[max(i - 1, 0)], KB[i], KB[i + 1], KB[min(i + 2, 52)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 40.0);
}
vec2 kb1(float s, vec4 a, vec4 w, float t) {
  s = (s - (950.0)) / 50.0;
  float c = clamp(s, 0.0, 24.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KB1[max(i - 1, 0)], KB1[i], KB1[i + 1], KB1[min(i + 2, 24)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 50.0);
}
vec2 kc(float s, vec4 a, vec4 w, float t) {
  s = (s - (-110.0)) / 5.0;
  float c = clamp(s, 0.0, 48.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KC[max(i - 1, 0)], KC[i], KC[i + 1], KC[min(i + 2, 48)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 5.0);
}
vec2 kd(float s, vec4 a, vec4 w, float t) {
  s = (s - (0.0)) / 5.0;
  float c = clamp(s, 0.0, 37.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KD[max(i - 1, 0)], KD[i], KD[i + 1], KD[min(i + 2, 37)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 5.0);
}
vec2 ke(float s, vec4 a, vec4 w, float t) {
  s = (s - (150.0)) / 50.0;
  float c = clamp(s, 0.0, 29.0 - 0.001);
  int i = int(c);
  vec4 k = vec4(KE[max(i - 1, 0)], KE[i], KE[i + 1], KE[min(i + 2, 29)]);
  if (a.x != 0.0) k += drift(float(i) + vec4(-1.0, 0.0, 1.0, 2.0), a, w, t);
  vec2 r = crd(k, c - float(i));
  return vec2(r.x + r.y * (s - c), r.y / 50.0);
}

// Position along a rim, normalised to -1..1 over the stretch that exists.
float along(float s, vec2 r) {
  return clamp((s - r.x) / (r.y - r.x) * 2.0 - 1.0, -1.0, 1.0);
}

// n glow terms (strength e[k], position along its rim s[k]); nxy planar
// terms per glow (2 or 5).
vec3 model(int o, int n, int nxy, vec4 box, vec2 P, float e[5], float s[5]) {
  // Kept inside the frame the colours were laid out on.
  vec2 X = (clamp(P, vec2(2.0), vec2(1998.0, 1123.0)) - box.xy) / box.zw;
  float x2 = X.x * X.x;
  float y2 = X.y * X.y;
  float xy = X.x * X.y;
  float T[15] = float[15](
    1.0, X.x, X.y, x2, xy, y2,
    x2 * X.x, x2 * X.y, xy * X.y, y2 * X.y,
    x2 * x2, x2 * xy, x2 * y2, xy * y2, y2 * y2);
  vec3 c = vec3(0.0);
  for (int i = 0; i < 15; i++) c += CO[o + i] * T[i];
  int j = o + 15;
  for (int k = 0; k < 5; k++) {
    if (k >= n) break;
    float q = s[k];
    vec3 m = CO[j] + q * (CO[j + 1] + q * (CO[j + 2] + q * (CO[j + 3] + q * CO[j + 4])));
    for (int i = 0; i < 5; i++) {
      if (i >= nxy) break;
      m += CO[j + 5 + i] * T[i + 1];
    }
    c += m * e[k];
    j += 5 + nxy;
  }
  return clamp(c, 0.0, 1.0);
}

// Signed distance to each petal's resting edge (positive inside) and its
// gradient. A region's colour was laid out against these resting edges, so
// when an edge ripples or slides relative to the surface it lights, the
// colour lookup near it follows along (body and rim always agree on depth),
// and lookups never wander onto ground a region did not have.
const vec4 Z4 = vec4(0.0);
vec3 restA(vec2 Q) {
  vec2 c = ka(Q.x, Z4, Z4, 0.0);
  float k = inversesqrt(1.0 + c.y * c.y);
  return vec3((c.x - Q.y) * k, vec2(c.y, -1.0) * k);
}
vec3 restB(vec2 Q) {
  vec2 c = kb((Q.x + Q.y) * 0.70710678, Z4, Z4, 0.0);
  float k = inversesqrt(1.0 + c.y * c.y);
  return vec3((c.x - (Q.y - Q.x) * 0.70710678) * k, vec2(c.y + 1.0, c.y - 1.0) * 0.70710678 * k);
}
vec3 restB1(vec2 Q) {
  vec2 c = kb1(Q.x, Z4, Z4, 0.0);
  float k = inversesqrt(1.0 + c.y * c.y);
  return vec3((c.x - Q.y) * k, vec2(c.y, -1.0) * k);
}
vec3 restPolar(vec2 Q, vec2 o, float r) {
  vec2 v = Q - o;
  float l = max(length(v), 1.0);
  return vec3(r - l, -v / l);
}
vec3 restC(vec2 Q) {
  vec2 v = Q - vec2(0.0, 700.0);
  return restPolar(Q, vec2(0.0, 700.0), kc(degrees(atan(-v.y, v.x)), Z4, Z4, 0.0).x);
}
vec3 restD(vec2 Q) {
  vec2 v = Q - vec2(650.0, 1300.0);
  float th = degrees(atan(-v.y, v.x));
  th += th < -90.0 ? 360.0 : 0.0;
  return restPolar(Q, vec2(650.0, 1300.0), kd(th, Z4, Z4, 0.0).x);
}
vec3 restE(vec2 Q) {
  vec2 c = ke(Q.x, Z4, Z4, 0.0);
  float k = inversesqrt(1.0 + c.y * c.y);
  return vec3((Q.y - c.x) * k, vec2(-c.y, 1.0) * k);
}
vec2 follow(vec2 Q, vec3 r, float d) {
  return Q - r.yz * (r.x - max(d, 1.5)) * exp(-max(d, 0.0) / 120.0);
}
vec2 keepOut(vec2 Q, vec3 r) {
  return Q - r.yz * max(1.5 + r.x, 0.0);
}

// Rim glow profile, tapered to nothing a few widths in.
float glow(float d, float w) {
  d = max(d, 0.0);
  return exp(-d / w) * smoothstep(4.0 * w, 2.5 * w, d);
}

float cover(float d, float w) {
  return clamp(d / w + 0.5, 0.0, 1.0);
}

vec3 scene(vec2 uv, vec2 p, float t) {
  vec2 P = frame16x9(p) * 1000.0;
  float px = max(fwidth(P.x), fwidth(P.y));
  float ein = 1.0 - pow(1.0 - clamp(uIntro, 0.0, 1.0), 3.0);
  float late = 1.0 - ein;
  vec2 ptr = vec2(uPointer.x, -uPointer.y);

  // One shared sway carries every petal, nearer ones further, so the stack
  // reads with depth; each petal also swings a little about a hinge where it
  // meets its neighbour (far ends travel, joins stay put) and drifts slowly
  // on its own. Front layers lean more with the pointer and arrive from
  // further away on a new tab.
  vec2 sw = vec2(sin(TAU * t / 10.4), 0.6 * sin(TAU * t / 8.6));
  vec2 oA = sw * 6.0 + vec2(8.0 * osc(t, 23.0, 0.4), 6.0 * osc(t, 17.0, 1.9)) + ptr * 3.0 + late * vec2(-18.0, -26.0);
  vec2 oB = sw * 8.5 + vec2(7.0 * osc(t, 19.0, 2.2), 6.0 * osc(t, 25.0, 0.3)) + ptr * 5.0 + late * vec2(26.0, -14.0);
  vec2 oC = sw * 11.0 + vec2(8.0 * osc(t, 14.0, 1.1), 7.0 * osc(t, 21.0, 2.8)) + ptr * 8.0 + late * vec2(-30.0, 8.0);
  vec2 oE = sw * 13.0 + vec2(9.0 * osc(t, 18.0, 2.0), 5.0 * osc(t, 13.0, 0.9)) + ptr * 10.0 + late * vec2(20.0, 30.0);
  vec2 oD = sw * 15.0 + vec2(9.0 * osc(t, 16.0, 0.7), 6.0 * osc(t, 12.0, 2.4)) + ptr * 12.0 + late * vec2(-8.0, 34.0);
  mat2 swA = rot(0.018 * sin(TAU * t / 11.3) - late * 0.03);
  mat2 swB = rot(0.014 * sin(TAU * t / 9.1));
  mat2 swC = rot(0.024 * sin(TAU * t / 8.3) + late * 0.04);
  mat2 swD = rot(0.019 * sin(TAU * t / 12.1));
  mat2 swE = rot(0.014 * sin(TAU * t / 9.7) - late * 0.02);

  // Light travelling along each rim (only the rim tint's position along its
  // edge slides; bodies stay attached to their petals), and slow breathing
  // of the glow depths. Glows start tight on a new tab.
  vec2 lA = vec2(45.0 * osc(t, 13.0, 0.6), 0.0) + ptr * 10.0;
  vec2 lB = vec2(30.0 * osc(t, 15.0, 2.5), 30.0 * osc(t, 11.0, 1.3)) + ptr * 10.0;
  vec2 lC = vec2(20.0 * osc(t, 17.0, 0.2), 40.0 * osc(t, 12.0, 1.7)) + ptr * 10.0;
  vec2 lD = vec2(40.0 * osc(t, 12.5, 2.9), 20.0 * osc(t, 16.0, 0.5)) + ptr * 10.0;
  float glowIn = 1.0 + 2.0 * late;
  float bA = (1.0 + 0.13 * osc(t, 11.0, 1.0)) * glowIn;
  float bB = (1.0 + 0.12 * osc(t, 13.0, 2.6)) * glowIn;
  float bC = (1.0 + 0.14 * osc(t, 9.5, 0.8)) * glowIn;
  float bD = (1.0 + 0.12 * osc(t, 12.5, 2.1)) * glowIn;

  // A: the top band.
  vec2 PA = swA * (P - vec2(1000.0, 560.0)) + vec2(1000.0, 560.0) - oA;
  vec2 cA = ka(PA.x, vec4(8.0, 0.45, 5.0, 0.29), vec4(0.628, 0.3, 0.449, 1.7), t);
  float dA = (cA.x - PA.y) * inversesqrt(1.0 + cA.y * cA.y);

  // B: the big right petal, its tan lobe, and the fold where A shows through.
  vec2 PB = swB * (P - vec2(1350.0, 980.0)) + vec2(1350.0, 980.0) - oB;
  vec2 cB = kb((PB.x + PB.y) * 0.70710678, vec4(9.0, 0.31, 6.0, 0.19), vec4(0.571, 2.0, 0.393, 0.6), t);
  float dB = (cB.x - (PB.y - PB.x) * 0.70710678) * inversesqrt(1.0 + cB.y * cB.y);
  vec2 c1 = kb1(PB.x, vec4(8.0, 0.5, 5.0, 0.3), vec4(0.698, 1.1, 0.483, 2.4), t);
  float d1 = (c1.x - PB.y) * inversesqrt(1.0 + c1.y * c1.y);

  // C: the left blob, polar about (0, 700).
  vec2 PC = swC * (P - vec2(352.0, 862.0)) + vec2(352.0, 862.0) - oC;
  vec2 rc = PC - vec2(0.0, 700.0);
  float rC = length(rc);
  float thC = degrees(atan(-rc.y, rc.x));
  vec2 cC = kc(thC, vec4(7.0, 0.45, 5.0, 0.25), vec4(0.598, 0.9, 0.420, 2.2), t);
  float dC = (cC.x - rC) * inversesqrt(1.0 + pow(cC.y * 57.29578 / max(cC.x, 200.0), 2.0));

  // D: the hill, polar about (650, 1300).
  vec2 PD = swD * (P - vec2(360.0, 870.0)) + vec2(360.0, 870.0) - oD;
  vec2 rd = PD - vec2(650.0, 1300.0);
  float rD = length(rd);
  float thD = degrees(atan(-rd.y, rd.x));
  thD += thD < -90.0 ? 360.0 : 0.0;
  vec2 cD = kd(thD, vec4(7.0, 0.6, 5.0, 0.33), vec4(0.661, 0.4, 0.465, 1.5), t);
  float dD = (cD.x - rD) * inversesqrt(1.0 + pow(cD.y * 57.29578 / max(cD.x, 200.0), 2.0));

  // E: the front ribbon (its upper edge also splits the hill's colour).
  vec2 PE = swE * (P - vec2(360.0, 880.0)) + vec2(360.0, 880.0) - oE;
  vec2 cE = ke(PE.x, vec4(6.0, 0.5, 4.0, 0.3), vec4(0.739, 2.7, 0.512, 0.2), t);
  float dE = (PE.y - cE.x) * inversesqrt(1.0 + cE.y * cE.y);

  float e[5];
  float s[5];
  vec3 col = vec3(0.0);
  float covA = cover(dA, px);
  if (covA > 0.0) {
    vec2 Q = PA;
    vec2 G = PA - lA;
    Q = follow(Q, restA(Q), dA);
    Q = keepOut(Q, restB(Q));
    e[0] = glow(dA * bA, 25.0); e[1] = glow(dA * bA, 100.0);
    s[0] = s[1] = along(G.x, SR_A_0);
    col = mix(col, model(O_A, 2, 2, BOX_A, Q, e, s), covA);
  }
  float covB = cover(dB, px);
  if (covB > 0.0) {
    vec2 Q = PB;
    vec2 G = PB - lB;
    float g1 = glow(dB * bB, 25.0), g2 = glow(dB * bB, 100.0);
    float w1 = cover(d1, px);
    // The fold's light gives way to the petal's own rim where the two meet.
    float nearRim = smoothstep(0.0, 40.0, dB);
    float u = (G.x + G.y) * 0.70710678;
    vec3 cb = vec3(0.0);
    vec2 QB = follow(Q, restB(Q), dB);
    if (covA < 1.0) {
      vec2 R = follow(QB, -restA(QB), -dA);
      e[0] = g1; e[1] = g2; e[2] = glow(-dA * bB, 25.0) * nearRim; e[3] = glow(-dA * bB, 100.0) * nearRim;
      s[0] = s[1] = along(u, SR_Bw_0); s[2] = s[3] = along(Q.x, SR_Bw_1);
      cb = model(O_Bw, 4, 2, BOX_Bw, R, e, s);
    }
    if (covA > 0.0) {
      vec2 R = follow(QB, restA(QB), dA);
      R = follow(R, -restB1(R), -d1);
      e[0] = g1; e[1] = g2; e[2] = glow(dA * bB, 25.0) * nearRim; e[3] = glow(dA * bB, 100.0) * nearRim;
      e[4] = glow(d1 * bB, 40.0);
      s[0] = s[1] = along(u, SR_BA_0); s[2] = s[3] = along(Q.x, SR_BA_1); s[4] = along(G.x, SR_BA_2);
      cb = mix(cb, model(O_BA, 5, BA_NXY, BOX_BA, R, e, s), covA);
    }
    if (w1 > 0.0) {
      vec2 R = follow(QB, restB1(QB), d1);
      e[0] = glow(d1 * bB, 25.0); e[1] = glow(d1 * bB, 100.0);
      s[0] = s[1] = along(G.x, SR_B1_0);
      cb = mix(cb, model(O_B1, 2, 2, BOX_B1, R, e, s), w1);
    }
    col = mix(col, cb, covB);
  }
  float covC = cover(dC, px);
  if (covC > 0.0) {
    vec2 Q = PC;
    vec2 G = PC - lC;
    vec2 R = follow(Q, restC(Q), dC);
    R = keepOut(R, restD(R));
    // The rim light dies away where this edge slips behind the hill.
    float tail = smoothstep(-30.0, -18.0, thC);
    e[0] = glow(dC * bC, 25.0) * tail; e[1] = glow(dC * bC, 100.0) * tail;
    s[0] = s[1] = along(degrees(atan(700.0 - G.y, G.x)), SR_C_0);
    col = mix(col, model(O_C, 2, 2, BOX_C, R, e, s), covC);
  }
  float covE = cover(dE, px) * smoothstep(700.0, 760.0, PE.x);
  if (covE > 0.0) {
    vec2 Q = PE;
    vec2 G = PE - lD;
    vec2 R = follow(Q, restE(Q), dE);
    R = keepOut(R, restD(R));
    e[0] = glow(dE * bD, 25.0);
    s[0] = along(G.x, SR_E_0);
    col = mix(col, model(O_E, 1, 2, BOX_E, R, e, s), covE);
  }
  float covD = cover(dD, px);
  if (covD > 0.0) {
    vec2 Q = PD;
    vec2 G = PD - lD;
    // The ribbon's edge softens into a fold where it slips under the hill's rim.
    float wE = cover(dE, px + 14.0 * (1.0 - smoothstep(350.0, 450.0, PE.x)));
    float g1 = glow(dD * bD, 25.0), g2 = glow(dD * bD, 100.0);
    vec2 rq = G - vec2(650.0, 1300.0);
    float th = degrees(atan(-rq.y, rq.x));
    th += th < -90.0 ? 360.0 : 0.0;
    vec2 QD = follow(Q, restD(Q), dD);
    vec3 cd = vec3(0.0);
    if (wE < 1.0) {
      vec2 R = follow(QD, -restE(QD), -dE);
      e[0] = g1; e[1] = g2; e[2] = glow(-dE * bD, 25.0); e[3] = glow(-dE * bD, 100.0);
      s[0] = s[1] = along(th, SR_Dh_0); s[2] = s[3] = along(G.x, SR_Dh_1);
      cd = model(O_Dh, 4, 5, BOX_Dh, R, e, s);
    }
    if (wE > 0.0) {
      vec2 R = follow(QD, restE(QD), dE);
      e[0] = g1; e[1] = g2; e[2] = glow(dE * bD, 25.0); e[3] = glow(dE * bD, 100.0);
      s[0] = s[1] = along(th, SR_DE_0); s[2] = s[3] = along(G.x, SR_DE_1);
      cd = mix(cd, model(O_DE, 4, 2, BOX_DE, R, e, s), wE);
    }
    col = mix(col, cd, covD);
  }
  col *= mix(0.12, 1.0, ein);
  return fromDisplay(col);
}
`,
};
