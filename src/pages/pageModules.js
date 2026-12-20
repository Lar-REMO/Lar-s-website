import { createPageLoader } from '../lib/pagePreload'
const portalComics = createPageLoader(() => import('../components/portalComics/ComicPages'))
const comicPage = name => createPageLoader(() => portalComics().then(module => ({ default: module[name] })))
export const pageModules = {
  intro: createPageLoader(() => import('../dev/history/HistoryTest')),
  comic: createPageLoader(() => import('../components/ComicIntro')),
  home: createPageLoader(() => import('./HomePage')),
  scene: createPageLoader(() => import('../components/bigTest/BigTest')),
  characters: createPageLoader(() => import('../dev/characters/CharactersPage')),
  puzzle: createPageLoader(() => import('../components/puzzle/PuzzlePage')),
  'ball-test': createPageLoader(() => import('../components/ballTest/BallTest')),
  'human-test': createPageLoader(() => import('../dev/researchExtension/ResearchExtension').then(module => ({ default: module.HumanResearchPage }))),
  'natural-test': createPageLoader(() => import('../dev/researchExtension/ResearchExtension').then(module => ({ default: module.NaturalResearchPage }))),
  telescope: createPageLoader(() => {
    // A stalled lazy chunk precedes the model's own timeout. Route it to
    // DestinationBoundary so the curtain can also release in this case.
    let timer
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('Telescope page load timed out')), 30000)
    })
    return Promise.race([import('../components/telescopeTest/TelescopeTest'), timeout]).finally(() => clearTimeout(timer))
  }),
  globe: createPageLoader(() => import('../components/globeTest/GlobeTest')),
  'bottled-weather': createPageLoader(() => import('../components/weather/WeatherPage')),
  't-comic': createPageLoader(() => import('../components/TComicPage')),
  'globe-comic': comicPage('GlobeComicPage'),
  'natural-comic': comicPage('NaturalComicPage'),
  'human-comic': comicPage('HumanComicPage'),
  'ball-comic': comicPage('BallComicPage'),
}
const aliases = { 'big-test': 'scene', transitioning: 'comic', 'globe-test': 'globe', 'telescope-test': 'telescope' }
export function preloadScreen(screen) {
  return pageModules[aliases[screen] || screen]?.() || Promise.resolve()
}
export function warmScreen(screen) {
  // A rejected speculative import remains retryable; actual mounting is owned
  // by the existing DestinationBoundary and its recovery UI.
  preloadScreen(screen).catch(error => console.warn('[Page preload]', screen, error))
}
