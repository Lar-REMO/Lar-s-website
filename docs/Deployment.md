# 正式部署

更新日期：2026-12-01。

- 儲存庫：https://github.com/Lar-REMO/Lar-s-website
- 正式網址：https://thewizardsgenesis.com/
- Vite `base`：`/`。自訂域名根目錄不使用 `/Lar-s-website/`。
- 自訂域名檔：`public/CNAME`，建置後必須保留於 `dist/CNAME`。
- `main` push 觸發既有 GitHub Actions Pages 工作流程；不變更 Cloudflare DNS 或 GitHub Pages 已核准的 HTTPS／域名設定。

## 發布前檢查

```sh
npm test
npm run build
node scripts/check-deployment.mjs
npm run models:check -- --dist
```

Actions 同樣執行完整測試、正式建置及域名入口檢查，再上傳 `dist` 並部署。不要上傳本機快取或模型實驗目錄。

圖片、字型、模型及Worker應使用Vite資產引用、`new URL(..., import.meta.url)`或`import.meta.env.BASE_URL`，避免寫死儲存庫子路徑。Live2D Core與Shaders亦沿用BASE_URL。

此次白屏原因：域名根目錄HTML可正常回傳，但舊建置仍請求 `/Lar-s-website/assets/`，導致入口JS、CSS及modulepreload全部404。域名驗證與HTTPS憑證本身正常。

舊帳號及子路徑在歷史報告、舊測量JSON及子路徑相容性測試中保留，以維持紀錄與測試原意，不作為現行部署設定。現行remote應為 `https://github.com/Lar-REMO/Lar-s-website.git`。
