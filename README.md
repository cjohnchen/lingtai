# 灵台星海 · 离线 APK（Moira 内核移植）

全离线、独立运行的七政四余排盘 Android 应用：把 Moira 的排盘引擎去掉桌面 AWT/SWT/Swing 依赖后移植到 Android，内嵌前端、城市库、规则库与 Swiss Ephemeris 星历，无需电脑或网络即可排盘。

- 包名：`org.athomeprojects.moira`
- 版本：1.0.0 (versionCode 1)
- 支持：Android 8.0+（minSdk 26），targetSdk 34
- 架构：纯 Java，无原生库，无第三方依赖；未申请 INTERNET 权限
- 界面：「灵台星海」深色排盘台（WebView 加载内置 `assets/web/app.html`）
- 许可：GPL-2.0（Moira / moira-modern 衍生），星历为 Swiss Ephemeris（SEPL）

## 安装与使用

```bash
adb install moira-offline-1.0.0.apk
```

或把 APK 传到手机后允许「安装未知来源应用」直接安装。首次启动会把 APK 内的引擎数据（约 37 MB）解包到应用私有目录，约需数秒；之后直接离线排盘。

- 输入出生日期/时间、地点（城市搜索或自定义经纬度），可选流年，点「排盘」。
- 「盘面 SVG」「JSON」导出会保存到 `下载/LingtaiXinghai/`（Android 10+）。
- Android 8/9 上导出文件保存在应用专属外部目录 `Android/data/org.athomeprojects.moira/files/Download/`。
- 说明：APK 版**不包含** Moira 传统星盘 SVG 导出。该功能依赖 jFreeSVG/AWT；按钮已隐藏，原「盘面 SVG」「JSON」可正常导出。

## 工程结构

```
app/src/main/java/org/athomeprojects/
  android/   MainActivity、MoiraBridge(JS 桥)、ChartEngine(无 AWT 版封装)、
             MoiraIO(路径解析)、AssetCopier、Json
  base/      Moira 核心（ChartData、Calculate、FileIO、RuleEntry、City …）
  swisseph/  Swiss Ephemeris Java 实现
  compat/    最小几何/图形替身：Point、Rectangle、Polygon、AffineTransform、Font、Graphics2D
app/src/main/assets/
  web/       灵台星海前端（app.html、index.html、css、js、licenses）
  data/      cities.prop、moira_s.prop、ephe/（Swiss Ephemeris 星历）、WMM*.COF
keystore/    发布签名（演示用，见下）
```

### 移植改动摘要（相对桌面版 Moira / moira-modern）

- `ChartData`：仅把 `java.awt.{Point,Rectangle,Polygon,Font,Graphics2D,AffineTransform}` 替换为 `org.athomeprojects.compat.*`；计算逻辑零改动，绘图方法保留但不在 APK 中调用。
- `DrawAWT`：替换为无操作 stub，仅保留常量与公开方法签名以通过编译。
- `BaseTab`：替换为无操作文本接收器（原实现依赖 Swing `JTextArea` 与 AWT 打印）。
- `Resource`：`java.awt` 字体探测改为固定返回 `SansSerif`；`java.util.prefs.Preferences` 改为进程内 `Hashtable` 实现（无持久化，默认值仍来自 `moira_s.prop`）。
- `DiagramTip`：SWT `Point` 换成 `compat.Point`。
- `City.loadCities`：硬编码的 `new FileInputStream("cities.prop")` 改为经 `FileIO.getFileName()` 解析到应用数据目录。
- `AppIO`：用 `MoiraIO` 替代（`getURL` 指向应用私有目录，不再依赖 SWT 文件对话框与 `Moira` 主类）。
- `ChartEngine`：来自 Web 版的同一封装，去掉 `ImageControl` / `moiraSvg` 分支，路径根指向 `files/moira-data`。
- 前端：所有绝对路径改为相对路径；`fetch()` 改为 `window.AndroidMoira` 同步 JSON 桥（`compute` / `cities` / `zones` / `exportFile`）；首页示例盘改为 `assets/sample.js` 内嵌；移动端排版修正（轮盘与信息条不再重叠）。
- 未改动占星算法与规则文件；引擎结果与桌面 Web 版逐字节一致（见验证）。

## 构建

要求：
- JDK 17+（本机构建用 Temurin 21）
- Android SDK：`platforms;android-34`、`build-tools;34.0.0`（`platform-tools`、`cmdline-tools` 可选）
- Gradle 8.9+（AGP 8.7.3；本机用 Gradle 8.10）

```bash
# 1) 配置 SDK 路径（任选其一）
export ANDROID_HOME=/path/to/android-sdk
echo "sdk.dir=/path/to/android-sdk" > local.properties

# 2) 构建 release（使用 keystore/moira-release.jks 演示签名）
gradle assembleRelease
# 产物：app/build/outputs/apk/release/app-release.apk
```

签名信息（演示用途，正式发布请替换为自己的密钥）：
- keystore：`keystore/moira-release.jks`，alias `moira`
- storePassword / keyPassword：`moira-offline`
- 证书 SHA-256：`9b931775a3a32f919d6daf4d67e35c89ed5e97b0538f1575bd80f0ce5e16d7ce`

## 验证记录

1. **引擎 JVM 对照测试**：将移植后的 `base` + `swisseph` + `compat` + `ChartEngine` 用 javac 编译，与桌面 Web 版 `org.athomeprojects.web.ChartEngine` 对同一批参数输出 JSON 做 `cmp`。7 组比较（默认盘、女命北京、自定义纽约+流年、自定义坐标+流年、伦敦+流年、非法日期错误、默认盘+流年）**全部逐字节相同**（如默认盘 11,408 字节完全一致）。
2. **前端桥接测试**：Chrome 以 `file://` 加载 APK 内的 `assets/web/app.html` 并注入 `window.AndroidMoira` mock。结果：状态「本地引擎就绪」、星曜 11 行、十二宫 12、神煞/宫位/化曜 11 行、节气 26、盘面星曜 11；城市搜索下拉与选中；流年开关后 `nowCircles=11`；盘面 SVG（70,892 字符）与 JSON（17,155 字符）经 `exportFile` 导出；「传统盘」按钮已隐藏且点击给出版本提示；`localStorage` 可用；352/412px 移动视口无横向溢出、无 JS 异常。首页示例盘正常渲染。
3. **APK 静态检查**：`aapt dump badging` 显示包名、标签「灵台星海」、launchable-activity `org.athomeprojects.android.MainActivity`、minSdk 26 / targetSdk 34；`apksigner verify` 通过（APK Signature Scheme v2）；`dexdump` 确认 `MainActivity`、`MoiraBridge`、引擎全部类与 `@JavascriptInterface` 注解在包内；dex 字符串中 `java/awt`、`javax/swing`、`org/eclipse`、`java/util/prefs` 引用数为 0。
4. **Android 模拟器实测**：无 KVM 环境下用 TCG 软件模拟启动 Android 11（API 30，x86_64）模拟器。`adb install -r` 成功；启动 `MainActivity` 后 `MoiraAssetCopier` 解包数据（TCG 下约 60 秒），`MoiraBridge: Moira engine ready`；WebView 经 JS 桥真实排盘并渲染出默认盘（四柱「庚午 壬午 辛亥 甲午」、命度「23辰金46'17」、状态「本地引擎就绪 · 结果出于本机计算」）。点击「JSON」后 `/sdcard/Download/LingtaiXinghai/moira-chart.json`（16,168 字节）落盘且界面提示导出路径；点击「盘面 SVG」后 `moira-wheel.svg`（72,092 字节）落盘；勾选「流年」后重新排盘，界面出现「流年 2026-12-17」信息条并绘制流年星曜；无崩溃日志。系统语言 zh_CN 下日期/时间控件本地化正常。
5. **说明**：模拟器采用纯软件 TCG，运行很慢（不反映真机性能）。真机性能会明显更好；若遇到问题可抓取 `adb logcat -s MoiraApp MoiraBridge MoiraAssetCopier` 定位。

## 许可与致谢

- 排盘内核：Moira（Copyright 2004-2015 At Home Projects）及 `moira-modern`（https://github.com/wrz1911/moira-modern），GPL-2.0。
- 星历：Swiss Ephemeris（Astrodienst），见 `assets/web/licenses/SEPL_license.txt`、`assets/data/ephe/license.txt`。
- 本项目源码随包提供，遵循 GPL-2.0；许可证全文见 `assets/web/licenses/`。
