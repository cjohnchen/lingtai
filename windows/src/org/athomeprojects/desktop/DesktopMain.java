package org.athomeprojects.desktop;

import org.athomeprojects.android.ChartEngine;

import javax.swing.JOptionPane;
import java.awt.GraphicsEnvironment;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.URL;
import java.nio.channels.FileChannel;
import java.nio.channels.FileLock;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardOpenOption;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/**
 * 星海琼林 Windows 桌面版入口：启动本地 HTTP 服务（复用 Android 版同一前端与
 * 排盘引擎），用内嵌的 WebView2 窗口直接显示界面，不调用外部浏览器。
 */
public final class DesktopMain {
    public static final String APP_NAME = "星海琼林";
    public static final String VERSION = "1.16.0";
    public static final int DEFAULT_PORT = 17654;
    private static final int MAX_PORT_TRIES = 11;

    private static final Object LOG_LOCK = new Object();
    private static File logFile;
    private static File stateDir;

    private static FileChannel lockChannel;
    private static FileLock instanceLock;

    private DesktopMain() {
    }

    public static void main(final String[] args) {
        int code = 0;
        try {
            code = run(args);
        } catch (Throwable t) {
            log(LOG_LOCK, "启动失败: " + stackTrace(t));
            showErrorDialog("启动失败：" + messageOf(t)
                    + "\n\n日志：" + (logFile == null ? "(无)" : logFile.getAbsolutePath()));
            code = 1;
        }
        if (code != 0 || "true".equals(System.getProperty("xinghai.exitOnReturn")))
            System.exit(code);
    }

    private static int run(final String[] args) throws Exception {
        Locale.setDefault(Locale.SIMPLIFIED_CHINESE);
        boolean noUi = false;
        int basePort = DEFAULT_PORT;
        for (int i = 0; i < args.length; i++) {
            String a = args[i];
            if ("--no-ui".equals(a) || "--no-browser".equals(a)) {
                noUi = true;
            } else if ("--no-tray".equals(a)) {
                // 兼容旧参数：窗口关闭即退出，无托盘
            } else if ("--port".equals(a) && i + 1 < args.length) {
                basePort = Integer.parseInt(args[++i]);
            } else if ("--version".equals(a)) {
                System.out.println(APP_NAME + " " + VERSION);
                return 0;
            } else if ("--help".equals(a) || "-h".equals(a)) {
                System.out.println(APP_NAME + " " + VERSION + " Windows 版");
                System.out.println("用法：XinghaiQionglin.exe [--port 17654] [--no-ui]");
                return 0;
            }
        }
        initLogging();
        log(LOG_LOCK, "启动 " + APP_NAME + " " + VERSION + "（Java "
                + System.getProperty("java.version") + "，"
                + System.getProperty("os.name") + " "
                + System.getProperty("os.arch") + "）");

        final File home = resolveHome();
        log(LOG_LOCK, "程序目录：" + home.getAbsolutePath());
        File webDir = new File(home, "web");
        File dataDir = new File(home, "data");
        if (!new File(webDir, "app.html").isFile()
                || !new File(dataDir, "cities.prop").isFile()) {
            throw new IllegalStateException("程序文件不完整，缺少 web/app.html 或 data/cities.prop："
                    + home.getAbsolutePath());
        }

        stateDir = resolveStateDir();
        if (!stateDir.isDirectory() && !stateDir.mkdirs())
            log(LOG_LOCK, "无法创建状态目录：" + stateDir);

        // 单实例：已有实例在运行时唤醒它的窗口。
        if (!acquireInstanceLock()) {
            int existing = waitForExistingPort(basePort);
            String url = "http://127.0.0.1:" + existing + "/app.html";
            log(LOG_LOCK, "已有实例在运行（端口 " + existing + "）：" + url);
            if (!noUi)
                activateExisting(existing);
            return 0;
        }
        if (probeHealth(basePort)) {
            String url = "http://127.0.0.1:" + basePort + "/app.html";
            log(LOG_LOCK, "端口已有星海琼林实例（端口 " + basePort + "）：" + url);
            releaseInstanceLock();
            if (!noUi)
                activateExisting(basePort);
            return 0;
        }

        long t0 = System.currentTimeMillis();
        ChartEngine engine = new ChartEngine();
        engine.init(dataDir.getAbsolutePath());
        log(LOG_LOCK, "排盘引擎初始化完成（" + (System.currentTimeMillis() - t0) + " ms）");

        final AtomicBoolean exiting = new AtomicBoolean(false);
        final WebServer[] serverRef = new WebServer[1];
        final Runnable shutdown = new Runnable() {
            @Override
            public void run() {
                if (!exiting.compareAndSet(false, true))
                    return;
                log(LOG_LOCK, "正在退出…");
                try {
                    if (serverRef[0] != null)
                        serverRef[0].stop();
                } catch (Throwable t) {
                    log(LOG_LOCK, "停止服务失败：" + t);
                }
                removePortFile();
                releaseInstanceLock();
                log(LOG_LOCK, "已退出");
                System.exit(0);
            }
        };

        final AtomicReference<Runnable> activateRef = new AtomicReference<Runnable>();
        Runnable onActivate = new Runnable() {
            @Override
            public void run() {
                Runnable r = activateRef.get();
                if (r != null)
                    r.run();
            }
        };

        WebServer server = null;
        int port = -1;
        for (int i = 0; i < MAX_PORT_TRIES; i++) {
            int p = basePort + i;
            if (i > 0 && probeHealth(p)) {
                String url = "http://127.0.0.1:" + p + "/app.html";
                log(LOG_LOCK, "发现已有实例端口 " + p + "：" + url);
                releaseInstanceLock();
                if (!noUi)
                    activateExisting(p);
                return 0;
            }
            if (!isPortFree(p))
                continue;
            WebServer candidate = new WebServer(webDir, engine, VERSION,
                    shutdown, onActivate, LOG_LOCK);
            try {
                candidate.start(p);
                server = candidate;
                port = p;
                break;
            } catch (IOException e) {
                log(LOG_LOCK, "端口 " + p + " 启动失败：" + e);
            }
        }
        if (server == null) {
            releaseInstanceLock();
            throw new IllegalStateException("无法绑定本地端口（" + basePort + "–"
                    + (basePort + MAX_PORT_TRIES - 1) + "）");
        }
        serverRef[0] = server;
        writePortFile(port);
        final String url = "http://127.0.0.1:" + port + "/app.html";
        log(LOG_LOCK, "服务已启动：" + url);

        if (noUi) {
            activateRef.set(new Runnable() {
                @Override
                public void run() {
                    log(LOG_LOCK, "收到激活请求（无界面模式）");
                }
            });
            System.out.println("星海琼林已启动：" + url);
            new CountDownLatch(1).await();
            return 0;
        }

        DesktopWindow window = new DesktopWindow();
        activateRef.set(new Runnable() {
            @Override
            public void run() {
                window.activate();
            }
        });
        File webViewDir = resolveWebViewDir();
        if (!window.open(url, VERSION, webViewDir)) {
            log(LOG_LOCK, "无法创建应用窗口：" + window.getLastError());
            try {
                server.stop();
            } catch (Throwable ignored) {
            }
            removePortFile();
            releaseInstanceLock();
            return 1;
        }
        log(LOG_LOCK, "内嵌窗口已打开（WebView2 数据：" + webViewDir.getAbsolutePath() + "）");
        window.runLoop(shutdown);
        return 0;
    }

    // ---------- 路径与状态 ----------

    private static File resolveHome() {
        String prop = System.getProperty("xinghai.home");
        if (prop != null && !prop.trim().isEmpty()) {
            File f = new File(prop).getAbsoluteFile();
            if (isAppHome(f))
                return f;
        }
        try {
            File f = new File(DesktopMain.class.getProtectionDomain()
                    .getCodeSource().getLocation().toURI());
            if (f.isFile())
                f = f.getParentFile();
            if (f != null && f.getName().equals("app"))
                f = f.getParentFile();
            if (f != null && isAppHome(f))
                return f;
        } catch (Throwable ignored) {
        }
        File cwd = new File(System.getProperty("user.dir", ".")).getAbsoluteFile();
        if (isAppHome(cwd))
            return cwd;
        return cwd;
    }

    private static boolean isAppHome(File dir) {
        return new File(dir, "web/app.html").isFile()
                && new File(dir, "data/cities.prop").isFile();
    }

    private static File resolveBaseDir() {
        String local = System.getenv("LOCALAPPDATA");
        if (local != null && !local.trim().isEmpty())
            return new File(local, "XinghaiQionglin");
        return new File(System.getProperty("user.home", "."), ".xinghai-qionglin");
    }

    private static File resolveStateDir() {
        return new File(resolveBaseDir(), "state");
    }

    private static File resolveWebViewDir() {
        return new File(resolveBaseDir(), "webview2");
    }

    private static void initLogging() {
        try {
            String dir = System.getProperty("xinghai.logdir");
            File base = dir != null && !dir.trim().isEmpty()
                    ? new File(dir) : resolveBaseDir();
            File logDir = new File(base, "logs");
            if (!logDir.isDirectory())
                logDir.mkdirs();
            logFile = new File(logDir, "desktop.log");
            if (logFile.isFile() && logFile.length() > 4L * 1024 * 1024) {
                File old = new File(logDir, "desktop.old.log");
                if (old.exists())
                    old.delete();
                logFile.renameTo(old);
                logFile = new File(logDir, "desktop.log");
            }
        } catch (Throwable t) {
            logFile = null;
        }
    }

    public static void log(Object lock, String msg) {
        String ts = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.ROOT)
                .format(new Date());
        String line = "[" + ts + "] " + msg;
        synchronized (LOG_LOCK) {
            try {
                System.out.println(line);
            } catch (Throwable ignored) {
            }
            if (logFile != null) {
                try (FileOutputStream out = new FileOutputStream(logFile, true)) {
                    out.write((line + "\n").getBytes(StandardCharsets.UTF_8));
                } catch (Throwable ignored) {
                }
            }
        }
    }

    private static void writePortFile(int port) {
        try {
            if (stateDir != null && stateDir.isDirectory())
                Files.write(new File(stateDir, "port.txt").toPath(),
                        String.valueOf(port).getBytes(StandardCharsets.UTF_8));
        } catch (Throwable ignored) {
        }
    }

    private static void removePortFile() {
        try {
            if (stateDir != null)
                new File(stateDir, "port.txt").delete();
        } catch (Throwable ignored) {
        }
    }

    // ---------- 单实例锁 ----------

    private static boolean acquireInstanceLock() {
        try {
            if (stateDir == null || !stateDir.isDirectory())
                return true;
            lockChannel = FileChannel.open(new File(stateDir, "instance.lock").toPath(),
                    StandardOpenOption.CREATE, StandardOpenOption.WRITE);
            try {
                instanceLock = lockChannel.tryLock();
            } catch (Throwable t) {
                instanceLock = null;
            }
            if (instanceLock == null) {
                lockChannel.close();
                lockChannel = null;
                return false;
            }
            return true;
        } catch (Throwable t) {
            log(LOG_LOCK, "无法创建实例锁：" + t);
            return true;
        }
    }

    private static void releaseInstanceLock() {
        try {
            if (instanceLock != null) {
                instanceLock.release();
                instanceLock = null;
            }
            if (lockChannel != null) {
                lockChannel.close();
                lockChannel = null;
            }
        } catch (Throwable ignored) {
        }
    }

    private static int waitForExistingPort(int basePort) {
        for (int attempt = 0; attempt < 40; attempt++) {
            int fromFile = readPortFile();
            if (fromFile > 0 && probeHealth(fromFile))
                return fromFile;
            for (int i = 0; i < MAX_PORT_TRIES; i++) {
                if (probeHealth(basePort + i))
                    return basePort + i;
            }
            try {
                Thread.sleep(250);
            } catch (InterruptedException ignored) {
                break;
            }
        }
        return basePort;
    }

    private static int readPortFile() {
        try {
            if (stateDir == null)
                return -1;
            File f = new File(stateDir, "port.txt");
            if (!f.isFile())
                return -1;
            String s = new String(Files.readAllBytes(f.toPath()),
                    StandardCharsets.UTF_8).trim();
            return Integer.parseInt(s);
        } catch (Throwable t) {
            return -1;
        }
    }

    private static boolean isPortFree(int port) {
        try (ServerSocket s = new ServerSocket()) {
            s.setReuseAddress(false);
            s.bind(new InetSocketAddress(InetAddress.getByName("127.0.0.1"), port));
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    private static boolean probeHealth(int port) {
        HttpURLConnection conn = null;
        try {
            URL u = new URL("http://127.0.0.1:" + port + "/api/health");
            conn = (HttpURLConnection) u.openConnection();
            conn.setConnectTimeout(400);
            conn.setReadTimeout(800);
            conn.setRequestMethod("GET");
            if (conn.getResponseCode() != 200)
                return false;
            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(
                    conn.getInputStream(), StandardCharsets.UTF_8))) {
                char[] buf = new char[512];
                int n;
                while ((n = br.read(buf)) > 0 && sb.length() < 2048)
                    sb.append(buf, 0, n);
            }
            return sb.toString().contains("\"app\":\"xinghai-qionglin\"");
        } catch (Throwable t) {
            return false;
        } finally {
            if (conn != null)
                conn.disconnect();
        }
    }

    private static boolean activateExisting(int port) {
        HttpURLConnection conn = null;
        try {
            URL u = new URL("http://127.0.0.1:" + port + "/api/activate");
            conn = (HttpURLConnection) u.openConnection();
            conn.setConnectTimeout(800);
            conn.setReadTimeout(1200);
            conn.setRequestMethod("POST");
            conn.setDoOutput(true);
            conn.setRequestProperty("X-Xinghai-Request", "desktop");
            conn.setFixedLengthStreamingMode(0);
            conn.getOutputStream().close();
            int code = conn.getResponseCode();
            if (code == 200) {
                log(LOG_LOCK, "已唤醒已有实例窗口（端口 " + port + "）");
                return true;
            }
            log(LOG_LOCK, "已有实例在运行（端口 " + port + "，HTTP " + code + "）");
        } catch (Throwable t) {
            log(LOG_LOCK, "已有实例在运行（端口 " + port + "），唤醒窗口失败：" + t);
        } finally {
            if (conn != null)
                conn.disconnect();
        }
        return false;
    }

    // ---------- 错误提示 ----------

    static void showErrorDialog(String msg) {
        try {
            if (GraphicsEnvironment.isHeadless()) {
                System.err.println(msg);
                return;
            }
            JOptionPane.showMessageDialog(null, msg, APP_NAME,
                    JOptionPane.ERROR_MESSAGE);
        } catch (Throwable t) {
            System.err.println(msg);
        }
    }

    private static String messageOf(Throwable t) {
        String m = t.getMessage();
        if (m == null || m.trim().isEmpty())
            m = t.getClass().getSimpleName();
        return m;
    }

    private static String stackTrace(Throwable t) {
        java.io.StringWriter sw = new java.io.StringWriter();
        t.printStackTrace(new java.io.PrintWriter(sw));
        return sw.toString();
    }
}
