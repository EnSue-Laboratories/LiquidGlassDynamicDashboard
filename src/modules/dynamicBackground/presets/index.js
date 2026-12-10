import carbon from "./carbon.js";
import lumen from "./lumen.js";
import eclipse from "./eclipse.js";
import satin from "./satin.js";
import redline from "./redline.js";
import bronze from "./bronze.js";
import pebble from "./pebble.js";
import prism from "./prism.js";

// Display order in settings. The first entry is the default preset.
export const PRESETS = Object.freeze([
  carbon,
  lumen,
  eclipse,
  satin,
  redline,
  bronze,
  pebble,
  prism,
]);

export const DEFAULT_PRESET_ID = "carbon";

export const PRESET_IDS = Object.freeze(PRESETS.map((preset) => preset.id));

export function getPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || null;
}
