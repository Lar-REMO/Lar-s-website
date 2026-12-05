// Markdown headings own the categories and entries; no content is copied into JSX.
export function parseCredits(markdown) {
  const result = { title: '', introduction: '', sections: [] }
  let target = result, field = 'introduction'
  for (const line of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading?.[1] === '#') result.title = heading[2]
    else if (heading?.[1] === '##') {
      target = { title: heading[2], introduction: '', entries: [] }
      result.sections.push(target)
      field = 'introduction'
    } else if (heading?.[1] === '###' && result.sections.length) {
      target = { title: heading[2], body: '' }
      result.sections.at(-1).entries.push(target)
      field = 'body'
    } else target[field] += `${line}\n`
  }
  return result
}
