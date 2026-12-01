# 搜尋與社群分享設定

正式域名：https://thewizardsgenesis.com/

- Site Name：The Wizard’s GENESIS
- Title：The Wizard’s GENESIS  魔法師們的創世紀
- Description：其實地球⋯是魔法師們創造出來的？！結合故事、科普與互動，一起來探索這顆他們創造的「世界」吧！
- 站級 Metadata、Open Graph、Twitter Card、canonical、WebSite JSON-LD 均直接置於 `index.html`，不依賴 JavaScript 或開場完成。
- 原圖 `Art/website-post.jpg` 為 1200×630 JPEG；`public/social/website-post-e44e99baf5.jpg` 是原檔逐位元組複本，沒有裁切或重新壓縮。
- 圖標來源 `Art/genesis-icon.png` 為 512×512 透明 PNG。沿用 32／180／192／512px 衍生檔及 Manifest，另補 48px PNG 供搜尋結果使用。原檔不變。
- 圖標與分享圖片含內容版本識別，便於快取更新；社群平台自己的預覽快取仍可能需要重新抓取。

## 路由與索引範圍

正式入口使用根目錄加 `?edition=main`、`?edition=lab`、`?edition=globe` 等查詢參數。GitHub Pages 可以直接回傳同一份 `index.html`，不依賴子路徑 rewrite。Vite base `/` 與 `public/CNAME` 維持不變。

目前是純用戶端 React：HTML 的 `#root` 沒有預先輸出的內容；長卷、WebGL、需點擊才開啟的文章及按鈕式導覽，不能保證搜尋引擎會完整探索。Google 支援 JavaScript 渲染，但不代表會操作互動功能。一般社群抓取器亦不執行 React，因此使用靜態 head 提供站級預覽。

本次 canonical 與 Sitemap 僅指定主網址；所有 edition 入口共用站級 SEO，不宣稱已支援獨立頁面索引。不將相同空殼 HTML 的查詢參數、動畫過場、測試與編輯器入口列成獨立搜尋內容。robots.txt 允許抓取，沒有封鎖 JS、CSS、圖片或查詢參數。

若未來需要科普文章及角色檔案個別出現在搜尋結果，建議另行採用建置時靜態產生：每篇內容有可直接載入的 HTML、獨立 title／description／canonical，以及真正的 `<a href>` 連結，再將這些 canonical URL 加入 Sitemap。若改用子路徑，GitHub Pages 必須有相應的實體 HTML／index.html。這是後續工作，本次不改路由、可見文案或導覽。

## 關鍵字方向（研究建議，不注入 Meta Keywords）

- 品牌：The Wizard’s GENESIS、魔法師們的創世紀。
- 作品定位：原創奇幻故事、互動敘事、互動式科普、數位藝術、original fantasy story、interactive storytelling、interactive science、digital art。
- 地球／天文：地球探索、天體觀測、太陽系、Earth exploration、astronomy、solar system。
- 自然／人文：自然科學、人文知識、natural science、humanities。
- 體驗：3D 互動網站、故事與科學、interactive 3D website、science through storytelling。

這些是內容定位方向，沒有搜尋量或排名保證。現有內容以繁體中文為主，英文只作品牌／作品領域方向；未提供實際英文頁面前，不設定虛構的 en hreflang。未新增可見關鍵字區塊、Meta Keywords、SearchAction、評分或其他不符合網站實際功能的結構化資料。

## 部署後操作

1. Search Console 的已驗證 Domain property → Sitemaps，提交 `https://thewizardsgenesis.com/sitemap.xml`。
2. URL inspection 輸入主網址 → Test live URL；確認可抓取、canonical、渲染截圖及資源狀態，再 Request indexing。
3. 後續查看 Page indexing 與 Google 選定的 canonical；Sitemap 與結構化資料不保證收錄或顯示樣式。
4. 若 Facebook 等仍顯示舊預覽，可使用其分享除錯工具要求重新抓取。LINE／Discord／X 也有各自快取與顯示規則，不保證立即刷新或完全不裁切平台呈現的預覽。
