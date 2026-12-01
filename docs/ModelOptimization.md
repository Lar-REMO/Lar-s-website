# 正式模型優化整合

2026-12-01，使用者確認測試版美術品質後正式整合；此處「正式」指本地程式與建置引用，未執行 GitHub push 或遠端部署。

## 正式資產與原始備份

|頁面|正式引用|保留原始模型|原始→正式 bytes|
|---|---|---|---:|
|研究室|Mode/optimized/Big.glb|Mode/Big.glb|48,872,580→34,929,596|
|天體觀測|Mode/optimized/globe.glb|Mode/globe.glb|24,738,928→13,656,892|

合計73,611,508→48,586,488 bytes，減少25,025,020 bytes（約34.0%）。研究室採用杯子11,601 tris、沙漏7,397 tris與三項貼圖優化；全研究室94,977 tris。天體僅採用地球4K貼圖，幾何完全保留。

MainScene及GlobeViewer以靜態 `new URL(..., import.meta.url)` 直接引用正式資產，無額外測試參數。原始模型留在原路徑作備份；Vite不會因它們存在而自動打包。

## 清理與資產保護

- 移除 package.json 的perf:prepare/dev/build/preview指令，以及 vite.performance.config.js、src/performance與codec排列組合入口；本機實驗程式歸檔在被忽略的 `.cache/retired-performance-experiments/`。5187測試伺服器已關閉。
- 保留三個資產維護腳本：prepare-texture-resolution.mjs、decimate-targets.py、verify-target-decimation.mjs。它們不參與正式網頁或CI建置，也不自動覆寫已核准的正式模型。
- 中間模型及歷史比較位於被忽略的 generated/performance；正式網站沒有測試面板、測試模型引用或測試參數分支。
- Mode/optimized/manifest.json記錄已核准輸出與原始備份的SHA256。verifiedModels Vite plugin在建置時核對，防止不知情地換入未核准版本。
- `npm run models:check`驗證備份及正式檔；`npm run models:check -- --dist`另驗證建置內每個核准模型僅有一份，且不包含原始備份。
- 原有 modelFraming 測試改讀正式優化GLB，沿用原斷言；退役的五項實驗入口／DPR測試歸檔，新增四項正式資產驗證，完整測試總數382。

未實作畫質選單、自適應DPR或其他頁面的設計調整。

## 驗證結果

- 完整 `npm test`：382／382通過，約67.6秒。
- 正式 `npm run build`：通過，保留既有大於500kB JS chunk警告。
- `npm run models:check -- --dist`：通過。兩個正式GLB各輸出一份，無原始備份，JS中沒有performance-assets、genesis-perf-panel、perfTexture、perfGeometry。
- 新增資產測試逐一核對原始與正式模型：所有節點、階層、材質、scene、動畫JSON一致；除了指定五個mesh的幾何及指定三張／一張貼圖，其他buffer資料完全一致；UV維度、新索引範圍與數值有效性通過。

正式preview（4186）以1440×900的新瀏覽器context測試：

- 載入研究室只請求34,929,596 bytes的Big正式資產，天體請求13,656,892 bytes的globe正式資產，均HTTP200；無pageerror或失敗的HTTP資源。
- 7件桌邊物件（貓咪杯、杯子、時鐘、沙漏、放大鏡、兩張研究椅）逐一從正常選單開啟說明與聚焦、Escape返回。
- 11天體逐一選取與Reset view，重新整理後正常載入。
- 故意中斷GLB請求，兩頁均顯示可重試狀態；恢復網路後點擊「重新準備」，兩頁均回到ready。初次進入的比例說明對話框依正常流程先關閉，沒有繞過它修改正式邏輯。

另在正式dev（5186）透過Playwright僅於瀏覽器攔截模組，暴露scene/camera/renderer參照作診斷，沒有修改原始碼或建置：

- 14組研究室互動根節點全部有實際raycast命中、pointer hover與滑鼠點擊；門戶對應globe、t-comic、human-comic、natural-comic、ball-comic、bottled-weather、bookink路由，桌邊物件正常開啟說明。
- 為逐一取得可見點，診斷工具調整測試鏡頭；這不等於在預設鏡頭下每個點都可見。對ball/bookink關閉初次歡迎紙條後完成，最終測試沒有修改UI的pointer-events。
- 11天體逐一從正式聚焦鏡頭以滑鼠hover與點擊，游標為pointer、選取值對應正確。
- 兩頁用真實滑鼠拖曳及滾輪，確認旋轉後鏡頭位置改變，縮放後距離改變。

硬體為Apple M5／ANGLE Metal。這是功能回歸，沒有新增低階設備FPS或長時間效能測試，不將容量或面數降幅換算為FPS收益。

詳細資料：[正式預覽結果](validation/model-integration/production-browser.json)、[網格、鏡頭與重試結果](validation/model-integration/pointer-motion-retry.json)、[幾何報告](validation/model-integration/geometry-report.json)、[貼圖報告](validation/model-integration/texture-report.json)。

## 後續重建

原始素材不覆蓋。若需調整模型，先以保留的貼圖及Blender腳本產生generated/performance測試版，再做視覺與功能回歸，核准後更新Mode/optimized與manifest。建置不需安裝Blender或Sharp，只使用已核准的GLB。

資產產生腳本目前使用本機Blender CLI及 `.cache/phase3-tools` 的Sharp（0.35.6），這些是離線維護工具，不是網站依賴。重建環境時可另在該隔離目錄安裝同版本Sharp；幾何需相容Blender版本並重新檢查畫面，不能僅重算hash就視為核准。

歷史貼圖／幾何測試文件中的5187網址已退役，請改用正常網站導覽或本地正式頁面：

- http://127.0.0.1:5186/Lar-s-website/?edition=lab
- http://127.0.0.1:5186/Lar-s-website/?edition=globe
