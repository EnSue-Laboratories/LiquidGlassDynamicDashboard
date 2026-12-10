// Keeps the glass's picture of the page current. At rest the kit's engine draws nothing, so
// whatever moves or changes behind glass without the glass being told would leave it showing
// an old picture. The island tells it with the kit's own `glass-measure` event (see the top
// of glass-layer.tsx): the glass measures again and takes a new picture of the page on its
// next frame. Nothing here draws, and nothing in the kit is changed.
//
//   repaint(hosts)   once: a theme, a wallpaper, a dynamic background's new still frame
//   follow motion    every frame while a finite CSS transition or animation moves an element
//                    that holds glass (entrances, the apps button's corners), on the engine's
//                    own frame (`engine.drive`), so the glass is drawn where its host is
//   follow layout    once when a host has been moved by layout (a widget shown above it)
//   cadence          a steady rate of repaints for glass that is not `live` over a moving
//                    backdrop (see island.tsx for who gets which rate)

import { getGlassEngine } from '@/components/liquid-glass/engine'

import { ATTR } from './contract'

/** The element the kit's glass is hosted by: a card's GlassCard, or the button element itself. */
export function glassHostOf(el: Element): HTMLElement | null {
  if (el.getAttribute(ATTR.on) === 'card') return el.querySelector<HTMLElement>(`:scope > [${ATTR.node}]`)
  return el.getAttribute(ATTR.on) === 'button' ? (el as HTMLElement) : null
}

/** Every upgraded element's glass host. */
export const allGlassHosts = () => [...document.querySelectorAll(`[${ATTR.on}]`)].map(glassHostOf).filter((h): h is HTMLElement => !!h)

export function repaint(hosts: Iterable<HTMLElement>) {
  for (const host of hosts) host.dispatchEvent(new Event('glass-measure'))
}

/** How long a transition or animation is followed at most, should its end never be reported. */
const LONGEST = 4000

/**
 * Follows finite transitions and animations of elements that hold glass (the element itself or
 * an ancestor), and repaints glass near anything that has just finished moving (a popup that
 * has faded in beside a button). Endless animations are the backdrop's business (cadence).
 */
export function followMotion() {
  const engine = getGlassEngine()
  if (!engine) return
  /** Moving elements: how many of their transitions or animations run, until when at most, and the glass inside. */
  const moving = new Map<Element, { count: number; until: number; hosts: HTMLElement[] }>()
  let driving = false
  const step = () => {
    const now = performance.now()
    for (const [el, m] of moving) {
      if (m.count <= 0 || now > m.until || !el.isConnected) moving.delete(el)
      else repaint(m.hosts)
    }
    if (!moving.size) driving = false
    return driving
  }
  const endless = (e: Event) => {
    if (!(e instanceof AnimationEvent) || !(e.target instanceof Element)) return false
    const animation = e.target.getAnimations().find((a) => (a as CSSAnimation).animationName === e.animationName)
    return animation?.effect?.getComputedTiming().iterations === Infinity
  }
  const start = (e: Event) => {
    const el = e.target
    if (!(el instanceof Element) || endless(e)) return
    const hosts = allGlassHosts().filter((h) => el === h || el.contains(h))
    if (!hosts.length) return
    const m = moving.get(el)
    if (m) {
      m.count++
      m.hosts = hosts
      m.until = performance.now() + LONGEST
    } else moving.set(el, { count: 1, until: performance.now() + LONGEST, hosts })
    if (!driving) {
      driving = true
      engine.drive(step)
    }
  }
  const end = (e: Event) => {
    const el = e.target
    if (!(el instanceof Element)) return
    const m = moving.get(el)
    if (m) {
      m.count--
      repaint(m.hosts)
    }
    // Something near glass has come to rest (it may lie behind the glass's rim): one picture.
    const r = el.getBoundingClientRect()
    if (r.width <= 0 || r.height <= 0) return
    const near = allGlassHosts().filter((h) => {
      if (el === h || el.contains(h) || h.contains(el)) return false
      const b = h.getBoundingClientRect()
      const reach = 48
      return r.right > b.left - reach && r.left < b.right + reach && r.bottom > b.top - reach && r.top < b.bottom + reach
    })
    repaint(near)
  }
  for (const type of ['transitionrun', 'animationstart']) document.addEventListener(type, start, true)
  for (const type of ['transitionend', 'transitioncancel', 'animationend', 'animationcancel']) document.addEventListener(type, end, true)
}

/** Where an element's layout box is, transforms left out (the engine's own swell is a `scale`). */
function layoutKey(el: HTMLElement) {
  let x = 0
  let y = 0
  for (let a: HTMLElement | null = el; a; a = a.offsetParent as HTMLElement | null) {
    x += a.offsetLeft - a.scrollLeft
    y += a.offsetTop - a.scrollTop
  }
  return `${x}|${y}|${el.offsetWidth}|${el.offsetHeight}`
}

/**
 * Repaints glass whose host layout has moved it without changing its size (which the kit sees
 * by itself): a pinned-tasks widget shown above the weather pushes the weather down. Checked
 * once per frame after the page changes, and on resize. Scrolling is the kit's own business.
 */
export function followLayout() {
  const last = new WeakMap<HTMLElement, string>()
  let frame = 0
  const check = () => {
    frame = 0
    const moved: HTMLElement[] = []
    for (const host of allGlassHosts()) {
      const key = layoutKey(host)
      if (last.get(host) !== key) {
        if (last.has(host)) moved.push(host)
        last.set(host, key)
      }
    }
    repaint(moved)
  }
  const soon = () => {
    if (!frame) frame = requestAnimationFrame(check)
  }
  new MutationObserver(soon).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden'] })
  addEventListener('resize', soon, { passive: true })
  soon()
}

/** Repaints the hosts `pick` returns `hz` times a second while the tab is visible; returns a stop function. */
export function cadence(hz: number, pick: () => HTMLElement[]) {
  if (hz <= 0) return () => {}
  const timer = window.setInterval(() => {
    if (!document.hidden) repaint(pick())
  }, 1000 / hz)
  return () => window.clearInterval(timer)
}
