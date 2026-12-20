# 星回版本记录

共 23 个版本，按 Android 版本代码排列。4.0.0 及以前的标签由存档源码补录，提交时间反映整理日期。4.0.1 起提供正式发布提交及单独的构建源码包。

| 标签 | 版本代码 | 本版要点 | 原源码包 |
| --- | ---: | --- | --- |
| v4.0.0 | 22 | Orbit 英文名称、日程编辑和提醒处理 | `Xinghui-4.0.0-source.zip` |
| v4.0.1 | 23 | 新增繁体中文界面、智能输入、提醒与小组件文本 | [Orbit-4.0.1-source.zip](https://github.com/LeyC/Orbit/releases/download/v4.0.1/Orbit-4.0.1-source.zip) |
| v3.6.0 | 21 | 七种界面语言与窄屏显示 | `Xinghui-3.6.0-source.zip` |
| v3.5.1 | 20 | 桌面预览示例日程与双语古文 | `Xinghui-3.5.1-source.zip` |
| v3.5.0 | 19 | 按日程日导航和扩展分类 | `Xinghui-3.5.0-source.zip` |
| v3.4.3 | 18 | 弹窗关闭手势与计时结束提醒 | `Xinghui-3.4.3-source.zip` |
| v3.4.2 | 17 | 改善弹窗和设置页流畅度 | `Xinghui-3.4.2-source.zip` |
| v3.4.1 | 16 | 修复临时计时提醒入口 | `Xinghui-3.4.1-source.zip` |
| v3.4.0 | 15 | 支持多个临时计时和自定义结束界面 | `Xinghui-3.4.0-source.zip` |
| v3.3.3 | 14 | 稍后提醒与锁屏计时 | `Xinghui-3.3.3-source.zip` |
| v3.3.2 | 13 | 计时与选择面板更新 | `Xinghui-3.3.2-source.zip` |
| v3.3.1 | 12 | 修复计时提醒 | `Xinghui-3.3.1-source.zip` |
| v3.3.0 | 11 | 首页和日期选择器调整 | `Xinghui-3.3.0-source.zip` |
| v3.2.0 | 10 | 到点提醒与铃声 | `Xinghui-3.2.0-source.zip` |
| v3.1.1 | 9 | 下拉浏览古文与交互调整 | `Xinghui-3.1.1-source.zip` |
| v3.1.0 | 8 | 新增日历、计时和计日搜索 | `Xinghui-3.1.0-source.zip` |
| v3.0.4 | 7 | 日序更名为星回，沿用包名与备份格式 | `Xinghui-3.0.4-source.zip` |
| v3.0.3 | 6 | 减少桌面小组件编辑时的卡顿 | `Rixu-3.0.3-source.zip` |
| v3.0.2 | 5 | 支持滑动切页与日历日期切换 | `Rixu-3.0.2-source.zip` |
| v3.0.1 | 4 | 修复弹窗显示和编辑器切换 | `Rixu-3.0.1-source.zip` |
| v3.0.0 | 3 | 组合首页、桌面小组件与离线备份 | `Rixu-3.0-source.zip` |
| v2.0.0 | 2 | 新增首页，支持从旧版迁移数据 | `Rixu-2.0-source.zip` |
| v1.0.0 | 1 | 日序初版，整合日历、计时与计日 | `Rixu-source.zip` |

在仓库内使用 `git tag --sort=-v:refname` 查看标签。例如，运行 `git diff --stat v1.0.0 v2.0.0` 对比两个版本。运行 `git archive -o ../source-v1.0.0.zip v1.0.0` 可导出指定版本，不会切换当前工作目录。

[归档校验清单](archives.json) 中的 SHA-256 对应原始源码压缩包和原版 APK。重新打包或使用新密钥构建后，文件摘要会不同。
