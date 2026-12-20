<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <strong>Español</strong> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="README.ko.md">한국어</a></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>Consulta tu agenda de hoy, los temporizadores activos y los días que faltan para tu próximo evento.</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>Descargar APK</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>Demo interactiva</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>Versión y sumas de verificación</b></a></p>
</div>

## ✨ Funciones

| Función | Uso |
| :--- | :--- |
| **Inicio** | Consulta tareas y cuentas atrás en tarjetas o widgets de Android. |
| **Calendario** | Asigna una franja horaria a cada actividad y márcala al terminar. |
| **Temporizadores** | Usa varios temporizadores a la vez o alterna sesiones de concentración y descansos. |

## 📸 Capturas

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="Inicio"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="Calendario"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="Temporizadores"></a>
</p>
<p align="center"><sub>Inicio · Calendario · Temporizadores &nbsp; / &nbsp; Datos de ejemplo · v4.0.0</sub></p>

## 🚀 Primeros pasos

1. Añade un evento al calendario e inicia una cuenta atrás breve.
2. Bloquea la pantalla para probar los avisos. Revisa los permisos de notificaciones, alarmas y actividad en segundo plano.
3. Los datos se guardan en el dispositivo. Orbit no solicita acceso a Internet. Exporta una copia desde Ajustes antes de cambiar de teléfono.

> Requiere Android System WebView. La demo no permite probar los avisos en la pantalla de bloqueo.

## 🛠️ Compilar desde el código fuente

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

La primera compilación genera claves de firma locales. No publiques claves ni contraseñas. Una firma distinta suele impedir que se reemplace la versión oficial.

**Demo interactiva · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 Historial

[Historial](../HISTORY.md) · [Notas de desarrollo](../DEVELOPMENT.md) · [Archivos](../archives.json)

Las etiquetas históricas se reconstruyeron a partir del código archivado. Las fechas de los commits reflejan la importación.

---

Código propio © LeyC · [MIT](../LICENSE)
