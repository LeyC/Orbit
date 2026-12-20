<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <strong>English</strong> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>See today’s plans, running timers and the days until your next big event at a glance.</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>Download APK</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>Interactive demo</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>Release & checksums</b></a></p>
</div>

## ✨ Features

| Feature | How it works |
| :--- | :--- |
| **Home** | Keep tasks and countdowns on home cards or Android widgets. |
| **Calendar** | Give events a time slot and check them off as you go. |
| **Timers** | Run several countdowns at once or alternate focus and break sessions. |

## 📸 Screenshots

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="Home"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="Calendar"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="Timers"></a>
</p>
<p align="center"><sub>Home · Calendar · Timers &nbsp; / &nbsp; Sample data · v4.0.0</sub></p>

## 🚀 Get started

1. Add an event to the calendar and start a short timer.
2. Lock your phone to test reminders. Check notification, alarm and background permissions.
3. Data stays on your device. Orbit requests no internet permission. Export a backup in Settings before switching phones.

> Requires Android System WebView. The demo cannot test lock screen alerts.

## 🛠️ Build from source

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

The first build generates local signing credentials. Never commit keys or passwords. A build signed with a different key usually cannot replace the official app.

**Interactive demo · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 History

[History](../HISTORY.md) · [Developer notes](../DEVELOPMENT.md) · [Archive manifest](../archives.json)

Historical tags were reconstructed from archived source snapshots. Commit dates reflect the import.

---

Project code © LeyC · [MIT](../LICENSE)
