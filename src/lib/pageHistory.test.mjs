import test from 'node:test'
import assert from 'node:assert/strict'
import { canonicalScreen, createPageHistory, pageUrl, readPageEntry, screenFromUrl } from './pageHistory.js'

function browser(href = 'https://example.test/Lar-s-website/?edition=main') {
  let index = 0, sequence = 0
  const stack = [{ href, state: { unrelated: 'retained' } }], listeners = new Map()
  const view = {
    crypto: { randomUUID: () => `entry-${++sequence}` },
    location: { get href() { return stack[index].href } },
    history: {
      scrollRestoration: 'auto',
      get state() { return structuredClone(stack[index].state) },
      replaceState(state, _, href) { stack[index] = { state: structuredClone(state), href } },
      pushState(state, _, href) { stack.splice(++index); stack.push({ state: structuredClone(state), href }) },
    },
    addEventListener(type, callback) { listeners.set(type, callback) },
    removeEventListener(type) { listeners.delete(type) },
    setTimeout, clearTimeout,
    go(delta) { index += delta; listeners.get('popstate')?.() },
    get length() { return stack.length },
  }
  return view
}

test('all durable routes round-trip, while transient phases and unknown routes are excluded', () => {
  for (const screen of ['intro', 'home', 'scene', 'comic', 'puzzle', 'characters', 'bottled-weather', 'globe', 'telescope', 'natural-test', 'human-test', 'ball-test', 't-comic', 'globe-comic', 'natural-comic', 'human-comic', 'ball-comic', 'ball', 'book-open1', 'book-close1', 'bookink']) {
    assert.equal(screenFromUrl(pageUrl('https://example.test/base/', screen)), screen)
  }
  assert.throws(() => pageUrl('https://example.test/', 'transitioning'))
  assert.equal(screenFromUrl('https://example.test/?edition=constructor'), 'intro')
  assert.equal(screenFromUrl('https://example.test/?edition=unknown'), 'intro')
})

test('Hash routes preserve deployment subpaths and unrelated queries; dev entries remain intact', () => {
  const url = new URL(pageUrl('https://example.test/Lar-s-website/?dev=big-test&editor=text#notes', 'big-test'))
  assert.equal(url.pathname, '/Lar-s-website/')
  assert.equal(url.hash, '#notes')
  assert.equal(url.searchParams.get('editor'), 'text')
  assert.equal(url.searchParams.has('edition'), false)
  assert.equal(url.searchParams.get('dev'), 'big-test')
  const formal = new URL(pageUrl('https://example.test/Lar-s-website/?edition=human&editor=text', 'human-test'))
  assert.equal(formal.pathname, '/Lar-s-website/')
  assert.equal(formal.hash, '#/human')
  assert.equal(formal.search, '?editor=text')
  assert.equal(screenFromUrl('https://example.test/?dev=globe-test', true), 'globe')
  assert.equal(screenFromUrl('https://example.test/?dev=globe-test', false), 'intro')
  assert.equal(canonicalScreen('telescope-test'), 'telescope')
})

test('reload uses a matching entry snapshot, never a stale snapshot for another URL', () => {
  const view = browser()
  const history = createPageHistory(view, readPageEntry(view))
  history.start({ capture: () => ({ screen: 'home', homeScroll: 2450, homeRevealed: true }), onPending() {} })
  history.save()
  assert.equal(readPageEntry(view).snapshot.homeScroll, 2450)
  view.history.replaceState(view.history.state, '', 'https://example.test/?edition=story')
  assert.deepEqual(readPageEntry(view).snapshot, {})
})

test('Back/Forward restore the target entry without adding entries or overwriting its snapshot', () => {
  const view = browser()
  let screen = 'home', y = 2410
  const history = createPageHistory(view, readPageEntry(view))
  const stop = history.start({ capture: () => ({ screen, homeScroll: y }), onPending() {} })
  history.save(); history.commit('characters'); screen = 'characters'; y = 0; history.save()
  const length = view.length
  view.go(-1)
  history.save() // Old DOM still mounted after the native URL has moved.
  const target = history.takePending()
  assert.equal(target.screen, 'home')
  assert.equal(target.snapshot.homeScroll, 2410)
  history.commit(target.screen); screen = 'home'; y = target.snapshot.homeScroll; history.save()
  assert.equal(view.length, length)
  assert.equal(view.history.state.unrelated, 'retained')
  view.go(1)
  assert.equal(history.takePending().screen, 'characters')
  history.commit('characters'); screen = 'characters'; history.save()
  assert.equal(view.length, length)
  stop()
  assert.equal(view.history.scrollRestoration, 'auto')
})

test('latest Back/Forward during a transition wins; intermediate commits cannot truncate Forward', () => {
  const view = browser()
  let screen = 'home'
  const history = createPageHistory(view, readPageEntry(view))
  history.start({ capture: () => ({ screen }), onPending() {} })
  history.save(); history.commit('comic'); screen = 'comic'; history.save()
  history.commit('scene'); screen = 'scene'; history.save()
  view.go(-1)
  assert.equal(history.takePending().screen, 'comic')
  view.go(-1) // Another pop while a curtain is already running.
  history.commit('comic'); screen = 'comic'
  const target = history.takePending()
  assert.equal(target.screen, 'home')
  history.commit('home'); screen = 'home'; history.save()
  assert.equal(view.length, 3)
  view.go(1)
  assert.equal(history.takePending().screen, 'comic')
})

test('pop before a new page commits suppresses that obsolete push and duplicate commits', () => {
  const view = browser()
  let screen = 'home'
  const history = createPageHistory(view, readPageEntry(view))
  history.start({ capture: () => ({ screen }), onPending() {} })
  history.commit('comic'); screen = 'comic'; history.save()
  view.go(-1)
  history.commit('scene') // The prior click's animation finishes after Back.
  assert.equal(view.length, 2)
  history.takePending(); history.commit('home'); screen = 'home'; history.save()
  history.commit('home')
  assert.equal(view.length, 2)
})

test('StrictMode setup replay and resource retries never add history; intro has one durable successor', () => {
  const view = browser('https://example.test/Lar-s-website/')
  let screen = 'intro'
  const history = createPageHistory(view, readPageEntry(view))
  const callbacks = { capture: () => ({ screen }), onPending() {} }
  history.start(callbacks)()
  const stop = history.start(callbacks)
  assert.equal(view.length, 1)
  history.commit('transitioning')
  assert.equal(view.length, 1)
  assert.equal(new URL(view.location.href).search, '')
  history.commit('comic'); screen = 'comic'; history.save()
  history.commit('comic')
  assert.equal(view.length, 2)
  assert.equal(new URL(view.location.href).hash, '#/story')
  stop()
})

test('Legacy URLs normalize without adding a history entry and hash routes win', () => {
  const view = browser('https://example.test/project/?edition=natural');
  const history = createPageHistory(view, readPageEntry(view));
  const stop = history.start({capture:()=>({screen:'natural-test'}),onPending(){}});
  assert.equal(view.location.href, 'https://example.test/project/#/natural');
  assert.equal(view.length, 1);
  assert.equal(screenFromUrl('https://example.test/project/?edition=human#/natural'), 'natural-test');
  assert.equal(pageUrl('https://example.test/project/#/human', 'intro'), 'https://example.test/project/');
  stop();
});
