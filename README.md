<p align="center"><strong>简体中文</strong> &ensp; <a href="docs/README.zh-Hant.md">繁體中文</a> &ensp; <a href="docs/README.en.md">English</a> &ensp; <a href="docs/README.fr.md">Français</a> &ensp; <a href="docs/README.de.md">Deutsch</a> &ensp; <a href="docs/README.es.md">Español</a> &ensp; <a href="docs/README.ja.md">日本語</a> &ensp; <a href="docs/README.ko.md">한국어</a></p>

<p align="center">
  <picture>
    <source media="(max-width: 620px)" srcset="docs/readme/zh/compact.webp">
    <img src="docs/readme/zh/cover.webp" width="100%" alt="星回 · Orbit · Android">
  </picture>
</p>

<p align="center"><strong>日程、计时和纪念日，离线就能用。</strong></p>

<p align="center">
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1.apk"><img src="docs/readme/zh/download.png" width="145" alt="下载 APK · Orbit 4.0.1"></a>
  <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-preview.html"><img src="docs/readme/zh/demo.png" width="145" alt="交互预览 · HTML"></a>
</p>

<p align="center"><a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.1">v4.0.1</a> &ensp;·&ensp; Android 8.0+ &ensp;·&ensp; 1.95 MB &ensp;·&ensp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.1/SHA256SUMS.txt">SHA-256</a></p>

## 用一句话安排明天

试着输入「明天下午三点开会，提前十五分钟提醒」。确认识别出的日期和时间再保存。准备会议时，开一个 25 分钟的专注计时，休息 5 分钟后继续。

<p align="center"><img width="100%" src="docs/readme/zh/screens.webp" alt="日历 · 计时 · 计日"></p>

## 把想看的事放到桌面

长按安卓桌面，添加星回的「今日待办」和「我的计日」。解锁手机就能看到今天要做什么、离下次旅行还有几天。

<p align="center"><img width="100%" src="docs/readme/zh/feature.webp" alt="把想看的事放到桌面"></p>

## 使用说明

下载 HTML 后在电脑浏览器打开，页面使用示例数据。

<details>
<summary><b>应用语言</b></summary>

新增繁体中文，支持八种语言。进入「设置」，点右上角的地球图标。可以跟随系统，也可以单独选择语言。已有的名称和备注保留原文。

</details>

<details>
<summary><b>为什么锁屏后没收到提醒？</b></summary>

锁屏测试提醒，检查通知、闹钟和后台运行权限。需要系统 WebView。电脑预览无法验证锁屏提醒。

</details>

<details>
<summary><b>换手机时怎样带走数据？</b></summary>

星回不申请联网权限。换机前在设置中导出备份，把备份文件复制到新设备，导入后再核对日程和计日。

</details>

## 构建与源码

<details>
<summary><b>从源码构建</b></summary>

Windows · PowerShell 7 · JDK 17 · Android SDK Platform 36 · Build Tools 36.0.0

- `JAVA_HOME` → JDK 17
- `ANDROID_HOME` → Android SDK
- `cn.rixu.local` · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

首次构建会生成本地签名材料。请勿提交密钥或密码，签名不同的安装包通常无法覆盖正式版。

**交互预览 · Node.js**

```sh
node preview.cjs Orbit-4.0.1-preview.html
```

历史标签由保存的源码快照补录，提交日期为整理日期。

</details>

[版本与校验值](https://github.com/LeyC/Orbit/releases/tag/v4.0.1) · [版本记录](HISTORY.md) · [开发与测试](DEVELOPMENT.md) · [归档清单](archives.json)

---

自有代码 © [LeyC](https://github.com/LeyC) · [MIT](LICENSE)
