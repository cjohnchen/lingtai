#!/usr/bin/env bash
# 构建星海琼林 Windows x64 便携版（在 Linux 上交叉打包，含 Temurin JRE 与 launch4j exe）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WIN="$ROOT/windows"
VERSION="${VERSION:-1.17.2}"
JRE_URL="https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/OpenJDK21U-jre_x64_windows_hotspot_21.0.13.1_2.zip"
JRE_NAME="OpenJDK21U-jre_x64_windows_hotspot_21.0.13.1_2.zip"
JRE_DIR_NAME="jdk-21.0.13.1+2-jre"
L4J_URL="https://downloads.sourceforge.net/project/launch4j/launch4j-3/3.50/launch4j-3.50-linux-x64.tgz"
L4J_NAME="launch4j-3.50-linux-x64.tgz"
SWT_URL="https://repo1.maven.org/maven2/org/eclipse/platform/org.eclipse.swt.win32.win32.x86_64/3.126.0/org.eclipse.swt.win32.win32.x86_64-3.126.0.jar"
SWT_NAME="org.eclipse.swt.win32.win32.x86_64-3.126.0.jar"
SWT_SHA256="72039b5a1552923783770f714f5ff982486ecbb48c95b0325881bce3691d5655"

CACHE="${XINGHAI_CACHE:-$WIN/.cache}"
BUILD="$WIN/build"
DIST="$WIN/dist"
PKG="$BUILD/pkg/XinghaiQionglin"
ZIPNAME="xinghai-qionglin-${VERSION}-windows-x64.zip"

mkdir -p "$CACHE" "$BUILD" "$DIST"

fetch() {
  local url="$1" dest="$2"
  if [ ! -s "$dest" ]; then
    echo "下载 $url"
    curl -fL --retry 3 --connect-timeout 20 -o "$dest.part" "$url"
    mv "$dest.part" "$dest"
  fi
}

# ---------- 1. 工具与运行时 ----------
JRE_ZIP="$CACHE/$JRE_NAME"
fetch "$JRE_URL" "$JRE_ZIP"
if fetch "${JRE_URL}.sha256.txt" "$JRE_ZIP.sha256.txt" 2>/dev/null; then
  EXPECT="$(awk '{print $1}' "$JRE_ZIP.sha256.txt" | head -n1)"
  ACTUAL="$(sha256sum "$JRE_ZIP" | awk '{print $1}')"
  if [ -n "$EXPECT" ] && [ "$EXPECT" != "$ACTUAL" ]; then
    echo "JRE 校验失败：期望 $EXPECT 实际 $ACTUAL" >&2
    exit 1
  fi
fi

L4J_TGZ="$CACHE/$L4J_NAME"
fetch "$L4J_URL" "$L4J_TGZ"
L4J_HOME="$CACHE/launch4j"
if [ ! -f "$L4J_HOME/launch4j.jar" ]; then
  rm -rf "$CACHE/l4j-extract"
  mkdir -p "$CACHE/l4j-extract"
  tar xzf "$L4J_TGZ" -C "$CACHE/l4j-extract"
  rm -rf "$L4J_HOME"
  mv "$CACHE/l4j-extract/launch4j" "$L4J_HOME"
  rm -rf "$CACHE/l4j-extract"
fi

# SWT 内嵌浏览器（Windows Edge / WebView2）
SWT_JAR="$CACHE/$SWT_NAME"
fetch "$SWT_URL" "$SWT_JAR"
ACTUAL_SWT="$(sha256sum "$SWT_JAR" | awk '{print $1}')"
if [ "$ACTUAL_SWT" != "$SWT_SHA256" ]; then
  echo "SWT 校验失败：期望 $SWT_SHA256 实际 $ACTUAL_SWT" >&2
  exit 1
fi

# ---------- 2. 编译 Java ----------
rm -rf "$BUILD"
mkdir -p "$BUILD/classes" "$BUILD/jar-res" "$PKG/app" "$PKG/web" "$PKG/data" "$PKG/runtime" "$PKG/licenses"

SRC="$ROOT/app/src/main/java/org/athomeprojects"
find "$SRC/base" "$SRC/compat" "$SRC/swisseph" "$WIN/src" -name '*.java' > "$BUILD/sources.txt"
printf '%s\n' \
  "$SRC/android/ChartEngine.java" \
  "$SRC/android/Json.java" \
  "$SRC/android/MoiraIO.java" >> "$BUILD/sources.txt"
javac --release 17 -encoding UTF-8 -cp "$SWT_JAR" -d "$BUILD/classes" @"$BUILD/sources.txt"
cp "$SWT_JAR" "$PKG/app/swt.jar"
cp "$WIN/assets/xinghai-icon.png" "$BUILD/jar-res/xinghai-icon.png"
cat > "$BUILD/MANIFEST.MF" <<'EOF'
Manifest-Version: 1.0
Main-Class: org.athomeprojects.desktop.DesktopMain
Class-Path: swt.jar

EOF
jar --create --file "$BUILD/moira-desktop.jar" \
  --manifest "$BUILD/MANIFEST.MF" \
  -C "$BUILD/classes" . -C "$BUILD/jar-res" xinghai-icon.png
cp "$BUILD/moira-desktop.jar" "$PKG/app/"

# ---------- 3. Web 前端（与 Android 版同一份 assets/web，附加 desktop.js） ----------
cp -r "$ROOT/app/src/main/assets/web/." "$PKG/web/"
cp "$WIN/web/desktop.js" "$PKG/web/js/desktop.js"
python3 - "$PKG/web/app.html" <<'PY'
import sys
p = sys.argv[1]
s = open(p, 'r', encoding='utf-8').read()
tag = '<script src="js/app.js"></script>'
if 'js/desktop.js' not in s:
    if tag not in s:
        raise SystemExit('app.html 中找不到 js/app.js 脚本标签')
    s = s.replace(tag, '  <script src="js/desktop.js"></script>\n  ' + tag, 1)
    open(p, 'w', encoding='utf-8').write(s)
PY

# ---------- 4. 引擎数据与文档 ----------
cp -r "$ROOT/app/src/main/assets/data/." "$PKG/data/"
cp "$ROOT/LICENSE" "$PKG/licenses/GPL-2.0.txt"
cp "$PKG/web/licenses/"* "$PKG/licenses/"
printf '\xEF\xBB\xBF' | cat - "$WIN/package/使用说明.txt" > "$PKG/使用说明.txt.tmp"
mv "$PKG/使用说明.txt.tmp" "$PKG/使用说明.txt"
cp "$WIN/package/启动星海琼林.bat" "$PKG/"
cp "$WIN/package/退出星海琼林.bat" "$PKG/"

# ---------- 5. 内置 Windows JRE ----------
JRE_EXTRACT="$BUILD/jre"
mkdir -p "$JRE_EXTRACT"
unzip -q "$JRE_ZIP" -d "$JRE_EXTRACT"
cp -r "$JRE_EXTRACT/$JRE_DIR_NAME/." "$PKG/runtime/"

# ---------- 6. 生成 exe（launch4j） ----------
cat > "$PKG/launch4j.xml" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<launch4jConfig>
  <dontWrapJar>true</dontWrapJar>
  <headerType>gui</headerType>
  <jar>app\\moira-desktop.jar</jar>
  <outfile>XinghaiQionglin.exe</outfile>
  <errTitle>星海琼林</errTitle>
  <chdir>.</chdir>
  <priority>normal</priority>
  <stayAlive>false</stayAlive>
  <restartOnCrash>false</restartOnCrash>
  <icon>$WIN/assets/xinghai.ico</icon>
  <jre>
    <path>runtime</path>
    <requiresJdk>false</requiresJdk>
    <requires64Bit>true</requires64Bit>
    <minVersion>21</minVersion>
    <initialHeapSize>96</initialHeapSize>
    <maxHeapSize>768</maxHeapSize>
    <opt>-Dfile.encoding=UTF-8</opt>
  </jre>
  <versionInfo>
    <fileVersion>${VERSION}.0</fileVersion>
    <txtFileVersion>${VERSION}</txtFileVersion>
    <fileDescription>星海琼林 · 七政四余排盘（Windows 版）</fileDescription>
    <copyright>Copyright (c) 2026 星海琼林; Moira GPL-2.0</copyright>
    <productVersion>${VERSION}.0</productVersion>
    <txtProductVersion>${VERSION}</txtProductVersion>
    <productName>星海琼林</productName>
    <companyName>星海琼林</companyName>
    <internalName>XinghaiQionglin</internalName>
    <originalFilename>XinghaiQionglin.exe</originalFilename>
  </versionInfo>
</launch4jConfig>
EOF
(cd "$L4J_HOME" && java -Djava.awt.headless=true -jar "$L4J_HOME/launch4j.jar" "$PKG/launch4j.xml")
rm -f "$PKG/launch4j.xml"
test -s "$PKG/XinghaiQionglin.exe"

# ---------- 7. 压缩 ----------
rm -f "$DIST/$ZIPNAME"
(cd "$BUILD/pkg" && zip -q -r -6 "$DIST/$ZIPNAME" XinghaiQionglin)

echo "构建完成：$DIST/$ZIPNAME"
ls -l "$DIST/$ZIPNAME"
sha256sum "$DIST/$ZIPNAME"
md5sum "$DIST/$ZIPNAME"
