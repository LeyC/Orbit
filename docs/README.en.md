<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <strong>English</strong> &ensp; <a href="README.fr.md">Français</a> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <a href="README.es.md">Español</a> &ensp; <a href="README.ja.md">日本語</a> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/en/compact.webp">
    <img src="readme/en/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>A calendar, timers and date counters that keep your plans on your Android device.</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/en/download.png" width="145" alt="Download APK · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/en/demo.png" width="145" alt="Interactive demo · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## Plan tomorrow in a sentence

Try “Meeting tomorrow at 3pm, 15 min before”. Check the suggested date and reminder before saving. To prepare, start a 25-minute focus session and follow it with a five-minute break.

<p align="center"><img width="100%" src="readme/en/screens.webp" alt="Calendar · Timers · Day counter"></p>

## Put the next trip beside today’s tasks

Long-press the Android home screen and find Orbit under Widgets. Pin today’s list beside a countdown to your trip, then adjust each widget separately.

<p align="center"><img width="100%" src="readme/en/feature.webp" alt="Put the next trip beside today’s tasks"></p>

## Using the app

Download the HTML file and open it in a desktop browser to explore sample data.

<details>
<summary><b>App language</b></summary>

Traditional Chinese brings the total to eight languages. Tap the globe in Settings to follow the system or choose a language. Saved names and notes stay as you wrote them.

</details>

<details>
<summary><b>Why didn’t the reminder appear on my lock screen?</b></summary>

Lock your phone to test reminders. Check notification, alarm and background permissions. Requires Android System WebView. The demo cannot test lock screen alerts.

</details>

<details>
<summary><b>How do I move to a new phone?</b></summary>

Orbit requests no internet permission. Export a backup in Settings, copy it to the new device, then import it and check your events and dates.

</details>

## Build and source

<details>
<summary><b>Build from source</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

The first build generates local signing credentials. Never commit keys or passwords. A build signed with a different key usually cannot replace the official app.

**Interactive demo · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

Historical tags were reconstructed from archived source snapshots. Commit dates reflect the import.

</details>

[Release & checksums](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [History](../HISTORY.md) · [Development and testing](../DEVELOPMENT.md) · [Archive manifest](../archives.json)

---

Project code © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
