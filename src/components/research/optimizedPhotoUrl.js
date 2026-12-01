import optimized from 'virtual:genesis-optimized-public-images'
import { photoUrl as originalPhotoUrl } from './photoUrl.js'

// Keep editorial/licensing records and source paths intact; the verified build
// manifest supplies only smaller, pixel-identical derivatives with Vite's base.
export function photoUrl(source) {
  return optimized[source] ?? originalPhotoUrl(source)
}
