# 研究書庫獨立測試版

啟動：`npm run dev`。入口：http://127.0.0.1:5186/?dev=research-library

自然：http://127.0.0.1:5186/?dev=research-library#world=natural
人文：http://127.0.0.1:5186/?dev=research-library#world=human
對話入口：自然 → 地球與地質 → 板塊構造（RESEARCH DIALOGUE）。目前採用正式頁的畫布瀏覽，不使用先前書庫的主題深連結。

僅 development 載入，不取代正式頁。正式 MD、圖片和分類均不變；新分類是獨立索引。既有工作區修改保持原樣。

## 分類結果

自然 36 篇、人文 35 篇，全部以原有 ID 讀取文案、圖片與圖片出處。板塊構造舊文與新對話各有入口。完整對照位於 `src/dev/researchLibrary/catalog.js` 的 `ids`。

| 自然領域 | 文章 ID |
| --- | --- |
| 宇宙與天文 | observational-astronomy, stellar-evolution, galaxies, cosmology, space-exploration, exoplanets |
| 地球與地質 | volcano, earthquakes, plate-tectonics, rocks-minerals, minerals, mountains-valleys, rivers-lakes, lakes, deep-sea |
| 氣候與環境 | currents, water-cycle, clouds, aurora, storms, atmosphere, seasons, seasonal-cycle |
| 生命與演化 | evolution, origin-of-life |
| 生態與物種 | photosynthesis, flowering-plants, pollinators, forests, fungi, seeds, animal-diversity, animal-behavior, ecosystems, biodiversity |
| 物質與能量 | tides |
| 人體與生命科學 | 尚無主題 |
| 數學與自然規律 | 尚無主題 |

| 人文領域 | 文章 ID |
| --- | --- |
| 哲學與思想 | mythology, religions, scientific-method |
| 社會與文化 | family-community, food-culture, cultural-heritage, commute, folklore |
| 歷史與文明 | early-humans, cities, ancient-civilizations, trade-routes, timeline |
| 政治與法律 | government, laws-rights, democracy, international-cooperation |
| 經濟與商業 | money-trade, economic-systems |
| 語言與文字 | language-families, writing-systems, language-change, conversation |
| 心理與認知 | 尚無主題 |
| 藝術與美學 | visual-arts, music, theatre, books, film-animation |
| 科技與工程 | bridges, electricity, computers, networks, space-exploration |
| 教育與傳播 | library, printing |

跨領域暫定：深海、河湖採地球系統角度放地球與地質；洋流放氣候與環境；潮汐以引力作用放物質與能量；極光暫放氣候與環境；光合作用放生態與物種。科學方法按認識論放哲學與思想；神話、宗教放哲學與思想，民俗放社會與文化；書籍推薦放藝術與美學；印刷與圖書館放教育與傳播。自然／人文各自原有的 space-exploration 保留兩篇，彼此不合併。

## 新增與編輯研究紀錄

在 `content/research-library/` 新增 `.md` 即自動出現在指定領域。不需要修改閱讀頁。檔名是穩定 ID，避免與同領域舊文章 ID 重複。板塊構造是刻意共用主題 ID，分開顯示典藏／對話入口。

```md
# 中文標題
英文：English Title
領域：natural/earth
成員：拉爾、緹芙波、阿瑞娜、德俄斯庫里

開場說明，可省略。

## 01／章節名稱
旁白或一般說明。

@拉爾
這段是角色的發言，可以持續多行，沒有字數限制。
以空白行結束這一個內容區塊。

@緹芙波
可以任意排序與重複發言。

### 章節內的小標題
一般說明可以搭配 **粗體**、清單與連結。

:::note
研究筆記寫在這裡。
:::

![圖說與替代文字](/research-photos/已存在的圖片.jpg)

> 引用文字。

## 02／追加的章節
已發布後直接在參考資料之前追加章節。

## 參考資料
[資料名稱](https://example.com)
```

短篇可省略所有 `##` 章節，會自動使用單一「研究紀錄」閱讀單元。`## 參考資料` 是保留標題，不計入章節；全篇資料來源會在各章以可展開區塊提供。內容區塊以空白行分隔；角色發言與 note 內如需換行，使用單一換行。頭像自動依姓名查找既有 `Art/avatar` 與最佳化版本；新增成員使用一致的姓名與既有角色素材流程。

`![圖說](legacy:plate-tectonics)` 可沿用既有文章圖片及其出處資訊；一般本地圖片必須自行確保使用權與適當圖說。測試圖沿用岩層照片，並非板塊分布示意圖。

新增領域：編輯獨立的 `catalog.js`，加入 `field(id, 中文名, 英文名, 導讀問題, 舊文章ID清單)`；主題數量可為零，版面自動延伸。領域導讀可直接編輯 `content/research-library-guides/{natural或human}-{領域ID}.md`；已提供 18 份獨立 MD 初稿。

## 驗證

目前測試版沿用正式頁的 NaturalTest、相機拖曳／縮放、板塊裝飾、主題卡與原文章閱讀側欄。新增獨立分類視圖、畫布資料與對話閱讀欄。主題超過八個（含導讀）時使用三欄，其他維持兩欄；依行數增加板塊高度與間距。總覽依領域數量採三或四欄，保留原本卡片樣式。

已以瀏覽器驗證兩個世界切換、大板塊選擇、領域導讀、舊文與書籍推薦、Esc 返回、空領域、板塊構造六章目錄與四位成員。沿用正式頁的總覽、類別選單、拖曳與縮放操作；不再使用前一版的側邊索引、搜尋書架與獨立全頁閱讀版面。正式頁原始資料未修改。
