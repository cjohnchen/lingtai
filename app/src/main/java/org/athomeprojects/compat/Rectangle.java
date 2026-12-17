package org.athomeprojects.compat;

/** Minimal geometry shim replacing java.awt.Rectangle for the Android port. */
public class Rectangle {
    public int x;
    public int y;
    public int width;
    public int height;

    public Rectangle() {
        this(0, 0, 0, 0);
    }

    public Rectangle(int x, int y, int width, int height) {
        this.x = x;
        this.y = y;
        this.width = width;
        this.height = height;
    }

    public boolean intersects(Rectangle r) {
        return r.width > 0 && r.height > 0 && width > 0 && height > 0
                && x < r.x + r.width && x + width > r.x
                && y < r.y + r.height && y + height > r.y;
    }
}
