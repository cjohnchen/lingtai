# 灵台星海 · 离线 APK（Moira 内核移植）

全离线、独立运行的七政四余排盘 Android 应用：把 Moira 的排盘引擎去掉桌面 AWT/SWT/Swing 依赖后移植到 Android，内嵌前端、城市库、规则库与 Swiss Ephemeris 星历，无需电脑或网络即可排盘、离线占断与查阅知识库；「AI断课」为可选联网功能，由用户自备 DeepSeek API Key。

- 包名：`org.athomeprojects.moira`
- 版本：1.8.0 (versionCode 10)
- 支持：Android 8.0+（minSdk 26），targetSdk 34
- 架构：纯 Java，无原生库，无第三方依赖；仅因「AI断课」申请 `INTERNET` 权限（`usesCleartextTraffic="false"`，仅允许 HTTPS）
- 界面：「灵台星海」深色排盘台（WebView 加载内置 `assets/web/app.html`）
- 许可：GPL-2.0（Moira / moira-modern 衍生），星历为 Swiss Ephemeris（SEPL）

## 安装与使用

```bash
adb install moira-offline-1.8.0.apk
```

或把 APK 传到手机后允许「安装未知来源应用」直接安装。首次启动会把 APK 内的引擎数据（约 37 MB）解包到应用私有目录，约需数秒；之后直接离线排盘。

- 输入出生日期/时间、地点（城市搜索或自定义经纬度），可选流年，点「排盘」。
- 出生与流年的日期时间使用「年 / 月 / 日 / 时 / 分」下拉选择（1700–2300 年，自动按月份与闰年调整天数）。
- 「星制」可选「黄道今宿制」（回归黄道 + 今宿，默认）或「赤道恒星制」（Moira 郑氏星案恒星制，恒星制/Ayanamsha）；切换后自动重排。
- 盘面星曜名称（金木水火等）放大显示并加描边，移动端清晰可读。
- 勾选「流年」后，流年星按实际黄经方位绘制在星盘外侧（现代盘与传统盘均为外圈蓝点 + 星名标签，邻近角度自动分层避让，图例显示「流年星（外圈）」）；关闭流年自动隐藏。
- 工具栏「现代 / 传统」可切换盘面样式（选择会记住）：默认「现代」为椭圆轨道七政四余盘；「传统」为浅色素纸密排圆盘（深色顶栏、外圈洞微大限圈、花瓣形神煞环、二十八宿环、彩色十二宫、内盘星曜大字、中心命宫/身宫/命度/大限格），字体整体放大以适配手机；并在下方显示「传统盘摘要」（大限危度·太岁·小限·月限·躔月、四柱、节气、阳历/农历、实宫虚宫、童限、昼夜、真太阳时、日出日落、月出月落、经纬度）、大限（洞微十二限）与「大限年份」行（生年逢十的 10岁…90岁刻度）。
- 「知识库」页：内嵌七政四余学习数据库，按《课程纲要》八部分 47 条细目组织纲要、纲目详解、学习笔记、术语与原文典籍（32 份文档，约 316.7 万字），支持全文检索（多词 AND、标题加权；输入框旁「搜索」按钮或回车立即检索）、按类型（细目/纲目详解/学习笔记/原文/术语）与板块筛选、查看覆盖依据与来源、复制细目/全文；可用全局 `window.KnowledgeDB` 调用（`load()`、`stats()`、`outline()`、`getPart(id)`、`getItem(id)`、`getDoc(id)`、`docs(filter)`、`search(q, opts)`、`glossary(q)`）。
- 「占断」页：排盘时同时计算并传入**双盘全量数据**（黄道今宿盘 + 赤道恒星盘），按知识库明文离线匹配：天官、财官、经络贯穿（细目 03-1 / 03-3 / 03-5）取**黄道今宿盘**；果老、琴堂（细目 02-*、03-4、04-*、07-*）取**赤道恒星盘**；两系并见者双盘对照。共 42 条规则（24 条断语规则：原文条件 15、据文义 9；18 项盘面核对；取盘：黄道今宿盘 5、赤道恒星盘 26、双盘对照 11），覆盖命格性情、学业文星、官禄、财帛、婚姻、家庭父母、健康、限运八个方面；每条规则带取盘徽标，逐项核对守/冲/钓/填/经/贯/串/同宿、黄经差、五行生克、躔度与宫位，双盘对照规则分别列两盘条目（未触发盘注明「该盘盘面未见本条所举条件」）；新增「双盘数据」面板，逐盘展开十一曜、十二宫、大限全表、28 宿/12 支/格局/虚点/节气、流年星与两份完整原始 JSON，行限篇亦按两盘分列大限/小限/月限/太岁；每条断语附知识库原句引文与出处细目/详解，点击可跳转知识库；知识库未载或条件不全处明确标「资料未载」并单列 4 条 ✗ 待补；内置引文自检（72/72 条原句逐字命中、18/18 处细目可定位）；不作文本之外的推断。顶部注明十神化曜按知识库 03-1 年干重排，与 Moira 原生化曜显示不同。
- 「AI断课」页：用户自备 DeepSeek API Key（仅保存在本机 localStorage，仅随生成请求发送至所配置的 HTTPS 接口），固定使用 `deepseek-flash`（旧配置中的 `deepseek-chat` / `deepseek-reasoner` 自动迁移），开启思考模式 `thinking:{type:"enabled"}` 且思考强度 `reasoning_effort:"high"`，输出上限 `max_tokens:393216`（384K，DeepSeek 官方上限；思考模式下采样温度 0.1 不生效，仅随请求发送兼容），高级选项可改 HTTPS 接口地址（默认 `https://api.deepseek.com/chat/completions`）。把双盘盘面摘要、离线占断结果（含双盘行限流年盘面、规则与引文）与内嵌知识库一并送给模型：知识库节录纳入全部 47 条细目详解（约 5.2 万字，按「离线触发规则 → 用户所问 → 盘面关键词（命主/十神/神煞/宿度/大限流年等）」评分排序），并从 11 份学习笔记与 11 份原典全文中按同组关键词检索最多 8 篇片段摘录（笔记与原典各优先至多 4 篇，约 0.7 万字），卡片逐条显示命中依据并可点击打开细目/文档；提示词要求依据完整盘面与知识库原理主动推演，分清原文明载（`〔细目 XX-X〕`、`〔笔记·标题〕`/`〔原典·标题〕`）与据盘推演（`〔推演·细目 XX-X〕`），仅在确缺数据或无相应可推之象时说明「资料未载」，同时保留不编造引文、区分郑氏原断与注家、不作确定性宿命断言等底线；支持流式显示思考与正文、停止（保留已生成内容）、清空、复制、导出 TXT、重新生成；结果与配置按本机保存，同盘面刷新后自动恢复，切换盘面会取消旧请求。浏览器调试环境无 Android 桥时自动回退到 `fetch` + SSE 流解析。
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
  web/       灵台星海前端（app.html、index.html、css、js、data/knowledge.js、licenses）
  data/      cities.prop、moira_s.prop、ephe/（Swiss Ephemeris 星历）、WMM*.COF
tools/        build_knowledge_db.py（从学习资料归档生成离线知识库 data/knowledge.js）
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
- `ChartEngine`：来自 Web 版的同一封装，去掉 `ImageControl` / `moiraSvg` 分支，路径根指向 `files/moira-data`；新增 `zodiac` 参数（`tropical` 黄道今宿制 / `sidereal` 赤道恒星制），每次排盘前切换 `ChartMode.TRADITIONAL_MODE` / `SIDEREAL_MODE`，输出 `meta.zodiac` 与 `meta.zodiacMode`；1.2.0 起另从 Moira 内核字段输出 `meta.lunar`、`trueSolar`、`riseSet`、`location`、`solidHouses`、`weakHouses`、`childLimit`、`daXian`；1.4.0 按原版 `ChartData` 修正 `daXian` 为 **12 段**：首段命宫限（童限，天数取自 `getChildLimit`，年数 9+命度/3），其后相貌 10、福德 11、官禄 15、迁移 8、疾厄 7、夫妻 11、奴仆 4.5、男女 4.5、田宅 4.5、兄弟 5、财帛 5，每段起止日期按 `int(年数×365.25)` 天累积，并输出 `startAge/endAge`；有流年时另输出 `limitStart/limitNow/limitEnd`（流年岁首/当前/岁末在限环上的宿度，如「危12.1」）、`nowAge`、`taiSui`、`xiaoXian`、`yueXian`、`chanYue`。
- 前端：所有绝对路径改为相对路径；`fetch()` 改为 `window.AndroidMoira` 同步 JSON 桥（`compute` / `cities` / `zones` / `exportFile`）；首页示例盘改为 `assets/sample.js` 内嵌；移动端排版修正（轮盘与信息条不再重叠）；出生/流年日期时间改为年月日时分下拉（含闰年联动）；新增星制选择；圆盘星曜标签 27px（选中 31px）+ 深色描边并加亮色；1.2.0 新增 `js/classic.js` 传统密排盘渲染与工具栏「现代 / 传统」切换（localStorage 记忆）、传统盘摘要与大限；1.3.0 重写 `classic.js` 为浅色素纸密排盘并整体放大星曜/宫位/宿度/中心文字，新增顶栏摘要与浅色面板主题；1.4.0 删除自创 60 年流年环，改为与原版一致的外圈洞微大限圈（十二限扇区、起始年、逐年刻度、当前限高亮、流年限度蓝弧与当前红针），摘要新增「大限 危度 / 太岁 / 小限 / 月限 / 躔月」与大限 12 格、大限年份行；1.4.0 新增知识库页 `js/db.js` + `data/knowledge.js`（懒加载，3.16M 字，8 部分 47 细目 32 文档）与 `window.KnowledgeDB` 调用接口；1.5.0 新增占断页 `js/interpret.js`（离线规则匹配、引文自检，细则/详解跳转）；`db.js` 新增 `openItem/openDoc` 供占断页打开知识库细目与详解；1.5.1 占断改为双盘全量匹配：`app.js` 以 `Promise.all` 同时请求黄道今宿盘与赤道恒星盘并把 `{tropical,sidereal}` 全量盘面传入 `interpret.js`，规则按 `basis` 取盘（天官/财官/经络贯穿→黄道今宿盘，果老/琴堂→赤道恒星盘，两系并见→双盘对照），细化匹配核对并新增双盘数据面板与双盘行限，两盘原始 JSON 一并内嵌展示；1.6.0 新增「AI断课」页 `js/ai.js` 与 Android 桥 `deepseekStart/deepseekCancel`（`MoiraBridge` 内建 HTTPS SSE 解析与增量回调，`MainActivity` 注入 WebView），双盘摘要 + 离线占断 + 27 条知识库节录构建提示词，支持流式显示、停止、清空、复制、TXT 导出、重新生成与同盘结果恢复；1.7.0 新增 `deepseek-flash` 模型选项并将非 reasoner 采样温度设为 0.1（reasoner 自动省略），AI 知识库节录改为按离线规则/用户所问/盘面关键词动态评分排序（47 细目索引、约 2.85 万字预算、卡片显示命中依据、提示词加入检索依据与行限流年盘面/规则/引文），知识库页全文检索新增「搜索」按钮，星盘勾选流年后将流年星按实际黄经绘制在星盘外侧（现代盘/传统盘，邻近角度分层避让并扩大视口外圈，显示图例）；1.8.0 AI 固定 deepseek-flash 并开启思考强度 high、输出上限 384K tokens（max_tokens 393216）、请求/读取超时 15 分钟；系统与用户提示词改为要求依据完整盘面与知识库原理主动推演、区分原文明载与据盘推演、不得以「资料未载」代替分析；知识库节录改为全量 47 细目详解并新增学习笔记/原典命中片段补充摘录。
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
12. **洞微大限修正测试（1.3.0）**：JVM 以 1971-11-04 21:20 上海、赤道恒星制、流年 2026-12-17 排盘，`daXian` 为 13 格：童限 1971–1990（18年4个月17天，出限 1990-03-16）→ 命宫 1990–2005（15年，申）→ 相貌 2005–2015（10年，酉）→ 福德 2015–2026（11年，戌）→ 官禄 2026–2041（15年，亥）→ 迁移（8年，子）→ 疾厄（7年，丑）→ 夫妻（11年，寅）→ 奴仆/男女/田宅（各4.5年，卯/辰/巳）→ 兄弟/财帛（各5年，午/未）；2026 年落入官禄限，与参考截图「2026 官禄亥限」吻合，修正了旧版童限后直接跳相貌、漏掉命宫 15 年的错误。
13. **传统盘新版式测试（1.3.0）**：Chrome 以 file:// 加载新版 `assets/web/app.html` 并注入真实 `ChartEngine` 输出（1971-11-04 21:20 上海、赤道恒星制、流年 2026-12-17）。结果：深色顶栏显示四柱「辛戊癸癸 / 亥戌巳亥 · 乾造」、童限「18年4个月17天」、「2026丙午 · 56岁」、命宫「申 28°05′」、身宫「酉 21°30′」；圆盘为浅色素纸底，外圈 60 年流年环（2021 起每 5 年标注，2026 红字高亮）、12 瓣神煞环、28 宿等分环、12 色宫位环（宫名 18.5、地支 30）、内盘星曜（七政 40、四余 34，选中放大）、中心格（命宫/身宫/命度/大限 官禄 亥）；传统摘要与大限 13 格中 2026「56–70岁 官禄 亥」高亮；390px 与 1280px 视口无横向溢出、无 JS 异常；题图截图见 `screenshots/chrome-v1.3-classic.png`。
14. **APK 静态检查（1.3.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 4 / versionName 1.3.0、minSdk 26 / targetSdk 34；`apksigner verify` 通过（同证书 SHA-256 `9b931775…e16d7ce`）；APK 35,296,048 字节，sha256 `3313169a16e2190363242b9d6d667135ab981a78c0da2e58bf0ad5d32d70546a`，md5 `e465df498927571ca273dd0ea0c03ff6`；APK 内 `assets/web/js/classic.js` 含「浅色纸本」新版、`app.html` 含「洞微大限」说明。
15. **大限年份修正与知识库测试（1.4.0）**：JVM 以 1971-11-04 21:20 上海、赤道恒星制、流年 2026-12-17 排盘，`daXian` 为 12 段：命宫·童限 1971-11-04→1990-03-16（申，18.4年，1–19岁）、相貌 1990→2000（酉，20–29岁）、福德 2000→2011（戌，30–40岁）、官禄 2011→2026（亥，41–55岁）、迁移 2026-03-14→2034-03-14（子，56–63岁，2026-12-17 当前）、疾厄 2034→2041（丑，64–70岁）、夫妻 2041→2052（寅，71–81岁）、奴仆 2052→2056（卯，82–85岁）、男女 2056→2061（辰，86–90岁）、田宅 2061→2065（巳，91–94岁）、兄弟 2065→2070（午，95–99岁）、财帛 2070→2075（未，100–104岁）；`nowAge=56`、`taiSui=丙午`、`xiaoXian=丑`、`yueXian=亥`、`chanYue=木（亥，室火）`、`limitStart=危12.1`、`limitNow=危8.8`、`limitEnd=危8.7`。前端（Chrome file:// + 真实引擎 mock）传统盘：顶栏四柱/童限/2026丙午·56岁/命宫身宫正常；摘要行「大限 危12.1 / 太岁 丙午 / 小限 丑 / 月限 亥 / 躔月 木」；大限 12 格高亮 2026「56–63岁 迁移 子」；「大限年份」1981…2061 / 10岁…90岁 一行 9 格，2021（50岁）高亮；外圈为十二限大限圈（各限起始年与宫名对齐地支、当前迁移扇区高亮、流年限度蓝弧与红针）；420px 与 1400px 视口无横向溢出。知识库页：懒加载 `data/knowledge.js` 后显示「8 板块 · 47 细目 · 32 文档 · 316.7 万字」，8 部分 47 条细目全部渲染（●31 / ○12 / ✗4），搜索「洞微大限」12 条、点击进入细目详情（覆盖依据、详解、资料链接、复制）；「张果星宗」48 条；文档视图 32 份；术语 18 条 + 口诀正文；原文分页阅读器（星海词林 1,943,823 字 → 214 段，上一段/下一段正常）；API 视图 4 个示例按钮输出正常；`window.KnowledgeDB` 的 `stats/outline/getItem/getDoc/search/glossary/load` 均返回预期数据；全程无 JS 异常。
16. **APK 静态检查（1.4.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 5 / versionName 1.4.0、minSdk 26 / targetSdk 34；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,488,743 字节，sha256 `248372514de444a63636db8cc9cfb04b7d42d1b8a43e4986e893578f15e17ab8`，md5 `dd7c0c16724808dbe837cdf6aad267c9`；APK 内新增 `assets/web/data/knowledge.js`（7,912,512 字节）与 `assets/web/js/db.js`（35,901 字节），`app.html` 含「知识库」标签与 `#tab-db`，`css/app.css` 含 `.db-*` 样式，无 INTERNET 权限。
17. **离线占断测试（1.5.0）**：Chrome 以 file:// 加载含 1.5.0 `assets/web/` 的前端并注入真实 `ChartEngine` 盘面（1971-11-04 21:20 上海，赤道恒星制，流年 2026-12-17）。结果：新增「占断」标签（顺序 星盘/禄命/占断/知识库/设置/说明）与 `#tab-interpret`，渲染 10 个 `.itp-aspect` 分段（命格性情、学业文星、官禄、财帛、婚姻、家庭父母、健康、限运等）与 80 个细目跳转、78 个详解跳转按钮；顶部摘要「断语规则 24 条（原文条件 15 · 据文义 9）· 盘面核对 18 项；本盘触发 12 条（条件合 7 · 部分合 5）；资料未载/待补 21 项」；十神化曜按知识库 03-1 年干重排（辛亥年：木正官天官/天印、火正财天贵、孛偏财天荫、土正印天权、金七杀天刑、计伤官天耗、罗食神天福、水劫财天暗、炁比肩天禄、月偏印天囚；文星土、魁星孛）并注明与 Moira 化曜显示不同；引文自检「72/72 条原句逐字命中；出处细目 18/18 可定位；知识库 47 细目（●31/○12/✗4）、32 文档。全部通过」；每条断语展示原文条件/据文义/盘面核对标签、引文与细目/详解按钮，点击 `data-item="03-1"` 切换到知识库并打开 03-1 细目，点击 `data-doc="detail-03"` 打开详解，返回占断页正常；420px 与 1280px 视口无横向溢出，传统浅色与深色主题正常，无 JS 异常；知识库 4 条 ✗ 待补单列并明确标「资料未载」。截图见 `screenshots/chrome-v1.5-interpret.png`（420×2400 传统浅色）、`screenshots/chrome-v1.5-interpret-dark.png`（420×2000 现代深色）。
18. **APK 静态检查（1.5.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 6 / versionName 1.5.0、minSdk 26 / targetSdk 34；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,512,899 字节，sha256 `4902df6608f27ac14fb03ca78cbc7891b833a5e7e19327d5fc66f24dec308b13`，md5 `9c52eb95e96ddaa5a0296fb647cdda0e`；APK 内 `assets/web/app.html`（18,748 字节，含「占断」标签与 `#tab-interpret`）、`css/app.css`（41,960 字节，含 `.itp-*` 样式）、`js/interpret.js`（88,022 字节）、`js/db.js`（36,159 字节，含 `openItem/openDoc`）、`js/app.js`（42,627 字节）、`data/knowledge.js`（7,912,512 字节）；无 INTERNET 权限。
19. **双盘占断测试（1.5.1）**：Chrome 以 file:// 加载 1.5.1 前端并注入真实 `ChartEngine` 双盘输出（1971-11-04 21:20 上海，黄道今宿盘 + 赤道恒星盘，流年 2026-12-17）。结果：排盘状态「本地引擎就绪 · 黄道今宿盘 + 赤道恒星盘双盘已计算」；顶部双盘摘要「双盘（黄道今宿盘 + 赤道恒星盘）· 断语规则 24 条（原文条件 15 · 据文义 9）· 盘面核对 18 项 · 取盘：黄道今宿盘 5 · 赤道恒星盘 26 · 双盘对照 11；双盘触发 12 条（条件合 7 · 部分合 5）；资料未载/待补 21 项」；两盘对照可见差异——黄道盘命宫未·命度井木、身宫申、天官木落寅·奴仆；赤道盘命宫申·命度井木、身宫酉、天官木落卯·奴仆；`天官八法核对`、`年干取天官·文星·魁星`、`正财与偏财` 标「取黄道今宿盘」，`妻宫坐死绝、带孤寡` 等标「取赤道恒星盘」，`天官位置与喜忌`、`财帛田宅盘面` 等标「双盘对照」并分别列两盘条目；「双盘数据」面板 2 个盘块、18 项盘面摘要，可展开两盘十一曜全量、十二宫全量、大限 12 段全表、28 宿/12 支/格局/虚点/节气与流年星，两份完整原始 JSON（21,515 / 21,473 字符，`meta.zodiacMode` 分别为 tropical / sidereal）可解析；限运篇按两盘分列大限/小限/月限/太岁（2 个盘块、16 项）；引文自检 72/72 条原句逐字命中、18/18 细目可定位、47 细目（●31/○12/✗4）、32 文档，全部通过；420px 与 1280px 视口、传统浅色与现代深色主题均无横向溢出，无 JS 异常。截图见 `screenshots/chrome-v1.5.1-interpret.png`（420×2400 传统浅色）、`screenshots/chrome-v1.5.1-interpret-dark.png`（420×2000 现代深色）。
20. **APK 静态检查（1.5.1）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 7 / versionName 1.5.1、minSdk 26 / targetSdk 34；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,520,663 字节，sha256 `63d797ef71d9dc65de02cc2985ebdfe096980bdfb9bfa7bc6414442cfd3fa4a7`，md5 `d7c300d1e9b212858cd28d85ac9904b4`；APK 内 `assets/web/js/interpret.js`（116,931 字节，含双盘取盘/双盘数据面板/逐项匹配）、`css/app.css`（45,494 字节，含 `.itp-basis`/`.itp-dual-*`/`.itp-raw` 样式）、`js/app.js`（43,144 字节，含双盘 `Promise.all` 与 `state.charts`）、`app.html`（18,748 字节）、`data/knowledge.js`（7,912,512 字节），与源码逐字节一致；无 INTERNET 权限。
21. **AI断课功能测试（1.6.0）**：Chrome（Playwright，`http://127.0.0.1:8080` 加载内置 `assets/web`）注入真实测试双盘（1971-11-04 21:20 上海，黄道今宿盘 + 赤道恒星盘，流年 2026-12-17）并拦截 `/api/compute`。结果：双盘摘要正常（命宫/命度/身宫/身度/天官/文星/魁星/十神/格局/十一曜/十二宫/大限/流年/太岁/小限/月限）；知识库节录 27 条、约 2.8 万字，点击条目可打开 `#dbOverlay` 细目原文；生成提示词实测 system 1,296 字、user 43,381 字；无 Key 时提示配置；浏览器 fetch 回退下 SSE 流式输出完成，`deepseek-chat` 请求带 `temperature:0.7`，`deepseek-reasoner` 省略 `temperature`；思考区/正文增量显示、停止保留已生成内容、清空、复制、重新生成正常；导出 TXT 文件名 `lingtai-ai-duanke-YYYYMMDD-HHmm.txt`；刷新后配置与结果恢复；401 映射为「身份验证失败（HTTP 401）」；非 https 地址报「API 地址必须以 https:// 开头」；原生桥 mock 验证 `AndroidMoira.deepseekStart/deepseekCancel` 流式回调、`exportFile` 导出（含正文与免责声明）、清空后 localStorage 清除、清除 Key 后徽章「未配置」；420px 视口无横向溢出，无 JS pageerror/console error（401 测试的一条网络错误日志除外）。截图见 `screenshots/chrome-v1.6-ai-mobile.png`、`screenshots/chrome-v1.6-ai-config.png`、`screenshots/chrome-v1.6-ai-desktop.png`。
22. **APK 静态检查（1.6.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 8 / versionName 1.6.0、minSdk 26 / targetSdk 34，新增 `android.permission.INTERNET`，Manifest 中 `usesCleartextTraffic=false`；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,542,932 字节，sha256 `8caea5e71ce63966c1402975c9a55261098a80e851d49347d818a4013f595486`，md5 `6dedbbca1ff5b349c4b44b7ae8870199`；APK 内 `assets/web/app.html`（23,743 字节）、`css/app.css`（51,360 字节）、`js/ai.js`（58,131 字节）、`js/app.js`（43,319 字节）、`js/db.js`（36,159 字节）、`js/interpret.js`（116,931 字节）、`data/knowledge.js`（7,912,512 字节）与源码逐字节一致，JS 语法检查通过。
23. **功能测试（1.7.0）**：Chrome（Playwright，`http://127.0.0.1:8080` 加载内置 `assets/web`）注入真实测试双盘（1971-11-04 21:20 上海，黄道今宿盘 + 赤道恒星盘，流年 2026-12-17）并拦截 `/api/compute`。结果：①星盘流年：关闭流年时 `viewBox=0 0 1000 1000`、无流年节点、图例隐藏；勾选流年后现代盘/传统盘均生成 11 个外圈流年星（`viewBox=-92 -92 1184 1184`，现代盘落点半径 487、传统盘 509，均在外圈之外），角度与 `135-lon` 黄经方位误差 ≤0.01°，标签全部位于视口内且无重叠，图例显示「流年星（外圈）」；420px 视口无横向溢出；截图见 `screenshots/chrome-v1.7-now-desktop.png`、`chrome-v1.7-now-classic.png`、`chrome-v1.7-now-mobile.png`。②知识库搜索按钮：输入「洞微大限」后在同一事件循环内点击 `#dbSearch` 立即得到 12 条结果（首条 `05-1 洞微大限`）并聚焦输入框；点「清空」隐藏结果卡并恢复纲要浏览。③AI：模型下拉含 `deepseek-chat / deepseek-flash / deepseek-reasoner`；选 `deepseek-flash` 后请求体 `model=deepseek-flash`、`temperature=0.1`、`stream=true`，选择持久化；`deepseek-reasoner` 请求体省略 `temperature`；知识库节录 26 条 28,379 字，全部显示命中依据，按所问「婚姻、事业、流年」排序靠前为 07-5（事业）、07-2（婚姻）、05-4（流年）等；提示词含「知识库检索依据」与「行限流年（据双盘）」及细目引文，总长 44,918 字；`MoiraInterpret.selfCheck()` 72/72 通过；原有浏览器流式/原生桥 mock 测试全部通过，无 JS 报错。
24. **APK 静态检查（1.7.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 9 / versionName 1.7.0、minSdk 26 / targetSdk 34、含 INTERNET 权限；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,548,280 字节，sha256 `80a93656db36fd401db92b546c6bb58053f1ccdce9f6d54e6ae24c33bc0eaaf7`，md5 `057ebac1326bde0404b2d2175fb1c84e`；APK 内 `assets/web/app.html`（24,124 字节）、`css/app.css`（51,907 字节）、`js/ai.js`（71,315 字节）、`js/app.js`（43,434 字节）、`js/classic.js`（22,099 字节）、`js/db.js`（36,373 字节）、`js/interpret.js`（117,285 字节）、`js/wheel.js`（19,824 字节）、`data/knowledge.js`（7,912,512 字节）与源码逐字节一致，JS 语法检查通过。
25. **AI断课与知识库增强测试（1.8.0）**：Chrome（Playwright，`http://127.0.0.1:8080` 加载内置 `assets/web`）注入真实测试双盘（1971-11-04 21:20 上海，黄道今宿盘 + 赤道恒星盘，流年 2026-12-17）并拦截 `/api/compute`。结果：①模型固定：下拉仅 `deepseek-flash`；预置旧 localStorage `deepseek-chat` 配置载入后界面与内存配置迁移为 `deepseek-flash`，生成后写回 `deepseek-flash`；请求体实测 `model=deepseek-flash`、`max_tokens=393216`、`thinking={type:"enabled"}`、`reasoning_effort="high"`、`stream=true`、`temperature=0.1`。②知识库：节录纳入全部 47 条细目（51,981 字）并新增 8 篇学习笔记/原典补充摘录（6,730 字，笔记与原典兼有），卡片共 55 条（47 细目 + 8 文档）逐条显示命中依据；点击原典摘录成功打开 `#dbOverlay` 文档（标题「星学大成（文渊阁四库全书本·中央编译出版社2015）」）。③提示词：system 1,804 字、user 75,726 字，含「据盘推演」「主动推演」「〔推演·细目 XX-X〕」「不等于不能推算」「【知识库补充摘录」及全部 47 细目、行限流年；已移除旧「一律写资料未载」「未载处写资料未载」「最多不超过 1500 字」；保留不编造古籍引文、区分郑氏原断与注家、不作确定性宿命断言等底线。④界面：SSE 流式生成完成显示「生成完成 · deepseek-flash · 思考 high · …」，思考区/正文正常，`〔推演·细目〕`与`〔原典·〕`引文渲染为 `.ai-cite`；`finish_reason=length` 时提示「生成达到 max_tokens 上限」；401 映射正常；原生桥 mock 下流式回调、停止保留、复制、导出 TXT（含 `reasoning_effort=high` 模型说明与免责声明）、清空、清除 Key、非 https 报错均正常；`MoiraInterpret.selfCheck()` 72/72 通过（18/18 细目可定位，47 细目 ●31/○12/✗4、32 文档）；420px 与 1280px 视口 docW=winW 无横向溢出，无 JS pageerror/console error（401 测试的一条网络错误日志除外）；截图见 `screenshots/chrome-v1.8-ai-desktop.png`、`chrome-v1.8-ai-mobile.png`。
26. **APK 静态检查（1.8.0）**：`aapt dump badging` 显示包名 `org.athomeprojects.moira`、versionCode 10 / versionName 1.8.0、minSdk 26 / targetSdk 34、含 INTERNET 权限；`apksigner verify` 通过（APK Signature Scheme v2，同证书 SHA-256 `9b931775…e16d7ce`）；APK 38,551,764 字节，sha256 `fee6b2479f6f4b1f194a499fc93a9a38053d1faf6e8e52562d0ef64e50f9d09b`，md5 `62b589888553f7203ba913b3883a9e74`；APK 内 `assets/web/app.html`（24,513 字节）、`css/app.css`（51,907 字节）、`js/ai.js`（82,046 字节）、`js/app.js`（43,434 字节）、`js/classic.js`（22,099 字节）、`js/db.js`（36,373 字节）、`js/interpret.js`（117,285 字节）、`js/wheel.js`（19,824 字节）、`data/knowledge.js`（7,912,512 字节）与源码逐字节一致，JS 语法检查通过；`MoiraBridge.java` 版本号/User-Agent 已更新为 1.8.0，DeepSeek 读取超时设为 900000ms（15 分钟）。
27. **说明**：模拟器采用纯软件 TCG，运行很慢（不反映真机性能）。真机性能会明显更好；若遇到问题可抓取 `adb logcat -s MoiraApp MoiraBridge MoiraAssetCopier` 定位。

## 许可与致谢

- 排盘内核：Moira（Copyright 2004-2015 At Home Projects）及 `moira-modern`（https://github.com/wrz1911/moira-modern），GPL-2.0。
- 星历：Swiss Ephemeris（Astrodienst），见 `assets/web/licenses/SEPL_license.txt`、`assets/data/ephe/license.txt`。
- 本项目源码随包提供，遵循 GPL-2.0；许可证全文见 `assets/web/licenses/`。
