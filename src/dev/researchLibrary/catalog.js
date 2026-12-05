import { ARTICLES } from '../../components/naturalTest/data'
import { CONTENT } from '../../components/humanTest/data'
const field = (id, name, english, question, ids) => ({ id, name, english, question, ids: ids.split(' ').filter(Boolean) })
export const catalog = {
 natural: { name:'自然', english:'Natural world', subtitle:'從一粒塵埃，到群星之間。', fields:[
 field('cosmos','天文與宇宙','Astronomy & Cosmos','抬頭之後，我們能看見多遠的過去？','observational-astronomy stellar-evolution galaxies cosmology space-exploration exoplanets'),
 field('earth','地質與地貌','Geology & Landforms','腳下看似安靜的世界，正在如何改變？','volcano earthquakes plate-tectonics rocks-minerals minerals mountains-valleys'),
 field('water','水文與海洋','Hydrology & Oceans','Ocean currents, freshwater and the water cycle.','rivers-lakes lakes deep-sea currents tides water-cycle'),
 field('climate','大氣與氣候','Atmosphere & Climate','水、空氣與陽光，如何一起塑造環境？','clouds aurora storms atmosphere seasons seasonal-cycle'),
 field('life','生命與演化','Life & Evolution','生命如何出現，又如何走向不同的道路？','origin-of-life evolution photosynthesis'),
 field('ecology','生物與物種','Organisms & Species','一片森林裡，有多少彼此相連的故事？','flowering-plants pollinators forests fungi seeds animal-diversity animal-behavior'),
 field('environment','生態與環境','Ecology & Environment','一片森林裡，有多少彼此相連的故事？','ecosystems biodiversity'),
 field('matter','物理與化學','Physics & Chemistry','看不見的作用，如何帶來看得見的變化？',''),
 field('body','人體與健康','Human Body & Health','從細胞到身體，生命如何協調運作？',''),
 field('math','數學與自然規律','Mathematics & Patterns','自然的形狀與秩序，可以如何描述？','')
 ]},
 human: { name:'人文', english:'Human worlds', subtitle:'從一個念頭，到文明的回聲。', fields:[
 field('ideas','哲學與思想','Philosophy & Thought','我們用什麼方式理解世界與自身？','scientific-method'),
 field('beliefs','神話與宗教','Mythology & Religion','我們用什麼方式理解世界與自身？','mythology religions folklore'),
 field('society','社會與文化','Society & Culture','共同生活，如何形成習慣與傳統？','family-community food-culture conversation sociology social-issues'),
 field('history','歷史與文明','History & Civilization','留下來的痕跡，能說出什麼故事？','early-humans cities ancient-civilizations trade-routes timeline cultural-heritage'),
 field('politics','政治與法律','Politics & Law','共同的規則如何被建立、討論與改變？','government laws-rights democracy international-cooperation'),
 field('economy','經濟與商業','Economics & Commerce','人們如何交換、分配與創造價值？','money-trade economic-systems'),
 field('language','語言與文字','Language & Writing','思想如何化為聲音與符號？','language-families writing-systems language-change'),
 field('mind','心理與認知','Mind & Cognition','我們如何感知、記憶與理解？',''),
 field('arts','藝術與美學','Arts & Aesthetics','感受與想像，如何成為可以分享的作品？','visual-arts music theatre books film-animation'),
 field('technology','科技與工程','Technology & Engineering','一個想法，如何變成改變生活的工具？','printing electricity computers networks space-exploration'),
 field('education','教育與傳播','Education & Communication','知識如何被保存、傳遞與重新理解？','library'),
 field('urban','人文地理','Human Geography','People, infrastructure and connected places.','bridges commute')
 ]}
}
export const contentFor = (world, id) => (world === 'human' ? CONTENT : ARTICLES)[id]
const guides = import.meta.glob('/content/research-library-guides/*.md', { eager:true, query:'?raw', import:'default' })
export function introduction(field) {
 const world=Object.keys(catalog).find(w=>catalog[w].fields.includes(field))
 return (guides[`/content/research-library-guides/${world}-${field.id}.md`] || field.question).replace(/^# [^\n]+\n+/, '')
}
