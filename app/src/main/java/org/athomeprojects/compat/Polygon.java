package org.athomeprojects.compat;

/** Minimal polygon shim replacing java.awt.Polygon (used only by drawing code). */
public class Polygon {
    private int[] xpoints = new int[8];
    private int[] ypoints = new int[8];
    private int npoints = 0;

    public void addPoint(int x, int y) {
        if (npoints == xpoints.length) {
            int[] nx = new int[npoints * 2];
            int[] ny = new int[npoints * 2];
            System.arraycopy(xpoints, 0, nx, 0, npoints);
            System.arraycopy(ypoints, 0, ny, 0, npoints);
            xpoints = nx;
            ypoints = ny;
        }
        xpoints[npoints] = x;
        ypoints[npoints] = y;
        npoints++;
    }

    public boolean contains(int x, int y) {
        if (npoints < 3)
            return false;
        boolean inside = false;
        for (int i = 0, j = npoints - 1; i < npoints; j = i++) {
            if (((ypoints[i] > y) != (ypoints[j] > y))
                    && (x < (xpoints[j] - xpoints[i]) * (y - ypoints[i])
                            / (double) (ypoints[j] - ypoints[i]) + xpoints[i]))
                inside = !inside;
        }
        return inside;
    }
}
