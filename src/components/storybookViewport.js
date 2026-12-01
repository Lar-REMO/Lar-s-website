import { REFERENCE } from '../edition/desktopLayout.js'
import { containFrame, frameRect } from '../lib/viewport.js'

// Fit the published desktop text area with the same containment scale as the
// existing illustration artboard. Keep its width/font ratio and authored breaks.
export function storyViewportStyle(width, height, stage) {
  const referenceScale = Math.min(REFERENCE.width / stage.width, REFERENCE.height / stage.height)
  const ratio = containFrame(frameRect({ width, height }), stage).scale / referenceScale
  const x = (width - REFERENCE.width * ratio) / 2
  const y = (height - REFERENCE.height * ratio) / 2
  return {
    '--story-render-font-size': `${Math.max(18, REFERENCE.width * .015) * ratio}px`,
    '--story-render-left': `${x + REFERENCE.width * .09 * ratio}px`,
    '--story-render-width': `${REFERENCE.width * .28 * ratio}px`,
    '--story-render-top': `${y + REFERENCE.height * .54 * ratio}px`,
    '--story-label-top': `${y + REFERENCE.height * .4 * ratio}px`,
  }
}
