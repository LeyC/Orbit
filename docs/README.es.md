<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <a href="README.en.md">English</a> &ensp; <a href="README.fr.md">Français</a> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <strong>Español</strong> &ensp; <a href="README.ja.md">日本語</a> &ensp; <a href="README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/es/compact.webp">
    <img src="readme/es/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>Calendario, temporizadores y cuentas atrás para Android. Los datos se quedan en tu dispositivo.</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/es/download.png" width="145" alt="Descargar APK · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/es/demo.png" width="145" alt="Demo interactiva · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## Organiza mañana en una frase

Prueba «Reunión mañana a las 15:00, 15 min antes». Revisa la fecha y el aviso antes de guardar. Para prepararte, alterna 25 minutos de concentración con 5 de descanso.

<p align="center"><img width="100%" src="readme/es/screens.webp" alt="Calendario · Temporizadores · Días"></p>

## Tu próximo viaje junto a las tareas de hoy

Mantén pulsada la pantalla de inicio de Android y busca los widgets de Orbit. Coloca la lista de hoy junto a la cuenta atrás para el viaje.

<p align="center"><img width="100%" src="readme/es/feature.webp" alt="Tu próximo viaje junto a las tareas de hoy"></p>

## Guía práctica

Descarga el HTML y ábrelo en el navegador del ordenador para explorar los datos de ejemplo.

<details>
<summary><b>Idioma de la aplicación</b></summary>

Con el chino tradicional ya hay ocho idiomas disponibles. Pulsa el globo en Ajustes para usar el idioma del sistema o elegir otro. Se conservan los nombres y las notas originales.

</details>

<details>
<summary><b>¿Por qué no aparece el aviso en la pantalla bloqueada?</b></summary>

Bloquea la pantalla para probar los avisos. Revisa los permisos de notificaciones, alarmas y actividad en segundo plano. Requiere Android System WebView. La demo no permite probar los avisos en la pantalla de bloqueo.

</details>

<details>
<summary><b>¿Cómo cambio de móvil?</b></summary>

Orbit no solicita acceso a Internet. Exporta una copia desde Ajustes, pásala al nuevo móvil e impórtala. Comprueba los eventos y las fechas.

</details>

## Compilación y código

<details>
<summary><b>Compilar desde el código fuente</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

La primera compilación genera claves de firma locales. No publiques claves ni contraseñas. Una firma distinta suele impedir que se reemplace la versión oficial.

**Demo interactiva · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

Las etiquetas históricas se reconstruyeron a partir del código archivado. Las fechas de los commits reflejan la importación.

</details>

[Versión y sumas de verificación](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [Historial](../HISTORY.md) · [Desarrollo y pruebas](../DEVELOPMENT.md) · [Archivos](../archives.json)

---

Código propio © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
