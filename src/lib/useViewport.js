import { useSyncExternalStore } from 'react'
import { getViewportSnapshot, subscribeViewport } from './viewport'

export default function useViewport() {
  return useSyncExternalStore(subscribeViewport, getViewportSnapshot, getViewportSnapshot)
}
