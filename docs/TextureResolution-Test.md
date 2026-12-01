# 貼圖解析度獨立測試與 Blender 匯出指南

> 2026-12-01更新：本測試版已核准整合，5187測試入口已退役。現況與驗證見 [正式模型整合](ModelOptimization.md)。以下保留歷史測試紀錄。

2026-12-01。其他壓縮技術的排列組合測試已結束，不再繼續。正式模型、正式載入程式與畫質設定未替換。

## 獨立測試

啟動 `npm run perf:dev`，使用以下網址（貼圖解析度版本固定使用原始幾何，無 codec 組合）：

- 研究室：http://127.0.0.1:5187/Lar-s-website/?edition=lab&perfTexture=resolution
- 天體：http://127.0.0.1:5187/Lar-s-website/?edition=globe&perfTexture=resolution
- 原版比較：把 `perfTexture=resolution` 改為 `perfTexture=original`。

重新產生：`node scripts/performance/prepare-texture-resolution.mjs`。使用已安裝於 `.cache/phase3-tools` 的 Sharp，不新增正式依賴。
輸出在 `generated/performance/`（不進正式打包）。原始 `Mode/*.glb` 完整保留。

|調整|原始|測試版|估計 RGBA8 + mip 節省|
|---|---|---|---|
|兩模型的 texture-earth|8192×4096|4096×2048|每模型128 MiB|
|Big / InkwellPen 材質的 baseColor|4096×4096|2048×2048|64 MiB|
|Big / m_glass 的 normal|2048×2048|1×1，同 RGB(127,128,255)|約21.33 MiB|

地球及筆採用 gamma 校正 Lanczos3 縮圖、輸出 PNG，不再做有損編碼，保留 alpha。降解析度本身仍會損失極細節，不能稱為像素完全一致。Normal 全圖逐像素檢查為固定色才縮成1×1；保留原始127，不擅自改成128或刪除 normal map。

|GLB|原始 bytes|測試 bytes|節省|
|---|---:|---:|---:|
|Big|48,872,580|37,380,548|23.51%|
|globe|24,738,928|13,656,892|44.80%|

瀏覽器載入驗證：Apple M5 / ANGLE Metal，1440×900、DPR2。兩頁原版與測試版均無 pageerror；研究室136個 mesh、115材質，天體47個 mesh、39材質相同。實際載入貼圖的RGBA+mip估算研究室917.76→704.42 MiB，天體299.72→171.72 MiB。這是貼圖配置估算，不是量測系統 VRAM，不能直接推論 FPS。

單次 parse/decode 樣本：研究室307.5→126.1ms、天體234.4→66.6ms；未控制快取／多次採樣，不作冷載入或普遍效能承諾。本輪未增加長時間 FPS 實驗。

畫面比較均左原版、右測試版：

- [地球近看](../generated/performance/texture-comparison/globe-earth-focus-comparison.png)
- [筆與玻璃球近看](../generated/performance/texture-comparison/lab-pen-focus-comparison.png)

原尺寸單張截圖保存在同資料夾。近看比較使用一致鏡頭，隱藏2D UI並凍結渲染避免動畫／遮罩干擾；不是正式鏡頭設定。目視未見明顯整體色偏、透明異常或筆輪廓改變；地球降為4K後極細筆觸略柔，是否接受由美術確認。玻璃球效果亦未見明顯改變；normal值已另作精確檢查。截圖中的細微粒子不同不等於貼圖差異。研究室一般頁面截圖受進場動畫影響，不用於逐像素差異結論。

腳本斷言：除 buffers / bufferViews 的容器偏移與長度外，所有 JSON 資料完全一致；所有非替換圖片 bufferView 逐位元組完全一致，包括幾何、動畫、UV、法線。原始 SHA256 與修改項目見 `generated/performance/texture-resolution-report.json`。獨立測試相關5個 unit tests 通過。正式程式沒有修改，本輪未重跑完整正式建置。

## Blender 重新匯出的保留契約

最穩妥的方式是只精簡網格本身，保留物件／Empty、父子關係、原點、局部TRS、UV、材質名稱與指派。不要整個場景 Join、扁平化階層、重新置中、套用全場景 Transform，或自動重新命名。網站會使用父節點計算互動範圍、聚焦位置及點擊對應；材質覆寫同時依賴 mesh 名稱與 material 名稱。

杯子（Blender 原始 GLB 名稱，含句點，照原樣保留）：

```text
mug
  Root.001
    Circle
    Cylinder
      Cylinder_0 [材質.029]
```

沙漏：

```text
hourglass
  Hourglass.obj.cleaner.materialmerger.gles
    Object_2.002 [Material.001]
    Object_3 [sand]
    Object_4.001 [gold]
    Object_5 [gold]
```

注意 Three.js 載入時會清除部分名稱中的句點，例如 Object_4.001 → Object_4001。不要在 Blender 中手動套用這種名稱；保留作者原名即可。

研究室互動根節點必須保留：`ball`、`telescope`、`book-close1`、`book-open1`、`bookink`、`catcup`、`clock`、`hourglass`、`magglass`、`mug`；所有 `globe-`、`chair1-`、`chair2-`、`potion-` 開頭的節點及其原有後代歸屬。玻璃特效查找 `crystalball_ex_m_glass_0`，亦須保留。這不是完整材質名單；以下完整契約包含所有244個Big節點及114個材質，應以它為核對依據。

天體選取根節點：`sun`、`earth`、`moon`、`jupiter`、`mars`、`mercury`、`neptune`、`pluto`、`saturn`、`uranus`、`venus`；保留其原有網格子節點與位置／比例。Earth 網格作者名 `Sphere_Material.002_0`，材質 `Material.002`。

完整逐節點名稱、局部變換、children索引、mesh索引、mesh→材質、scene根與動畫契約：

- [Big 原始匯出契約](../generated/performance/Big-export-contract.json)
- [globe 原始匯出契約](../generated/performance/globe-export-contract.json)

材質覆寫來源：`src/components/modelMaterialPresets.js`。不要只保留本頁列出的材質；其餘材質與 mesh 名稱也要保留。優化杯子105,470 tris→約8–15k、沙漏27,456→約5–10k只是起點，以輪廓、平滑法線、UV及近看品質為準，不必硬達標。優先減少細分、圓柱過密環線、內部不可見幾何；勿刪除互動根節點。

## 建議匯出設定

- 另存新的 `.blend` 工作副本、另匯出 `Big-geometry-test.glb`，不要覆蓋原始GLB。
- 格式 glTF Binary (.glb)，+Y Up（Blender glTF預設），保持原有單位與匯出倍率。不要為了對齊畫面額外旋轉／縮放根節點。
- 匯出完整所需場景及父級 Empty；若用 Selected Objects，必須選齊所有原本場景節點，不能只匯出杯子／沙漏。
- 保留材質、UV、法線、原有頂點顏色與自訂屬性（若有）；原有透明模式、雙面、normal scale、材質節點連接保持一致。
- Apply Modifiers 只套用預期的幾何精簡；確認 Subdivision 不會以 Render Levels 重新增加大量面數。先檢查陰影、硬邊、負比例與非均勻縮放。
- 保留原始動畫／Actions／NLA 與名稱、時間範圍；Big原模型有1個動畫，globe無動畫。避免勾選只匯出可見物件而漏掉原有隱藏節點。
- 關閉 Draco／額外量化／自動材質合併／階層扁平化；這次先取得容易核對的原始幾何版。
- 貼圖先保留原尺寸、來源與色彩空間；你不必手動縮這三張圖。我們會在新GLB確認後，以相同腳本生成網頁版。新版需重新辨識貼圖用途並核對，不能盲用舊image索引。
- 記錄 Blender版本與匯出選項。不同版本選項標籤可能不同，以上是設定意圖，並非已實測某一Blender版本的操作截圖。

收到新GLB後，先比較階層／名稱／材質／變換／動畫，再整合貼圖流程，回歸旋轉、縮放、hover、點擊、聚焦、返回及頁面跳轉，最後再做畫質選項。精簡導致幾何及 accessor 索引變動屬正常，不要求這些索引與舊版完全相同。
