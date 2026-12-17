package org.athomeprojects.android;

import android.content.Context;
import android.content.res.AssetManager;
import android.util.Log;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/** Copies packaged engine data from APK assets into private storage. */
final class AssetCopier {
    private static final String TAG = "MoiraAssetCopier";

    private AssetCopier() {
    }

    static void copyIfNeeded(Context ctx, String assetDir, File destDir,
            String version) throws IOException {
        File marker = new File(destDir, ".data-version");
        if (marker.isFile() && destDir.isDirectory()) {
            String cur = readMarker(marker);
            if (version.equals(cur))
                return;
        }
        Log.i(TAG, "Copying engine data assets to " + destDir);
        if (!destDir.exists() && !destDir.mkdirs())
            throw new IOException("cannot create " + destDir);
        copyDir(ctx.getAssets(), assetDir, destDir);
        FileOutputStream out = new FileOutputStream(marker);
        try {
            out.write(version.getBytes("UTF-8"));
        } finally {
            out.close();
        }
    }

    private static String readMarker(File marker) {
        try {
            InputStream in = new java.io.FileInputStream(marker);
            try {
                byte[] buf = new byte[64];
                int n = in.read(buf);
                if (n <= 0)
                    return "";
                return new String(buf, 0, n, "UTF-8");
            } finally {
                in.close();
            }
        } catch (Exception e) {
            return "";
        }
    }

    private static void copyDir(AssetManager am, String path, File dest)
            throws IOException {
        String[] children = am.list(path);
        if (children == null)
            return;
        if (children.length == 0) {
            // A file (AssetManager.list returns empty for regular files).
            copyFile(am, path, dest);
            return;
        }
        if (!dest.exists() && !dest.mkdirs())
            throw new IOException("cannot create " + dest);
        for (String name : children) {
            String childPath = path + "/" + name;
            String[] sub = am.list(childPath);
            if (sub != null && sub.length > 0) {
                copyDir(am, childPath, new File(dest, name));
            } else {
                copyFile(am, childPath, new File(dest, name));
            }
        }
    }

    private static void copyFile(AssetManager am, String assetPath, File dest)
            throws IOException {
        File parent = dest.getParentFile();
        if (parent != null && !parent.exists())
            parent.mkdirs();
        InputStream in = am.open(assetPath, AssetManager.ACCESS_STREAMING);
        OutputStream out = new FileOutputStream(dest);
        try {
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) >= 0) {
                out.write(buf, 0, n);
            }
        } finally {
            try {
                out.close();
            } finally {
                in.close();
            }
        }
    }
}
