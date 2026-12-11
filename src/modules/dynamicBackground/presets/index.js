import bronze from "./bronze.js";
import dusk from "./dusk.js";
import ember from "./ember.js";
import petal from "./petal.js";
import seam from "./seam.js";
import trail from "./trail.js";

// Display order in settings. DEFAULT_PRESET_ID is the fresh-install default.
export const PRESETS = Object.freeze([
  bronze,
  trail,
  seam,
  ember,
  petal,
  dusk,
]);

export const DEFAULT_PRESET_ID = "bronze";

export const PRESET_IDS = Object.freeze(PRESETS.map((preset) => preset.id));

export function getPreset(id) {
  return PRESETS.find((preset) => preset.id === id) || null;
}
