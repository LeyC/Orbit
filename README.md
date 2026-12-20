<p align="center"><strong>简体中文</strong> &nbsp;·&nbsp; <a href="docs/README.zh-Hant.md">繁體中文</a> &nbsp;·&nbsp; <a href="docs/README.en.md">English</a> &nbsp;·&nbsp; <a href="docs/README.fr.md">Français</a> &nbsp;·&nbsp; <a href="docs/README.de.md">Deutsch</a> &nbsp;·&nbsp; <a href="docs/README.es.md">Español</a> &nbsp;·&nbsp; <a href="docs/README.ja.md">日本語</a> &nbsp;·&nbsp; <a href="docs/README.ko.md">한국어</a></p>

<div align="center">
  <img src="docs/images/orbit.svg" width="88" alt="Orbit">
  <h1>星回 · Orbit</h1>
  <p><b>把今天的安排、正在计时的事和期待的日子放在一起。</b></p>
  <p>
    <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><img alt="v4.0.0" src="https://img.shields.io/badge/Release-v4.0.0-215e52?style=flat-square"></a>
    <img alt="Android 8.0+" src="https://img.shields.io/badge/Android-8.0%2B-32805b?style=flat-square&amp;logo=android&amp;logoColor=white">
    <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/License-MIT-56647a?style=flat-square"></a>
  </p>
  <p><a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk"><b>下载 APK</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html"><b>交互预览</b></a> &nbsp; · &nbsp; <a href="https://github.com/LeyC/Orbit/releases/tag/v4.0.0"><b>版本与校验值</b></a></p>
</div>

## ✨ 功能一览

| 功能 | 用法 |
| :--- | :--- |
| **首页** | 用卡片和桌面小组件查看待办与纪念日倒数。 |
| **日历** | 把日程排到具体时段，完成后随手勾选。 |
| **计时** | 同时运行多个倒计时，也能按轮次交替专注与休息。 |

## 📸 界面预览

<p align="center">
  <a href="docs/images/overview.png"><img width="31%" src="docs/images/overview.png" alt="首页"></a>
  <a href="docs/images/detail.png"><img width="31%" src="docs/images/detail.png" alt="日历"></a>
  <a href="docs/images/tools.png"><img width="31%" src="docs/images/tools.png" alt="计时"></a>
</p>
<p align="center"><sub>首页 · 日历 · 计时 &nbsp; / &nbsp; 示例数据 · v4.0.0</sub></p>

## 🚀 快速上手

1. 在日历中添加一项日程，再启动一个短倒计时。
2. 锁屏测试提醒，检查通知、闹钟和后台运行权限。
3. 数据保存在本机，应用不申请联网权限。换机前请在设置中导出备份。

> 需要系统 WebView。电脑预览无法验证锁屏提醒。

## 🛠️ 从源码构建

<details>
<summary>Windows · PowerShell 7 · JDK 17 · Android SDK 36</summary>

- Android SDK Platform 36 · Build Tools 36.0.0
- <code>JAVA_HOME</code> → JDK 17 · <code>ANDROID_HOME</code> → Android SDK
- <code>cn.rixu.local</code> · Android 8.0+

```powershell
./build.ps1
```

APK → `build/Xinghui.apk`

首次构建会生成本地签名材料。请勿提交密钥或密码，签名不同的安装包通常无法覆盖正式版。

**交互预览 · Node.js**

```sh
node preview.cjs
```

</details>

## 📚 版本记录

[版本记录](HISTORY.md) · [开发文档](DEVELOPMENT.md) · [归档清单](archives.json)

历史标签由保存的源码快照补录，提交日期为整理日期。

---

自有代码 © LeyC · [MIT](LICENSE)
