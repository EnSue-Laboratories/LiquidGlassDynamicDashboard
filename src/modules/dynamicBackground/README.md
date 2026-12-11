# Dynamic background

Animated WebGL2 backgrounds: plain ES modules, no dependencies, no build
step, no network or image assets (extension CSP `script-src 'self'`).

| File | Role |
| --- | --- |
| `index.js` | Controller: decides when a preset is active, sizes the canvas, runs the frame loop, measures the page layout, publishes the glass contract. |
| `renderer.js` | Minimal WebGL2 full-screen renderer; compiles one program per preset on demand. |
| `shaderCommon.js` | Shared GLSL: uniforms, noise, metal/studio lighting, calm region, edge blend to the browser frame colour, tonemap, dithering. |
| `presets/*.js` | One scene per file (`id`, `name`, `stillTime`, optional `accent`, `anchor` and `fullFrame`, GLSL `source` defining `vec3 scene(vec2 uv, vec2 p, float t)`). |
| `settingsSection.js` | Full-settings section, Mini-settings select, and `selectDynamicBackground(id)`. |
| `thumbnails.js` | Renders real shader thumbnails on a throwaway context for the picker. |

Static fallbacks and first-paint colours live in `css/dynamic-background.css`;
`src/theme-init.js` sets `html[data-dynamic-bg-preload]` before first paint.

## Glass contract (for the liquid-glass layer)

The glass layer refracts the page by drawing it, including this canvas, into
a texture. The background guarantees:

- **Element**: `<canvas id="ydd-dynamic-bg">`, fixed behind all content,
  same-origin and never tainted. Its WebGL2 context is created with
  `preserveDrawingBuffer: true`, so `drawImage(canvas)` from any task or rAF
  callback returns the last rendered frame.
- **`document.body.dataset.dynamicBg`**: the active preset id while a dynamic
  background is showing; the attribute is absent otherwise (off, wallpaper,
  gradient, light mode).
- **`document.body.dataset.dynamicBgMotion`**: `"live"` while frames are being
  produced, `"still"` when frozen (motion off, `prefers-reduced-motion`,
  Extras > Disable animations, tab hidden, or the CSS fallback).
- **`document.body.dataset.dynamicBgRenderer`**: `"webgl"`, or `"css"` when
  WebGL2 is unavailable or the context was lost. In `"css"` mode the canvas is
  hidden and `body` paints a static gradient of the same mood, so read
  `body`'s background instead of the canvas.
- **Event**: `window` receives
  `new CustomEvent("ydd:dynamic-bg-change", { detail: { preset, motion } })`
  whenever the preset or motion state changes, and after every new still
  frame (resize, option change). `preset` and `motion` are `null` when the
  background turns off.

While live, frames are produced at the quality setting's cap (60 fps
Balanced/High, 30 fps Eco). The canvas is rendered at a capped internal size
(see `DYNAMIC_BG_QUALITIES` in `src/config.js`) and stretched by CSS.

## Composition is driven by the page

`measureLayout()` reads `.column-right` (widgets), `.column-left` (clock and
greeting) and `.master-clock-container`, on start, resize, font load, and
about once a second while live, and eases the results into uniforms:

- `uHero`: the open area beside the clock where a scene puts its energy.
- `uCalm`: the widget column; `main()` darkens and desaturates it (keeping a
  gentle gradient for glass to refract). Empty when widgets are hidden or in
  zen mode, so the scene can take the whole frame.
- `uText`: the clock + greeting block; bright features route around it.
- `uAnchor`: a small focal spot above the clock (`anchor: "clock"`) or a frame
  around the text block (`anchor: "text"`).

Other shared inputs: `uTime` (wall clock, so every tab shows the same phase),
`uIntro` (1.6 s entrance), `uPointer` (critically damped pointer offset,
zero when motion is off), `uAccent`, `uGround` + `uEdge` (browser frame colour
and how strongly the viewport edges ease into it), `uBrightness` (the
Background Brightness slider: below 0 darkens, above 0 raises the floor
toward and past the frame colour, screen-style), `uPx`.

## Full-frame scenes

Ember, Petal and Dusk are each one composed picture rather than a layout
that follows the page. They set `fullFrame: true`, which skips the quiet
patch behind the widget column (`uCalm` stays empty), and they ignore
`uHero`, `uText`, `uAnchor` and `uAccent`. Their conventions:

- `frame16x9(p)` gives picture coordinates (x 0..2, y 0..1.125, top-down) on
  a 16:9 frame that always covers the canvas; other aspect ratios crop it
  around the centre.
- They paint and blend in display colour and return `fromDisplay(col)`, the
  inverse of `main()`'s tonemap and gamma, so the palette reaches the screen
  as written.
- Outlines are spline tables (`crom`) over an angle or an axis. Motion is
  written as offsets that are zero at `t = 0`, so `stillTime: 0` (the still
  frame and the picker thumbnail) is the picture exactly as composed.

## Background brightness

One setting, `backgroundBrightness` (-60..100, 0 = as designed), slider in
Full settings > Appearance > Background. It changes only the background:
the shader (`uBrightness`), the CSS fallback / first paint
(`--ydd-dbg-shade`, also set by `theme-init.js`), and a shown wallpaper via
`--bg-brightness` on `#bg-blur-overlay`'s backdrop filter, which sits behind
all content. Widgets, icons and text are untouched (translucent glass cards
naturally show the brighter or darker background through them).

## Ownership rules

- Choosing a preset switches to the Graphite theme and hides (never deletes)
  a saved wallpaper (`wallpaperHidden`). Custom BG > Show brings it back;
  Remove is the only way to delete the stored copy.
- Choosing another theme, a gradient, uploading a wallpaper or fetching a
  random one turns the dynamic background off.
- Light mode pauses it (the selection is kept and resumes in dark mode):
  the scenes are designed as dark metal.
