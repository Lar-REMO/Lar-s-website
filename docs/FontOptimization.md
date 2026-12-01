# 完整字型的 WOFF2 維護

網站使用完整 WOFF2；原始 TTF 留在 Font/，不覆蓋、不刪除。沒有 unicode-range 切片、字元子集或隨文案更新的字集流程。

```sh
python3 -m venv .cache/font-tools
.cache/font-tools/bin/pip install -r scripts/fonts-requirements.txt
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:prepare
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:check
npm test
npm run build
```

新增文章、語言、特殊符號不需要重新產生字型。只有原始字型檔更新／新增字型時，才需要更新 `scripts/prepare-fonts.py` 的來源清單並重新執行。

流程使用 FontTools 的完整 WOFF2 壓縮，不匯入 subset 模組。驗證 glyph order、完整 cmap 表、所有 SFNT 表、GSUB/GPOS、metrics、hinting 及可變字型表；除封裝需要變動的 head.checkSumAdjustment 與 WOFF2 lossless-transform flag（bit 11）外，各表資料必須一致。原字重軸與 CSS font-face 描述符保留，沒有更改字距、行高或字型合成設定。

`generated/fonts/manifest.json` 記錄檔案 SHA-256、字形數、Unicode 對應數、字軸與逐表檢查。建置會驗證來源與衍生檔雜湊，避免 TTF 更新後仍發布過期 WOFF2。CI 不必安裝 Python，已產生的 WOFF2 與 manifest 應一併提交。

目前 Chromium 已實測 176 組文字排版與四個字型的 raster 比較。Safari／Firefox 尚未在本環境測試。新字型或新字型版本仍應驗證目標瀏覽器的字型可用性、不同字重、多語言 shaping、行高及換行。
