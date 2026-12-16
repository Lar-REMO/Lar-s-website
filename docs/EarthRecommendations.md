# 地球推薦設定

正式作品推薦頁沿用同一個元件，預設為天球推薦。切換模式會清除目前選取、索引、對話與角色暫存，避免兩組資料混用。

設定檔：`src/components/ballTest/earthRecommendations.js`。

- `categories`：沿用分類名稱，各分類的 `works` 填入本模式作品 ID。
- `works`：獨立作品資料，欄位沿用天球推薦；每件作品的 `dialogue` 沿用現有多人對話及立繪提示格式。
- `workMarkdown`：本模式獨立作品介紹，鍵名對應作品的 `markdown` 欄位。
- `characters`：目前沿用拉爾與緹芙波。新增立繪仍須在現有角色素材系統登錄，無需另外開發角色渲染器。
- `openingDialogue`、`chatDialogue`：開場與閒聊，尚無文案，因此為空陣列。
- 問號視窗文案：`content/ball/earth-recommendations-info.md`；第一行一級標題固定顯示，其餘內容在內文區捲動，支援標題、段落、粗體、清單與連結。
- `submissionFormUrl`：未設定時投稿按鈕停用；填入完整 Google 表單 HTTPS 網址後，以新分頁開啟。

目前沒有地球推薦作品，也未加入正式介紹、投稿規則或角色台詞。
