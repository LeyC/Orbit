<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <strong>日本語</strong> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>今日の予定、動作中のタイマー、大切な日までの残り日数をひと目で確認。</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>APK をダウンロード</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>操作デモ</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>リリースとチェックサム</b></a></p>
</div>

## ✨ 主な機能

| 機能 | 使い方 |
| :--- | :--- |
| **ホーム** | カードや Android ウィジェットにタスクや記念日までの日数を表示できます。 |
| **カレンダー** | 予定の時間帯を決め、終わったらチェックを入れます。 |
| **タイマー** | 複数のタイマーを同時に使ったり、集中と休憩を繰り返したりできます。 |

## 📸 画面イメージ

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="ホーム"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="カレンダー"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="タイマー"></a>
</p>
<p align="center"><sub>ホーム · カレンダー · タイマー &nbsp; / &nbsp; サンプルデータ · v4.0.0</sub></p>

## 🚀 使い始めるには

1. カレンダーに予定を追加し、短いタイマーを開始します。
2. 画面をロックして通知をテストします。通知、アラーム、バックグラウンド動作の権限を確認してください。
3. データは端末に保存され、インターネット権限は要求しません。機種変更前に設定からバックアップをエクスポートしてください。

> Android System WebView が必要です。デモではロック画面の通知を確認できません。

## 🛠️ ソースからビルド

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

初回ビルドで署名鍵が生成されます。鍵やパスワードはコミットしないでください。署名が異なる場合、通常は公式版を上書きできません。

**操作デモ · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 変更履歴

[変更履歴](../HISTORY.md) · [開発資料](../DEVELOPMENT.md) · [アーカイブ一覧](../archives.json)

過去のタグは保存済みのソースから復元しています。コミット日は取り込み日です。

---

独自コード © LeyC · [MIT](../LICENSE)
