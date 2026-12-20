import { useEffect, useState, useSyncExternalStore } from 'react'
import { createDialogueController } from './dialogueController'
export default function useYutaDialogue(initialEntry = 'intro', active = true) {
  const [controller] = useState(() => {
    let storage
    try { storage = window.localStorage } catch { /* Session-only operation. */ }
    return createDialogueController({ storage, initialEntry })
  })
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot, controller.getSnapshot)
  useEffect(() => {
    if (!active) return
    const timer = setInterval(() => { if (!document.hidden) controller.tick() }, 1000)
    return () => clearInterval(timer)
  }, [controller, active])
  return { ...state, controller }
}
