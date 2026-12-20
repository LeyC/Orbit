<p align="center"><a href="../README.md">简体中文</a> &nbsp;·&nbsp; <a href="README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="README.en.md">English</a> &nbsp;·&nbsp; <a href="README.fr.md">Français</a> &nbsp;·&nbsp; <a href="README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="README.es.md">Español</a> &nbsp;·&nbsp; <a href="README.ja.md">日本語</a> &nbsp;·&nbsp; <strong>한국어</strong></p>

<div align="center">
  <img src="../docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>Orbit</h1>
  <p><b>오늘 일정과 실행 중인 타이머, 기념일까지 남은 날을 한눈에 확인하세요.</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="../LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>APK 다운로드</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>체험판</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>버전 및 체크섬</b></a></p>
</div>

## ✨ 주요 기능

| 기능 | 사용 방법 |
| :--- | :--- |
| **홈** | 카드와 Android 위젯에서 할 일과 기념일까지 남은 날짜를 확인하세요. |
| **캘린더** | 일정에 시간을 지정하고 완료한 항목을 체크하세요. |
| **타이머** | 여러 타이머를 동시에 실행하거나 집중과 휴식을 번갈아 반복하세요. |

## 📸 화면 미리 보기

<p align="center">
  <a href="../docs/images/overview.png"><img width="31%" src="../docs/images/overview.png" alt="홈"></a>
  <a href="../docs/images/detail.png"><img width="31%" src="../docs/images/detail.png" alt="캘린더"></a>
  <a href="../docs/images/tools.png"><img width="31%" src="../docs/images/tools.png" alt="타이머"></a>
</p>
<p align="center"><sub>홈 · 캘린더 · 타이머 &nbsp; / &nbsp; 예시 데이터 · v4.0.0</sub></p>

## 🚀 시작하기

1. 캘린더에 일정을 추가하고 짧은 타이머를 시작하세요.
2. 화면을 잠가 알림을 시험하세요. 알림, 알람 및 백그라운드 실행 권한을 확인하세요.
3. 데이터는 기기에 저장되며 인터넷 권한을 요청하지 않습니다. 기기를 바꾸기 전에 설정에서 백업을 내보내세요.

> Android System WebView가 필요합니다. 체험판에서는 잠금 화면 알림을 확인할 수 없습니다.

## 🛠️ 소스에서 빌드하기

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

처음 빌드할 때 로컬 서명 키가 생성됩니다. 키와 비밀번호를 커밋하지 마세요. 서명이 다르면 일반적으로 공식 버전을 덮어쓸 수 없습니다.

**체험판 · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 버전 기록

[버전 기록](../HISTORY.md) · [개발 문서](../DEVELOPMENT.md) · [보관 목록](../archives.json)

과거 태그는 보관된 소스에서 복원했습니다. 커밋 날짜는 가져온 날짜입니다.

---

자체 코드 © LeyC · [MIT](../LICENSE)
