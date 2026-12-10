// The kit's real components on elements the vanilla modules own.
//
// The kit wants its glass as the FIRST child of its host (`GlassLayer`: "Put it as the FIRST child
// of the host and mark the host with `data-glass-host`"). The vanilla modules own these elements:
// they cache references to them, toggle their classes and may rewrite their children. So the
// island never replaces an element. It renders the kit's component into the element through a
// React portal, moves the one node the portal put there to the front, and puts it back in front
// should a module rewrite the element's children. React keeps managing the node: every prop
// change reaches the kit as usual, and on unmount React removes it from where it is.
//
//   card    a <GlassCard> laid behind the element's own content (absolute, inset 0, z -1, the
//           element's corners). The element stops painting its own surface while it holds one.
//   button  a <GlassLayer> in the element itself, which becomes the glass host. A GlassButton
//           would render a new <button>; the kit's building block puts the same glass on an
//           element that already exists ("turns any positioned element (a button, a link, a
//           pill) into liquid glass").

import { useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import { GlassCard } from '@/components/liquid-glass/glass-card'
import { GlassLayer, type GlassMaterial } from '@/components/liquid-glass/glass-layer'

import { ATTR } from './contract'
import type { Surface } from './registry'

export type Look = { material: GlassMaterial; live: boolean }

/**
 * The colour the element paints as its own surface, for tinted glass (which takes its host's
 * CSS background). Read with the island's own override lifted, as GlassLayer reads a tinted
 * host's colour with the glass lifted.
 */
export function readFill(el: HTMLElement) {
  const kind = el.getAttribute(ATTR.on)
  const transition = el.style.transition
  el.style.transition = 'none'
  el.removeAttribute(ATTR.on)
  const fill = getComputedStyle(el).backgroundColor
  if (kind) el.setAttribute(ATTR.on, kind)
  void getComputedStyle(el).backgroundColor
  el.style.transition = transition
  el.style.setProperty('--lg-fill', fill)
}

/**
 * Renders `children` into `host` and keeps the one element it renders there as host's first child.
 * Its children never change type (callers key it by kind), so the node it found on mount is the
 * node until it unmounts.
 */
function FirstChild({ host, kind, children }: { host: HTMLElement; kind: Surface['options']['kind']; children: ReactNode }) {
  useLayoutEffect(() => {
    // The portal appended its element on this very commit: it is the host's last element.
    const node = host.lastElementChild
    if (!node) return
    node.setAttribute(ATTR.node, '')
    host.insertBefore(node, host.firstChild)
    // While upgraded the host carries `data-lg-on` (the stylesheet keys on it). It also leaves
    // itself out of every glass's picture of the page (the kit's `data-glass-skip`): a card's own
    // content must not show through its own glass, and no glass pictures other glass. (A
    // shortcut's icon is an image from another origin: glass beside it would ask for a CORS copy
    // of it, which the favicon service refuses, with an error in the console each time.)
    host.setAttribute(ATTR.on, kind)
    const skipped = !host.hasAttribute('data-glass-skip')
    if (skipped) host.setAttribute('data-glass-skip', '')
    // A button's element is the glass host itself, marked as the kit asks.
    const marked = kind === 'button' && !host.hasAttribute('data-glass-host')
    if (marked) host.setAttribute('data-glass-host', '')
    const keep = new MutationObserver(() => {
      if (node.parentNode !== host) host.insertBefore(node, host.firstChild)
    })
    keep.observe(host, { childList: true })
    return () => {
      keep.disconnect()
      host.removeAttribute(ATTR.on)
      if (skipped) host.removeAttribute('data-glass-skip')
      if (marked) host.removeAttribute('data-glass-host')
      host.style.removeProperty('--lg-fill')
      // React removes the node from `host` right after this: it must be there to be removed.
      if (node.parentNode !== host) host.appendChild(node)
    }
  }, [host, kind])
  return createPortal(children, host)
}

// A dark card's rim line. The kit draws it at 45% white, which next to the buttons' soft rim reads
// as a drawn outline around each widget; this keeps the line but as faint as the buttons' own.
// (A constant: GlassCard memoises on the object's identity.)
const CARD_OPTICS = { dark: { borderAlpha: 0.14 } }

export function SurfaceGlass({ surface, look }: { surface: Surface; look: Look }) {
  const { el, options } = surface
  const tinted = look.material === 'tinted'
  useLayoutEffect(() => {
    if (tinted && options.kind === 'card') readFill(el)
  }, [el, tinted, options.kind])
  if (options.kind === 'card') {
    return (
      <FirstChild key="card" host={el} kind="card">
        <GlassCard
          aria-hidden
          material={look.material}
          live={look.live}
          tint={options.tint}
          blur={options.blur}
          optics={CARD_OPTICS}
          className="pointer-events-none absolute inset-0 z-[-1] rounded-[inherit]"
          style={tinted ? { backgroundColor: 'var(--lg-fill)' } : undefined}
        />
      </FirstChild>
    )
  }
  return (
    <FirstChild key="button" host={el} kind="button">
      <GlassLayer material={look.material} live={look.live} tint={options.tint} trigger={options.trigger} pull={options.pull} />
    </FirstChild>
  )
}
