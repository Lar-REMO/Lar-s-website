import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const root = new URL('../../../', import.meta.url)
const sources = JSON.parse(readFileSync(new URL('posterSources.json', import.meta.url)))
const expected = {
  movies:['the-big-short','the-parent-trap','deadpool'],
  games:['persona-3-reload','raging-loop','fate-grand-order'],
  manga:['hunter-x-hunter','witch-watch','monthly-girls-nozaki-kun'],
  novels:['old-poverty-chronicles','okay-for-now','all-tomorrows'],
  'performing-arts':['hamilton','come-from-away','next-to-normal'],
}
const server = await createServer({ plugins:[{name:'poster-test-static-text',enforce:'pre',transform(code,id){
  if (id.endsWith('/ballTest/Text.jsx')) return {code:`import { createElement } from 'react'; export default function Text({as='span',children}) { return createElement(as,null,children) }`,map:null}
}}], server:{middlewareMode:true,watch:null,hmr:false,ws:false},appType:'custom' })
after(() => server.close())
const { CATEGORIES, DIALOGUE_CATALOG, WORKS, WORK_MARKDOWN } = await server.ssrLoadModule('/src/components/ballTest/data.js')
const { default: WorkMarkdown } = await server.ssrLoadModule('/src/components/ballTest/WorkMarkdown.jsx')

test('six categories retain their order, five shelves contain only the selected three titles', () => {
  assert.deepEqual(CATEGORIES.map(category=>category.id),['movies','games','manga','novels','performing-arts','music'])
  assert.equal(CATEGORIES.find(category=>category.id==='novels').name,'文學')
  assert.equal(CATEGORIES.find(category=>category.id==='manga').name,'漫畫')
  for (const [id, ids] of Object.entries(expected)) assert.deepEqual(CATEGORIES.find(category=>category.id===id).works,ids)
  const all = CATEGORIES.flatMap(category=>category.works)
  assert.equal(new Set(all).size,21)
  assert.deepEqual(Object.keys(WORKS).sort(),all.sort())
  assert.equal(Object.keys(sources).length,15)
  for (const path of ['Art/ball/poster/DEADPOOL/all.jpg','Art/ball/poster/persona3reload/all.jpg']) assert.ok(existsSync(new URL(path,root)))
  assert.equal(['movies','anime','literature','performing-arts','games'].reduce((n,category)=>n+readdirSync(new URL(`public/images/recommendations/${category}/`,root)).length,0),15)
  const music = CATEGORIES.find(category=>category.id==='music').works
  assert.deepEqual(music,['tattoo','sayonara-mata-itsuka','naizou-arimasuka','rubia','haru-wa-tokete','yuureigai-to-gyakusetsu'])
  for (const id of music) assert.ok(WORKS[id].spotifyEmbedUrl && WORK_MARKDOWN[WORKS[id].markdown])
})

test('Raging Loop dialogue parses and remains bound to its game work ID', () => {
  const dialogue = WORKS['raging-loop'].dialogue
  assert.equal(CATEGORIES.find(category=>category.id==='games').works.includes('raging-loop'),true)
  assert.equal(dialogue.length,32)
  assert.equal(dialogue[0].speaker,'lar')
  assert.equal(dialogue[0].text,'「欸多⋯⋯⋯」')
  assert.ok(dialogue[0].body > 0 && dialogue[0].face > 0)
  assert.equal(dialogue.at(-1).speaker,'lar')
  assert.equal(dialogue.at(-1).text,'「感覺也提及到不少哲學？民俗學之類的話題！作者真是天才！」')
  assert.ok(dialogue.every(line=>['lar','tivbo'].includes(line.speaker)&&line.text.trim()))
  assert.ok(!DIALOGUE_CATALOG.diagnostics.some(item=>item.workId==='raging-loop'))
})

test('all movie details have a release year and shared Markdown places it directly under the title', () => {
  const movies = CATEGORIES.find(category=>category.id==='movies').works
  for (const id of movies) assert.match(WORKS[id].releaseYear,/^\d{4}$/)
  const games = CATEGORIES.find(category=>category.id==='games').works
  for (const id of games) assert.match(WORKS[id].releaseYear,/^\d{4}$/)
  const markup = renderToStaticMarkup(createElement(WorkMarkdown,{markdown:'# Example title\n\n### Details',releaseYear:'2015'}))
  assert.match(markup,/<h1 id="ball-work-title" class="ball-work-markdown-title ball-work-markdown-title--with-year">Example title<\/h1><p class="ball-work-release-year">2015<\/p>/)
  assert.ok(!markup.includes('發行年份'))
})

test('all featured game works load their own Markdown, year and verified source links', () => {
  const expectedGames = {
    'persona-3-reload': {
      markdownId:'persona3reload',
      releaseYear:'2024',
      officialWorkUrl:'https://asia.sega.com/p3r/cht/',
      sourcePageUrl:'https://www.mobygames.com/game/216878/persona-3-reload/cover/group-382956/cover-915938/',
      requestedImageUrl:'https://cdn.mobygames.com/covers/18191503-persona-3-reload-windows-apps-front-cover.jpg',
      title:'女神異聞錄3（PERSONA 3 RELOAD）',
    },
    'raging-loop': {
      markdownId:'raging-loop',
      releaseYear:'2015',
      officialWorkUrl:'https://www.kemco.jp/sp/games/rl/',
      sourcePageUrl:'https://www.mobygames.com/game/136189/raging-loop/cover/group-234170/cover-600151/',
      requestedImageUrl:'https://cdn.mobygames.com/7bb5839a-abfc-11ed-82af-02420a000136.webp',
      title:'人狼村之謎（RAGING LOOP）',
    },
    'fate-grand-order': {
      markdownId:'fate-grand-order',
      releaseYear:'2015',
      officialWorkUrl:'https://www.fate-go.jp/',
      sourcePageUrl:null,
      requestedImageUrl:'https://p2.bahamut.com.tw/B/2KU/36/0001206836.JPG',
      title:'命運－冠位指定（FATE/GRAND ORDER）',
    },
  }
  for (const [id, expectedGame] of Object.entries(expectedGames)) {
    const work = WORKS[id]
    const source = sources[id]
    const markdown = WORK_MARKDOWN[expectedGame.markdownId]
    assert.ok(CATEGORIES.find(category=>category.id==='games').works.includes(id))
    assert.equal(work.markdown,expectedGame.markdownId)
    assert.equal(work.releaseYear,expectedGame.releaseYear)
    assert.equal(source.releaseYear,expectedGame.releaseYear)
    assert.equal(source.officialWorkUrl,expectedGame.officialWorkUrl)
    assert.equal(source.sourcePageUrl,expectedGame.sourcePageUrl)
    assert.equal(source.requestedImageUrl,expectedGame.requestedImageUrl)
    assert.ok(markdown.includes(`# **${expectedGame.title}**`))
    assert.ok(markdown.includes(expectedGame.officialWorkUrl))
    assert.ok(markdown.includes(expectedGame.requestedImageUrl))
    assert.ok(!markdown.includes('請核對')&&!markdown.includes('請依實際'))
  }
})

test('manga shelf works load their own Markdown with first-serialization years and adaptation poster credits', () => {
  const expectedManga = {
    'hunter-x-hunter': {
      year:'1998',
      officialWorkUrl:'https://www.shonenjump.com/j/rensai/hunter/',
      sourcePageUrl:'https://www.themoviedb.org/tv/46298-hunter-x-hunter/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/pAmBHolwskLDOsQlPSAevsToQpw.jpg',
      title:'獵人（HUNTER×HUNTER）',
      adaptation:'2011年電視動畫版',
    },
    'witch-watch': {
      year:'2021',
      officialWorkUrl:'https://www.shonenjump.com/j/rensai/witch/',
      sourcePageUrl:'https://www.themoviedb.org/tv/261868/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/6thVm2QGuRqCdiT4nZ6tSFLoYc4.jpg',
      title:'WITCH WATCH 魔女守護者（WITCH WATCH）',
      adaptation:'2025年電視動畫版',
    },
    'monthly-girls-nozaki-kun': {
      year:'2011',
      officialWorkUrl:'https://www.ganganonline.com/title/6',
      sourcePageUrl:'https://www.themoviedb.org/tv/61379-monthly-girls-nozaki-kun/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/4842Nau95xD3D2G2vgmFxiVIFP8.jpg',
      title:'月刊少女野崎君（MONTHLY GIRLS’ NOZAKI-KUN）',
      adaptation:'2014年電視動畫版',
    },
  }
  const shelf = CATEGORIES.find(category=>category.id==='manga')
  assert.deepEqual(shelf.works,Object.keys(expectedManga))
  for (const [id, expectedWork] of Object.entries(expectedManga)) {
    const work = WORKS[id]
    const source = sources[id]
    const markdown = WORK_MARKDOWN[id]
    assert.equal(work.markdown,id)
    assert.equal(work.releaseYear,expectedWork.year)
    assert.equal(source.releaseYear,expectedWork.year)
    assert.equal(source.officialWorkUrl,expectedWork.officialWorkUrl)
    assert.equal(source.sourcePageUrl,expectedWork.sourcePageUrl)
    assert.equal(source.requestedImageUrl,expectedWork.requestedImageUrl)
    assert.equal(source.imageDescription,`${expectedWork.adaptation}宣傳海報；不是漫畫單行本封面。`)
    assert.ok(markdown.includes(`# **${expectedWork.title}**`))
    assert.ok(markdown.includes(expectedWork.officialWorkUrl))
    assert.ok(markdown.includes(expectedWork.requestedImageUrl))
    assert.ok(markdown.includes(expectedWork.sourcePageUrl))
    assert.ok(markdown.includes(expectedWork.adaptation))
    assert.ok(!markdown.includes('請核對')&&!markdown.includes('請依實際')&&!markdown.includes('請補齊'))
  }
})

test('literature shelf works load their own Markdown, first-publication years and cover-source details', () => {
  const expectedLiterature = {
    'old-poverty-chronicles': {
      year:'2024',
      officialWorkUrl:'https://www.mirrorfiction.com/news/1000',
      requestedImageUrl:'https://im1.book.com.tw/image/getImage?i=https://www.books.com.tw/img/E05/021/28/E050212894.jpg&v=66135f72k&w=348&h=348',
      sourcePageUrl:'https://www.books.com.tw/products/E050212894',
      title:'老窮奇幻紀事',
    },
    'okay-for-now': {
      year:'2011',
      officialWorkUrl:'https://www.harpercollins.com/products/okay-for-now-gary-d-schmidt',
      requestedImageUrl:'https://archive.org/download/okayfornow0000schm/__ia_thumb.jpg',
      sourcePageUrl:'https://archive.org/details/okayfornow0000schm',
      title:'Okay for Now',
    },
    'all-tomorrows': {
      year:'2006',
      officialWorkUrl:'https://cmkosemen.com/books.html',
      requestedImageUrl:'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQqfTkwjwYun7CygmFF-EB1B3n6qs1fujOjzsxtGnpl6w&s',
      sourcePageUrl:'https://archive.org/details/alltomorrows',
      title:'All Tomorrows',
    },
  }
  const shelf = CATEGORIES.find(category=>category.id==='novels')
  assert.deepEqual(shelf.works,Object.keys(expectedLiterature))
  for (const [id, expectedWork] of Object.entries(expectedLiterature)) {
    const work = WORKS[id]
    const source = sources[id]
    const markdown = WORK_MARKDOWN[id]
    assert.equal(work.markdown,id)
    assert.equal(work.releaseYear,expectedWork.year)
    assert.equal(source.releaseYear,expectedWork.year)
    assert.equal(source.officialWorkUrl,expectedWork.officialWorkUrl)
    assert.equal(source.requestedImageUrl,expectedWork.requestedImageUrl)
    assert.equal(source.sourcePageUrl ?? null,expectedWork.sourcePageUrl ?? null)
    assert.ok(markdown.includes(`# **${expectedWork.title}**`))
    assert.ok(markdown.includes(expectedWork.officialWorkUrl))
    assert.ok(markdown.includes(expectedWork.requestedImageUrl))
    assert.ok(!markdown.includes('請核對')&&!markdown.includes('請依實際'))
    assert.ok(!DIALOGUE_CATALOG.diagnostics.some(item=>item.workId===id))
  }
  assert.equal(sources['okay-for-now'].imageUrlLabel,'2011 年 Clarion Books 版同版封面掃描')
  assert.equal(sources['all-tomorrows'].imageUrlLabel,'目前使用的 Google 快取圖片')
  assert.equal(sources['okay-for-now'].localImageOriginUrl,'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQrBCjJLEQ3BDxy6TOOxujZHc2qG2wMru3dg20_HUIe4g&s=10')
  assert.equal(sources['all-tomorrows'].sourcePageLabel,'2006 年電子書資料頁（作品年代參考，非圖片原始來源）')
  assert.match(WORK_MARKDOWN['all-tomorrows'],/2006 年電子書資料頁/)
})

test('performing arts works load original-show Markdown, premiere years and recording-poster provenance', () => {
  const expectedPerformances = {
    hamilton: {
      year:'2015',
      officialWorkUrl:'https://hamiltonmusical.com/',
      sourcePageUrl:'https://www.themoviedb.org/movie/556574-hamilton/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/h1B7tW0t399VDjAcWJh8m87469b.jpg',
      title:'漢密爾頓（HAMILTON）',
      posterVersion:'2020年原版百老匯演出錄影',
    },
    'come-from-away': {
      year:'2015',
      officialWorkUrl:'https://comefromaway.com/',
      sourcePageUrl:'https://www.themoviedb.org/movie/727333-come-from-away/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/9hAdtFyiRPyUYtWHzlPIDVsIUQ2.jpg',
      title:'來自遠方（COME FROM AWAY）',
      posterVersion:'2021年百老匯演出錄影',
    },
    'next-to-normal': {
      year:'2008',
      officialWorkUrl:'https://www.mtishows.com/next-to-normal',
      sourcePageUrl:'https://www.themoviedb.org/movie/1228596-next-to-normal/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/whKyzehrdUDDhhseHTvuttHZUkH.jpg',
      title:'近乎正常（NEXT TO NORMAL）',
      posterVersion:'2024年 Donmar Warehouse／倫敦西區製作演出錄影',
    },
  }
  const shelf = CATEGORIES.find(category=>category.id==='performing-arts')
  assert.deepEqual(shelf.works,Object.keys(expectedPerformances))
  for (const [id, expectedWork] of Object.entries(expectedPerformances)) {
    const work = WORKS[id]
    const source = sources[id]
    const markdown = WORK_MARKDOWN[id]
    assert.equal(work.markdown,id)
    assert.equal(work.releaseYear,expectedWork.year)
    assert.equal(source.releaseYear,expectedWork.year)
    assert.equal(source.category,'performing-arts')
    assert.equal(source.officialWorkUrl,expectedWork.officialWorkUrl)
    assert.equal(source.sourcePageUrl,expectedWork.sourcePageUrl)
    assert.equal(source.requestedImageUrl,expectedWork.requestedImageUrl)
    assert.ok(source.imageDescription.includes(expectedWork.posterVersion))
    assert.ok(markdown.includes(`# **${expectedWork.title}**`))
    assert.ok(markdown.includes(expectedWork.officialWorkUrl))
    assert.ok(markdown.includes(expectedWork.requestedImageUrl))
    assert.ok(markdown.includes(expectedWork.posterVersion))
    assert.ok(!markdown.includes('請核對')&&!markdown.includes('請依實際')&&!markdown.includes('請補齊'))
    assert.ok(!DIALOGUE_CATALOG.diagnostics.some(item=>item.workId===id))
  }
})

test('existing prose and original artwork files stay intact; other works have no invented copy', () => {
  const newlyDocumentedFilms = {
    'the-big-short': {
      releaseYear:'2015',
      officialWorkUrl:'https://www.paramount.com/movies/the-big-short',
      sourcePageUrl:'https://www.themoviedb.org/movie/318846-the-big-short/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/znvo8sEcGSHaZ9C59dqQLYf0YAC.jpg',
    },
    'the-parent-trap': {
      releaseYear:'1998',
      officialWorkUrl:'https://movies.disney.com/the-parent-trap-1998',
      sourcePageUrl:'https://www.themoviedb.org/movie/9820-the-parent-trap/images/posters',
      requestedImageUrl:'https://image.tmdb.org/t/p/original/p4dGmi8u9W0HHyVXcgWPoiFfKTF.jpg',
    },
  }
  const documentedGames = ['persona-3-reload','raging-loop','fate-grand-order']
  const documentedManga = ['hunter-x-hunter','witch-watch','monthly-girls-nozaki-kun']
  const documentedLiterature = ['old-poverty-chronicles','okay-for-now','all-tomorrows']
  const documentedPerformingArts = ['hamilton','come-from-away','next-to-normal']
  for (const id of Object.keys(sources)) {
    const work = WORKS[id]
    if (documentedGames.includes(id) || documentedManga.includes(id) || documentedLiterature.includes(id) || documentedPerformingArts.includes(id)) {
      assert.ok(work.posterPreview && work.posterDetail)
      assert.ok(work.markdown && WORK_MARKDOWN[work.markdown])
    } else if (id === 'deadpool') {
      assert.ok(work.posterPreview && work.posterDetail)
      assert.ok(WORK_MARKDOWN[work.markdown].includes('作品資訊與版權'))
    } else if (newlyDocumentedFilms[id]) {
      const expectedFilm = newlyDocumentedFilms[id]
      assert.equal(work.markdown,id)
      assert.ok(WORK_MARKDOWN[work.markdown])
      assert.equal(work.releaseYear,expectedFilm.releaseYear)
      assert.equal(sources[id].officialWorkUrl,expectedFilm.officialWorkUrl)
      assert.equal(sources[id].sourcePageUrl,expectedFilm.sourcePageUrl)
      assert.equal(sources[id].requestedImageUrl,expectedFilm.requestedImageUrl)
    } else {
      assert.equal(work.markdown,undefined)
      assert.equal(work.summary,'')
      assert.deepEqual(work.description,[])
      assert.equal(work.recommendation,'')
      if (id !== 'raging-loop') assert.deepEqual(work.dialogue,[])
      assert.equal(work.posterPreview,sources[id].localPath)
      assert.equal(work.posterDetail,sources[id].localPath)
    }
  }
})

test('all fifteen selected posters are unique intact local assets and retain the rights research', () => {
  const seen = new Set()
  for (const [id, source] of Object.entries(sources)) {
    assert.equal(source.id,id)
    assert.ok(!seen.has(source.requestedImageUrl));seen.add(source.requestedImageUrl)
    assert.equal(new URL(source.requestedImageUrl).protocol,'https:')
    assert.equal(source.permissionStatus,'pending-permission')
    assert.equal(source.integrationStatus,'local-integrated-by-user-request')
    assert.match(source.localPath,/^\/images\/recommendations\/(movies|anime|literature|performing-arts|games)\/[a-z0-9-]+\.(jpg|webp)$/)
    assert.equal(source.downloaded,true)
    const bytes = readFileSync(new URL(`public${source.localPath}`,root))
    assert.equal(bytes.length,source.bytes)
    assert.equal(createHash('sha256').update(bytes).digest('hex'),source.assetSha256)
    assert.ok(source.width <= source.downloadWidth && source.height <= source.downloadHeight)
    assert.ok(Math.abs(source.height - source.width * source.downloadHeight / source.downloadWidth) <= 1)
    assert.equal(WORKS[id].posterPreview,source.localPath)
    assert.equal(WORKS[id].posterDetail,source.localPath)
    assert.ok(source.transformations.length)
    assert.ok(!seen.has(source.assetSha256));seen.add(source.assetSha256)
    assert.equal(source.posterRightsHolder,'尚待確認')
    assert.ok(source.workRightsParties.length && source.permissionSummary && source.requiredAction)
    assert.ok(existsSync(new URL(`public${source.localPath}`,root)))
    assert.ok(source.workRightsParties.every(party=>party.name && party.role && new URL(party.sourceUrl).protocol==='https:'))
    if (source.bookCredits) {
      assert.ok(source.bookCredits.author && source.bookCredits.publisher)
      assert.equal(source.bookCredits.coverDesigner,'尚待確認')
      assert.equal(source.bookCredits.coverIllustrator,'尚待確認')
    }
  }
  assert.equal(new URL(sources['the-big-short'].requestedImageUrl).pathname,'/t/p/original/znvo8sEcGSHaZ9C59dqQLYf0YAC.jpg')
  assert.equal(new URL(sources['okay-for-now'].requestedImageUrl).hostname,'archive.org')
  assert.equal(new URL(sources['okay-for-now'].localImageOriginUrl).hostname,'encrypted-tbn0.gstatic.com')
  assert.equal(new URL(sources['fate-grand-order'].requestedImageUrl).pathname,'/B/2KU/36/0001206836.JPG')
})

test('source details distinguish platform, work parties and unconfirmed cover rights', async () => {
  const { PosterSourceDetails, PosterCopyrightNotice, RIGHTS_CONTACT } = await server.ssrLoadModule('/src/components/ballTest/PosterCopyright.jsx')
  for (const source of Object.values(sources)) {
    const html = renderToStaticMarkup(createElement(PosterSourceDetails,{source}))
    for (const text of [source.workTitle,source.sourcePlatform,'指定海報／封面權利人','尚待確認']) assert.ok(html.includes(text),source.id)
    if (source.imageDescription) assert.ok(html.includes(source.imageDescription),source.id)
    assert.ok(html.includes(`${source.imageUrlLabel || '原始指定圖片'} ↗`))
    assert.ok(!html.includes('<img'))
    assert.ok(!html.includes('指定海報尚未上架'))
  }
  const html = renderToStaticMarkup(createElement(PosterCopyrightNotice))
  assert.ok(html.includes(`mailto:${RIGHTS_CONTACT}`))
  assert.ok(readFileSync(new URL('src/components/main/HomeAuthor.jsx',root),'utf8').includes(`mailto:${RIGHTS_CONTACT}`))
  assert.ok(html.includes('此聲明不替代素材使用授權'))
})

test('cards and details load every selected poster locally under the Vite base', async () => {
  const { Cover } = await server.ssrLoadModule('/src/components/ballTest/WorkSelector.jsx')
  const { default: WorkDialog } = await server.ssrLoadModule('/src/components/ballTest/WorkDialog.jsx')
  for (const id of Object.keys(sources)) {
    for (const mode of ['preview','hover','detail']) {
      const html = renderToStaticMarkup(createElement(Cover,{work:WORKS[id],mode}))
      assert.ok(!html.includes(sources[id].requestedImageUrl),id)
      assert.ok(html.includes(`src="${server.config.base}${sources[id].localPath.slice(1)}"`),id)
      assert.ok(!html.includes('ball-cover-title'),id)
    }
    const html = renderToStaticMarkup(createElement(WorkDialog,{work:WORKS[id],onClose(){}}))
    assert.ok(html.includes('class="research-photo-info"'),id)
    assert.ok(!/<img[^>]+src="https:/.test(html),id)
    assert.ok(!html.includes('待補充'),id)
    assert.ok(html.includes(`src="${server.config.base}${sources[id].localPath.slice(1)}"`),id)
  }
  const html = renderToStaticMarkup(createElement(Cover,{work:{name:'Local test',posterDetail:'/images/recommendations/movies/test.jpg'},mode:'detail'}))
  assert.ok(html.includes(`src="${server.config.base}images/recommendations/movies/test.jpg"`))
})

test('all six shelves show original titles on closed covers and unobstructed artwork in details', async () => {
  const { Cover } = await server.ssrLoadModule('/src/components/ballTest/WorkSelector.jsx')
  assert.equal(WORKS['persona-3-reload'].originalTitle,'ペルソナ３ リロード')
  assert.equal(WORKS['raging-loop'].originalTitle,'レイジングループ')
  assert.equal(WORKS['witch-watch'].originalTitle,'ウィッチウォッチ')
  assert.equal(WORKS['monthly-girls-nozaki-kun'].originalTitle,'月刊少女野崎くん')
  for (const work of Object.values(WORKS)) {
    for (const mode of ['preview','hover']) {
      const html = renderToStaticMarkup(createElement(Cover,{work,mode}))
      assert.equal((html.match(/class="ball-cover-overlay"/g) || []).length,1,work.id)
      assert.ok(html.includes(`<strong>${work.originalTitle}</strong>`),work.id)
      assert.ok(!html.includes('ball-cover-song-copy'),work.id)
    }
    const detail = renderToStaticMarkup(createElement(Cover,{work,mode:'detail'}))
    assert.ok(!detail.includes('ball-cover-overlay'),work.id)
    if (work.posterDetail) assert.ok(detail.includes('ball-cover-image--detail'),work.id)
  }
})
