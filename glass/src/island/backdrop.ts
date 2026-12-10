// What lies behind the glass, read from the dashboard's own state. The island never asks the
// vanilla modules anything: it reads the attributes and classes they already set.
//
//   enabled  the dashboard shows glass surfaces: always over a wallpaper, a gradient theme or the
//            dynamic background, and over a flat theme when its glass setting is on
//            (`transparencyActive`, body.transparency-active). The same rule the dashboard's
//            own search module uses (`_hasGlassSurface`), and the reason its settings disable
//            the glass toggle over a wallpaper or a gradient.
//   imagery  there is something for clear glass to bend: a wallpaper, a gradient theme, the
//            dynamic background, the default dark theme's animated signal. Without it the
//            backdrop is one flat theme colour, and the kit's rule is tinted glass there.
//   motion   `live`  something behind the glass moves by itself: the dynamic background while it
//                    animates (body[data-dynamic-bg-motion="live"]); without one, the gradient
//                    themes' panning CSS gradient or the dark theme's signal canvas;
//            `still` nothing behind the glass moves (or motion is reduced or switched off).
//            The dynamic background covers the whole window: while there is one, its motion
//            alone counts.

export type Motion = 'live' | 'still'
export type Backdrop = { enabled: boolean; imagery: boolean; motion: Motion }

/** The default dark theme's animated signal background (src/main.js, SampleDarkBackground). */
const SIGNAL = '#sample-dark-background'

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

const animationsOff = () => reducedMotion.matches || document.documentElement.classList.contains('disable-animations')

/** An endless CSS animation on the body itself: the gradient themes pan their gradient. */
const bodyAnimates = () =>
  document.body.getAnimations().some((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity)

export function readBackdrop(): Backdrop {
  const body = document.body
  const signal = document.querySelector(SIGNAL)?.classList.contains('is-active') === true
  const dynamic = !!body.dataset.dynamicBg
  // Always glass: a wallpaper, a gradient theme, the dynamic background.
  const always = body.classList.contains('has-custom-bg') || body.classList.contains('gradient-mode-active') || dynamic
  const imagery = always || signal
  let motion: Motion = 'still'
  if (dynamic) motion = body.dataset.dynamicBgMotion === 'live' ? 'live' : 'still'
  else if (!animationsOff() && (signal || bodyAnimates())) motion = 'live'
  return { enabled: always || body.classList.contains('transparency-active'), imagery, motion }
}

export const sameBackdrop = (a: Backdrop, b: Backdrop) => a.enabled === b.enabled && a.imagery === b.imagery && a.motion === b.motion

/**
 * Calls `changed` once per frame at most, whenever anything that decides the backdrop or the
 * page's colours may have changed: the theme, the wallpaper, the glass setting, the dynamic
 * background (its attributes and its `ydd:dynamic-bg-change` event), reduced motion.
 */
export function watchBackdrop(changed: () => void) {
  let frame = 0
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(() => ((frame = 0), changed()))
  }
  const page = new MutationObserver(soon)
  page.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-theme-id'] })
  page.observe(document.body, {
    attributes: true,
    attributeFilter: ['class', 'style', 'data-theme', 'data-theme-id', 'data-dynamic-bg', 'data-dynamic-bg-motion'],
  })
  // The signal background toggles its own `is-active` class.
  const signal = document.querySelector(SIGNAL)
  if (signal) page.observe(signal, { attributes: true, attributeFilter: ['class'] })
  addEventListener('ydd:dynamic-bg-change', soon)
  reducedMotion.addEventListener('change', soon)
  // The gradient's animation starts after the class that names it: look again once it runs.
  document.body.addEventListener('animationstart', (e) => e.target === document.body && soon())
  document.body.addEventListener('animationend', (e) => e.target === document.body && soon())
}
