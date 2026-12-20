<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <strong>Français</strong> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>Retrouvez le programme du jour, les minuteurs en cours et les jours avant votre prochain événement.</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>Télécharger l’APK</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>Démo interactive</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>Version et sommes de contrôle</b></a></p>
</div>

## ✨ Fonctionnalités

| Fonction | Utilisation |
| :--- | :--- |
| **Accueil** | Affichez vos tâches et comptes à rebours sur des cartes ou des widgets Android. |
| **Calendrier** | Réservez un créneau pour chaque activité et cochez-la une fois terminée. |
| **Minuteurs** | Lancez plusieurs minuteurs ou alternez séances de concentration et pauses. |

## 📸 Aperçu

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="Accueil"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="Calendrier"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="Minuteurs"></a>
</p>
<p align="center"><sub>Accueil · Calendrier · Minuteurs &nbsp; / &nbsp; Données fictives · v4.0.0</sub></p>

## 🚀 Premiers pas

1. Ajoutez une activité au calendrier et lancez un minuteur de courte durée.
2. Verrouillez l’écran pour tester les rappels. Vérifiez les autorisations de notification, d’alarme et d’exécution en arrière-plan.
3. Les données restent sur l’appareil. Orbit ne demande aucun accès à Internet. Exportez une sauvegarde dans les paramètres avant de changer de téléphone.

> Android System WebView est requis. La démo ne permet pas de tester les alertes sur écran verrouillé.

## 🛠️ Compiler les sources

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

La première compilation crée les clés de signature locales. Ne publiez ni clés ni mots de passe. Une signature différente empêche généralement de remplacer la version officielle.

**Démo interactive · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 Historique

[Historique](../HISTORY.md) · [Notes de développement](../DEVELOPMENT.md) · [Archives](../archives.json)

Les anciens tags proviennent des sources archivées. Les dates des commits indiquent la date d’importation.

---

Code du projet © LeyC · [MIT](../LICENSE)
