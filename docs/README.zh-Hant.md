<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <strong>繁體中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>星回 · Orbit</h1>
  <p><b>把今天的行程、正在計時的事和期待的日子放在一起。</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>下載 APK</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>互動預覽</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>版本與校驗碼</b></a></p>
</div>

## ✨ 功能一覽

| 功能 | 用法 |
| :--- | :--- |
| **首頁** | 透過卡片和桌面小工具查看待辦事項與紀念日倒數。 |
| **行事曆** | 將行程排入特定時段，完成後隨手勾選。 |
| **計時** | 同時執行多個倒數計時，也能按回合交替專注與休息。 |

## 📸 介面預覽

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="首頁"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="行事曆"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="計時"></a>
</p>
<p align="center"><sub>首頁 · 行事曆 · 計時 &nbsp; / &nbsp; 範例資料 · v4.0.0</sub></p>

## 🚀 快速上手

1. 在行事曆新增一筆行程，再啟動一個短倒數計時。
2. 鎖定螢幕測試提醒，確認通知、鬧鐘和背景執行權限。
3. 資料儲存在裝置上，應用程式不要求網路權限。換機前請在設定中匯出備份。

> 需要系統 WebView。電腦預覽無法驗證鎖定畫面的提醒。

## 🛠️ 從原始碼建置

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

首次建置會產生本機簽署資料。請勿提交金鑰或密碼，簽章不同的安裝檔通常無法覆蓋正式版。

**互動預覽 · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 版本記錄

[版本記錄](../HISTORY.md) · [開發文件](../DEVELOPMENT.md) · [封存清單](../archives.json)

歷史標籤依封存的原始碼快照補建，提交日期為整理日期。

---

自有程式碼 © LeyC · [MIT](../LICENSE)
