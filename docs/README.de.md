<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <a href="README.en.md">English</a> &ensp; <a href="README.fr.md">Français</a> &ensp; <strong>Deutsch</strong> &ensp; <a href="README.es.md">Español</a> &ensp; <a href="README.ja.md">日本語</a> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/de/compact.webp">
    <img src="readme/de/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>Kalender, Timer und Tageszähler für Android. Deine Daten bleiben auf dem Gerät.</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/de/download.png" width="145" alt="APK herunterladen · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/de/demo.png" width="145" alt="Interaktive Demo · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## Plane morgen mit einem Satz

Probiere „Besprechung morgen um 15 Uhr, 15 Min. vorher“. Prüfe Datum und Erinnerung vor dem Speichern. Wechsle für die Vorbereitung zwischen 25 Minuten Fokus und 5 Minuten Pause.

<p align="center"><img width="100%" src="readme/de/screens.webp" alt="Kalender · Timer · Tageszähler"></p>

## Die nächste Reise neben den heutigen Aufgaben

Drücke lange auf den Android-Startbildschirm und suche die Orbit-Widgets. Lege die Aufgabenliste neben den Countdown bis zur Reise.

<p align="center"><img width="100%" src="readme/de/feature.webp" alt="Die nächste Reise neben den heutigen Aufgaben"></p>

## Anleitung

Lade die HTML-Datei herunter und öffne die Beispieldaten im PC-Browser.

<details>
<summary><b>Sprache der App</b></summary>

Mit traditionellem Chinesisch stehen acht Sprachen zur Verfügung. Tippe in den Einstellungen auf die Weltkugel. Wähle die Systemsprache oder eine andere Sprache. Namen und Notizen bleiben unverändert.

</details>

<details>
<summary><b>Warum fehlt die Erinnerung auf dem Sperrbildschirm?</b></summary>

Sperre das Display und teste die Erinnerung. Prüfe die Berechtigungen für Benachrichtigungen, Alarme und Hintergrundaktivität. Android System WebView ist erforderlich. Die Demo kann Hinweise auf dem Sperrbildschirm nicht testen.

</details>

<details>
<summary><b>Wie wechsle ich das Smartphone?</b></summary>

Orbit fordert keinen Internetzugriff an. Exportiere in den Einstellungen eine Sicherung, kopiere sie auf das neue Gerät, importiere sie und prüfe deine Termine.

</details>

## Build und Quellcode

<details>
<summary><b>Aus dem Quellcode bauen</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

Beim ersten Build werden lokale Signaturschlüssel erzeugt. Veröffentliche weder Schlüssel noch Passwörter. Eine andere Signatur verhindert meist das Überschreiben der offiziellen Version.

**Interaktive Demo · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

Frühere Tags stammen aus archivierten Quellständen. Die Commit-Daten zeigen den Importzeitpunkt.

</details>

[Version und Prüfsummen](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [Verlauf](../HISTORY.md) · [Entwicklung und Tests](../DEVELOPMENT.md) · [Archivliste](../archives.json)

---

Projektcode © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
