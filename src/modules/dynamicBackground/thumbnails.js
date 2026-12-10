import { PRESETS } from "./presets/index.js";
import { ShaderRenderer } from "./renderer.js";

// Real thumbnails rendered from the preset shaders on a throwaway context,
// one preset per task so opening settings never blocks a frame for long.
// The context is released afterwards; results are cached for the session.
const cache = new Map();
let pending = null;

const THUMB_WIDTH = 320;
const THUMB_HEIGHT = 180;
// Thumbnails stand in for a full screen, so size details for one.
const VIRTUAL_CSS_HEIGHT = 900;
const DEFAULT_ANCHOR = [-0.42, 0.2, 0.058];

export function getCachedThumbnail(id) {
  return cache.get(id) || null;
}

export function renderThumbnails(onEach, anchor = null) {
  if (pending) {
    pending.listeners.push(onEach);
    cache.forEach((url, id) => onEach(id, url));
    return pending.promise;
  }
  const listeners = [onEach];
  const notify = (id, url) => listeners.forEach((fn) => fn(id, url));
  cache.forEach((url, id) => notify(id, url));
  const todo = PRESETS.filter((preset) => !cache.has(preset.id));
  if (!todo.length) return Promise.resolve();

  const promise = new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = THUMB_WIDTH;
    canvas.height = THUMB_HEIGHT;
    const renderer = new ShaderRenderer(canvas, {
      preserveDrawingBuffer: true,
    });
    if (!renderer.init()) {
      resolve();
      return;
    }
    // Object scenes get a slightly larger form so it reads at tile size.
    const base = anchor && anchor[2] > 0 ? anchor : DEFAULT_ANCHOR;
    const thumbAnchor = [base[0] * 0.9, base[1] * 0.8, base[2] * 1.7];
    let index = 0;
    const step = () => {
      const preset = todo[index];
      if (!preset) {
        renderer.release();
        renderer.gl?.getExtension("WEBGL_lose_context")?.loseContext();
        resolve();
        return;
      }
      index += 1;
      try {
        if (renderer.render(preset, {
          time: preset.stillTime || 0,
          intro: 1,
          cssHeight: VIRTUAL_CSS_HEIGHT,
          anchor: thumbAnchor,
        })) {
          const url = canvas.toDataURL("image/png");
          cache.set(preset.id, url);
          notify(preset.id, url);
        }
      } catch {
        // A failed thumbnail simply keeps the tile's CSS fallback.
      }
      window.setTimeout(step, 16);
    };
    step();
  });
  pending = { promise, listeners };
  promise.finally(() => {
    pending = null;
  });
  return promise;
}
