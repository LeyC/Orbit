<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <a href="README.en.md">English</a> &ensp; <strong>Français</strong> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <a href="README.es.md">Español</a> &ensp; <a href="README.ja.md">日本語</a> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/fr/compact.webp">
    <img src="readme/fr/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>Agenda, minuteurs et comptes à rebours sur votre appareil Android. Vos données restent sur place.</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/fr/download.png" width="145" alt="Télécharger l’APK · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/fr/demo.png" width="145" alt="Démo interactive · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## Planifier demain en une phrase

Saisissez « Réunion demain à 15h, 15 min avant ». Vérifiez la date et le rappel avant d’enregistrer. Pour préparer la réunion, alternez 25 minutes de concentration et 5 minutes de pause.

<p align="center"><img width="100%" src="readme/fr/screens.webp" alt="Calendrier · Minuteurs · Décompte"></p>

## Le prochain voyage à côté des tâches du jour

Appuyez longuement sur l’écran d’accueil Android et cherchez les widgets Orbit. Placez la liste du jour à côté du décompte avant le départ.

<p align="center"><img width="100%" src="readme/fr/feature.webp" alt="Le prochain voyage à côté des tâches du jour"></p>

## Guide pratique

Téléchargez le fichier HTML et ouvrez-le sur un ordinateur pour explorer les données fictives.

<details>
<summary><b>Langue de l’application</b></summary>

Le chinois traditionnel porte à huit le nombre de langues disponibles. Touchez le globe dans les paramètres pour suivre la langue du système ou en choisir une autre. Les noms et notes restent intacts.

</details>

<details>
<summary><b>Pourquoi le rappel ne s’affiche-t-il pas sur l’écran verrouillé ?</b></summary>

Verrouillez l’écran pour tester les rappels. Vérifiez les autorisations de notification, d’alarme et d’exécution en arrière-plan. Android System WebView est requis. La démo ne permet pas de tester les alertes sur écran verrouillé.

</details>

<details>
<summary><b>Comment changer de téléphone ?</b></summary>

Orbit ne demande pas d’accès à Internet. Exportez une sauvegarde dans les paramètres, copiez-la sur le nouvel appareil, importez-la et vérifiez vos événements.

</details>

## Compilation et sources

<details>
<summary><b>Compiler les sources</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

La première compilation crée les clés de signature locales. Ne publiez ni clés ni mots de passe. Une signature différente empêche généralement de remplacer la version officielle.

**Démo interactive · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

Les anciens tags proviennent des sources archivées. Les dates des commits indiquent la date d’importation.

</details>

[Version et sommes de contrôle](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [Historique](../HISTORY.md) · [Développement et tests](../DEVELOPMENT.md) · [Archives](../archives.json)

---

Code du projet © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
