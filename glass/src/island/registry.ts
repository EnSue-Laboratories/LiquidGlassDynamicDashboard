// Finds the elements marked with the contract's `data-lg` (and those the selector map marks),
// keeps a list of them for React, and notices when one is added, changed or removed.

import { APP_SURFACES, ATTR, WATCHED, readOptions, sameOptions, type SurfaceOptions } from './contract'

export type Surface = { id: number; el: HTMLElement; options: SurfaceOptions }

const surfaces = new Map<HTMLElement, Surface>()
let list: Surface[] = []
let nextId = 1
const listeners = new Set<() => void>()

export const subscribeSurfaces = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export const surfacesSnapshot = () => list

const publish = () => {
  list = [...surfaces.values()]
  for (const listener of listeners) listener()
}

/** Puts the selector map's attributes on matching elements inside `root` that have no `data-lg` yet. */
function mark(root: ParentNode) {
  for (const { selector, attributes } of APP_SURFACES) {
    const found = [...root.querySelectorAll<HTMLElement>(selector)]
    if (root instanceof HTMLElement && root.matches(selector)) found.push(root)
    for (const el of found) {
      if (el.hasAttribute(ATTR.kind)) continue
      for (const [name, value] of Object.entries(attributes)) el.setAttribute(name, value)
    }
  }
}

/** Reads one element again; returns whether the list changed. */
function update(el: HTMLElement): boolean {
  const options = el.isConnected ? readOptions(el) : null
  const had = surfaces.get(el)
  if (!options) {
    if (!had) return false
    surfaces.delete(el)
    return true
  }
  if (had && sameOptions(had.options, options)) return false
  surfaces.set(el, { id: had?.id ?? nextId++, el, options })
  return true
}

function scan(root: ParentNode): boolean {
  mark(root)
  let changed = false
  const found = [...root.querySelectorAll<HTMLElement>(`[${ATTR.kind}]`)]
  if (root instanceof HTMLElement && root.hasAttribute(ATTR.kind)) found.push(root)
  for (const el of found) changed = update(el) || changed
  return changed
}

/** Starts watching the page. Returns the element list's current state through the store above. */
export function watchSurfaces() {
  scan(document.body)
  publish()
  const observer = new MutationObserver((records) => {
    let changed = false
    for (const record of records) {
      if (record.type === 'attributes') {
        if (record.target instanceof HTMLElement) changed = update(record.target) || changed
        continue
      }
      for (const node of record.addedNodes) {
        // The island's own nodes (a card's glass, a button's canvas) are no surfaces.
        if (node instanceof HTMLElement && !node.hasAttribute(ATTR.node)) changed = scan(node) || changed
      }
      if (record.removedNodes.length) {
        for (const el of surfaces.keys()) if (!el.isConnected) changed = update(el) || changed
      }
    }
    if (changed) publish()
  })
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: WATCHED })
}
