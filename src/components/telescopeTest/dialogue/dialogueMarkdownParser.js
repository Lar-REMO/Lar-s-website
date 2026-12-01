const GROUP_ID = /^[a-z][a-z0-9-]*$/
const SEGMENT_ID = /^[a-z][a-z0-9-]*(?::[1-9]\d*)?$/

export function parseTelescopeDialogueMarkdown(source) {
  const sections = source.replace(/\r\n?/g, '\n').split(/(?=^##[ \t]+)/m)
  const yuta = {}, modes = {}, groupIds = new Set(), segmentIds = new Set()

  for (const section of sections) {
    const heading = section.match(/^##[ \t]+([^\n]+)$/m)
    if (!heading) continue
    const id = heading[1].trim()
    if (!GROUP_ID.test(id)) throw new Error(`Invalid telescope dialogue group ID: ${id}`)
    if (groupIds.has(id)) throw new Error(`Duplicate telescope dialogue group: ${id}`)
    groupIds.add(id)

    const triggers = [...section.matchAll(/<!--\s*trigger:\s*(entry|hint|random|favorite|chat|mode)(?:,\s*count:\s*(\d+))?\s*-->/g)]
    if (triggers.length !== 1) throw new Error(`Dialogue group "${id}" needs exactly one trigger marker`)
    const [, type, countText] = triggers[0]
    const trigger = { type, ...(countText ? { count: Number(countText) } : {}) }
    if (countText && (!Number.isSafeInteger(trigger.count) || trigger.count < 1)) {
      throw new Error(`Invalid trigger count for dialogue group "${id}"`)
    }

    const segmentHeadings = [...section.matchAll(/^###\s+[^\n]+$/gm)]
    const segments = [...section.matchAll(/^###\s+([a-z][a-z0-9-]*(?::[1-9]\d*)?)\s+\|\s*動作:\s*([^\n]+)\n\n~~~text\n([\s\S]*?)\n~~~(?=\n|$)/gm)]
    if (!segments.length || segments.length !== segmentHeadings.length) {
      throw new Error(`Dialogue group "${id}" has a missing or invalid segment`)
    }

    const parsedSegments = segments.map(([, segmentId, motionLabel, text]) => {
      if (!SEGMENT_ID.test(segmentId)) throw new Error(`Invalid dialogue segment ID: ${segmentId}`)
      if (segmentIds.has(segmentId)) throw new Error(`Duplicate dialogue segment ID: ${segmentId}`)
      segmentIds.add(segmentId)
      const expectedGroup = type === 'mode' ? segmentId.split(':')[0] : id
      if (expectedGroup !== id) throw new Error(`Segment "${segmentId}" does not belong to group "${id}"`)
      if (!text.trim()) throw new Error(`Dialogue segment "${segmentId}" is empty`)
      const motion = motionLabel.trim()
      if (!motion) throw new Error(`Dialogue segment "${segmentId}" is missing its motion field`)
      return { id: segmentId, group: id, text, motion: motion === '無' ? null : motion }
    })

    if (type === 'mode') {
      if (countText) throw new Error(`Mode dialogue group "${id}" cannot have a trigger count`)
      modes[id] = parsedSegments
    } else {
      yuta[id] = { id, trigger, segments: parsedSegments }
    }
  }

  if (!Object.keys(yuta).length || !Object.keys(modes).length) {
    throw new Error('Telescope dialogue Markdown must contain Yuta and mode dialogue groups')
  }
  return { yuta, modes }
}
