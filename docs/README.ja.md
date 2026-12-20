<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <a href="README.en.md">English</a> &ensp; <a href="README.fr.md">Français</a> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <a href="README.es.md">Español</a> &ensp; <strong>日本語</strong> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/ja/compact.webp">
    <img src="readme/ja/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>予定もタイマーも記念日も、Android 端末の中で管理できます。</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/ja/download.png" width="145" alt="APK をダウンロード · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/ja/demo.png" width="145" alt="操作デモ · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## 明日の予定をひと言で

「明日15時に会議、15分前に通知」と入力してみましょう。日時と通知を確認して保存します。準備には、25分の集中と5分の休憩を繰り返すタイマーが便利です。

<p align="center"><img width="100%" src="readme/ja/screens.webp" alt="カレンダー · タイマー · 記念日"></p>

## 今日のタスクの隣に、次の旅までの日数を

Android のホーム画面を長押しし、星巡りのウィジェットを探します。今日の予定と旅行までのカウントダウンを並べて表示できます。

<p align="center"><img width="100%" src="readme/ja/feature.webp" alt="今日のタスクの隣に、次の旅までの日数を"></p>

## 使い方

HTML ファイルをダウンロードし、パソコンのブラウザでサンプルをご覧ください。

<details>
<summary><b>アプリの言語</b></summary>

繁体字中国語が加わり、8 言語に対応しました。 設定の右上にある地球のアイコンで、システムに合わせるか言語を選べます。保存済みの名前やメモは変わりません。

</details>

<details>
<summary><b>ロック画面に通知が出ないときは？</b></summary>

画面をロックして通知をテストします。通知、アラーム、バックグラウンド動作の権限を確認してください。 Android System WebView が必要です。デモではロック画面の通知を確認できません。

</details>

<details>
<summary><b>機種変更の手順は？</b></summary>

インターネット権限は要求しません。設定からバックアップをエクスポートし、新しい端末にコピーしてインポートした後、予定や記念日を確認してください。

</details>

## ビルドとソース

<details>
<summary><b>ソースからビルド</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

初回ビルドで署名鍵が生成されます。鍵やパスワードはコミットしないでください。署名が異なる場合、通常は公式版を上書きできません。

**操作デモ · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

過去のタグは保存済みのソースから復元しています。コミット日は取り込み日です。

</details>

[リリースとチェックサム](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [変更履歴](../HISTORY.md) · [開発とテスト](../DEVELOPMENT.md) · [アーカイブ一覧](../archives.json)

---

独自コード © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
