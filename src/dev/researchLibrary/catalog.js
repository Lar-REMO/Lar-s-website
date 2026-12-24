import { ARTICLES } from '../../components/naturalTest/data'
import { CONTENT } from '../../components/humanTest/data'
const field = (id, name, english, question, ids) => ({ id, name, english, question, ids: ids.split(' ').filter(Boolean) })
export const catalog = {
 natural: { name:'自然', english:'Natural World', subtitle:'從一粒塵埃，到群星之間。', fields:[
 field('cosmos','天文與太空科學','Astronomy & Space Science','我們如何觀測天體、探索太空與追溯宇宙的過去？','observational-astronomy stellar-evolution galaxies cosmology space-exploration exoplanets seasonal-cycle'),
 field('earth','地質與地貌','Geology & Landforms','腳下看似安靜的世界，正在如何改變？','volcano earthquakes plate-tectonics rocks-minerals minerals mountains-valleys'),
 field('water','水文與海洋','Hydrology & Oceanography','水如何在陸地、海洋與大氣之間流動？','rivers-lakes lakes deep-sea currents tides water-cycle'),
 field('climate','大氣與氣候','Atmosphere & Climate','水、空氣與陽光，如何一起塑造環境？','clouds aurora storms atmosphere seasons'),
 field('life','生命起源與演化','Origins of Life & Evolution','生命如何出現，又如何走向不同的道路？','origin-of-life evolution'),
 field('ecology','生物類群與特徵','Organismal Biology','不同類群有哪些構造、生活方式與行為？','flowering-plants fungi animal-diversity animal-behavior'),
 field('environment','生態與保育','Ecology & Conservation','生物和環境如何相互影響，如何維護多樣性？','ecosystems biodiversity forests'),
 field('matter','物理與化學','Physics & Chemistry','看不見的作用，如何帶來看得見的變化？',''),
 field('body','人體與健康','Human Body & Health','從細胞到身體，生命如何協調運作？',''),
 field('math','數學與自然規律','Mathematics & Natural Patterns','自然的形狀與秩序，可以如何描述？',''),
 field('processes','生理與繁殖','Physiology & Reproduction','生物如何取得能量、繁殖並延續後代？','photosynthesis pollinators seeds')
 ]},
 human: { name:'人文', english:'Human World', subtitle:'從一個念頭，到文明的回聲。', fields:[
 field('ideas','哲學','Philosophy','我們如何論證何謂真實、知識與善？',''),
 field('beliefs','宗教與神話','Religion & Mythology','人們如何透過信仰、儀式與神聖敘事理解世界？','mythology religions'),
 field('society','社會學','Sociology','群體關係與共同規範如何形塑生活？','family-community conversation sociology social-issues'),
 field('history','歷史與考古','History & Archaeology','留下來的痕跡，能說出什麼故事？','early-humans cities ancient-civilizations trade-routes timeline'),
 field('politics','政治與國際關係','Politics & International Relations','公共權力如何運作，各國如何互動？','government democracy international-cooperation'),
 field('economy','經濟學','Economics','人們如何交換、分配與創造價值？','money-trade economic-systems'),
 field('language','語言與文字','Language & Writing','思想如何化為聲音與符號？','language-families writing-systems language-change'),
 field('mind','心理與認知','Psychology & Cognition','我們如何感知、記憶與理解？',''),
 field('arts','文學與藝術','Literature & the Arts','感受與想像，如何成為可以分享的作品？','visual-arts music theatre books film-animation'),
 field('technology','科技與工程','Technology & Engineering','一個想法，如何變成改變生活的工具？','printing electricity computers networks space-exploration'),
 field('education','教育與學習','Education & Learning','人們在校園內外如何學習與傳授知識？','library'),
 field('urban','人文地理','Human Geography','聚落和交通如何改變人們使用空間的方式？','bridges commute'),
 field('culture','文化與民俗','Culture & Folklore','社群如何傳承與改變故事、技藝和生活習俗？','food-culture folklore cultural-heritage'),
 field('law','法學','Law','法律如何規範行為與保障權利？','laws-rights'),
 field('science','科學研究方法','Scientific Inquiry','人們如何蒐集證據、檢驗並修正解釋？','scientific-method')
 ]}
}
export const contentFor = (world, id) => (world === 'human' ? CONTENT : ARTICLES)[id]
const guides = import.meta.glob('/content/research-library-guides/*.md', { eager:true, query:'?raw', import:'default' })
export function introduction(field) {
 const world=Object.keys(catalog).find(w=>catalog[w].fields.includes(field))
 return (guides[`/content/research-library-guides/${world}-${field.id}.md`] || field.question).replace(/^# [^\n]+\n+/, '')
}
