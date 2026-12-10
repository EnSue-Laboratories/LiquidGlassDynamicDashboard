import { state } from "../../state.js";
import {
  DYNAMIC_BG_ACCENTS,
  DYNAMIC_BG_DIMS,
  DYNAMIC_BG_EDGES,
  DYNAMIC_BG_FRAMES,
} from "../../config.js";
import { getPreset, PRESETS } from "./presets/index.js";
import { getCachedThumbnail, renderThumbnails } from "./thumbnails.js";

export const GRAPHITE_THEME_ID = "graphite";

const SPEED_OPTIONS = [
  ["calm", "Calm"],
  ["normal", "Normal"],
  ["lively", "Lively"],
];
const ACCENT_LABELS = {
  auto: "Scene colours",
  graphite: "Graphite",
  champagne: "Champagne",
  ember: "Ember",
  violet: "Violet",
  cobalt: "Cobalt",
  jade: "Jade",
};
const FRAME_LABELS = {
  "#1e1e1e": "Ego Lite (#1e1e1e)",
  "#232323": "#232323",
  "#1a1a1a": "#1a1a1a",
  "#141414": "#141414",
  "#0a0a0a": "#0a0a0a",
};
const QUALITY_OPTIONS = [
  ["eco", "Eco (30 fps)"],
  ["balanced", "Balanced"],
  ["high", "High (sharpest)"],
];

// Picking a dynamic background hides (never deletes) a saved wallpaper and
// replaces gradients and other themes with the Graphite palette it was
// designed with.
export async function selectDynamicBackground(id) {
  if (!id) return state.set("dynamicBgPreset", "");
  if (!getPreset(id)) return false;
  const sm = window.__settingsManagerInstance;

  // A saved wallpaper is kept, just not shown; Custom BG > Show brings it
  // back and Remove is still the only way to delete the stored copy.
  if (sm?.hasCustomBackground?.() && sm.hideWallpaper && !sm.hideWallpaper()) {
    return false;
  }

  if (sm) {
    sm.disableAutoTheme?.();
    const needsGraphite = state.get("gradientModeActive") === true ||
      state.get("normalThemeId") !== GRAPHITE_THEME_ID ||
      state.get("darkMode") !== true;
    const graphite = window.__YDD_THEMES?.normal?.find((theme) =>
      theme.id === GRAPHITE_THEME_ID
    );
    if (needsGraphite && graphite) sm.applyNormalTheme(graphite, true, false);
  }
  return state.set("dynamicBgPreset", id);
}

function statusText(controller) {
  if (!state.get("dynamicBgPreset")) return "";
  if (controller?.isPausedForLightMode?.()) {
    return "Paused in light mode. Dynamic backgrounds are dark scenes; switch Dark / Light back to dark to resume.";
  }
  if (document.body.dataset.dynamicBgRenderer === "css") {
    return "WebGL2 is unavailable here, so a static version of this background is shown.";
  }
  if (state.get("dynamicBgMotion") === false) return "";
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) {
    return "Your system asks for reduced motion, so the background stays still.";
  }
  if (document.documentElement.classList.contains("disable-animations")) {
    return "Animations are disabled in Extras, so the background stays still.";
  }
  return "";
}

// Full settings: "Dynamic Background" section in the Appearance pane.
export function buildDynamicBackgroundSection(modal) {
  const el = modal._el.bind(modal);
  const grid = el("div", {
    className: "ydd-dbg-grid",
    role: "group",
    "aria-label": "Dynamic background",
  });
  const tiles = new Map();

  const makeTile = (id, name) => {
    const thumb = el("span", {
      className: `ydd-dbg-thumb${id ? "" : " is-off"}`,
    });
    if (id) thumb.dataset.preset = id;
    else thumb.textContent = "Off";
    const button = el("button", {
      type: "button",
      className: "ydd-dbg-tile",
      "aria-pressed": "false",
      title: id ? `${name} dynamic background` : "No dynamic background",
    }, [thumb, el("span", { textContent: name })]);
    button.addEventListener("click", async () => {
      if (await selectDynamicBackground(id)) {
        modal._syncColorPickers?.();
        modal._updateColorControlsState?.();
      }
      sync();
    });
    tiles.set(id, { button, thumb });
    grid.appendChild(button);
  };

  makeTile("", "Off");
  PRESETS.forEach((preset) => makeTile(preset.id, preset.name));

  const setThumb = (id, url) => {
    const tile = tiles.get(id);
    if (!tile || tile.thumb.querySelector("img")) return;
    const img = el("img", { alt: "", src: url, draggable: "false" });
    tile.thumb.appendChild(img);
  };
  PRESETS.forEach((preset) => {
    const url = getCachedThumbnail(preset.id);
    if (url) setThumb(preset.id, url);
  });
  // Render thumbnails the first time the picker scrolls into view.
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    io.disconnect();
    renderThumbnails(setThumb, window.__yddDynamicBackground?.layout);
  });
  io.observe(grid);

  const motion = modal._toggle("fs-dbg-motion");
  motion.input.addEventListener("change", () => {
    state.set("dynamicBgMotion", motion.input.checked);
  });
  const speed = modal._dropdown("fs-dbg-speed", SPEED_OPTIONS);
  speed.addEventListener("change", () => state.set("dynamicBgSpeed", speed.value));
  const dim = modal._dropdown(
    "fs-dbg-dim",
    DYNAMIC_BG_DIMS.map((value) => [String(value), value ? `${value}%` : "Off"]),
  );
  dim.addEventListener("change", () => state.set("dynamicBgDim", Number(dim.value)));
  const accent = modal._dropdown(
    "fs-dbg-accent",
    Object.keys(DYNAMIC_BG_ACCENTS).map((id) => [id, ACCENT_LABELS[id] || id]),
  );
  accent.addEventListener("change", () => state.set("dynamicBgAccent", accent.value));
  const frame = modal._dropdown(
    "fs-dbg-frame",
    DYNAMIC_BG_FRAMES.map((hex) => [hex, FRAME_LABELS[hex] || hex]),
  );
  frame.addEventListener("change", () => state.set("dynamicBgFrame", frame.value));
  const edge = modal._dropdown(
    "fs-dbg-edge",
    DYNAMIC_BG_EDGES.map((v) => [String(v), v === 0 ? "Off" : v === 50 ? "Soft" : "Full"]),
  );
  edge.addEventListener("change", () => state.set("dynamicBgEdge", Number(edge.value)));
  const quality = modal._dropdown("fs-dbg-quality", QUALITY_OPTIONS);
  quality.addEventListener("change", () => {
    state.set("dynamicBgQuality", quality.value);
  });

  const note = el("p", { className: "ydd-dbg-note", role: "status" });
  const motionRow = modal._row(
    "Motion",
    "Animate the scene. The pointer gently shifts its light.",
    motion.wrapper,
  );
  const speedRow = modal._row("Speed", "How fast the scene flows.", speed);
  const dimRow = modal._row("Dim", "Darken the scene behind your widgets.", dim);
  const accentRow = modal._row(
    "Accent",
    "Recolour the scene's light, or keep its own colours.",
    accent,
  );
  const frameRow = modal._row(
    "Frame colour",
    "Your browser's frame colour; the page edges ease into it.",
    frame,
  );
  const edgeRow = modal._row("Edge blend", "How strongly the edges ease into the frame.", edge);
  const qualityRow = modal._row(
    "Quality",
    "Eco saves battery; High renders at full sharpness.",
    quality,
  );

  const section = modal._section("Dynamic Background", [
    grid,
    note,
    motionRow,
    speedRow,
    accentRow,
    dimRow,
    frameRow,
    edgeRow,
    qualityRow,
  ]);

  const sync = () => {
    const selected = state.get("dynamicBgPreset") || "";
    tiles.forEach(({ button }, id) => {
      button.setAttribute("aria-pressed", String(id === selected));
    });
    motion.input.checked = state.get("dynamicBgMotion") !== false;
    speed.value = state.get("dynamicBgSpeed") || "normal";
    dim.value = String(state.get("dynamicBgDim") || 0);
    quality.value = state.get("dynamicBgQuality") || "balanced";
    accent.value = state.get("dynamicBgAccent") || "auto";
    frame.value = state.get("dynamicBgFrame") || "#1e1e1e";
    edge.value = String(state.get("dynamicBgEdge") ?? 100);
    const off = !selected;
    const rows = [motionRow, speedRow, accentRow, dimRow, frameRow, edgeRow, qualityRow];
    rows.forEach((row) => {
      row.classList.toggle("disabled", off);
    });
    [motion.input, speed, accent, dim, frame, edge, quality].forEach((control) => {
      control.disabled = off;
    });
    const text = statusText(window.__yddDynamicBackground);
    note.textContent = text;
    note.hidden = !text;
  };

  state.subscribe((key) => {
    if (
      key.startsWith("dynamicBg") || key === "darkMode" ||
      key === "disableAnimations" || key === "gradientModeActive"
    ) sync();
  });
  window.addEventListener("ydd:dynamic-bg-change", sync);
  sync();
  return section;
}

// Mini settings: a single "Dynamic BG" select in the Appearance tab.
export function bindMiniDynamicBackgroundSelect() {
  const select = document.getElementById("dynamic-bg-select");
  if (!select) return;
  select.replaceChildren(
    new Option("Off", ""),
    ...PRESETS.map((preset) => new Option(preset.name, preset.id)),
  );
  const sync = () => {
    select.value = state.get("dynamicBgPreset") || "";
  };
  select.addEventListener("change", async () => {
    if (!(await selectDynamicBackground(select.value))) sync();
  });
  state.subscribe((key) => {
    if (key === "dynamicBgPreset") sync();
  });
  sync();
}
