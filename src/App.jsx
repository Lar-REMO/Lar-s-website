import { markEarthExplored } from './components/bigTest/earthExplorationStore'
import { installNativeTouchScroll } from './lib/nativeTouchScroll'
import { canonicalScreen, createPageHistory, readPageEntry } from './lib/pageHistory'
import { viewportOrigin } from './lib/viewport'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import BigIntroductionStack from './components/BigIntroductionStack'
import PortalPlaceholderPage from './components/PortalPlaceholderPage'
import CurveTransition from './components/CurveTransition'
import CircularReveal from './components/CircularReveal'
import DestinationBoundary from './components/DestinationBoundary'
import EditionChrome from './edition/EditionChrome'
import useParallax from './edition/useParallax'
import { TOOLS } from './edition/config'
import { PIGMENTS, PAGE_PIGMENTS } from './edition/palette'
const PageEditors = import.meta.env.DEV ? lazy(() => import('./dev/PageEditors')) : null
import TextDraftLayer from './dev/TextDraftLayer'
import { BIG_INTRODUCTION_PAGES } from './components/bigIntroductionPages'
import { getPortalDestination, PORTAL_DESTINATIONS } from './components/portalDestinations'

import { pickReturnTransition, PORTAL_COMICS } from './components/portalComics/config'
import { PortalPageArrival, PageCommit } from './components/portalComics/PortalPageArrival'
import { pageModules, warmScreen } from './pages/pageModules'
import { installPageIntentPreload } from './lib/pagePreload'

const HOME_FADE_ANIMATION = 'home-page-arrive'
const getTextPageId = screen => screen === 'transitioning' ? 'intro' : screen === 'scene' ? 'big-test' : screen === PORTAL_DESTINATIONS.globe ? 'globe-test' : screen === PORTAL_DESTINATIONS.telescope ? 'telescope-test' : screen
const HistoryEntrance = lazy(pageModules.intro)
const ComicIntro = lazy(pageModules.comic)
const HomePage = lazy(pageModules.home)
const BallTest = lazy(pageModules['ball-test'])
const CharactersPage = lazy(pageModules.characters)
const PuzzlePage = lazy(pageModules.puzzle)
const HumanTest = lazy(pageModules['human-test'])
const NaturalTest = lazy(pageModules['natural-test'])
const TelescopeTest = lazy(pageModules.telescope)
const GlobeTest = lazy(pageModules.globe)
const WeatherPage = lazy(pageModules['bottled-weather'])
const BigTest = lazy(pageModules.scene)
const TComicPage = lazy(pageModules['t-comic'])
const COMIC_PAGES = Object.fromEntries(['globe-comic', 'natural-comic', 'human-comic', 'ball-comic'].map(screen => [screen, lazy(pageModules[screen])]))
const isBigTestSession = import.meta.env.DEV && new URLSearchParams(window.location.search).get('dev') === 'big-test'

function App() {
  const [initialEntry] = useState(() => readPageEntry(window, import.meta.env.DEV))
  const initialSnapshot = initialEntry.snapshot
  useEffect(() => installNativeTouchScroll(document), [])
  const [homeMounted, setHomeMounted] = useState(false)
  const [homeRevealed, setHomeRevealed] = useState(initialSnapshot.homeRevealed === true)
  const [indexSignal, setIndexSignal] = useState(0)
  const [sceneReady,setSceneReady] = useState(false)
  // Reload restores this entry's gates; Back must never rewind an entry gate.
  const hasEnteredBig = useRef(initialSnapshot.hasEnteredBig === true)
  const hasEnteredTelescope = useRef(initialSnapshot.hasEnteredTelescope === true)
  const telescopeSettled = useRef(false)
  const globeResourceReady = useRef(false)
  const claimBigFirstEntry = useCallback(() => {
    if (hasEnteredBig.current) return false
    hasEnteredBig.current = true
    return true
  }, [])
  const markTelescopeEntered = useCallback(() => { hasEnteredTelescope.current = true }, [])
  const sceneSettledRef = useRef(false)
  const destinationMounted = useRef(false)
  const portalArrivalReady = useRef(false)
  const pendingScreen = useRef('home')
  const [puzzleArtwork,setPuzzleArtwork] = useState(initialSnapshot.puzzleArtwork || 'genesis-mainart')
  const puzzleHomeScroll=useRef(initialSnapshot.puzzleHomeScroll || 0),restorePuzzleScroll=useRef(null),restorePuzzleFocus=useRef(false)
  const characterHomeScroll = useRef(initialSnapshot.characterHomeScroll || 0), restoreCharacterScroll = useRef(null), restoreCharacterFocus = useRef(false)
  const visitedRef = useRef([])
  const failedExplorationDestinations = useRef(new Set())
  const [screenState, setRenderedScreen] = useState(initialEntry.screen)
  const [returnedFromEntrance, setReturnedFromEntrance] = useState(null)
  const [activePortalInteractionId, setActivePortalInteractionId] = useState(null)
  const [visitedBigPortals, setVisitedBigPortals] = useState(initialSnapshot.visitedBigPortals || [])
  visitedRef.current = visitedBigPortals
  const [bigIntroductionStack, setBigIntroductionStack] = useState([])
  const [bigIntroductionAction, setBigIntroductionAction] = useState(null)
  const [isBigIntroductionOpen, setIsBigIntroductionOpen] = useState(false)
  const clickedBigPortals = useRef(new Set())
  const [comicHomePhase, setComicHomePhase] = useState('idle')
  const [portalReveal, setPortalReveal] = useState(null)
  const [portalCurve, setPortalCurve] = useState(null)
  const portalCurveRef = useRef(null)
  const comicHomePhaseRef = useRef('idle')
  const comicHomeLocked = useRef(false)
  const portalRevealLocked = useRef(false)
  const navigation = useRef(null)
  if (!navigation.current) navigation.current = createPageHistory(window, initialEntry, import.meta.env.DEV)
  const [historySignal, setHistorySignal] = useState(0)
  const homeReturnFocus = useRef(initialSnapshot.homeReturnFocus || null)
  const historyRestore = useRef(initialEntry.screen === 'home' ? { scroll: initialSnapshot.homeScroll || 0 } : null)
  const historyFocus = useRef(null)
  const navigationCallbacks = useRef(null)
  navigationCallbacks.current = { capture: () => ({
    screen: screenState, homeRevealed, hasEnteredBig: hasEnteredBig.current,
    hasEnteredTelescope: hasEnteredTelescope.current, visitedBigPortals: visitedRef.current,
    puzzleArtwork, puzzleHomeScroll: puzzleHomeScroll.current, characterHomeScroll: characterHomeScroll.current,
    homeScroll: screenState === 'home' ? (historyRestore.current?.pending ? historyRestore.current.scroll : window.scrollY) : 0,
    homeReturnFocus: homeReturnFocus.current,
  }) }
  useLayoutEffect(() => navigation.current.start({
    capture: () => navigationCallbacks.current.capture(),
    onPending: () => setHistorySignal(value => value + 1),
  }), [])

  function setScreenState(screen) {
    navigation.current.commit(screen)
    setRenderedScreen(canonicalScreen(screen))
  }

  useEffect(() => {
    const config = Object.values(PORTAL_COMICS).find(item => item.screen === (portalReveal?.destination || screenState) || item.destination === (portalReveal?.destination || screenState))
    if (config) { const image = new Image(); image.src = config.icon }
  }, [portalReveal?.destination, screenState])

  const [introDeparting, setIntroDeparting] = useState(false)

  function portalDestination(portalId, { skipStory = false, replayStory = false } = {}) {
    const comic = PORTAL_COMICS[portalId]
    const shouldReplayStory = replayStory && comic?.replayableStory
    const hasComicContent = Boolean(comic?.story || comic?.panels?.length || comic?.replayableStory)
    const shouldSkipComic = comic && !shouldReplayStory && (skipStory || (portalId !== 'ball' && (!hasComicContent || visitedRef.current.includes(portalId))))
    return shouldSkipComic ? comic.destination : comic?.screen || getPortalDestination(portalId)
  }

  useEffect(() => {
    let timer
    const remove = installPageIntentPreload(document, (screen, tool) => {
      const inLab = ['scene', 'big-test'].includes(screenState)
      const destination = tool ? (inLab ? portalDestination(tool) : TOOLS.find(item => item.id === tool)?.route) : screen
      warmScreen(destination)
      if (screenState !== 'home' || destination !== 'telescope') return
      clearTimeout(timer)
      timer = setTimeout(() => {
        const connection = navigator.connection
        if (document.hidden || connection?.saveData || /2g|3g/.test(connection?.effectiveType)) return
        if (!document.querySelector('[data-preload-tool="telescope"]:is(:hover,:focus-visible):not([inert] *)')) return
        pageModules.telescope().then(module => module.preloadYuta()).catch(() => {})
      }, 220)
    })
    return () => { clearTimeout(timer); remove() }
  }, [screenState])

  function beginComicTransition() {
    if (screenState !== 'intro') return
    warmScreen('comic')
    navigation.current.save()
    setScreenState('transitioning')
  }

  // Keep the panorama opaque until ComicIntro has decoded its existing artwork.
  const handleIntroDestinationReady = useCallback(() => {
    if (screenState === 'transitioning') setIntroDeparting(true)
  }, [screenState])

  // Wait for the actual CSS fade after React commits the departure. A timer
  // started before commit can unmount the panorama before its last frame.
  useEffect(() => {
    if (!introDeparting) return
    let active = true
    const finish = () => {
      if (!active) return
      setScreenState('comic')
      setIntroDeparting(false)
    }
    const host = document.querySelector('.history-viewport[data-leaving="true"]')
    if (host?.getAnimations) {
      const fade = host.getAnimations().find(animation => animation.transitionProperty === 'opacity')
      if (fade?.finished) fade.finished.then(finish, finish)
      else finish()
    } else {
      const timer = window.setTimeout(finish, 900)
      return () => window.clearTimeout(timer)
    }
    return () => { active = false }
  }, [introDeparting])

  function beginComicHomeTransition() {
    if (screenState !== 'comic' || comicHomeLocked.current) return
    navigation.current.save()
    warmScreen('home')
    pendingScreen.current = 'home'
    comicHomeLocked.current = true
    comicHomePhaseRef.current = 'covering'
    setComicHomePhase('covering')
  }

  function handleComicCurveAnimationComplete(completedPhase) {
    if (completedPhase === 'covering' && comicHomePhaseRef.current === 'covering') {
      destinationMounted.current = false
      comicHomePhaseRef.current = 'covered'
      setComicHomePhase('covered')
      setPortalReveal(null)
      portalRevealLocked.current = false
      setIsBigIntroductionOpen(false)
      setScreenState(pendingScreen.current)
      return
    }

    if (completedPhase === 'revealing' && comicHomePhaseRef.current === 'revealing') {
      comicHomePhaseRef.current = 'idle'
      comicHomeLocked.current = false
      setComicHomePhase('idle')
    }
  }

  function handleHomeAnimationEnd(event) {
    if (
      event.target !== event.currentTarget
      || event.animationName !== HOME_FADE_ANIMATION
      || comicHomePhaseRef.current !== 'covered'
    ) return

    handleDestinationMounted()
  }

  function beginEditionReveal() {
    if (comicHomePhaseRef.current !== 'covered' || !destinationMounted.current) return
    if (pendingScreen.current === PORTAL_DESTINATIONS.telescope && !telescopeSettled.current) return
    if (['scene', 'big-test'].includes(pendingScreen.current) && !sceneSettledRef.current) return
    if (pendingScreen.current === PORTAL_DESTINATIONS.globe && !globeResourceReady.current && !failedExplorationDestinations.current.has(PORTAL_DESTINATIONS.globe)) return
    comicHomePhaseRef.current = 'revealing'
    setComicHomePhase('revealing')
  }

  function handleDestinationMounted() {
    destinationMounted.current = true
    beginEditionReveal()
  }

  function editionNavigate(target, { fromHistory = false } = {}) {
    if (comicHomePhaseRef.current !== 'idle' || portalCurveRef.current || portalRevealLocked.current) return
    if (target === screenState) return
    if (target === PORTAL_DESTINATIONS.telescope) telescopeSettled.current = false
    warmScreen(target)
    if (!fromHistory) {
      if (screenState === 'home') homeReturnFocus.current = target === 'characters' ? '.hc-enter' : target === 'puzzle' ? '.pg-artwork' : null
      if (screenState === 'home' && target === 'puzzle') puzzleHomeScroll.current=window.scrollY
      if (screenState === 'puzzle' && target === 'home') {restorePuzzleScroll.current=puzzleHomeScroll.current;restorePuzzleFocus.current=true}
      if (screenState === 'home' && target === 'characters') characterHomeScroll.current = window.scrollY
      if (screenState === 'characters' && target === 'home') {
        restoreCharacterScroll.current = characterHomeScroll.current
        restoreCharacterFocus.current = true
      }
      navigation.current.save()
    }
    if (target === PORTAL_DESTINATIONS.globe) {
      globeResourceReady.current = false
      failedExplorationDestinations.current.delete(PORTAL_DESTINATIONS.globe)
    }
    if (['scene', 'big-test'].includes(target)) { sceneSettledRef.current = false; setSceneReady(false) }
    if (!fromHistory) setHomeRevealed(true)
    pendingScreen.current = target
    comicHomeLocked.current = true
    comicHomePhaseRef.current = 'covering'
    setComicHomePhase('covering')
    // Discard an old portal only after the universal curtain fully covers it.
  }
  function editionTool(id) {
    if (['scene','big-test'].includes(screenState)) openPortal(id)
    else editionNavigate(TOOLS.find(tool => tool.id === id)?.route || 'scene')
  }

  const isHomeVisible = screenState === 'home'
  useLayoutEffect(() => { if (!isHomeVisible) setHomeMounted(false) }, [isHomeVisible])
  function handleHomeMounted() { setHomeMounted(true); handleDestinationMounted() }
  // Home alone owns document scrolling. Switch only after the curtain covers
  // the old screen, and before the existing Home restoration effects run.
  useLayoutEffect(() => {
    const root = document.documentElement
    const previous = root.getAttribute('data-genesis-scroll')
    root.setAttribute('data-genesis-scroll', isHomeVisible ? 'home' : 'fullscreen')
    window.scrollTo({ left: 0, top: 0, behavior: 'instant' })
    return () => {
      if (previous === null) root.removeAttribute('data-genesis-scroll')
      else root.setAttribute('data-genesis-scroll', previous)
    }
  }, [screenState, isHomeVisible])
  const isTComicScreen = screenState === 't-comic'
  const isPortalComicScreen = Boolean(COMIC_PAGES[screenState])
  const devPageId = getTextPageId(screenState)
  const isSceneVisible = screenState === 'scene' || screenState === 'big-test'
  useEffect(()=>{if(!isSceneVisible){sceneSettledRef.current=false;setSceneReady(false)}},[isSceneVisible])
  const isGlobeVisible = screenState === PORTAL_DESTINATIONS.globe
  const isTelescopeVisible = screenState === PORTAL_DESTINATIONS.telescope
  const isWeatherVisible = screenState === PORTAL_DESTINATIONS.potion
  const isPortalPlaceholderVisible = Object.values(PORTAL_DESTINATIONS).includes(screenState) && !isGlobeVisible && !isTelescopeVisible && !isWeatherVisible
  const isGlobeTestVisible = screenState === 'globe-test'
  const isTelescopeTestVisible = screenState === 'telescope-test'
  const isBallTestVisible = screenState === 'ball-test'
  // Only pages with pointer-driven artwork need the inherited CSS variables.
  useParallax(isHomeVisible || isSceneVisible || isGlobeVisible || isTelescopeVisible ||
    isGlobeTestVisible || isTelescopeTestVisible || isBallTestVisible || isWeatherVisible)
  const isHumanTestVisible = screenState === 'human-test'
  const isNaturalTestVisible = screenState === 'natural-test'
  const isPuzzleVisible = screenState === 'puzzle'
  const isCharactersVisible = screenState === 'characters'
  const isPortalPageVisible = isPuzzleVisible || isCharactersVisible || isWeatherVisible || isBallTestVisible || isHumanTestVisible || isNaturalTestVisible || isTelescopeTestVisible || isGlobeTestVisible || isGlobeVisible || isTelescopeVisible || isPortalPlaceholderVisible
  // The characters and puzzle → Home round trips restore a scroll position.
  // Restore under the existing paper curtain, before its reveal animation.
  useLayoutEffect(() => {
    if (!isHomeVisible || !homeMounted || restoreCharacterScroll.current === null) return
    window.scrollTo({ top: restoreCharacterScroll.current, behavior: 'instant' })
    restoreCharacterScroll.current = null
  }, [isHomeVisible, homeMounted])
  useEffect(() => {
    if (!isHomeVisible || !homeMounted || comicHomePhase !== 'idle' || !restoreCharacterFocus.current) return
    restoreCharacterFocus.current = false
    document.querySelector('.hc-enter')?.focus({ preventScroll: true })
  }, [isHomeVisible, homeMounted, comicHomePhase])
  useLayoutEffect(()=>{if(isHomeVisible && homeMounted && restorePuzzleScroll.current!==null){window.scrollTo({top:restorePuzzleScroll.current,behavior:'instant'});restorePuzzleScroll.current=null}},[isHomeVisible,homeMounted])
  useEffect(()=>{if(isHomeVisible && homeMounted && comicHomePhase==='idle' && restorePuzzleFocus.current){restorePuzzleFocus.current=false;document.querySelector('.pg-artwork')?.focus({preventScroll:true})}},[isHomeVisible,homeMounted,comicHomePhase])
  useLayoutEffect(() => {
    if (!isHomeVisible) { historyRestore.current = null; return }
    if (!homeMounted || !historyRestore.current) return
    const restore = historyRestore.current
    restore.pending = true
    const apply = () => window.scrollTo({ left: 0, top: Math.max(0, restore.scroll || 0), behavior: 'instant' })
    apply()
    // Home's ResizeObservers finish its document height after the first layout.
    // A reload near the footer must not save an initially clamped position.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        apply(); restore.pending = false; navigation.current.save()
      })
    })
    // Retain through StrictMode's mount-effect replay; clear when Home leaves.
    return () => cancelAnimationFrame(frame)
  }, [isHomeVisible, homeMounted])
  // Save after the phase-one scroll reset and all Home restoration effects.
  useLayoutEffect(() => { if (!isHomeVisible || homeMounted) navigation.current.save() })
  const activePortalRevealDestination = portalReveal?.destination || (isTComicScreen || isPortalComicScreen ? screenState : null)

  function enterMainScene(event) {
    event?.preventDefault()
    warmScreen('scene')
    setScreenState(isBigTestSession ? 'big-test' : 'scene')
  }

  function openPortal(portalId, revealOrigin, { skipStory = false, replayStory = false } = {}) {
    const destination = portalDestination(portalId, { skipStory, replayStory })
    if (!destination || portalRevealLocked.current || portalCurveRef.current || comicHomePhaseRef.current !== 'idle') return false
    if (destination === PORTAL_DESTINATIONS.telescope) telescopeSettled.current = false
    warmScreen(destination)
    navigation.current.save()
    failedExplorationDestinations.current.delete(destination)
    if (portalId === 'globe') globeResourceReady.current = false
    portalRevealLocked.current = true
    setReturnedFromEntrance(null)
    setActivePortalInteractionId(portalId)
    if (portalId !== 'globe') setIsBigIntroductionOpen(false)
    setPortalReveal({
      destination,
      origin: revealOrigin || getViewportCenter(),
      ready: false,
    })
    return true
  }

  function returnFromPortal(portalId) {
    if (portalCurveRef.current || comicHomePhaseRef.current !== 'idle' || (portalReveal && screenState !== portalReveal.destination)) return
    warmScreen('scene')
    navigation.current.save()
    if ((isPortalPageVisible || isTComicScreen || isPortalComicScreen) && PORTAL_COMICS[portalId]) {
      const next = { portalId, phase: 'covering', returning: true, markVisited: isPortalPageVisible, theme: pickReturnTransition(portalId) }
      portalCurveRef.current = next
      portalArrivalReady.current = false
      setPortalCurve(next)
      portalRevealLocked.current = true
      return
    }
    completePortalReturn(portalId)
  }

  function completePortalReturn(portalId, markVisited = true) {
    sceneSettledRef.current = false
    setSceneReady(false)
    portalRevealLocked.current = false
    setPortalReveal(null)
    setReturnedFromEntrance(portalId)
    if (portalId && markVisited) {
      setVisitedBigPortals(currentPortals => (
        currentPortals.includes(portalId)
          ? currentPortals
          : [...currentPortals, portalId]
      ))
    }
    setActivePortalInteractionId(null)
    setScreenState(isBigTestSession ? 'big-test' : 'scene')
  }

  function openBigIntroduction(interactionId) {
    const existingItem = bigIntroductionStack.find(item => item.interactionId === interactionId)
    let newItem = null

    if (!existingItem) {
      const imageSrc = BIG_INTRODUCTION_PAGES[interactionId]
      if (!imageSrc) return
      newItem = {
        interactionId,
        imageSrc,
        offsetX: Math.random() * 24 - 12,
        offsetY: Math.random() * 20 - 10,
        rotation: Math.random() * 4 - 2,
      }
    }

    setBigIntroductionStack(currentStack => {
      const existingIndex = currentStack.findIndex(item => item.interactionId === interactionId)
      let nextStack
      if (existingIndex >= 0 && existingIndex === currentStack.length - 1) nextStack = currentStack
      else if (existingIndex >= 0) {
        const existingItem = currentStack[existingIndex]
        nextStack = [
          ...currentStack.slice(0, existingIndex),
          ...currentStack.slice(existingIndex + 1),
          existingItem,
        ]
      } else nextStack = newItem ? [...currentStack, newItem] : currentStack
      return nextStack
    })
    if (BIG_INTRODUCTION_PAGES[interactionId]) markEarthExplored(interactionId)
    setBigIntroductionAction(null)
    setIsBigIntroductionOpen(true)
  }

  function handleBigObjectSelect(interactionId, revealOrigin, focusObject) {
    if (!clickedBigPortals.current.has(interactionId)) {
      if (openPortal(interactionId, revealOrigin)) clickedBigPortals.current.add(interactionId)
      return
    }
    focusObject?.()
    openBigIntroduction(interactionId)
    setBigIntroductionAction({
      interactionId,
      revealOrigin,
      replayableStory: Boolean(PORTAL_COMICS[interactionId]?.replayableStory),
    })
  }

  function closeBigIntroduction() {
    setIsBigIntroductionOpen(false)
    setBigIntroductionAction(null)
  }

  function hasBigIntroduction(interactionId) {
    return Boolean(BIG_INTRODUCTION_PAGES[interactionId])
  }

  function beginPortalComicTransition(portalId) {
    if (portalCurveRef.current || screenState !== PORTAL_COMICS[portalId]?.screen) return
    if (portalId === 'telescope') telescopeSettled.current = false
    warmScreen(PORTAL_COMICS[portalId].destination)
    navigation.current.save()
    const next = { portalId, phase: 'covering' }
    portalCurveRef.current = next
    portalArrivalReady.current = false
    setPortalCurve(next)
  }

  function handlePortalCurveComplete(phase) {
    const current = portalCurveRef.current
    if (!current || current.phase !== phase) return
    if (phase === 'covering') {
      const next = { ...current, phase: 'covered' }
      portalCurveRef.current = next
      portalArrivalReady.current = false
      setPortalCurve(next)
      setPortalReveal(null)
      if (current.returning) completePortalReturn(current.portalId, current.markVisited)
      else {
        const destination = PORTAL_COMICS[current.portalId].destination
        if (destination === PORTAL_DESTINATIONS.globe) globeResourceReady.current = false
        setScreenState(destination)
      }
    } else if (phase === 'revealing') {
      portalCurveRef.current = null
      setPortalCurve(null)
      portalRevealLocked.current = false
    }
  }

  function revealPortalDestination() {
    portalArrivalReady.current = true
    tryRevealPortalDestination()
  }

  function tryRevealPortalDestination() {
    const current = portalCurveRef.current
    // Reveal the destination once its page is mounted; the globe model loads independently.
    if (current?.phase !== 'covered' || !portalArrivalReady.current || (current.returning && !sceneSettledRef.current)) return
    if (!current.returning && current.portalId === 'telescope' && !telescopeSettled.current) return
    if (!current.returning && !failedExplorationDestinations.current.has(PORTAL_COMICS[current.portalId]?.destination)) markEarthExplored(current.portalId)
    const next = { ...current, phase: 'revealing' }
    portalCurveRef.current = next
    setPortalCurve(next)
  }

  function getViewportCenter() {
    return viewportOrigin()
  }

  function handlePortalRevealComplete() {
    if (!portalRevealLocked.current || !portalReveal || !portalReveal.ready || portalCurveRef.current) return
    portalRevealLocked.current = false
    const tool = TOOLS.find(tool => tool.route === portalReveal.destination)
    if (tool && !failedExplorationDestinations.current.has(portalReveal.destination)) markEarthExplored(tool.id)
    if (portalReveal.destination === PORTAL_DESTINATIONS.globe) {
      setIsBigIntroductionOpen(false)
      setBigIntroductionAction(null)
    }
    setScreenState(portalReveal.destination)
  }

  function handlePortalMounted(destination) {
    if (destination === PORTAL_DESTINATIONS.potion || destination === PORTAL_DESTINATIONS.telescope) return
    setPortalReveal(current => current?.destination === destination && !current.ready ? { ...current, ready: true } : current)
  }

  function handleTelescopePrepared() {
    telescopeSettled.current = true
    setPortalReveal(current => current?.destination === PORTAL_DESTINATIONS.telescope && !current.ready ? { ...current, ready: true } : current)
    tryRevealPortalDestination()
    beginEditionReveal()
  }

  function handleGlobeReady() {
    globeResourceReady.current = true
    failedExplorationDestinations.current.delete(PORTAL_DESTINATIONS.globe)
    if (screenState === PORTAL_DESTINATIONS.globe && !portalCurveRef.current && !portalReveal) {
      markEarthExplored('globe')
    }
    setPortalReveal(current => current?.destination === PORTAL_DESTINATIONS.globe && !current.ready ? { ...current, ready: true } : current)
    tryRevealPortalDestination()
    beginEditionReveal()
  }

  function handleGlobeError() {
    globeResourceReady.current = false
    failedExplorationDestinations.current.add(PORTAL_DESTINATIONS.globe)
    setPortalReveal(current => current?.destination === PORTAL_DESTINATIONS.globe && !current.ready ? { ...current, ready: true } : current)
    tryRevealPortalDestination()
    beginEditionReveal()
  }

  function handleWeatherReady() {
    setPortalReveal(current => current?.destination === PORTAL_DESTINATIONS.potion && !current.ready ? {...current,ready:true} : current)
  }

  function handleSceneResourceStatus(status) {
    // Retry/direct scene entry reuses the same curtain; never show an empty
    // replacement canvas while the next required model is being prepared.
    if (status === 'loading' && isSceneVisible && comicHomePhaseRef.current === 'idle' && !portalCurveRef.current) {
      pendingScreen.current = screenState
      comicHomeLocked.current = true
      comicHomePhaseRef.current = 'covering'
      setComicHomePhase('covering')
    }
    sceneSettledRef.current = status === 'ready' || status === 'error'
    setSceneReady(status === 'ready')
    if(sceneSettledRef.current) { tryRevealPortalDestination(); beginEditionReveal() }
  }

  function renderPortalDestination(destination) {
    if (destination === 'puzzle') return <PuzzlePage artworkId={puzzleArtwork} onBack={() => editionNavigate('home')} />
    if (destination === 'characters') return <CharactersPage onBack={() => editionNavigate('home')} />
    if (destination === PORTAL_DESTINATIONS.potion) return <WeatherPage onReady={handleWeatherReady} onBack={() => returnFromPortal('potion')} onHome={() => editionNavigate('home')} />
    if (destination === 'ball-test') return <BallTest onBack={() => returnFromPortal('ball')} />
    if (destination === 'human-test') return <HumanTest onNavigate={editionNavigate} revealOnMount={!portalReveal && !portalCurve && comicHomePhase === 'idle'} entranceReady={comicHomePhase === 'idle' && !portalCurve && (!portalReveal || screenState === portalReveal.destination)} onBack={() => returnFromPortal('book-close1')} />
    if (destination === 'natural-test') return <NaturalTest onNavigate={editionNavigate} revealOnMount={!portalReveal && !portalCurve && comicHomePhase === 'idle'} entranceReady={comicHomePhase === 'idle' && !portalCurve && (!portalReveal || screenState === portalReveal.destination)} onBack={() => returnFromPortal('book-open1')} />
    const ComicPage = COMIC_PAGES[destination]
    if (ComicPage) {
      const portalId = Object.keys(PORTAL_COMICS).find(id => PORTAL_COMICS[id].screen === destination)
      return <ComicPage onContinue={() => beginPortalComicTransition(portalId)} onBack={() => returnFromPortal(portalId)} />
    }
    if (destination === 't-comic') return <TComicPage onComplete={() => beginPortalComicTransition('telescope')} onBack={() => returnFromPortal('telescope')} />
    if (destination === PORTAL_DESTINATIONS.globe) {
      return <GlobeTest animateEntrance onModelReady={handleGlobeReady} onModelError={handleGlobeError} onBack={() => returnFromPortal('globe')} />
    }
    if (destination === PORTAL_DESTINATIONS.telescope) {
      return <TelescopeTest
        initialEntry={hasEnteredTelescope.current ? 'welcome' : 'intro'}
        onPrepared={handleTelescopePrepared}
        presented={!transitionBusy}
        onEntered={markTelescopeEntered}
        onBack={() => returnFromPortal('telescope')}
      />
    }
    return <PortalPlaceholderPage onBack={() => returnFromPortal(destination)} />
  }

  function renderPageEditors(pageId) {
    return <Suspense fallback={null}><PageEditors pageId={pageId} busy={comicHomePhase !== 'idle' || Boolean(portalCurve) || Boolean(portalReveal && screenState !== portalReveal.destination)} /></Suspense>
  }

  function handleDestinationError(destination) {
    if (destination === PORTAL_DESTINATIONS.telescope) telescopeSettled.current = true
    failedExplorationDestinations.current.add(destination)
    if (['scene', 'big-test'].includes(destination)) handleSceneResourceStatus('error')
    handleDestinationMounted()
    // A mounted recovery screen is a terminal failure, not resource success.
    setPortalReveal(current => current?.destination === destination && !current.ready ? { ...current, ready: true } : current)
    revealPortalDestination()
  }

  const transitionBusy = comicHomePhase !== 'idle' || Boolean(portalCurve) || Boolean(portalReveal && screenState !== portalReveal.destination)

  useEffect(() => {
    if (transitionBusy || screenState === 'transitioning') return
    const entry = navigation.current.takePending()
    if (!entry) return
    const snapshot = entry.snapshot
    homeReturnFocus.current = snapshot.homeReturnFocus || null
    // These are visit gates, not page-local progress: older entries cannot
    // make an already-seen welcome or Home reveal play for a second time.
    hasEnteredBig.current ||= snapshot.hasEnteredBig === true
    hasEnteredTelescope.current ||= snapshot.hasEnteredTelescope === true
    setHomeRevealed(value => value || snapshot.homeRevealed === true)
    const departedPortal = Object.keys(PORTAL_COMICS).find(id => PORTAL_COMICS[id].destination === screenState)
    setVisitedBigPortals(value => [...new Set([...value, ...(snapshot.visitedBigPortals || []), ...(departedPortal ? [departedPortal] : [])])])
    if (entry.screen === 'scene') {
      const returnedPortal = departedPortal || Object.keys(PORTAL_COMICS).find(id => PORTAL_COMICS[id].screen === screenState)
      setReturnedFromEntrance(returnedPortal || null)
      setActivePortalInteractionId(null)
    }
    if (snapshot.puzzleArtwork) setPuzzleArtwork(snapshot.puzzleArtwork)
    puzzleHomeScroll.current = snapshot.puzzleHomeScroll || 0
    characterHomeScroll.current = snapshot.characterHomeScroll || 0
    if (entry.screen === 'home') {
      historyFocus.current = ['.hc-enter', '.pg-artwork'].includes(snapshot.homeReturnFocus) ? snapshot.homeReturnFocus : null
      if (entry.screen === screenState) window.scrollTo({ left: 0, top: snapshot.homeScroll || 0, behavior: 'instant' })
      else historyRestore.current = { scroll: snapshot.homeScroll || 0 }
    }
    if (entry.screen === screenState) navigation.current.commit(entry.screen)
    else editionNavigate(entry.screen, { fromHistory: true })
  }, [historySignal, transitionBusy, screenState])
  useEffect(() => {
    if (!isHomeVisible || !homeMounted || transitionBusy || !historyFocus.current) return
    document.querySelector(historyFocus.current)?.focus({ preventScroll: true })
    historyFocus.current = null
  }, [isHomeVisible, homeMounted, transitionBusy, historySignal])

  function returnToMainPage() { editionNavigate('home') }


  return (
    <>
      <div className="site-shell codex-edition" data-edition-page={screenState} data-page-layout={isHomeVisible ? 'home' : 'fullscreen'} inert={transitionBusy || undefined}>
      {activePortalRevealDestination && (
        <CircularReveal
          origin={portalReveal?.origin}
          isRevealing={Boolean(portalReveal) && screenState !== portalReveal.destination}
          ready={portalReveal?.ready !== false}
          onRevealComplete={handlePortalRevealComplete}
        >
          <Suspense fallback={null}><DestinationBoundary key={activePortalRevealDestination} onError={() => handleDestinationError(activePortalRevealDestination)}><PortalPageArrival onMounted={() => { handlePortalMounted(activePortalRevealDestination); handleDestinationMounted() }}>{renderPortalDestination(activePortalRevealDestination)}</PortalPageArrival></DestinationBoundary></Suspense>
          {!import.meta.env.DEV && activePortalRevealDestination !== 't-comic' && <TextDraftLayer pageId={getTextPageId(activePortalRevealDestination)} />}
        </CircularReveal>
      )}
      {(screenState === 'intro' || screenState === 'transitioning') && <Suspense fallback={null}><DestinationBoundary onError={() => handleDestinationError('intro')}><PageCommit onMounted={handleDestinationMounted}><HistoryEntrance onEnter={beginComicTransition} disabled={screenState === 'transitioning'} leaving={introDeparting} /></PageCommit></DestinationBoundary></Suspense>}
      {(screenState === 'comic' || screenState === 'transitioning') && <Suspense fallback={null}><DestinationBoundary onError={() => { handleIntroDestinationReady(); handleDestinationError('comic') }}><PageCommit onMounted={handleDestinationMounted}><div inert={screenState === 'transitioning' ? true : undefined}><ComicIntro onContinue={beginComicHomeTransition} onReady={handleIntroDestinationReady} /></div></PageCommit></DestinationBoundary></Suspense>}
          {!portalReveal && isPortalPageVisible && <Suspense fallback={null}>
            <DestinationBoundary key={screenState} onError={() => handleDestinationError(screenState)}><PortalPageArrival onMounted={handleDestinationMounted} animate={Boolean(portalCurve) && portalCurve.phase !== 'covering'} onReady={revealPortalDestination}>{renderPortalDestination(screenState === 'globe-test' ? 'globe' : screenState === 'telescope-test' ? 'telescope' : screenState)}</PortalPageArrival></DestinationBoundary>
          </Suspense>}
          {isSceneVisible && <Suspense fallback={null}><DestinationBoundary key={screenState} onError={() => handleDestinationError(screenState)}><PortalPageArrival onMounted={handleDestinationMounted} animate={Boolean(portalCurve) && portalCurve.phase !== 'covering'} onReady={revealPortalDestination}><BigTest claimWelcome={claimBigFirstEntry} checklistReady={sceneReady && comicHomePhase === 'idle' && !portalCurve && !portalReveal} onResourceStatus={handleSceneResourceStatus} onBack={returnToMainPage} returnedFromEntrance={returnedFromEntrance} onPortalSelect={openPortal} onBigObjectSelect={handleBigObjectSelect} onOpenIntroduction={openBigIntroduction} onCloseIntroduction={closeBigIntroduction} visitedBigPortals={visitedBigPortals} hasBigIntroduction={hasBigIntroduction} /></PortalPageArrival></DestinationBoundary></Suspense>}
      {isHomeVisible && <Suspense fallback={null}><DestinationBoundary onError={() => handleDestinationError('home')}><HomePage
        onMounted={handleHomeMounted} onNavigate={editionNavigate} onTool={editionTool}
        onHome={() => { setHomeRevealed(true); window.scrollTo({top:0,behavior:'smooth'}) }}
        onIndex={() => {setHomeRevealed(true);setIndexSignal(v=>v+1)}}
        homeRevealed={homeRevealed} onRevealComplete={() => setHomeRevealed(true)}
        puzzleArtwork={puzzleArtwork} onPuzzleSelect={setPuzzleArtwork}
        onPuzzleEnter={id => {setPuzzleArtwork(id);editionNavigate('puzzle')}}
        onAnimationEnd={handleHomeAnimationEnd}
      /></DestinationBoundary></Suspense>}
      </div>
      {isSceneVisible && (
        <BigIntroductionStack
          stack={bigIntroductionStack}
          isOpen={isBigIntroductionOpen}
          actions={bigIntroductionAction}
          onEnter={portalId => {
            const origin = bigIntroductionAction?.revealOrigin
            openPortal(portalId, origin, { skipStory: true })
          }}
          onReplayStory={portalId => {
            const origin = bigIntroductionAction?.revealOrigin
            openPortal(portalId, origin, { replayStory: true })
          }}
        />
      )}
      <CurveTransition
        phase={comicHomePhase}
        theme={{background:PAGE_PIGMENTS[pendingScreen.current] || PIGMENTS.paper,squareColor:pendingScreen.current === 'natural-test' ? PORTAL_COMICS['book-open1'].squareColor : PIGMENTS.butter,icon:TOOLS.find(tool=>tool.route===pendingScreen.current)?.icon || TOOLS[0].icon}}
        onAnimationComplete={handleComicCurveAnimationComplete}
      />
      <CurveTransition phase={portalCurve?.phase || 'idle'} theme={portalCurve ? portalCurve.theme || PORTAL_COMICS[portalCurve.portalId] : undefined} onAnimationComplete={handlePortalCurveComplete} />
      {!import.meta.env.DEV && !portalReveal && isPortalPageVisible && <TextDraftLayer pageId={devPageId} />}
      {import.meta.env.DEV && renderPageEditors(getTextPageId(activePortalRevealDestination || screenState))}
      <EditionChrome sceneReady={sceneReady} screen={screenState} onNavigate={editionNavigate} onTool={editionTool} visited={visitedBigPortals} openSignal={indexSignal} paperOpen={isBigIntroductionOpen && isSceneVisible} onClosePaper={() => {closeBigIntroduction(); window.dispatchEvent(new CustomEvent('edition-reset-view'))}} busy={comicHomePhase !== 'idle' || Boolean(portalCurve) || Boolean(portalReveal && screenState !== portalReveal.destination)} />
    </>
  )
}

export default App
