//
// Moira - A Chinese Astrology Charting Program
// Copyright (C) 2004-2015 At Home Projects
//
// Android port: stripped-down headless BaseTab. The original class wrapped a
// Swing JTextArea and AWT printing; the offline APK only needs the no-op text
// sink used while ChartData computes its textual report.
//
package org.athomeprojects.base;

abstract public class BaseTab {
    protected final String EOL = "\r\n";

    public void clear() {
    }

    public void setWrapMode(boolean set) {
    }

    public void append(String str) {
    }

    public void appendLine(String str) {
    }

    public void appendLine() {
    }

    public void setName(String name, boolean sex, boolean replace) {
    }

    public void setName(String name, boolean replace) {
    }

    public void replace(String src, String dst) {
    }

    public void applyAutoStyle() {
    }
}
