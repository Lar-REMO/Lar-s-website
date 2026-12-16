import { CATEGORIES, CHARACTERS } from './data'

export const EARTH_RECOMMENDATIONS_ENABLED = false

// Independent shelf. Works use the existing WorkSelector / WorkDialog fields;
// work.dialogue and the arrays below accept the existing portrait/dialogue cues.
export const EARTH_RECOMMENDATIONS = {
  categories: CATEGORIES.map(({ id, name }) => ({ id, name, works: [] })),
  works: {},
  workMarkdown: {},
  characters: CHARACTERS,
  openingDialogue: [],
  chatDialogue: [],
  submissionFormUrl: '',
}
