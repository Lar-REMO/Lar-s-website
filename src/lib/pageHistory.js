// Only durable pages have URLs. Animation phases never become history entries.
const ROUTES = {
  intro: 'intro', main: 'home', lab: 'scene', story: 'comic',
  puzzle: 'puzzle', characters: 'characters', weather: 'bottled-weather',
  'bottled-weather': 'bottled-weather', globe: 'globe', telescope: 'telescope',
  natural: 'natural-test', human: 'human-test', favorites: 'ball-test',
  't-comic': 't-comic', 'globe-comic': 'globe-comic',
  'natural-comic': 'natural-comic', 'human-comic': 'human-comic', 'ball-comic': 'ball-comic',
  ball: 'ball', 'book-open1': 'book-open1', 'book-close1': 'book-close1', bookink: 'bookink',
}
const EDITIONS = Object.fromEntries(Object.entries(ROUTES).map(([route, screen]) => [screen, route]))
const DEV_ROUTES = {
  'big-test': 'scene', 'globe-test': 'globe', 'telescope-test': 'telescope',
  'ball-test': 'ball-test', 'human-test': 'human-test', 'natural-test': 'natural-test', 't-comic': 't-comic',
}
const KEY = '__genesisNavigation'
const lookup = (table, key) => Object.hasOwn(table, key) ? table[key] : undefined

export const canonicalScreen = screen => lookup(DEV_ROUTES, screen) || screen

export function screenFromUrl(href, development = false) {
  const url = new URL(href)
  return lookup(ROUTES, url.hash.startsWith('#/') ? url.hash.slice(2) : null)
    || lookup(ROUTES, url.searchParams.get('edition'))
    || (development && lookup(DEV_ROUTES, url.searchParams.get('dev'))) || 'intro'
}

export function pageUrl(href, screen) {
  const url = new URL(href)
  const edition = lookup(EDITIONS, canonicalScreen(screen))
  if (!edition) throw new Error(`Unknown page: ${screen}`)
  // Keep an active development shortcut intact; formal navigation uses hashes.
  const devScreen = lookup(DEV_ROUTES, url.searchParams.get('dev'))
  if (devScreen === canonicalScreen(screen) && !url.searchParams.has('edition') && !url.hash.startsWith('#/')) return url.href
  url.searchParams.delete('edition')
  url.hash = edition === 'intro' ? '' : `/${edition}`
  // Retain the deployment subpath and unrelated query options.
  if (devScreen) url.searchParams.delete('dev')
  return url.href
}

export function readPageEntry(view, development = false) {
  const screen = screenFromUrl(view.location.href, development)
  const saved = view.history.state?.[KEY]
  return saved?.version === 1 && typeof saved.id === 'string' && saved.screen === screen
    ? { ...saved, snapshot: saved.snapshot || {} }
    : { version: 1, id: view.crypto.randomUUID(), screen, snapshot: {} }
}

// Metadata/queued browser intent only: React's screenState remains the sole
// rendered page state. All existing transition families call commit().
export function createPageHistory(view, initialEntry, development = false) {
  let active = initialEntry, pending = null, traversing = null, capture, notify, timer
  const entries = new Map([[active.id, active]])
  const replace = () => view.history.replaceState(
    { ...view.history.state, [KEY]: active }, '', pageUrl(view.location.href, active.screen),
  )
  const save = () => {
    const snapshot = capture?.()
    if (!snapshot || canonicalScreen(snapshot.screen) !== active.screen) return
    active = { ...active, snapshot }
    entries.set(active.id, active)
    // A pop changes location before our animation finishes. Never overwrite
    // that target entry with a snapshot from the departing/intermediate page.
    if (!pending && !traversing && view.history.state?.[KEY]?.id === active.id) replace()
  }
  const pop = () => {
    save()
    const entry = readPageEntry(view, development)
    pending = entries.get(entry.id) || entry
    notify()
  }
  const scroll = () => {
    view.clearTimeout(timer)
    timer = view.setTimeout(save, 150)
  }
  return {
    start(callbacks) {
      capture = callbacks.capture; notify = callbacks.onPending
      const previous = view.history.scrollRestoration
      view.history.scrollRestoration = 'manual'
      replace()
      view.addEventListener('popstate', pop)
      view.addEventListener('scroll', scroll, { passive: true })
      view.addEventListener('pagehide', save)
      return () => {
        save(); view.clearTimeout(timer)
        view.removeEventListener('popstate', pop)
        view.removeEventListener('scroll', scroll)
        view.removeEventListener('pagehide', save)
        view.history.scrollRestoration = previous
      }
    },
    save,
    takePending() {
      if (!pending) return null
      traversing = pending; pending = null
      return traversing
    },
    commit(screen) {
      screen = canonicalScreen(screen)
      if (screen === 'transitioning' || pending) return
      if (traversing) {
        if (traversing.screen !== screen) return
        active = traversing; traversing = null
        entries.set(active.id, active)
        replace()
      } else if (screen !== active.screen) {
        active = { version: 1, id: view.crypto.randomUUID(), screen, snapshot: {} }
        entries.set(active.id, active)
        view.history.pushState({ ...view.history.state, [KEY]: active }, '', pageUrl(view.location.href, screen))
      }
    },
  }
}
