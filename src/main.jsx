import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { lazy, Suspense, useEffect, useState } from 'react'
import { warmScreen } from './pages/pageModules'
import { screenFromUrl } from './lib/pageHistory'
import { installDialogueAdvanceFocus } from './lib/dialogueAdvanceFocus'
import { PORTRAIT_GATE } from './lib/portraitGate'
import './edition/edition.css'
import './edition/round2.css'
import './edition/touchScroll.css'
import './edition/textSymbols.css'
import './edition/compactLandscape.css'

const removeDialogueAdvanceFocus = installDialogueAdvanceFocus()
if (import.meta.hot) import.meta.hot.dispose(removeDialogueAdvanceFocus)

// Development experiments are loaded separately; the normal App stays unchanged.
const experiment = import.meta.env.DEV ? new URLSearchParams(location.search).get('dev') : null
// Fetch only the requested route alongside App, avoiding an extra import roundtrip.
// Preloading executes no component and leaves visit/animation gates in App.
const Entry = lazy(() => {
  if (!['ball-intro-test', 'characters', 'genesis-cover-test', 'research-library', 'research-extension'].includes(experiment)) {
    warmScreen(screenFromUrl(location.href, import.meta.env.DEV))
  }
  return experiment === 'research-extension' ? import('./dev/researchExtension/ResearchExtension') : experiment === 'research-library' ? import('./dev/researchLibrary/ResearchLibrary') : experiment === 'ball-intro-test' ? import('./dev/ballIntro/BallIntroTest') : experiment === 'characters' ? import('./dev/characters/CharactersPage') : experiment === 'genesis-cover-test' ? import('./dev/genesisCover/GenesisCoverTest') : import('./App')
})
function OrientationEntry() {
  const [started, setStarted] = useState(() => !matchMedia(PORTRAIT_GATE).matches)
  useEffect(() => {
    const media = matchMedia(PORTRAIT_GATE)
    const update = () => { if (!media.matches) setStarted(true) }
    media.addEventListener('change', update)
    update()
    return () => media.removeEventListener('change', update)
  }, [])
  // Once started, retain the App and its navigation state across rotations.
  return started ? <Suspense fallback={null}><Entry /></Suspense> : null
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <OrientationEntry />
  </StrictMode>,
)
