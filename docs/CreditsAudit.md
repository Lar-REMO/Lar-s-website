# 借物表內部紀錄

本檔不匯入網站。以下保留整合前的完整草稿與查核紀錄；公開文字改由 `content/credits.md` 維護。

## 公開內容維護

- `content/credits.md` 的第一層標題是區塊標題；`##` 是折疊分類，`###` 是分類中的來源項目。新增分類或模型不需要改 React。
- 沿用文章元件渲染段落、清單、粗體、行內程式碼及連結；不執行原始 HTML。完整授權文字使用 `/licenses/` 連結，會套用部署的 BASE_URL。
- 原有逐張海報／照片資料與頁內署名維持原狀。整合前草稿以下原文保留，較早的「尚未接入」與「公開授權檔待補」是歷史狀態。
- 新增公開聲明：`public/licenses/site-software.txt` 與 `site-fonts.txt`，由現有套件／字型的原授權文字彙整。套件或字型版本更新時應同步核對這兩個檔案。

## 仍待處理

- Google Earth 圖組：原始供應者署名、加工使用範圍與圖片旁的必要署名尚未確認；此次不改圖。
- 三件 CC BY-NC 模型與 EOX 圖層：若用途改變，需重新確認非商業條件。
- 四件模型未提供修改紀錄；Skiper53 的本地作者註解與現行 registry 不一致。
- 15 張海報仍未取得已確認的展示／重新託管許可，逐張資料保留於 posterSources.json。
- 既有保留模型、舊照片與首頁歷史文章的授權範圍，沿用原草稿待辦。
- 本次整合補上公開的軟體／字型授權文字；Live2D 發行資格仍需作者核對。

## 整合前草稿（原文保留）

# 參考資料與素材來源（借物表草稿）

核對日期：2026-12-05。這份檔案尚未接入網站頁面。

## 開發工具與技術

本網站使用 [Visual Studio Code](https://code.visualstudio.com/) 進行開發，並以 [GitHub Copilot](https://github.com/features/copilot) 與 [OpenAI Codex](https://openai.com/codex/) 作為程式撰寫及開發輔助工具。

- [React](https://react.dev/)：網站介面，MIT。
- [Vite](https://vite.dev/)：開發與正式打包工具，MIT。
- [Three.js](https://threejs.org/)：研究桌與天體的 3D 顯示，MIT。包含 GLTFLoader、OrbitControls 等模組。
- [Motion／Framer Motion](https://motion.dev/)：動畫與互動，MIT。
- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)：望遠鏡地圖顯示，BSD-3-Clause。地圖資料、衛星影像與地形資料的授權另列於下方。
- [Blender](https://www.blender.org/)：模型檔記錄的製作／匯出工具，亦用於既有模型優化流程。使用工具不代表模型必須採用工具本身的軟體授權。
- [FontTools](https://github.com/fonttools/fonttools)：本專案以完整字型轉製 WOFF2 的離線維護工具，不是網站執行期套件。

執行期軟體的完整版權與授權聲明，仍需隨正式發行內容保留；待辦詳見「待確認與待補齊事項」。這裡不逐一列出所有 npm 開發依賴。

## 網站設計與互動參考

以下是設計與互動靈感來源；沒有把這些網站的美術或程式一律視為本站使用素材。

- [Teatr Lalka](https://teatrlalka.pl/pl)：進站頁動效參考。
- [The Search for Work Happiness](https://www.findworkhappiness.com/)：網站靈感。
- [Who Cares?](https://whocares.bigbump.fr/#)：網站靈感。
- [Skiper UI](https://skiper-ui.com/)：交互與動效參考。
- [Koalas to the Max](https://koalastothemax.com/)：這個超可愛（沒有說其他網站不可愛的意思）。
- [design studio L 50th](https://50th.designstudio-l.jp/)：網站靈感。
- [NITTOH 100 PICNIC](https://100th.nittoh-tea.com/)：網站靈感。
- [React Bits — Split Text](https://reactbits.dev/text-animations/split-text)：開場標題的動效研究參考。

## 地圖與外部服務

### OpenFreeMap、OpenMapTiles、OpenStreetMap

- [OpenFreeMap](https://openfreemap.org/)：望遠鏡一般地圖實際使用的服務，樣式為 [Liberty](https://tiles.openfreemap.org/styles/liberty)。
- [OpenMapTiles](https://openmaptiles.org/)：保留原借物表連結。這是 OpenMapTiles 的網站，不是 OpenFreeMap 的首頁；實際服務的 [TileJSON](https://tiles.openfreemap.org/planet) 也列有 OpenMapTiles。
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)：地圖資料，依 ODbL 提供。
- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/)：Liberty 樣式中的 `ne2_shaded` 底圖，公有領域。

程式使用 MapLibre 的 AttributionControl 顯示服務回傳的來源。一般地圖應保留 OpenFreeMap、OpenMapTiles 與 OpenStreetMap 的既有署名連結；借物表不能取代地圖內的署名。服務提供的字形、sprite 與地圖樣式一併由 OpenFreeMap 供應，沒有另下載為本站自製圖示或字型。

### Mapterhorn

- 來源：[Mapterhorn Attribution](https://mapterhorn.com/attribution/)。
- 用途：望遠鏡衛星模式的地形資料。
- 現行介接：[TileJSON](https://tiles.mapterhorn.com/tilejson.json)，回傳 `© Mapterhorn` 與來源頁連結。
- 原始地形資料：[逐項來源與授權清單](https://download.mapterhorn.com/attribution.json)。本次讀取有 151 筆，各地資料授權不同，不統一寫成 CC BY。

### EOX／EOxCloudless

- 來源：[EOX::Maps](https://maps.eox.at/) 與 [EOxCloudless](https://cloudless.eox.at/)。
- 用途：望遠鏡衛星模式實際使用 `s2cloudless-2020_3857`，影像年份為 2020。
- 署名：EOxCloudless [https://cloudless.eox.at](https://cloudless.eox.at/) by [EOX IT Services GmbH](https://eox.at/) (Contains modified Copernicus Sentinel data 2020)。
- 授權：[EOX 非商業使用規範](https://cloudless.eox.at/license-non-commercial) 將 2018–2025 年的 WM(T)S 圖層列為 [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)。本站的 2020 圖層適用這一類，不能寫成 CC BY 或不限商業使用。
- 現有地圖程式已有 EOX、EOxCloudless、2020 年份及 Copernicus 資料署名；另保留 EOX::Maps 回連。若網站用途改變，需重新確認非商業條件或取得適用許可。

### Web3Forms、hCaptcha、Spotify

- [Web3Forms](https://app.web3forms.com/)：願望箱表單服務。保留原借物表連結；介接依據為 [官方文件](https://docs.web3forms.com/)。
- [hCaptcha](https://www.hcaptcha.com/)：願望箱的人機驗證服務，由 Web3Forms 整合；[介接文件](https://docs.web3forms.com/getting-started/customizations/spam-protection/hcaptcha)。
- [Spotify](https://developer.spotify.com/documentation/embeds)

### Google Earth 截圖

- 來源：[Google Earth](https://earth.google.com/web/)。
- 圖片：`Art/IntroScreen/history/map-1.PNG` 至 `map-14.PNG`。
- 使用位置：正式進站頁歷史長卷，由 `src/dev/history/config.js` 的 ASSETS 與 `HistoryTest.jsx` 載入。雖位於 `src/dev/`，目前是正式入口使用的程式。
- 素材說明：**Google Earth 截圖，經作者調色與加工**。圓框與其他加工不改變底圖的第三方來源。
- 原始 Google／其他圖資供應者署名：未保留，待確認；不自行填入 Maxar、Airbus 或其他供應者名稱。
- 官方規範：[Google Geo Guidelines](https://about.google/brand-resource-center/products-and-services/geo-guidelines/)，特別是 Google Earth、Personalizing your map 與 Required attribution。

目前不能標示為符合規範：圖檔未見 Google 與原圖資供應者署名，進站頁程式也未提供這組來源文字。官方允許非商業、教育、娛樂等用途在條件下使用少量靜態圖片，但要求圖片顯示時有清楚、靠近內容的正確署名；不能把必要署名移到網站頁尾，也不能只列 Google 而漏掉原畫面出現的資料供應者。

官方對明顯改動 Google Earth 影像另有限制，要求清楚交代模擬、投影或虛構內容的脈絡。這組圖片經調色加工，且缺原始畫面，尚不能確認現行處理符合該條件；公開且非營利，不等於所有加工或展示方式都自動獲准。14 張處理版本是否屬於官方允許的少量圖片範圍，也沒有足夠依據判定。

可行的後續處理：找回原始畫面或重新從官方工具取得可核對的截圖與完整署名，確認加工範圍後，把署名放在地球圖顯示處。若無法恢復原始供應者資訊，可另行評估使用作者自製天體模型渲染的新圖，或採用授權可核實的底圖。這些都只是建議，本次沒有刪除、替換或改圖。

## 3D 模型與素材授權

模型平台：[Sketchfab](https://sketchfab.com/)。以下依使用者提供的研究桌物件對應整理，原名、作者、作者頁與授權來自 Sketchfab 官方模型 API；核對紀錄見 [AttributionModelSources.json](../docs/AttributionModelSources.json)。

每件資料中的作品名稱、作者、原始作品與授權連結可合併用作署名；修改資訊須一併保留。13 件都需要署名，其中 3 件為 CC BY-NC 4.0。這些授權只對應各自素材，不代表整個網站採相同授權，也不代表原作者背書。

### 自然研究筆記

- 原名：[“BOOK”](https://sketchfab.com/3d-models/book-2d6812b8d9c2439aa5e647b38ed9c047)。
- 作者：[Amdyoussef](https://sketchfab.com/Amdyoussef)。
- 授權：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)；需要署名，限非商業使用。
- 修改：未另提供修改紀錄，待作者確認；不推定為未修改。
- 原提供連結：[skfb.ly/6WNuH](https://skfb.ly/6WNuH)。

### 人文研究筆記

- 原名：[“Book”](https://sketchfab.com/3d-models/book-256973236f2b44fda894fa09d447031d)。
- 作者：[Busy Bat](https://sketchfab.com/BusyBat)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/oSHoE](https://skfb.ly/oSHoE)。

### 書籍和羽毛筆

- 原名：[“Book”](https://sketchfab.com/3d-models/book-8a3aa404f84847d5b6f6523deb391f4d)。
- 作者：[ayyashi.dy](https://sketchfab.com/ayyashi.dy)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/UDWv](https://skfb.ly/UDWv)。

### 水晶球

- 原名：[“Witchtember - Day 6 "Crystal Ball"”](https://sketchfab.com/3d-models/witchtember-day-6-crystal-ball-e1fb91a9a91b4a7da1d2d3363dd6f89d)。
- 作者：[Tomas Rubianes](https://sketchfab.com/rasamot)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/oxJBt](https://skfb.ly/oxJBt)。

### 望遠鏡

- 原名：[“Steampunk Telescope”](https://sketchfab.com/3d-models/steampunk-telescope-eeae8668106246398fc7956d2fb225e5)。
- 作者：[Alex P](https://sketchfab.com/a_park_art)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改模型與貼圖。
- 原提供連結：[skfb.ly/LVLs](https://skfb.ly/LVLs)。

### 沙漏

- 原名：[“Hourglass”](https://sketchfab.com/3d-models/hourglass-45347868524748a1bcdeba3b579a2e3c)。
- 作者：[noitamina_](https://sketchfab.com/noitamina_)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/oCO7x](https://skfb.ly/oCO7x)。

### 拉爾的馬克杯

- 原名：[“Modern Coffee Mug”](https://sketchfab.com/3d-models/modern-coffee-mug-0acf7d576db648a6879691ac08d039c6)。
- 作者：[Playable Paradise](https://sketchfab.com/playableparadise)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/6AsLI](https://skfb.ly/6AsLI)。

### 緹芙波的馬克杯

- 原名：[“Cat Mug”](https://sketchfab.com/3d-models/cat-mug-bcc6c5ecfa13476c98ee40ee968bd17f)。
- 作者：[thelettervi](https://sketchfab.com/thelettervi)。
- 授權：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)；需要署名，限非商業使用。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/6SFVZ](https://skfb.ly/6SFVZ)。

### 懷錶

- 原名：[“Saloon - Pocket Watch”](https://sketchfab.com/3d-models/saloon-pocket-watch-a2267f1b9af7461fbee9031cf1f8f002)。
- 作者：[Adrian H.](https://sketchfab.com/addddy)。
- 授權：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)；需要署名，限非商業使用。
- 修改：未另提供修改紀錄，待作者確認；不推定為未修改。
- 原提供連結：[skfb.ly/6or9M](https://skfb.ly/6or9M)。

### 墨水瓶與羽毛筆

- 原名：[“Inkwell glass with quill pen Victorian style”](https://sketchfab.com/3d-models/inkwell-glass-with-quill-pen-victorian-style-64812fa9b17248e0aacb1800a278972b)。
- 作者：[Rylae Shylna](https://sketchfab.com/risteralline)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：未另提供修改紀錄，待作者確認；不推定為未修改。
- 原提供連結：[skfb.ly/pqUVr](https://skfb.ly/pqUVr)。

### 放大鏡

- 原名：[“Magnifying Glass”](https://sketchfab.com/3d-models/magnifying-glass-1ff86f28abc34a6e80ea07cea0d4723f)。
- 作者：[Laura.Clarke](https://sketchfab.com/Laura.Clarke)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：未另提供修改紀錄，待作者確認；不推定為未修改。
- 原提供連結：[skfb.ly/6WRVV](https://skfb.ly/6WRVV)。

### 藥水瓶們

- 原名：[“Potions”](https://sketchfab.com/3d-models/potions-8f80fa0dbbbd483ab635a7b8ec37a05e)。
- 作者：[leha_pu](https://sketchfab.com/leha_pu)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/6ZD7t](https://skfb.ly/6ZD7t)。

### 紙

- 原名：[“Paper”](https://sketchfab.com/3d-models/paper-e7eeeecef3204e65bde08976a77531ab)。
- 作者：[Rosanna Faulkner](https://sketchfab.com/RosannaFaulkner)。
- 授權：[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)；需要署名。
- 修改：修改貼圖。
- 原提供連結：[skfb.ly/oOHFY](https://skfb.ly/oOHFY)。

研究桌正式引用 `Mode/optimized/Big.glb`。既有 [模型優化紀錄](../docs/ModelOptimization.md) 另記有杯子、沙漏減面及指定貼圖降解析度；這些是本站後續處理，仍需保留第三方原作署名。未將無法精確對應到單一原模型的減面紀錄任意填到每一件物件。

### 作者已確認的原創素材

- `Mode/globe.glb` 及其天體、地球模型與相關貼圖：作者自行製作；正式頁使用其優化版 `Mode/optimized/globe.glb`，不列為第三方模型。
- 研究桌的桌椅、桌面：作者自行製作，不列為第三方借物。`Big.glb` 是混合場景，不能因桌面原創而把其中 13 件借用模型一併寫成原創。
- `Art/telescope/yuta-live2d/` 的尤塔立繪、Live2D 模型與動作：作者自行繪製與製作，不列第三方署名。SDK 另列於下節。
- 拼圖使用的主視覺、長卷與角色頭像等，現有作品資料署名為 REMOANPU；不將拼圖引擎或這些原創圖誤列為第三方素材。長卷進站頁的 Google Earth 圖組另列，不併入「完全原創」聲明。

## 字型、照片及其他素材

### 字型

- [Playfair Display](https://github.com/clauseggers/Playfair-Display)：The Playfair Display Project Authors，Copyright 2017；[SIL Open Font License 1.1](https://openfontlicense.org/)。本地完整聲明為 `Font/En-1/OFL.txt`，適用一般與斜體字型。
- [昭源宋體／Chiron Sung HK](https://github.com/chiron-fonts/chiron-sung-hk)：The Chiron Sung HK Project Authors，Copyright 2025；[SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/chironsunghk/OFL.txt)。本地完整聲明為 `Font/Ch-1/OFL.txt`。
- [Julius Sans One](https://fonts.google.com/specimen/Julius+Sans+One)：LatinoType，Copyright 2012；[SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/juliussansone/OFL.txt)。本地完整聲明為 `Font/En-2/OFL.txt`。

正式網站使用完整 WOFF2 轉製檔，轉製過程見 [FontOptimization.md](../docs/FontOptimization.md)。三套字型的 OFL 都在原始資料夾；正式發行的聲明保留方式仍需補查，不只在這裡列名稱。

### 已有個別署名的研究照片

以下沿用圖片旁的 ⓘ 授權視窗，不把所有照片重複貼入全站借物表。已核對顯示元件有作者、作品名、來源、授權連結與修改紀錄欄位；這次沒有重新向每一個原站取證。

- 自然／人文研究：`src/components/research/commonsPhotos.json` 共 70 筆，其中飲食文化照片為作者原創，其餘 69 筆依個別紀錄處理；詳見 [ResearchImageLicenses.md](../docs/ResearchImageLicenses.md)。
- 天體照片與比例圖：`src/components/globeTest/solarPhotos.json` 共 12 筆；詳見 [SolarPhotos.md](../docs/SolarPhotos.md) 與 [逐張核對資料](../docs/ResearchImageLicenses.json)。
- 望遠鏡推薦照片：`src/components/telescopeTest/recommendationPhotos.json` 共 17 筆；詳見 [TelescopeRecommendationPhotos.md](../docs/TelescopeRecommendationPhotos.md) 與 [逐張核對資料](../docs/TelescopeRecommendationImageLicenses.json)。

各筆可能採用 CC BY、CC BY-SA、CC0、公有領域或來源特定條款，不統一寫成 CC。木星照片保留 NASA／JPL-Caltech／SwRI／MSSS／Kevin M. Gill 的既有署名與 JPL 條款；不單憑 NASA 名稱就推定全部公有領域。資訊按鈕與個別頁授權紀錄應保留。

`public/research-photos/human-food-culture-original.JPG` 是現有資料明列的 REMOANPU 原創攝影；其餘 `public/research-photos/` 舊版檔案見待確認清單。

### 作品封面、海報與音樂

喜愛作品頁已設個別圖片來源與權利說明，但 **15 筆 `permissionStatus` 目前全部為 `pending-permission`**。有署名、有下載來源或是非營利推薦，都不能直接視為取得海報重新託管與公開展示許可。

逐張紀錄以 [posterSources.json](../src/components/ballTest/posterSources.json) 為準；現行上架情況見 [RecommendationPosterIntegration.md](../docs/RecommendationPosterIntegration.md)，歷史權利研究見 [RecommendationPosterRights.md](../docs/RecommendationPosterRights.md)。不把後者較早的「未下載」狀態當成現況。

- [The Big Short](https://www.themoviedb.org/movie/318846-the-big-short/images/posters)：TMDB；`/images/recommendations/movies/the-big-short.jpg`，使用許可待確認。
- [The Parent Trap](https://www.themoviedb.org/movie/9820-the-parent-trap/images/posters)：TMDB；`/images/recommendations/movies/the-parent-trap.jpg`，使用許可待確認。
- [Deadpool](https://image.tmdb.org/t/p/original/3E53WEZJqP6aM84D8CckXx4pIHw.jpg)：TMDB；`/images/recommendations/movies/deadpool.jpg`，使用許可待確認。
- [HUNTER × HUNTER](https://www.themoviedb.org/tv/46298-hunter-x-hunter/images/posters)：TMDB；`/images/recommendations/anime/hunter-x-hunter.jpg`，使用許可待確認。
- [WITCH WATCH](https://www.themoviedb.org/tv/261868/images/posters)：TMDB；`/images/recommendations/anime/witch-watch.jpg`，使用許可待確認。
- [月刊少女野崎くん](https://www.themoviedb.org/tv/61379-monthly-girls-nozaki-kun/images/posters)：TMDB；`/images/recommendations/anime/monthly-girls-nozaki-kun.jpg`，使用許可待確認。
- [老窮奇幻紀事](https://www.books.com.tw/products/E050212894)：博客來；`/images/recommendations/literature/old-poverty-chronicles.webp`，使用許可待確認。
- [Okay for Now](https://archive.org/details/okayfornow0000schm)：Internet Archive（同版館藏封面掃描）；`/images/recommendations/literature/okay-for-now.jpg`，使用許可待確認。
- [All Tomorrows](https://archive.org/details/alltomorrows)：Google 圖片快取；`/images/recommendations/literature/all-tomorrows.jpg`，使用許可待確認。
- [Hamilton](https://www.themoviedb.org/movie/556574-hamilton/images/posters)：TMDB；`/images/recommendations/performing-arts/hamilton.jpg`，使用許可待確認。
- [Come From Away](https://www.themoviedb.org/movie/727333-come-from-away/images/posters)：TMDB；`/images/recommendations/performing-arts/come-from-away.jpg`，使用許可待確認。
- [Next to Normal](https://www.themoviedb.org/movie/1228596-next-to-normal/images/posters)：TMDB；`/images/recommendations/performing-arts/next-to-normal.jpg`，使用許可待確認。
- [Persona 3 Reload](https://www.mobygames.com/game/216878/persona-3-reload/cover/group-382956/cover-915938/)：MobyGames；`/images/recommendations/games/persona-3-reload.jpg`，使用許可待確認。
- [人狼村之謎（Raging Loop／レイジングループ）](https://www.mobygames.com/game/136189/raging-loop/cover/group-234170/cover-600151/)：MobyGames；`/images/recommendations/games/raging-loop.webp`，使用許可待確認。
- [Fate/Grand Order](https://p2.bahamut.com.tw/B/2KU/36/0001206836.JPG)：巴哈姆特；`/images/recommendations/games/fate-grand-order.jpg`，使用許可待確認。

音樂的六首作品使用 Spotify 官方播放器。未發現本站另外託管的音效／背景音樂檔；不把播放器中的歌曲當成可自行下載或重新散布的音樂素材。

### 研究文章

- 自然、人文及天體科普正文保留各文章的來源與改寫說明；現有 ArticleSources／ResearchNotes 提供 Wikipedia 條目與 CC BY-SA 4.0 連結，相關原創角色對話另列。
- 首頁歷史長卷的 18 篇文章有各自的 Wikipedia 與其他參考資料連結，但目前顯示元件未見相同的改寫／分享授權說明。是否包含需依 CC BY-SA 分享的實質改寫內容，及應補的文字與署名範圍，列為待確認；不能只因列出參考網址便宣布已完成授權要求。
- 正式閱讀內容仍以逐篇來源為準，不把所有研究文字統一歸為自創，也不把僅查閱的資料一律寫成直接複製。

## 其他程式及互動參考

### 研究桌互動後轉場

- 專案：[Awwwards Framer Motion Page Transitions](https://github.com/rashsvr/Awwwards-Framer-motion-page-transitions)。
- 作者帳號：[rashsvr](https://github.com/rashsvr)。
- 用途：`src/components/CurveTransition.jsx` 的曲線轉場改作。
- 授權：上游 README 明列 MIT，但根目錄未見獨立 LICENSE；版權年份與完整權利人聲明未確認，不自行編造。
- 本地紀錄：[THIRD_PARTY_LICENSES.md](../THIRD_PARTY_LICENSES.md)。此檔在儲存庫根目錄，現有建置不會自動把它發布到網站。補齊正式發行聲明前不能只依原始碼註解認定已完成。

### GENESIS 字母互動

- 專案：[boknows-text-image-template](https://github.com/boknowsworld/boknows-text-image-template)。
- 現有上游授權記錄：Copyright (c) 2026 bobobo521，MIT。
- 用途：`src/components/GenesisLetters.jsx` 的彈簧公式與退場時序改作，仍由正式進站頁的 `HistoryTitle.jsx` 使用；字母圖片為本站美術，沒有把它們套用成第三方程式的 MIT 授權。
- 已附完整授權：`public/licenses/boknows-text-image-MIT.txt`；本次建置目錄亦有對應檔案。

### 喜愛作品選單

- 來源：[Skiper UI — Skiper53 / ExpandOnHover vertical](https://skiper-ui.com/v1/skiper53)。
- 本地改作元件：`src/components/ballTest/WorkSelector.jsx`。[官方 registry](https://skiper-ui.com/r/skiper53.json) 現在列作者為 [gxuri](https://x.com/gxuri__)；既有本地註解記為 `@gurvinder-singh02`。兩者的版本／作者對應仍待確認，不把本地註解當成已核實的正式作者署名。
- 官方元件頁允許個人與商業使用及修改，免費版要求署名 Skiper UI；不是任意標成 MIT。
- 頁面已有「Selector adapted from Skiper UI」回連。原示例插畫未採用，不將示例插畫作者誤列為本站插畫作者。

### 魔法藥水沙盒

- 網站：[Sandspiel](https://sandspiel.club/)。
- 作者：[Max Bittker](https://github.com/MaxBittker)。
- 程式與授權：[GitHub](https://github.com/MaxBittker/sandspiel)、[MIT License](https://github.com/MaxBittker/sandspiel/blob/master/LICENSE)，Copyright (c) 2018 Max Bittker。
- 原始說明：一開始是看到 Sandspiel 後，發現作者有分享代碼後製作的。
- 現有程式紀錄為參考 falling-sand 機制與上游規則後，以 JavaScript 獨立實作，未匯入 Sandspiel 的 Rust／WASM、renderer、shader 或 UI；不將整個沙盒誤稱為直接移植。
- 正式沙盒已有頁尾署名與 GitHub 回連，完整 MIT 文字在 `public/licenses/sandspiel-MIT.txt`，本次建置目錄亦有對應檔案。

### 拼圖

- `src/components/puzzle/engine.js` 註記為獨立實作；未發現第三方拼圖引擎或特定外部參考專案的引用。
- 原借物表的「拼圖」項目保留。若另有曾參考的網站或程式，名稱與連結待補，不自行找一個相似專案冒充來源。
- 拼圖圖片使用現有作品資料的作者署名，第三方影像若併入圖稿，仍需另外核實；不能把拼圖功能獨立實作推導成每張圖所有元素都原創。

### Live2D SDK

- [Cubism Web Framework](https://github.com/Live2D/CubismWebFramework)：[Live2D Open Software License](https://www.live2d.com/eula/live2d-open-software-license-agreement_en.html)。
- [Cubism Core](https://www.live2d.com/en/sdk/about/)：[Live2D Proprietary Software License](https://www.live2d.com/eula/live2d-proprietary-software-license-agreement_en.html)。Core 不列為 MIT。
- 本地授權紀錄：`src/vendor/cubism/LICENSE.md`；Core 檔頭及公開發行的 shader 保留 Live2D 版權／授權連結。
- [SDK 發行授權說明](https://www.live2d.com/en/download/cubism-sdk/release-license/)：仍需按實際使用者／發行者條件核對適用資格，不能因角色素材原創就略過 SDK 條款。
- 尤塔的立繪、模型與動作為作者已確認的原創，不要求第三方模型署名。

## 待確認與待補齊事項

### Google Earth 圖組

- 原始圖資供應者署名、截圖日期與未加工畫面均未保留，不能補寫臆測資料。
- 調色加工及 14 張版本的使用範圍尚未確認符合官方條件。
- 目前缺圖片顯示處的正確署名；集中借物表的連結本身不能補足。
- 處理方式先由作者檢查本節規範與前述選項，再決定恢復來源、重新取圖或改用其他底圖。本次保持圖片與頁面不變。

### 三件非商業模型與 EOX 影像

- 自然研究筆記 BOOK、Cat Mug、Saloon - Pocket Watch 是 CC BY-NC 4.0。
- EOxCloudless 2020 是 CC BY-NC-SA 4.0 的非商業圖層。
- 若網站改為商業或宣傳用途，需重新確認適用條件或另取得許可；不能只靠署名取代用途限制。

### 模型修改與尚未對應的模型檔

- 原清單未註明修改的四件模型，只寫「未另提供修改紀錄」，不宣稱完全未修改。
- `Mode/earth-me.glb`、`Mode/hourglass.glb` 是保留模型；目前正式頁面直接使用的是兩個 optimized GLB。`public/assets/earth.glb` 沒找到前端引用，但 public 檔案會隨建置複製。這些保留／公開檔案與作者原創或前述 Sketchfab 原作的精確對應，仍待確認。
- `Mode/Big.glb` 裡的物件對應以作者提供的名稱為基礎。這次沒有取得 13 件原始下載檔做逐網格比對；不能單靠相似節點名稱推定所有貼圖或次要部件的來源。

### 推薦海報與舊照片

- 15 張推薦封面／海報的權利人及重新託管許可待確認，詳見逐張資料。現有侵權聯絡／移除聲明不能替代授權。
- `public/research-photos/human-theatre.jpg`、`human-computers.png`、`human-film-animation.jpg` 未找到現行前端引用；仍會隨 public 發布。需要核對其來源與是否為既有授權照片的舊版本。此階段不刪除。
- 照片的逐項來源檔有完整必要欄位；若新增裁切、調色或轉檔，需同步更新個別修改說明。CC BY-SA 與其他特定條款不可統一改寫。

### 正式發行的軟體授權聲明

- 本次檢查的 `dist/licenses/` 只有 boknows 與 Sandspiel 兩份完整授權；根目錄 `THIRD_PARTY_LICENSES.md` 不在公開建置內。
- 目前實際打包的 React、React DOM、scheduler、Three.js、framer-motion、motion-dom、motion-utils 的完整 MIT 版權／許可文字，未在已檢查的 JS 產物或公開授權檔中找到。需補隨發行保留的聲明，而非把所有 npm 套件塞進借物表。
- MapLibre 的本地 `node_modules/maplibre-gl/LICENSE.txt` 除主程式 BSD-3-Clause，還包含其內嵌程式的通知；正式發行應一併保留完整檔案，不只寫「MapLibre BSD」。
- 字型 OFL 在來源資料夾；目前沒有獨立的公開 OFL 副本。尚未逐一解碼 WOFF2 的 name 表以判定內嵌聲明是否已足夠，不能直接宣稱違反 OFL。建議後續隨發行附三份原始 OFL，保留各自版權文字。
- Live2D Framework 的完整授權文件在原始碼中；公開 Core／shader 有檔頭連結，但正式發行應核對完整聲明與 SDK 發行條件。
- 可在後續實作時統一提供軟體聲明檔與字型授權檔，再由借物表連過去。本次未修改打包設定、public 授權檔或套件。

### 其他仍待確認的資訊

- 拼圖若另有外部互動參考，待作者補充連結。
- Skiper53 官方 registry 的 `gxuri` 與本地註解 `@gurvinder-singh02` 不一致；需確認當初採用的版本與作者對應。Skiper UI 官方元件與使用條件已核對。
- 首頁歷史文章的改寫／授權說明需依實際內容補查；不影響保留各章原參考資料。
- `reference/` 的參考截圖僅作設計比對，不等於網站已獲准轉載。沒有發現這些檔案被目前正式入口直接載入。

## 頁面位置與呈現建議

- 現有正式主頁在 `src/pages/HomePage.jsx` 載入 HomeAuthor，之後才是 Footer。建議未來把「參考資料與素材來源」放在作者名片下方、Footer 前，不必新增路由或後端。
- 沿用米白底、棕色文字、既有標題與細分隔線；分類使用簡單清單。13 件模型可放在一個原生 details 折疊區，各件保留原名、作者、來源、授權及修改內容，避免多層折疊。
- 字型／照片可各自小分類；照片維持原頁逐張署名，只在這裡提供索引。地圖及 Google Earth 必要的就近署名仍留在素材顯示處。
- 未來公開連結可使用新分頁並加 `rel="noopener noreferrer"`。目前只有 Markdown 檔，未宣稱已驗證網站的點擊行為。
- 專案已有 `?raw` 匯入 Markdown、文章解析與 React 行內連結渲染，可沿用；HomeAuthor 目前只做段落分割，不能直接當成完整 Markdown 渲染器。接入時只需補現有機制缺少的小標題／清單處理，不需另造一套內容系統。本次沒有實作渲染器。
