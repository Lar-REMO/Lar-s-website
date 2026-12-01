# The Wizard’s GENESIS — 主開發版本

正式網站：https://thewizardsgenesis.com/ · 儲存庫：https://github.com/Lar-REMO/Lar-s-website


自 2026-10-11 起，這個資料夾承接兩輪 Codex Edition，作為接下來主要開發版本。視覺、互動與原創素材保留。主開發分支為 `genesis-next`；正式網站由 `main` 的既有 GitHub Pages 工作流程部署。

- 開發路徑：`/Users/remoanpu/Desktop/The-Wizards-GENESIS`
- 開啟 `GENESIS-Main.code-workspace` 即可在 VS Code 開發，工作區只包含新版本。
- `npm run dev` → http://127.0.0.1:5186/
- `npm run build` → dist
- `npm run preview` → http://127.0.0.1:4186/
- 已安装依賴，這次不用再安裝。新環境用 `npm ci`，Node 符合 Vite 的 `^20.19.0 || >=22.12.0` 要求。

[目前 Git 接入與日常開發](docs/GIT-INTEGRATION.md) · [接入前交接紀錄](docs/PROJECT-HANDOVER.md) · [兩輪設計及啟動說明](README-CODEX.md) · [第二輪紀錄](docs/Codex-Edition-round2.md)

原版保留在 `/Users/remoanpu/Desktop/The Wizard's GENESIS`，包含未提交修改、Git 歷史、素材及開發紀錄；不要在原版進行新開發或清理。第一輪 Edition 封存仍在 `versions/`。

### 圖片衍生版本

原始美術保留；網頁衍生圖的產生與驗證見 [圖片優化維護流程](docs/ImageOptimization.md)，本批量測與限制見 [第一階段驗證報告](docs/ImageOptimization-Phase1.md)。

### 完整字型與 3D 效能

完整字型的產生、驗證與更新方式見 [字型維護](docs/FontOptimization.md)；本批 3D 基準、改善及尚未採用方案見 [第二階段效能報告](docs/Performance-Phase2.md)。

### 正式效能優化與部署驗證

已核准的模型與原始備份見 [模型整合](docs/ModelOptimization.md)，頁面拆分、意圖預載及回歸結果見 [載入優化](docs/LoadingOptimization.md)。`npm test`、`npm run build` 與 `npm run models:check -- --dist` 為發布前檢查；GitHub Pages 沿用 `.github/workflows/deploy.yml`。

儲存庫轉移與自訂域名根目錄設定見 [正式部署](docs/Deployment.md)。
