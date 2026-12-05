function parseWebsite(value) {
  const raw = value.trim()
  const link = /^\[(?:\\.|[^\]\\])*\]\(\s*(?:<([^<>\s]+)>|(\S+?))(?:\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\([^)]*\)))?\s*\)$/.exec(raw)
  if (raw.startsWith('[') && !link) throw new Error('expected a URL or [label](URL) link')
  const destination = link ? link[1] ?? link[2] : raw
  if (link && !link[1]) {
    let depth = 0
    for (let i = 0; i < destination.length; i++) {
      if (destination[i] === '\\') { i++; continue }
      if (destination[i] === '(') depth++
      if (destination[i] === ')' && --depth < 0) throw new Error('unbalanced link destination')
    }
    if (depth) throw new Error('unbalanced link destination')
  }
  if (/\s|[\u0000-\u001f\u007f]/.test(destination)) throw new Error('URL contains whitespace or control characters')
  const url = new URL(destination.replace(/\\([\\()[\]<>])/g, '$1'))
  if (url.protocol !== 'https:') throw new Error('website must use HTTPS')
  return url.href
}

// Isolate bad records so a content edit cannot break the map or dialogue module.
export function parseRecommendations(markdown, avatarUrls = {}, { onError = error => console.error('[Recommendations]', error.message) } = {}) {
  const recommendations = [], ids = new Set()
  for (const section of markdown.split(/^## /m).slice(1)) {
    const id = section.split(/\r?\n/, 1)[0].trim()
    const fields = Object.fromEntries(section.split(/\r?\n/).flatMap(line => {
      const match = line.match(/^- ([a-zA-Z]+):\s*(.*)$/)
      return match ? [[match[1], match[2]]] : []
    }))
    const name = [fields.characterName, fields.locationName].filter(Boolean).join('／') || id
    let field = 'record'
    try {
      const required = ['characterId', 'characterName', 'locationName', 'englishName', 'country',
        'quote', 'introduction', 'visitInfo', 'latitude', 'longitude', 'website', 'avatarPath', 'photoPath']
      const missing = required.filter(key => !fields[key]?.trim())
      if (missing.length) { field = missing.join(', '); throw new Error(`missing required fields: ${field}`) }
      field = 'characterId'
      if (id !== fields.characterId) throw new Error('id does not match section heading')
      if (ids.has(id)) throw new Error('duplicate character ID')
      const latitude = Number(fields.latitude), longitude = Number(fields.longitude)
      const zoom = fields.zoom === undefined ? 12 : Number(fields.zoom)
      field = 'latitude'
      if (!Number.isFinite(latitude) || Math.abs(latitude) > 90) throw new Error('invalid latitude')
      field = 'longitude'
      if (!Number.isFinite(longitude) || Math.abs(longitude) > 180) throw new Error('invalid longitude')
      field = 'zoom'
      if (!Number.isFinite(zoom) || zoom < 1 || zoom > 16) throw new Error('invalid zoom')
      field = 'website'
      const website = parseWebsite(fields.website)
      recommendations.push({ id, ...fields, website, latitude, longitude, zoom, avatarSrc: avatarUrls[fields.avatarPath] ?? null })
      ids.add(id)
    } catch (error) {
      onError({ id, name, field, message: `Recommendation "${id}" (${name}), ${field}: ${error.message}` })
    }
  }
  return recommendations
}
