package org.athomeprojects.android;

import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Log;
import android.webkit.JavascriptInterface;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.net.URLDecoder;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * JavaScript bridge exposed to the WebView as window.AndroidMoira.
 * All methods are synchronous from JS and return JSON strings, mirroring the
 * former /api/* endpoints of the desktop web build.
 */
public class MoiraBridge {
    private static final String TAG = "MoiraBridge";
    private static final String DATA_VERSION = "1";

    private final Context appContext;
    private final CountDownLatch ready = new CountDownLatch(1);
    private volatile ChartEngine engine;
    private volatile Throwable initError;
    private volatile boolean started;

    public MoiraBridge(Context context) {
        appContext = context.getApplicationContext();
    }

    public void start() {
        if (started)
            return;
        started = true;
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    File dataDir = new File(appContext.getFilesDir(), "moira-data");
                    AssetCopier.copyIfNeeded(appContext, "data", dataDir, DATA_VERSION);
                    ChartEngine e = new ChartEngine();
                    e.init(dataDir.getAbsolutePath());
                    engine = e;
                    Log.i(TAG, "Moira engine ready at " + dataDir);
                } catch (Throwable t) {
                    initError = t;
                    Log.e(TAG, "Moira engine init failed", t);
                } finally {
                    ready.countDown();
                }
            }
        }, "moira-engine-init");
        t.setPriority(Thread.NORM_PRIORITY - 1);
        t.start();
    }

    private ChartEngine awaitEngine() throws Exception {
        if (!ready.await(240, TimeUnit.SECONDS))
            throw new IllegalStateException("本地引擎初始化超时");
        if (initError != null) {
            Throwable t = initError;
            throw new IllegalStateException("本地引擎初始化失败: " + t);
        }
        if (engine == null)
            throw new IllegalStateException("本地引擎未就绪");
        return engine;
    }

    private static String errorJson(String msg) {
        Map<String, Object> err = new LinkedHashMap<>();
        err.put("ok", false);
        err.put("error", msg == null ? "未知错误" : msg);
        return Json.stringify(err);
    }

    private static String messageOf(Throwable t) {
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty())
            m = t.getClass().getSimpleName();
        return m;
    }

    @JavascriptInterface
    public String compute(String formBody) {
        try {
            ChartEngine e = awaitEngine();
            Map<String, String> p = parseForm(formBody);
            Map<String, Object> res = e.compute(p);
            return Json.stringify(res);
        } catch (Throwable t) {
            Log.w(TAG, "compute failed", t);
            return errorJson(messageOf(t));
        }
    }

    @JavascriptInterface
    public String cities(String q, String limitStr) {
        try {
            ChartEngine e = awaitEngine();
            int limit = 12;
            try {
                limit = Integer.parseInt(limitStr.trim());
            } catch (Exception ignored) {
            }
            if (limit <= 0)
                limit = 12;
            if (limit > 50)
                limit = 50;
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("ok", true);
            res.put("cities", e.searchCities(q, limit));
            return Json.stringify(res);
        } catch (Throwable t) {
            return errorJson(messageOf(t));
        }
    }

    @JavascriptInterface
    public String zones() {
        try {
            ChartEngine e = awaitEngine();
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("ok", true);
            res.put("zones", e.getZones());
            return Json.stringify(res);
        } catch (Throwable t) {
            return errorJson(messageOf(t));
        }
    }

    @JavascriptInterface
    public String info() {
        Map<String, Object> res = new LinkedHashMap<>();
        res.put("ok", true);
        res.put("app", "灵台星海 离线版");
        res.put("version", "1.1.0");
        res.put("offline", true);
        return Json.stringify(res);
    }

    @JavascriptInterface
    public String exportFile(String fileName, String mime, String content) {
        Map<String, Object> res = new LinkedHashMap<>();
        try {
            String name = sanitizeName(fileName);
            String type = (mime == null || mime.trim().isEmpty())
                    ? "application/octet-stream" : mime.trim();
            byte[] bytes = (content == null ? "" : content).getBytes("UTF-8");
            String saved;
            if (Build.VERSION.SDK_INT >= 29) {
                String sub = Environment.DIRECTORY_DOWNLOADS + "/LingtaiXinghai";
                ContentValues cv = new ContentValues();
                cv.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                cv.put(MediaStore.MediaColumns.MIME_TYPE, type);
                cv.put(MediaStore.MediaColumns.RELATIVE_PATH, sub);
                Uri uri = appContext.getContentResolver().insert(
                        MediaStore.Downloads.EXTERNAL_CONTENT_URI, cv);
                if (uri == null)
                    throw new IllegalStateException("无法写入下载目录");
                OutputStream out = appContext.getContentResolver().openOutputStream(uri);
                if (out == null)
                    throw new IllegalStateException("无法打开输出文件");
                try {
                    out.write(bytes);
                } finally {
                    out.close();
                }
                saved = "下载/LingtaiXinghai/" + name;
            } else {
                File dir = appContext.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (dir == null)
                    dir = new File(appContext.getFilesDir(), "exports");
                if (!dir.exists() && !dir.mkdirs())
                    throw new IllegalStateException("无法创建导出目录");
                File f = new File(dir, name);
                FileOutputStream out = new FileOutputStream(f);
                try {
                    out.write(bytes);
                } finally {
                    out.close();
                }
                saved = f.getAbsolutePath();
            }
            res.put("ok", true);
            res.put("saved", saved);
            res.put("name", name);
            return Json.stringify(res);
        } catch (Throwable t) {
            Log.w(TAG, "exportFile failed", t);
            res.clear();
            res.put("ok", false);
            res.put("error", messageOf(t));
            return Json.stringify(res);
        }
    }

    private static String sanitizeName(String fileName) {
        String n = fileName == null ? "" : fileName.trim();
        n = n.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_");
        if (n.isEmpty() || n.equals(".") || n.equals(".."))
            n = "moira-export.txt";
        if (n.length() > 80)
            n = n.substring(n.length() - 80);
        return n;
    }

    private static Map<String, String> parseForm(String body) throws Exception {
        Map<String, String> p = new LinkedHashMap<>();
        if (body == null || body.isEmpty())
            return p;
        String[] pairs = body.split("&");
        for (String pair : pairs) {
            if (pair.isEmpty())
                continue;
            int i = pair.indexOf('=');
            String k, v;
            if (i < 0) {
                k = pair;
                v = "";
            } else {
                k = pair.substring(0, i);
                v = pair.substring(i + 1);
            }
            p.put(URLDecoder.decode(k, "UTF-8"), URLDecoder.decode(v, "UTF-8"));
        }
        return p;
    }
}
