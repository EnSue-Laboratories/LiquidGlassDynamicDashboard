import { buildFragmentShader, VERTEX_SHADER } from "./shaderCommon.js";

// Minimal WebGL2 full-screen renderer. One context, one program per preset
// (compiled lazily and cached), a single oversized triangle generated from
// gl_VertexID so no buffers are needed.
export class ShaderRenderer {
  constructor(canvas, { preserveDrawingBuffer = true } = {}) {
    this.canvas = canvas;
    this.gl = null;
    this.programs = new Map();
    this.vao = null;
    this.lost = false;
    this.contextOptions = {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      preserveDrawingBuffer,
      powerPreference: "low-power",
      desynchronized: false,
    };
  }

  init() {
    if (this.gl && !this.lost) return true;
    let gl = null;
    try {
      gl = this.canvas.getContext("webgl2", this.contextOptions);
    } catch {
      gl = null;
    }
    if (!gl) return false;
    this.gl = gl;
    this.lost = gl.isContextLost();
    if (this.lost) return false;
    this.programs.clear();
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    return true;
  }

  compile(type, source) {
    const gl = this.gl;
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }

  // Returns the program for a preset, or null when it failed to build.
  program(preset) {
    const cached = this.programs.get(preset.id);
    if (cached !== undefined) return cached;
    const gl = this.gl;
    const vs = this.compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compile(gl.FRAGMENT_SHADER, buildFragmentShader(preset.source));
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    let entry = null;
    if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      entry = {
        prog,
        uRes: gl.getUniformLocation(prog, "uRes"),
        uTime: gl.getUniformLocation(prog, "uTime"),
        uDim: gl.getUniformLocation(prog, "uDim"),
        uPx: gl.getUniformLocation(prog, "uPx"),
        uIntro: gl.getUniformLocation(prog, "uIntro"),
        uPointer: gl.getUniformLocation(prog, "uPointer"),
      };
    } else if (!gl.isContextLost()) {
      // Shader problems are developer errors; report them once, quietly.
      console.warn(
        `[YDD] Dynamic background "${preset.id}" failed to compile.`,
        gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog),
      );
      gl.deleteProgram(prog);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    this.programs.set(preset.id, entry);
    return entry;
  }

  // Precompile on the driver's background thread where supported, so the
  // first switch to a preset does not hitch.
  warm(presets) {
    if (!this.gl || this.lost) return;
    presets.forEach((preset) => this.program(preset));
  }

  setSize(width, height) {
    if (this.canvas.width !== width) this.canvas.width = width;
    if (this.canvas.height !== height) this.canvas.height = height;
  }

  // cssHeight lets presets size details (ribs, rims) in CSS pixels no matter
  // how far the internal render scale has been reduced.
  render(
    preset,
    { time = 0, dim = 0, cssHeight = 0, intro = 1, pointerX = 0, pointerY = 0 } =
      {},
  ) {
    const gl = this.gl;
    if (!gl || this.lost) return false;
    const entry = this.program(preset);
    if (!entry) return false;
    const width = this.canvas.width;
    const height = this.canvas.height;
    gl.viewport(0, 0, width, height);
    gl.useProgram(entry.prog);
    gl.uniform2f(entry.uRes, width, height);
    gl.uniform1f(entry.uTime, time);
    gl.uniform1f(entry.uDim, dim);
    gl.uniform1f(entry.uPx, 1 / Math.max(1, cssHeight || height));
    gl.uniform1f(entry.uIntro, intro);
    gl.uniform2f(entry.uPointer, pointerX, pointerY);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  // Blocks until the GPU has finished: only used for measurements.
  finish() {
    const gl = this.gl;
    if (!gl) return;
    const pixel = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }

  release() {
    const gl = this.gl;
    if (!gl) return;
    if (!gl.isContextLost()) {
      this.programs.forEach((entry) => entry && gl.deleteProgram(entry.prog));
      if (this.vao) gl.deleteVertexArray(this.vao);
    }
    this.programs.clear();
    this.vao = null;
  }
}
