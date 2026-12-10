// The declarative contract between the vanilla dashboard and the glass island.
//
// The vanilla side never imports React. It marks elements, and the island upgrades them:
//
//   <div data-lg="card">…</div>                     a GlassCard behind the element's own content
//   <button data-lg="button" data-lg-size="lg" data-lg-icon>…</button>
//                                                    the element itself becomes glass (GlassLayer)
//
// Elements marked later (widgets and shortcuts are rendered by vanilla modules) are upgraded
// as they appear; removed ones are cleaned up. `data-lg="off"` opts an element out of the
// selector map below. The whole contract is documented in glass/README.md.

export type SurfaceKind = 'card' | 'button'
export type LiveMode = 'auto' | 'always' | 'never'
export type MaterialMode = 'auto' | 'clear' | 'tinted'
export type ButtonSize = 'sm' | 'md' | 'lg'

export const ATTR = {
  /** `card` | `button` | `off`. */
  kind: 'data-lg',
  /** `auto` (default): live only while the dynamic background animates. `always` | `never`. */
  live: 'data-lg-live',
  /** `auto` (default): clear glass over imagery or motion, tinted glass over a flat theme colour. */
  material: 'data-lg-material',
  /** Clear glass: how much tint covers the backdrop, 0–1 (the kit's default when absent). */
  tint: 'data-lg-tint',
  /** Card, clear glass: frost in px (the kit's default, 3, when absent). */
  blur: 'data-lg-blur',
  /** Button: the row height, `sm` 32 px, `md` 40 px, `lg` 48 px. Absent: the element's own size. */
  size: 'data-lg-size',
  /** Button: icon only, as wide as it is tall (with `data-lg-size`). */
  icon: 'data-lg-icon',
  /** Button: a CSS selector of the ancestor that takes hover and press (a whole link). */
  trigger: 'data-lg-trigger',
  /** Button: `false` keeps it in place under a held pointer (the kit's pull). */
  pull: 'data-lg-pull',
  /** Set by the island while the element is upgraded (`card` | `button`); read-only for others. */
  on: 'data-lg-on',
  /** Set by the island on the node it put into a host (the card's glass, the button's canvas). */
  node: 'data-lg-node',
} as const

/** Every attribute the island listens to (data-lg-on and data-lg-node are its own). */
export const WATCHED = [ATTR.kind, ATTR.live, ATTR.material, ATTR.tint, ATTR.blur, ATTR.size, ATTR.icon, ATTR.trigger, ATTR.pull]

export type SurfaceOptions = {
  kind: SurfaceKind
  live: LiveMode
  material: MaterialMode
  tint?: number
  blur?: number
  size?: ButtonSize
  icon: boolean
  trigger?: string
  pull: boolean
}

const number = (value: string | null, min: number, max: number) => {
  if (value === null || value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : undefined
}

const oneOf = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T => (allowed.includes(value as T) ? (value as T) : fallback)

/** Reads an element's options, or null when it is not (or no longer) a surface. */
export function readOptions(el: Element): SurfaceOptions | null {
  const kind = el.getAttribute(ATTR.kind)
  if (kind !== 'card' && kind !== 'button') return null
  const size = el.getAttribute(ATTR.size)
  return {
    kind,
    live: oneOf(el.getAttribute(ATTR.live), ['auto', 'always', 'never'] as const, 'auto'),
    material: oneOf(el.getAttribute(ATTR.material), ['auto', 'clear', 'tinted'] as const, 'auto'),
    tint: number(el.getAttribute(ATTR.tint), 0, 1),
    blur: number(el.getAttribute(ATTR.blur), 0, 64),
    size: size === 'sm' || size === 'md' || size === 'lg' ? size : undefined,
    icon: el.hasAttribute(ATTR.icon),
    trigger: el.getAttribute(ATTR.trigger) || undefined,
    pull: el.getAttribute(ATTR.pull) !== 'false',
  }
}

export const sameOptions = (a: SurfaceOptions, b: SurfaceOptions) =>
  a.kind === b.kind &&
  a.live === b.live &&
  a.material === b.material &&
  a.tint === b.tint &&
  a.blur === b.blur &&
  a.size === b.size &&
  a.icon === b.icon &&
  a.trigger === b.trigger &&
  a.pull === b.pull

/**
 * The dashboard's existing surfaces, so index.html and the vanilla modules need no edits.
 * Each entry's attributes are put on every element that matches it and has no `data-lg` of
 * its own (an element that says `data-lg="off"` keeps its plain look).
 */
export const APP_SURFACES: { selector: string; attributes: Record<string, string> }[] = [
  // Right column: weather, search bar, quote and pinned tasks are small cards over the wallpaper.
  { selector: '.column-right > .widget-container', attributes: { [ATTR.kind]: 'card' } },
  // The four corner controls: round, icon-only, 48 px.
  { selector: '.corner-button', attributes: { [ATTR.kind]: 'button', [ATTR.size]: 'lg', [ATTR.icon]: '' } },
  // The shortcuts dock: one glass button per link, the link taking hover and press. Separate
  // buttons, not a button group: each is a link of its own (its own Tab stop and tooltip), and
  // the dock keeps 12 px or more between them.
  {
    selector: '#shortcuts-container .shortcut-icon',
    attributes: { [ATTR.kind]: 'button', [ATTR.size]: 'lg', [ATTR.icon]: '', [ATTR.trigger]: '.shortcut-item' },
  },
]
