import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense } from 'react'
import { warmScreen } from './pages/pageModules'
import { screenFromUrl } from './lib/pageHistory'
import './styles.css'
import './edition/edition.css'
import './edition/round2.css'
import './edition/touchScroll.css'
import './edition/textSymbols.css'
import './edition/compactLandscape.css'

// Development experiments are loaded separately; the normal App stays unchanged.
const experiment = import.meta.env.DEV ? new URLSearchParams(location.search).get('dev') : null
// Fetch only the requested route alongside App, avoiding an extra import roundtrip.
// Preloading executes no component and leaves visit/animation gates in App.
if (!['ball-intro-test', 'characters', 'genesis-cover-test'].includes(experiment)) {
  warmScreen(screenFromUrl(location.href, import.meta.env.DEV))
}
const Entry = lazy(() => experiment === 'ball-intro-test' ? import('./dev/ballIntro/BallIntroTest') : experiment === 'characters' ? import('./dev/characters/CharactersPage') : experiment === 'genesis-cover-test' ? import('./dev/genesisCover/GenesisCoverTest') : import('./App'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Suspense fallback={null}><Entry /></Suspense>
  </StrictMode>,
)
