# Glass island

The dashboard is plain HTML, CSS and ES modules. Its glass is not: the widgets, the corner
buttons and the shortcuts are drawn by [Liquid Glass UI](https://liquidglass.onemorethink.dev/docs),
a React 19 + Tailwind CSS v4 kit rendered in WebGL2. This folder is a small React "island"
that puts the kit's real components onto elements the vanilla modules own, without the
vanilla side ever importing React.

```
glass/
  src/components/liquid-glass/   the kit, vendored unchanged (VENDORED.md; never edit)
  src/island/                    the island: contract, scanning, React surfaces, repaints
  src/styles.css                 Tailwind for the kit + the contract's CSS
  src/main.tsx                   entry
  vite.config.ts, tsconfig.json
```

## Build and load

```sh
npm install
npm run build          # dist/: the dashboard + dist/glass/glass.{js,css}; load dist/ unpacked
npm run build:firefox  # build/firefox/, with firefox-manifest.json as manifest.json
npm run typecheck      # the island and the whole kit
npm run verify:kit     # the vendored kit is still byte for byte upstream
```

The build copies the static dashboard into `dist/` and adds two tags to the copied
`index.html` only: `glass/glass.css` after `css/main.css`, and the `glass/glass.js` module
before `src/main.js`. The source `index.html` is not touched, so the repository root still
runs as before, with the dashboard's own CSS look. Everything is bundled into those two files
(no CDN, no chunk loaded at run time, no inline script, no `eval`), as an extension page's
`script-src 'self'` requires. `dist/` also works when served over http.

## The contract: `data-lg`

Mark an element; the island upgrades it, and follows it when it is added, changed or removed.

| Attribute | On | Values | Meaning |
| --- | --- | --- | --- |
| `data-lg` | any | `card` \| `button` \| `off` | `card`: a `GlassCard` laid behind the element's own content (a small card over colour or motion; never a layout box or a long-text panel). `button`: the element itself becomes glass, with the kit's `GlassLayer` (button glass: swells on hover, grows on press). `off`: left alone, even where the selector map below would mark it. |
| `data-lg-live` | both | `auto` (default) \| `always` \| `never` | `auto`: cards are `live` (repainted every frame) while the backdrop moves; buttons are repainted 12 times a second then. |
| `data-lg-material` | both | `auto` (default) \| `clear` \| `tinted` | `auto`: clear glass over imagery or motion; over a flat theme colour, tinted glass in the element's own CSS background colour (the kit's rule). |
| `data-lg-tint` | both | `0`–`1` | Clear glass: how much tint covers the backdrop (the kit's default when absent). |
| `data-lg-blur` | card | px | Clear glass: the frost (the kit's 3 px when absent). |
| `data-lg-size` | button | `sm` \| `md` \| `lg` | The row height, 32, 40 or 48 px. A row of controls is one height. |
| `data-lg-icon` | button | present | Icon only: as wide as it is tall. |
| `data-lg-trigger` | button | CSS selector | The ancestor that takes hover and press (a whole link around the glass). |
| `data-lg-pull` | button | `false` | Keeps the button in place under a held pointer. |

The island sets, while an element is upgraded (read them, never write them):

- `data-lg-on="card|button"` on the element; the stylesheet keys on it.
- `data-glass-skip` on the element: no glass pictures another glass or its own content (the kit's marker).
- `data-glass-host` on a button element, and the kit's own `data-glass-ready` / `data-glass-tone` once it draws.
- `data-lg-node` on the one node it puts inside the element (a card's `GlassCard`, a button's canvas), kept as its first child.

Rules of thumb from the kit (`.claude/skills/liquid-glass/`): separate glass buttons stay 8 px or
more apart; a panel that holds long text or a form (settings, a notepad) stays a plain panel.

### Existing surfaces

`island/contract.ts` holds one selector map for the dashboard's own markup, so `index.html` and
the modules needed no edits. Each match gets the attributes unless it already has `data-lg`:

| Selector | Marked as |
| --- | --- |
| `.column-right > .widget-container` (weather, search bar, quote, pinned tasks) | `card` |
| `.corner-button` (the four corners) | `button`, `lg`, icon |
| `#shortcuts-container .shortcut-icon` | `button`, `lg`, icon, trigger `.shortcut-item` |

### How it adopts vanilla DOM

The kit wants its glass as the host's first child. The island renders the kit's component into
the element through a React portal (React keeps the node and every prop change reaches the kit),
moves that one node to the front, and puts it back in front should a module rewrite the
element's children. Elements are never replaced, so the modules' cached references, listeners,
classes (`.is-open`, `.hidden`) and inline styles keep working. A host removed from the page is
unmounted. Only kit components are used: `GlassCard` for cards and `GlassLayer`, the kit's
building block behind `GlassButton`, for buttons (a `GlassButton` would render a new `<button>`).

## When glass is on

The same rule as the dashboard's own glass look: always over a wallpaper (`body.has-custom-bg`),
a gradient theme (`body.gradient-mode-active`) or the dynamic background (`body[data-dynamic-bg]`);
over a flat theme only while its "Glassmorphism effect" setting is on (`body.transparency-active`;
the settings disable that toggle over a wallpaper or a gradient). Off, the island unmounts
everything and the dashboard's own CSS look is back.

Glass tone follows the dashboard's text: dark glass on dark themes and over a wallpaper (light
text), light glass otherwise, given to the kit as `--glass-tint`; the kit's `dark:` classes use
the same rule.

## Keeping the glass's picture current

At rest the kit draws nothing, so the island tells the glass when what is behind it changed,
with the kit's own `glass-measure` event:

- The dynamic background (contract with the dynamic backgrounds PR): `<canvas id="ydd-dynamic-bg">`,
  `body[data-dynamic-bg]` (preset id), `body[data-dynamic-bg-motion="live|still"]`, and a
  `ydd:dynamic-bg-change` event on `window`. While the motion is `live`, cards are `live` and
  buttons repaint at 12 Hz; every change event repaints all glass once.
- Without a dynamic background, the gradient themes' panning gradient and the dark theme's signal
  canvas count as a moving backdrop the same way (`prefers-reduced-motion` or "disable
  animations" makes them still).
- Theme, wallpaper and glass-setting changes (attributes on `html`/`body`): one repaint.
- Finite CSS transitions and animations that move glass (entrances, the apps button turning into
  a rounded square): followed frame by frame on the kit's engine frame (`engine.drive`).
- Layout that moves glass without resizing it (a widget shown above another): one repaint.
