//
// Android port: headless stub of Moira's DrawAWT.
// The offline APK computes charts and renders the wheel in JavaScript; none of
// the AWT drawing methods below are invoked.  They only exist so the original
// ChartData source compiles unchanged apart from its geometry types.
//
package org.athomeprojects.base;

import java.util.LinkedList;

import org.athomeprojects.compat.AffineTransform;
import org.athomeprojects.compat.Graphics2D;
import org.athomeprojects.compat.Point;
import org.athomeprojects.compat.Polygon;

public class DrawAWT {
    public static final int LINE = 0;
    public static final int DASH = 1;
    public static final int SPARSE_DASH = 2;
    public static final int DENSE_DASH = 3;
    public static final int DOT_DASH = 4;
    public static final int DOT = 5;

    private final AffineTransform transform = new AffineTransform();
    private AffineTransform saved;
    private double angle;

    public DrawAWT() {
    }

    public void setRegionFontBoost(int n) {
    }

    public void setWuxingColor(boolean b) {
    }

    public void translate(int x, int y) {
    }

    public void rotate(double rad) {
        angle += rad;
    }

    public AffineTransform getTransform() {
        return transform;
    }

    public void saveTransform() {
        saved = transform;
    }

    public void restoreTransform() {
    }

    public void setTransform(AffineTransform t) {
    }

    public double getAngle() {
        return angle;
    }

    public void setColor(int color) {
    }

    public void setColor() {
    }

    public void pushSetColor(int color) {
    }

    public void popSetColor() {
    }

    public int getColor(String key, boolean bw) {
        return 0;
    }

    public int getBgColor(String key, boolean bw) {
        return 0;
    }

    public static void setFillColor(Graphics2D g2d, String key, boolean bw) {
    }

    public void setForeground(int color) {
    }

    public void setForeground() {
    }

    public void setBackground(int color) {
    }

    public void setBackground() {
    }

    public void setRingColor(int type, int[] a, int[] b) {
    }

    public void setSpecialStringColor(int[] colors, String[] keys) {
    }

    public void drawRotatedStringHoriz(int x, int y, String str) {
    }

    public int getFontWidth() {
        return 0;
    }

    public int drawRotatedStringVert(int x, int y, String str, boolean b) {
        return 0;
    }

    public int drawRotatedStringVert(int x, int y, String str) {
        return 0;
    }

    public void drawRotatedSign(int x, int y, boolean b) {
    }

    public void drawString(String str, int x, int y) {
    }

    public int stringWidth(String str) {
        return 0;
    }

    public double[] setFittedFont(int a, int b, int c, boolean d, boolean e) {
        return new double[2];
    }

    public double radianInWidth(int w) {
        return 0;
    }

    public double degreeInWidth(int w) {
        return 0;
    }

    public double degreeInWidth(String s, int w) {
        return 0;
    }

    public void initFontMetric(int size) {
    }

    public double degreeInWidth(String a, String b) {
        return 0;
    }

    public int getFontHeight() {
        return 0;
    }

    public void init(Graphics2D g2d, int scaler, String prefix, boolean rotate,
            boolean vert) {
    }

    public void reset() {
    }

    public void drawRect(int x, int y, int w, int h) {
    }

    public void fillRect(int x, int y, int w, int h) {
    }

    public void drawCircle(int r) {
    }

    public void drawDiamond(int r) {
    }

    public void drawDashCircle(int style, int r) {
    }

    public void fillCircle(int x, int y, int rx, int ry) {
    }

    public void drawLine(int x1, int y1, int x2, int y2) {
    }

    public void drawDashLine(int style, int x1, int y1, int x2, int y2) {
    }

    public void drawWideLine(int w, int x1, int y1, int x2, int y2) {
    }

    public void paintFillArc(int x, int y, int r, double start, double extend) {
    }

    public void fillArc(int x, int y, double start, double extend) {
    }

    public Point drawAlignStringVert(String str, int x, int y, boolean a,
            boolean b) {
        return new Point();
    }

    public void drawLargeBoldStringHoriz(String str, int x, int y, boolean b) {
    }

    public Point drawStyledStringHoriz(String str, int x, int y, int style,
            boolean b) {
        return new Point();
    }

    public Point drawAlignStringHoriz(String str, int x, int y, String Str2,
            int[] colors, boolean b) {
        return new Point();
    }

    public void setFontSizeOverride(int size) {
    }

    public Point drawStringHoriz(String str, int x, int y, boolean a, boolean b) {
        return new Point();
    }

    public Point drawLargeStringHoriz(String str, int x, int y, boolean a,
            boolean b) {
        return new Point();
    }

    public Point drawSizeStringHoriz(String str, String str2, int x, int y,
            boolean a, boolean b) {
        return new Point();
    }

    public void frameTable(int type, int x, int y, int w, int h,
            LinkedList col1, LinkedList col2) {
    }

    public static void resetFontTable() {
    }
}
