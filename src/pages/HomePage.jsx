import { useLayoutEffect } from 'react'
import HomeGeometry from '../components/main/HomeGeometry'
import HomeCharacters from '../components/main/HomeCharacters'
import HomePuzzleGallery from '../components/main/HomePuzzleGallery'
import HomeWishbox from '../components/main/HomeWishbox'
import HomeAuthor from '../components/main/HomeAuthor'
import HomeCredits from '../components/main/HomeCredits'
import HomeHistory from '../components/main/HomeHistory'
import Header from '../components/Header'
import HeroSection from '../components/HeroSection'
import ExploreSection from '../components/ExploreSection'
import Footer from '../components/Footer'

export default function HomePage({ onMounted, onNavigate, onTool, onHome, onIndex, homeRevealed, onRevealComplete, puzzleArtwork, onPuzzleSelect, onPuzzleEnter, onAnimationEnd }) {
  // Run after the lazy subtree commits, before App restores Home's scroll.
  useLayoutEffect(() => { onMounted() }, [])
  return <>
        <Header onHome={onHome} onExplore={() => onNavigate('scene')} onStory={() => onNavigate('comic')} onIndex={onIndex} />
        <main
          className="home-content is-home-entering"
          onAnimationEnd={onAnimationEnd}
        >
          <HomeGeometry />
          <HeroSection onEnter={() => onNavigate('scene')} isHomeVisible={true} revealed={homeRevealed} onRevealComplete={onRevealComplete} onTool={onTool} />
          <ExploreSection onTool={onTool} />
          <HomeHistory />
          <HomeCharacters onEnter={() => onNavigate('characters')} />
          <HomePuzzleGallery selectedId={puzzleArtwork} onSelect={onPuzzleSelect} onEnter={onPuzzleEnter} />
          <HomeWishbox />
          <HomeAuthor />
          <HomeCredits />
        </main>
        <Footer textEditable={true} />
  </>
}
