export default {
  id: "ember",
  name: "Ember",
  stillTime: 0,
  fullFrame: true,
  source: `
vec3 scene(vec2 uv, vec2 p, float t) {
  vec2 q = frame16x9(p);
  return fromDisplay(vec3(0.02));
}
`,
};
