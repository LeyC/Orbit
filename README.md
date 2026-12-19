# 星回 · Orbit

[下载 Android 安装包](https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0.apk) · [下载电脑预览](https://github.com/LeyC/Orbit/releases/download/v4.0.0/Orbit-4.0.0-preview.html) · [版本说明与校验值](https://github.com/LeyC/Orbit/releases/tag/v4.0.0)

在一台安卓手机上安排日程、同时运行多个倒计时，或记录距离某个纪念日还有多久。首页卡片和桌面小组件可以按自己的习惯组合。数据保存在本机，应用不申请联网权限。

## 第一次使用

在日历里添加一项日程，再到「计时」启动一个短倒计时。要接收锁屏提醒，请在手机上检查通知和闹钟权限。不同厂商的后台策略可能影响提醒，请先实测。升级或换机前，可在设置中导出备份。

原名日序。旧版文件名中的 Rixu 和 Xinghui 为原始归档名称，沿用原包名以兼容旧数据。界面使用本地 HTML、CSS 和 JavaScript，需有可用的系统 WebView。

## 从源码构建

当前源码 **v4.0.0** · Android 8.0 起 · 包名 `cn.rixu.local`

在 Windows 上安装 PowerShell 7、JDK 17、Android SDK Platform 36 和 Build Tools 36.0.0。设置 `JAVA_HOME` 与 `ANDROID_HOME` 后，在仓库根目录运行下列命令。

```powershell
./build.ps1
```

生成的安装包位于 `build/Xinghui.apk`。首次构建会在本机生成签名材料。自行构建的安装包通常不能直接覆盖另一签名的正式版，建议在独立测试机验证。不要提交签名密钥或密码。

如需桌面交互预览，可在安装 Node.js 后运行 `node preview.cjs`。预览不能验证手机的锁屏、通知和后台行为。

## 版本与开发资料

[版本记录](HISTORY.md) · [原版说明与测试方法](DEVELOPMENT.md) · [归档校验清单](archives.json)

本仓库依据保存的源码包逐版补录。每个标签对应一份真实源码快照，提交时间为整理时间。历史标签用于查看源码。当前提供 4.0.0 的正式签名安装包和电脑预览。

## 许可

自有代码采用 [MIT 许可证](LICENSE)，版权归 LeyC 所有。
