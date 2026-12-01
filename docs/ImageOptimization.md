# 圖片衍生版本維護

原始 Art/、public/ 素材保留，禁止以衍生圖覆蓋。`generated/images/` 是可重新產生且應一併提交的網頁版本；部署不需要安裝 Python。

## 更新素材後

```sh
python3 -m venv .cache/image-tools
.cache/image-tools/bin/pip install -r scripts/images-requirements.txt
PATH="$PWD/.cache/image-tools/bin:$PATH" npm run images:optimize
PATH="$PWD/.cache/image-tools/bin:$PATH" npm run images:check
npm test
npm run build
```

流程掃描 Art/、public/images/ 與 src/ 的 PNG。拼圖主視覺、角色原圖、Live2D、GLB 不在靜態轉檔範圍。單張 PNG 僅採同解析度無損 WebP，逐張驗證 RGBA、ICC、透明通道且必須更小。其他動畫跳過，翻頁 APNG 僅產生候選檔，使用獨立的逐幀驗證（幀數、時長、循環、alpha、所有非透明 RGB）；完全透明像素的隱藏 RGB 可由動畫編碼器正規化。若新的 PNG 有 EXIF 旋轉，流程會跳過，需人工驗收。

角色頭像另產生長邊 256、768px、Lanczos、WebP Q95，不裁切、不改長寬比，保留 ICC 與縮圖的 alpha。小型對話／推薦頭像用 256，角色格子與首頁展示用 768；完整角色檔案及拼圖保留原圖。新增頭像後重新執行流程，不必手動改圖片清單。

`manifest.json` 記錄原圖及衍生圖 SHA-256、大小、尺寸、像素驗證結果；未變更素材可重用輸出。`images:check` 重新解碼驗證全部衍生圖。建置會檢查被採用素材的雜湊，來源改變卻沒有重新處理時會報錯。

Vite 的 `genesis-verified-images` 外掛按實際 import/new URL/glob 引用轉向衍生圖，因此不需要為了改副檔名調整圖層幾何或素材識別碼；未被引用的衍生圖不會整組打包。public 研究插圖經 `optimizedPhotoUrl` 對照，授權資料及原圖雜湊保持原樣。被此對照取代的 public 原檔只從 dist 排除，repo 原檔不刪除。其餘 JPEG、GIF、WebP 保持原樣。

新增插畫後請在正式建置檢查實際請求、DPR 1/2/3 與透明邊緣；動畫另測試播放、重播與轉場。檔案變小不等於解碼記憶體變小，同尺寸無損 WebP 仍有相同像素量。

## 翻頁動畫暫不替換

2026-11-30 Chromium 實測發現動畫 WebP 即使帶有與 APNG 相同的 Display P3 ICC，實際呈現仍有明顯色差。原始 RGBA、alpha、幀時間一致並不足以保證瀏覽器畫面一致。因此 manifest 的動畫候選檔設為 `adopt: false`，正式引用保留 APNG；候選圖不會打包。只有補做目標瀏覽器的色彩、播放及重播比較並解決此問題後才能開啟。
