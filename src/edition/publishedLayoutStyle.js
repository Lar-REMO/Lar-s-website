// Authored Home labels use inline desktop pixels, so CSS rules alone cannot
// resize them. Resolve to exactly the original pixels outside compact mode.
export function publishedLayoutStyle(style = {}) {
  const lengths=new Set(['fontSize','letterSpacing','width','maxWidth','height','maxHeight','translate'])
  return Object.fromEntries(Object.entries(style).map(([key,value])=>[key,
    lengths.has(key) && typeof value==='string' && !value.includes('--genesis-ui-unit')
      ? value.replace(/(-?\d*\.?\d+)px\b/g,'calc($1 * var(--genesis-ui-unit, 1px))')
      : value,
  ]))
}
