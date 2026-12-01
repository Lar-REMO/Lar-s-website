// Smooth discrete wheel ticks in the existing scene RAF. Input still owns the
// destination; this never adds travel, overshoot, inertia or an extra loop.
export function followWheelCamera(current, target, seconds, span, reduced = false) {
  if (reduced || span <= 0 || Math.abs(target - current) * span <= .25) return target
  const dt = Math.max(0, Math.min(seconds, .032))
  const next = current + (target - current) * -Math.expm1(-dt / .06)
  return Math.abs(target - next) * span <= .25 ? target : next
}
