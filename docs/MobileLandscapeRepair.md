# Mobile landscape repair audit

本輪只針對桌機構圖統一、觸控與已回報問題；不修改素材、台詞（指定錯字除外）或 3D 設定。

## 可由程式確認的原因

- 進站頁實際是 src/dev/history/HistoryTest.jsx，並非舊 IntroScreen。父層 pointer capture 及合成 click 攔截也作用到重播按鈕。原生按鈕現在排除於時代手勢之外。
- 地球文明史的手機拖曳由瀏覽器原生 scrollLeft 驅動；進站頁則是放開後切換一個時代，需等待圖片解碼。保留兩者差異，改為在 48px 有效手勢時預先排入下一時代解碼，並避免重寫未變更的 DOM 狀態。
- 原桌機比例規則僅匹配 <=1000px 且 <=600px 的觸控橫向視窗，其他手機／平板仍走原窄版重排。現以 <=1440px 的主要粗指標橫向視窗沿用 1440×900 桌機參考。細指標桌機不變。
- 功能介紹的三欄兩排規則已從來源移除。故事字級被共用 !important 覆蓋；現使用與插畫相同的比例，同步縮放文字寬度並保留桌機字型與敘事內容。
- 過場 SVG 的 CSS 高度含 600px，但 viewBox 使用未投影的視窗＋600 座標。現在以同一份 JS 尺寸指定顯示範圍，並使用 meet 保持正方形。
- REMO 方格原最小 88px 不隨參考構圖縮小；現在與格線、間隙同步縮放，保留既有目標 ID 與動畫。
- 主頁線條原使用整份長文件大小的 SVG；改為同一路徑座標的視窗大小繪製區域。路徑、顏色、粗細與捲動映射不變；量測合併到 RAF。
- 推薦頁原有 180ms 點擊忽略門檻，且差分會重新要求已顯示素材的解碼。現逐次接受有效 click、保留同差分強制轉場，重用已顯示圖片，使用有上限的快取於閒置時預解碼下一句，並 memo 化 SVG。
- 拼圖指定「我考了瑪德蓮」改為「我烤了瑪德蓮」。短觸控視窗的作品圖文檢視圖片上限改為 26svh，保留原上下圖文排列與放大檢視。

## 驗證限制

瀏覽器自動化回報 The browser access host is unavailable。沒有真實 iOS／Android 畫面、觸控、FPS 或 frame-time 驗收。CSS／幾何測試、事件測試與正式建置不能取代實機。

## 全部尺寸／觸控 media query 盤點

排除 vendor 與 prefers-reduced-motion 單獨規則；保留動畫偏好與專用 Canvas／地圖手勢。窄／短視窗規則由既有 PostCSS 桌機投影處理，並非逐頁追加覆蓋。研究畫布、漫畫與故事的既有座標縮放排除重複換算；人文閱讀元件不再被過寬的 ht-* 排除。

共 114 個規則。

| 檔案與行號 | 條件 |
|---|---|
| src/components/BigIntroductionStack.css:182 | `(max-width: 600px) and (orientation: landscape) and (hover: none) and (pointer: coarse)` |
| src/components/ComicIntro.css:43 | `(max-height: 540px), (max-width: 600px)` |
| src/components/IntroScreen.css:235 | `(max-width: 600px)` |
| src/components/Prelude.css:84 | `(max-width: 900px)` |
| src/components/Prelude.css:88 | `(max-height: 600px) and (min-width: 700px)` |
| src/components/Prelude.css:102 | `(max-height: 600px) and (min-width: 700px)` |
| src/components/TComicPage.css:117 | `(max-width: 600px)` |
| src/components/ballTest/BallTest.css:122 | `(max-width: 1200px)` |
| src/components/ballTest/BallTest.css:123 | `(max-width: 760px)` |
| src/components/ballTest/BallTest.css:124 | `(max-height: 620px)` |
| src/components/ballTest/BallTest.css:152 | `(max-height:680px)` |
| src/components/ballTest/BallTest.css:165 | `(max-height:620px)` |
| src/components/ballTest/BallTest.css:177 | `(max-width:760px)` |
| src/components/ballTest/CharacterDialogue.css:48 | `(max-height:680px)` |
| src/components/ballTest/CharacterDialogue.css:49 | `(max-height:620px)` |
| src/components/ballTest/CharacterDialogue.css:50 | `(max-width:1000px)` |
| src/components/bigTest/BigTest.css:76 | `(max-width: 760px)` |
| src/components/globeTest/GlobeTest.css:40 | `(max-width: 650px)` |
| src/components/globeTest/GlobeTest.css:42 | `(max-height: 680px)` |
| src/components/globeTest/GlobeTest.css:43 | `(max-height: 540px)` |
| src/components/globeTest/GlobeTest.css:91 | `(max-height: 600px)` |
| src/components/globeTest/GlobeTest.css:92 | `(max-width: 1050px)` |
| src/components/globeTest/GlobeTest.css:96 | `(max-height: 600px)` |
| src/components/globeTest/SolarObservation.css:43 | `(max-width:650px)` |
| src/components/globeTest/SolarObservation.css:49 | `(max-width:360px)` |
| src/components/globeTest/SolarObservation.css:50 | `(max-height:600px)` |
| src/components/main/HomeAuthor.css:21 | `(max-width:1100px)` |
| src/components/main/HomeAuthor.css:22 | `(max-width:760px)` |
| src/components/main/HomeAuthor.css:23 | `(max-width:540px)` |
| src/components/main/HomeAuthor.css:34 | `(max-width:760px)` |
| src/components/main/HomeAuthor.css:35 | `(max-width:540px)` |
| src/components/main/HomeCharacters.css:25 | `(max-width:1100px)` |
| src/components/main/HomeCharacters.css:26 | `(max-width:760px)` |
| src/components/main/HomeHeroAtmosphere.css:36 | `(max-width: 1100px)` |
| src/components/main/HomeHeroAtmosphere.css:41 | `(max-width: 850px)` |
| src/components/main/HomeHistory.css:26 | `(max-width:900px)` |
| src/components/main/HomeHistory.css:27 | `(max-width:600px)` |
| src/components/main/HomeHistory.css:69 | `(max-width:1000px)` |
| src/components/main/HomeHistory.css:70 | `(max-width:600px)` |
| src/components/main/HomeHistory.css:72 | `(min-width:901px)` |
| src/components/main/HomeHistory.css:96 | `(max-width:1000px)` |
| src/components/main/HomeHistory.css:102 | `(max-width:600px)` |
| src/components/main/HomeHistory.css:117 | `(max-width:600px)` |
| src/components/main/HomeHistory.css:156 | `(max-width:600px)` |
| src/components/main/HomeHistory.css:168 | `(min-width:701px)` |
| src/components/main/HomeHistory.css:189 | `(min-width:701px) and (max-height:700px)` |
| src/components/main/HomeSectionGeometry.css:76 | `(max-width: 600px)` |
| src/components/main/HomeWishbox.css:25 | `(max-width:760px)` |
| src/components/naturalTest/NaturalTest.css:8 | `(max-height:620px)` |
| src/components/naturalTest/NaturalTest.css:8 | `(max-width:850px)` |
| src/components/naturalTest/NaturalTest.css:78 | `(max-height:620px)` |
| src/components/naturalTest/NaturalTest.css:107 | `(max-width:600px)` |
| src/components/portalComics/BallComicPage.css:193 | `(max-width: 600px)` |
| src/components/portalComics/FieldComicPage.css:119 | `(max-width: 600px)` |
| src/components/puzzle/PuzzleGallery.css:31 | `(max-width:1000px)` |
| src/components/puzzle/PuzzleGallery.css:32 | `(max-width:700px)` |
| src/components/puzzle/PuzzleGallery.css:33 | `(max-height:620px) and (min-width:701px)` |
| src/components/puzzle/PuzzleGallery.css:49 | `(max-width:700px)` |
| src/components/puzzle/PuzzleGallery.css:50 | `(max-width:700px)` |
| src/components/research/ArticleContent.css:21 | `(max-width:600px)` |
| src/components/telescopeTest/TelescopeTest.css:10 | `(max-height:650px)` |
| src/components/telescopeTest/TelescopeTest.css:11 | `(max-width:850px)` |
| src/components/telescopeTest/TelescopeTest.css:26 | `(max-height:680px)` |
| src/components/telescopeTest/TelescopeTest.css:28 | `(max-width:850px)` |
| src/components/telescopeTest/TelescopeTest.css:77 | `(max-height:800px)` |
| src/components/telescopeTest/TelescopeTest.css:78 | `(max-width:950px)` |
| src/components/telescopeTest/TelescopeTest.css:79 | `(max-height:680px)` |
| src/components/telescopeTest/TelescopeTest.css:87 | `(max-width:950px)` |
| src/components/telescopeTest/TelescopeTest.css:145 | `(max-width:520px)` |
| src/components/telescopeTest/TelescopeTest.css:153 | `(max-width:650px)` |
| src/components/telescopeTest/TelescopeTest.css:173 | `(orientation:landscape) and (max-height:450px)` |
| src/components/weather/WeatherLetter.css:67 | `(max-height:700px)` |
| src/components/weather/WeatherLetter.css:75 | `(max-width:600px)` |
| src/dev/ModelMaterialEditor.css:215 | `(max-width: 480px)` |
| src/dev/ballIntro/ballIntro.css:27 | `(max-width:760px)` |
| src/dev/characters/characters.css:24 | `(hover: hover)` |
| src/dev/characters/characters.css:74 | `(max-width: 760px)` |
| src/dev/characters/characters.css:75 | `(max-width: 760px)` |
| src/dev/characters/characters.css:76 | `(max-width: 540px)` |
| src/dev/characters/characters.css:77 | `(max-width: 760px) and (max-height: 600px)` |
| src/dev/genesisCover/genesis-cover.css:6 | `(min-width:1600px)` |
| src/dev/genesisCover/genesis-cover.css:7 | `(max-width:1000px)` |
| src/dev/genesisCover/genesis-cover.css:8 | `(max-width:650px)` |
| src/dev/history/historyLabel.css:7 | `(max-width:340px)` |
| src/dev/history/historyTitle.css:26 | `(pointer:coarse)` |
| src/dev/introTitle/introTitle.css:17 | `(max-width: 650px)` |
| src/dev/weatherPotions/WeatherPotions.css:99 | `(min-width:1700px)` |
| src/dev/weatherPotions/WeatherPotions.css:100 | `(max-width:1150px)` |
| src/dev/weatherPotions/WeatherPotions.css:101 | `(max-width:1050px)` |
| src/dev/weatherPotions/WeatherPotions.css:102 | `(max-width:590px)` |
| src/dev/weatherPotions/WeatherPotions.css:103 | `(max-width:590px)` |
| src/dev/weatherPotions/WeatherPotions.css:123 | `(max-width:590px)` |
| src/dev/weatherPotions/WeatherPotions.css:136 | `(max-width:1050px)` |
| src/edition/compactLandscape.css:4 | `(orientation:landscape) and (max-width:1440px) and (pointer:coarse)` |
| src/edition/compactLandscape.css:7 | `(orientation:landscape) and (max-height:600px) and (pointer:coarse)` |
| src/edition/edition.css:117 | `(orientation:landscape) and (max-height:500px)` |
| src/edition/edition.css:197 | `(max-width:1100px)` |
| src/edition/edition.css:198 | `(max-height:680px)` |
| src/edition/edition.css:199 | `(max-width:850px)` |
| src/edition/edition.css:209 | `(max-width:1050px)` |
| src/edition/edition.css:221 | `(max-height:680px)` |
| src/edition/edition.css:228 | `(max-height:680px)` |
| src/edition/edition.css:229 | `(max-width:950px)` |
| src/edition/edition.css:234 | `(max-height:680px)` |
| src/edition/edition.css:242 | `(max-width:1100px)` |
| src/edition/edition.css:248 | `(max-height:680px)` |
| src/edition/edition.css:263 | `(max-width:1200px)` |
| src/edition/edition.css:267 | `(max-width:1200px) and (max-height:680px)` |
| src/edition/edition.css:271 | `(max-width:1200px) and (max-height:680px)` |
| src/experiments/wish-intro/style.css:48 | `(min-width:800px) and (prefers-reduced-motion:no-preference)` |
| src/experiments/wish-intro/style.css:49 | `(max-width:600px)` |
| src/styles.css:289 | `(max-width: 1100px)` |
| src/styles.css:299 | `(max-width: 760px) and (hover: hover) and (pointer: fine)` |
| src/styles.css:404 | `(orientation: portrait) and (max-width: 1024px) and (hover: none) and (pointer: coarse)` |

## 本輪程式驗證結果

- 142 項相關測試通過；正式建置成功；git diff --check 通過。
- CSS／幾何測試尺寸：568×320、667×375、844×390、932×430、1024×600、1133×744、1366×1024；另以 1440×900 細指標桌機作為回歸基準。這些不是瀏覽器截圖或真實觸控驗收。
- 已檢查正式 CSS 產物：功能介紹維持六欄，沒有三欄兩排來源；包含故事比例變數與 26svh 圖片上限。
- 尚需實機確認：重播按鈕命中範圍、連續手勢手感、線條 frame time、角色切換的實際解碼／繪製耗時、拼圖完成首屏與文字換行。
