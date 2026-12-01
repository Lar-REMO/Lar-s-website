import source from '../../../../content/telescope/dialogue.md?raw'
import { parseTelescopeDialogueMarkdown } from './dialogueMarkdownParser.js'

const parsed = parseTelescopeDialogueMarkdown(source)
export const YUTA_DIALOGUE = parsed.yuta
export const MODE_DIALOGUE = parsed.modes
export const CHAT_GROUP_IDS = Object.values(YUTA_DIALOGUE)
  .filter(group => group.trigger.type === 'chat')
  .map(group => group.id)
