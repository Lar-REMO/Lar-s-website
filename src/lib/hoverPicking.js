// Drained by the scene's existing frame loop; never owns an RAF or listeners.
export function createHoverPicking() {
  const pointers = new Map()
  let pending = null, dragging = false
  const sample = event => ({ clientX: event.clientX, clientY: event.clientY, pointerType: event.pointerType })
  return {
    get dragging() { return dragging },
    down(event) {
      pointers.set(event.pointerId, sample(event))
      if (pointers.size > 1) dragging = true
      if (dragging) pending = null
    },
    move(event) {
      const start = pointers.get(event.pointerId)
      if (start && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 6) dragging = true
      pending = dragging ? null : sample(event)
    },
    up(event) {
      const start = pointers.get(event.pointerId)
      const moved = dragging || Boolean(start && Math.hypot(event.clientX - start.clientX, event.clientY - start.clientY) > 6)
      pointers.delete(event.pointerId)
      if (!pointers.size) {
        dragging = false
        pending = event.pointerType === 'touch' ? null : sample(event)
      }
      return moved
    },
    take() { const value = dragging ? null : pending; pending = null; return value },
    clear() { pending = null },
    cancel() { pointers.clear(); pending = null; dragging = false },
  }
}
