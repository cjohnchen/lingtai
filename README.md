# 灵台星海 · 离线 APK（Moira 内核移植）

全离线、独立运行的七政四余排盘 Android 应用：把 Moira 的排盘引擎去掉桌面 AWT/SWT/Swing 依赖后移植到 Android，内嵌前端、城市库、规则库与 Swiss Ephemeris 星历，无需电脑或网络即可排盘。

- 包名：`org.athomeprojects.moira`
- 版本：1.2.0 (versionCode 3)
- 支持：Android 8.0+（minSdk 26），targetSdk 34
- 架构：纯 Java，无原生库，无第三方依赖；未申请 INTERNET 权限
- 界面：「灵台星海」深色排盘台（WebView 加载内置 `assets/web/app.html`）
- 许可：GPL-2.0（Moira / moira-modern 衍生），星历为 Swiss Ephemeris（SEPL）

## 安装与使用

```bash
adb install moira-offline-1.2.0.apk
```

或把 APK 传到手机后允许「安装未知来源应用」直接安装。首次启动会把 APK 内的引擎数据（约 37 MB）解包到应用私有目录，约需数秒；之后直接离线排盘。

- 输入出生日期/时间、地点（城市搜索或自定义经纬度），可选流年，点「排盘」。
- 出生与流年的日期时间使用「年 / 月 / 日 / 时 / 分」下拉选择（1700–2300 年，自动按月份与闰年调整天数）。
- 「星制」可选「黄道今宿制」（回归黄道 + 今宿，默认）或「赤道恒星制」（Moira 郑氏星案恒星制，恒星制/Ayanamsha）；切换后自动重排。
- 盘面星曜名称（金木水火等）放大显示并加描边，移动端清晰可读。
- 工具栏「现代 / 传统」可切换盘面样式（选择会记住）：默认「现代」为椭圆轨道七政四余盘；「传统」为密排圆盘（外围流年/神煞、二十八宿、彩色十二宫、星曜、中心命度/身度），并在下方显示「传统盘摘要」（四柱、节气、阳历/农历、实宫虚宫、童限、昼夜、真太阳时、日出日落、月出月落、经纬度）与十二格大限。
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
- `ChartEngine`：来自 Web 版的同一封装，去掉 `ImageControl` / `moiraSvg` 分支，路径根指向 `files/moira-data`；新增 `zodiac` 参数（`tropical` 黄道今宿制 / `sidereal` 赤道恒星制），每次排盘前切换 `ChartMode.TRADITIONAL_MODE` / `SIDEREAL_MODE`，输出 `meta.zodiac` 与 `meta.zodiacMode`；1.2.0 起另从 Moira 内核字段输出 `meta.lunar`、`trueSolar`、`riseSet`、`location`、`solidHouses`、`weakHouses`、`childLimit`、`daXian`（仅读取与整理，不改算法/规则）。
- 前端：所有绝对路径改为相对路径；`fetch()` 改为 `window.AndroidMoira` 同步 JSON 桥（`compute` / `cities` / `zones` / `exportFile`）；首页示例盘改为 `assets/sample.js` 内嵌；移动端排版修正（轮盘与信息条不再重叠）；出生/流年日期时间改为年月日时分下拉（含闰年联动）；新增星制选择；圆盘星曜标签 27px（选中 31px）+ 深色描边并加亮色；1.2.0 新增 `js/classic.js` 传统密排盘渲染与工具栏「现代 / 传统」切换（localStorage 记忆）、传统盘摘要与大限。
- 未改动占星算法与规则文件；默认黄道今宿制的排盘数值与桌面 Web 版一致（见验证）；赤道恒星制使用 Moira 原生 `ChartMode.SIDEREAL_MODE`。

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

1. **引擎 JVM 对照测试**：将移植后的 `base` + `swisseph` + `compat` + `ChartEngine` 用 javac 编译，与桌面 Web 版 `org.athomeprojects.web.ChartEngine` 对同一批参数输出 JSON 做 `cmp`。7 组比较（默认盘、女命北京、自定义纽约+流年、自定义坐标+流年、伦敦+流年、非法日期错误、默认盘+流年）核心结果一致（1.0.0 时逐字节相同；1.1.0 仅新增 `zodiac` 元数据字段）。
2. **星制切换测试（1.1.0）**：同一 `ChartEngine` 实例依次排「黄道今宿制 → 赤道恒星制 → 黄道今宿制」，首尾输出逐字节一致；恒星制与今宿制结果不同，太阳黄经差 13.632855°（相当于 Moira 恒星制 Ayanamsha 1300-01-01 起算 4°），`meta.zodiac` 分别为「赤道恒星制」「黄道今宿制」；`now` 流年同时生效。1700-01-01 / 1800 / 2200 / 2300 边界年份均可正常排盘。
3. **前端桥接测试（1.1.0）**：Chrome 以 `file://` 加载 APK 内的 `assets/web/app.html` 并注入基于真实引擎结果（今宿制/恒星制 × 本命/流年 4 组）的 `window.AndroidMoira` mock。结果：年月日时分 5 个下拉正确回填（1990-06-15 12:00）、年份 601 项；修改为 2000-02 时日期 29 天、2023-02 时 28 天；修改日期后提交参数为 `date=1985-11-03&time=07%3A45`；切换星制后请求带 `zodiac=sidereal` 且自动重排，信息条显示「星制 赤道恒星制」、禄命页显示星制；流年开关与「现在」按钮正常；本命/流年 11 星、12 宫、26 节气；盘面 SVG（72,456 字符）与 JSON（17,072 字符）导出正常；圆盘 11 个星曜标签 `font-size=27`、带描边、11 个名称齐全；412px 与 360px 视口无横向溢出（360px 下五列为 58/40/40/40/40px 同行），无 JS 异常；首页示例盘正常。
4. **APK 静态检查**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 2 / versionName 1.1.0、标签「灵台星海」、launchable-activity `org.athomeprojects.android.MainActivity`、minSdk 26 / targetSdk 34；`apksigner verify` 通过（APK Signature Scheme v2，证书 SHA-256 `9b931775…e16d7ce`）；APK 内 `assets/web/app.html`、`js/app.js`、`js/wheel.js` 均为 1.1.0 新版。
5. **Android 模拟器实测（1.0.0）**：无 KVM 环境下用 TCG 软件模拟启动 Android 11（API 30，x86_64）模拟器。`adb install -r` 成功；启动 `MainActivity` 后 `MoiraAssetCopier` 解包数据（TCG 下约 60 秒），`MoiraBridge: Moira engine ready`；WebView 经 JS 桥真实排盘并渲染出默认盘（四柱「庚午 壬午 辛亥 甲午」、命度「23辰金46'17」、状态「本地引擎就绪 · 结果出于本机计算」）。点击「JSON」后 `/sdcard/Download/LingtaiXinghai/moira-chart.json`（16,168 字节）落盘且界面提示导出路径；点击「盘面 SVG」后 `moira-wheel.svg`（72,092 字节）落盘；勾选「流年」后重新排盘，界面出现「流年 2026-12-17」信息条并绘制流年星曜；无崩溃日志。系统语言 zh_CN 下日期/时间控件本地化正常。
6. **Android 模拟器实测（1.1.0）**：Android 11（API 30，x86_64，1GB RAM）TCG 模拟器上安装 `app-release.apk`（versionCode 2 / versionName 1.1.0）成功；启动 `MainActivity` 后 `MoiraBridge: Moira engine ready`，WebView 渲染默认盘（四柱「庚午 壬午 辛亥 甲午」、命度「23辰金46'17」、信息条「星制 黄道今宿制」、流年「2026-12-17」）；生日/流年下拉显示 1990/6/15/12时/00分、2026/12/17/10时/34分，点开年份下拉可选 1990–1998 等年份；点「星制」下拉切换为「赤道恒星制」后自动重排，命度变为「10辰金08'19」、身度「26子土44'21」，信息条与禄命页显示「星制 赤道恒星制」；改生日年份为 1991 后按「排盘」，四柱变为「辛未 甲午 丙辰 甲午」、命度「09辰金53'43」；「盘面 SVG」「JSON」导出落盘新文件 `moira-wheel (1).svg`（74,112 字节）、`moira-chart (1).json`（19,235 字节）；无崩溃日志。
7. **传统盘数据字段测试（1.2.0）**：JVM 对 1990-06-15 12:00 上海排盘，新增 `meta` 字段：`lunar` 为「庚午年五月二十三日午时」，`trueSolar` 为 `1990-06-15 11:06`，`riseSet` 日出日落 04:50/18:59、月出月落 23:03/10:51，`location` 121.47/31.23 上海，`solidHouses` 午 午 亥 午，`weakHouses` 戌 申 卯 辰，`childLimit` 16年11个月11天（出限 2007-05-18），`daXian` 12 格（首格童限 1990-06-15~2007-05-18）。边界与特殊输入：1991-01-15 00:30 农历「1990年十一月三十日子时」（跨农历年）、2020-05-23 08:00 农历「2020年闰四月初一日辰时」、1700-01-01 / 2300-12-31 边界、2000-02-29 自定义坐标（100E/30N）、1960-06-01 女命北京，今宿/恒星两制均正常返回，单次排盘 40–360ms；`SwitchTest` 回归：今宿制→恒星制→今宿制首尾一致，太阳黄经差 13.632855°。
8. **前端传统盘切换测试（1.2.0）**：Chrome 以 file:// 加载 `assets/web/app.html`，注入基于当前 `ChartEngine` 真实输出（今宿/恒星 × 本命/流年 4 组）的 mock。默认「现代」盘（11 个 `.mw-plabel`、无 `.mc-year`）；点「传统」后 body 加 `classic-mode`、显示传统盘摘要：`.mc-year` 24 个年份文本（2026 丙午 … 2081 辛丑）、神煞 75、二十八宿 28、星曜 11（罗木日炁水金火月计土孛），中心显示「命度 23辰金46'17 / 身度 10亥木22'20 / 命宫·辰宫」；摘要行四柱/节气/阳历/农历/实宫/虚宫/童限，附加格昼夜、真太阳时 11:06、日出日落、月出月落、经纬度、星制；大限 12 格当前 2017（28–38岁 福德 午）高亮；点击星曜标签高亮（font-size 31）；切「赤道恒星制」后中心变「命度 10辰金08'19 / 身度 26子土44'21」、大限高亮 2023（34–48岁 官禄 未）；勾选流年标注「流年 2026-12-17」；传统盘下导出 SVG（71,021 字符）/JSON（17,827 字符）成功；412px/360px 无横向溢出；刷新后 localStorage 保持传统模式；切回现代盘正常；全程无 JS 异常；截图见 `screenshots/chrome-v1.2-classic.png`、`chrome-v1.2-classic-info.png`。
9. **APK 静态检查（1.2.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 3 / versionName 1.2.0；`apksigner verify` 通过（同证书 SHA-256 `9b931775…e16d7ce`）；APK 35,293,512 字节，sha256 `75da463c9d4aec3d676dbaa392e5eba3d53b460f916fad8e9df40fd16eafff2b`；含 `assets/web/js/classic.js`（17,798 字节），`app.html` 含 `wheelMode` 与传统盘摘要卡片；未申请 INTERNET 权限。
10. **Android 模拟器实测（1.2.0）**：Android 11（API 30，x86_64，1GB RAM）TCG 模拟器安装 `app-release.apk`（versionCode 3 / versionName 1.2.0）成功；启动后 `MoiraBridge: Moira engine ready`，恢复上次参数（1991-06-15 12:00、赤道恒星制、流年 2026-12-17）并显示现代盘；点「传统」后切换为传统密排盘（无障碍标签「七政四余传统星盘」，含流年环、神煞、二十八宿、彩色十二宫、星曜与中心命度 09辰金53'43 / 身度 16未月51'44）；下方「传统盘摘要」显示 四柱乾造 辛未 甲午 丙辰 甲午 沙中土命、节气 芒种 06-06 20:38 · 夏至 06-22 13:19、阳历 1991年06月15日 12:00、农历 辛未年五月初四日午时、实宫 未 午 辰 午、虚宫 亥 辰 子 辰、童限 12年3个月21天·出限 2003-10-01、昼夜 昼生、真太阳时 11:06、日出/日落 04:50/18:59、月出/月落 07:35/21:38、经纬度 121.47°E 31.23°N、星制 赤道恒星制；大限 12 格当前 2024（34–48岁 官禄 未）高亮；切回「现代」显示椭圆轨道盘；强制停止并重启 App 后仍保持「传统」盘（localStorage）；无崩溃日志；截图见 `screenshots/emulator-v1.2-home.png`、`emulator-v1.2-classic.png`、`emulator-v1.2-classic-info.png`。
11. **说明**：模拟器采用纯软件 TCG，运行很慢（不反映真机性能）。真机性能会明显更好；若遇到问题可抓取 `adb logcat -s MoiraApp MoiraBridge MoiraAssetCopier` 定位。

## 许可与致谢

- 排盘内核：Moira（Copyright 2004-2015 At Home Projects）及 `moira-modern`（https://github.com/wrz1911/moira-modern），GPL-2.0。
- 星历：Swiss Ephemeris（Astrodienst），见 `assets/web/licenses/SEPL_license.txt`、`assets/data/ephe/license.txt`。
- 本项目源码随包提供，遵循 GPL-2.0；许可证全文见 `assets/web/licenses/`。
