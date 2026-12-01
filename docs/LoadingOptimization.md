# 頁面載入邊界優化

2026-12-01。正式來源已整合，本次沒有遠端部署。

## 修改範圍

- 移除App掛載後無條件執行的瓶中氣象import。
- 開場長卷、創世故事、首頁、望遠鏡漫畫與門戶漫畫改由實際頁面需求載入；其他已有lazy入口統一沿用同一份可預載loader。
- 指標移入、鍵盤聚焦對應入口，以及真正發起導航時預載下一頁JS。首訪／回訪／重播仍以原本的目的地判斷為準，沒有預先更動visit狀態。
- 直接輸入網址時，僅預載網址對應的頁面，與App平行下載，避免App載入完成後才開始請求子頁。
- 原有曲線遮罩、圓形揭幕與900ms開場交接保持原時序。目的頁實際掛載後才釋放遮罩；首頁掛載後才還原捲動與焦點。
- 保留原DOM結構；PortalPageArrival抽成輕量共用檔，原有700ms CSS規則原樣移出漫畫包。HomePage回傳Fragment，開場使用不產生DOM的PageCommit。
- 長卷圖片與其素材預載程式、創世故事完整圖片及翻頁動畫預載、現有美術與文案均未調整。
- 不修改chunk警告門檻、不強拆Three.js／MapLibre、不重構正式排版或編輯器功能，也沒有新增套件。

`src/pages/pageModules.js`持有真正的import函式，預載與React.lazy共用同一個in-flight Promise。`src/lib/pagePreload.js`負責共用請求、失敗後清除自訂快取、意圖事件與清理。實際載入失敗仍由原有DestinationBoundary與重新載入UI處理；不承諾所有瀏覽器都能不重新整理而重試失敗的原生ES module URL。

## 前後比較

條件：Apple M5／Chrome，正式preview（4186）、1440×900、每入口全新browser context。一般入口、首頁、研究室、天體、望遠鏡、瓶中氣象以進站約5秒為採樣點。只計JS資源內容，不含CSS、字型、圖片、GLB或HTTP headers；KB採十進位。gzip欄是本地preview實際encodedBodySize，不能直接當作GitHub Pages傳輸設定或所有設備的載入時間。

|入口|JS未壓縮 KB：前→後|本地壓縮後 KB：前→後|JS請求數：前→後|
|---|---:|---:|---:|
|一般入口／長卷|1,035.24→625.42|315.50→169.10|9→18|
|首頁*|1,035.24→873.01|約315.50→270.57|9→25|
|研究室|1,777.56→1,180.70|512.13→337.22|14→23|
|天體觀測|1,834.13→1,287.07|535.35→380.93|17→27|
|望遠鏡|3,155.25→2,615.48|890.20→738.79|20→31|
|瓶中氣象|1,035.24→493.48|315.50→160.14|9→18|

*舊版首頁的數值由舊建置的完整靜態import依賴圖推算，與當時一般入口的共用App及無條件Weather依賴相同；不將之前非canonical的edition=home採樣冒充正式首頁實測。正式首頁網址為edition=main。其餘本表的舊版值及所有新版值為瀏覽器採樣。

JS總量約減少：一般入口39.6%、首頁15.7%、研究室33.6%、天體29.8%、望遠鏡17.1%、瓶中氣象52.3%。App檔本身621,496→34,128 bytes；部分共用程式移到其他chunk，故整站收益以上表總量為準。

其他入口：舊版由建置import graph推算，新版直接進入實測（不混稱前後皆為瀏覽器測量）：

|入口|JS未壓縮 KB：前→後|JS請求數：前→後|
|---|---:|---:|
|創世故事|1,035.24→464.78|9→20|
|門戶漫畫：globe／natural／human／ball，各頁|1,035.24→462.31|9→20|
|望遠鏡漫畫|1,035.24→451.41|9→19|
|人物|1,046.39→499.14|11→22|
|拼圖|1,052.77→471.54|10→19|
|自然研究|1,228.72→623.55|15→22|
|人文研究|1,368.65→763.49|16→23|
|作品推薦|1,204.52→599.40|13→20|

請求數增加是頁面與共用模組的實際拆分結果，尤其直接網址的平行預載讓部分小型共用模組獨立輸出。已確認冷入口的JS URL沒有重複。它們可平行請求，不等於同樣數量的串行往返；但仍有請求及模組初始化成本，因此不把容量下降直接換算為載入秒數。沒有為追求500KB或更少請求而繼續拆／併大型函式庫。

## 載入時機

最終一般入口樣本：HistoryTest、HistorySquares約25ms開始請求，App約31ms開始；原本為App先到，再發起目的頁import。這是本地請求順序，不是遠端效能承諾。

完整開場樣本：

- 創世故事JS在進入意圖後開始請求，長卷保持原畫面至故事素材準備好，再走原900ms交接。
- HomePage在最後一段故事完成、開始曲線遮罩時請求；不是一進站就下載首頁程式。
- 所有一般入口／其他子頁冷載入均未請求WeatherPage；直接進瓶中氣象則正常載入。
- 研究室聚焦瓶中氣象按鈕時預載，網址仍留在研究室；點擊才走既有圓形轉場與首次信件流程。

## 驗證

- 完整npm test：385／385通過（最終一輪約59.1秒）。新增3項測試涵蓋共用in-flight／完成結果、預載失敗後重試、意圖事件與監聽器清理。
- 正式npm run build：通過。
- npm run models:check -- --dist：通過，正式優化模型及原始備份hash不變，建置沒有重複帶入原始模型。
- 17個正式入口逐一直接進入並重新整理成功：intro、main、lab、globe、telescope、bottled-weather、story、四個門戶漫畫、t-comic、characters、puzzle、natural、human、favorites。最終瀏覽器測試無pageerror。
- 正常動畫模式走完整長卷→四頁故事／13段台詞→三次翻頁→首頁五步揭幕，完成後主視覺正常。沒有縮短動畫、跳過台詞或更改觸發條件。
- 首頁JS故意延遲1400ms：目的內容尚未掛載時曲線遮罩維持covered；內容掛載後才revealing。
- WeatherPage及ComicPages故意延遲1300ms：圓形轉場維持preparing與circle(0px)，目的頁準備好後才揭幕；兩者都能返回研究室。
- 人物往返：離開當下scrollY=2233.5，返回=2233.5，焦點回hc-enter。首頁深處重新整理：5019→5019；瀏覽器Back／Forward恢復正常，已完成揭幕不重播。
- 正式頁面的排版截圖目視正常；不把這次功能回歸當作全尺寸逐像素視覺測試或真實低階硬體效能測試。

少數測試初稿因選錯CSS selector、未先關閉既有信件對話框而逾時，修正測試操作後通過；另一次測試恰逢dist正在重建而404，改在建置完成後重跑通過，均非正式頁面程式錯誤。

## 保留的警告

- AssetCrop（約650.60KB）：Three.js、GLTFLoader、OrbitControls與3D共用工具，仍僅3D頁面使用。
- TelescopeTest（約1,180.64KB）：主要是MapLibre與望遠鏡功能，仍只在望遠鏡使用。
- MapLibre Worker約510.70KB，為獨立worker產物。

App已不再超過門檻。上述大型引擎沒有為消除警告而被硬拆；本次沒有聲稱提升持續旋轉、地圖操作或粒子模擬FPS。

## 證據

- [舊版瀏覽器採樣](validation/loading-optimization/before-browser.json)
- [其他舊入口依賴圖推算](validation/loading-optimization/before-derived.json)
- [最終17入口與重新整理](validation/loading-optimization/after-browser.json)
- [完整開場與請求時間線](validation/loading-optimization/full-opening.json)
- [延遲首頁、預載意圖與還原](validation/loading-optimization/navigation.json)
- [延遲門戶與返回](validation/loading-optimization/delayed-portals.json)
