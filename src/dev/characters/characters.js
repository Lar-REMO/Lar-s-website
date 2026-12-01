import { parseCharacterProfile } from './profileMarkdown'

// The filename (without extension) is the stable character ID. No fixed count.
const images = import.meta.glob('/Art/avatar/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP,AVIF,GIF}', {
  eager: true, query: '?url', import: 'default',
})
// Generated UI derivatives are separate from the master images used by profiles
// and puzzles. URL maps do not themselves start image requests.
const smallImages = import.meta.glob('/generated/images/avatar/256/*.webp', { eager: true, query: '?url', import: 'default' })
const galleryImages = import.meta.glob('/generated/images/avatar/768/*.webp', { eager: true, query: '?url', import: 'default' })
const byName = files => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').at(-1).replace(/\.[^.]+$/, ''), url]))
const smallCharacterImages = byName(smallImages)
const characterGalleryImages = byName(galleryImages)

const profileFiles = import.meta.glob('/content/characters/*.md', {
  eager: true, query: '?raw', import: 'default',
})

export const characterImages = Object.fromEntries(Object.entries(images).map(([path, image]) => {
  const id = path.split('/').at(-1).replace(/\.[^.]+$/, '')
  return [id, image]
}))

export const characterAvatars = Object.fromEntries(Object.entries(characterImages).map(([id, image]) => [id, smallCharacterImages[id] || image]))

const profiles = Object.fromEntries(Object.entries(profileFiles).map(([path, markdown]) => {
  const id = path.split('/').at(-1).replace(/\.md$/, '')
  const profile = parseCharacterProfile(markdown)
  if (profile.name !== id) throw new Error(`Character profile name does not match its filename: ${id}.md`)
  return [id, profile]
}))

export const characterIdsWithoutProfiles = Object.keys(characterImages).filter(id => !profiles[id])
if (characterIdsWithoutProfiles.length) {
  console.warn(`Character profile Markdown is missing for: ${characterIdsWithoutProfiles.join(', ')}`)
}

export const characterIdsWithoutBiographies = Object.keys(characterImages).filter(id => !profiles[id]?.biography.trim())
if (characterIdsWithoutBiographies.length) {
  console.warn(`Character biography is missing for: ${characterIdsWithoutBiographies.join(', ')}`)
}

const orderedCharacters = Object.entries(characterImages).sort(([a], [b]) => a.localeCompare(b, 'zh-Hant')).map(([id, image]) => ({
  id, name: id, age: '', affiliation: '', specialties: [], projects: [], biography: '', ...profiles[id], image, imageSmall: characterAvatars[id] || image, imageGallery: characterGalleryImages[id] || image,
}))

const yitiIndex = orderedCharacters.findIndex(character => character.id === '衵依')
const yierIndex = orderedCharacters.findIndex(character => character.id === '伊爾')
if (yitiIndex !== -1 && yierIndex !== -1) {
  const [yiti] = orderedCharacters.splice(yitiIndex, 1)
  orderedCharacters.splice(orderedCharacters.findIndex(character => character.id === '伊爾') + 1, 0, yiti)
}

export const characters = orderedCharacters
export const charactersWithProfiles = characters.filter(character => profiles[character.id])

export function findCharacterProfile(name) {
  return charactersWithProfiles.find(character => character.name === name)
}

export function loadCharacters() {
  // Metadata defines the stable order. Each visible <img> loads independently;
  // a pending or failed portrait must not gate the gallery or remove a member.
  return Promise.resolve(characters)
}
