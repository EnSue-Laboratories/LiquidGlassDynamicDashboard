import terrace from "./terrace.js";
import pebble from "./pebble.js";
import bronze from "./bronze.js";
import ribbon from "./ribbon.js";
import halo from "./halo.js";
import seam from "./seam.js";
import trail from "./trail.js";

// Display order in settings runs quiet to vivid: matte graphite, the small
// object, the warm edge-lit fan, then the saturated scenes.
// DEFAULT_PRESET_ID is the fresh-install default.
export const PRESETS = Object.freeze([
  terrace,
  pebble,
  bronze,
  trail,
  seam,
  ribbon,
  halo,
]);

export const DEFAULT_PRESET_ID = "terrace";

export const PRESET_IDS = Object.freeze(PRESETS.map((preset) => preset.id));

export function getPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || null;
}
