<p align="center"><a href="../README.md">简体中文</a> &ensp; <strong>繁體中文</strong> &ensp; <a href="README.en.md">English</a> &ensp; <a href="README.fr.md">Français</a> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <a href="README.es.md">Español</a> &ensp; <a href="README.ja.md">日本語</a> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/zh-Hant/compact.webp">
    <img src="readme/zh-Hant/cover.webp" width="100%" alt="星回 · Orbit · Android">
  </picture>
</p>

<p align="center"><strong>行程、計時和紀念日，離線就能用。</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/zh-Hant/download.png" width="145" alt="下載 APK · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/zh-Hant/demo.png" width="145" alt="互動預覽 · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## 用一句話安排明天

試著輸入「明天下午三點開會，提前十五分鐘提醒」。確認辨識出的日期與時間再儲存。準備會議時，開啟 25 分鐘的專注計時，休息 5 分鐘後繼續。

<p align="center"><img width="100%" src="readme/zh-Hant/screens.webp" alt="行事曆 · 計時 · 計日"></p>

## 把想看的事放到桌面

長按 Android 桌面，加入星回的「今日待辦」和「我的計日」。解鎖手機就能看到今天要做什麼、離下次旅行還有幾天。

<p align="center"><img width="100%" src="readme/zh-Hant/feature.webp" alt="把想看的事放到桌面"></p>

## 使用說明

下載 HTML 後在電腦瀏覽器開啟，頁面使用範例資料。

<details>
<summary><b>應用程式語言</b></summary>

新增繁體中文，支援八種語言。前往「設定」，點選右上角的地球圖示。可跟隨系統或自行選擇語言，原有名稱與備註不變。

</details>

<details>
<summary><b>為什麼鎖定螢幕後沒收到提醒？</b></summary>

鎖定螢幕測試提醒，確認通知、鬧鐘和背景執行權限。需要系統 WebView。電腦預覽無法驗證鎖定畫面的提醒。

</details>

<details>
<summary><b>換手機時怎麼移轉資料？</b></summary>

星回不要求網路權限。換機前在設定中匯出備份，將檔案複製到新裝置，匯入後再確認行程和計日。

</details>

## 建置與原始碼

<details>
<summary><b>從原始碼建置</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

首次建置會產生本機簽署資料。請勿提交金鑰或密碼，簽章不同的安裝檔通常無法覆蓋正式版。

**互動預覽 · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

歷史標籤依封存的原始碼快照補建，提交日期為整理日期。

</details>

[版本與校驗碼](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [版本記錄](../HISTORY.md) · [開發與測試](../DEVELOPMENT.md) · [封存清單](../archives.json)

---

自有程式碼 © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
