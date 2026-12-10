// The glass island: one React root that renders nothing of its own, only the kit's glass into
// the elements the contract marks (see contract.ts and glass/README.md).

import { useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'

import { ATTR, type SurfaceOptions } from './contract'
import { readBackdrop, sameBackdrop, watchBackdrop, type Backdrop } from './backdrop'
import { allGlassHosts, cadence, followLayout, followMotion, glassHostOf, repaint } from './repaint'
import { subscribeSurfaces, surfacesSnapshot, watchSurfaces } from './registry'
import { readFill, SurfaceGlass, type Look } from './surfaces'

/**
 * Over a moving backdrop (the dynamic background, a gradient theme's panning gradient, the dark
 * theme's drifting signal), cards take the kit's `live`: a new picture of the page every frame.
 * Buttons, small and many, are repainted BUTTON_HZ times a second instead (the kit's
 * `glass-measure`). Every surface live cost about twice the main-thread time and dropped frames
 * on a slowed processor; cards live and buttons at 12 Hz held 120 fps (numbers in the PR).
 */
const BUTTON_HZ = 12

/** What a surface looks like over this backdrop: clear glass needs something to bend. */
function lookOf(options: SurfaceOptions, backdrop: Backdrop): Look {
  const material = options.material === 'auto' ? (backdrop.imagery ? 'clear' : 'tinted') : options.material
  const wantsLive = options.live === 'always' || (options.live === 'auto' && options.kind === 'card' && backdrop.motion === 'live')
  return { material, live: material === 'clear' && wantsLive }
}

let backdrop = readBackdrop()
const backdropListeners = new Set<() => void>()
const subscribeBackdrop = (listener: () => void) => {
  backdropListeners.add(listener)
  return () => void backdropListeners.delete(listener)
}
const backdropSnapshot = () => backdrop

function Island() {
  const surfaces = useSyncExternalStore(subscribeSurfaces, surfacesSnapshot)
  const now = useSyncExternalStore(subscribeBackdrop, backdropSnapshot)
  if (!now.enabled) return null
  return surfaces.map((surface) => <SurfaceGlass key={surface.id} surface={surface} look={lookOf(surface.options, now)} />)
}

/** Over a moving backdrop, an upgraded element whose glass is not live (see lookOf). */
const followsAtRate = (el: Element) =>
  el.getAttribute(ATTR.live) === 'never' || (el.getAttribute(ATTR.on) === 'button' && el.getAttribute(ATTR.live) !== 'always')

export function startIsland() {
  const container = document.createElement('div')
  const root = createRoot(container, {
    onUncaughtError: (error) => console.error('[YDD glass]', error),
    onCaughtError: (error) => console.error('[YDD glass]', error),
  })
  watchSurfaces()
  root.render(<Island />)

  let stop = () => {}
  const pace = () => {
    stop()
    stop = () => {}
    if (!backdrop.enabled || backdrop.motion !== 'live') return
    stop = cadence(BUTTON_HZ, () =>
      [...document.querySelectorAll(`[${ATTR.on}]`)]
        .filter(followsAtRate)
        .map(glassHostOf)
        .filter((h): h is HTMLElement => !!h),
    )
  }
  pace()

  watchBackdrop(() => {
    const next = readBackdrop()
    if (!sameBackdrop(next, backdrop)) {
      backdrop = next
      for (const listener of backdropListeners) listener()
      pace()
    }
    // The theme, the wallpaper or the dynamic background's frame may have changed with no
    // change of state: tinted cards read their colour again, and every glass takes a new picture.
    for (const el of document.querySelectorAll<HTMLElement>(`[${ATTR.on}="card"]`)) {
      if (glassHostOf(el)?.style.backgroundColor) readFill(el)
    }
    repaint(allGlassHosts())
  })
  followMotion()
  followLayout()
}
