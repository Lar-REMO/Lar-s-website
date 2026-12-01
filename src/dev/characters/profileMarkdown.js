const profileFields = ['name', 'age', 'affiliation', 'specialties', 'projects']

export function parseCharacterProfile(markdown) {
  const frontmatter = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!frontmatter) throw new Error('Character profile is missing YAML front matter')

  const profile = {}
  for (const line of frontmatter[1].split(/\r?\n/)) {
    const field = line.match(/^([a-z]+):\s*(.*)$/)
    if (!field) throw new Error(`Invalid character profile field: ${line}`)
    profile[field[1]] = JSON.parse(field[2])
  }

  for (const field of profileFields) {
    if (!(field in profile)) throw new Error(`Character profile is missing required field: ${field}`)
  }
  if (typeof profile.name !== 'string' || typeof profile.age !== 'string' || typeof profile.affiliation !== 'string') {
    throw new Error('Character profile name, age, and affiliation must be strings')
  }
  if (!Array.isArray(profile.specialties) || !profile.specialties.every(item => typeof item === 'string')) {
    throw new Error('Character profile specialties must be an array of strings')
  }
  if (!Array.isArray(profile.projects) || !profile.projects.every(item => typeof item === 'string')) {
    throw new Error('Character profile projects must be an array of strings')
  }

  let biography = markdown.slice(frontmatter[0].length)
  const biographyHeading = /^## 人物介紹正文\r?\n(?:\r?\n)?/
  if (!biographyHeading.test(biography)) throw new Error('Character profile is missing the 人物介紹正文 section')
  biography = biography.replace(biographyHeading, '')
  if (biography.endsWith('\r\n')) biography = biography.slice(0, -2)
  else if (biography.endsWith('\n')) biography = biography.slice(0, -1)

  return { ...profile, biography }
}
