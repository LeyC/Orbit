<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <strong>Deutsch</strong> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>Tagesplan, laufende Timer und die Tage bis zum nächsten Ereignis auf einen Blick.</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>APK herunterladen</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>Interaktive Demo</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>Version und Prüfsummen</b></a></p>
</div>

## ✨ Funktionen

| Funktion | Verwendung |
| :--- | :--- |
| **Startseite** | Karten und Android-Widgets zeigen Aufgaben und verbleibende Tage an. |
| **Kalender** | Plane Zeitfenster für Termine und hake erledigte Aufgaben ab. |
| **Timer** | Starte mehrere Timer gleichzeitig oder wechsle zwischen Fokusphasen und Pausen. |

## 📸 Einblicke

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="Startseite"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="Kalender"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="Timer"></a>
</p>
<p align="center"><sub>Startseite · Kalender · Timer &nbsp; / &nbsp; Beispieldaten · v4.0.0</sub></p>

## 🚀 Erste Schritte

1. Trage einen Termin ein und starte einen kurzen Timer.
2. Sperre das Display und teste die Erinnerung. Prüfe die Berechtigungen für Benachrichtigungen, Alarme und Hintergrundaktivität.
3. Die Daten bleiben auf dem Gerät. Orbit fordert keinen Internetzugriff an. Exportiere vor einem Gerätewechsel ein Backup in den Einstellungen.

> Android System WebView ist erforderlich. Die Demo kann Hinweise auf dem Sperrbildschirm nicht testen.

## 🛠️ Aus dem Quellcode bauen

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

Beim ersten Build werden lokale Signaturschlüssel erzeugt. Veröffentliche weder Schlüssel noch Passwörter. Eine andere Signatur verhindert meist das Überschreiben der offiziellen Version.

**Interaktive Demo · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 Verlauf

[Verlauf](../HISTORY.md) · [Entwicklerhinweise](../DEVELOPMENT.md) · [Archivliste](../archives.json)

Frühere Tags stammen aus archivierten Quellständen. Die Commit-Daten zeigen den Importzeitpunkt.

---

Projektcode © LeyC · [MIT](../LICENSE)
