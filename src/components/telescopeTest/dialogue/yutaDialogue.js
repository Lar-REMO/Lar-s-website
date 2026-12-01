import { YUTA_DIALOGUE } from './dialogueMarkdown.js'

export { YUTA_DIALOGUE }

export const CHAT_GROUP_IDS = Object.values(YUTA_DIALOGUE)
  .filter(group => group.trigger.type === 'chat')
  .map(group => group.id)
