# 字型維護

原始 TTF 與完整 WOFF2 保留在 `Font/`、`generated/fonts/`，不覆蓋或刪除。正式網站的 Chiron Sung 改用 `generated/fonts/chiron-slices/fonts.css`，以 unicode-range 按實際文字載入；其他三個英文字型維持完整 WOFF2。

## 完整字庫分片

分片合計保留原字型全部 46,907 個 Unicode 對應、49,458 個字形，以及 cmap format 14 的異體字序列。未被 Unicode 直接編碼的字形保留在 base 中；韓文與 Jamo 放在同一片，組合記號及變體選擇符隨各片保留。開場與故事常用字另外集中，其餘漢字按碼位分片，不會刪除網站目前尚未使用的字元。

字型家族、CSS 字重範圍、font-display、可變字軸、字距及行高設定保留。驗證逐一比對輪廓、hinting、水平度量、可變輪廓資料、字型全域度量、基線與完整 Unicode／異體序列覆蓋。HarfBuzz 另比對多個字重、直排特性與不同語言的 shaping。原始完整 WOFF2 的逐表檢查仍然保留。

`OS/2` 的首末碼位索引與 `hhea.numberOfHMetrics` 會隨分片改變，它們描述碼位範圍或壓縮結構；字形的 advance、side bearing、升降部與行高度量另行嚴格比對。BASE 比對完整 XML 數值，允許封裝位移不同。

## 產生與檢查

```sh
python3 -m venv .cache/font-tools
.cache/font-tools/bin/pip install -r scripts/fonts-requirements.txt
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:prepare
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:slices
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:check
PATH="$PWD/.cache/font-tools/bin:$PATH" npm run fonts:slices:check
npm run build
```

完整字庫已涵蓋新增文章可能使用的文字，不需因新增文字而重建。更新原始字型後，先更新完整版，再以 `python3 scripts/prepare-font-slices.py --force` 重建所有分片。產生器會重用碼位相同的現有分片，但仍重新執行輪廓與排版驗證；來源改變時應使用 `--force`。

分片、CSS 與 manifest 一併保留在版本控制中。正式建置只需 Node，會驗證原字型、完整版、每片 WOFF2 與 CSS 雜湊，以及完整碼位數。Python／FontTools／HarfBuzz 只供離線產生及深度檢查。

實測結果見 [載入策略紀錄](validation/loading-strategy/README.md)。目前瀏覽器驗證使用 Chromium；實體 iOS Safari 與 Firefox 仍應於發布前抽查。

參考：[CSS Fonts 的複合字型規則](https://www.w3.org/TR/css-fonts-4/#composite-fonts)、[FontTools subset 選項](https://fonttools.readthedocs.io/en/latest/subset/index.html)。
