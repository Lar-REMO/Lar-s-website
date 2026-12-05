// Keep this query identical to the orientation prompt in styles.css.
export const PORTRAIT_GATE = '(orientation: portrait) and (max-width: 1024px) and (hover: none) and (pointer: coarse)'

// A presentation clock excludes time spent behind the rotation prompt.
export function createPresentationClock(read = () => performance.now()) {
  let pausedAt = null, excluded = 0
  return {
    now(raw = read()) { return (pausedAt ?? raw) - excluded },
    pause() { pausedAt ??= read() },
    resume() { if (pausedAt !== null) { excluded += read() - pausedAt; pausedAt = null } },
  }
}
