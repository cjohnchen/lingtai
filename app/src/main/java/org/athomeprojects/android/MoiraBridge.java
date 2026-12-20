package org.athomeprojects.android;

import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Log;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLDecoder;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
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
    private final ConcurrentHashMap<String, DeepSeekCall> deepseekCalls = new ConcurrentHashMap<>();
    private volatile ChartEngine engine;
    private volatile Throwable initError;
    private volatile boolean started;
    private volatile WebView webView;

    public MoiraBridge(Context context) {
        appContext = context.getApplicationContext();
    }

    /** Attach the WebView used for asynchronous AI callbacks (called on the UI thread). */
    public void attachWebView(WebView view) {
        webView = view;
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
        res.put("app", "星海琼林");
        res.put("version", "1.17.2");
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
                String sub = Environment.DIRECTORY_DOWNLOADS + "/XinghaiQionglin";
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
                saved = "下载/XinghaiQionglin/" + name;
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

    // ---------- DeepSeek streaming bridge ----------

    private static final class DeepSeekCall {
        volatile boolean cancelled;
        volatile HttpURLConnection conn;

        void cancel() {
            cancelled = true;
            HttpURLConnection c = conn;
            if (c != null) {
                try {
                    c.disconnect();
                } catch (Throwable ignored) {
                }
            }
        }
    }

    private static void evalJavaScript(final WebView view, final String script) {
        if (view == null)
            return;
        view.post(new Runnable() {
            @Override
            public void run() {
                try {
                    view.evaluateJavascript(script, null);
                } catch (Throwable ignored) {
                }
            }
        });
    }

    private void emitDelta(String requestId, String kind, String text) {
        String js = "window.MoiraAI&&window.MoiraAI.onDelta(" +
                Json.stringify(requestId) + "," + Json.stringify(kind) + "," + Json.stringify(text) + ");";
        evalJavaScript(webView, js);
    }

    private void emitDone(String requestId, String reason) {
        String js = "window.MoiraAI&&window.MoiraAI.onDone(" +
                Json.stringify(requestId) + "," + Json.stringify(reason == null ? "stop" : reason) + ");";
        evalJavaScript(webView, js);
    }

    private void emitError(String requestId, String message) {
        String js = "window.MoiraAI&&window.MoiraAI.onError(" +
                Json.stringify(requestId) + "," + Json.stringify(message == null ? "未知错误" : message) + ");";
        evalJavaScript(webView, js);
    }

    private static String readText(InputStream in, int limit) {
        if (in == null)
            return "";
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[4096];
            int n, total = 0;
            while ((n = in.read(buf)) > 0) {
                if (total + n > limit)
                    n = limit - total;
                if (n <= 0)
                    break;
                out.write(buf, 0, n);
                total += n;
                if (total >= limit)
                    break;
            }
            return out.toString("UTF-8");
        } catch (Throwable t) {
            return "";
        } finally {
            try {
                in.close();
            } catch (Throwable ignored) {
            }
        }
    }

    private static String apiErrorText(String body) {
        if (body == null)
            return "";
        String raw = body.trim();
        try {
            JSONObject j = new JSONObject(raw);
            JSONObject err = j.optJSONObject("error");
            if (err != null) {
                String msg = err.optString("message", "");
                if (!msg.trim().isEmpty())
                    return msg.trim();
            }
            String msg = j.optString("message", "");
            if (!msg.trim().isEmpty())
                return msg.trim();
        } catch (Throwable ignored) {
        }
        return raw.length() > 400 ? raw.substring(0, 400) : raw;
    }

    private static String extractErrorFromChunk(JSONObject chunk) {
        JSONObject err = chunk.optJSONObject("error");
        if (err == null)
            return "";
        String msg = err.optString("message", "");
        return msg.trim().isEmpty() ? "DeepSeek 返回错误" : msg.trim();
    }

    private void runDeepSeek(String requestId, String urlStr, String apiKey, String body, DeepSeekCall call) {
        HttpURLConnection conn = null;
        try {
            if (call.cancelled) {
                emitDone(requestId, "cancelled");
                return;
            }
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            call.conn = conn;
            conn.setConnectTimeout(20000);
            conn.setReadTimeout(900000);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setDoInput(true);
            conn.setRequestProperty("Authorization", "Bearer " + apiKey);
            conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
            conn.setRequestProperty("Accept", "text/event-stream");
            conn.setRequestProperty("User-Agent", "XinghaiQionglin/1.17.2 (Android)");
            byte[] bytes = body.getBytes("UTF-8");
            conn.setFixedLengthStreamingMode(bytes.length);
            OutputStream out = conn.getOutputStream();
            try {
                out.write(bytes);
            } finally {
                out.close();
            }
            if (call.cancelled) {
                emitDone(requestId, "cancelled");
                return;
            }
            int code = conn.getResponseCode();
            if (code < 200 || code >= 300) {
                String errBody = readText(conn.getErrorStream(), 8000);
                if (call.cancelled) {
                    emitDone(requestId, "cancelled");
                    return;
                }
                String msg = apiErrorText(errBody);
                emitError(requestId, "DeepSeek HTTP " + code + (msg.isEmpty() ? "" : "：" + msg));
                return;
            }
            String finishReason = "stop";
            BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), "UTF-8"));
            String line;
            while ((line = br.readLine()) != null) {
                if (call.cancelled) {
                    emitDone(requestId, "cancelled");
                    return;
                }
                if (!line.startsWith("data:"))
                    continue;
                String data = line.substring(5).trim();
                if (data.isEmpty())
                    continue;
                if ("[DONE]".equals(data))
                    break;
                try {
                    JSONObject chunk = new JSONObject(data);
                    if (chunk.has("error")) {
                        emitError(requestId, extractErrorFromChunk(chunk));
                        return;
                    }
                    JSONArray choices = chunk.optJSONArray("choices");
                    if (choices == null || choices.length() == 0)
                        continue;
                    JSONObject choice = choices.optJSONObject(0);
                    if (choice == null)
                        continue;
                    JSONObject delta = choice.optJSONObject("delta");
                    if (delta != null) {
                        if (!delta.isNull("reasoning_content")) {
                            String r = delta.optString("reasoning_content", "");
                            if (!r.isEmpty())
                                emitDelta(requestId, "reasoning", r);
                        }
                        if (!delta.isNull("content")) {
                            String c = delta.optString("content", "");
                            if (!c.isEmpty())
                                emitDelta(requestId, "content", c);
                        }
                    }
                    String fr = choice.optString("finish_reason", "");
                    if (!fr.isEmpty() && !"null".equals(fr))
                        finishReason = fr;
                } catch (JSONException ignored) {
                }
            }
            if (call.cancelled)
                emitDone(requestId, "cancelled");
            else
                emitDone(requestId, finishReason);
        } catch (Throwable t) {
            if (call.cancelled)
                emitDone(requestId, "cancelled");
            else
                emitError(requestId, messageOf(t));
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Throwable ignored) {
                }
            }
            deepseekCalls.remove(requestId, call);
        }
    }

    /**
     * Start a streaming DeepSeek chat completion on a background thread.
     * Returns {"ok":true} immediately; streamed chunks arrive through
     * window.MoiraAI.onDelta(requestId, kind, text),
     * window.MoiraAI.onDone(requestId, finishReason) and
     * window.MoiraAI.onError(requestId, message).
     */
    @JavascriptInterface
    public String deepseekStart(String requestId, String urlStr, String apiKey, String body) {
        Map<String, Object> res = new LinkedHashMap<>();
        try {
            if (requestId == null || requestId.trim().isEmpty())
                throw new IllegalArgumentException("requestId 不能为空");
            if (apiKey == null || apiKey.trim().isEmpty())
                throw new IllegalArgumentException("请先填写 DeepSeek API Key");
            if (urlStr == null || urlStr.trim().isEmpty())
                throw new IllegalArgumentException("API 地址不能为空");
            URL url = new URL(urlStr.trim());
            if (!"https".equalsIgnoreCase(url.getProtocol()))
                throw new IllegalArgumentException("API 地址必须使用 https");
            if (url.getHost() == null || url.getHost().isEmpty())
                throw new IllegalArgumentException("API 地址无效");
            if (body == null || body.trim().isEmpty())
                throw new IllegalArgumentException("请求内容为空");
            DeepSeekCall call = new DeepSeekCall();
            DeepSeekCall old = deepseekCalls.put(requestId, call);
            if (old != null)
                old.cancel();
            Thread thread = new Thread(new Runnable() {
                @Override
                public void run() {
                    runDeepSeek(requestId, url.toString(), apiKey.trim(), body, call);
                }
            }, "moira-deepseek");
            thread.setDaemon(true);
            thread.setPriority(Thread.NORM_PRIORITY - 1);
            thread.start();
            res.put("ok", true);
        } catch (Throwable t) {
            Log.w(TAG, "deepseekStart failed", t);
            res.put("ok", false);
            res.put("error", messageOf(t));
        }
        return Json.stringify(res);
    }

    @JavascriptInterface
    public void deepseekCancel(String requestId) {
        if (requestId == null)
            return;
        DeepSeekCall call = deepseekCalls.get(requestId);
        if (call != null)
            call.cancel();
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
