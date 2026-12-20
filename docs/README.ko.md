<p align="center"><a href="../README.md">简体中文</a> &ensp; <a href="README.zh-Hant.md">繁體中文</a> &ensp; <a href="README.en.md">English</a> &ensp; <a href="README.fr.md">Français</a> &ensp; <a href="README.de.md">Deutsch</a> &ensp; <a href="README.es.md">Español</a> &ensp; <a href="README.ja.md">日本語</a> &ensp; <strong>한국어</strong></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="readme/ko/compact.webp">
    <img src="readme/ko/cover.webp" width="100%" alt="Orbit · Android">
  </picture>
</p>

<p align="center"><strong>일정, 타이머, 기념일을 Android 기기 안에서 관리하세요.</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="readme/ko/download.png" width="145" alt="APK 다운로드 · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="readme/ko/demo.png" width="145" alt="체험판 · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## 한 문장으로 내일 일정 잡기

“내일 오후 3시 회의, 15분 전 알림”을 입력해 보세요. 날짜와 알림을 확인하고 저장하세요. 회의를 준비할 때는 25분 집중과 5분 휴식을 반복해 보세요.

<p align="center"><img width="100%" src="readme/ko/screens.webp" alt="캘린더 · 타이머 · 기념일"></p>

## 오늘 할 일 옆에 다음 여행까지 남은 날을

Android 홈 화면을 길게 눌러 별의 순환 위젯을 찾아보세요. 오늘의 할 일 목록과 여행까지 남은 일수를 나란히 볼 수 있어요.

<p align="center"><img width="100%" src="readme/ko/feature.webp" alt="오늘 할 일 옆에 다음 여행까지 남은 날을"></p>

## 사용 안내

HTML 파일을 내려받아 PC 브라우저에서 예시 데이터를 살펴보세요.

<details>
<summary><b>앱 언어</b></summary>

중국어 번체가 추가되어 8개 언어를 지원합니다. 설정 오른쪽 위의 지구본을 눌러 시스템 언어나 원하는 언어를 선택하세요. 기존 이름과 메모는 유지됩니다.

</details>

<details>
<summary><b>잠금 화면에 알림이 뜨지 않나요?</b></summary>

화면을 잠가 알림을 시험하세요. 알림, 알람 및 백그라운드 실행 권한을 확인하세요. Android System WebView가 필요합니다. 체험판에서는 잠금 화면 알림을 확인할 수 없습니다.

</details>

<details>
<summary><b>휴대폰을 바꾸려면 어떻게 하나요?</b></summary>

인터넷 권한을 요청하지 않습니다. 설정에서 백업을 내보내 새 기기로 복사한 후 가져오세요. 일정과 기념일이 잘 옮겨졌는지 확인하세요.

</details>

## 빌드와 소스

<details>
<summary><b>소스에서 빌드하기</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

처음 빌드할 때 로컬 서명 키가 생성됩니다. 키와 비밀번호를 커밋하지 마세요. 서명이 다르면 일반적으로 공식 버전을 덮어쓸 수 없습니다.

**체험판 · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

과거 태그는 보관된 소스에서 복원했습니다. 커밋 날짜는 가져온 날짜입니다.

</details>

[버전 및 체크섬](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [버전 기록](../HISTORY.md) · [개발 및 테스트](../DEVELOPMENT.md) · [보관 목록](../archives.json)

---

자체 코드 © [LeyC](https://github.com/LeyC) · [MIT](../LICENSE)
