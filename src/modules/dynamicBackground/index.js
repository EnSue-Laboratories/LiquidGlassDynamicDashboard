import { state } from "../../state.js";
import {
  DYNAMIC_BG_ACCENTS,
  DYNAMIC_BG_QUALITIES,
  DYNAMIC_BG_SPEEDS,
} from "../../config.js";
import { getPreset, PRESETS } from "./presets/index.js";
import { ShaderRenderer } from "./renderer.js";
import { bindMiniDynamicBackgroundSelect } from "./settingsSection.js";

// Dynamic background controller.
//
// Owns <canvas id="ydd-dynamic-bg">, decides when a preset is active, and
// publishes the glass contract documented in README.md:
//   body[data-dynamic-bg]          preset id while active, absent otherwise
//   body[data-dynamic-bg-motion]   "live" while producing frames, else "still"
//   body[data-dynamic-bg-renderer] "webgl" or "css" (static fallback)
//   window "ydd:dynamic-bg-change" on preset/motion change and after any
//                                  new still frame

const CHANGE_EVENT = "ydd:dynamic-bg-change";
const SETTING_KEYS = new Set([
  "dynamicBgPreset",
  "dynamicBgMotion",
  "dynamicBgSpeed",
  "backgroundBrightness",
  "dynamicBgQuality",
  "dynamicBgAccent",
  "dynamicBgFrame",
  "dynamicBgEdge",
]);
// Wall-clock time wraps every 3 hours so float32 precision stays fine in the
// shaders; every tab derives the same phase from Date.now().
const TIME_WRAP_SECONDS = 3 * 60 * 60;
const INTRO_SECONDS = 1.6;
const FADE_MS = 450;
// Pointer response: critically damped spring and a short rest timeout.
const POINTER_STIFFNESS = 7;
const POINTER_REST_MS = 1400;

// CSS-side equivalents of the shader's brightness, kept in sync with the
// copy in src/theme-init.js (which runs before modules load).
export function wallpaperBrightness(level) {
  return Number((level < 0 ? 1 + level / 100 : 1 + level / 200).toFixed(3));
}

export function backgroundShade(level, frameHex) {
  if (!level) return "transparent";
  if (level < 0) return `rgba(0, 0, 0, ${(-level / 100).toFixed(3)})`;
  const lift = level / 100;
  const [r, g, b] = [1, 3, 5].map((i) =>
    Math.min(255, Math.round(parseInt(frameHex.slice(i, i + 2), 16) * 1.5))
  );
  return `rgba(${r}, ${g}, ${b}, ${Math.min(0.85, lift * 0.85).toFixed(3)})`;
}

function easeOutCubic(x) {
  const t = Math.min(Math.max(x, 0), 1);
  return 1 - (1 - t) ** 3;
}

export class DynamicBackground {
  constructor() {
    this.canvas = document.getElementById("ydd-dynamic-bg");
    this.renderer = null;
    this.renderMode = "none";
    this.activePreset = null;
    this.motion = "still";
    this.frameId = 0;
    this.lastFrameAt = 0;
    this.startedAt = performance.now();
    this.introStart = null;
    this.hasPresented = false;
    this.cssWidth = 0;
    this.cssHeight = 0;
    this.pointer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, movedAt: 0 };
    this.brightnessPreview = null;
    this.layout = null;
    this.layoutTarget = null;
    this.layoutCheckedAt = 0;
    this.lastPublished = { preset: null, motion: null };
    this.stats = { compileMs: null, firstFrameMs: null };
    this.reduceMotionQuery = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    );

    if (!this.canvas) return;

    this._onResize = () => this.handleResize();
    this._onVisibility = () => this.sync();
    this._onPointerMove = (event) => this.handlePointer(event);
    this._onPointerLeave = () => {
      this.pointer.tx = 0;
      this.pointer.ty = 0;
    };
    this._onContextLost = (event) => {
      event.preventDefault();
      this.stop();
      if (this.renderer) this.renderer.lost = true;
      this.useCssFallback();
    };
    this._onContextRestored = () => {
      if (this.renderer) {
        this.renderer.lost = false;
        this.renderer.gl = null;
      }
      this.renderMode = "none";
      this.sync();
    };

    window.addEventListener("resize", this._onResize, { passive: true });
    document.addEventListener("visibilitychange", this._onVisibility);
    window.addEventListener("pointermove", this._onPointerMove, {
      passive: true,
    });
    document.addEventListener("pointerleave", this._onPointerLeave, {
      passive: true,
    });
    window.addEventListener("blur", this._onPointerLeave, { passive: true });
    this.canvas.addEventListener("webglcontextlost", this._onContextLost);
    this.canvas.addEventListener(
      "webglcontextrestored",
      this._onContextRestored,
    );
    const onMotionPreference = () => this.sync();
    if (this.reduceMotionQuery?.addEventListener) {
      this.reduceMotionQuery.addEventListener("change", onMotionPreference);
    } else {
      this.reduceMotionQuery?.addListener?.(onMotionPreference);
    }

    // Other background owners (wallpapers, gradients) take over by adding
    // their body classes; theme and light/dark changes pause or resume us.
    this.observer = new MutationObserver(() => this.handleOwnershipChange());
    this.observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class", "data-theme", "data-theme-id"],
    });
    this.observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    state.subscribe((key, value) => {
      if (key === "backgroundBrightness" || key === "dynamicBgFrame") {
        this.brightnessPreview = null;
        this.applyBrightnessVars();
      }
      if (SETTING_KEYS.has(key)) {
        if (key === "dynamicBgSpeed" || key === "dynamicBgQuality") {
          this.lastFrameAt = 0;
        }
        this.sync();
      }
      if (key === "autoTheme" && value === true) this.clearSelection();
      if (key === "gradientModeActive" && value === true) this.clearSelection();
      if (key === "disableAnimations") this.sync();
    });

    window.__yddDynamicBackground = this;
    this.applyBrightnessVars();
    bindMiniDynamicBackgroundSelect();
    this.sync();
    // Web fonts can move the clock after the first frame; re-measure.
    document.fonts?.ready?.then(() => {
      if (!this.activePreset || this.renderMode !== "webgl") return;
      this.measureLayout();
      if (this.motion !== "live") {
        this.stepLayout(0, true);
        this.renderStill();
      }
    });
  }

  // ---- state -------------------------------------------------------------

  getSelectedPresetId() {
    return state.get("dynamicBgPreset") || "";
  }

  // A preset is shown only on a dark, non-gradient page with no wallpaper.
  // In light mode the selection is kept but paused (the scenes are dark).
  isSuppressed() {
    const body = document.body;
    const root = document.documentElement;
    return (
      body.classList.contains("has-custom-bg") ||
      body.classList.contains("gradient-mode-active") ||
      root.classList.contains("ydd-custom-bg-pending") ||
      state.get("gradientModeActive") === true ||
      body.getAttribute("data-theme") !== "dark"
    );
  }

  isPausedForLightMode() {
    return Boolean(
      this.getSelectedPresetId() &&
        document.body.getAttribute("data-theme") !== "dark" &&
        !document.body.classList.contains("has-custom-bg") &&
        state.get("gradientModeActive") !== true,
    );
  }

  shouldAnimate() {
    return (
      state.get("dynamicBgMotion") !== false &&
      !this.reduceMotionQuery?.matches &&
      !document.documentElement.classList.contains("disable-animations") &&
      document.visibilityState !== "hidden"
    );
  }

  motionAllowed() {
    return (
      state.get("dynamicBgMotion") !== false &&
      !this.reduceMotionQuery?.matches &&
      !document.documentElement.classList.contains("disable-animations")
    );
  }

  getQuality() {
    return DYNAMIC_BG_QUALITIES[state.get("dynamicBgQuality")] ||
      DYNAMIC_BG_QUALITIES.balanced;
  }

  getSpeed() {
    return DYNAMIC_BG_SPEEDS[state.get("dynamicBgSpeed")] ||
      DYNAMIC_BG_SPEEDS.normal;
  }

  clearSelection() {
    if (this.getSelectedPresetId()) state.set("dynamicBgPreset", "");
  }

  handleOwnershipChange() {
    this.applyBrightnessVars();
    const body = document.body;
    // A wallpaper or gradient replaces the dynamic background outright.
    if (
      this.getSelectedPresetId() &&
      (body.classList.contains("has-custom-bg") ||
        body.classList.contains("gradient-mode-active"))
    ) {
      this.clearSelection();
    }
    this.sync();
  }

  // ---- lifecycle ---------------------------------------------------------

  sync() {
    if (!this.canvas) return;
    const preset = getPreset(this.getSelectedPresetId());
    const active = Boolean(preset) && !this.isSuppressed();
    const root = document.documentElement;

    if (!active) {
      this.stop();
      this.activePreset = null;
      this.canvas.classList.remove("is-visible");
      delete document.body.dataset.dynamicBg;
      delete document.body.dataset.dynamicBgMotion;
      delete document.body.dataset.dynamicBgRenderer;
      root.removeAttribute("data-dynamic-bg-preload");
      this.publish(null, null);
      return;
    }

    const presetChanged = this.activePreset?.id !== preset.id;
    root.style.setProperty(
      "--ydd-dbg-frame",
      state.get("dynamicBgFrame") || "#1e1e1e",
    );
    this.activePreset = preset;
    document.body.dataset.dynamicBg = preset.id;

    if (this.renderMode !== "webgl" && !this.ensureRenderer()) {
      this.useCssFallback();
      return;
    }
    document.body.dataset.dynamicBgRenderer = "webgl";

    if (presetChanged) {
      // Compile only the preset we are about to show.
      const t0 = performance.now();
      const ok = this.renderer.program(preset);
      this.stats.compileMs = performance.now() - t0;
      if (!ok) {
        this.useCssFallback();
        return;
      }
    }

    this.updateSize();
    if (document.visibilityState === "hidden" && !presetChanged) {
      // Nothing is visible: freeze on the current frame without redrawing.
      this.stop();
      this.setMotion("still");
      this.publish(preset.id, "still");
      return;
    }
    if (this.shouldAnimate()) {
      if (this.introStart === null) this.introStart = performance.now();
      this.start();
    } else {
      this.stop();
      this.renderStill();
    }
  }

  ensureRenderer() {
    if (this.renderer?.gl && !this.renderer.lost) {
      this.renderMode = "webgl";
      return true;
    }
    if (typeof WebGL2RenderingContext === "undefined") return false;
    this.renderer = this.renderer || new ShaderRenderer(this.canvas);
    if (!this.renderer.init()) return false;
    this.renderMode = "webgl";
    return true;
  }

  useCssFallback() {
    this.stop();
    this.renderMode = "css";
    this.canvas.classList.remove("is-visible");
    if (this.activePreset) {
      document.body.dataset.dynamicBgRenderer = "css";
      document.body.dataset.dynamicBgMotion = "still";
      // Keep the preload attribute so the same-mood CSS gradient stays up.
      document.documentElement.setAttribute(
        "data-dynamic-bg-preload",
        this.activePreset.id,
      );
      this.publish(this.activePreset.id, "still");
    }
  }

  // ---- sizing ------------------------------------------------------------

  updateSize() {
    const width = window.innerWidth || document.documentElement.clientWidth;
    const height = window.innerHeight || document.documentElement.clientHeight;
    const quality = this.getQuality();
    const dpr = Math.min(window.devicePixelRatio || 1, quality.maxScale);
    let scale = dpr;
    const pixels = width * height * scale * scale;
    if (pixels > quality.pixelBudget) {
      scale = Math.sqrt(quality.pixelBudget / (width * height));
    }
    this.cssWidth = width;
    this.cssHeight = height;
    this.measureLayout();
    this.renderScale = scale;
    this.renderer.setSize(
      Math.max(1, Math.round(width * scale)),
      Math.max(1, Math.round(height * scale)),
    );
  }

  handleResize() {
    if (!this.activePreset || this.renderMode !== "webgl") return;
    // Resize and redraw in the same task so the cleared buffer never shows.
    this.updateSize();
    if (this.motion === "live") this.renderFrame(performance.now());
    else this.renderStill();
  }

  // ---- pointer -----------------------------------------------------------

  handlePointer(event) {
    if (!this.activePreset || !this.motionAllowed()) return;
    const w = this.cssWidth || window.innerWidth;
    const h = this.cssHeight || window.innerHeight;
    this.pointer.tx = Math.max(-1, Math.min(1, (event.clientX / w) * 2 - 1));
    this.pointer.ty = Math.max(-1, Math.min(1, 1 - (event.clientY / h) * 2));
    this.pointer.movedAt = performance.now();
  }

  stepPointer(now, dt) {
    const p = this.pointer;
    let tx = p.tx;
    let ty = p.ty;
    // Ease back to centre once the pointer rests.
    const rest = now - p.movedAt;
    if (rest > POINTER_REST_MS) {
      const fade = Math.max(0, 1 - (rest - POINTER_REST_MS) / 1800);
      tx *= fade;
      ty *= fade;
    }
    const k = POINTER_STIFFNESS;
    const step = Math.min(dt, 0.05);
    const ax = k * k * (tx - p.x) - 2 * k * p.vx;
    const ay = k * k * (ty - p.y) - 2 * k * p.vy;
    p.vx += ax * step;
    p.vy += ay * step;
    p.x += p.vx * step;
    p.y += p.vy * step;
  }

  // ---- rendering ---------------------------------------------------------

  wallTime() {
    const seconds = (Date.now() / 1000) % TIME_WRAP_SECONDS;
    return seconds * this.getSpeed() * (this.activePreset?.timeScale || 1);
  }

  uniforms(time, intro) {
    return {
      time,
      intro,
      brightness: this.getBrightness() / 100,
      cssHeight: this.cssHeight,
      pointerX: this.pointer.x,
      pointerY: this.pointer.y,
      anchor: this.layout?.anchor,
      hero: this.layout?.hero,
      // Full-frame scenes are one composed picture: no quiet patch in it.
      calm: this.activePreset?.fullFrame ? undefined : this.layout?.calm,
      text: this.layout?.text,
      accent: this.getAccent(),
      ground: this.getGround(),
      edge: (Number(state.get("dynamicBgEdge")) || 0) / 100,
    };
  }

  // Composition is driven by the page, not baked-in positions:
  //  - hero: the open area beside the clock, away from the widget column,
  //    where each scene puts its colour, detail and motion;
  //  - calm: the widget column's rectangle, which main() quiets down;
  //  - anchor: a small focal spot above (or beside) the clock for object
  //    scenes, so a form complements the time instead of covering it.
  measureLayout() {
    const w = this.cssWidth || window.innerWidth;
    const h = this.cssHeight || window.innerHeight;
    const toP = (x, y) => [(x - w / 2) / h, (h / 2 - y) / h];
    const visible = (el) => {
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      if (rect.width < 4 || rect.height < 4) return null;
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return null;
      return rect;
    };
    const zen = document.body.classList.contains("zen-mode");
    const widgets = zen ? null : visible(document.querySelector(".column-right"));
    const clock = visible(document.querySelector(".master-clock-container")) ||
      visible(document.getElementById("digital-clock-container"));
    const textBlock = visible(document.querySelector(".column-left")) || clock;

    // Calm region: the widget column plus a little breathing room.
    let calm = [0, 0, 0, 0];
    if (widgets) {
      const pad = 18;
      const [x0, y1] = toP(widgets.left - pad, widgets.top - pad);
      const [x1, y0] = toP(widgets.right + pad, widgets.bottom + pad);
      calm = [x0, y0, x1, y1];
    }

    // Hero: the largest open area. Widgets on the right -> the space left
    // of them; widgets stacked below -> the space above; none -> centre-left.
    let hx = w * 0.42;
    let hy = h * 0.46;
    let hr = Math.max(w, h) * 0.5;
    if (widgets && widgets.left > w * 0.35) {
      hx = widgets.left * 0.5;
      hr = Math.max(widgets.left * 0.55, h * 0.35);
      if (textBlock) hy = textBlock.top + textBlock.height * 0.5;
    } else if (widgets && widgets.top > h * 0.3) {
      hx = w * 0.5;
      hy = widgets.top * 0.5;
      hr = Math.max(widgets.top * 0.6, w * 0.3);
    } else if (textBlock) {
      hx = textBlock.left + textBlock.width * 0.5;
      hy = textBlock.top + textBlock.height * 0.5;
    }
    const [hpx, hpy] = toP(hx, hy);

    // Anchor for small object scenes.
    const radius = Math.max(34, Math.min(58, h * 0.062));
    let ax = hx;
    let ay = h * 0.3;
    if (clock) {
      ax = clock.left + clock.width / 2;
      const room = clock.top;
      if (room >= radius * 2 + 64) {
        ay = clock.top - radius - Math.min(56, (room - radius * 2) * 0.35);
      } else if (clock.left >= radius * 2 + 48) {
        ax = clock.left - radius - 32;
        ay = clock.top + clock.height / 2;
      } else {
        ay = Math.max(radius + 16, clock.top - radius - 12);
      }
    }
    let anchor = [...toP(ax, ay), radius / h];
    // "text" anchors frame the clock and greeting block instead.
    if (this.activePreset?.anchor === "text" && textBlock) {
      const cx = textBlock.left + textBlock.width / 2;
      const cy = textBlock.top + textBlock.height / 2;
      const size = Math.max(
        textBlock.width / 2 + 60,
        (textBlock.height / 2 + 48) / 0.62,
      );
      anchor = [...toP(cx, cy), size / h];
    }

    // Text block (clock + greeting) so bright features can route around it.
    let text = [-0.62, -0.14, -0.2, 0.14];
    if (textBlock) {
      const [tx0, ty1] = toP(textBlock.left, textBlock.top);
      const [tx1, ty0] = toP(textBlock.right, textBlock.bottom);
      text = [tx0, ty0, tx1, ty1];
    }

    this.layoutTarget = {
      anchor,
      text,
      hero: [hpx, hpy, hr / h],
      calm,
    };
    if (!this.layout) this.layout = structuredClone(this.layoutTarget);
  }

  // Ease layout changes (resize, widgets toggled) instead of popping.
  stepLayout(dt, snap = false) {
    if (!this.layoutTarget) return;
    if (snap || !this.layout) {
      this.layout = structuredClone(this.layoutTarget);
      return;
    }
    const k = 1 - Math.exp(-dt * 5);
    ["anchor", "hero", "calm", "text"].forEach((key) => {
      const cur = this.layout[key];
      const target = this.layoutTarget[key];
      for (let i = 0; i < cur.length; i += 1) {
        cur[i] += (target[i] - cur[i]) * k;
      }
    });
  }

  // Live preview while the slider is dragged; persisted on release.
  getBrightness() {
    if (this.brightnessPreview !== null) return this.brightnessPreview;
    return Number(state.get("backgroundBrightness")) || 0;
  }

  previewBrightness(value) {
    this.brightnessPreview = value === null ? null : Number(value) || 0;
    this.applyBrightnessVars();
    if (this.activePreset && this.renderMode === "webgl" && this.motion !== "live") {
      this.renderStill();
    }
  }

  // The same level drives the CSS fallback shade and a shown wallpaper's
  // brightness (via #bg-blur-overlay's backdrop filter, which sits behind
  // all content). Nothing here touches widgets, icons or text.
  applyBrightnessVars() {
    const root = document.documentElement;
    const level = this.getBrightness();
    const shade = backgroundShade(level, state.get("dynamicBgFrame") || "#1e1e1e");
    root.style.setProperty("--ydd-dbg-shade", shade);
    if (level !== 0 && document.body.classList.contains("has-custom-bg")) {
      root.style.setProperty("--bg-brightness", String(wallpaperBrightness(level)));
    } else {
      root.style.removeProperty("--bg-brightness");
    }
  }

  getGround() {
    const hex = state.get("dynamicBgFrame") || "#1e1e1e";
    return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  }

  getAccent() {
    const choice = DYNAMIC_BG_ACCENTS[state.get("dynamicBgAccent")];
    return choice || this.activePreset?.accent || DYNAMIC_BG_ACCENTS.graphite;
  }

  renderStill() {
    if (!this.activePreset || this.renderMode !== "webgl") return;
    this.stepLayout(0, true);
    this.pointer.x = this.pointer.y = this.pointer.vx = this.pointer.vy = 0;
    const ok = this.renderer.render(
      this.activePreset,
      this.uniforms(this.activePreset.stillTime || 0, 1),
    );
    if (!ok) {
      this.useCssFallback();
      return;
    }
    this.present();
    this.setMotion("still");
    this.dispatch();
  }

  renderFrame(now) {
    const dt = this.lastFrameAt ? (now - this.lastFrameAt) / 1000 : 1 / 60;
    this.lastFrameAt = now;
    this.stepPointer(now, dt);
    // Layout can shift (clock style, widgets); re-measure about once a second.
    if (now - this.layoutCheckedAt > 1000) {
      this.layoutCheckedAt = now;
      this.measureLayout();
    }
    this.stepLayout(dt);
    const introProgress = this.introStart === null
      ? 1
      : (now - this.introStart) / (INTRO_SECONDS * 1000);
    const ok = this.renderer.render(
      this.activePreset,
      this.uniforms(this.wallTime(), easeOutCubic(introProgress)),
    );
    if (!ok) {
      this.useCssFallback();
      return false;
    }
    this.present();
    return true;
  }

  // Cross-fade from the CSS fallback to the canvas once a frame exists.
  present() {
    if (this.canvas.classList.contains("is-visible")) return;
    if (this.stats.firstFrameMs === null) {
      this.stats.firstFrameMs = performance.now() - this.startedAt;
    }
    this.canvas.classList.add("is-visible");
    window.setTimeout(() => {
      if (this.canvas.classList.contains("is-visible")) {
        document.documentElement.removeAttribute("data-dynamic-bg-preload");
      }
    }, FADE_MS + 50);
  }

  start() {
    this.setMotion("live");
    this.dispatch();
    if (this.frameId) return;
    const loop = (now) => {
      this.frameId = 0;
      if (this.motion !== "live" || !this.activePreset) return;
      const budget = 1000 / this.getQuality().fps;
      // Small tolerance so a 60 Hz display is not halved by rAF jitter.
      if (!this.lastFrameAt || now - this.lastFrameAt >= budget - 2) {
        if (!this.renderFrame(now)) return;
      }
      this.frameId = window.requestAnimationFrame(loop);
    };
    this.frameId = window.requestAnimationFrame(loop);
  }

  stop() {
    if (this.frameId) window.cancelAnimationFrame(this.frameId);
    this.frameId = 0;
    this.lastFrameAt = 0;
  }

  setMotion(motion) {
    this.motion = motion;
    if (this.activePreset) document.body.dataset.dynamicBgMotion = motion;
  }

  dispatch() {
    this.publish(this.activePreset?.id || null, this.motion, true);
  }

  // Fires the change event. Still frames always fire (the glass layer must
  // re-read the canvas); otherwise only real preset/motion changes do.
  publish(preset, motion, force = false) {
    const changed = this.lastPublished.preset !== preset ||
      this.lastPublished.motion !== motion;
    if (!changed && !(force && motion === "still")) return;
    this.lastPublished = { preset, motion };
    window.dispatchEvent(
      new CustomEvent(CHANGE_EVENT, { detail: { preset, motion } }),
    );
  }

  // ---- diagnostics -------------------------------------------------------

  // Average GPU time per frame for each preset at the current canvas size.
  // Forces a pipeline flush, so only call it from the console.
  benchmark(frames = 40) {
    if (this.renderMode !== "webgl") return null;
    const results = {};
    const wasLive = this.motion === "live";
    this.stop();
    PRESETS.forEach((preset) => {
      const t0 = performance.now();
      this.renderer.program(preset);
      this.renderer.render(preset, this.uniforms(1, 1));
      this.renderer.finish();
      const firstMs = performance.now() - t0;
      const t1 = performance.now();
      for (let i = 0; i < frames; i += 1) {
        this.renderer.render(preset, this.uniforms(1 + i / 60, 1));
      }
      this.renderer.finish();
      results[preset.id] = {
        firstFrameMs: Number(firstMs.toFixed(1)),
        frameMs: Number(((performance.now() - t1) / frames).toFixed(2)),
      };
    });
    results.canvas = `${this.canvas.width}x${this.canvas.height}`;
    this.sync();
    if (wasLive) this.start();
    return results;
  }
}
