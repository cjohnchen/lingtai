package org.athomeprojects.desktop;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import org.athomeprojects.android.ChartEngine;
import org.athomeprojects.android.Json;

import javax.net.ssl.HttpsURLConnection;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Local HTTP server for the Windows desktop build: serves the bundled web UI
 * (same frontend as the Android app) plus the chart/city/time-zone APIs and a
 * streaming DeepSeek proxy (the frontend's browser fallback calls
 * https://api.deepseek.com directly, which browsers block by CORS).
 */
public final class WebServer {
    private static final int MAX_FORM_BODY = 256 * 1024;
    private static final int MAX_AI_BODY = 16 * 1024 * 1024;
    private static final int MAX_AI_ERROR = 2 * 1024 * 1024;
    private static final int MAX_SAVE_BODY = 32 * 1024 * 1024;
    private static final int AI_CONNECT_TIMEOUT = 20000;
    private static final int AI_READ_TIMEOUT = 900000;

    private final File webRoot;
    private final ChartEngine engine;
    private final String version;
    private final Runnable onShutdown;
    private final Runnable onActivate;
    private final Object logLock;

    private HttpServer server;
    private ExecutorService executor;

    public WebServer(File webRoot, ChartEngine engine, String version,
            Runnable onShutdown, Runnable onActivate, Object logLock) {
        this.webRoot = webRoot;
        this.engine = engine;
        this.version = version;
        this.onShutdown = onShutdown;
        this.onActivate = onActivate;
        this.logLock = logLock;
    }

    public void start(int port) throws IOException {
        server = HttpServer.create(
                new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port), 0);
        final AtomicInteger seq = new AtomicInteger();
        executor = Executors.newCachedThreadPool(new ThreadFactory() {
            @Override
            public Thread newThread(Runnable r) {
                Thread t = new Thread(r, "xinghai-http-" + seq.incrementAndGet());
                t.setDaemon(false);
                return t;
            }
        });
        server.setExecutor(executor);
        server.createContext("/", this::handle);
        server.start();
    }

    public synchronized void stop() {
        if (server != null) {
            server.stop(0);
            server = null;
        }
        if (executor != null) {
            executor.shutdownNow();
            executor = null;
        }
    }

    private void log(String msg) {
        DesktopMain.log(logLock, msg);
    }

    private void handle(HttpExchange ex) {
        try {
            String path = ex.getRequestURI().getPath();
            String method = ex.getRequestMethod();
            if (path.startsWith("/api/")) {
                handleApi(ex, path, method);
                return;
            }
            if (!"GET".equals(method) && !"HEAD".equals(method)) {
                send(ex, 405, "text/plain; charset=utf-8",
                        "Method Not Allowed".getBytes(StandardCharsets.UTF_8));
                return;
            }
            serveStatic(ex, path, method);
        } catch (Throwable t) {
            log("request failed: " + ex.getRequestURI() + " - " + t);
            try {
                sendJson(ex, 500, "{\"ok\":false,\"error\":"
                        + Json.stringify(messageOf(t)) + "}");
            } catch (Throwable ignored) {
            }
        } finally {
            ex.close();
        }
    }

    private void serveStatic(HttpExchange ex, String path, String method)
            throws IOException {
        String rel = path.equals("/") ? "/index.html"
                : path.equals("/app") ? "/app.html" : path;
        if (rel.contains("..") || rel.contains("\\")) {
            send(ex, 400, "text/plain; charset=utf-8",
                    "bad path".getBytes(StandardCharsets.UTF_8));
            return;
        }
        File root = webRoot.getCanonicalFile();
        File f = new File(root, rel.substring(1)).getCanonicalFile();
        if (!(f.getPath().equals(root.getPath())
                || f.getPath().startsWith(root.getPath() + File.separator))) {
            send(ex, 400, "text/plain; charset=utf-8",
                    "bad path".getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (!f.isFile()) {
            send(ex, 404, "text/plain; charset=utf-8",
                    "Not Found".getBytes(StandardCharsets.UTF_8));
            return;
        }
        byte[] data = Files.readAllBytes(f.toPath());
        ex.getResponseHeaders().set("Cache-Control", "no-cache");
        send(ex, 200, mime(f.getName()), data, method);
    }

    private void handleApi(HttpExchange ex, String path, String method)
            throws Exception {
        if (path.equals("/api/health")) {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("ok", true);
            out.put("app", "xinghai-qionglin");
            out.put("name", DesktopMain.APP_NAME);
            out.put("version", version);
            out.put("platform", "windows");
            sendJson(ex, 200, Json.stringify(out));
            return;
        }
        if (path.equals("/api/cities")) {
            Map<String, String> q = parseQuery(ex.getRequestURI().getRawQuery());
            String query = q.containsKey("q") ? q.get("q") : "";
            int limit = 12;
            try {
                if (q.containsKey("limit"))
                    limit = Integer.parseInt(q.get("limit"));
            } catch (NumberFormatException ignored) {
            }
            if (limit <= 0)
                limit = 12;
            if (limit > 100)
                limit = 100;
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("ok", true);
            out.put("cities", engine.searchCities(query, limit));
            sendJson(ex, 200, Json.stringify(out));
            return;
        }
        if (path.equals("/api/zones")) {
            Map<String, Object> out = new LinkedHashMap<>();
            out.put("ok", true);
            out.put("zones", engine.getZones());
            sendJson(ex, 200, Json.stringify(out));
            return;
        }
        if (path.equals("/api/compute")) {
            if (!"POST".equals(method)) {
                sendJson(ex, 405, "{\"ok\":false,\"error\":\"POST only\"}");
                return;
            }
            String body = readBody(ex.getRequestBody(), MAX_FORM_BODY);
            Map<String, String> params = parseQuery(body);
            try {
                Map<String, Object> res = engine.compute(params);
                sendJson(ex, 200, Json.stringify(res));
            } catch (Throwable t) {
                log("compute failed: " + t);
                Map<String, Object> err = new LinkedHashMap<>();
                err.put("ok", false);
                err.put("error", messageOf(t));
                sendJson(ex, 200, Json.stringify(err));
            }
            return;
        }
        if (path.equals("/api/deepseek")) {
            handleDeepSeek(ex, path, method);
            return;
        }
        if (path.equals("/api/activate")) {
            handleActivate(ex, method);
            return;
        }
        if (path.equals("/api/save")) {
            handleSave(ex, path, method);
            return;
        }
        if (path.equals("/api/shutdown")) {
            handleShutdown(ex, path, method);
            return;
        }
        sendJson(ex, 404, "{\"ok\":false,\"error\":\"unknown api\"}");
    }

    // ---------- DeepSeek streaming proxy ----------

    private static boolean isLocalRequest(HttpExchange ex) {
        return "desktop".equals(ex.getRequestHeaders().getFirst("X-Xinghai-Request"));
    }

    private static String openAiError(String msg) {
        Map<String, Object> err = new LinkedHashMap<>();
        err.put("message", msg == null ? "未知错误" : msg);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("error", err);
        return Json.stringify(out);
    }

    private void handleDeepSeek(HttpExchange ex, String path, String method) throws IOException {
        if (!"POST".equals(method)) {
            sendJson(ex, 405, openAiError("POST only"));
            return;
        }
        if (!isLocalRequest(ex)) {
            sendJson(ex, 403, openAiError("仅限星海琼林本地界面调用"));
            return;
        }
        Map<String, String> q = parseQuery(ex.getRequestURI().getRawQuery());
        String urlStr = q.get("url");
        if (urlStr == null || urlStr.trim().isEmpty()) {
            sendJson(ex, 400, openAiError("缺少 url 参数"));
            return;
        }
        URI uri;
        try {
            uri = new URI(urlStr.trim());
        } catch (Exception e) {
            sendJson(ex, 400, openAiError("API 地址无效"));
            return;
        }
        if (!"https".equalsIgnoreCase(uri.getScheme())
                || uri.getHost() == null || uri.getHost().isEmpty()) {
            sendJson(ex, 400, openAiError("API 地址必须使用 https"));
            return;
        }
        byte[] body;
        try {
            body = readBodyBytes(ex.getRequestBody(), MAX_AI_BODY);
        } catch (IOException e) {
            sendJson(ex, 413, openAiError("请求体过大"));
            return;
        }
        String auth = ex.getRequestHeaders().getFirst("Authorization");
        String contentType = ex.getRequestHeaders().getFirst("Content-Type");
        if (contentType == null || contentType.trim().isEmpty())
            contentType = "application/json; charset=utf-8";
        HttpsURLConnection conn = null;
        try {
            URL url = uri.toURL();
            conn = (HttpsURLConnection) url.openConnection();
            conn.setConnectTimeout(AI_CONNECT_TIMEOUT);
            conn.setReadTimeout(AI_READ_TIMEOUT);
            conn.setInstanceFollowRedirects(false);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setDoInput(true);
            if (auth != null && !auth.trim().isEmpty())
                conn.setRequestProperty("Authorization", auth.trim());
            conn.setRequestProperty("Content-Type", contentType);
            conn.setRequestProperty("Accept", "text/event-stream");
            conn.setRequestProperty("User-Agent",
                    "XinghaiQionglin/" + version + " (Windows)");
            conn.setFixedLengthStreamingMode(body.length);
            OutputStream out = conn.getOutputStream();
            try {
                out.write(body);
                out.flush();
            } finally {
                out.close();
            }
            int code = conn.getResponseCode();
            if (code >= 200 && code < 300) {
                InputStream in = conn.getInputStream();
                String type = conn.getContentType();
                if (type == null || type.trim().isEmpty())
                    type = "text/event-stream; charset=utf-8";
                ex.getResponseHeaders().set("Content-Type", type);
                ex.getResponseHeaders().set("Cache-Control", "no-cache");
                ex.getResponseHeaders().set("X-Accel-Buffering", "no");
                ex.sendResponseHeaders(code, 0);
                OutputStream os = ex.getResponseBody();
                byte[] buf = new byte[8192];
                int n;
                try {
                    while ((n = in.read(buf)) >= 0) {
                        if (n > 0) {
                            os.write(buf, 0, n);
                            os.flush();
                        }
                    }
                    os.flush();
                } catch (IOException clientGone) {
                    log("deepseek stream closed: " + clientGone);
                } finally {
                    try {
                        in.close();
                    } catch (Throwable ignored) {
                    }
                }
            } else {
                InputStream es = conn.getErrorStream();
                byte[] err = es == null ? new byte[0]
                        : readBodyBytes(es, MAX_AI_ERROR);
                String type = conn.getContentType();
                if (type == null || type.trim().isEmpty())
                    type = "application/json; charset=utf-8";
                send(ex, code, type, err, method);
            }
        } catch (Throwable t) {
            log("deepseek proxy failed: " + t);
            try {
                sendJson(ex, 502, openAiError("连接 DeepSeek 失败：" + messageOf(t)));
            } catch (Throwable ignored) {
            }
        } finally {
            if (conn != null) {
                try {
                    conn.disconnect();
                } catch (Throwable ignored) {
                }
            }
        }
    }

    private void handleActivate(HttpExchange ex, String method) throws IOException {
        if (!"POST".equals(method) || !isLocalRequest(ex)) {
            sendJson(ex, 403, "{\"ok\":false,\"error\":\"forbidden\"}");
            return;
        }
        Runnable action = onActivate;
        if (action == null) {
            sendJson(ex, 503, "{\"ok\":false,\"error\":\"window unavailable\"}");
            return;
        }
        try {
            action.run();
            sendJson(ex, 200, "{\"ok\":true}");
        } catch (Throwable t) {
            log("activate failed: " + t);
            sendJson(ex, 500, "{\"ok\":false,\"error\":"
                    + Json.stringify(messageOf(t)) + "}");
        }
    }

    private void handleSave(HttpExchange ex, String path, String method)
            throws IOException {
        if (!"POST".equals(method) || !isLocalRequest(ex)) {
            sendJson(ex, 403, "{\"ok\":false,\"error\":\"forbidden\"}");
            return;
        }
        Map<String, String> q = parseQuery(ex.getRequestURI().getRawQuery());
        String name = sanitizeName(q.get("name"));
        byte[] data;
        try {
            data = readBodyBytes(ex.getRequestBody(), MAX_SAVE_BODY);
        } catch (IOException e) {
            sendJson(ex, 413, "{\"ok\":false,\"error\":\"文件过大\"}");
            return;
        }
        try {
            File dir = resolveDownloadDir();
            if (!dir.isDirectory() && !dir.mkdirs())
                throw new IOException("无法创建导出目录：" + dir);
            File out = uniqueFile(dir, name);
            Files.write(out.toPath(), data);
            log("已导出文件：" + out.getAbsolutePath() + "（" + data.length + " 字节）");
            Map<String, Object> res = new LinkedHashMap<>();
            res.put("ok", true);
            res.put("saved", out.getAbsolutePath());
            res.put("name", out.getName());
            sendJson(ex, 200, Json.stringify(res));
        } catch (Throwable t) {
            log("保存导出文件失败：" + t);
            sendJson(ex, 500, "{\"ok\":false,\"error\":"
                    + Json.stringify(messageOf(t)) + "}");
        }
    }

    private static File resolveDownloadDir() {
        String override = System.getProperty("xinghai.downloads");
        if (override != null && !override.trim().isEmpty())
            return new File(override.trim(), "XinghaiQionglin");
        String userHome = System.getenv("USERPROFILE");
        if (userHome == null || userHome.trim().isEmpty())
            userHome = System.getProperty("user.home", ".");
        return new File(new File(userHome, "Downloads"), "XinghaiQionglin");
    }

    private static String sanitizeName(String fileName) {
        String n = fileName == null ? "" : fileName.trim();
        n = n.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_");
        if (n.isEmpty() || ".".equals(n) || "..".equals(n))
            n = "xinghai-export.txt";
        if (n.matches("(?i)^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\\..*)?$"))
            n = "_" + n;
        if (n.length() > 120) {
            int dot = n.lastIndexOf('.');
            if (dot > 0 && n.length() - dot <= 16)
                n = n.substring(0, 120 - (n.length() - dot)) + n.substring(dot);
            else
                n = n.substring(0, 120);
        }
        return n;
    }

    private static File uniqueFile(File dir, String name) {
        File f = new File(dir, name);
        if (!f.exists())
            return f;
        int dot = name.lastIndexOf('.');
        String base = dot > 0 ? name.substring(0, dot) : name;
        String ext = dot > 0 ? name.substring(dot) : "";
        for (int i = 1; i < 1000; i++) {
            File g = new File(dir, base + " (" + i + ")" + ext);
            if (!g.exists())
                return g;
        }
        return new File(dir, base + "-" + System.currentTimeMillis() + ext);
    }

    private void handleShutdown(HttpExchange ex, String path, String method) throws IOException {
        if (!"POST".equals(method) || !isLocalRequest(ex)) {
            sendJson(ex, 403, "{\"ok\":false,\"error\":\"forbidden\"}");
            return;
        }
        sendJson(ex, 200, "{\"ok\":true}");
        try {
            ex.close();
        } catch (Throwable ignored) {
        }
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    Thread.sleep(200);
                } catch (InterruptedException ignored) {
                }
                if (onShutdown != null)
                    onShutdown.run();
            }
        }, "xinghai-shutdown");
        t.setDaemon(true);
        t.start();
    }

    // ---------- helpers ----------

    private static String messageOf(Throwable t) {
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty())
            m = t.getClass().getSimpleName();
        return m;
    }

    private static String readBody(InputStream in, int limit) throws IOException {
        return new String(readBodyBytes(in, limit), StandardCharsets.UTF_8);
    }

    private static byte[] readBodyBytes(InputStream in, int limit)
            throws IOException {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[8192];
        int n, total = 0;
        while ((n = in.read(buf)) > 0) {
            total += n;
            if (total > limit)
                throw new IOException("body too large");
            bos.write(buf, 0, n);
        }
        return bos.toByteArray();
    }

    private static Map<String, String> parseQuery(String raw) {
        Map<String, String> out = new LinkedHashMap<>();
        if (raw == null || raw.isEmpty())
            return out;
        for (String pair : raw.split("&")) {
            if (pair.isEmpty())
                continue;
            int i = pair.indexOf('=');
            String k = i >= 0 ? pair.substring(0, i) : pair;
            String v = i >= 0 ? pair.substring(i + 1) : "";
            try {
                out.put(URLDecoder.decode(k, "UTF-8"),
                        URLDecoder.decode(v, "UTF-8"));
            } catch (Exception e) {
                out.put(k, v);
            }
        }
        return out;
    }

    private static void sendJson(HttpExchange ex, int code, String json)
            throws IOException {
        send(ex, code, "application/json; charset=utf-8",
                json.getBytes(StandardCharsets.UTF_8));
    }

    private static void send(HttpExchange ex, int code, String mime,
            byte[] data) throws IOException {
        send(ex, code, mime, data, ex.getRequestMethod());
    }

    private static void send(HttpExchange ex, int code, String mime,
            byte[] data, String method) throws IOException {
        ex.getResponseHeaders().set("Content-Type", mime);
        if (ex.getRequestHeaders().getFirst("Cache-Control") == null)
            ex.getResponseHeaders().set("Cache-Control", "no-cache");
        if ("HEAD".equals(method)) {
            ex.sendResponseHeaders(code, -1);
            return;
        }
        ex.sendResponseHeaders(code, data.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(data);
        }
    }

    private static String mime(String name) {
        String n = name.toLowerCase();
        if (n.endsWith(".html") || n.endsWith(".htm"))
            return "text/html; charset=utf-8";
        if (n.endsWith(".css"))
            return "text/css; charset=utf-8";
        if (n.endsWith(".js"))
            return "application/javascript; charset=utf-8";
        if (n.endsWith(".json"))
            return "application/json; charset=utf-8";
        if (n.endsWith(".svg"))
            return "image/svg+xml";
        if (n.endsWith(".png"))
            return "image/png";
        if (n.endsWith(".jpg") || n.endsWith(".jpeg"))
            return "image/jpeg";
        if (n.endsWith(".gif"))
            return "image/gif";
        if (n.endsWith(".ico"))
            return "image/x-icon";
        if (n.endsWith(".woff2"))
            return "font/woff2";
        if (n.endsWith(".woff"))
            return "font/woff";
        if (n.endsWith(".txt"))
            return "text/plain; charset=utf-8";
        return "application/octet-stream";
    }
}
