# 杯子與沙漏：Blender CLI 幾何精簡測試

> 2026-12-01更新：本測試版已核准整合，5187測試入口已退役。現況與驗證見 [正式模型整合](ModelOptimization.md)。以下保留歷史測試紀錄。

日期：2026-12-01。獨立測試成果，未替換正式 `Mode/Big.glb` 或正式渲染設定。不需要提供原始 `.blend`。

## 做法與保留範圍

本機可呼叫 `/Applications/Blender.app/Contents/MacOS/Blender`，版本5.2.1 LTS。受限環境啟動崩潰，改用經授權的背景CLI成功執行。

為避免 glTF→Blender→glTF 整場景轉換意外改寫材質、名字、階層或細微TRS，本流程直接讀取GLB中指定五個mesh的POSITION、NORMAL、TEXCOORD_0與索引，以原本局部座標建立Blender Mesh。用 COLLAPSE Decimate（triangulate開啟）精簡後，僅將指定primitive的四種buffer資料寫回GLB。沒有套用整場景Transform，也沒有重新匯出其他物件。

原有UV圖層及自訂法線交由Blender修改器傳遞；精簡後UV在新頂點上插值，法線亦可能有局部差異，不宣稱目標網格的UV與法線逐位元組不變。沒有重新展UV、移動UV島或更換材質。

來源是先前三項貼圖優化的 `Big-resolution.glb`，已包含地球4K、筆2K、固定色normal1×1。其他貼圖未修改。原始GLB完整保留。

## 面數與容量

|指定網格|原始三角面|測試三角面|Decimate ratio|
|---|---:|---:|---:|
|Cylinder_0（杯子）|105,470|11,601|0.11|
|Object_2.002（沙漏）|2,176|761|0.35|
|Object_3（沙）|3,296|922|0.28|
|Object_4.001（金色構件）|9,696|2,520|0.26|
|Object_5（金色構件）|12,288|3,194|0.26|
|沙漏合計|27,456|7,397|—|
|研究室整體|208,905|94,977|—|

杯子減89.0%、沙漏減73.1%，全模型三角面減54.5%。Draw Calls、物件與材質數不會因本項精簡而減少，不能把面數降幅當成FPS提升幅度。本輪未新增長時間效能實驗。

|版本|bytes|十進位MB|
|---|---:|---:|
|原始Big.glb|48,872,580|48.87|
|僅三項貼圖優化|37,380,548|37.38|
|貼圖＋杯子／沙漏精簡|34,929,596|34.93|

幾何精簡額外節省2.45MB；相對最原版共節省13.94MB（28.53%）。

## 畫面比較

瀏覽器Chrome／ANGLE Metal Apple M5，1440×900、DPR2。沿用正式頁面的燈光與材質覆寫。相同原版bounds決定兩版鏡頭；停止後續重繪並隱藏UI與其他物件，避免進場動畫、hover、粒子與遮罩干擾。截圖用於近看幾何與貼圖，不是正式頁面排版的變更。左原版、右整合測試版。

- [杯子正面、杯口與把手](../generated/performance/geometry-comparison/mug-front-comparison.png)
- [杯口俯視](../generated/performance/geometry-comparison/mug-top-comparison.png)
- [杯子背面與把手](../generated/performance/geometry-comparison/mug-back-comparison.png)
- [沙漏正面](../generated/performance/geometry-comparison/hourglass-front-comparison.png)
- [沙漏另一側](../generated/performance/geometry-comparison/hourglass-side-comparison.png)

目視結果：杯口、把手輪廓與手繪貼圖沒有明顯破洞、斷裂或錯位。近看可見少量邊緣／平滑明暗變化。沙漏原有形狀保留，放大後玻璃／沙的輪廓和局部明暗有細微差異，可交由美術判斷。沙漏玻璃部分在現有正式材質覆寫後本來就是 `transparent=false, opacity=1`，測試版相同；本輪沒有擅自改成透明玻璃，也沒有降低原有透明設定。玻璃球normal的1×1優化沿用上一輪已檢查版本，其RGB與材質參數不變。

建議先以目前範圍審閱，不繼續為極限面數犧牲輪廓。如需要沙漏更圓滑，可只提高其玻璃件保留比例，杯子不必連帶重新調整。

## 驗證

`verify-target-decimation.mjs` 已通過：

- 所有nodes、meshes結構、材質、貼圖、動畫、scene與局部TRS完全一致。
- 465個非目標accessor JSON完全一致。
- 507個非目標bufferView的bytes完全一致（含全部貼圖、其他幾何與動畫）；僅重新排列容器偏移。
- 所有新索引均在頂點範圍內、全部輸出值有限。
- 範圍變化報告保存於 `generated/performance/geometry-verification.json`。目標幾何有微小邊界變化，原點及局部變換完全保留。

瀏覽器驗證：兩版均成功載入、各136個mesh及115個runtime材質，載入無pageerror。實際操作測試版的「桌邊小物」選單，杯子／沙漏說明與聚焦鏡頭正常，Escape可返回；也以頁面實際raycast找到兩者可見網格位置，滑入顯示pointer並實際點擊。拖曳旋轉與滾輪縮放後鏡頭位置均正常更新。命中網格分別為Cylinder_0與Object_2002，仍能解析回mug與hourglass互動根節點。

研究室與獨立測試相關17個unit tests通過。正式 `npm run build` 通過，保留既有大於500kB chunk警告；正式build不使用本測試GLB。完整 `npm test` 383／383通過（約56.5秒）。

本輪未宣稱完成所有門戶跳轉與每個裝置的全面測試；未改動門戶網格、互動階層與程式。測試工具曾因錯誤的dynamic import路徑產生一次404，修正測試路徑後操作成功，非網站模型載入錯誤。

## 重跑與審閱

```sh
node scripts/performance/prepare-texture-resolution.mjs
/Applications/Blender.app/Contents/MacOS/Blender --background --factory-startup --python scripts/performance/decimate-targets.py
node scripts/performance/verify-target-decimation.mjs
npm run perf:dev
```

測試網址：<http://127.0.0.1:5187/Lar-s-website/?edition=lab&perfTexture=resolution&perfGeometry=decimated>

模型：`generated/performance/models/Big-resolution-decimated.glb`。
幾何報告：`generated/performance/geometry-resolution-report.json`。
截圖重跑可透過Playwright工具執行 `scripts/performance/capture-geometry-comparison.js`，再執行 `node scripts/performance/compose-geometry-comparison.mjs` 產生並排圖。

待使用者確認美術品質後才考慮正式採用與畫質選項，不會自動替換正式模型。
